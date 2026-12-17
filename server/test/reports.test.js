import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startFakeBrevo, useApi } from './helpers.js';

const fakeBrevo = await startFakeBrevo();
const ADMIN_EMAIL = `admin-${Math.random().toString(36).slice(2, 8)}@example.com`;
const JOB_SECRET = 'test-job-secret-that-is-at-least-32-characters';
const api = useApi({
  BREVO_API_KEY: 'test-key-not-a-real-brevo-key',
  MAIL_FROM_EMAIL: 'reports@example.com',
  BREVO_API_URL: fakeBrevo.url,
  ADMIN_EMAILS: ADMIN_EMAIL,
  JOB_SECRET,
});

// The job runs once per business day; remove today's run record so the developer's own local
// database is left as it was.
after(async () => {
  fakeBrevo.close();
});

const runJob = (secret = JOB_SECRET) =>
  api.call('/api/jobs/daily-reports', {
    method: 'POST',
    headers: secret ? { 'x-job-secret': secret } : {},
  });

test('the job route is hidden without the right secret', async () => {
  assert.equal((await runJob(null)).status, 404);
  assert.equal((await runJob('wrong-secret-wrong-secret-wrong-secret')).status, 404);
});

test('owners with orders get the day by email, you get the new cafés, once a day', async () => {
  const busy = await api.makeCafe('rep');
  const quiet = await api.makeCafe('repq');
  const optedOut = await api.makeCafe('repo');
  await api.call('/api/restaurant', {
    method: 'PATCH',
    token: optedOut.token,
    body: { isDailyReportOn: false },
  });

  const device = await api.newDevice();
  for (const cafe of [busy, optedOut]) {
    const { id } = (await api.placeOrder(cafe, device)).data.order;
    await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });
    await api.call(`/api/orders/${id}/mark-paid`, {
      method: 'PATCH',
      token: cafe.token,
      body: { method: 'cash' },
    });
  }

  // Today's run record may exist from an earlier local run; start clean.
  const { JobRun } = await import('../src/models/JobRun.js');
  const { businessDate } = await import('../src/services/counter.service.js');
  const runId = `daily-reports:${businessDate()}`;
  await JobRun.deleteOne({ _id: runId });

  const first = await runJob();
  assert.equal(first.status, 200);
  assert.equal(first.data.status, 'sent');
  await sleep(200);

  const toBusy = fakeBrevo.inbox.find((mail) => mail.to[0].email === busy.email);
  assert.ok(toBusy, 'the busy café got its report');
  assert.match(toBusy.subject, /1 order, ₹100 today/);
  assert.match(toBusy.textContent, /Top dishes: Chowmein × 2/);
  assert.ok(
    !fakeBrevo.inbox.some((mail) => mail.to[0].email === quiet.email),
    'no orders: no email',
  );
  assert.ok(
    !fakeBrevo.inbox.some((mail) => mail.to[0].email === optedOut.email),
    'switched off: no email',
  );

  // The operator also gets an email for each sign-up; the nightly report is the dated one.
  const toAdmin = fakeBrevo.inbox.find(
    (mail) => mail.to[0].email === ADMIN_EMAIL && mail.subject.startsWith('ScanServe 20'),
  );
  assert.ok(toAdmin, 'the operator got the daily report');
  assert.match(toAdmin.textContent, new RegExp(`New: rep Cafe: /m/${busy.slug}`));
  assert.match(toAdmin.textContent, /Plan payments today: \d+ · ₹/);

  const second = await runJob();
  assert.equal(second.data.status, 'already-sent', 'a second trigger the same day sends nothing');
  await JobRun.deleteOne({ _id: runId });
});

test('café names are escaped in the email HTML', async () => {
  const cafe = await api.makeCafe('repx');
  await api.call('/api/restaurant', {
    method: 'PATCH',
    token: cafe.token,
    body: { name: 'Cafe <b>Bold</b>' },
  });
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });

  const { JobRun } = await import('../src/models/JobRun.js');
  const { businessDate } = await import('../src/services/counter.service.js');
  const runId = `daily-reports:${businessDate()}`;
  await JobRun.deleteOne({ _id: runId });
  await runJob();
  await JobRun.deleteOne({ _id: runId });

  const mail = fakeBrevo.inbox.findLast((item) => item.to[0].email === cafe.email);
  assert.ok(mail);
  assert.ok(mail.htmlContent.includes('Cafe &lt;b&gt;Bold&lt;/b&gt;'));
  assert.ok(!mail.htmlContent.includes('<b>Bold</b>'));
});

test('when Brevo refuses every email, the run is red and can be run again', async () => {
  const cafe = await api.makeCafe('repf');
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });

  const { JobRun } = await import('../src/models/JobRun.js');
  const { businessDate } = await import('../src/services/counter.service.js');
  const runId = `daily-reports:${businessDate()}`;
  await JobRun.deleteOne({ _id: runId });

  fakeBrevo.refuse = true;
  const refused = await runJob();
  assert.equal(refused.status, 502, 'GitHub shows the run as failed');
  assert.equal(refused.data.status, 'failed');
  assert.ok(refused.data.failed > 0);
  assert.equal(await JobRun.exists({ _id: runId }), null, 'the day is not marked done');

  fakeBrevo.refuse = false;
  const retried = await runJob();
  assert.equal(retried.status, 200);
  assert.equal(retried.data.status, 'sent');
  assert.ok(fakeBrevo.inbox.some((mail) => mail.to[0].email === cafe.email));
  await JobRun.deleteOne({ _id: runId });
});
