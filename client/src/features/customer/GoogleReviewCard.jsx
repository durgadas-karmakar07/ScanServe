import { Star } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';

// After paying: "Rate us on Google", with the café's own Google review link (set in Settings).
// The best moment to ask, when the customer has just eaten and paid.
export default function GoogleReviewCard({ restaurantName, reviewUrl }) {
  return (
    <Card className="flex flex-col gap-3 text-center">
      <p className="font-serif text-h2">Enjoyed your food?</p>
      <p className="text-text-muted">A quick review helps {restaurantName} a lot.</p>
      <a
        href={reviewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Star size={24} aria-hidden="true" />
        Rate us on Google
      </a>
    </Card>
  );
}
