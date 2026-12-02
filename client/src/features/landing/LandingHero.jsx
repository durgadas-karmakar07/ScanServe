import { Check } from 'lucide-react';
import CtaButtons from './CtaButtons.jsx';
import DeviceFrame from './DeviceFrame.jsx';
import { HERO_SHOT, PROMISES } from './content.js';
import NightBackdrop from './NightBackdrop.jsx';

// First screen: what ScanServe does in one line, the two ways in, and the customer menu on a
// phone with two floating cards that show where the order goes next.
export default function LandingHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-night text-white"
    >
      <NightBackdrop />
      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-4 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20 lg:pb-28">
        <div className="flex animate-rise flex-col items-start gap-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-eyebrow font-semibold text-accent-on-night uppercase">
            <span aria-hidden="true" className="size-2 rounded-full bg-live" />
            QR ordering for small cafés
          </p>
          <h1 id="hero-title" className="text-hero lg:text-hero-lg">
            Lunch rush,
            <br />
            <em className="text-accent-on-night">without the chaos.</em>
          </h1>
          <p className="max-w-[34rem] text-lg text-white/80 sm:text-xl">
            Customers scan a QR, order from their own phone and pay after eating. Your kitchen sees
            every order live, and your staff taps Ready once.
          </p>
          <CtaButtons />
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base text-white/75">
            {PROMISES.map((promise) => (
              <li key={promise} className="inline-flex items-center gap-2">
                <Check size={18} className="text-live" aria-hidden="true" />
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[19rem] animate-rise [animation-delay:150ms] sm:max-w-[21rem]">
          <DeviceFrame kind="phone" src={HERO_SHOT.src} alt={HERO_SHOT.alt} isEager />
          <div
            aria-hidden="true"
            className="absolute top-20 -left-4 flex animate-float items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-text shadow-device sm:-left-16"
          >
            <span className="relative flex size-3">
              <span className="absolute inset-0 animate-ping rounded-full bg-live" />
              <span className="relative size-3 rounded-full bg-success" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-semibold">New order #6</span>
              <span className="text-base text-text-muted">Sent to the kitchen</span>
            </span>
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-4 bottom-24 flex animate-float items-center gap-2 rounded-full bg-success px-4 py-2.5 text-base font-semibold text-white shadow-device [animation-delay:-3s] sm:-right-12"
          >
            <Check size={18} aria-hidden="true" />
            Ready, please collect
          </div>
        </div>
      </div>
    </section>
  );
}
