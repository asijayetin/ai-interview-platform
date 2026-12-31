const test=require("node:test");
const assert=require("node:assert/strict");
const {fingerprint,TARGET,languages}=require("../codingQuestionPool");
test("question identity is stable across punctuation and case",()=>{
  assert.equal(fingerprint("Two Sum"),fingerprint("TWO-SUM"));
  assert.notEqual(fingerprint("Two Sum"),fingerprint("Three Sum"));
});
test("pool targets cover supported languages",()=>{
  assert.ok(TARGET>=3);
  assert.equal(new Set(languages).size,5);
});
