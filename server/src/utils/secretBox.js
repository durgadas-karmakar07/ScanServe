import crypto from 'node:crypto';
import { env } from '../config/env.js';

// Encrypts secrets the server must store but never show again (a café's Razorpay key secret).
// AES-256-GCM with a key derived from JWT_SECRET, so no extra setting is needed; a copy of the
// database alone cannot read them. Changing JWT_SECRET means cafés enter their keys again.
const KEY = Buffer.from(
  crypto.hkdfSync('sha256', env.JWT_SECRET, 'scanserve', 'stored-secrets-v1', 32),
);
const VERSION = 'v1';

export function sealSecret(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const sealed = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv, tag, sealed]
    .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
    .join('.');
}

export function openSecret(box) {
  const [version, iv, tag, sealed] = String(box).split('.');
  if (version !== VERSION || !iv || !tag || !sealed) throw new Error('Unreadable stored secret');
  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(sealed, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}
