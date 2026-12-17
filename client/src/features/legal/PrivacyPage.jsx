import LegalLayout, { LegalContact, LegalSection } from './LegalLayout.jsx';

// /privacy — what ScanServe stores about café owners and their customers, and why.
export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy policy"
      intro="ScanServe is a QR ordering service for cafés, run from Durgapur, West Bengal, India. This page explains, in plain words, what we store, why, and what you can ask us to do with it."
    >
      <LegalSection title="1. What we store">
        <p>
          <strong>About café owners:</strong>
        </p>
        <ul>
          <li>
            your name, email address and password (stored only in a scrambled form we cannot read)
          </li>
          <li>
            your café name, menu link, one-line description, UPI ID, dishes, prices and photos
          </li>
          <li>your orders: what was ordered, totals, and how and when each order was paid</li>
          <li>
            your ScanServe plan payments: the plan, amount, date and Razorpay payment ID (not your
            card or bank details)
          </li>
        </ul>
        <p>
          <strong>About customers who order:</strong>
        </p>
        <ul>
          <li>the first name they type (or &ldquo;Guest&rdquo;)</li>
          <li>
            a random phone ID made by our server, kept in their browser, so they can see their own
            orders
          </li>
          <li>their orders, and whether they said they paid by UPI or cash</li>
        </ul>
        <p>
          We do not ask for or store phone numbers, locations, contacts, or card or bank details.
          Payments go straight from the customer&apos;s UPI app to the café&apos;s UPI ID, or as
          cash; ScanServe never receives the money. If a café uses online payment, the customer pays
          on Razorpay&apos;s own page and gives their payment details to Razorpay, not to us; we
          keep the café&apos;s Razorpay key locked (encrypted) only to ask Razorpay whether an order
          was paid. When an owner pays for a ScanServe plan, we give Razorpay their name and email
          to fill in the payment form, and Razorpay handles the payment details.
        </p>
      </LegalSection>

      <LegalSection title="2. Why we store it">
        <ul>
          <li>
            to show the menu, send orders to the kitchen and tell customers when food is ready
          </li>
          <li>to show the café its unpaid orders and the money it collected</li>
          <li>
            to keep accounts safe: network addresses are counted for a short time to stop password
            guessing and spam orders
          </li>
          <li>
            to manage the café&apos;s ScanServe plan: take payments, send receipts and remind the
            owner before the plan ends; and to answer support requests
          </li>
          <li>
            to email the owner a password reset code when asked, and a nightly report of the
            day&apos;s orders (it can be switched off in Settings)
          </li>
          <li>
            if the owner turns on new-order alerts: to send them to that phone, using the
            notification address the browser gives us
          </li>
        </ul>
        <p>We do not sell data, show advertising, or use tracking or analytics tools.</p>
      </LegalSection>

      <LegalSection title="3. Where it is kept">
        <p>
          We use trusted providers to run ScanServe: MongoDB Atlas (database), Render (server),
          Netlify (website), Cloudinary (photos), Brevo (emails) and Razorpay (plan payments, and
          online payments for cafés that use it). New-order alerts travel encrypted through the
          browser maker&apos;s alert service (for example Google or Apple), which cannot read them.
          Providers store data on our behalf only, and some of their servers are outside India. Data
          travels over encrypted (HTTPS) connections.
        </p>
        <p>
          In the browser we keep only what the app needs to work: the owner&apos;s login and the
          customer&apos;s phone ID and first name. There are no advertising cookies.
        </p>
      </LegalSection>

      <LegalSection title="4. How long we keep it">
        <p>
          We keep a café&apos;s data while its account exists, so the owner can see past orders. If
          a café stops using ScanServe and asks us to delete it, we delete the café, its menu,
          photos and orders within 30 days, unless the law requires us to keep a record. Short-term
          security counters delete themselves within a day.
        </p>
      </LegalSection>

      <LegalSection title="5. Your rights">
        <p>
          Under India&apos;s Digital Personal Data Protection Act, 2023, you can ask us to see,
          correct or delete your personal data, and to explain how it is used. Café owners can
          change most details themselves in Settings. Customers can ask the café, or ask us
          directly. We answer within 30 days.
        </p>
      </LegalSection>

      <LegalSection title="6. Keeping it safe">
        <p>
          Passwords are scrambled before they are stored, logins expire, every café can see only its
          own data, prices are always checked by our server, and repeated wrong attempts are
          blocked. No online service is perfectly safe; if we learn of a breach that affects you, we
          will tell you.
        </p>
      </LegalSection>

      <LegalSection title="7. Changes and contact">
        <p>
          If we change this policy, we update the date at the top and tell café owners in the app or
          by email. For questions or complaints (our grievance contact): <LegalContact />
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
