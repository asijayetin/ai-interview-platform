const test=require("node:test");
const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const {fallback,publicProblems,program,tasks,validateProblems}=require("../codingSessions");

test("fallback sessions have distinct problems and hide reference code",()=>{
  for(const language of ["Java","C++","C#","JavaScript","Python"]){
    const session=fallback(language);
    assert.equal(validateProblems(session),true);
    assert.equal(new Set(session.map(p=>p.title)).size,3);
    assert.ok(publicProblems(session).every(p=>!("referenceCode" in p)));
  }
  const excluded=tasks.map(t=>t[0]);
  assert.equal(validateProblems(fallback("Java",excluded)),true);
});

test("every JavaScript reference produces the expected results",()=>{
  tasks.forEach((task,index)=>{
    for(const values of [[],[3,-2,7,0],[4,4,-5],[1,2,2,3],[-8,-3,-5]]){
      const run=spawnSync(process.execPath,["-e",program(index,"JavaScript",true)],{input:values.join(" "),encoding:"utf8",timeout:3000});
      assert.equal(run.status,0,task[0]+": "+run.stderr);
      assert.equal(run.stdout.trim(),String(task[5](values)),task[0]);
    }
  });
});
