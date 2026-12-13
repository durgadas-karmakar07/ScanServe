import { CircleCheck, CircleX, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { checkPayment, getPaymentChecks } from '../../api/orders.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { formatRupees } from '../../lib/format.js';
import { timeAgo } from '../../lib/timeAgo.js';

const SAID_PAID = { upi: 'Said paid by UPI', cash: 'Said paying cash' };

// On the Unpaid page: payments the customer marked on their own phone. Pay after eating is
// trust-based, so the owner looks in the UPI app or cash drawer and taps Received or Not
// received. Not received orders stay listed until the customer pays. Hidden when there is
// nothing to check. Reloads with the owner layout's live tick (one request per burst of events).
export default function PaymentChecks() {
  const { withAuth } = useAuth();
  const { liveTick } = useOutletContext();
  const { showToast } = useToast();
  // loadedAt: the clock for the "at 2:15 pm" labels, taken when the list arrives.
  const [list, setList] = useState({
    status: 'loading',
    orders: [],
    hasMore: false,
    loadedAt: 0,
    error: null,
  });
  const [loadCount, setLoadCount] = useState(0);
  const [busyIds, setBusyIds] = useState(() => new Set());

  useEffect(() => {
    const controller = new AbortController();
    withAuth(getPaymentChecks, { signal: controller.signal })
      .then(({ orders, hasMore }) => {
        if (controller.signal.aborted) return;
        setList({ status: 'ready', orders, hasMore, loadedAt: Date.now(), error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setList((current) => ({ ...current, status: 'error', error: err }));
      });
    return () => controller.abort();
  }, [withAuth, liveTick, loadCount]);

  const setBusy = (orderId, isBusy) =>
    setBusyIds((current) => {
      const next = new Set(current);
      if (isBusy) next.add(orderId);
      else next.delete(orderId);
      return next;
    });

  const check = async (order, result) => {
    if (busyIds.has(order.id)) return;
    setBusy(order.id, true);
    try {
      await withAuth(checkPayment, order.id, result);
      // Received leaves the lists; Not received moves the order to "Money not received".
      setList((current) => ({
        ...current,
        orders:
          result === 'received'
            ? current.orders.filter((item) => item.id !== order.id)
            : current.orders.map((item) =>
                item.id === order.id ? { ...item, paymentCheck: 'missing' } : item,
              ),
      }));
      showToast(
        result === 'received'
          ? `Order #${order.orderNumber}: money received`
          : `Order #${order.orderNumber}: marked not received`,
      );
    } catch (err) {
      showToast(err.message, 'error');
      setLoadCount((count) => count + 1);
    } finally {
      setBusy(order.id, false);
    }
  };

  if (list.status === 'error') {
    return (
      <div className="flex flex-col gap-3">
        <Alert>Payments to check did not load. {list.error.message}</Alert>
        <Button
          variant="secondary"
          isFullWidth={false}
          className="self-start"
          onClick={() => setLoadCount((count) => count + 1)}
        >
          <RotateCw size={24} aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  const pending = list.orders.filter((order) => order.paymentCheck === 'pending');
  const missing = list.orders.filter((order) => order.paymentCheck === 'missing');
  if (pending.length === 0 && missing.length === 0) return null;

  const renderOrder = (order) => {
    const isBusy = busyIds.has(order.id) || undefined;
    const label = `for order ${order.orderNumber}`;
    return (
      <li key={order.id}>
        <Card className="flex h-full flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-accent tabular-nums">#{order.orderNumber}</span>
            <span className="text-base text-text-muted">
              {SAID_PAID[order.paymentMethod]} {timeAgo(order.paidAt, list.loadedAt)}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <h3 className="min-w-0 text-h2 break-words">{order.customerName}</h3>
            <span className="shrink-0 text-h2 leading-tight font-bold tabular-nums">
              {formatRupees(order.total)}
            </span>
          </div>
          {order.paymentCheck === 'pending' ? (
            <div className="mt-auto grid grid-cols-2 gap-2">
              <Button
                size="compact"
                aria-disabled={isBusy}
                onClick={() => check(order, 'received')}
              >
                <CircleCheck size={24} aria-hidden="true" />
                Received<span className="sr-only"> {label}</span>
              </Button>
              <Button
                variant="secondary"
                size="compact"
                aria-disabled={isBusy}
                onClick={() => check(order, 'missing')}
              >
                <CircleX size={24} aria-hidden="true" />
                Not received<span className="sr-only"> {label}</span>
              </Button>
            </div>
          ) : (
            <Button
              size="compact"
              className="mt-auto"
              aria-disabled={isBusy}
              onClick={() => check(order, 'received')}
            >
              <CircleCheck size={24} aria-hidden="true" />
              Paid now<span className="sr-only"> {label}</span>
            </Button>
          )}
        </Card>
      </li>
    );
  };

  return (
    <>
      {pending.length > 0 && (
        <section aria-labelledby="checks-title" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="checks-title" className="text-h2">
              Check these payments ({pending.length})
            </h2>
            <p className="text-base text-text-muted">
              Customers marked these paid on their phone. Look in your UPI app or cash drawer, then
              tap Received.
            </p>
          </div>
          <ul className="grid gap-4 lg:grid-cols-2">{pending.map(renderOrder)}</ul>
        </section>
      )}
      {missing.length > 0 && (
        <section aria-labelledby="missing-title" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="missing-title" className="text-h2">
              Money not received ({missing.length})
            </h2>
            <p className="text-base text-text-muted">
              Ask these customers to pay. Tap Paid now when they do.
            </p>
          </div>
          <ul className="grid gap-4 lg:grid-cols-2">{missing.map(renderOrder)}</ul>
        </section>
      )}
      {list.hasMore && (
        <Alert>Only the newest 200 payments are shown. Check some to see more.</Alert>
      )}
    </>
  );
}
