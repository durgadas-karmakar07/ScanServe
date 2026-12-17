// ScanServe's plans for cafés after the 30-day free trial, as shown on the Pricing page. The
// server has the same list (server/src/config/plans.js) and charges only from its own copy; a
// server test checks that the two match. Prices are whole rupees.
export const MONTHLY_PRICE = 299;
export const TRIAL_DAYS = 30;

export const PLANS = Object.freeze([
  { id: '1-month', label: '1 month', months: 1, days: 30, price: 299 },
  { id: '3-months', label: '3 months', months: 3, days: 90, price: 897 },
  { id: '6-months', label: '6 months', months: 6, days: 180, price: 1399 },
  { id: '1-year', label: '1 year', months: 12, days: 365, price: 2399 },
]);

// What the same months cost paid one by one: the crossed-out price next to a longer plan.
export const fullPrice = (plan) => plan.months * MONTHLY_PRICE;

// The saving against paying month by month, in whole percent (rounded down, never overstated).
export function savingPercent(plan) {
  const full = fullPrice(plan);
  return Math.floor(((full - plan.price) * 100) / full);
}

// The price per month, rounded to a whole rupee, e.g. ₹200 for the yearly plan.
export const pricePerMonth = (plan) => Math.round(plan.price / plan.months);
