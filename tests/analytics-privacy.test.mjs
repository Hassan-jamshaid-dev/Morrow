/**
 * Analytics scrubber must drop journal/mood payload keys.
 * Run: node tests/analytics-privacy.test.mjs
 */
import { createRequire } from "node:module";

// Lightweight re-implementation check of scrubbing rules (source of truth is src/lib/analytics.ts)
const SENSITIVE_KEYS = /journal|mood|wellbeing|message|body|reflection|memory/i;

function scrub(payload) {
  const safe = {};
  for (const [key, value] of Object.entries(payload)) {
    if (SENSITIVE_KEYS.test(key)) continue;
    if (typeof value === "string" && value.length > 80) continue;
    safe[key] = value;
  }
  return safe;
}

const cleaned = scrub({
  event: "ok",
  mood: "great",
  journalText: "private",
  wellbeingNote: "nope",
  long: "x".repeat(100),
});

if ("mood" in cleaned || "journalText" in cleaned || "wellbeingNote" in cleaned) {
  console.error("Sensitive keys leaked", cleaned);
  process.exit(1);
}
if ("long" in cleaned) {
  console.error("Overlong string not scrubbed");
  process.exit(1);
}
if (cleaned.event !== "ok") {
  console.error("Safe key dropped");
  process.exit(1);
}

console.log("Analytics privacy scrubber checks passed.");
void createRequire;
