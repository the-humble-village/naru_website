// AI-assisted: see AI-ATTRIBUTION.md
// Prisma CLI configuration (migrate, generate, db seed, db execute). The running
// server does not read this file; src/db.ts builds its own connection.
//
// Prisma 7 no longer loads .env itself. Node's loadEnvFile never overwrites a
// variable that is already set, so an explicit DATABASE_URL (CI, the test-DB
// command in AGENTS.md) still wins over .env. A missing .env is fine: CI's lint
// and build jobs have none. Inlined rather than imported from src/utils/env.ts
// because the deployed release ships this file without src/.
import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Not prisma/config's env(): it throws when the variable is unset, and CI's
    // lint and build jobs run `prisma generate` with no database at all.
    url: process.env.DATABASE_URL ?? '',
  },
});
