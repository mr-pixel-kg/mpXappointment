import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

export function encrypt(
  plaintext: string,
  keyHex: string,
): { ciphertext: string; iv: string; tag: string } {
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return { ciphertext: encrypted, iv: iv.toString('hex'), tag };
}

export function decrypt(ciphertext: string, iv: string, tag: string, keyHex: string): string {
  const key = Buffer.from(keyHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'hex'));
  decipher.setAuthTag(Buffer.from(tag, 'hex'));
  let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function encryptToken(payload: object, keyHex: string): string {
  const json = JSON.stringify(payload);
  const { ciphertext, iv, tag } = encrypt(json, keyHex);
  const combined = `${iv}.${tag}.${ciphertext}`;
  return Buffer.from(combined).toString('base64url');
}

export function decryptToken<T = Record<string, unknown>>(token: string, keyHex: string): T {
  const combined = Buffer.from(token, 'base64url').toString();
  const parts = combined.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format');
  }
  const [iv, tag, ciphertext] = parts;
  const json = decrypt(ciphertext, iv, tag, keyHex);
  return JSON.parse(json) as T;
}
