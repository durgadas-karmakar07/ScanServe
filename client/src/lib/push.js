// New-order alerts in this browser (web push): is it possible here, is it on, turn it on or off.
// public/sw.js shows the alerts; the server sends them when an order comes in.

export const isPushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// iPhones and iPads allow alerts only for ScanServe added to the Home Screen, not in a tab.
export const isAppleTabOnly = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) &&
  !window.matchMedia('(display-mode: standalone)').matches;

const toBytes = (base64Url) => {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
};

const toBase64Url = (buffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export async function currentSubscription() {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration('/');
  return registration ? registration.pushManager.getSubscription() : null;
}

// Asks the owner's permission (the browser's own question) and subscribes this browser.
// Returns { endpoint, keys } to save on the server. Throws an Error with code
// 'PERMISSION_DENIED' when the owner says no or the site is blocked.
export async function subscribe(publicKey) {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw Object.assign(new Error('Alerts are blocked for this site in the browser.'), {
      code: 'PERMISSION_DENIED',
    });
  }
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  // Made with an older server key: replace it, or the push service refuses our alerts.
  const oldKey = subscription?.options.applicationServerKey;
  if (subscription && (!oldKey || toBase64Url(oldKey) !== publicKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: toBytes(publicKey),
  });
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

// Turns alerts off in this browser and returns the endpoint to forget on the server.
export async function unsubscribe() {
  const subscription = await currentSubscription();
  if (!subscription) return null;
  const { endpoint } = subscription;
  await subscription.unsubscribe();
  return endpoint;
}
