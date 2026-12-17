import { formatRupees } from '../lib/format.js';
import { fullPrice, pricePerMonth, savingPercent } from '../lib/plans.js';

// One ScanServe plan: length, price, the price per month, and for longer plans the month-by-month
// price crossed out with the real saving. isBest marks the yearly plan. children: the action
// (Pay on the owner's Plan page, Start free trial on the Pricing page).
export default function PlanCard({ plan, isBest = false, children }) {
  const saving = savingPercent(plan);
  return (
    <article
      aria-label={`${plan.label} plan`}
      className={`relative flex flex-col gap-4 rounded-card p-5 shadow-card ${isBest ? 'bg-night text-white' : 'bg-surface'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-h2">{plan.label}</h3>
        {isBest ? (
          <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-white">
            Best value
          </span>
        ) : (
          saving > 0 && (
            <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-hover">
              Save {saving}%
            </span>
          )
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-serif text-section leading-none tabular-nums">
            {formatRupees(plan.price)}
          </span>
          {saving > 0 && (
            <span className={`text-lg ${isBest ? 'text-white/60' : 'text-text-muted'}`}>
              <span className="sr-only">instead of </span>
              <s>{formatRupees(fullPrice(plan))}</s>
            </span>
          )}
        </p>
        <p className={isBest ? 'text-white/75' : 'text-text-muted'}>
          {plan.months === 1
            ? 'One month at a time'
            : `${formatRupees(pricePerMonth(plan))} a month${isBest ? `, save ${saving}%` : ''}`}
        </p>
      </div>
      <div className="mt-auto">{children}</div>
    </article>
  );
}
