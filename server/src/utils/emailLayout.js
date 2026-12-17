import { env } from '../config/env.js';

// Café, dish and owner names are typed by people, so they are escaped before going into email HTML.
export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );

// Lines of "label: value" as plain text and as a simple HTML table. Optional: intro, a sentence
// above the table, and link { href, label }, a button under it (always our own site).
export function asEmail(title, lines, footer, { intro, link } = {}) {
  const text = [
    title,
    '',
    ...(intro ? [intro, ''] : []),
    ...lines.map(([label, value]) => `${label}: ${value}`),
    ...(link ? ['', `${link.label}: ${link.href}`] : []),
    '',
    footer,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
  const rows = lines
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#6b5f57">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  const button = link
    ? `<p style="margin:20px 0"><a href="${escapeHtml(link.href)}" style="display:inline-block;` +
      'background:#3e4a24;color:#ffffff;padding:12px 24px;border-radius:999px;' +
      `font-weight:bold;text-decoration:none">${escapeHtml(link.label)}</a></p>`
    : '';
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:16px;color:#1c1714">' +
    `<p style="font-size:20px;font-weight:bold">${escapeHtml(title)}</p>` +
    (intro ? `<p>${escapeHtml(intro)}</p>` : '') +
    `<table style="border-collapse:collapse">${rows}</table>` +
    button +
    `<p style="color:#6b5f57;font-size:14px">${escapeHtml(footer)}</p></div>`;
  return { text, html };
}

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: env.TZ_BUSINESS,
});

// A date and time for emails in the café's time zone, e.g. "17 Jan 2027, 10:30 pm".
export const formatDateTimeText = (date) => dateTimeFormat.format(date);
