const fs=require("fs"),os=require("os"),path=require("path"),cp=require("child_process");
const {catalog,program}=require("../codingCatalogPrograms");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-java-check-"));
let checked=0,fail=[];
for(const q of catalog.filter(q=>q.references.java).slice(0,60)){
 const p=program(q,"Java",true),file=path.join(dir,"Main.java");
 fs.writeFileSync(file,p.referenceCode);
 let c=cp.spawnSync("javac",[file],{encoding:"utf8",timeout:15000});
 if(c.status!==0){fail.push([q.id,q.title,"compile",c.stderr.slice(0,200)]);continue;}
 for(const t of p.testCases){
  const r=cp.spawnSync("java",["-cp",dir,"Main"],{input:t.input,encoding:"utf8",timeout:5000});
  const {outputsMatch}=require("../codingJudge");
  if(r.status!==0||!outputsMatch(r.stdout,t.output,p.unordered)){fail.push([q.id,q.title,"output",(r.stderr||r.stdout).slice(0,160)]);break;}
 }
 checked++;
}
console.log(JSON.stringify({checked,fail},null,2));
fs.rmSync(dir,{recursive:true,force:true});
