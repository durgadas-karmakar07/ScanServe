import { MessageCircle } from 'lucide-react';
import { formatRupees } from '../../../lib/format.js';

// "Send today's report on WhatsApp": opens WhatsApp with today's numbers already typed, so the
// owner picks a chat (themselves, a partner, the accountant) and taps send. Free: a wa.me link,
// no WhatsApp API.
export default function ShareReportButton({ restaurantName, summary }) {
  if (!summary) return null;
  const { today, open } = summary;
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const lines = [
    `*${restaurantName}* · ${date}`,
    `Orders: ${today.orders}`,
    `Collected: ${formatRupees(today.paidAmount)} (cash ${formatRupees(today.cashAmount)}, UPI ${formatRupees(today.upiAmount)}${today.onlineAmount ? `, online ${formatRupees(today.onlineAmount)}` : ''})`,
    `Unpaid: ${formatRupees(open.unpaidAmount)} (${open.readyCount} ${open.readyCount === 1 ? 'order' : 'orders'})`,
  ];
  if (open.toCheckCount) lines.push(`Payments to check: ${open.toCheckCount}`);
  if (today.cancelled) lines.push(`Cancelled: ${today.cancelled}`);
  const link = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center gap-2 self-start rounded-full border border-border bg-surface px-5 font-semibold hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <MessageCircle size={20} aria-hidden="true" />
      Send today&apos;s report on WhatsApp
    </a>
  );
}
