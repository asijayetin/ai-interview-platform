const test=require("node:test");
const assert=require("node:assert/strict");
const {catalog,buildCatalog,languages}=require("../codingCatalogPrograms");
const {hasFunctionScaffold,publicProblems,validateProblems}=require("../codingSessions");
const {fingerprint}=require("../codingQuestionPool");
const {outputsMatch}=require("../codingJudge");

test("practice catalog contains 700 distinct Easy and 300 distinct Medium LeetCode IDs",()=>{
  assert.equal(catalog.length,1000);
  assert.equal(catalog.filter(q=>q.difficulty==="Easy").length,700);
  assert.equal(catalog.filter(q=>q.difficulty==="Medium").length,300);
  assert.equal(new Set(catalog.map(q=>q.id)).size,1000);
  assert.equal(new Set(catalog.map(q=>fingerprint("leetcode:"+q.id))).size,1000);
  assert.ok(catalog.some(q=>q.id===1 && q.title==="Two Sum"));
});
test("every language has an editable function and three distinct bounded cases",()=>{
  for(const language of languages){
    const rows=buildCatalog(language);
    assert.equal(rows.length,1000);
    for(const q of rows){
      assert.ok(hasFunctionScaffold(q.starterCode,q.functionName),language+": "+q.title);
      assert.equal(new Set(q.testCases.map(t=>t.input)).size,3,q.title);
      assert.ok(q.testCases.every(t=>t.input.length<=10000&&t.output.length<=2000),q.title);
      assert.equal(q.exampleOutput,q.testCases[0].output);
    }
    const session=[rows.find(q=>q.difficulty==="Easy"),rows.filter(q=>q.difficulty==="Easy")[1],rows.find(q=>q.difficulty==="Medium")];
    assert.ok(validateProblems(session));
    assert.ok(publicProblems(session).every(q=>!q.referenceCode));
  }
});
test("structured outputs compare semantically and support explicitly unordered results",()=>{
  assert.ok(outputsMatch("[1, 2]","[1,2]"));
  assert.ok(outputsMatch("[2,1]","[1,2]",true));
  assert.equal(outputsMatch("[2,1]","[1,2]"),false);
  assert.ok(outputsMatch("[0.3333333333]","[0.333333]"));
  assert.equal(outputsMatch("[1,1]","[1,2]",true),false);
});

test("timed interviews and practice resolve only canonical catalog questions",async()=>{
  const {reserveQuestions,canonicalProblem}=require("../codingQuestionPool");
  const {Pool,Exposure}=require("../models/CodingQuestionPool");
  const original={aggregate:Pool.aggregate,distinct:Exposure.distinct,create:Exposure.create,deleteMany:Exposure.deleteMany};
  const seen=new Set();
  const legacy={fingerprint:fingerprint("Count adjacent gaps · K=48"),problem:{title:"Count adjacent gaps · K=48",difficulty:"Easy"}};
  const rows=catalog.map(q=>({fingerprint:fingerprint("leetcode:"+q.id),problem:{...q,leetcodeId:q.id}}));
  try{
    Exposure.distinct=async()=>[...seen];
    Exposure.create=async({fingerprint:fp})=>{seen.add(fp);};
    Exposure.deleteMany=async()=>{};
    Pool.aggregate=async pipeline=>{
      const m=pipeline[0].$match;
      return [...rows,legacy].filter(r=>r.problem.difficulty===m["problem.difficulty"] &&
        m.fingerprint.$in.includes(r.fingerprint) && !m.fingerprint.$nin.includes(r.fingerprint));
    };
    const timed=await reserveQuestions("user","Java","timed",[],true);
    const practice=await reserveQuestions("user","Java","practice");
    assert.ok([...timed,...practice].every(p=>p.leetcodeId && canonicalProblem("Java",p.leetcodeId)));
    assert.equal(new Set([...timed,...practice].map(p=>p.id)).size,6);
    assert.equal(canonicalProblem("Java",undefined),null);
    assert.equal(canonicalProblem("Java",1).title,"Two Sum");
  }finally{
    Pool.aggregate=original.aggregate;Exposure.distinct=original.distinct;
    Exposure.create=original.create;Exposure.deleteMany=original.deleteMany;
  }
});
test("session reservation excludes previous assignments across languages",async()=>{
  const {Pool,Exposure}=require("../models/CodingQuestionPool");
  const {reserveQuestions}=require("../codingQuestionPool");
  const original={aggregate:Pool.aggregate,distinct:Exposure.distinct,create:Exposure.create,deleteMany:Exposure.deleteMany};
  const assigned=new Set(),pool=catalog.map(q=>({fingerprint:fingerprint("leetcode:"+q.id),problem:{...q,leetcodeId:q.id}}));
  try{
    Exposure.distinct=async()=>[...assigned];
    Exposure.create=async({fingerprint:fp})=>{if(assigned.has(fp))throw Object.assign(Error("duplicate"),{code:11000});assigned.add(fp);};
    Exposure.deleteMany=async()=>{};
    Pool.aggregate=async pipeline=>{
      const query=pipeline[0].$match;
      return pool.filter(r=>r.problem.difficulty===query["problem.difficulty"]&&
        query.fingerprint.$in.includes(r.fingerprint)&&!query.fingerprint.$nin.includes(r.fingerprint)).slice(0,12);
    };
    const a=await reserveQuestions("user","Java","first");
    const b=await reserveQuestions("user","Python","second");
    assert.deepEqual(a.map(q=>q.difficulty),["Easy","Easy","Medium"]);
    assert.deepEqual(b.map(q=>q.difficulty),["Easy","Easy","Medium"]);
    assert.equal(new Set([...a,...b].map(q=>q.id)).size,6);
  }finally{
    Pool.aggregate=original.aggregate;Exposure.distinct=original.distinct;
    Exposure.create=original.create;Exposure.deleteMany=original.deleteMany;
  }
});
