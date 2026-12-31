import assert from "node:assert/strict";
import { ensureHelperRegion, getDriverRange } from "./src/codingScaffold.js";

const examples = [
  ["java", "class Solution {\n static int solve() {\n // BEGIN SOLUTION\n return 0;\n // END SOLUTION\n }\n}\n"],
  ["csharp", "class Solution {\n static int solve() {\n // BEGIN SOLUTION\n return 0;\n // END SOLUTION\n }\n}\n"],
  ["cpp", "int solve() {\n // BEGIN SOLUTION\n return 0;\n // END SOLUTION\n}\n"],
  ["javascript", "function solve() {\n // BEGIN SOLUTION\n return 0;\n // END SOLUTION\n}\n"],
  ["python", "def solve():\n # BEGIN SOLUTION\n return 0\n # END SOLUTION\n"],
];
for (const [language, source] of examples) {
  const result = ensureHelperRegion(source + "// BEGIN DRIVER\nrunner\n// END DRIVER\n", language);
  assert.match(result, /BEGIN HELPERS/);
  assert.ok(result.indexOf("END SOLUTION") < result.indexOf("BEGIN HELPERS"));
  assert.ok(result.indexOf("END HELPERS") < result.indexOf("BEGIN DRIVER"));
  assert.equal(ensureHelperRegion(result, language), result);
  assert.ok(getDriverRange(result, language));
  if (language === "java" || language === "csharp") {
    assert.ok(result.indexOf("END HELPERS") < result.lastIndexOf("}", result.indexOf("BEGIN DRIVER")));
  }
}
console.log("Helper regions passed for all five languages.");

const misplaced = `class Solution {
    static int solve() {
        // BEGIN SOLUTION
        return 7;
        // END SOLUTION
    }
    public static void main(String[] args) {
        if (true) { System.out.println("}"); }
    }
}
// BEGIN HELPERS
static int helper() { return 3; }
// END HELPERS
`;
const fixed = ensureHelperRegion(misplaced, "java");
assert.ok(fixed.indexOf("END SOLUTION") < fixed.indexOf("BEGIN HELPERS"));
assert.ok(fixed.indexOf("END HELPERS") < fixed.indexOf("static void main"));
assert.match(fixed, /static int helper\(\) \{ return 3; \}/);
assert.equal(ensureHelperRegion(fixed, "java"), fixed);
const main = getDriverRange(fixed, "java");
assert.ok(main);
assert.ok(!fixed.slice(main.from, main.to).includes("BEGIN HELPERS"));
assert.ok(fixed.slice(main.from, main.to).includes('println("}")'));
const noHelpers = misplaced.slice(0, misplaced.indexOf("// BEGIN HELPERS"));
const added = ensureHelperRegion(noHelpers, "java");
assert.ok(added.indexOf("END SOLUTION") < added.indexOf("BEGIN HELPERS"));
assert.ok(added.indexOf("END HELPERS") < added.indexOf("static void main"));
assert.ok(getDriverRange(added, "java"));
console.log("Java main is hidden and helpers stay directly below the solution.");
