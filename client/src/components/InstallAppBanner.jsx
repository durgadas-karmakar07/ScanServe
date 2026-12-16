import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  canInstall,
  install,
  isAppleDevice,
  isInstalledApp,
  onInstallChange,
} from '../lib/installPrompt.js';
import Button from './ui/Button.jsx';

const DISMISSED_KEY = 'scanserve.installDismissedAt';
// "Not now" hides the pop-up for a week.
const QUIET_MS = 7 * 24 * 60 * 60 * 1000;

function wasDismissedRecently() {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISSED_KEY) ?? 0) < QUIET_MS;
  } catch {
    return false;
  }
}

// A pop-up near the bottom of the landing page and the owner area: "Install the ScanServe app",
// so it opens from the desktop or the home screen like an app (it keeps working in Chrome too).
// Chrome and Edge get an Install button; iPhones get the Share → Add to Home Screen steps.
// className places it (above the phone tabs in the owner area).
export default function InstallAppBanner({ className = 'bottom-4' }) {
  const [isAvailable, setIsAvailable] = useState(canInstall);
  const [isHidden, setIsHidden] = useState(() => isInstalledApp() || wasDismissedRecently());
  const isApple = isAppleDevice();

  useEffect(() => onInstallChange(() => setIsAvailable(canInstall())), []);

  if (isHidden || (!isAvailable && !isApple)) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Storage blocked: the pop-up only hides for this visit.
    }
    setIsHidden(true);
  };

  const handleInstall = async () => {
    if (await install()) setIsHidden(true);
  };

  return (
    <aside
      aria-label="Install the ScanServe app"
      className={`fixed inset-x-4 z-50 mx-auto flex max-w-[28rem] flex-col gap-3 rounded-card bg-night p-4 text-white shadow-device print:hidden sm:flex-row sm:items-center ${className}`}
    >
      <img src="/icons/icon-192.png" alt="" className="size-12 shrink-0 rounded-xl" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="font-semibold">Install the ScanServe app</p>
        <p className="text-sm text-white/75">
          {isApple ? (
            <>
              Tap <Share size={14} className="inline" aria-label="Share" /> Share, then Add to Home
              Screen.
            </>
          ) : (
            'Open your café from the desktop or home screen, like an app.'
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {!isApple && (
          <Button variant="light" size="compact" isFullWidth={false} onClick={handleInstall}>
            <Download size={20} aria-hidden="true" />
            Install
          </Button>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="flex size-12 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <X size={22} aria-hidden="true" />
          <span className="sr-only">Not now</span>
        </button>
      </div>
    </aside>
  );
}
