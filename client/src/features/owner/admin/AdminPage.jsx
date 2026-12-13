import { LoaderCircle, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { getCafes, updateCafePlan } from '../../../api/admin.js';
import Alert from '../../../components/ui/Alert.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import CafeCard from './CafeCard.jsx';
import ResetPasswordSheet from './ResetPasswordSheet.jsx';

const DAY_MS = 24 * 60 * 60 * 1000;

const CHANGE_TOAST = {
  addDays: (cafe, change) => `${cafe.name}: +${change.addDays} days`,
  hasNoEndDate: (cafe) => `${cafe.name}: no end date`,
  isSuspended: (cafe, change) => `${cafe.name} ${change.isSuspended ? 'paused' : 'resumed'}`,
};

const matches = (cafe, query) =>
  [cafe.name, cafe.slug, cafe.owner?.email, cafe.owner?.name]
    .filter(Boolean)
    .some((text) => text.toLowerCase().includes(query));

// /owner/admin — the ScanServe operator's page: every café, its plan and use, and buttons to
// add paid time, pause a café that has not paid, or reset an owner's forgotten password.
export default function AdminPage() {
  const { staff, withAuth } = useAuth();
  const { showToast } = useToast();
  const [list, setList] = useState({ status: 'loading', cafes: [], loadedAt: 0, error: null });
  const [loadCount, setLoadCount] = useState(0);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [resetCafe, setResetCafe] = useState(null);

  useEffect(() => {
    document.title = 'Admin · ScanServe';
  }, []);

  useEffect(() => {
    if (!staff.isAdmin) return undefined;
    const controller = new AbortController();
    withAuth(getCafes, { signal: controller.signal })
      .then(({ cafes }) => {
        if (controller.signal.aborted) return;
        setList({ status: 'ready', cafes, loadedAt: Date.now(), error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setList((current) => ({ ...current, status: 'error', error: err }));
      });
    return () => controller.abort();
  }, [staff.isAdmin, withAuth, loadCount]);

  if (!staff.isAdmin) return <Navigate to="/owner/overview" replace />;

  const change = async (cafe, planChange) => {
    if (busyId) return;
    setBusyId(cafe.id);
    try {
      const { cafe: saved } = await withAuth(updateCafePlan, cafe.id, planChange);
      setList((current) => ({
        ...current,
        cafes: current.cafes.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)),
      }));
      const key = Object.keys(planChange)[0];
      showToast(CHANGE_TOAST[key](cafe, planChange));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const search = query.trim().toLowerCase();
  const shown = search ? list.cafes.filter((cafe) => matches(cafe, search)) : list.cafes;
  const soon = list.loadedAt + 7 * DAY_MS;
  const counts = {
    active: list.cafes.filter((cafe) => cafe.plan.isActive).length,
    endingSoon: list.cafes.filter(
      (cafe) => cafe.plan.isActive && cafe.plan.endsAt && new Date(cafe.plan.endsAt) < soon,
    ).length,
    stopped: list.cafes.filter((cafe) => !cafe.plan.isActive).length,
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Admin</h1>
        <p className="text-text-muted">
          Every café on ScanServe. Add paid time when an owner pays you, pause a café that has not
          paid, or reset a forgotten password.
        </p>
      </div>

      {list.status === 'loading' && (
        <p className="flex items-center gap-3 text-text-muted" role="status">
          <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />
          Loading cafés…
        </p>
      )}

      {list.status === 'error' && (
        <div className="flex flex-col gap-3">
          <Alert>{list.error.message}</Alert>
          <Button
            variant="secondary"
            isFullWidth={false}
            className="self-start"
            onClick={() => setLoadCount((count) => count + 1)}
          >
            <RotateCw size={24} aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}

      {list.status === 'ready' && (
        <>
          <p className="font-semibold" role="status">
            {list.cafes.length} cafés · {counts.active} can take orders · {counts.endingSoon} end
            within 7 days · {counts.stopped} ended or paused
          </p>
          <Input
            id="admin-search"
            type="search"
            label="Search"
            hint="Café name, link or owner email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {shown.length === 0 ? (
            <p className="text-text-muted">No café matches “{query}”.</p>
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2" aria-label="Cafés, newest first">
              {shown.map((cafe) => (
                <li key={cafe.id}>
                  <CafeCard
                    cafe={cafe}
                    isBusy={busyId === cafe.id}
                    onChange={(planChange) => change(cafe, planChange)}
                    onReset={() => setResetCafe(cafe)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {resetCafe && <ResetPasswordSheet cafe={resetCafe} onClose={() => setResetCafe(null)} />}
    </>
  );
}
