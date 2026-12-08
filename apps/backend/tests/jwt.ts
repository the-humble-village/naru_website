// AI-assisted: see AI-ATTRIBUTION.md
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Synchronous HS256 sign/decode for tests. The app signs and verifies through
 * hono/jwt, which is async; keeping the test helpers synchronous spares every
 * suite an `await` per token, and minting tokens independently of the app's own
 * code means the tests check the app against the JWT format, not against itself.
 */

const b64url = (input: string | Buffer): string => Buffer.from(input).toString('base64url');

const hmac = (data: string, secret: string): Buffer =>
  createHmac('sha256', secret).update(data).digest();

/** `ttlSeconds` may be negative to mint an already-expired token. */
export function signTestToken(
  claims: Record<string, unknown>,
  secret: string,
  ttlSeconds: number,
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...claims, iat: now, exp: now + ttlSeconds }));
  return `${header}.${body}.${b64url(hmac(`${header}.${body}`, secret))}`;
}

/** Checks the signature and returns the claims. Throws on a bad signature. */
export function decodeTestToken(token: string, secret: string): Record<string, unknown> {
  const [header, body, signature] = token.split('.');
  const expected = hmac(`${header}.${body}`, secret);
  const actual = Buffer.from(signature ?? '', 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new Error('decodeTestToken: signature mismatch');
  }
  return JSON.parse(Buffer.from(body ?? '', 'base64url').toString('utf8'));
}
