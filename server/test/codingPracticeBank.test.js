const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const {spawnSync}=require("node:child_process");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const {buildBank,families,makeProgram}=require("../codingPracticeBank");
const {hasFunctionScaffold}=require("../codingSessions");

test("bundled variants have unique identities, examples and editable functions",()=>{
  for(const language of ["Java","C++","Python","JavaScript","C#"]){
    const bank=buildBank(language);
    assert.ok(bank.length>=1000);
    assert.equal(new Set(bank.map(p=>p.title)).size,bank.length);
    for(const p of bank){
      assert.ok(hasFunctionScaffold(p.starterCode,p.functionName),language+" "+p.title);
      assert.equal(new Set(p.testCases.map(t=>t.input)).size,3);
      assert.equal(p.exampleOutput,p.testCases[0].output);
    }
  }
});

test("JavaScript references match every bundled example",()=>{
  for(const p of buildBank("JavaScript")){
    for(const t of p.testCases){
      let output;
      vm.runInNewContext(p.referenceCode,{
        require:()=>({readFileSync:()=>t.input}),
        console:{log:v=>{output=String(v);}}
      },{timeout:1000});
      assert.equal(output,t.output,p.title);
    }
  }
});

test("Python references match representative examples when Python is installed",t=>{
  const probe=spawnSync("python",["--version"],{encoding:"utf8"});
  if(probe.error||probe.status!==0){t.skip("Python unavailable");return;}
  const bank=buildBank("Python");
  for(let i=0;i<families.length;i++){
    const p=bank[i*50+12];
    for(const c of p.testCases){
      const run=spawnSync("python",["-c",p.referenceCode],{input:c.input,encoding:"utf8",timeout:5000});
      assert.equal(run.status,0,run.stderr);
      assert.equal(run.stdout.trim(),c.output,p.title);
    }
  }
});

test("Java reference algorithms compile and match all examples when JDK is installed",t=>{
  const probe=spawnSync("javac",["-version"],{encoding:"utf8"});
  if(probe.error||probe.status!==0){t.skip("JDK unavailable");return;}
  const bank=buildBank("Java");
  const classes=families.map((f,i)=>`static class P${i} { static int solve(int[] a,int k){${f[4]}} }`).join("\n");
  const checks=bank.map((p,i)=>p.testCases.map(c=>{
    const v=c.input.trim().split(/\s+/).map(Number), n=v[0], k=v[n+1];
    return `if(P${Math.floor(i/50)}.solve(new int[]{${v.slice(1,n+1).join(",")}},${k})!=${c.output}) throw new AssertionError("${i}");`;
  }).join("\n"));
  const methods=families.map((_,i)=>`static void check${i}(){${checks.slice(i*50,(i+1)*50).join("\n")}}`).join("\n");
  const calls=families.map((_,i)=>`check${i}();`).join("");
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-bank-test-"));
  try{
    fs.writeFileSync(path.join(dir,"BankCheck.java"),`public class BankCheck { ${classes} ${methods} public static void main(String[] args){${calls}} }`);
    const compile=spawnSync("javac",["BankCheck.java"],{cwd:dir,encoding:"utf8",timeout:60000});
    assert.equal(compile.status,0,compile.stderr);
    const run=spawnSync("java",["-cp",dir,"BankCheck"],{cwd:dir,encoding:"utf8",timeout:30000});
    assert.equal(run.status,0,run.stderr);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
