// "Install the ScanServe app": Chrome and Edge offer it with a beforeinstallprompt event, which
// can come at any time (often only after the person has used the site for a moment). This keeps
// the latest one so a pop-up can show an Install button. iPhones have no such event: there the
// pop-up explains Share → Add to Home Screen instead.

let savedPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

export function startInstallWatch() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    savedPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    savedPrompt = null;
    notify();
  });
}

export const canInstall = () => savedPrompt !== null;

export function onInstallChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Shows the browser's own install question. Returns true when the person accepted.
export async function install() {
  if (!savedPrompt) return false;
  const prompt = savedPrompt;
  savedPrompt = null;
  notify();
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  return outcome === 'accepted';
}

export const isInstalledApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const isAppleDevice = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
