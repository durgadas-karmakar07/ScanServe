import { CalendarPlus, ExternalLink, KeyRound, Pause, Play } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import Card from '../../../components/ui/Card.jsx';
import { formatDate } from '../../../lib/format.js';

// The plan in words and colour (Design.md: never colour alone).
function planBadge(plan) {
  if (plan.isSuspended) return <Badge tone="danger">Paused</Badge>;
  if (!plan.endsAt) return <Badge tone="success">No end date</Badge>;
  if (!plan.isActive) return <Badge tone="danger">Ended {formatDate(plan.endsAt)}</Badge>;
  return <Badge tone="info">Ends {formatDate(plan.endsAt)}</Badge>;
}

// One café on the admin page, with its plan buttons. onChange(change) sends a plan change;
// onReset opens the password reset.
export default function CafeCard({ cafe, isBusy, onChange, onReset }) {
  const busy = isBusy || undefined;
  const label = `for ${cafe.name}`;
  return (
    <Card className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-h2 break-words">{cafe.name}</h2>
          <a
            href={`/m/${cafe.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-1 text-base font-semibold break-all text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            /m/{cafe.slug}
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        </div>
        {planBadge(cafe.plan)}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-base">
        <dt className="text-text-muted">Owner</dt>
        <dd className="min-w-0 break-words">
          {cafe.owner ? `${cafe.owner.name} · ${cafe.owner.email}` : 'No owner'}
        </dd>
        <dt className="text-text-muted">Joined</dt>
        <dd>{formatDate(cafe.createdAt)}</dd>
        <dt className="text-text-muted">Orders, last 30 days</dt>
        <dd className="tabular-nums">
          {cafe.ordersLast30Days}
          {cafe.lastOrderAt && ` (last on ${formatDate(cafe.lastOrderAt)})`}
        </dd>
        <dt className="text-text-muted">Taking orders</dt>
        <dd>{cafe.isAcceptingOrders ? 'Switched on' : 'Switched off by the owner'}</dd>
      </dl>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Button size="compact" aria-disabled={busy} onClick={() => onChange({ addDays: 30 })}>
          <CalendarPlus size={20} aria-hidden="true" />
          +30 days<span className="sr-only"> {label}</span>
        </Button>
        <Button size="compact" aria-disabled={busy} onClick={() => onChange({ addDays: 365 })}>
          <CalendarPlus size={20} aria-hidden="true" />
          +1 year<span className="sr-only"> {label}</span>
        </Button>
        <Button
          variant="secondary"
          size="compact"
          aria-disabled={busy}
          onClick={() => onChange({ isSuspended: !cafe.plan.isSuspended })}
        >
          {cafe.plan.isSuspended ? (
            <Play size={20} aria-hidden="true" />
          ) : (
            <Pause size={20} aria-hidden="true" />
          )}
          {cafe.plan.isSuspended ? 'Resume' : 'Pause'}
          <span className="sr-only"> {label}</span>
        </Button>
        <Button variant="secondary" size="compact" aria-disabled={busy} onClick={onReset}>
          <KeyRound size={20} aria-hidden="true" />
          Reset password<span className="sr-only"> {label}</span>
        </Button>
      </div>
      {cafe.plan.endsAt && (
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => onChange({ hasNoEndDate: true })}
          className="min-h-12 self-start text-base font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
        >
          Remove end date<span className="sr-only"> {label}</span>
        </button>
      )}
    </Card>
  );
}
