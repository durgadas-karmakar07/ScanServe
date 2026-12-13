const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

// Money is stored as whole rupees; text for emails and alerts, e.g. "₹1,250".
export const formatRupeesText = (amount) => rupees.format(amount);
