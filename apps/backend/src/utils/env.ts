// AI-assisted: see AI-ATTRIBUTION.md

/**
 * Loads ./.env (relative to the cwd) into process.env, using Node's built-in
 * parser. Like dotenv, it never overwrites a variable that is already set, so an
 * explicit DATABASE_URL (CI, the test-DB command in AGENTS.md) still wins over
 * .env. A missing file is not an error: CI's lint and build jobs have none.
 */
export function loadEnvFile(): void {
  try {
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}
