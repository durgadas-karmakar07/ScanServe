import { Link } from 'react-router';
import Wordmark from '../../components/Wordmark.jsx';
import CtaButtons from './CtaButtons.jsx';
import { supportEmailLink } from '../../lib/support.js';
import { DEMO_MENU_URL } from './content.js';
import NightBackdrop from './NightBackdrop.jsx';
import { useOwnerEntry } from './useOwnerEntry.js';

const FOOTER_LINK_CLASS =
  'inline-flex min-h-12 items-center rounded-full px-3 text-base font-semibold hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

// The last invitation on a night band, then the footer on the same dark background.
export default function LandingClosing() {
  const entry = useOwnerEntry();
  const contactLink = supportEmailLink(
    'ScanServe for my café',
    'Hi, I would like to know more about ScanServe for my café.',
  );
  // `href` for the demo, because it can be on another site; `to` moves within the app. A
  // logged-in owner does not need "Owner log in".
  const footerLinks = [
    { to: entry.to, label: entry.label },
    { href: DEMO_MENU_URL, label: 'Live demo' },
    { to: '/pricing', label: 'Pricing' },
    ...(entry.isOwner ? [] : [{ to: '/owner/login', label: 'Owner log in' }]),
    ...(contactLink ? [{ href: contactLink, label: 'Contact us' }] : []),
    { to: '/terms', label: 'Terms' },
    { to: '/privacy', label: 'Privacy' },
    { to: '/refund-policy', label: 'Refunds' },
  ];

  return (
    <>
      <section
        aria-labelledby="closing-title"
        className="relative isolate overflow-hidden bg-night text-white"
      >
        <NightBackdrop />
        <div className="mx-auto flex max-w-[52rem] flex-col items-center gap-6 px-4 py-20 text-center sm:px-8 lg:py-28">
          <h2 id="closing-title" className="text-section text-balance lg:text-section-lg">
            Ready for your next lunch rush?
          </h2>
          <p className="text-lg text-white/80">
            Create your café, add your dishes and print the QR poster. Your first order can come in
            today.
          </p>
          <CtaButtons />
        </div>
      </section>
      <footer className="border-t border-white/10 bg-night text-white/75">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3">
            <Wordmark tone="dark" />
            <p className="text-base">QR ordering for small cafés. Made in Durgapur, West Bengal.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-2">
              {footerLinks.map(({ to, href, label, isExternal }) => (
                <li key={label}>
                  {href ? (
                    <a
                      href={href}
                      className={FOOTER_LINK_CLASS}
                      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {label}
                    </a>
                  ) : (
                    <Link to={to} className={FOOTER_LINK_CLASS}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mx-auto max-w-[1200px] px-4 pb-8 text-base text-white/60 sm:px-8">
          © {new Date().getFullYear()} ScanServe
        </p>
      </footer>
    </>
  );
}
