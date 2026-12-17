# Architecture — ScanServe

## 1. App flow

```mermaid
sequenceDiagram
    participant C as Customer phone
    participant API as Express API + Socket.io
    participant K as Kitchen screen
    participant O as Owner panel
    C->>API: POST /api/devices (first visit → deviceId)
    C->>API: GET /api/public/:slug/menu
    C->>API: POST /api/public/:slug/orders (items, name)
    API->>API: recalculate prices, next order number ($inc)
    API-->>K: socket order:new
    K->>API: PATCH /api/orders/:id/ready
    API-->>C: socket order:ready ("Ready, please collect")
    C->>API: POST /api/public/orders/:id/paid (upi | cash)
    API-->>O: socket order:paid (unpaid list updates)
```

**Order status:** `new` → `ready` → `paid`. `cancelled` can happen from `new` or `ready`.
An order that is `ready` but not `paid` appears in the owner's unpaid list.

## 2. Tech stack

| Layer | Choice |
|---|---|
| Language | JavaScript (ES modules everywhere, `"type": "module"`) |
| Frontend | React 19 + Vite, React Router, Tailwind CSS v4 (`@tailwindcss/vite`), `socket.io-client`, `lucide-react` icons, `qrcode`, fonts DM Serif Display + Hind via `@fontsource` |
| Backend | Node.js 22, Express 5, Mongoose, Socket.io, `zod`, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `dotenv`; photos on Cloudinary (signed browser uploads, no SDK) |
| Database | MongoDB Atlas (free tier) |
| Hosting | Frontend on Netlify, backend on Render (keeps a server running for Socket.io) |
| Dev tools | `nodemon` (server), ESLint + Prettier; API tests with Node's built-in test runner (`server/test/`, `npm test`, no extra library); `npm run backup` / `npm run restore` (`server/scripts/`) |

## 3. Folder structure

```
scanserve/
├── netlify.toml               # Netlify build (client/), API URL, security headers
├── docs/                      # these 6 files
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example           # VITE_API_URL, VITE_DEMO_MENU_URL
│   └── src/
│       ├── main.jsx
│       ├── App.jsx            # routes
│       ├── index.css          # Tailwind import + @theme tokens (see Design.md)
│       ├── api/               # client.js (fetch wrapper; token or X-Device-Id), auth.js,
│       │                      # health.js, menu.js, restaurant.js, uploads.js, public.js,
│       │                      # devices.js, orders.js
│       ├── components/        # RequireAuth.jsx (guards owner routes), Wordmark, DishPhoto
│       ├── components/ui/     # Button, LinkButton, Card, Badge, Input, PasswordInput (eye button), Alert, Switch, VegMark,
│       │                      # Sheet, PhotoPicker, QuantityStepper
│       ├── context/           # authContext.js + AuthProvider.jsx, toastContext.js +
│       │                      # ToastProvider.jsx (the toast), cartContext.js + CartProvider.jsx
│       ├── hooks/             # useAuth.js, useToast.js, useFocusFirstError.js, useDevice.js,
│       │                      # useCart.js, useModalDialog.js (native <dialog>), useSocket.js, useWakeLock.js
│       ├── lib/               # format.js (₹), upi.js (UPI link), slug.js, tokenStorage.js,
│       │                      # cartStorage.js, menu.js (group by category), deviceStorage.js,
│       │                      # keyRepeatGuard.js, orderSound.js (Web Audio chime),
│       │                      # timeAgo.js ("5 min ago", "at 2:15 pm", "on 23 Nov")
│       └── features/
│           ├── common/        # NotFoundPage
│           ├── health/        # HealthPage (setup check, step 1.1)
│           ├── customer/      # MenuPage, CustomerMenu, MenuHero, CategoryChips, DishCard,
│           │                  # DishDetail, OrderSummary, NameStep, CartBar, OrderStatusPage, PayPanel
│           ├── kitchen/       # KitchenPage (live board, sound, screen kept on), OrderCard
│           └── owner/         # AuthLayout, RegisterPage, LoginPage, OwnerLayout (night sidebar
│               │              # on desktop, tabs on phones), OverviewPage, QrPoster,
│               │              # SettingsPage, BrandingCard, UnpaidPage
│               ├── overview/  # TodayStats, StatCard, OrderQueue, QueueCard, MenuSection,
│               │              # ProductCard (the parts of OverviewPage)
│               └── menu/      # MenuEditor, MenuItemRow, DishSheet, DeleteDishSheet
└── server/
    ├── .env.example
    └── src/
        ├── server.js          # http server + Socket.io start
        ├── app.js             # express app, middleware, routes
        ├── config/            # env.js (validated env), db.js
        ├── models/            # Restaurant, Staff, MenuItem, photoSchema, RateLimitCounter,
        │                      # Device, Order, DailyCounter
        ├── routes/            # health, auth, devices, public (menu + customer orders), menu,
        │                      # uploads, orders (kitchen, step 1.6), restaurant
        ├── controllers/       # one file per route group
        ├── services/          # auth.service.js, photo.service.js, order.service.js,
        │                      # counter.service.js
        ├── middleware/        # requireAuth.js, requireDevice.js, validate.js, errorHandler.js,
        │                      # rateLimit.js (API, auth, device, order and photo limiters),
        │                      # mongoRateLimitStore.js (limits that survive restarts)
        ├── validators/        # zod schemas: common.js (ids, names, UPI ID), auth, menu,
        │                      # restaurant, upload, public, device, order (*.validators.js)
        ├── socket/            # index.js (handshake auth, server-chosen rooms), emit.js (emitToKitchen, emitToDevice)
        └── utils/             # AppError.js, token.js (sign / verify JWT), cloudinary.js
```

## 4. Client routes

| Route | Screen | Who |
|---|---|---|
| `/` | Landing page: what ScanServe is, how an order flows, real screens, FAQ, and links to create a café, log in or open the live demo menu (static, no API calls except the saved-login check). With a saved owner login, "Create your café" becomes "Go to your café" → `/owner/overview` | Anyone |
| `/health` | Setup check: can the app reach the API? | Anyone |
| `/terms`, `/privacy` | Terms of use and Privacy policy in plain language (linked from the landing footer and the sign-up form; contact: the support email) | Anyone |
| `/pricing`, `/refund-policy` | The plans after the free trial (from `lib/plans.js`, the same list the server charges) and the Refund and cancellation policy; linked from the landing header and footer, the legal pages and the sign-up form (Razorpay checks for these pages) | Anyone |
| `/m/:slug` | Menu + cart | Customer |
| `/m/:slug/order/:orderId` | Order status + pay | Customer |
| `/owner/register`, `/owner/login` | Create café / log in | Owner |
| `/owner/forgot-password` | Forgot password: email → 6-digit code from the email + new password → logged in | Owner |
| `/owner` | Owner area (sidebar on desktop, tabs on phones); redirects to `/owner/overview` | Owner |
| `/owner/overview` | Dashboard: today's orders and money, unpaid and kitchen counts, live order queue, menu cards with the sold-out switch | Owner |
| `/owner/menu` | Menu editor: add, edit, delete dishes, sold-out switch | Owner |
| `/owner/qr` | Printable QR poster for `<site>/m/<slug>` | Owner |
| `/owner/settings` | Café name, UPI ID, taking orders on/off, change password (and a link to the admin page for admins) | Owner |
| `/owner/plan` | The café's plan (free trial, paid until, or ended), the four plans with Pay buttons (Razorpay payment page), and "Payment received" after coming back. While the plan has ended, `RequireAuth` sends every other owner page and `/kitchen` here (the admin page stays open for admins) | Owner |
| `/owner/admin` | Admin page: every café with its plan, owner and last 30 days of orders; +30 days, +1 year, remove end date, pause / resume, reset an owner's password | ScanServe operator (`ADMIN_EMAILS`) |
| `/owner/unpaid` | Unpaid list: ready orders not paid yet, live, with Paid UPI / Paid cash | Owner |
| `/kitchen` | Live kitchen board | Owner / cook (logged in on the kitchen device) |

## 5. Database schema (MongoDB, Mongoose)

```js
Restaurant  { name, slug (unique), tagline, upiId, isAcceptingOrders: true, coverPhoto, logo, planEndsAt (null = no end), isSuspended: false, planReminder: { endsAt, stage: 1 week | 2 day | 3 ended } | null, isDailyReportOn: true, googleReviewUrl, razorpay: { keyId, keySecretSealed (AES-256-GCM, select: false), isEnabled, connectedAt } | null, blockedDevices: [{ deviceId, name, blockedAt }] (max 100), createdAt }
Staff       { restaurantId, name, email (unique), passwordHash (select: false), role: 'owner', tokenVersion: 0, hasTemporaryPassword: false }
MenuItem    { restaurantId, name, description, category, price (integer ₹ 1–99999), isVeg, isAvailable: true, photo, sortOrder, createdAt, updatedAt }
Photo       { publicId, version }   // Cloudinary id in scanserve/<NODE_ENV>/<restaurantId>/<dish|cover|logo>/; URLs are built when sending
Device      { deviceId (unique, UUID v4 made by the server), name, firstSeenAt, lastSeenAt, orderLockUntil (internal) }
Order       {
  restaurantId, deviceId, customerName, orderNumber, businessDate: 'YYYY-MM-DD',
  items: [{ menuItemId, name, price, qty }],   // name + price COPIED at order time
  total,                                        // calculated by the server
  status: 'new' | 'ready' | 'paid' | 'cancelled',
  paymentMethod: null | 'upi' | 'cash' | 'online',
  paidMarkedBy: null | 'customer' | 'owner' | 'razorpay',
  onlinePayment: { linkId, url, attempt, expiresAt, paymentId } | null,   // the café's Razorpay payment page
  paymentCheck: null | 'pending' | 'received' | 'missing',   // owner's check of a customer-marked payment
  paymentCheckedAt,
  createdAt, readyAt, paidAt, cancelledAt
}
PushSubscription { restaurantId, staffId, endpoint (unique, a real browser push service only), keys: { p256dh, auth }, createdAt }   // max 20 per café
JobRun { _id: 'daily-reports:YYYY-MM-DD', at (TTL 40 days) }   // a nightly job runs once per day
PlanPayment { restaurantId, planId, amount (₹, from the server's price list), days, linkId (unique), url, expiresAt, status: 'pending' | 'paid' | 'expired', paymentId, paidAt, planEndsAt (after this payment), createdAt }   // a café paying ScanServe
PasswordReset { staffId (unique), codeHash (HMAC-SHA256 with JWT_SECRET), attempts, expiresAt (TTL, 10 minutes) }
DailyCounter { restaurantId, date: 'YYYY-MM-DD', lastNumber }   // unique (restaurantId, date)
RateLimitCounter { _id: '<limit prefix><key>', hits, expiresAt }   // daily upload limits; TTL deletes it
```

**Indexes:** `Restaurant.slug` unique, `Staff.email` unique, `Staff.restaurantId`, `MenuItem (restaurantId, sortOrder)`, `Device.deviceId` unique, `DailyCounter (restaurantId, date)` unique, `Order (restaurantId, status)`, `Order (restaurantId, status, paidAt)` (money collected today), `Order (restaurantId, paymentCheck)` (payments to check), `Order (deviceId, createdAt)`, `RateLimitCounter.expiresAt` TTL (expire at that time), `PlanPayment (restaurantId, createdAt)`, `PlanPayment (status, createdAt)`, `PlanPayment.linkId` unique.

**Order number:** `DailyCounter.findOneAndUpdate({ restaurantId, date }, { $inc: { lastNumber: 1 } }, { upsert: true, new: true })`. Business date uses the `Asia/Kolkata` time zone.

## 6. REST API

All responses are JSON. Errors: `{ "error": { "code": "ORDER_NOT_FOUND", "message": "..." } }`. Form errors add `fields`, one message per field: `{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the highlighted fields.", "fields": { "upiId": "Enter a valid UPI ID, e.g. royalcafe@okaxis" } } }`.

**Auth endpoints (step 1.2)**

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | `{ restaurantName, slug, upiId, ownerName, email, password }` | `201 { token, staff, restaurant }` | `400 VALIDATION_ERROR`, `400 INVALID_CREDENTIALS` (email taken: same message as a wrong password), `409 SLUG_TAKEN`, `429 RATE_LIMITED` |
| `POST /api/auth/login` | `{ email, password }` | `200 { token, staff, restaurant }` | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMITED` |
| `GET /api/auth/me` | — (`Authorization: Bearer <token>`) | `200 { staff, restaurant }` | `401 UNAUTHORIZED` |
| `POST /api/auth/change-password` (Settings, 2026-12-12) | `{ currentPassword, newPassword }` (owner token) | `200 { token, staff, restaurant }`: `tokenVersion` is raised, so every older login ends and the café's kitchen sockets are cut; this device keeps working with the new token | `400 VALIDATION_ERROR`, `400 WRONG_PASSWORD` (`fields.currentPassword`), `401`, `429 RATE_LIMITED` (5 wrong attempts per owner per 15 minutes; form errors do not count) |

`staff` = `{ id, name, email, role }`; `restaurant` = `{ id, name, slug, upiId, isAcceptingOrders }`. Password hashes and `tokenVersion` never leave the server. Rate limits on these routes: 5 failed attempts per IP + email and 30 failed attempts per IP per 15 minutes (login and register together), and 5 successful sign-ups per IP per hour.

**Menu and café settings (step 1.3)**: all need the owner token; every query uses the `restaurantId` from the token, so another café's dish id gives `404`.

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `GET /api/menu` | — | `200 { items }` sorted by `sortOrder` | `401` |
| `POST /api/menu` | `{ name, description?, category, price, isVeg, isAvailable?, photo? }` | `201 { item }` (server sets `sortOrder`) | `400 VALIDATION_ERROR`, `409 MENU_FULL` (200 dishes) |
| `PATCH /api/menu/:id` | any of `{ name, description, category, price, isVeg, isAvailable, photo }` (`photo: null` removes it) | `200 { item }` | `400`, `404 MENU_ITEM_NOT_FOUND` |
| `DELETE /api/menu/:id` | — | `204` | `400`, `404 MENU_ITEM_NOT_FOUND` |
| `PATCH /api/restaurant` | any of `{ name, tagline, upiId, isAcceptingOrders, coverPhoto, logo }` (the slug cannot change) | `200 { restaurant }` | `400` |

`item` = `{ id, name, description, category, price, isVeg, isAvailable, photoUrl, sortOrder }`; the owner `restaurant` also has `tagline`, `coverUrl`, `logoUrl`. Names, descriptions and categories are trimmed with repeated spaces collapsed; price is a whole number of rupees. A `photo` is `{ publicId, version }` from the upload and must be in the café's own folder for that kind, else `400` with `fields.photo` / `fields.coverPhoto` / `fields.logo`. A replaced or removed photo is deleted from Cloudinary in the background.

**Photos and the customer menu (redesign, 2026-11-23)**

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/uploads/signature` | Owner | `{ kind: 'dish' | 'cover' | 'logo' }` | `200 { cloudName, apiKey, signature, params }`; the browser posts the file with these to `https://api.cloudinary.com/v1_1/<cloud>/image/upload` | `400`, `401`, `429 RATE_LIMITED` (per café 60 an hour and 100 a day, per network 120 a day, 300 a day across all cafés; only signatures given out count; the daily counts live in MongoDB so a sleeping or restarted server does not reset them), `503 PHOTOS_NOT_CONFIGURED` |
| `GET /api/public/:slug/menu` | — | — | `200 { restaurant: { name, slug, tagline, isAcceptingOrders, coverUrl, logoUrl }, items: [{ id, name, description, category, price, isVeg, isAvailable, photoUrl }] }` (sold-out dishes included; no UPI ID, no internal ids) | `400` bad slug, `404 RESTAURANT_NOT_FOUND` |

**Review fixes (Phase 1 completion, 2026-11-24)**

- `POST /api/public/:slug/orders` takes an optional `checkoutId` (UUID v4, made per checkout by the web app and renewed when the cart changes). The same id again answers `200` with the order already saved (partial unique index on `{ deviceId, checkoutId }`), so a lost answer and a second tap never make a duplicate order. The 2-open-orders limit counts per café.
- `GET /api/public/:slug/orders/mine` (device) lists this phone's open orders at the café, newest first; the menu shows a link to each (no order history is kept in the browser any more).
- `GET /api/orders` also takes `order=oldest|newest` (default oldest) and returns `{ orders, count, amount, hasMore }`: at most 200 orders, while `count` and `amount` (sum of totals) cover all matching orders. The kitchen and unpaid screens warn when `hasMore`. The unpaid list asks for `status=ready&order=newest`.
- The kitchen's `PATCH /api/orders/:id/cancel` works only on `new` orders (`changeOrderStatus` `onlyFrom`), so a Cancel from a stale screen cannot undo a Ready; the cancel sheet also closes when its order leaves the board.
- Socket handshake errors: `UNAUTHORIZED` for a bad or revoked token or an unknown device (the web app then reloads over REST, and a 401 logs the owner out), `RETRY` for anything else (the web app retries with backoff, also after the server ends a connection).
- `POST /api/auth/logout-all` ("Log out everywhere" in Settings) increments `tokenVersion`, so every older token fails on its next request, and disconnects the café's kitchen sockets so they must log in again.

**Pay after eating (step 1.7, 2026-11-24)**

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/public/orders/:id/paid` | Device (must own it) | `{ method: 'upi' | 'cash' }` (no amount: it is always the order total) | `200 { order, restaurant }` with `status: 'paid'`, `paymentMethod`; repeating is harmless | `400`, `401`, `404 ORDER_NOT_FOUND` (also another phone's order), `409 INVALID_STATUS_CHANGE` ("is not ready yet", "was cancelled") |
| `PATCH /api/orders/:id/mark-paid` | Owner | `{ method: 'upi' | 'cash' }` | `200 { order }` (`paidMarkedBy: 'owner'`) | same as above |

Paying is allowed only from `ready` (`new → ready → paid`; a paid order cannot be cancelled), through the same `changeOrderStatus` function with `scope: { deviceId }` for the phone and `{ restaurantId }` for the owner. Both emit `order:paid { orderId, paymentMethod, paidMarkedBy }` to the café's kitchen room and the phone. The customer's order responses now include the café's `upiId` (the public menu still does not). The pay panel builds `upi://pay?pa=<UPI ID>&pn=<café>&am=<total>.00&cu=INR&tn=Order <n>` with `URLSearchParams` (spaces as `%20`, `@` kept), shows "Pay ₹X to <UPI ID>" with a copy button as the fallback, and has separate "I've paid by UPI" and "Paying cash" taps, so an order is not marked paid if the UPI app is closed without paying. The unpaid list uses `GET /api/orders?status=ready` and updates live on `order:ready` (reload), `order:paid` and `order:cancelled` (remove).

**Owner dashboard (premium redesign, 2026-11-24)**

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/orders/summary` | Owner | — | `200 { businessDate, today: { orders, cancelled, paidAmount, cashAmount, upiAmount }, open: { newCount, readyCount, unpaidAmount, toCheckCount, toCheckAmount, missingCount, missingAmount } }` | `401` |

**Payment checks (moved up from Phase 3, 2026-12-12).** Pay after eating is trust-based, so a payment the customer marks on their phone (`POST /api/public/orders/:id/paid`) is saved with `paymentCheck: 'pending'`; one the owner marks (`mark-paid`) is `'received'`. The Unpaid page lists pending ones under "Check these payments" (Received / Not received) and missing ones under "Money not received" (Paid now). The order stays `paid` throughout, so the status rules in `Rules.md` section 5 are unchanged and the kitchen is never affected.

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/orders?status=paid&check=pending,missing&order=newest` | Owner | — (`check` is a comma list of `pending`, `missing`) | `200 { orders, count, amount, hasMore }` like the other lists; kitchen `order` now also has `paymentMethod`, `paymentCheck`, `paidAt` | `400`, `401` |
| `PATCH /api/orders/:id/payment-check` | Owner | `{ result: 'received' \| 'missing' }` | `200 { order }`; allowed: `pending → received`, `pending → missing`, `missing → received`; repeating is harmless; emits `order:checked` | `400`, `401`, `404 ORDER_NOT_FOUND` (also another café's order), `409 INVALID_PAYMENT_CHECK` |

"Collected today" leaves out payments checked as missing; `open.toCheck*` and `open.missing*` cover every day. The Unpaid badge counts ready orders plus payments to check.

`today` covers the current business day (`Asia/Kolkata`) at the token's café: `orders` and `cancelled` count orders placed today (`businessDate`, cancelled ones left out of `orders`); the amounts add up orders **paid** today (`paidAt` within the day, whatever day they were placed, so cash taken today for yesterday's unpaid order is in today's total), split by method. `open` covers every unpaid open order whatever its day: `newCount` is the kitchen's queue, `readyCount` and `unpaidAmount` are the unpaid list. It runs three aggregations in parallel; the `restaurantId` is cast to an `ObjectId` by hand because Mongoose does not cast aggregation pipelines, and `businessDayRange()` in `counter.service.js` turns the business day into a UTC range. The owner layout loads it on mount, on every socket (re)connect and 1 s after the last of a burst of `order:*` events (one request per burst, because the API limit is per IP), and shows `newCount` / `readyCount` as live badges on Kitchen and Unpaid. If a load fails, the Overview says so with Try again (the last numbers stay). The Overview page also loads the open queue with `GET /api/orders?status=new,ready` (cooking orders shown first; a failed reload keeps the cards).

**Live kitchen (step 1.6, 2026-11-24)**

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api/orders?status=new` | Owner | — (`status` is a comma list of `new`, `ready`, `paid`, `cancelled`; default `new`) | `200 { orders, count, amount, hasMore }` oldest first (`order=newest` for newest first), at most 200 (`count` and `amount` cover all matches), only the token's café | `400`, `401` |
| `PATCH /api/orders/:id/ready` | Owner | — | `200 { order }`; repeating it returns the same order (double tap is harmless) | `400`, `401`, `404 ORDER_NOT_FOUND` (also another café's order), `409 INVALID_STATUS_CHANGE` |
| `PATCH /api/orders/:id/cancel` | Owner | — | `200 { order }` (from `new` or `ready`; repeating is harmless) | same as above |

Kitchen `order` = `{ id, orderNumber, customerName, items: [{ name, price, qty }], total, status, createdAt, readyAt, cancelledAt }`. Every status change goes through `changeOrderStatus` in `order.service.js`: one atomic update that matches only the allowed starting statuses (`new → ready`, `new|ready → cancelled`), so Ready and Cancel tapped at the same moment cannot both apply out of order. Socket.io runs on the same port as the API (path `/socket.io`, outside the `/api` rate limiter); the handshake needs `auth: { token }` (checked like `requireAuth`, including `tokenVersion`) or `auth: { deviceId }` (must exist), otherwise it is refused with `UNAUTHORIZED`. There are no client events. The kitchen board and the order status page refetch over REST on every connect and reconnect. The web app's CSP allows `wss://` to the API. Measured locally: a new order reaches the kitchen in about 0.4 s.

**Devices and orders (steps 1.4 and 1.5, 2026-11-24)**

| Endpoint | Auth | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/devices` | — (100 new devices per 15 min per IP; confirmations not counted) | `{ deviceId? }` (UUID v4) | known id: `200 { device: { deviceId, name } }`; no id or an unknown id: `201` with a **new server-made** id (a phone can never choose its id) | `400`, `429` |
| `POST /api/public/:slug/orders` | Device (`X-Device-Id`); 10 a minute per IP and per device | `{ customerName (1–30 chars, any script, no control characters; "Guest" when skipped), items: [{ menuItemId, qty (1–20) }] }` (1–30 lines, each dish once, no other fields: prices and totals from the client are refused) | `201 { order, restaurant: { name, slug, logoUrl } }` | `400`, `401 DEVICE_REQUIRED` / `DEVICE_UNKNOWN`, `404 RESTAURANT_NOT_FOUND`, `409 NOT_ACCEPTING_ORDERS`, `409 TOO_MANY_OPEN_ORDERS` (2 open), `409 MENU_CHANGED` (dish gone or from another café), `409 ITEM_UNAVAILABLE` (names the sold-out dishes), `409 ORDER_IN_PROGRESS` (double tap), `429` |
| `GET /api/public/orders/:id` | Device (must own it) | — | `200 { order, restaurant }` | `400`, `401`, `404 ORDER_NOT_FOUND` (also for someone else's order) |

`order` = `{ id, orderNumber, customerName, items: [{ name, price, qty }], total, status, paymentMethod, createdAt, readyAt, paidAt, cancelledAt }` (no restaurant, device or menu item ids). Placing an order takes a 10-second lock on the device (`Device.orderLockUntil`), so a double tap or two tabs create one order and cannot get past the 2-open-orders limit; the request releases only its own lock. The order number comes from `DailyCounter` (one atomic `$inc` per order, business day in `Asia/Kolkata`) and a unique index on `(restaurantId, businessDate, orderNumber)`; a number may be skipped if saving then fails. The web app registers a device only when the phone places its first order (viewing the menu sends nothing), keeps `deviceId` and the first name in `localStorage` (open orders come from `/orders/mine`), and retries once with a new device if the saved one is unknown. Until sockets arrive (step 1.6) the order status page checks again when the customer returns to it or taps Check status.

Each signature is for exactly one photo. It covers `allowed_formats=jpg,jpeg,png,webp`, `overwrite=false`, `public_id=scanserve/<NODE_ENV>/<restaurantId>/<kind>/<random UUID>` (the server picks the id, so a reused signature can only send the same photo again), `timestamp` and `transformation=c_limit,w_1600,h_1600,q_auto:good,f_webp` (on arrival every photo is shrunk to at most 1600px, compressed and stored as WebP, which keeps logo transparency; Cloudinary may keep a gray-only photo as JPG). The signature cannot fix which Cloudinary endpoint is used (image, video, raw, auto are in the URL, not signed), so the signed `allowed_formats` is what refuses other file types everywhere; there is deliberately no `format` param, because with it Cloudinary converts other types instead of refusing them. Checked with real uploads: text files are refused on the raw and auto endpoints, even when named `.jpg`; a reused signature returns the existing photo (`existing=true`) and cannot overwrite it. The web app accepts only JPG, PNG and WebP up to 5 MB. Delivery URLs use `f_auto,q_auto` and one size per kind (dish 640×480, cover 1600×700, logo 256×256), which keeps bandwidth low on the free plan (25 credits a month; 1 credit = 1 GB stored or 1 GB delivered or 1,000 transformations).

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | — | Health check → `{ ok: true }` |
| POST | `/api/auth/register` | — (rate-limited) | Create restaurant + owner, return JWT |
| POST | `/api/auth/login` | — (rate-limited) | Email + password → JWT |
| GET | `/api/auth/me` | Owner | Current owner + restaurant |
| PATCH | `/api/restaurant` | Owner | Name, UPI ID, accepting orders on/off |
| GET, POST | `/api/menu` | Owner | List / add dishes |
| PATCH, DELETE | `/api/menu/:id` | Owner | Edit / delete, sold-out switch |
| GET | `/api/orders?status=new` | Owner | Kitchen board: new orders, oldest first |
| GET | `/api/orders?status=new,ready` | Owner | Overview order queue: new and ready orders, oldest first |
| GET | `/api/orders?status=ready&order=newest` | Owner | Unpaid list: ready orders not paid yet (any day, newest first) |
| GET | `/api/orders/summary` | Owner | Dashboard numbers: today's orders and money, open counts |
| PATCH | `/api/orders/:id/ready` | Owner | The one kitchen tap |
| PATCH | `/api/orders/:id/cancel` | Owner | Cancel; body `{ blockPhone: true }` (optional) also blocks the phone that placed it |
| GET | `/api/restaurant/setup` | Owner | First-day checklist: `{ dishCount, hasOrders }` |
| GET | `/api/restaurant/blocked-phones` | Owner | `{ phones: [{ id, name, blockedAt }] }`, newest first (the device ID itself never leaves the server) |
| DELETE | `/api/restaurant/blocked-phones/:id` | Owner | Unblock a phone (`204`; `404 BLOCKED_PHONE_NOT_FOUND`) |
| PATCH | `/api/orders/:id/mark-paid` | Owner | Owner marks paid (`upi` / `cash`) |
| PATCH | `/api/orders/:id/payment-check` | Owner | Owner checks a customer-marked payment: `received` / `missing` |
| POST | `/api/auth/logout-all` | Owner | Log out everywhere: raises `tokenVersion`, cuts the café's kitchen sockets |
| POST | `/api/auth/change-password` | Owner | Change password: new hash, raises `tokenVersion`, returns a new token for this device |
| PUT, PATCH, DELETE | `/api/restaurant/razorpay` | Owner | Connect `{ keyId, keySecret }` (live keys only: `rzp_test_` is refused with `400 VALIDATION_ERROR`; checked with Razorpay first; wrong keys `400 RAZORPAY_KEYS_INVALID`, counted like wrong passwords), turn "Pay online" on/off `{ isEnabled }`, or disconnect; the secret is sealed and never sent back |
| POST | `/api/public/orders/:id/pay-online` | Device (must own it) | Ready order only: `{ url }` of a Razorpay payment page (made with the café's keys, ₹ from the server, 30 minutes, reused while it lasts), or `{ isPaid, order, restaurant }`; `409 NOT_READY`, `409 ONLINE_PAYMENT_OFF`, `502 ONLINE_PAYMENT_FAILED` |
| POST | `/api/public/orders/:id/check-online` | Device (must own it) | After Razorpay sends the customer back: the server asks Razorpay (GET payment link) and marks the order `paid` / `online` / `paidMarkedBy: razorpay` / `paymentCheck: received` only if the link is paid in full for this order |
| POST | `/api/orders/:id/check-online` | Owner | The same check, for a customer who never came back |
| GET | `/api/push/public-key` | Owner | `{ publicKey }` for turning on new-order alerts (`503 PUSH_NOT_CONFIGURED` without VAPID keys) |
| POST, DELETE | `/api/push/subscriptions` | Owner | Save `{ endpoint, keys }` / forget `{ endpoint }` for this browser; only https endpoints on fcm.googleapis.com, updates.push.services.mozilla.com, web.push.apple.com and *.notify.windows.com (no request forgery) |
| POST | `/api/push/test` | Owner | `{ endpoint }`: a test alert to this browser only |
| POST | `/api/jobs/daily-reports` | `X-Job-Secret` | Nightly: each owner with something today gets the day by email (orders, cash/UPI, unpaid, top dishes; not when switched off in Settings), `ADMIN_EMAILS` get the new cafés, totals and plan payments; owners get plan reminders (a week and a day before the end, and when it ends; once per stage per end date) and `ADMIN_EMAILS` one email listing the plans that ended; unpaid plan payment pages from the last 2 days are checked with Razorpay first; once per business day (`JobRun`); `502` with `{ status, failed }` when any email fails (the GitHub run turns red; if nothing was sent the day is not marked done, so it can run again), `503` without email set up, `404` without the right secret |
| POST | `/api/auth/forgot-password` | — | `{ email }` → always `202 { ok: true }` (answered before any lookup); emails a 6-digit code if the account exists; `503 EMAIL_NOT_CONFIGURED` without Brevo; `429` after 3 codes an hour per email (kept in MongoDB) or 10 an hour per network |
| POST | `/api/auth/reset-password` | — | `{ email, code, newPassword }` → `200 { token, staff, restaurant }`; `400 INVALID_CODE` for any wrong, expired, used or unknown case; wrong tries count like wrong login passwords |
| GET | `/api/billing` | Owner (open when the plan ended) | Plan page: `{ plans, isPaymentOn, payBlock: null | 'paused' | 'no-end-date', lastPayment, restaurant }`. First asks Razorpay about this café's unpaid payment pages from the last 2 days (at most 3) and adds the time for any paid in full |
| POST | `/api/billing/checkout` | Owner (open when the plan ended) | `{ planId }` → `{ url }` of a Razorpay payment page on ScanServe's own account (₹ from the server's price list, 30 minutes, reused for the same plan while it lasts); `503 BILLING_OFF` without keys, `409 CAFE_PAUSED`, `409 NO_END_DATE`, `502 BILLING_FAILED` (and an alert email to `ADMIN_EMAILS`, at most every 6 hours). Both billing routes: 40 requests per 15 minutes per café |
| GET | `/api/admin/cafes` | Admin | Every café (newest first, max 500) with plan, owner and orders in the last 30 days |
| PATCH | `/api/admin/cafes/:id` | Admin | `{ addDays }` (1–400, from the current end or today), `{ hasNoEndDate: true }` or `{ isSuspended }` |
| POST | `/api/admin/cafes/:id/reset-password` | Admin | `{ adminPassword }` → `{ email, temporaryPassword }` once (`Cache-Control: no-store`); raises the owner's `tokenVersion` |

**First-day checklist and blocked phones (2026-12-12).** The Overview shows "Get your café ready" (dishes, cover or logo, QR poster, kitchen screen, a test order) until every step is done or the owner hides it; the QR and kitchen steps are remembered in the browser (`lib/setupStorage.js`), the rest come from `GET /api/restaurant/setup`. For fake or prank orders, the kitchen Cancel sheet has "Cancel and block this phone": that device gets `403 DEVICE_BLOCKED` ("Please order at the counter") when it orders at this café, and Settings lists blocked phones with Unblock. A phone that clears its browser data gets a new device ID, so blocking stops casual pranks, not a determined attacker; "Taking orders" off is the backstop.

**Plans and the admin page (2026-12-12).** Every new café gets a 30-day free trial (`planEndsAt`); cafés from before have no end date. A café takes orders only when the owner's switch is on **and** the plan is active (not `isSuspended`, and `planEndsAt` empty or in the future). Otherwise the customer menu shows the usual "not taking orders" (the public `isAcceptingOrders` is the combined value, with no plan details), `POST /api/public/:slug/orders` answers `409 NOT_ACCEPTING_ORDERS`, and since 2026-12-17 the owner area is locked too (see below); no data is ever deleted. The owner's `restaurant` adds `plan: { endsAt, isSuspended, isActive }` (its `isAcceptingOrders` stays the owner's own switch), and the owner area shows a banner from 7 days before the end with a "Choose a plan" link (an email link while paused). `staff` adds `isAdmin` and `hasTemporaryPassword`. Admin routes need the owner token **and** an email in `ADMIN_EMAILS`; anyone else gets `404 NOT_FOUND`. A password reset needs the admin's own password again (5 wrong attempts per 15 minutes, shared with Change password), so a stolen admin token alone cannot take over other cafés; the owner then logs in with the temporary password and is asked to choose their own.
| POST | `/api/devices` | — | Create or confirm a device ID |
| GET | `/api/public/:slug/menu` | — | Restaurant info + all dishes (sold-out ones flagged) |
| POST | `/api/public/:slug/orders` | Device | Place order: `{ customerName, items: [{ menuItemId, qty }] }` |
| GET | `/api/public/:slug/orders/mine` | Device | This phone's open orders at the café (links on the menu) |
| GET | `/api/public/orders/:id` | Device (must own it) | Order status |
| POST | `/api/public/orders/:id/paid` | Device (must own it) | Customer marks paid: `{ method }` |

- **Owner auth:** `Authorization: Bearer <JWT>` (7-day expiry; payload `staffId`, `restaurantId`, `role`, `tokenVersion`). Full security rules: `Rules.md` section 5.
- **Device auth:** header `X-Device-Id: <uuid>`; the server checks the device exists and owns the order.
- **Order rules:** server recalculates every price from `MenuItem`; rejects unavailable dishes; max 2 open (`new` or `ready`, unpaid) orders per device at each café; max 20 of one dish per order.

**Paid plans (2026-12-17).** After the 30-day trial a café pays ScanServe in advance for 1, 3, 6 or 12 months (₹299, ₹897, ₹1,399, ₹2,399; `server/src/config/plans.js`, shown by `client/src/lib/plans.js`, a test checks they match). The crossed-out price on longer plans is the monthly price × months, so the saving shown is real. Payment is a Razorpay Payment Link on ScanServe's own account (`BILLING_RAZORPAY_*`, live keys only), prefilled with the owner's name and email, coming back to `/owner/plan`. Only Razorpay's own answer counts: paid, in INR, in full, for this page's reference (`plan-<PlanPayment id>`). Marking the payment paid and adding its days happen in one MongoDB transaction, so the time is added once; it is added after the current end date (or from now if the plan already ended); a café with no end date is never changed. Then `ADMIN_EMAILS` get "Payment received" and the owner a receipt (sent after the answer; a failed email never undoes a payment). There is no automatic renewal and no webhook: the Plan page, its Check again button and the nightly job ask Razorpay. **Lock:** while the plan has ended or the café is paused, `requireActivePlan` answers `402 PLAN_ENDED` on `/api/menu`, `/api/orders`, `/api/restaurant`, `/api/uploads` and `/api/push`; `/api/auth`, `/api/billing` and `/api/admin` stay open. The client loads the café again on `PLAN_ENDED` and `RequireAuth` opens `/owner/plan`. Every sign-up also emails `ADMIN_EMAILS`.

## 7. Socket.io

| Room | Who joins | How |
|---|---|---|
| `kitchen:<restaurantId>` | Kitchen screen and owner panel | Handshake `auth: { token }` (JWT verified) |
| `device:<deviceId>` | Customer phone | Handshake `auth: { deviceId }` |

| Event | Sent to | Payload |
|---|---|---|
| `order:new` | kitchen room | full order |
| `order:ready` | kitchen room + device room | `{ orderId, orderNumber }` |
| `order:cancelled` | kitchen room + device room | `{ orderId }` |
| `order:paid` | kitchen room + device room | `{ orderId, paymentMethod, paidMarkedBy }` |
| `order:checked` | kitchen room | `{ orderId, paymentCheck }` (owner checked a payment) |
| `menu:updated` | (Phase 2+) | — |

The server assigns rooms from the verified JWT or device ID; clients cannot pick a room. Clients never change data over sockets. On reconnect, clients refetch their data over REST; sockets only notify.

## 8. Third-party services

| Service | Used for | Phase |
|---|---|---|
| MongoDB Atlas | Database | 1 |
| Netlify | Frontend hosting (config in `netlify.toml`) | 1 |
| Render | Backend + Socket.io hosting | 1 |
| UPI deep link (`upi://pay?pa=&pn=&am=&cu=INR&tn=`) | Opens the customer's UPI app; not an API, no keys, no fees | 1 |
| Web Speech API (`speechSynthesis`) | Voice in the kitchen (built into browsers) | 2 |
| Cloudinary | Dish photos, café cover and logo (free plan; browser uploads straight to Cloudinary with a signature from our API) | 1 (moved up from 3) |
| Web Push (`web-push`) | "Food is ready" notifications | 4 |
| Web Push (`web-push`, moved up 2026-12-13) | New-order alerts on owners' phones: `notifyNewOrder` after every order (not awaited), `public/sw.js` shows them and opens /kitchen on tap; gone browsers (404/410) are forgotten | 2026-12-13 |
| GitHub Actions (`.github/workflows/daily-reports.yml`) | Starts the nightly reports at 17:00 UTC (10:30 pm IST) with the repository secret `JOB_SECRET` | 2026-12-13 |
| Razorpay (each café's own account; Payment Links API over HTTPS with `fetch`, no SDK; 2026-12-16 at the developer's request) | Optional "Pay online": UPI, cards, net banking; Razorpay confirms the payment, the money goes to the café's bank, Razorpay's fee (about 2%) is the café's. Without it, payments go to the café's UPI ID and the owner checks them | 2026-12-16 |
| Razorpay (ScanServe's own account, Payment Links API, live keys only; 2026-12-17 at the developer's request) | Cafés paying for their plan after the free trial; the money goes to ScanServe's bank, Razorpay keeps its fee (about 2% + GST) | 2026-12-17 |
| Brevo (transactional email API, HTTPS, called with `fetch`) | Forgot password codes, nightly reports, plan reminders, receipts and the operator's emails (free plan: 300 emails a day; Render's free plan blocks SMTP ports, HTTPS is allowed; without an own domain Brevo sends from a brevosend.com address) | 2026-12-13 |

Customers' money never passes through ScanServe: it goes from the customer's UPI app to the café's UPI ID, or through the café's own Razorpay account. Only the cafés' plan fees come to ScanServe's Razorpay account.

## 9. Environment variables

```
# server/.env
NODE_ENV=development   # production on Render (turns on trust proxy)
PORT=5000
MONGODB_URI=
JWT_SECRET=            # long random string
CLIENT_ORIGIN=http://localhost:5173
TZ_BUSINESS=Asia/Kolkata
CLOUDINARY_CLOUD_NAME=   # optional, all three or none: photo upload is off without them
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
ADMIN_EMAILS=            # optional: comma list of owner login emails that may open the admin page
BREVO_API_KEY=           # optional, with MAIL_FROM_EMAIL: Forgot password codes by email (Brevo HTTPS API)
MAIL_FROM_EMAIL=         # a sender verified in Brevo; MAIL_FROM_NAME defaults to ScanServe
JOB_SECRET=              # optional: the nightly GitHub Actions job sends it in X-Job-Secret (32+ characters)
VAPID_PUBLIC_KEY=        # optional, with VAPID_PRIVATE_KEY: new-order alerts (npm run push-keys)
VAPID_PRIVATE_KEY=
BILLING_RAZORPAY_KEY_ID=     # optional, with the secret: ScanServe's own Razorpay account for plan payments; live keys only (rzp_live_...), the server refuses to start with test keys
BILLING_RAZORPAY_KEY_SECRET=

# client/.env
VITE_API_URL=http://localhost:5000
VITE_DEMO_MENU_URL=https://scanserve-cafe.netlify.app/m/tiffin-table   # optional: landing page demo link; empty = /m/tiffin-table on the same site
VITE_SUPPORT_EMAIL=      # optional, public: customer service email for help, renewals and the legal pages; empty uses scanserve.official@gmail.com (no phone number is shown anywhere)
```

**Production:** the server variables are set in the Render dashboard (`NODE_ENV=production`, `CLIENT_ORIGIN` = the Netlify URL, `MONGODB_URI` for the `scanserve-prod` user and the `scanserve_prod` database, its own `JWT_SECRET`). `VITE_API_URL` for the live site is in `netlify.toml` (public value). Atlas allows only the home IP and Render's Singapore outbound ranges.

| Service | URL |
|---|---|
| API (Render, Singapore, free) | `https://scanserve-api-xuy5.onrender.com` |
| Web app (Netlify, public) | `https://scanserve-cafe.netlify.app` |
