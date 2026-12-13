import { KeyRound, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { changePassword } from '../../api/auth.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import PasswordInput from '../../components/ui/PasswordInput.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useFocusFirstError } from '../../hooks/useFocusFirstError.js';
import { useToast } from '../../hooks/useToast.js';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

// Settings → Change password. Every other login (other phones, the kitchen screen) ends; this
// device gets a new token from the answer and stays logged in.
export default function ChangePasswordCard() {
  const { withAuth, startSession } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const { formRef, alertRef } = useFocusFirstError(formError);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    // Checked here only: the server never needs the repeated password.
    if (form.newPassword !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'The two new passwords are not the same' });
      setFormError({ message: 'Please check the highlighted fields.' });
      return;
    }

    setIsSaving(true);
    try {
      const session = await withAuth(changePassword, {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      startSession(session);
      setForm(EMPTY_FORM);
      showToast('Password changed. Other devices must log in again.');
    } catch (err) {
      setFieldErrors(err.fields ?? {});
      setFormError({ message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const isComplete = Object.values(form).every((value) => value !== '');

  return (
    <Card>
      <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-1">
          <h2 className="text-h2">Change password</h2>
          <p className="text-base text-text-muted">
            Other phones and the kitchen screen will need to log in again with the new password.
          </p>
        </div>
        {formError && <Alert ref={alertRef}>{formError.message}</Alert>}
        <PasswordInput
          id="current-password"
          name="currentPassword"
          label="Current password"
          autoComplete="current-password"
          required
          value={form.currentPassword}
          onChange={updateField}
          error={fieldErrors.currentPassword}
        />
        <PasswordInput
          id="new-password"
          name="newPassword"
          label="New password"
          hint="At least 8 characters"
          autoComplete="new-password"
          required
          value={form.newPassword}
          onChange={updateField}
          error={fieldErrors.newPassword}
        />
        <PasswordInput
          id="confirm-password"
          name="confirmPassword"
          label="New password again"
          autoComplete="new-password"
          required
          value={form.confirmPassword}
          onChange={updateField}
          error={fieldErrors.confirmPassword}
        />
        <Button type="submit" variant="secondary" disabled={!isComplete || isSaving}>
          {isSaving ? (
            <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound size={24} aria-hidden="true" />
          )}
          {isSaving ? 'Saving…' : 'Change password'}
        </Button>
      </form>
    </Card>
  );
}
