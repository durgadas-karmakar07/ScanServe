import { BellOff, BellRing, LoaderCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  deletePushSubscription,
  getPushPublicKey,
  savePushSubscription,
  sendTestAlert,
} from '../../api/push.js';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import {
  currentSubscription,
  isAppleTabOnly,
  isPushSupported,
  subscribe,
  unsubscribe,
} from '../../lib/push.js';

const MESSAGES = {
  unsupported: 'This browser cannot show order alerts. Use Chrome on Android, or a computer.',
  apple:
    'On iPhone: tap Share, then Add to Home Screen. Open ScanServe from the Home Screen, log in, and turn alerts on there.',
  blocked:
    'Alerts are blocked for this site. Allow notifications in the browser settings, then come back.',
  off: 'Get an alert for every new order on this phone, even when ScanServe is closed.',
  on: 'This phone gets an alert for every new order.',
};

// Settings → New-order alerts for this device (each phone or tablet is turned on separately).
export default function OrderAlertsCard() {
  const { withAuth } = useAuth();
  const { showToast } = useToast();
  const [state, setState] = useState('checking');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const check = async () => {
      if (isAppleTabOnly()) return 'apple';
      if (!isPushSupported()) return 'unsupported';
      if (Notification.permission === 'denied') return 'blocked';
      return (await currentSubscription()) ? 'on' : 'off';
    };
    check()
      .catch(() => 'off')
      .then((next) => isCurrent && setState(next));
    return () => {
      isCurrent = false;
    };
  }, []);

  const run = async (action) => {
    setIsBusy(true);
    try {
      await action();
    } catch (err) {
      if (err.code === 'PERMISSION_DENIED') setState('blocked');
      showToast(err.message || 'Could not change order alerts.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const turnOn = () =>
    run(async () => {
      const { publicKey } = await withAuth(getPushPublicKey);
      const subscription = await subscribe(publicKey);
      await withAuth(savePushSubscription, subscription);
      setState('on');
      showToast('Order alerts are on for this phone');
    });

  const turnOff = () =>
    run(async () => {
      const endpoint = await unsubscribe();
      if (endpoint) await withAuth(deletePushSubscription, endpoint);
      setState('off');
      showToast('Order alerts are off for this phone');
    });

  const test = () =>
    run(async () => {
      const subscription = await currentSubscription();
      if (!subscription) throw new Error('Turn order alerts on first.');
      await withAuth(sendTestAlert, subscription.endpoint);
      showToast('Test alert sent. It should appear in a few seconds.');
    });

  const spinner = <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2">New-order alerts</h2>
        <p className="text-base text-text-muted" role="status">
          {state === 'checking' ? 'Checking this phone…' : MESSAGES[state]}
        </p>
      </div>
      {state === 'off' && (
        <Button onClick={turnOn} aria-disabled={isBusy || undefined}>
          {isBusy ? spinner : <BellRing size={24} aria-hidden="true" />}
          Turn on order alerts
        </Button>
      )}
      {state === 'on' && (
        <>
          <Button variant="secondary" onClick={test} aria-disabled={isBusy || undefined}>
            {isBusy ? spinner : <Send size={24} aria-hidden="true" />}
            Send a test alert
          </Button>
          <Button variant="secondary" onClick={turnOff} aria-disabled={isBusy || undefined}>
            <BellOff size={24} aria-hidden="true" />
            Turn off on this phone
          </Button>
        </>
      )}
    </Card>
  );
}
