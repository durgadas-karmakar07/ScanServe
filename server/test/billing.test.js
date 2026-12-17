import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import { after, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startFakeBrevo, useApi } from './helpers.js';

// A stand-in for ScanServe's own Razorpay account on this computer: it knows one made-up live
// key pair, makes payment links and lets a test mark them paid. No real money is involved.
const KEY_ID = 'rzp_live_BillingStandIn1';
const KEY_SECRET = 'BillingStandInSecret123456';
const links = new Map();
let linkCount = 0;
const fakeRazorpay = http.createServer((req, res) => {
  const send = (status, body) =>
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  const expected = `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')}`;
  if (req.headers.authorization !== expected || fakeRazorpay.refuse) {
    return send(401, { error: { description: 'Authentication failed' } });
  }
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    if (req.method === 'POST' && req.url === '/v1/payment_links') {
      const input = JSON.parse(body);
      linkCount += 1;
      const link = {
        id: `plink_bill${linkCount}`,
        short_url: `https://rzp.io/i/bill${linkCount}`,
        status: 'created',
        currency: input.currency,
        amount: input.amount,
        amount_paid: 0,
        reference_id: input.reference_id,
        customer: input.customer,
        callback_url: input.callback_url,
        payments: null,
      };
      links.set(link.id, link);
      return send(200, link);
    }
    const match = /^\/v1\/payment_links\/(plink_\w+)$/.exec(req.url);
    if (req.method === 'GET' && match && links.has(match[1])) return send(200, links.get(match[1]));
    return send(404, { error: { description: 'Not found' } });
  });
});
await new Promise((resolve) => fakeRazorpay.listen(0, resolve));

const linkFor = (url) => [...links.values()].find((link) => link.short_url === url);
// What Razorpay does when the owner pays on the payment page.
const pay = (link, amountPaid = link.amount) =>
  Object.assign(link, {
    status: 'paid',
    amount_paid: amountPaid,
    payments: [{ payment_id: `pay_${link.id}`, status: 'captured', method: 'upi' }],
  });

const fakeBrevo = await startFakeBrevo();
const ADMIN_EMAIL = `admin-${Math.random().toString(36).slice(2, 8)}@example.com`;
const api = useApi({
  BILLING_RAZORPAY_KEY_ID: KEY_ID,
  BILLING_RAZORPAY_KEY_SECRET: KEY_SECRET,
  RAZORPAY_API_URL: `http://localhost:${fakeRazorpay.address().port}/v1`,
  BREVO_API_KEY: 'test-key-not-a-real-brevo-key',
  MAIL_FROM_EMAIL: 'billing@example.com',
  BREVO_API_URL: fakeBrevo.url,
  ADMIN_EMAILS: ADMIN_EMAIL,
});
after(() => {
  fakeRazorpay.close();
  fakeBrevo.close();
});

const DAY_MS = 24 * 60 * 60 * 1000;
const billing = (cafe) => api.call('/api/billing', { token: cafe.token });
const checkout = (cafe, planId) =>
  api.call('/api/billing/checkout', { method: 'POST', token: cafe.token, body: { planId } });

// Emails are sent after the answer, so wait a moment for one to arrive.
async function waitForEmail(match) {
  for (let i = 0; i < 40; i += 1) {
    const found = fakeBrevo.inbox.find(match);
    if (found) return found;
    await sleep(50);
  }
  return null;
}
// Sign-ups are limited to 5 an hour per network, so later tests reuse this café.
let firstCafe;

const emailTo = (address, subjectPart) => (mail) =>
  mail.to[0].email === address && mail.subject.includes(subjectPart);

test('the website price list matches the server', async () => {
  const server = await import('../src/config/plans.js');
  const client = await import('../../client/src/lib/plans.js');
  assert.equal(client.MONTHLY_PRICE, server.MONTHLY_PRICE);
  assert.deepEqual(
    client.PLANS.map(({ id, months, days, price }) => ({ id, months, days, price })),
    server.PLANS.map(({ id, months, days, price }) => ({ id, months, days, price })),
  );
  assert.deepEqual(
    server.PLANS.map((plan) => server.savingPercent(plan)),
    [0, 0, 22, 33],
  );
});

test('a new café gets 30 free days and you get an email about it', async () => {
  const cafe = await api.makeCafe('bill');
  firstCafe = cafe;
  const daysLeft = (new Date(cafe.restaurant.plan.endsAt) - Date.now()) / DAY_MS;
  assert.ok(daysLeft > 29.9 && daysLeft <= 30);
  const mail = await waitForEmail(emailTo(ADMIN_EMAIL, 'New café'));
  assert.ok(mail, 'sign-up email sent to the admin');
  assert.ok(mail.textContent.includes(cafe.email));

  const res = await billing(cafe);
  assert.equal(res.status, 200);
  assert.equal(res.data.isPaymentOn, true);
  assert.equal(res.data.payBlock, null);
  assert.deepEqual(
    res.data.plans.map((plan) => plan.price),
    [299, 897, 1399, 2399],
  );
});

test('paying adds the plan only after Razorpay confirms the full amount, once', async () => {
  const cafe = await api.makeCafe('billpay');
  const trialEnd = new Date(cafe.restaurant.plan.endsAt).getTime();
  assert.equal((await checkout(cafe, 'forever')).status, 400);

  const first = await checkout(cafe, '1-year');
  assert.equal(first.status, 200);
  const link = linkFor(first.data.url);
  assert.equal(link.amount, 239900, 'the amount comes from the server price list');
  assert.equal(link.currency, 'INR');
  assert.equal(link.customer.email, cafe.email);
  assert.match(link.callback_url, /\/owner\/plan$/);
  // Asking again for the same plan reuses the open page.
  assert.equal((await checkout(cafe, '1-year')).data.url, first.data.url);

  // Not paid yet, then paid too little: nothing changes.
  assert.equal((await billing(cafe)).data.lastPayment, null);
  pay(link, 100);
  assert.equal((await billing(cafe)).data.lastPayment, null);

  pay(link);
  const paid = await billing(cafe);
  assert.equal(paid.data.lastPayment.status, 'paid');
  assert.equal(paid.data.lastPayment.amount, 2399);
  const newEnd = new Date(paid.data.restaurant.plan.endsAt).getTime();
  // Paid during the trial: the year is added after the trial, not from today.
  assert.equal(newEnd - trialEnd, 365 * DAY_MS);

  // Checking again never adds the year twice.
  const again = await billing(cafe);
  assert.equal(new Date(again.data.restaurant.plan.endsAt).getTime(), newEnd);

  const adminMail = await waitForEmail(emailTo(ADMIN_EMAIL, 'Payment received'));
  assert.ok(adminMail, 'payment email sent to the admin');
  assert.ok(adminMail.textContent.includes(`pay_${link.id}`));
  assert.ok(await waitForEmail(emailTo(cafe.email, 'receipt')), 'receipt sent to the owner');
});

test('an ended plan locks the owner area until a payment opens it again', async () => {
  const cafe = await api.makeCafe('billlock');
  const { Restaurant } = api.models();
  await Restaurant.updateOne(
    { _id: cafe.restaurant.id },
    { $set: { planEndsAt: new Date(Date.now() - 1000) } },
  );

  const menu = await api.call('/api/menu', { token: cafe.token });
  assert.equal(menu.status, 402);
  assert.equal(menu.data.error.code, 'PLAN_ENDED');
  assert.equal((await api.call('/api/orders/summary', { token: cafe.token })).status, 402);
  assert.equal(
    (await api.call('/api/restaurant', { method: 'PATCH', token: cafe.token, body: {} })).status,
    402,
  );
  const me = await api.call('/api/auth/me', { token: cafe.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.restaurant.plan.isActive, false);
  const device = await api.newDevice();
  assert.equal((await api.placeOrder(cafe, device)).status, 409, 'customers cannot order');

  const { data } = await checkout(cafe, '1-month');
  pay(linkFor(data.url));
  const open = await billing(cafe);
  assert.equal(open.data.restaurant.plan.isActive, true);
  const daysLeft = (new Date(open.data.restaurant.plan.endsAt) - Date.now()) / DAY_MS;
  assert.ok(daysLeft > 29.9 && daysLeft <= 30, 'an ended plan restarts from today');
  assert.equal((await api.call('/api/menu', { token: cafe.token })).status, 200);
  assert.equal((await api.placeOrder(cafe, device)).status, 201);
});

test('paused cafés and cafés with no end date cannot pay', async () => {
  const cafe = await api.makeCafe('billpause');
  const { Restaurant } = api.models();
  await Restaurant.updateOne({ _id: cafe.restaurant.id }, { $set: { isSuspended: true } });
  assert.equal((await checkout(cafe, '1-month')).data.error.code, 'CAFE_PAUSED');
  assert.equal((await billing(cafe)).data.payBlock, 'paused');

  await Restaurant.updateOne(
    { _id: cafe.restaurant.id },
    { $set: { isSuspended: false, planEndsAt: null } },
  );
  assert.equal((await checkout(cafe, '1-month')).data.error.code, 'NO_END_DATE');
  assert.equal((await api.call('/api/menu', { token: cafe.token })).status, 200);
});

test('when Razorpay refuses, the owner sees a clear error and you get an alert', async () => {
  const cafe = firstCafe;
  fakeRazorpay.refuse = true;
  try {
    const res = await checkout(cafe, '3-months');
    assert.equal(res.status, 502);
    assert.equal(res.data.error.code, 'BILLING_FAILED');
  } finally {
    fakeRazorpay.refuse = false;
  }
  assert.ok(await waitForEmail(emailTo(ADMIN_EMAIL, 'cannot pay')), 'alert sent to the admin');
});

test('reminders go to the owner once per stage; you hear when a plan ends', async () => {
  const cafe = firstCafe;
  const { Restaurant } = api.models();
  const { sendPlanReminders } = await import('../src/services/planReminder.service.js');
  const setEnd = (ms) =>
    Restaurant.updateOne({ _id: cafe.restaurant.id }, { $set: { planEndsAt: new Date(ms) } });
  const remindersFor = () =>
    fakeBrevo.inbox.filter(
      (mail) => mail.to[0].email === cafe.email && /ends|ended/.test(mail.subject),
    );

  const end = Date.now() + 6 * DAY_MS;
  await setEnd(end);
  await sendPlanReminders();
  await sendPlanReminders();
  assert.equal(remindersFor().length, 1, 'the week reminder goes once');
  assert.match(remindersFor()[0].subject, /free month of ScanServe ends in 6 days/);

  await sendPlanReminders(end - 12 * 60 * 60 * 1000);
  assert.equal(remindersFor().length, 2);
  assert.match(remindersFor()[1].subject, /within a day/);

  await sendPlanReminders(end + 60 * 1000);
  await sendPlanReminders(end + 2 * 60 * 1000);
  assert.equal(remindersFor().length, 3, 'the ended email goes once');
  assert.match(remindersFor()[2].subject, /has ended/);
  assert.ok(remindersFor()[2].htmlContent.includes('/owner/plan'));
  const adminMail = fakeBrevo.inbox.find(
    (mail) =>
      mail.to[0].email === ADMIN_EMAIL &&
      /plans? ended/.test(mail.subject) &&
      mail.textContent.includes(cafe.restaurant.name),
  );
  assert.ok(adminMail, 'the admin hears the plan ended');
});

test('the server refuses to start with test Razorpay keys for plans', () => {
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', "import './src/config/env.js'"],
    {
      env: {
        ...process.env,
        BILLING_RAZORPAY_KEY_ID: 'rzp_test_SomeTestKey123',
        BILLING_RAZORPAY_KEY_SECRET: KEY_SECRET,
      },
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /BILLING_RAZORPAY_KEY_ID: must be a live Key ID/);
});
