import http from 'node:http';
import mongoose from 'mongoose';
import { after, before } from 'node:test';

// Shared setup for the API tests (npm test). Each test file runs in its own process, starts the
// real app on a free port against the database in server/.env, and deletes everything it created
// when it ends. extraEnv is applied before the app loads (for example ADMIN_EMAILS).
export function useApi(extraEnv = {}) {
  const api = {};
  const created = { restaurantIds: [], deviceIds: [] };
  let server;
  let models;
  let disconnectDb;

  before(async () => {
    Object.assign(process.env, extraEnv);
    const { app } = await import('../src/app.js');
    const db = await import('../src/config/db.js');
    const { attachSocketServer } = await import('../src/socket/index.js');
    models = {
      ...(await import('../src/models/Restaurant.js')),
      ...(await import('../src/models/Staff.js')),
      ...(await import('../src/models/MenuItem.js')),
      ...(await import('../src/models/Order.js')),
      ...(await import('../src/models/DailyCounter.js')),
      ...(await import('../src/models/Device.js')),
      ...(await import('../src/models/PasswordReset.js')),
      ...(await import('../src/models/PushSubscription.js')),
      ...(await import('../src/models/PlanPayment.js')),
    };
    disconnectDb = db.disconnectDb;
    await db.connectDb();
    server = http.createServer(app);
    attachSocketServer(server);
    await new Promise((resolve) => server.listen(0, resolve));
    api.url = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    const { Restaurant, Staff, MenuItem, Order, DailyCounter, Device, PasswordReset } = models;
    const { PushSubscription, PlanPayment } = models;
    // sanitizeFilter is on in the app, so operators written here are marked as trusted.
    const ids = () => mongoose.trusted({ $in: created.restaurantIds });
    const staffIds = (await Staff.find({ restaurantId: ids() }).select('_id')).map((s) => s._id);
    await Promise.all([
      PasswordReset.deleteMany({ staffId: mongoose.trusted({ $in: staffIds }) }),
      PushSubscription.deleteMany({ restaurantId: ids() }),
      PlanPayment.deleteMany({ restaurantId: ids() }),
      Restaurant.deleteMany({ _id: ids() }),
      Staff.deleteMany({ restaurantId: ids() }),
      MenuItem.deleteMany({ restaurantId: ids() }),
      Order.deleteMany({ restaurantId: ids() }),
      DailyCounter.deleteMany({ restaurantId: ids() }),
      Device.deleteMany({ deviceId: mongoose.trusted({ $in: created.deviceIds }) }),
    ]);
    await new Promise((resolve) => server.close(resolve));
    await disconnectDb();
  });

  // call('/api/...', { method, body, token, deviceId }) → { status, data, headers }
  api.call = async (path, { method = 'GET', body, token, deviceId, headers: extra = {} } = {}) => {
    const headers = { ...extra };
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (deviceId) headers['X-Device-Id'] = deviceId;
    const res = await fetch(api.url + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json().catch(() => null), headers: res.headers };
  };

  // A new café with one ₹50 dish. Remembered for the clean-up.
  api.makeCafe = async (prefix = 'test', email) => {
    const id = Math.random().toString(36).slice(2, 8);
    const ownerEmail = email ?? `${prefix}-${id}@example.com`;
    const password = 'testpass11';
    const reg = await api.call('/api/auth/register', {
      method: 'POST',
      body: {
        restaurantName: `${prefix} Cafe`,
        slug: `${prefix}-${id}`,
        upiId: 'test@okaxis',
        ownerName: 'Tester',
        email: ownerEmail,
        password,
      },
    });
    if (reg.status !== 201) throw new Error(`register failed: ${JSON.stringify(reg.data)}`);
    created.restaurantIds.push(reg.data.restaurant.id);
    const { token, restaurant } = reg.data;
    const dish = await api.call('/api/menu', {
      method: 'POST',
      token,
      body: { name: 'Chowmein', category: 'Snacks', price: 50, isVeg: true },
    });
    return {
      token,
      restaurant,
      slug: restaurant.slug,
      email: ownerEmail,
      password,
      dishId: dish.data.item.id,
    };
  };

  api.newDevice = async () => {
    const res = await api.call('/api/devices', { method: 'POST', body: {} });
    created.deviceIds.push(res.data.device.deviceId);
    return res.data.device.deviceId;
  };

  api.placeOrder = (cafe, deviceId, items = [{ menuItemId: cafe.dishId, qty: 2 }]) =>
    api.call(`/api/public/${cafe.slug}/orders`, {
      method: 'POST',
      deviceId,
      body: { customerName: 'Riya', items },
    });

  api.models = () => models;
  return api;
}

// A stand-in for Brevo's email API on this computer: it keeps what it is asked to send, so tests
// can read emails without sending real ones. Start it before useApi and pass its url.
// Set fake.refuse = true to answer like Brevo blocking the server (HTTP 401, nothing kept).
export async function startFakeBrevo() {
  const inbox = [];
  const fake = { inbox, refuse: false };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      if (fake.refuse) {
        res
          .writeHead(401, { 'content-type': 'application/json' })
          .end('{"message":"We have detected you are using an unrecognised IP address"}');
        return;
      }
      inbox.push({ apiKey: req.headers['api-key'], ...JSON.parse(body) });
      res.writeHead(201, { 'content-type': 'application/json' }).end('{"messageId":"test"}');
    });
  });
  await new Promise((resolve) => server.listen(0, resolve));
  fake.url = `http://localhost:${server.address().port}/v3/smtp/email`;
  fake.close = () => server.close();
  return fake;
}
