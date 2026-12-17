import { Mail } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import Wordmark from '../../components/Wordmark.jsx';
import { SUPPORT_EMAIL, supportEmailLink } from '../../lib/support.js';

export const LEGAL_UPDATED = '17 December 2026';

const LINK_CLASS =
  'inline-flex min-h-12 items-center font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary';

// How to reach ScanServe about these pages: the customer service email.
export function LegalContact() {
  return (
    <a
      href={supportEmailLink('Question about ScanServe')}
      className={`${LINK_CLASS} gap-2 break-all`}
    >
      <Mail size={20} aria-hidden="true" />
      {SUPPORT_EMAIL}
    </a>
  );
}

// One numbered part of a legal page.
export function LegalSection({ title, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h2">{title}</h2>
      {children}
    </section>
  );
}

// Plain reading page for the Terms, the Privacy policy, Pricing and the Refund policy.
export default function LegalLayout({ title, intro, children }) {
  useEffect(() => {
    document.title = `${title} · ScanServe`;
  }, [title]);

  return (
    <div className="min-h-dvh bg-bg">
      <header className="bg-night px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[46rem] items-center justify-between gap-3">
          <Link
            to="/"
            aria-label="ScanServe home"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Wordmark tone="dark" />
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-[46rem] flex-col gap-8 px-4 py-10 sm:px-8 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        <div className="flex flex-col gap-2">
          <h1 className="font-serif text-section">{title}</h1>
          <p className="text-text-muted">Last updated: {LEGAL_UPDATED}</p>
          <p>{intro}</p>
        </div>
        {children}
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 border-t border-border pt-6">
          <Link to="/terms" className={LINK_CLASS}>
            Terms of use
          </Link>
          <Link to="/privacy" className={LINK_CLASS}>
            Privacy policy
          </Link>
          <Link to="/pricing" className={LINK_CLASS}>
            Pricing
          </Link>
          <Link to="/refund-policy" className={LINK_CLASS}>
            Refund policy
          </Link>
          <Link to="/" className={LINK_CLASS}>
            ScanServe home
          </Link>
        </nav>
      </main>
    </div>
  );
}
