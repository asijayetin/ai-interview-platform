const test=require("node:test");
const assert=require("node:assert/strict");
const {createCompilerBudget}=require("../compilerBudget");

test("caps execution starts and recovers after the rolling window",async()=>{
  let time=100000;
  const budget=createCompilerBudget({perMinute:2,concurrency:1,now:()=>time});
  assert.equal(await budget.run(()=>1),1);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(await budget.run(()=>2),2);
  await new Promise(resolve=>setImmediate(resolve));
  await assert.rejects(budget.run(()=>3),{statusCode:429});
  time+=60001;
  assert.equal(await budget.run(()=>4),4);
});

test("limits concurrency and stops after provider rate limiting",async()=>{
  const budget=createCompilerBudget({perMinute:10,concurrency:1});
  let release,started=false;
  const first=budget.run(()=>new Promise(resolve=>{release=resolve;}));
  const second=budget.run(()=>{started=true;});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(started,false);
  const rejected=assert.rejects(second,{statusCode:429});
  budget.providerLimited(60);
  await rejected;
  release();
  await first;
});
