// ScanServe's plans for cafés, paid in advance into ScanServe's own Razorpay account after the
// free trial. Prices are whole rupees. Longer plans cost less per month; the saving shown to
// owners is measured against paying month by month, so it is always a real saving.
// client/src/lib/plans.js shows the same list on the website (a test checks they match).
export const MONTHLY_PRICE = 299;

export const PLANS = Object.freeze([
  { id: '1-month', label: '1 month', months: 1, days: 30, price: 299 },
  { id: '3-months', label: '3 months', months: 3, days: 90, price: 897 },
  { id: '6-months', label: '6 months', months: 6, days: 180, price: 1399 },
  { id: '1-year', label: '1 year', months: 12, days: 365, price: 2399 },
]);

export const PLAN_IDS = PLANS.map((plan) => plan.id);

export const findPlan = (id) => PLANS.find((plan) => plan.id === id) ?? null;

// How much less a plan costs than the same months paid one by one, in whole percent (rounded
// down, so it is never overstated). 0 for the monthly plan.
export function savingPercent(plan) {
  const fullPrice = plan.months * MONTHLY_PRICE;
  return Math.floor(((fullPrice - plan.price) * 100) / fullPrice);
}
