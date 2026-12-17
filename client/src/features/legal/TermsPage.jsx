import { Link } from 'react-router';
import LegalLayout, { LegalContact, LegalSection } from './LegalLayout.jsx';

// /terms — the agreement between ScanServe and a café that signs up.
export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms of use"
      intro="These terms are the agreement between ScanServe (run from Durgapur, West Bengal, India) and the café owner who creates an account. By creating a café you accept them."
    >
      <LegalSection title="1. The service">
        <p>
          ScanServe lets your customers scan a QR code, order from their own phone and pay after
          eating; your kitchen sees the orders live and you see what is still unpaid. Customers do
          not need an account.
        </p>
      </LegalSection>

      <LegalSection title="2. Your account">
        <ul>
          <li>Give true details, and keep your password to yourself.</li>
          <li>
            You are responsible for what happens under your login, including on kitchen screens.
          </li>
          <li>
            If you think someone else used your login, change your password or use Log out
            everywhere in Settings.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Free trial and payment">
        <ul>
          <li>
            Every new café gets a free trial of 30 days. You do not need to give any payment details
            to start.
          </li>
          <li>
            After the trial, you pay in advance for 1, 3, 6 or 12 months at the prices on the{' '}
            <Link to="/pricing" className="font-semibold text-primary underline">
              Pricing
            </Link>{' '}
            page, through Razorpay. Nothing renews or is charged automatically.
          </li>
          <li>
            If the plan ends or is not paid, customers can still see your menu but cannot order, and
            your owner area shows only the Plan page. Your menu and orders are kept, and everything
            opens again as soon as the payment is confirmed.
          </li>
          <li>
            Refunds follow the{' '}
            <Link to="/refund-policy" className="font-semibold text-primary underline">
              Refund and cancellation policy
            </Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Your café, your business">
        <ul>
          <li>
            You decide your menu and prices, and you are responsible for your food, your bills and
            taxes (such as GST) and your licences (such as FSSAI).
          </li>
          <li>
            Customers pay you directly by UPI or cash, or online through your own Razorpay account
            if you connect one (Razorpay's terms and fees then apply, and Razorpay pays you).
            ScanServe never holds your money and is not responsible for an unpaid order or a payment
            dispute; the Unpaid page helps you follow them up.
          </li>
          <li>Only add photos and text you have the right to use.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Fair use">
        <p>
          Do not use ScanServe for anything illegal, to send fake orders, to try to break into or
          overload the service, or to resell it without our written agreement. We may pause a café
          that does.
        </p>
      </LegalSection>

      <LegalSection title="6. Availability">
        <p>
          We work to keep ScanServe running all day, but we cannot promise it will never stop or
          have a mistake (for example, during internet or hosting problems). Keep a simple way to
          take orders by hand in case the service is down.
        </p>
      </LegalSection>

      <LegalSection title="7. Limits of our responsibility">
        <p>
          As far as the law allows, ScanServe is not responsible for lost sales or profits, and our
          total responsibility for any claim is limited to the fees you paid us in the three months
          before it.
        </p>
      </LegalSection>

      <LegalSection title="8. Ending">
        <p>
          You can stop using ScanServe at any time and ask us to delete your café (see the{' '}
          <Link to="/privacy" className="font-semibold text-primary underline">
            Privacy policy
          </Link>
          ). We may pause or close an account that breaks these terms or is not paid.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes, law and contact">
        <p>
          If we change these terms, we update the date at the top and tell café owners in the app or
          by email before the change applies. These terms follow the law of India, and courts in
          Paschim Bardhaman, West Bengal, decide any dispute. Questions: <LegalContact />
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
