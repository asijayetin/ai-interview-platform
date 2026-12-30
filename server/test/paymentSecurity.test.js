const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { signatureMatches, testCheckoutEnabled } = require("../paymentSecurity");

test("signature verification rejects altered payloads and malformed signatures", () => {
  const signature = crypto.createHmac("sha256", "test-secret").update("order_1|pay_1").digest("hex");
  assert.equal(signatureMatches("order_1|pay_1", signature, "test-secret"), true);
  assert.equal(signatureMatches("order_2|pay_1", signature, "test-secret"), false);
  assert.equal(signatureMatches("order_1|pay_1", "bad", "test-secret"), false);
  assert.equal(signatureMatches("order_1|pay_1", signature, ""), false);
});

test("checkout only accepts test keys and requires production opt-in", () => {
  assert.equal(testCheckoutEnabled("rzp_live_123", "secret", "production", "true"), false);
  assert.equal(testCheckoutEnabled("rzp_test_123", "secret", "production", ""), false);
  assert.equal(testCheckoutEnabled("rzp_test_123", "secret", "production", "true"), true);
  assert.equal(testCheckoutEnabled("rzp_test_123", "secret", "development", ""), true);
});
