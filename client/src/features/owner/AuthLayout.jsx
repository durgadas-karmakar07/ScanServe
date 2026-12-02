import { Check } from 'lucide-react';
import { Link } from 'react-router';
import Card from '../../components/ui/Card.jsx';
import Wordmark from '../../components/Wordmark.jsx';
import { HERO_SHOT, PROMISES } from '../landing/content.js';
import DeviceFrame from '../landing/DeviceFrame.jsx';
import NightBackdrop from '../landing/NightBackdrop.jsx';

// Text links under the auth forms still need a 48px tap area (Design.md, touch targets).
export const AUTH_LINK_CLASS =
  'inline-flex min-h-12 items-center px-1 font-semibold text-primary underline';

// Shared frame for the owner login and register pages, in the landing page's style: a night
// panel with the logo (a slim bar on phones; from 1024px a half-screen panel with the promise
// and the menu on a phone), and the form on cream.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="relative isolate overflow-hidden bg-night text-white">
        <NightBackdrop />
        <div className="mx-auto flex max-w-[34rem] flex-col gap-8 px-4 py-5 sm:px-8 lg:sticky lg:top-0 lg:min-h-dvh lg:justify-center lg:py-12">
          <Link
            to="/"
            aria-label="ScanServe home"
            className="self-start rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Wordmark tone="dark" />
          </Link>
          <div className="hidden flex-col gap-5 lg:flex">
            <p className="font-serif text-section text-balance">
              Every order, <em className="text-accent-on-night">straight to your kitchen.</em>
            </p>
            <ul className="flex flex-col gap-2 text-base text-white/80">
              {PROMISES.map((promise) => (
                <li key={promise} className="inline-flex items-center gap-2">
                  <Check size={18} className="text-live" aria-hidden="true" />
                  {promise}
                </li>
              ))}
            </ul>
          </div>
          {/* The phone peeks up from the bottom of the panel and fades into it. */}
          <div className="relative hidden h-[clamp(14rem,38vh,24rem)] overflow-hidden lg:block">
            <DeviceFrame kind="phone" src={HERO_SHOT.src} alt="" className="w-full max-w-[16rem]" />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-transparent to-night"
            />
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="flex w-full max-w-[480px] flex-col gap-6">
          <header className="flex flex-col gap-1">
            <h1 className="text-h1">{title}</h1>
            <p className="text-text-muted">{subtitle}</p>
          </header>
          <Card>{children}</Card>
          <p className="text-center">{footer}</p>
        </div>
      </main>
    </div>
  );
}
