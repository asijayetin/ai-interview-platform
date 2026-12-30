const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidEmail } = require("../emailAddress");

test("accepts common providers and multi-part institutional domains", () => {
  for (const email of ["student@college.edu.in", "person@yahoo.com", "person@microsoft.in",
    "person@outlook.co.uk", "person@university.ac.in", " person+tag@gmail.com "]) {
    assert.equal(isValidEmail(email), true, email);
  }
});

test("rejects malformed addresses", () => {
  for (const email of ["", "a@b", "a@@example.com", "a@.com", "a@foo..in",
    "a b@example.com", "a@-example.com", ".a@example.com", null]) {
    assert.equal(isValidEmail(email), false, String(email));
  }
});
