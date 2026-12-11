// AI-assisted: see AI-ATTRIBUTION.md
import {
  type AuthResponse,
  type Login,
  type TokenPayload,
  TokenPayloadSchema,
  type UserRead,
} from '@naru/shared';
import bcrypt from 'bcrypt';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import { appConfig } from '../config.js';
import { prisma } from '../db.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  signToken,
  TokenRejectedError,
  verifyToken,
} from '../utils/jwt.js';

// Account creation lives in user.service.ts createUser(), behind admin auth.
// There is no self-service registration: it could only ever mint CASEWORKERs,
// and being unauthenticated it handed any caller read access to patient data.

/**
 * Login with existing credentials
 */
export async function login(data: Login): Promise<AuthResponse> {
  // Find user by login
  const user = await prisma.user.findUnique({
    where: { login: data.login },
    select: {
      id: true,
      localId: true,
      login: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      lang: true,
      passwordHash: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
      // Explicitly exclude deletedAt
    },
  });

  if (!user) {
    throw new HTTPException(401, { message: 'Invalid credentials' });
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(data.password, user.passwordHash);
  if (!isValidPassword) {
    throw new HTTPException(401, { message: 'Invalid credentials' });
  }

  // Strip both before building the response. tokenVersion is an internal
  // revocation counter and is not part of UserRead.
  const { passwordHash, tokenVersion, ...userWithoutPassword } = user;

  // Transform dates to ISO strings
  const userRead: UserRead = {
    ...userWithoutPassword,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };

  // Generate tokens
  const tokens = await generateTokens(userRead, tokenVersion);

  return {
    user: userRead,
    ...tokens,
  };
}

/**
 * Refresh access token using refresh token
 */
export async function refreshToken(refreshToken: string): Promise<AuthResponse> {
  try {
    // Verify refresh token. Parsed rather than cast so a validly signed but
    // malformed payload is a 401 here, not an unhandled 500 downstream.
    const decoded = TokenPayloadSchema.parse(
      await verifyToken(refreshToken, appConfig.JWT_REFRESH_SECRET),
    );

    // Fetch current user data
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        localId: true,
        login: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        lang: true,
        tokenVersion: true,
        createdAt: true,
        updatedAt: true,
        // Explicitly exclude passwordHash and deletedAt
      },
    });

    if (!user) {
      throw new HTTPException(401, { message: 'User not found' });
    }

    // Refresh has to check the counter too — this is the half that matters. A
    // refresh token stolen before a password reset would otherwise stay valid for
    // its full 30 days and could mint fresh access tokens indefinitely.
    if ((decoded.tokenVersion ?? 0) !== user.tokenVersion) {
      throw new HTTPException(401, { message: 'Session expired. Please sign in again.' });
    }

    const { tokenVersion, ...userWithoutTokenVersion } = user;

    // Transform dates to ISO strings
    const userRead: UserRead = {
      ...userWithoutTokenVersion,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };

    // Generate new tokens
    const tokens = await generateTokens(userRead, tokenVersion);

    return {
      user: userRead,
      ...tokens,
    };
  } catch (error) {
    // 401s raised inside the try (e.g. "User not found") must pass through intact.
    if (error instanceof HTTPException) {
      throw error;
    }
    // Covers expiry too: an expired refresh token is just an invalid one here.
    if (error instanceof TokenRejectedError) {
      console.warn(`Refresh rejected: ${error.reason}`);
      throw new HTTPException(401, { message: 'Invalid refresh token' });
    }
    if (error instanceof ZodError) {
      console.warn('Refresh rejected: malformed token payload');
      throw new HTTPException(401, { message: 'Invalid refresh token' });
    }
    throw error;
  }
}

/**
 * Generate access and refresh tokens for a user.
 *
 * `tokenVersion` is passed separately rather than read off `user` on purpose:
 * UserRead is the API response contract, and the revocation counter must never
 * appear in a payload sent to a client.
 */
async function generateTokens(
  user: UserRead,
  tokenVersion: number,
): Promise<{ accessToken: string; refreshToken: string }> {
  const payload: TokenPayload = {
    userId: user.id,
    role: user.role,
    lang: user.lang,
    tokenVersion,
  };

  const [accessToken, refreshToken] = await Promise.all([
    signToken(payload, appConfig.JWT_SECRET, ACCESS_TOKEN_TTL_SECONDS),
    signToken(payload, appConfig.JWT_REFRESH_SECRET, REFRESH_TOKEN_TTL_SECONDS),
  ]);

  return {
    accessToken,
    refreshToken,
  };
}
