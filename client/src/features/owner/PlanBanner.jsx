import { CircleAlert, CreditCard, KeyRound, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import { formatDate } from '../../lib/format.js';
import { supportEmailLink } from '../../lib/support.js';

const DAY_MS = 24 * 60 * 60 * 1000;
// Start reminding the owner this many days before the plan ends.
const REMIND_DAYS = 7;

const TONES = {
  danger: 'border-danger/30 bg-danger/10 text-danger',
  warning: 'border-accent/30 bg-accent-soft text-text',
};

const LINK_CLASS =
  'inline-flex min-h-12 items-center gap-2 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary';

// What to tell the owner about their ScanServe plan, or null when all is well.
function planMessage(plan, now) {
  if (plan.isSuspended) {
    return {
      tone: 'danger',
      text: 'Your café is paused by ScanServe. Customers can see your menu but cannot order.',
      action: 'Email ScanServe',
      isEmail: true,
    };
  }
  if (!plan.isActive) {
    return {
      tone: 'danger',
      text: `Your ScanServe plan ended on ${formatDate(plan.endsAt)}. Customers can see your menu but cannot order until you renew.`,
      action: 'Choose a plan',
    };
  }
  if (!plan.endsAt) return null;
  const daysLeft = Math.ceil((new Date(plan.endsAt).getTime() - now) / DAY_MS);
  if (daysLeft > REMIND_DAYS) return null;
  return {
    tone: 'warning',
    text: `Your ScanServe plan ends ${daysLeft <= 1 ? 'tomorrow' : `in ${daysLeft} days`}, on ${formatDate(plan.endsAt)}. Renew to keep taking orders.`,
    action: 'Choose a plan',
  };
}

// Owner area, above every page: a reminder before the plan ends, a warning when customers can no
// longer order, and a nudge to replace a temporary password from the admin.
export default function PlanBanner() {
  const { staff, restaurant } = useAuth();
  const { pathname } = useLocation();
  const [now] = useState(() => Date.now());
  // The Plan page says all of this itself.
  const message =
    restaurant.plan && pathname !== '/owner/plan' ? planMessage(restaurant.plan, now) : null;
  const contactLink = supportEmailLink(
    `ScanServe: ${restaurant.name} is paused`,
    `Hi, my café ${restaurant.name} (${window.location.host}/m/${restaurant.slug}) is paused on ScanServe.`,
  );

  return (
    <>
      {staff.hasTemporaryPassword && (
        <div className="flex flex-col gap-1 rounded-xl border border-accent/30 bg-accent-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <KeyRound size={24} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            You logged in with a temporary password. Choose your own now.
          </p>
          <Link to="/owner/settings" className={`${LINK_CLASS} text-primary`}>
            Change password
          </Link>
        </div>
      )}
      {message && (
        <div
          role={message.tone === 'danger' ? 'alert' : 'status'}
          className={`flex flex-col gap-1 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${TONES[message.tone]}`}
        >
          <p className="flex items-start gap-2">
            <CircleAlert size={24} className="mt-0.5 shrink-0" aria-hidden="true" />
            {message.text}
          </p>
          {message.isEmail ? (
            <a href={contactLink} className={LINK_CLASS}>
              <Mail size={20} aria-hidden="true" />
              {message.action}
            </a>
          ) : (
            <Link to="/owner/plan" className={LINK_CLASS}>
              <CreditCard size={20} aria-hidden="true" />
              {message.action}
            </Link>
          )}
        </div>
      )}
    </>
  );
}
