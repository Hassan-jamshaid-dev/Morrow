#!/usr/bin/env node
/**
 * Runs supabase/tests/security_rls.sql against local Supabase when available.
 * Skips gracefully (exit 0 with notice) if DB is not running.
 *
 * Usage: npm run test:security:rls
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const sqlPath = join(root, "supabase", "tests", "security_rls.sql");

if (!existsSync(sqlPath)) {
  console.error("Missing", sqlPath);
  process.exit(1);
}

function tryStatus() {
  const r = spawnSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    shell: true,
  });
  return r;
}

const status = tryStatus();
if (status.status !== 0) {
  console.log(
    "[test:security:rls] Local Supabase not running — skipping RLS SQL.",
  );
  console.log("Start with `npm run db:start` then re-run this script.");
  process.exit(0);
}

const envText = status.stdout || "";
const dbUrlMatch = envText.match(/DB_URL="([^"]+)"/);
const dbUrl = dbUrlMatch?.[1] || process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

if (!dbUrl) {
  console.log(
    "[test:security:rls] No DB_URL from supabase status — skipping.",
  );
  process.exit(0);
}

console.log("[test:security:rls] Running security_rls.sql …");
const psql = spawnSync(
  "psql",
  [dbUrl, "-v", "ON_ERROR_STOP=1", "-f", sqlPath],
  { encoding: "utf8", shell: true },
);

if (psql.status !== 0) {
  // auth.users schema differs across Supabase versions — fall back to contract tests
  console.error(psql.stderr || psql.stdout);
  console.error(
    "[test:security:rls] psql failed. Contract tests in tests/ still cover RPC shapes.",
  );
  process.exit(1);
}

console.log(psql.stdout);
console.log("[test:security:rls] PASS");
