import { useEffect, useState } from 'react';
import {
  canInstall,
  install,
  isAppleDevice,
  isInstalledApp,
  onInstallChange,
} from '../lib/installPrompt.js';
import InstallAppDialog from './InstallAppDialog.jsx';

const DISMISSED_KEY = 'scanserve.installDismissedAt';
// "Not now" hides the pop-up for a week.
const QUIET_MS = 7 * 24 * 60 * 60 * 1000;
// Let the page settle first, so the pop-up does not cover it the moment it opens.
const SHOW_DELAY_MS = 2_500;

function wasDismissedRecently() {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISSED_KEY) ?? 0) < QUIET_MS;
  } catch {
    return false;
  }
}

// "Install the ScanServe app" on the landing page and in the owner area, so it opens from the
// desktop or the home screen like an app. Chrome and Edge get an Install button (the browser's
// own install question); iPhones get the Share → Add to Home Screen steps. Shown when the
// browser offers installing, not when it is already installed, and at most once a week after
// "Not now".
export default function InstallAppBanner() {
  const [isAvailable, setIsAvailable] = useState(canInstall);
  const [isHidden, setIsHidden] = useState(() => isInstalledApp() || wasDismissedRecently());
  const [isDelayOver, setIsDelayOver] = useState(false);
  const isApple = isAppleDevice();

  useEffect(() => onInstallChange(() => setIsAvailable(canInstall())), []);
  useEffect(() => {
    const timer = setTimeout(() => setIsDelayOver(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  if (isHidden || !isDelayOver || (!isAvailable && !isApple)) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Storage blocked: the pop-up only hides for this visit.
    }
    setIsHidden(true);
  };

  // The browser's own question comes next; either way this pop-up has done its job.
  const handleInstall = async () => {
    setIsHidden(true);
    await install();
  };

  return <InstallAppDialog isApple={isApple} onInstall={handleInstall} onDismiss={dismiss} />;
}
