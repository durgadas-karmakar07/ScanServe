import { LoaderCircle, Mail, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { getBilling, startCheckout } from '../../../api/billing.js';
import PlanCard from '../../../components/PlanCard.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import Button from '../../../components/ui/Button.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { formatRupees } from '../../../lib/format.js';
import { supportEmailLink } from '../../../lib/support.js';
import PaymentReturn from './PaymentReturn.jsx';
import PlanStatus from './PlanStatus.jsx';

// After Razorpay sends the owner back, a payment this recent is shown as "Payment received".
const JUST_PAID_MS = 2 * 60 * 60 * 1000;
const BEST_PLAN_ID = '1-year';

const FINE_PRINT = [
  'Pay by UPI, card, net banking or wallet on Razorpay’s secure page.',
  'The time you pay for is added after your current end date, so paying early loses nothing.',
  'No automatic renewal: nothing is charged without you. We email you before your plan ends.',
  'The price you see is the price you pay.',
];

// /owner/plan — the café's ScanServe plan and the way to pay for it. The only owner page open
// while the plan has ended (RequireAuth sends every other page here).
export default function PlanPage() {
  const { restaurant, staff, withAuth, setRestaurant } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  // Razorpay adds razorpay_payment_link_status to the address when it sends the owner back.
  const [isReturn] = useState(() => searchParams.has('razorpay_payment_link_status'));
  const [billing, setBilling] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadCount, setLoadCount] = useState(0);
  const [payingPlanId, setPayingPlanId] = useState(null);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    document.title = 'Your plan · ScanServe';
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    withAuth(getBilling, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setBilling({ ...data, checkedAt: Date.now() });
        setLoadError('');
        setIsLoading(false);
        // A payment confirmed just now opens the rest of the owner area at once.
        setRestaurant(data.restaurant);
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setLoadError(err.message);
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [withAuth, setRestaurant, loadCount]);

  // Razorpay's details are not needed in the address once read (and a refresh stays clean).
  useEffect(() => {
    if (billing && searchParams.size > 0) setSearchParams({}, { replace: true });
  }, [billing, searchParams, setSearchParams]);

  const checkAgain = () => {
    setIsLoading(true);
    setLoadCount((count) => count + 1);
  };

  const pay = async (planId) => {
    setPayingPlanId(planId);
    setPayError('');
    try {
      const { url } = await withAuth(startCheckout, planId);
      window.location.assign(url);
    } catch (err) {
      setPayError(err.message);
      setPayingPlanId(null);
    }
  };

  const header = (
    <div className="flex flex-col gap-1">
      <p className="hidden text-eyebrow font-semibold text-text-muted uppercase lg:block">
        {restaurant.name}
      </p>
      <h1 className="text-h1">Your plan</h1>
      <p className="text-text-muted">
        Every new café gets 30 days free. After that, choose how long to pay for.
      </p>
    </div>
  );

  if (!billing) {
    return (
      <>
        {header}
        {isLoading ? (
          <p className="flex items-center gap-2 text-text-muted" aria-live="polite">
            <LoaderCircle size={24} className="animate-spin text-primary" aria-hidden="true" />
            Loading your plan… The server can take up to a minute to wake up.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <Alert>{loadError}</Alert>
            <Button variant="secondary" isFullWidth={false} onClick={checkAgain}>
              <RotateCw size={24} aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}
      </>
    );
  }

  const { lastPayment, payBlock, isPaymentOn, plans } = billing;
  const isJustPaid =
    isReturn &&
    lastPayment &&
    billing.checkedAt - new Date(lastPayment.paidAt).getTime() < JUST_PAID_MS;
  const canPay = isPaymentOn && !payBlock;
  const renewLink = supportEmailLink(
    `Renew ScanServe: ${restaurant.name}`,
    `Hi, I want to renew ScanServe for my café ${restaurant.name} (${window.location.host}/m/${restaurant.slug}).`,
  );

  return (
    <>
      {header}

      {isReturn && (
        <PaymentReturn
          payment={isJustPaid ? lastPayment : null}
          email={staff.email}
          isChecking={isLoading}
          onCheckAgain={checkAgain}
        />
      )}
      {loadError && <Alert>{loadError}</Alert>}

      <PlanStatus
        plan={restaurant.plan}
        lastPayment={lastPayment}
        payBlock={payBlock}
        restaurantName={restaurant.name}
        now={billing.checkedAt}
      />

      {!payBlock && (
        <section aria-labelledby="plans-title" className="flex flex-col gap-4">
          <h2 id="plans-title" className="text-h2">
            Choose a plan
          </h2>
          {!isPaymentOn && (
            <div className="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent-soft p-4">
              <p>Online payment is being set up. To renew now, email us and we will help.</p>
              <a
                href={renewLink}
                className="inline-flex min-h-12 items-center gap-2 self-start font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Mail size={20} aria-hidden="true" />
                Email us to renew
              </a>
            </div>
          )}
          {payError && <Alert>{payError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const isBest = plan.id === BEST_PLAN_ID;
              const isPaying = payingPlanId === plan.id;
              return (
                <PlanCard key={plan.id} plan={plan} isBest={isBest}>
                  <Button
                    variant={isBest ? 'accent' : 'primary'}
                    disabled={!canPay || payingPlanId !== null}
                    onClick={() => pay(plan.id)}
                  >
                    {isPaying ? (
                      <>
                        <LoaderCircle size={22} className="animate-spin" aria-hidden="true" />
                        Opening Razorpay…
                      </>
                    ) : (
                      `Pay ${formatRupees(plan.price)}`
                    )}
                  </Button>
                </PlanCard>
              );
            })}
          </div>
          <ul className="flex flex-col gap-2 text-base text-text-muted [&_li]:ml-5 [&_li]:list-disc">
            {FINE_PRINT.map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>
              See the{' '}
              <Link to="/refund-policy" className="font-semibold text-primary underline">
                Refund policy
              </Link>{' '}
              and the{' '}
              <Link to="/terms" className="font-semibold text-primary underline">
                Terms
              </Link>
              .
            </li>
          </ul>
        </section>
      )}
    </>
  );
}
