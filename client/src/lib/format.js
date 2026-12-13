const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

// Money is stored as whole rupees; this is the one place it becomes text (Rules.md section 2).
export const formatRupees = (amount) => rupees.format(amount);

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

// A calendar date for plans and sign-ups, e.g. "11 Jan 2027".
export const formatDate = (iso) => dateFormat.format(new Date(iso));
