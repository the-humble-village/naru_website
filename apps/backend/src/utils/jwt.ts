// AI-assisted: see AI-ATTRIBUTION.md
import type { TokenPayload } from '@naru/shared';
import { sign, verify } from 'hono/jwt';

/** Lifetimes in seconds: access 1h, refresh 30d. */
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

/**
 * Thrown by verifyToken for any token that fails verification. `reason` is the
 * Hono error's class name, never its message: Hono puts the whole token in the
 * message, and a token in the journal is a credential in the journal.
 */
export class TokenRejectedError extends Error {
  constructor(
    readonly expired: boolean,
    readonly reason: string,
  ) {
    super(expired ? 'Token expired' : `Token rejected: ${reason}`);
    this.name = 'TokenRejectedError';
  }
}

export function signToken(
  payload: TokenPayload,
  secret: string,
  ttlSeconds: number,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return sign({ ...payload, iat: now, exp: now + ttlSeconds }, secret, 'HS256');
}

/**
 * Verifies signature and expiry and returns the raw claims, which the caller
 * still has to parse. The algorithm is pinned so a token can never be presented
 * under a different alg.
 */
export async function verifyToken(token: string, secret: string): Promise<unknown> {
  try {
    return await verify(token, secret, 'HS256');
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown';
    throw new TokenRejectedError(reason === 'JwtTokenExpired', reason);
  }
}
