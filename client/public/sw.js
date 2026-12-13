// ScanServe service worker: shows the new-order alerts the server sends to an owner's phone
// (web push), and opens the kitchen screen when one is tapped. It caches nothing, so the app
// always loads fresh from the network.

self.addEventListener('push', (event) => {
  let alert;
  try {
    alert = event.data ? event.data.json() : {};
  } catch {
    alert = {};
  }
  event.waitUntil(
    self.registration.showNotification(alert.title || 'ScanServe', {
      body: alert.body || 'New order',
      tag: alert.tag,
      renotify: Boolean(alert.tag),
      icon: '/favicon.svg',
      data: { url: alert.url || '/kitchen' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Only pages of this site: the path comes from our own server, but never trust it blindly.
  const path = String(event.notification.data?.url || '/kitchen');
  const url = new URL(path.startsWith('/') ? path : '/kitchen', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => client.url === url);
      if (open) return open.focus();
      return self.clients.openWindow(url);
    })(),
  );
});
