import { Check, Download, Share, SquarePlus } from 'lucide-react';
import { useId } from 'react';
import { useModalDialog } from '../hooks/useModalDialog.js';
import Button from './ui/Button.jsx';

const BENEFITS = [
  'Opens in one tap from your home screen or desktop',
  'Full screen, without the browser bar',
  'Takes almost no space on your phone',
];

const IPHONE_STEPS = [
  { Icon: Share, text: 'Tap the Share button at the bottom of Safari' },
  { Icon: SquarePlus, text: 'Choose Add to Home Screen' },
  { Icon: Check, text: 'Tap Add' },
];

// The install pop-up itself, in the usual app-install shape: a sheet that rises from the bottom
// on phones and a box in the middle on larger screens, with the app icon, what installing gives
// and one big Install button. iPhones (no install button in Safari) get the three steps instead.
// Escape or the Android back gesture counts as "Not now".
export default function InstallAppDialog({ isApple, onInstall, onDismiss }) {
  const dialogRef = useModalDialog();
  const titleId = useId();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onDismiss}
      className="m-0 mt-auto w-full max-w-full overflow-hidden rounded-t-[1.75rem] bg-surface p-0 text-text backdrop:bg-night/60 print:hidden sm:m-auto sm:max-w-[440px] sm:rounded-card"
    >
      <div className="flex flex-col items-center gap-3 bg-night px-6 pt-8 pb-6 text-center text-white">
        <img
          src="/icons/icon-192.png"
          alt=""
          className="size-20 rounded-2xl shadow-device"
          width="80"
          height="80"
        />
        <h2 id={titleId} className="font-serif text-h1">
          Install the ScanServe app
        </h2>
        <p className="text-white/75">Free, and it keeps working in your browser too.</p>
      </div>

      <div className="flex flex-col gap-5 p-6">
        {isApple ? (
          <ol className="flex flex-col gap-3">
            {IPHONE_STEPS.map(({ Icon, text }, index) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="flex-1">{text}</span>
                <Icon size={22} className="shrink-0 text-text-muted" aria-hidden="true" />
              </li>
            ))}
          </ol>
        ) : (
          <ul className="flex flex-col gap-3">
            {BENEFITS.map((text) => (
              <li key={text} className="flex items-start gap-3">
                <Check size={22} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3">
          {isApple ? (
            <Button onClick={onDismiss}>Got it</Button>
          ) : (
            <>
              <Button onClick={onInstall}>
                <Download size={24} aria-hidden="true" />
                Install app
              </Button>
              <Button variant="secondary" onClick={onDismiss}>
                Not now
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
