import { Link } from 'react-router';
import { TRIAL_DAYS } from '../../lib/plans.js';
import LegalLayout, { LegalContact, LegalSection } from './LegalLayout.jsx';

// /refund-policy — cancelling and refunds for ScanServe plans (also asked for by Razorpay).
export default function RefundPage() {
  return (
    <LegalLayout
      title="Refund and cancellation policy"
      intro="This policy covers what café owners pay ScanServe for their plan. Payments that your customers make to your café (UPI, cash or your own Razorpay account) are between you and your customers."
    >
      <LegalSection title="1. Try it free first">
        <p>
          Every new café gets {TRIAL_DAYS} days free with every feature, and no payment details are
          needed to start. Please use the free month to decide whether ScanServe suits your café.
        </p>
      </LegalSection>

      <LegalSection title="2. Plans are paid in advance">
        <ul>
          <li>
            You pay once for 1, 3, 6 or 12 months (see{' '}
            <Link to="/pricing" className="font-semibold text-primary underline">
              Pricing
            </Link>
            ), on Razorpay&apos;s secure page.
          </li>
          <li>Nothing renews or is charged automatically.</li>
          <li>
            The service is delivered online: your café opens as soon as the payment is confirmed.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Cancelling">
        <p>
          You can stop at any time: simply do not renew. Your café stays open until the end of the
          time you paid for. Your menu and orders are kept, so you can come back later, or you can
          ask us to delete your café (see the{' '}
          <Link to="/privacy" className="font-semibold text-primary underline">
            Privacy policy
          </Link>
          ).
        </p>
      </LegalSection>

      <LegalSection title="4. Refunds">
        <p>
          Because you can try ScanServe free first, we do not refund unused time on a plan. We do
          give a full refund when:
        </p>
        <ul>
          <li>you were charged twice for the same plan, or charged the wrong amount;</li>
          <li>
            you paid but your plan was not added, and we could not fix it within 2 working days of
            you telling us;
          </li>
          <li>
            ScanServe closes the service for good: you get back the full months you did not use.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="5. How to ask for a refund">
        <p>
          Email us within 30 days of the payment with your café name and the Razorpay payment ID
          from your receipt email. We reply within 2 working days. An approved refund goes back to
          the same UPI, card or bank account through Razorpay, usually within 5 to 7 working days.
        </p>
      </LegalSection>

      <LegalSection title="6. Contact">
        <p>
          ScanServe, Durgapur, West Bengal, India. Email: <LegalContact />
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
