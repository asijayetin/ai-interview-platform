const crypto = require("crypto");

function signatureMatches(payload, signature, key) {
  if (typeof key !== "string" || !key || typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha256", key).update(payload).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

function testCheckoutEnabled(id, secret, environment, optIn) {
  return Boolean(id?.startsWith("rzp_test_") && secret && (environment !== "production" || optIn === "true"));
}

module.exports = { signatureMatches, testCheckoutEnabled };
