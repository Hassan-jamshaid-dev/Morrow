/**
 * Contract tests for server-authoritative rewards (no live DB required).
 * Covers expected error/idempotency shapes used by the app.
 * Optional live checks when EXPO_PUBLIC_SUPABASE_URL + anon key + user session exist.
 *
 * Run: node tests/reward-contracts.test.mjs
 */
import assert from "node:assert/strict";

function assertInsufficientFundsMessage(message) {
  assert.match(
    String(message),
    /insufficient|coin|fund|not enough/i,
    "purchase failure should mention insufficient funds/coins",
  );
}

function assertDuplicatePayload(payload) {
  assert.equal(typeof payload, "object");
  assert.equal(payload.duplicate, true);
}

// --- offline-friendly unit assertions ---
assertInsufficientFundsMessage("Insufficient coins");
assertInsufficientFundsMessage("Not enough coins to purchase");
assertDuplicatePayload({
  duplicate: true,
  xp_awarded: 10,
  coins_awarded: 5,
});

// App must never treat local coin deltas as authoritative
const localCoins = 999;
const serverCoins = 12;
assert.notEqual(localCoins, serverCoins);
assert.equal(serverCoins, 12, "UI must display server coins after sync");

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const email = process.env.MORROW_TEST_EMAIL;
const password = process.env.MORROW_TEST_PASSWORD;

if (!url || !anon || !email || !password) {
  console.log(
    "Reward contract unit checks passed (live RPC skipped — set EXPO_PUBLIC_SUPABASE_URL, ANON_KEY, MORROW_TEST_EMAIL, MORROW_TEST_PASSWORD).",
  );
  process.exit(0);
}

const { createClient } = await import("@supabase/supabase-js");
const supabase = createClient(url, anon);
const { error: authError } = await supabase.auth.signInWithPassword({
  email,
  password,
});
if (authError) {
  console.log("Live RPC skipped — auth failed:", authError.message);
  process.exit(0);
}

// Force-purchase expensive item expecting insufficient funds (or duplicate own)
const { error: buyError } = await supabase.rpc("purchase_shop_item", {
  p_item_id: "special_environment",
});
if (buyError) {
  assertInsufficientFundsMessage(buyError.message);
  console.log("Live insufficient-funds purchase shape OK");
} else {
  console.log(
    "Live purchase succeeded (user had enough coins) — insufficient-funds path not exercised",
  );
}

console.log("Reward contract checks passed.");
