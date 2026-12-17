import { CircleCheck, RotateCw } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import { formatDate, formatRupees } from '../../../lib/format.js';

// The box at the top of the Plan page after Razorpay sends the owner back: the payment that was
// just confirmed, or, while the server has not seen it yet, a way to check again.
export default function PaymentReturn({ payment, email, isChecking, onCheckAgain }) {
  if (payment) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-card border border-success/30 bg-success/10 p-5"
      >
        <CircleCheck size={28} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="text-h2">Payment received. Thank you!</p>
          <p>
            {formatRupees(payment.amount)} paid. Your café can take orders until{' '}
            {formatDate(payment.planEndsAt)}. A receipt is on its way to {email}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <p className="text-h2">Checking your payment</p>
      <p className="text-text-muted">
        We have not seen your payment from Razorpay yet. If money left your account, it shows here
        within a few minutes. Nothing is charged twice.
      </p>
      <Button variant="secondary" isFullWidth={false} disabled={isChecking} onClick={onCheckAgain}>
        <RotateCw size={24} aria-hidden="true" className={isChecking ? 'animate-spin' : ''} />
        {isChecking ? 'Checking…' : 'Check again'}
      </Button>
    </div>
  );
}
