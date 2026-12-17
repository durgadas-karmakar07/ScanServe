import { Link } from 'react-router';
import Wordmark from '../../components/Wordmark.jsx';
import { useOwnerEntry } from './useOwnerEntry.js';

const SECTIONS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#faq', label: 'FAQ' },
];

const LINK_CLASS =
  'inline-flex min-h-12 items-center rounded-full px-4 text-base font-semibold text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

// Sticky night bar: the logo, section links on wider screens, and the owner's way in. Logged
// out: "Log in" and, from 640px, "Create your café". Logged in: only "Go to your café", shown
// on phones too.
export default function LandingHeader() {
  const entry = useOwnerEntry();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-night/85 text-white backdrop-blur">
      <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8">
        <Link
          to="/"
          aria-label="ScanServe home"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <Wordmark tone="dark" />
        </Link>
        <nav aria-label="Page sections" className="hidden items-center md:flex">
          {SECTIONS.map(({ href, label }) => (
            <a key={href} href={href} className={LINK_CLASS}>
              {label}
            </a>
          ))}
          <Link to="/pricing" className={LINK_CLASS}>
            Pricing
          </Link>
        </nav>
        <div className="flex items-center gap-1">
          {!entry.isOwner && (
            <Link to="/owner/login" className={LINK_CLASS}>
              Log in
            </Link>
          )}
          <Link
            to={entry.to}
            className={`${entry.isOwner ? 'inline-flex' : 'hidden sm:inline-flex'} min-h-12 items-center rounded-full bg-accent px-5 text-base font-semibold whitespace-nowrap text-white hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
          >
            {entry.label}
          </Link>
        </div>
      </div>
    </header>
  );
}
