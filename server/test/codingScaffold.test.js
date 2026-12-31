const test = require("node:test");
const assert = require("node:assert/strict");
const { fallback, hasFunctionScaffold, validateProblems } = require("../codingSessions");

test("all bundled languages retain the requested function and editable region", () => {
  for (const language of ["Java", "C++", "Python", "JavaScript", "C#"]) {
    const problems = fallback(language);
    assert.equal(validateProblems(problems), true, language);
    for (const problem of problems) {
      assert.equal(hasFunctionScaffold(problem.starterCode, problem.functionName), true, language);
      assert.equal(hasFunctionScaffold(problem.starterCode, "missingFunction"), false);
    }
  }
});

test("rejects a driver before the solution and import-only templates", () => {
  const malformed = "// BEGIN DRIVER\nclass Main {}\n// END DRIVER\nclass Solution {\nstatic int solve() {\n// BEGIN SOLUTION\nreturn 0;\n// END SOLUTION\n}\n}";
  assert.equal(hasFunctionScaffold(malformed, "solve"), false);
  assert.equal(hasFunctionScaffold("import java.util.*;\n// BEGIN SOLUTION\n// END SOLUTION", "solve"), false);
});
