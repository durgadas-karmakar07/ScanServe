import { KeyRound, LoaderCircle, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { requestPasswordReset, resetPassword } from '../../api/auth.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import PasswordInput from '../../components/ui/PasswordInput.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useFocusFirstError } from '../../hooks/useFocusFirstError.js';
import AuthLayout, { AUTH_LINK_CLASS } from './AuthLayout.jsx';

// How long before "Send a new code" works again.
const RESEND_SECONDS = 60;

// /owner/forgot-password — step 1: the email; step 2: the 6-digit code from the email and a new
// password. Success logs the owner in. The first answer is the same for any email, so this page
// never shows whether an email has an account.
export default function ForgotPasswordPage() {
  const { status, startSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [form, setForm] = useState({
    email: location.state?.email ?? '',
    code: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const { formRef, alertRef } = useFocusFirstError(formError);

  useEffect(() => {
    document.title = 'Forgot password · ScanServe';
  }, []);

  useEffect(() => {
    if (waitSeconds <= 0) return undefined;
    const timer = setTimeout(() => setWaitSeconds((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [waitSeconds]);

  if (status === 'authenticated') return <Navigate to="/owner" replace />;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const fail = (err) => {
    setFieldErrors(err.fields ?? {});
    setFormError({ message: err.message });
  };

  const sendCode = async (event) => {
    event?.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setIsBusy(true);
    try {
      await requestPasswordReset(form.email);
      setStep('code');
      setWaitSeconds(RESEND_SECONDS);
    } catch (err) {
      fail(err);
    } finally {
      setIsBusy(false);
    }
  };

  const setNewPassword = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    if (form.newPassword !== form.confirmPassword) {
      fail({
        message: 'Please check the highlighted fields.',
        fields: { confirmPassword: 'The two new passwords are not the same' },
      });
      return;
    }
    setIsBusy(true);
    try {
      const session = await resetPassword(form);
      startSession(session);
      navigate('/owner', { replace: true });
    } catch (err) {
      fail(err);
      setIsBusy(false);
    }
  };

  const busyIcon = <LoaderCircle size={24} className="animate-spin" aria-hidden="true" />;

  return (
    <AuthLayout
      title="Forgot password"
      subtitle={
        step === 'email'
          ? 'We will email you a 6-digit code to set a new password.'
          : 'Type the code from the email and choose a new password.'
      }
      footer={
        <>
          Remembered it?{' '}
          <Link to="/owner/login" className={AUTH_LINK_CLASS}>
            Log in
          </Link>
        </>
      }
    >
      {step === 'email' ? (
        <form ref={formRef} className="flex flex-col gap-4" onSubmit={sendCode} noValidate>
          {formError && <Alert ref={alertRef}>{formError.message}</Alert>}
          <Input
            id="reset-email"
            name="email"
            type="email"
            label="Email you log in with"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={form.email}
            onChange={updateField}
            error={fieldErrors.email}
          />
          <Button type="submit" disabled={!form.email || isBusy}>
            {isBusy ? busyIcon : <Mail size={24} aria-hidden="true" />}
            {isBusy ? 'Sending…' : 'Send code'}
          </Button>
        </form>
      ) : (
        <form ref={formRef} className="flex flex-col gap-4" onSubmit={setNewPassword} noValidate>
          <p className="text-base text-text-muted" role="status">
            If <strong className="break-all text-text">{form.email}</strong> has a ScanServe
            account, we sent it a code. It works for 10 minutes. Not there? Check Spam.
          </p>
          {formError && <Alert ref={alertRef}>{formError.message}</Alert>}
          <Input
            id="reset-code"
            name="code"
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={form.code}
            onChange={updateField}
            error={fieldErrors.code}
          />
          <PasswordInput
            id="reset-new-password"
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
            id="reset-confirm-password"
            name="confirmPassword"
            label="New password again"
            autoComplete="new-password"
            required
            value={form.confirmPassword}
            onChange={updateField}
            error={fieldErrors.confirmPassword}
          />
          <Button
            type="submit"
            disabled={!form.code || !form.newPassword || !form.confirmPassword || isBusy}
          >
            {isBusy ? busyIcon : <KeyRound size={24} aria-hidden="true" />}
            {isBusy ? 'Saving…' : 'Set new password'}
          </Button>
          <div className="flex flex-wrap justify-between gap-x-4">
            <button
              type="button"
              className={AUTH_LINK_CLASS}
              disabled={waitSeconds > 0 || isBusy}
              onClick={() => sendCode()}
            >
              {waitSeconds > 0 ? `Send a new code in ${waitSeconds}s` : 'Send a new code'}
            </button>
            <button
              type="button"
              className={AUTH_LINK_CLASS}
              onClick={() => {
                setStep('email');
                setFormError(null);
                setFieldErrors({});
              }}
            >
              Use a different email
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
