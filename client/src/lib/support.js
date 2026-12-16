// ScanServe's customer service email: help, renewals and the contact on the Terms and Privacy
// pages. VITE_SUPPORT_EMAIL can change it; without it the official address is used. No phone
// number is shown anywhere.
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'scanserve.official@gmail.com';

// A mailto link that opens the email app with the subject (and the first lines) already typed.
export function supportEmailLink(subject, body = '') {
  const params = new URLSearchParams(body ? { subject, body } : { subject });
  // Mail apps show "+" literally, so spaces are written as %20.
  return `mailto:${SUPPORT_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}
