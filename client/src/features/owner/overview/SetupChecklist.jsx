import { ArrowRight, Circle, CircleCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getSetupStatus } from '../../../api/restaurant.js';
import Card from '../../../components/ui/Card.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { markSetup, readSetup } from '../../../lib/setupStorage.js';

const MIN_DISHES = 3;
const ROW_CLASS =
  'flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-primary';

// "Get your café ready" on the Overview: the five things a new owner does on day one, ticked as
// they happen. It hides itself once everything is done, or when the owner hides it.
export default function SetupChecklist() {
  const { restaurant, withAuth } = useAuth();
  const [saved, setSaved] = useState(() => readSetup(restaurant.id));
  const [status, setStatus] = useState(null);
  const isClosed = saved.isHidden || saved.isComplete;

  useEffect(() => {
    if (isClosed) return undefined;
    const controller = new AbortController();
    withAuth(getSetupStatus, { signal: controller.signal })
      .then((data) => !controller.signal.aborted && setStatus(data))
      // The checklist is a helper: if it cannot load, the dashboard simply goes without it.
      .catch(() => {});
    return () => controller.abort();
  }, [isClosed, withAuth]);

  const steps = status && [
    {
      key: 'dishes',
      label: 'Add your dishes',
      hint: `At least ${MIN_DISHES}, with prices`,
      isDone: status.dishCount >= MIN_DISHES,
      to: '/owner/menu',
    },
    {
      key: 'look',
      label: 'Add a cover photo or logo',
      hint: 'Customers see it first',
      isDone: Boolean(restaurant.coverUrl || restaurant.logoUrl),
      to: '/owner/settings',
    },
    {
      key: 'qr',
      label: 'Print the QR poster',
      hint: 'Put it where customers wait',
      isDone: Boolean(saved.qr),
      to: '/owner/qr',
    },
    {
      key: 'kitchen',
      label: 'Open the kitchen screen',
      hint: 'On the counter phone or tablet; tap Turn on sound',
      isDone: Boolean(saved.kitchen),
      to: '/kitchen',
    },
    {
      key: 'order',
      label: 'Place a test order',
      hint: 'Scan your QR with your own phone, then tap Ready in the kitchen',
      isDone: status.hasOrders,
      href: `/m/${restaurant.slug}`,
    },
  ];
  const doneCount = steps ? steps.filter((step) => step.isDone).length : 0;
  const isAllDone = Boolean(steps) && doneCount === steps.length;

  useEffect(() => {
    if (isAllDone) markSetup(restaurant.id, { isComplete: true });
  }, [isAllDone, restaurant.id]);

  if (isClosed || !steps || isAllDone) return null;

  const hide = () => {
    markSetup(restaurant.id, { isHidden: true });
    setSaved((current) => ({ ...current, isHidden: true }));
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-h2">Get your café ready</h2>
        <p className="text-text-muted">
          {doneCount} of {steps.length} done
        </p>
      </div>
      <ul className="flex flex-col">
        {steps.map((step) => {
          const body = (
            <>
              {step.isDone ? (
                <CircleCheck size={24} className="shrink-0 text-success" aria-hidden="true" />
              ) : (
                <Circle size={24} className="shrink-0 text-text-muted" aria-hidden="true" />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={`font-semibold ${step.isDone ? 'text-text-muted line-through' : ''}`}
                >
                  {step.label}
                  <span className="sr-only">{step.isDone ? ', done' : ', not done yet'}</span>
                </span>
                <span className="text-sm text-text-muted">{step.hint}</span>
              </span>
              <ArrowRight size={20} className="shrink-0 text-text-muted" aria-hidden="true" />
            </>
          );
          return (
            <li key={step.key}>
              {step.href ? (
                <a href={step.href} target="_blank" rel="noopener noreferrer" className={ROW_CLASS}>
                  {body}
                </a>
              ) : (
                <Link to={step.to} className={ROW_CLASS}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={hide}
        className="min-h-12 self-start font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
      >
        Hide this list
      </button>
    </Card>
  );
}
