import { env } from '../config/env.js';

const SEND_TIMEOUT_MS = 10_000;

export const isEmailEnabled = Boolean(env.BREVO_API_KEY && env.MAIL_FROM_EMAIL);

// Sends one email through Brevo's transactional API over HTTPS (no SMTP: Render's free plan
// blocks those ports). Throws if Brevo does not accept it; the API key is never logged.
export async function sendEmail({ to, subject, text, html }) {
  if (!isEmailEnabled) throw new Error('Email is not configured');
  const response = await fetch(env.BREVO_API_URL, {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: env.MAIL_FROM_NAME, email: env.MAIL_FROM_EMAIL },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) {
    // Brevo's own reason (for example "Key not found" or an unrecognised IP), never the key.
    const reason = await response
      .json()
      .then((body) => String(body?.message ?? '').slice(0, 200))
      .catch(() => '');
    throw new Error(
      `Brevo refused the email (HTTP ${response.status})${reason ? `: ${reason}` : ''}`,
    );
  }
}
