const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const original = require("../content/dsa-problems.json");
const extended = require("../content/dsa-extended.json");
const specs = require("../content/dsa-extended-specs.cjs");
const descriptions = require("../content/dsa-descriptions.cjs");

test("DSA catalog is synchronized, unique and contains three judged cases per problem", () => {
  const client = JSON.parse(fs.readFileSync(path.join(__dirname, "../../client/src/dsa-extended.json"), "utf8"));
  assert.deepEqual(client, extended);
  const all = [...original, ...extended];
  assert.equal(new Set(all.map(q => q.id)).size, all.length);
  assert.equal(new Set(all.map(q => q.title.toLowerCase())).size, all.length);
  const counts = Object.fromEntries(["Easy","Medium","Hard"].map(d => [d, all.filter(q => q.difficulty === d).length]));
  assert.ok(counts.Easy >= 100 && counts.Medium >= 100 && counts.Hard >= 50 && counts.Hard <= 60);
  for (const q of all) {
    assert.equal(q.tests.length, 3, q.id);
    assert.ok(q.tests.every(t => typeof t.input === "string" && typeof t.output === "string"), q.id);
  }
});

test("extended problems have typed functions and explicit statements", () => {
  for (const s of specs) assert.ok(s.description || descriptions[s.id], s.id);
  for (const q of extended) {
    assert.match(q.typed.signature, /^static long \w+\(int\[\] a(?:, int k)?\)$/);
    assert.ok(q.typed.solution && q.typed.driver && q.description, q.id);
  }
});
