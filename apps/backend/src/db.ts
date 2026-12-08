// AI-assisted: see AI-ATTRIBUTION.md

import { Signer } from '@aws-sdk/rds-signer';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { appConfig } from './config.js';
import { softDeleteExtension } from './middleware/soft-delete.js';

/**
 * Makes node-postgres read `sslmode` the way libpq, and so Prisma 6, did.
 *
 * Prisma 6's engine followed libpq: no `sslmode` meant `prefer`, and `require`
 * meant TLS without checking the certificate. node-postgres differs on both
 * counts. With no `sslmode` it does not use TLS at all, which Aurora's
 * `rds.force_ssl` rejects. With `require` it checks the certificate against
 * Node's trust store, which lacks the Amazon RDS CA. Either way every query
 * fails. In production we opt into pg's libpq mode and default to `require`;
 * anything the URL sets explicitly is left alone.
 */
export function withLibpqSslSemantics(connectionString: string): string {
  const url = new URL(connectionString);
  if (!url.searchParams.has('uselibpqcompat')) url.searchParams.set('uselibpqcompat', 'true');
  if (!url.searchParams.has('sslmode')) url.searchParams.set('sslmode', 'require');
  return url.toString();
}

// Prisma 7 connects through a driver adapter and no longer reads DATABASE_URL
// itself, so the URL is always resolved here. The test fallback is kept for
// parity with Prisma 6; vitest.config.ts always sets DATABASE_URL anyway.
function createBasePrismaClient(databaseUrl?: string) {
  const resolved =
    databaseUrl ??
    process.env.DATABASE_URL ??
    (process.env.NODE_ENV === 'test'
      ? 'postgresql://postgres:postgres@127.0.0.1:5432/naru_test'
      : undefined);
  const connectionString =
    resolved && process.env.NODE_ENV === 'production' ? withLibpqSslSemantics(resolved) : resolved;

  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// The client type once the soft-delete extension is applied
export type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

// Global Prisma client singleton instance
export let prisma: ExtendedPrismaClient = globalThis.__prisma || createPrismaClient();

// Ensure globalThis.__prisma is set for non-production environments
if (process.env.NODE_ENV !== 'production' && !globalThis.__prisma) {
  globalThis.__prisma = prisma;
}

declare global {
  // Allow global `var` declarations
  // eslint-disable-next-line no-var
  var __prisma: ExtendedPrismaClient | undefined;
}

/**
 * Generates an RDS IAM Auth Token
 * Equivalent to boto3's generate_db_auth_token
 */
async function getRDSToken() {
  const hostname =
    process.env.RDS_HOSTNAME ||
    'naru-website-cluster.cluster-cspumw4c8drx.us-east-1.rds.amazonaws.com';
  const port = parseInt(process.env.RDS_PORT || '5432');
  const username = process.env.RDS_USERNAME || 'postgres';

  const signer = new Signer({
    region: process.env.AWS_REGION || 'us-east-1',
    hostname,
    port,
    username,
  });
  return signer.getAuthToken();
}

// Create client with extension
function createPrismaClient(databaseUrl?: string) {
  return createBasePrismaClient(databaseUrl).$extends(softDeleteExtension);
}

async function initializePrisma() {
  // If prisma is already initialized and not just a default one, we might still want to re-initialize
  // if we need RDS IAM tokens in production.

  let url = process.env.DATABASE_URL;

  // Handle RDS IAM Authentication
  if (process.env.USE_RDS_IAM === 'true' && process.env.NODE_ENV === 'production') {
    const token = await getRDSToken();
    // Encode token because it contains special characters
    const encodedToken = encodeURIComponent(token);

    const hostname =
      process.env.RDS_HOSTNAME ||
      'naru-website-cluster.cluster-cspumw4c8drx.us-east-1.rds.amazonaws.com';
    const port = process.env.RDS_PORT || '5432';
    const dbName = process.env.RDS_DB_NAME || 'postgres';
    const username = process.env.RDS_USERNAME || 'postgres';
    const sslMode = process.env.RDS_SSL_MODE || 'verify-full';
    const sslCert = process.env.RDS_SSL_CERT_PATH || '/etc/ssl/certs/ca-certificates.crt';

    url = `postgresql://${username}:${encodedToken}@${hostname}:${port}/${dbName}?sslmode=${sslMode}&sslrootcert=${sslCert}`;

    // In this case, we definitely want a new client with the fresh token
    prisma = createPrismaClient(url);
  } else if (!prisma || prisma === globalThis.__prisma) {
    // If not production IAM, and we don't have a specific client yet (other than maybe the global one)
    if (!url) {
      try {
        url = appConfig.DATABASE_URL;
      } catch {
        // ignore
      }
    }

    if (url) {
      prisma = createPrismaClient(url);
    }
  }

  if (process.env.NODE_ENV !== 'production' && !globalThis.__prisma) {
    globalThis.__prisma = prisma;
  }

  return prisma;
}

// Export a promise-based getter since token generation is async
export const getPrisma = initializePrisma;

// Also provide a default export for backward compatibility
export { prisma as default };
