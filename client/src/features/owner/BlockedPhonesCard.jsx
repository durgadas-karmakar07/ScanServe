import { LoaderCircle, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getBlockedPhones, unblockPhone } from '../../api/restaurant.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { formatDate } from '../../lib/format.js';

// Settings → Blocked phones: phones stopped from ordering with "Cancel and block this phone" in
// the kitchen (fake or prank orders), with Unblock for a mistake.
export default function BlockedPhonesCard() {
  const { withAuth } = useAuth();
  const { showToast } = useToast();
  const [list, setList] = useState({ status: 'loading', phones: [], error: null });
  const [loadCount, setLoadCount] = useState(0);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    withAuth(getBlockedPhones, { signal: controller.signal })
      .then(({ phones }) => {
        if (!controller.signal.aborted) setList({ status: 'ready', phones, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setList({ status: 'error', phones: [], error: err });
      });
    return () => controller.abort();
  }, [withAuth, loadCount]);

  const unblock = async (phone) => {
    if (busyId) return;
    setBusyId(phone.id);
    try {
      await withAuth(unblockPhone, phone.id);
      setList((current) => ({
        ...current,
        phones: current.phones.filter((item) => item.id !== phone.id),
      }));
      showToast(`${phone.name || 'The phone'} can order again`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2">Blocked phones</h2>
        <p className="text-base text-text-muted">
          For fake orders: on the kitchen screen, tap Cancel, then Cancel and block this phone. A
          blocked phone can still see your menu but cannot order.
        </p>
      </div>
      {list.status === 'loading' && (
        <p className="flex items-center gap-2 text-text-muted" role="status">
          <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
          Loading…
        </p>
      )}
      {list.status === 'error' && (
        <>
          <Alert>{list.error.message}</Alert>
          <Button
            variant="secondary"
            isFullWidth={false}
            onClick={() => setLoadCount((count) => count + 1)}
          >
            <RotateCw size={20} aria-hidden="true" />
            Try again
          </Button>
        </>
      )}
      {list.status === 'ready' && list.phones.length === 0 && (
        <p className="text-text-muted">No phones are blocked.</p>
      )}
      {list.phones.length > 0 && (
        <ul className="flex flex-col gap-2">
          {list.phones.map((phone) => (
            <li
              key={phone.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold break-words">{phone.name || 'Guest'}</span>
                <span className="text-sm text-text-muted">
                  Blocked on {formatDate(phone.blockedAt)}
                </span>
              </span>
              <Button
                variant="secondary"
                size="compact"
                isFullWidth={false}
                aria-disabled={busyId === phone.id || undefined}
                onClick={() => unblock(phone)}
              >
                Unblock<span className="sr-only"> {phone.name || 'Guest'}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
