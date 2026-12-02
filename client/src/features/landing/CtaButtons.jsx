import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { DEMO_MENU_URL } from './content.js';
import { useOwnerEntry } from './useOwnerEntry.js';

// The two ways in, used on the dark hero and the dark closing band: start a café (or go back
// to it when logged in), or see a real café's menu first.
export default function CtaButtons() {
  const entry = useOwnerEntry();

  return (
    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
      <Link
        to={entry.to}
        className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-accent py-1.5 pr-1.5 pl-6 text-lg font-semibold text-white hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {entry.label}
        <span className="flex size-10 items-center justify-center rounded-full bg-night">
          <ArrowRight size={22} aria-hidden="true" />
        </span>
      </Link>
      <a
        href={DEMO_MENU_URL}
        className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/25 px-6 text-lg font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Try the live demo
      </a>
    </div>
  );
}
