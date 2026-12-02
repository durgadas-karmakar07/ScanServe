import { Link } from 'react-router';
import Wordmark from '../../components/Wordmark.jsx';
import { useAuth } from '../../hooks/useAuth.js';

const SECTIONS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#faq', label: 'FAQ' },
];

const LINK_CLASS =
  'inline-flex min-h-12 items-center rounded-full px-4 text-base font-semibold text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

// Sticky night bar: the logo, section links on wider screens, and the owner's way in. A
// logged-in owner gets a link back to their dashboard instead of "Log in".
export default function LandingHeader() {
  const { status } = useAuth();
  const isOwner = status === 'authenticated';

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
        </nav>
        <div className="flex items-center gap-1">
          <Link to={isOwner ? '/owner' : '/owner/login'} className={LINK_CLASS}>
            {isOwner ? 'Dashboard' : 'Log in'}
          </Link>
          <Link
            to="/owner/register"
            className="hidden min-h-12 items-center rounded-full bg-accent px-5 text-base font-semibold text-white hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex"
          >
            Create your café
          </Link>
        </div>
      </div>
    </header>
  );
}
