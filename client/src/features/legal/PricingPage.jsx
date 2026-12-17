import { Check } from 'lucide-react';
import { Link } from 'react-router';
import PlanCard from '../../components/PlanCard.jsx';
import { formatRupees } from '../../lib/format.js';
import { MONTHLY_PRICE, PLANS, TRIAL_DAYS } from '../../lib/plans.js';
import { useOwnerEntry } from '../landing/useOwnerEntry.js';
import LegalLayout, { LegalContact, LegalSection } from './LegalLayout.jsx';

const BEST_PLAN_ID = '1-year';

const INCLUDED = [
  'QR menu with dish photos, categories and sold-out switches',
  'Unlimited orders, with no commission on your sales',
  'Live kitchen screen with a sound for every new order',
  'Customers pay after eating by UPI or cash; an Unpaid list for the rest',
  'Optional "Pay online" through your own Razorpay account',
  'Daily totals, a nightly report email and new-order alerts on your phone',
  'Help by email',
];

const CTA_CLASS =
  'inline-flex min-h-13 w-full items-center justify-center rounded-full px-6 text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2';

// /pricing — what ScanServe costs after the free trial, for café owners (and for Razorpay's
// review of the website). The same prices the server charges (lib/plans.js).
export default function PricingPage() {
  const entry = useOwnerEntry();
  const action = entry.isOwner
    ? { to: '/owner/plan', label: 'Choose on your Plan page' }
    : { to: '/owner/register', label: `Start ${TRIAL_DAYS} days free` };

  return (
    <LegalLayout
      title="Pricing"
      intro={`Every café starts with ${TRIAL_DAYS} days free, with every feature and no payment details. After that, choose how long to pay for: from ${formatRupees(MONTHLY_PRICE)} a month, and less when you pay for longer.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {PLANS.map((plan) => {
          const isBest = plan.id === BEST_PLAN_ID;
          return (
            <PlanCard key={plan.id} plan={plan} isBest={isBest}>
              <Link
                to={action.to}
                className={`${CTA_CLASS} ${isBest ? 'bg-accent hover:bg-accent-hover focus-visible:outline-white' : 'bg-primary hover:bg-primary-hover focus-visible:outline-primary'}`}
              >
                {action.label}
              </Link>
            </PlanCard>
          );
        })}
      </div>

      <LegalSection title="Every plan includes">
        <ul className="!gap-3 [&_li]:!ml-0 [&_li]:!list-none">
          {INCLUDED.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check size={22} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title="How paying works">
        <ul>
          <li>
            When your free month ends, open Plan in your owner area and pick a plan. You pay once,
            in advance, on Razorpay&apos;s secure page by UPI, card, net banking or wallet.
          </li>
          <li>
            Your café opens for the time you paid for as soon as Razorpay confirms the payment, and
            you get a receipt by email.
          </li>
          <li>
            Paying before your plan ends loses nothing: the new time is added after your current end
            date.
          </li>
          <li>
            There is no automatic renewal. We email you a week and a day before your plan ends.
          </li>
          <li>The price you see is the price you pay.</li>
        </ul>
      </LegalSection>

      <LegalSection title="If you do not renew">
        <p>
          Customers can still see your menu but cannot order, and your owner area shows only the
          Plan page. Your menu and orders are kept, and everything opens again as soon as you pay.
          Read the{' '}
          <Link to="/refund-policy" className="font-semibold text-primary underline">
            Refund policy
          </Link>{' '}
          for refunds and cancelling.
        </p>
      </LegalSection>

      <LegalSection title="Questions">
        <p>
          Email us at <LegalContact />
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
