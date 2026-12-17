# Phases — ScanServe

Work on **one phase at a time**. A phase is done only when every "Done when" check passes. The current phase is shown in the README roadmap.

Every phase ends with the same two steps: the security check (`Rules.md` section 5, plus `npm audit`) and a `README.md` update (`Rules.md` section 7).

| Phase | Name | Goal | Rough time |
|---|---|---|---|
| 1 | MVP: order loop + pay after eating | A customer can order, the kitchen taps Ready, the customer pays, the owner sees who has not paid | 2–3 weeks |
| 2 | Voice kitchen | The cook never needs to look at the screen | 1 week |
| 3 | Hisab & owner tools | The owner's daily accounts are automatic | 1 week |
| 4 | Languages & PWA | Works in Hindi, Bengali and English and feels like an app | 1 week |
| 5 | Extras & real-café test | Khata, counter TV, polish, one real day in a café | 1 week |

**Outside the phases (selling ScanServe, with the developer's OK):** sign-up with a 30-day free trial, admin page, password reset by email, nightly reports (2026-12-12/13), and paid plans after the trial through ScanServe's own Razorpay account, with a locked owner area until the café pays, reminder emails, receipts, and Pricing and Refund policy pages (2026-12-17).

---

## Phase 1 — MVP: order loop + pay after eating

Build in this order. Each step should run in the browser before moving on.

### 1.1 Setup
- [x] Repo with `client/` (Vite + React + Tailwind v4) and `server/` (Express 5), both running locally
- [x] MongoDB Atlas cluster connected; `server/src/config/env.js` validates env vars with zod
- [x] Health route `GET /api/health` → `{ ok: true }`; client shows it on a test page
- [x] `.env.example` files, `.gitignore` (`node_modules`, `.env`)

### 1.2 Owner account
- [x] `Restaurant` and `Staff` models
- [x] Register (café name, slug, UPI ID, owner name, email, password) and login → JWT
- [x] `requireAuth` middleware; `GET /api/auth/me`
- [x] Client: `/owner/register`, `/owner/login`, `AuthContext`, protected `/owner` route

### 1.3 Menu
- [x] `MenuItem` model and owner CRUD API
- [x] Owner menu editor: add, edit, delete, categories, veg tag, sold-out switch
- [x] Settings page: café name, UPI ID, "accepting orders" switch
- [x] QR poster page: QR for `<site>/m/<slug>`, printable

### 1.4 Customer menu and device
- [x] `Device` model; `POST /api/devices` (server-made IDs); `useDevice` hook saves `deviceId` and `name` in `localStorage` (registered on the first order)
- [x] `GET /api/public/:slug/menu`; customer menu page with category tabs, veg dot, sold-out greyed (with the redesign: hero, photo cards)
- [x] Cart with a sticky bottom bar (`CartContext`), quantity +/− (plus an order panel on desktop)

### 1.5 Orders
- [x] `Order` and `DailyCounter` models; `counter.service.js` (atomic `$inc`, Asia/Kolkata date)
- [x] `POST /api/public/:slug/orders`: server recalculates prices, rejects sold-out items, max 2 open orders per device (device lock stops double taps)
- [x] "What should we call you?" asked once before the first order (skip → "Guest")
- [x] Order status page `/m/:slug/order/:orderId` showing number, items, total, status (Check status button until sockets in 1.6)

### 1.6 Live kitchen
- [x] Socket.io server with `kitchen:<restaurantId>` (JWT) and `device:<deviceId>` rooms
- [x] `/kitchen` page: cards for `new` orders, oldest first, with a sound on `order:new` ("Turn on sound" tap; screen kept awake)
- [x] Big **Ready** button → `PATCH /ready` → customer page switches to "Ready, please collect" (phone vibrates)
- [x] **Cancel** button (with confirm) → customer sees "Cancelled by the café"
- [x] Refetch on socket reconnect

### 1.7 Pay after eating
- [x] Pay panel on the order status page once the order is `ready`: total in big text
- [x] "Pay with UPI" button opens `upi://pay?...` (`lib/upi.js`), plus fallback text "Pay ₹X to <UPI ID>" (with Copy UPI ID)
- [x] "Paying cash" button; both call `POST /api/public/orders/:id/paid` → status `paid` (UPI is confirmed with a separate "I've paid by UPI" tap after the UPI app)
- [x] Owner unpaid list (`ready` orders not paid yet, any day, so nothing is forgotten), with "Paid UPI / Paid cash"
- [x] `order:paid` updates the kitchen and owner screens live (and the customer's page when the owner marks it)

### 1.8 Deploy
- [x] Backend on Render, frontend on Netlify, env vars set, CORS correct (done early, after 1.1)
- [x] Test on a real phone with the printed QR (done on 2026-11-24: live site, mobile data, order → kitchen → Ready → paid cash → gone from the unpaid list)

### Phase 1 — Done when

Status: **Phase 1 is done (2026-11-24).** Items 2–6, 8 and 9 were checked with API tests, browser checks, the Rules.md checklist, npm audit, and a README with screenshots and a setup tested on a fresh clone; items 1 and 7 were checked by the developer on a real phone with mobile data and the printed QR.

1. On a phone, scan the QR → order 2 dishes → the order appears on the kitchen screen (another device) within 2 seconds.
2. Tapping Ready makes the customer's page show "Ready" without a refresh.
3. The customer taps "Paying cash"; the order disappears from the owner's unpaid list.
4. An order left Ready and unpaid shows in the unpaid list, and the owner can mark it paid.
5. Changing a price in DevTools before placing an order does not change the total saved on the server.
6. Marking a dish sold out removes it from ordering.
7. The live URLs work on a phone using mobile data.
8. The security check in `Rules.md` section 5 passes, and `npm audit` shows no high or critical issues.
9. `README.md` shows Phase 1 as done, with screenshots and setup steps that work.

**Not in Phase 1:** voice, dish photos, hisab charts, languages, PWA/push, khata, counter TV, staff PINs.

---

## Phase 2 — Voice kitchen
- New orders read aloud with `speechSynthesis` ("Number 12, Rahul: 2 egg chowmein, 1 chai")
- Ready tap calls aloud "Rahul, number 12, your food is ready"; customer's phone vibrates + sound
- "Start kitchen" button to unlock audio each morning
- Cards turn red after 15 minutes; customer screen shows "Being cooked" with time since ordering
- "Out of stock" on an order card notifies that customer

**Done when:** a cook can run 5 orders without looking at the screen except to tap Ready.

## Phase 3 — Hisab & owner tools
- Daily hisab page: total, cash vs UPI, order count, top dishes, unpaid total (Recharts allowed from this phase). Today's total, cash vs UPI, order count and unpaid total already show on the owner Overview (premium redesign, 2026-11-24, at the developer's request for a dashboard); Phase 3 adds past days, top dishes, charts and sharing
- "Marked paid by customer" vs "confirmed by owner" shown separately (done early, 2026-12-12, before selling to cafés: "Check these payments" on the Unpaid page)
- "Share today's hisab" to WhatsApp (`https://wa.me/?text=...`) (done early, 2026-12-13: "Send today's report on WhatsApp" on the Overview, plus a nightly report email)
- Owner quick-add with big dish buttons for spoken orders
- Dish photos with Cloudinary (done early, 2026-11-23, with café cover and logo); optional kitchen PIN for cooks

**Done when:** the day's numbers on the hisab page match the orders in the database for a test day.

## Phase 4 — Languages & PWA
- Hindi, Bengali and English for menu UI and voice (`react-i18next` allowed from this phase)
- PWA install (`vite-plugin-pwa`) and "food is ready" push notification (`web-push`) (owners' new-order alerts and a basic manifest were done early, 2026-12-13; customers' alerts and full PWA install are still here)
- "Your usual" one-tap reorder for returning devices

**Done when:** a Bengali-speaking user can order and hear the kitchen voice in Bengali or the Hindi fallback.

## Phase 5 — Extras & real-café test
- Khata (credit) for regular customers; counter TV page with ready numbers
- Optional busy-café mode: pay first, pickup codes
- README with screenshots/GIFs, demo video
- One real day at the Durgapur café; record the owner's feedback

**Done when:** the café used it for a full day and the feedback is recorded.
