import * as webpush from 'web-push';

// npm run push-keys — makes a new key pair for new-order alerts. Copy both lines into
// server/.env (and the host's settings). Keep the private key secret; making a new pair later
// means every owner has to turn alerts on again.
const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.info(`VAPID_PUBLIC_KEY=${publicKey}`);
console.info(`VAPID_PRIVATE_KEY=${privateKey}`);
