import { Copy, KeyRound, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { resetOwnerPassword } from '../../../api/admin.js';
import Alert from '../../../components/ui/Alert.jsx';
import Button from '../../../components/ui/Button.jsx';
import PasswordInput from '../../../components/ui/PasswordInput.jsx';
import Sheet from '../../../components/ui/Sheet.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';

// Admin → "Forgot password" for an owner: the admin types their own password, and gets a
// temporary password to send the owner (by email or phone). It is shown only here, only once.
export default function ResetPasswordSheet({ cafe, onClose }) {
  const { withAuth } = useAuth();
  const { showToast } = useToast();
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    try {
      setResult(await withAuth(resetOwnerPassword, cafe.id, adminPassword));
      setAdminPassword('');
    } catch (err) {
      setError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.temporaryPassword);
      showToast('Temporary password copied');
    } catch {
      showToast('Could not copy. Please write it down.', 'error');
    }
  };

  return (
    <Sheet title={`Reset password for ${cafe.name}`} isBusy={isBusy} onClose={onClose}>
      {result ? (
        <>
          <p>
            Send this temporary password to <strong className="break-all">{result.email}</strong>.
            They log in with it, and ScanServe asks them to choose their own.
          </p>
          <p className="rounded-xl bg-surface p-4 text-center font-mono text-h1 tracking-widest select-all">
            {result.temporaryPassword}
          </p>
          <Button onClick={copy}>
            <Copy size={24} aria-hidden="true" />
            Copy temporary password
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <p className="text-text-muted">
            The owner is logged out everywhere. Type your own admin password to continue.
          </p>
          {error && !error.fields && <Alert>{error.message}</Alert>}
          <PasswordInput
            id="admin-password"
            name="adminPassword"
            label="Your password"
            autoComplete="current-password"
            required
            autoFocus
            value={adminPassword}
            onChange={(event) => setAdminPassword(event.target.value)}
            error={error?.fields?.adminPassword}
          />
          <Button type="submit" disabled={!adminPassword || isBusy}>
            {isBusy ? (
              <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound size={24} aria-hidden="true" />
            )}
            {isBusy ? 'Resetting…' : 'Reset password'}
          </Button>
          <Button variant="secondary" disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
        </form>
      )}
    </Sheet>
  );
}
