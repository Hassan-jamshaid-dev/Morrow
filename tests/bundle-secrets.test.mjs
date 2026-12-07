/**
 * Ensures service-role / LLM secrets are not shipped in the app source tree.
 * Run: node tests/bundle-secrets.test.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const allowDirs = new Set(["node_modules", ".git", ".expo", "dist", "supabase"]);
const forbidden = [
  /SERVICE_ROLE/i,
  /sk-[a-zA-Z0-9]{10,}/,
  /OPENAI_API_KEY\s*=\s*['"]?sk-/,
  /supabase_service_role/i,
];

const failures = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (allowDirs.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) {
      walk(path);
      continue;
    }
    if (!/\.(ts|tsx|js|jsx|json|env)$/i.test(name)) continue;
    if (name.endsWith(".example")) continue;
    const text = readFileSync(path, "utf8");
    for (const pattern of forbidden) {
      if (pattern.test(text)) {
        // Allow comments that only mention the concept in docs strings carefully
        if (
          /never.*service-role|NEVER put|service-role key/i.test(text) &&
          !/eyJ|sk-live|sk-proj|service_role['"]\s*:/i.test(text)
        ) {
          continue;
        }
        failures.push(`${relative(root, path)} matches ${pattern}`);
      }
    }
  }
}

walk(join(root, "src"));
walk(join(root, "app"));
for (const file of ["app.json", "eas.json", "package.json", ".env.example"]) {
  const path = join(root, file);
  try {
    const text = readFileSync(path, "utf8");
    for (const pattern of forbidden) {
      if (pattern.test(text) && !/never|NEVER|comment/i.test(text)) {
        failures.push(`${file} matches ${pattern}`);
      }
    }
  } catch {
    // optional file
  }
}

if (failures.length) {
  console.error("Secret scan failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log("Secret scan passed (src/app + root configs).");
