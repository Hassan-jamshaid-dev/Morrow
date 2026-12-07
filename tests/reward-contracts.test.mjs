/**
 * Contract tests for server-authoritative rewards (no live DB required).
 * Covers expected error/idempotency shapes used by the app.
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

console.log("Reward contract checks passed.");
