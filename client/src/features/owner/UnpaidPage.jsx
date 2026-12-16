import { Banknote, CreditCard, LoaderCircle, RotateCw, Smartphone, Wallet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { checkOnlinePaymentAsOwner, getUnpaidOrders, markOrderPaid } from '../../api/orders.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useSocket } from '../../hooks/useSocket.js';
import { useToast } from '../../hooks/useToast.js';
import { formatRupees } from '../../lib/format.js';
import { timeAgo } from '../../lib/timeAgo.js';
import PaymentChecks from './PaymentChecks.jsx';

const CLOCK_TICK_MS = 30_000;

// "Ready 12 min ago", or the date for orders from an earlier day.
const readyLabel = (order, now) => `Ready ${timeAgo(order.readyAt ?? order.createdAt, now)}`;

// /owner/unpaid — orders that are ready but not paid yet (PRD: pay after eating is trust-based,
// so the owner can see who still has to pay and mark it paid). Updates live: a new Ready adds an
// order, a customer paying or a cancel removes it.
export default function UnpaidPage() {
  const { token, withAuth, restaurant } = useAuth();
  const { showToast } = useToast();
  const [list, setList] = useState({
    status: 'loading',
    orders: [],
    count: 0,
    amount: 0,
    hasMore: false,
    error: null,
  });
  const [loadCount, setLoadCount] = useState(0);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [now, setNow] = useState(() => Date.now());
  const headingRef = useRef(null);
  const firstButtonRefs = useRef(new Map());
  const focusIndexAfterRemoval = useRef(null);
  // Orders paid or cancelled while a reload is on its way: its answer may still list them.
  const removedDuringLoad = useRef(new Set());

  useEffect(() => {
    document.title = 'Unpaid orders · ScanServe';
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    removedDuringLoad.current = new Set();
    withAuth(getUnpaidOrders, { signal: controller.signal })
      .then(({ orders, count, amount, hasMore }) => {
        const removed = removedDuringLoad.current;
        const shown = orders.filter((order) => !removed.has(order.id));
        const removedAmount = orders
          .filter((order) => removed.has(order.id))
          .reduce((sum, order) => sum + order.total, 0);
        setList({
          status: 'ready',
          orders: shown,
          count: count - (orders.length - shown.length),
          amount: amount - removedAmount,
          hasMore,
          error: null,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setList((current) =>
          current.status === 'ready'
            ? { ...current, error: err }
            : { ...current, status: 'error', error: err },
        );
      });
    return () => controller.abort();
  }, [withAuth, loadCount]);

  const reload = useCallback(() => setLoadCount((count) => count + 1), []);
  // Takes an order off the list and out of the count and total to collect.
  const removeOrder = useCallback((orderId) => {
    removedDuringLoad.current.add(orderId);
    setList((current) => {
      const order = current.orders.find((item) => item.id === orderId);
      if (!order) return current;
      return {
        ...current,
        orders: current.orders.filter((item) => item.id !== orderId),
        count: current.count - 1,
        amount: current.amount - order.total,
      };
    });
  }, []);

  useSocket(token ? { token } : null, {
    onConnect: reload,
    // The login is no longer valid: loading the list answers 401, which logs out.
    onRefused: reload,
    // The event has only the id and number, so load the list again to get the whole order.
    'order:ready': reload,
    'order:paid': ({ orderId }) => removeOrder(orderId),
    'order:cancelled': ({ orderId }) => removeOrder(orderId),
  });

  // When this screen's own button removes an order, focus moves to the order that takes its
  // place (or the heading), so keyboard and screen reader users are not lost.
  useEffect(() => {
    const index = focusIndexAfterRemoval.current;
    if (index === null) return;
    focusIndexAfterRemoval.current = null;
    const next = list.orders[Math.min(index, list.orders.length - 1)];
    (next ? firstButtonRefs.current.get(next.id) : headingRef.current)?.focus();
  }, [list.orders]);

  const setBusy = (orderId, isBusy) =>
    setBusyIds((current) => {
      const next = new Set(current);
      if (isBusy) next.add(orderId);
      else next.delete(orderId);
      return next;
    });

  const markPaid = async (order, method) => {
    if (busyIds.has(order.id)) return;
    setBusy(order.id, true);
    try {
      await withAuth(markOrderPaid, order.id, method);
      focusIndexAfterRemoval.current = list.orders.findIndex((item) => item.id === order.id);
      removeOrder(order.id);
      showToast(`Order #${order.orderNumber} paid ${method === 'cash' ? 'in cash' : 'by UPI'}`);
    } catch (err) {
      showToast(err.message, 'error');
      // Already paid or cancelled elsewhere: take it off this list too.
      if (err.code === 'INVALID_STATUS_CHANGE' || err.status === 404) removeOrder(order.id);
    } finally {
      setBusy(order.id, false);
    }
  };

  // The customer opened Razorpay but did not come back: ask Razorpay whether they paid.
  const checkOnline = async (order) => {
    if (busyIds.has(order.id)) return;
    setBusy(order.id, true);
    try {
      const { isPaid } = await withAuth(checkOnlinePaymentAsOwner, order.id);
      if (isPaid) {
        focusIndexAfterRemoval.current = list.orders.findIndex((item) => item.id === order.id);
        removeOrder(order.id);
        showToast(`Order #${order.orderNumber} was paid online`);
      } else {
        showToast(`Order #${order.orderNumber} is not paid online yet`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(order.id, false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="hidden text-eyebrow font-semibold text-text-muted uppercase lg:block">
          {restaurant.name}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="text-h1 outline-none">
          Unpaid
        </h1>
        <p className="text-text-muted">
          Orders that are ready but not paid yet. Customers can mark them paid on their phone, or
          you can here.
        </p>
      </div>

      <PaymentChecks />

      {list.status === 'loading' && (
        <p className="flex items-center gap-3 text-text-muted" role="status">
          <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />
          Loading unpaid orders…
        </p>
      )}

      {list.status === 'error' && (
        <div className="flex flex-col gap-3">
          <Alert>{list.error.message}</Alert>
          <Button variant="secondary" isFullWidth={false} onClick={reload}>
            <RotateCw size={24} aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}

      {list.status === 'ready' && (
        <>
          {list.error && <Alert>Could not refresh the list. {list.error.message}</Alert>}
          <div className="flex flex-col gap-4 rounded-card bg-night p-6 text-white shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent-on-night">
                <Wallet size={24} aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="text-eyebrow font-semibold text-accent-on-night uppercase">
                  To collect
                </span>
                <span className="text-white/80">
                  {list.count === 1 ? '1 order' : `${list.count} orders`} ready but not paid
                </span>
              </span>
            </div>
            <span className="font-serif text-section leading-none tabular-nums">
              {formatRupees(list.amount)}
            </span>
          </div>

          {list.hasMore && (
            <Alert>
              Showing the newest {list.orders.length} of {list.count} unpaid orders. Mark some paid
              to see older ones.
            </Alert>
          )}
          {list.orders.length === 0 ? (
            <p className="text-text-muted">
              Nothing unpaid. An order shows here after you tap Ready, until it is paid.
            </p>
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2" aria-label="Unpaid orders, newest first">
              {list.orders.map((order) => {
                const isBusy = busyIds.has(order.id);
                return (
                  <li key={order.id}>
                    <Card className="flex h-full flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-accent tabular-nums">
                          #{order.orderNumber}
                        </span>
                        <span className="text-base text-text-muted">{readyLabel(order, now)}</span>
                      </div>
                      <div className="flex items-end justify-between gap-3">
                        <h2 className="min-w-0 text-h2 break-words">{order.customerName}</h2>
                        <span className="shrink-0 text-h2 leading-tight font-bold tabular-nums">
                          {formatRupees(order.total)}
                        </span>
                      </div>
                      <p className="text-base break-words text-text-muted">
                        {order.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}
                      </p>
                      <div className="mt-auto grid grid-cols-2 gap-2">
                        <Button
                          ref={(node) => {
                            if (node) firstButtonRefs.current.set(order.id, node);
                            else firstButtonRefs.current.delete(order.id);
                          }}
                          variant="secondary"
                          size="compact"
                          aria-disabled={isBusy || undefined}
                          onClick={() => markPaid(order, 'upi')}
                        >
                          <Smartphone size={24} aria-hidden="true" />
                          Paid UPI<span className="sr-only"> for order {order.orderNumber}</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="compact"
                          aria-disabled={isBusy || undefined}
                          onClick={() => markPaid(order, 'cash')}
                        >
                          <Banknote size={24} aria-hidden="true" />
                          Paid cash<span className="sr-only"> for order {order.orderNumber}</span>
                        </Button>
                      </div>
                      {order.hasOnlinePayment && (
                        <Button
                          variant="secondary"
                          size="compact"
                          aria-disabled={isBusy || undefined}
                          onClick={() => checkOnline(order)}
                        >
                          <CreditCard size={24} aria-hidden="true" />
                          Check online payment
                          <span className="sr-only"> for order {order.orderNumber}</span>
                        </Button>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </>
  );
}
