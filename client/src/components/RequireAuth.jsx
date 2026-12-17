import { LoaderCircle, RotateCw } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Alert from './ui/Alert.jsx';
import Button from './ui/Button.jsx';

// Pages a café can open while its ScanServe plan has ended: the Plan page (to pay) and, for the
// ScanServe operator, the admin page. The server closes the rest too (402 PLAN_ENDED).
const OPEN_WHEN_LOCKED = ['/owner/plan', '/owner/admin'];

// Wraps owner-only routes: shows them when logged in, sends everyone else to the login page, and
// a café whose plan has ended to the Plan page.
export default function RequireAuth() {
  const { status, error, retry, restaurant } = useAuth();
  const location = useLocation();

  if (status === 'authenticated') {
    if (!restaurant.plan.isActive && !OPEN_WHEN_LOCKED.includes(location.pathname)) {
      return <Navigate to="/owner/plan" replace />;
    }
    return <Outlet />;
  }
  if (status === 'anonymous') {
    return <Navigate to="/owner/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center gap-4 px-4 text-center"
      aria-live="polite"
    >
      {status === 'loading' ? (
        <>
          <LoaderCircle size={24} className="animate-spin text-primary" aria-hidden="true" />
          <p className="font-semibold">Loading your café…</p>
          <p className="text-sm text-text-muted">The server can take up to a minute to wake up.</p>
        </>
      ) : (
        <>
          <Alert>{error}</Alert>
          <Button onClick={retry}>
            <RotateCw size={24} aria-hidden="true" />
            Try again
          </Button>
        </>
      )}
    </main>
  );
}
