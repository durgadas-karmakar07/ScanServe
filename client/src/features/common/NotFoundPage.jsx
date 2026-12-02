import { ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import Wordmark from '../../components/Wordmark.jsx';
import NightBackdrop from '../landing/NightBackdrop.jsx';

// Any address the app does not know, on the same night background as the landing page.
export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found · ScanServe';
  }, []);

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-5 overflow-hidden bg-night px-4 py-10 text-center text-white">
      <NightBackdrop />
      <Link
        to="/"
        aria-label="ScanServe home"
        className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <Wordmark tone="dark" />
      </Link>
      <p aria-hidden="true" className="font-serif text-hero-lg text-accent-on-night">
        404
      </p>
      <h1 className="text-h1">Page not found</h1>
      <p className="max-w-[28rem] text-white/75">This link does not open anything in ScanServe.</p>
      <Link
        to="/"
        className="mt-2 inline-flex min-h-13 items-center gap-3 rounded-full bg-accent py-1.5 pr-1.5 pl-6 text-lg font-semibold text-white hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Go to home
        <span className="flex size-10 items-center justify-center rounded-full bg-night">
          <ArrowRight size={22} aria-hidden="true" />
        </span>
      </Link>
    </main>
  );
}
