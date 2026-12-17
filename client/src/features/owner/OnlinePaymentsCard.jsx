import { CreditCard, ExternalLink, LoaderCircle, Unplug } from 'lucide-react';
import { useState } from 'react';
import { connectRazorpay, disconnectRazorpay, setOnlinePaymentOn } from '../../api/payments.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import PasswordInput from '../../components/ui/PasswordInput.jsx';
import Switch from '../../components/ui/Switch.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';

const EMPTY_KEYS = { keyId: '', keySecret: '' };

// Settings → Online payments with the café's own Razorpay account. Customers then see "Pay
// online" (UPI, card, net banking); Razorpay confirms each payment, so the owner does not check
// it. Without Razorpay, payments go straight to the café's UPI ID and the owner checks them.
export default function OnlinePaymentsCard() {
  const { restaurant, withAuth, setRestaurant } = useAuth();
  const { showToast } = useToast();
  const [keys, setKeys] = useState(EMPTY_KEYS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const razorpay = restaurant.razorpay;

  const run = async (action, message) => {
    setIsBusy(true);
    setError('');
    setFieldErrors({});
    try {
      const { restaurant: saved } = await action();
      setRestaurant(saved);
      setKeys(EMPTY_KEYS);
      showToast(message(saved));
    } catch (err) {
      setFieldErrors(err.fields ?? {});
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  };

  const connect = (event) => {
    event.preventDefault();
    run(
      () => withAuth(connectRazorpay, keys),
      () => 'Razorpay connected',
    );
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2">Online payments (Razorpay)</h2>
        <p className="text-base text-text-muted">
          Customers pay by UPI, card or net banking through your own Razorpay account, and Razorpay
          confirms every payment by itself: nothing for you to check. Razorpay charges its fee
          (about 2% a payment) and sends the money to your bank. Without it, customers pay to your
          UPI ID and you check the payment yourself.
        </p>
      </div>
      {error && !Object.keys(fieldErrors).length && <Alert>{error}</Alert>}

      {razorpay ? (
        <>
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-semibold break-all">{razorpay.keyId}</span>
            <Badge tone={razorpay.mode === 'live' ? 'success' : 'danger'}>
              {razorpay.mode === 'live' ? 'Live' : 'Not working'}
            </Badge>
          </p>
          {/* Test keys saved before they were refused: customers no longer see Pay online. */}
          {razorpay.mode === 'test' && (
            <p className="text-base text-danger">
              These are test keys, which take no real money, so customers do not see Pay online.
              Disconnect them and connect your live keys.
            </p>
          )}
          <Switch
            label="Offer “Pay online” to customers"
            description={
              razorpay.isEnabled
                ? 'Customers see Pay online.'
                : 'Off: customers pay by UPI or cash.'
            }
            checked={razorpay.isEnabled}
            disabled={isBusy}
            onChange={(isEnabled) =>
              run(
                () => withAuth(setOnlinePaymentOn, isEnabled),
                (saved) => (saved.razorpay.isEnabled ? 'Pay online is on' : 'Pay online is off'),
              )
            }
          />
          <Button
            variant="secondary"
            aria-disabled={isBusy || undefined}
            onClick={() =>
              !isBusy &&
              run(
                () => withAuth(disconnectRazorpay),
                () => 'Razorpay disconnected',
              )
            }
          >
            <Unplug size={24} aria-hidden="true" />
            Disconnect Razorpay
          </Button>
        </>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={connect} noValidate>
          <a
            href="https://dashboard.razorpay.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 self-start font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            Get your keys: Razorpay Dashboard → Account &amp; Settings → API Keys
            <ExternalLink size={18} aria-hidden="true" />
          </a>
          <Input
            id="razorpay-key-id"
            name="keyId"
            label="Key ID"
            hint="Your live Key ID, starting with rzp_live_ (test keys are not accepted)"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={keys.keyId}
            onChange={(event) => setKeys((current) => ({ ...current, keyId: event.target.value }))}
            error={fieldErrors.keyId}
          />
          <PasswordInput
            id="razorpay-key-secret"
            name="keySecret"
            label="Key Secret"
            hint="Kept locked on our server; never shown again"
            autoComplete="off"
            value={keys.keySecret}
            onChange={(event) =>
              setKeys((current) => ({ ...current, keySecret: event.target.value }))
            }
            error={fieldErrors.keySecret}
          />
          <Button type="submit" disabled={!keys.keyId || !keys.keySecret || isBusy}>
            {isBusy ? (
              <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />
            ) : (
              <CreditCard size={24} aria-hidden="true" />
            )}
            {isBusy ? 'Checking with Razorpay…' : 'Connect Razorpay'}
          </Button>
        </form>
      )}
    </Card>
  );
}
