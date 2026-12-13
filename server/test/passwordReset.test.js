import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { useApi } from './helpers.js';

// A stand-in for Brevo's email API on this computer: it keeps what it is asked to send, so the
// tests can read the code without sending real emails.
const inbox = [];
const fakeBrevo = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    inbox.push({ apiKey: req.headers['api-key'], ...JSON.parse(body) });
    res.writeHead(201, { 'content-type': 'application/json' }).end('{"messageId":"test"}');
  });
});
await new Promise((resolve) => fakeBrevo.listen(0, resolve));

const FROM = 'codes@example.com';
const api = useApi({
  BREVO_API_KEY: 'test-key-not-a-real-brevo-key',
  MAIL_FROM_EMAIL: FROM,
  BREVO_API_URL: `http://localhost:${fakeBrevo.address().port}/v3/smtp/email`,
});
test.after(() => fakeBrevo.close());

const askForCode = (email) =>
  api.call('/api/auth/forgot-password', { method: 'POST', body: { email } });
const reset = (email, code, newPassword = 'brandnew99') =>
  api.call('/api/auth/reset-password', { method: 'POST', body: { email, code, newPassword } });

// The email is sent after the answer, so wait for it to reach the stand-in.
async function codeSentTo(email) {
  for (let i = 0; i < 50; i += 1) {
    const mail = inbox.findLast((item) => item.to[0].email === email);
    if (mail) return { mail, code: /\b(\d{6})\b/.exec(mail.textContent)[1] };
    await sleep(100);
  }
  return null;
}

test('an unknown email gets the same answer and no email', async () => {
  const res = await askForCode('nobody-registered@example.com');
  assert.equal(res.status, 202);
  await sleep(1000);
  assert.equal(inbox.length, 0);
});

test('the code resets the password, logs out old logins and works only once', async () => {
  const cafe = await api.makeCafe('reset');
  assert.equal((await askForCode(cafe.email)).status, 202);
  const sent = await codeSentTo(cafe.email);
  assert.ok(sent, 'the code email was sent');
  assert.equal(sent.mail.sender.email, FROM);
  assert.equal(sent.mail.apiKey, 'test-key-not-a-real-brevo-key');

  const wrongCode = sent.code === '000000' ? '111111' : '000000';
  const wrong = await reset(cafe.email, wrongCode);
  assert.equal(wrong.status, 400);
  assert.equal(wrong.data.error.code, 'INVALID_CODE');

  const ok = await reset(cafe.email, sent.code);
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token, 'the owner is logged in');
  assert.equal((await api.call('/api/auth/me', { token: cafe.token })).status, 401);
  const login = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: cafe.email, password: 'brandnew99' },
  });
  assert.equal(login.status, 200);
  assert.equal((await reset(cafe.email, sent.code, 'another999')).status, 400, 'used once only');
});

test('after 5 wrong codes even the right code stops working', async () => {
  const cafe = await api.makeCafe('reset5');
  await askForCode(cafe.email);
  const { code } = await codeSentTo(cafe.email);
  const wrongCode = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i += 1) await reset(cafe.email, wrongCode);
  assert.notEqual((await reset(cafe.email, code)).status, 200);
});

test('at most 3 codes an hour for one email', async () => {
  const cafe = await api.makeCafe('reset3');
  const answers = [];
  for (let i = 0; i < 4; i += 1) answers.push((await askForCode(cafe.email)).status);
  assert.deepEqual(answers, [202, 202, 202, 429]);
});

test('bad input is refused before anything happens', async () => {
  assert.equal((await askForCode('not-an-email')).status, 400);
  const res = await reset('someone@example.com', '12ab56');
  assert.equal(res.status, 400);
  assert.equal(res.data.error.code, 'VALIDATION_ERROR');
});
