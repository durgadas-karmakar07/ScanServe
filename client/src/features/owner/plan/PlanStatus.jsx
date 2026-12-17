import { CalendarCheck, CircleAlert, Mail } from 'lucide-react';
import { formatDate, formatRupees } from '../../../lib/format.js';
import { supportEmailLink } from '../../../lib/support.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const TONES = {
  danger: 'border-danger/30 bg-danger/10 text-danger',
  normal: 'border-border bg-surface text-text',
};

// What the café's ScanServe plan is right now, in one box at the top of the Plan page.
export default function PlanStatus({ plan, lastPayment, payBlock, restaurantName, now }) {
  const isTrial = !lastPayment;
  let tone = 'normal';
  let title;
  let text;

  if (payBlock === 'paused') {
    tone = 'danger';
    title = 'Your café is paused by ScanServe';
    text = 'Customers can see your menu but cannot order. Please email us to sort it out.';
  } else if (payBlock === 'no-end-date') {
    title = 'Your café has no end date';
    text = 'There is nothing to pay. Customers can order as usual.';
  } else if (!plan.isActive) {
    tone = 'danger';
    title = isTrial
      ? `Your free month ended on ${formatDate(plan.endsAt)}`
      : `Your plan ended on ${formatDate(plan.endsAt)}`;
    text =
      'Customers can see your menu but cannot order, and the rest of your owner area is closed. Your menu and orders are safe: choose a plan below and your café opens again as soon as the payment goes through.';
  } else {
    const daysLeft = Math.max(1, Math.ceil((new Date(plan.endsAt).getTime() - now) / DAY_MS));
    title = `${isTrial ? 'Free trial' : 'Paid plan'}: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;
    text = `Customers can order until ${formatDate(plan.endsAt)}. Pay before then to keep going without a break; the time you pay for is added after this date.`;
  }

  const Icon = tone === 'danger' ? CircleAlert : CalendarCheck;
  const helpLink =
    payBlock === 'paused'
      ? supportEmailLink(
          `ScanServe: ${restaurantName} is paused`,
          `Hi, my café ${restaurantName} is paused on ScanServe.`,
        )
      : null;

  return (
    <section
      aria-label="Your plan now"
      className={`flex flex-col gap-3 rounded-card border p-5 ${TONES[tone]}`}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <h2 className="flex items-start gap-2 text-h2">
        <Icon size={26} className="mt-0.5 shrink-0" aria-hidden="true" />
        {title}
      </h2>
      <p className={tone === 'danger' ? '' : 'text-text-muted'}>{text}</p>
      {lastPayment && (
        <p className="text-base text-text-muted">
          Last payment: {formatRupees(lastPayment.amount)} on {formatDate(lastPayment.paidAt)}
        </p>
      )}
      {helpLink && (
        <a
          href={helpLink}
          className="inline-flex min-h-12 items-center gap-2 self-start font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Mail size={20} aria-hidden="true" />
          Email ScanServe
        </a>
      )}
    </section>
  );
}
