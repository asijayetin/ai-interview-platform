const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeGeneratedProblems,validateProblems,fallback}=require("../codingSessions");

test("normalizes AI scalar examples and marks an unmarked Python function",()=>{
  const problems=fallback("Python");
  const p=problems[0];
  p.starterCode="def solve(a):\n    return None\n\nif __name__ == '__main__':\n    print(solve([]))\n";
  p.difficulty=p.difficulty.toLowerCase();
  p.testCases=p.testCases.map((t,i)=>({input:String(i),output:i}));
  const result=normalizeGeneratedProblems(problems,"Python");
  assert.match(result[0].starterCode,/# BEGIN SOLUTION\n    return None\n    # END SOLUTION/);
  assert.equal(result[0].exampleOutput,"0");
  assert.equal(validateProblems(result),true);
});

test("marks only the requested Java function body",()=>{
  const p={functionName:"solve",starterCode:"class Solution { static int solve(int x) { return 0; } }\nclass Main {}"};
  const [result]=normalizeGeneratedProblems([p],"Java");
  assert.match(result.starterCode,/BEGIN SOLUTION\n return 0;\n    \/\/ END SOLUTION\n}/);
  assert.match(result.starterCode,/class Main/);
});
