const { domainToASCII } = require("node:url");

// Accept any deliverable domain suffix, including multi-part country suffixes.
// Delivery and ownership are confirmed by the existing email verification flow.
function isValidEmail(value) {
  if (typeof value !== "string") return false;
  const email = value.trim();
  if (Buffer.byteLength(email, "utf8") > 254) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) ||
      local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  const ascii = domainToASCII(domain);
  const labels = ascii.split(".");
  return labels.length >= 2 && labels.every(label =>
    label.length > 0 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  ) && /^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(labels.at(-1));
}

module.exports = { isValidEmail };
