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

test("preparation avoids recent titles when fresh problems are available",()=>{
  const allowed=tasks.filter(t=>t[1]==="Easy").slice(0,2).concat(tasks.filter(t=>t[1]==="Medium").slice(0,1)).map(t=>t[0]);
  const excluded=tasks.map(t=>t[0]).filter(t=>!allowed.includes(t)).map(t=>"  "+t.toUpperCase()+"  ");
  assert.deepEqual(fallback("Java",excluded).map(p=>p.title).sort(),allowed.sort());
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

test("every Python reference runs against edge cases when Python is installed", t=>{
  const python = ["python", "python3"].find(command =>
    spawnSync(command, ["--version"], {encoding:"utf8"}).status === 0);
  if (!python) return t.skip("Python is not installed");
  tasks.forEach((task,index)=>{
    for (const values of [[],[3,-2,7,0],[4,4,-5],[1,2,2,3],[-8,-3,-5]]) {
      const run=spawnSync(python,["-c",program(index,"Python",true)],{
        input:values.join(" "),encoding:"utf8",timeout:5000
      });
      assert.equal(run.status,0,task[0]+": "+run.stderr);
      assert.equal(run.stdout.trim(),String(task[5](values)),task[0]);
    }
  });
});
