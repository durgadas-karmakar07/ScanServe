import * as webpush from 'web-push';
import { env } from '../config/env.js';

export const isPushEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

// Push services ask who sends: an email (preferred) or the website.
if (isPushEnabled) {
  const subject = env.MAIL_FROM_EMAIL ? `mailto:${env.MAIL_FROM_EMAIL}` : env.CLIENT_ORIGIN;
  webpush.setVapidDetails(subject, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
}

// The server sends alerts to the address a browser gives it, so only the real browser push
// services are accepted: never a private address or another site (no request forgery).
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Android, Edge on Android
  /^updates\.push\.services\.mozilla\.com$/, // Firefox
  /^web\.push\.apple\.com$/, // Safari, iPhone home-screen apps
  /\.notify\.windows\.com$/, // Edge on Windows
];

export function isPushServiceUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' && !url.port && PUSH_HOSTS.some((host) => host.test(url.hostname))
    );
  } catch {
    return false;
  }
}

// Sends one alert. Throws a WebPushError with statusCode 404 or 410 when the browser has
// turned alerts off, so the caller can forget it.
export function sendPush({ endpoint, keys }, payload) {
  return webpush.sendNotification({ endpoint, keys }, JSON.stringify(payload), {
    TTL: 10 * 60,
    urgency: 'high',
  });
}
