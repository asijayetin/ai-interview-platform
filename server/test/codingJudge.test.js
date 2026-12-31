const test=require("node:test");
const assert=require("node:assert/strict");
const {outputsMatch,readCompilerResult}=require("../codingJudge");

test("numeric arrays accept normal output formatting and reject wrong values",()=>{
  assert.equal(outputsMatch("3 4 4 3\r\n","3\n4\n4\n3"),true);
  assert.equal(outputsMatch("3 4 3","3 4 4"),false);
  assert.equal(outputsMatch("0",""),false);
  assert.equal(outputsMatch("true","false"),false);
  assert.equal(outputsMatch("hello  world","hello world"),false);
});
test("compiler errors are read from the compilation stage",()=>{
  const r=readCompilerResult({compile:{code:1,stderr:"Main.java:4: error"},run:null});
  assert.equal(r.compileFailed,true);
  assert.equal(r.exitCode,1);
  assert.match(r.compileOutput,/error/);
});
test("runtime errors remain runtime errors and successful warnings do not fail",()=>{
  const r=readCompilerResult({compile:{code:0,stderr:"warning"},run:{code:1,stderr:"exception"}});
  assert.equal(r.compileFailed,false);
  assert.equal(r.compileOutput,"");
  assert.equal(r.stderr,"exception");
  assert.equal(r.exitCode,1);
  assert.equal(readCompilerResult({run:{code:0,stdout:"5\n"}}).exitCode,0);
  assert.equal(readCompilerResult({}).exitCode,null);
});
test("count below threshold uses all values, excluding the threshold itself",()=>{
  const p=require("../codingPracticeBank").buildBank("Java").find(q=>q.title==="Count values below threshold · K=18");
  assert.deepEqual(p.testCases.map(t=>t.output),["5","3","18"]);
  assert.equal(p.exampleOutput,"5");
});
test("bundled practice cases cover nonempty boundaries and repair only known legacy cases",()=>{
  const {buildBank,repairBankProblem,legacyBankCases}=require("../codingPracticeBank");
  const p=buildBank("Java").find(q=>q.title==="Count values below threshold · K=18");
  const old=legacyBankCases(18,(a,k)=>a.filter(x=>x<k).length);
  const repaired=repairBankProblem({...p,testCases:old},"Java");
  assert.deepEqual(repaired.testCases,p.testCases);
  assert.equal(repaired.testCases[0].output,"5");
  assert.notEqual(repaired.testCases[1].input,old[1].input);
  const custom={...p,referenceCode:"independent solution",testCases:old};
  assert.equal(repairBankProblem(custom,"Java"),custom);
});
