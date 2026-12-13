// The ScanServe operator's WhatsApp number: country code and number, digits only, for example
// 919812345678. It is public (shown on the site). When it is not set, WhatsApp buttons are hidden.
const SUPPORT_NUMBER = (import.meta.env.VITE_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');

export const hasSupportWhatsApp = /^\d{10,15}$/.test(SUPPORT_NUMBER);

// A wa.me link that opens WhatsApp with the message already typed, or null without a number.
export function supportWhatsAppLink(message) {
  if (!hasSupportWhatsApp) return null;
  return `https://wa.me/${SUPPORT_NUMBER}?text=${encodeURIComponent(message)}`;
}
