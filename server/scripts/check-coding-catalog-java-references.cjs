const fs=require("fs"),os=require("os"),path=require("path"),cp=require("child_process");
const {catalog,program}=require("../codingCatalogPrograms"),{outputsMatch}=require("../codingJudge");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-reference-check-"));
const rows=catalog.filter(q=>q.references.java),fail=[];let checked=0;
for(let start=0;start<rows.length;start+=30){
 const files=[],batch=rows.slice(start,start+30);
 for(const q of batch){
  const p=program(q,"Java",true),pkg="q"+q.id;
  const file=path.join(dir,pkg+".java");
  // Main is package-private, so the source filename may differ.
  fs.writeFileSync(file,"package "+pkg+";\n"+p.referenceCode);files.push(file);
 }
 const c=cp.spawnSync("javac",["-encoding","UTF-8","-d",dir,...files],{encoding:"utf8",maxBuffer:5e6,timeout:60000});
 if(c.status!==0){fail.push(["batch "+start,"compile",c.stderr.slice(0,900)]);continue;}
 for(const q of batch){
  const p=program(q,"Java",true),t=p.testCases[0];
  const r=cp.spawnSync("java",["-cp",dir,"q"+q.id+".Main"],{input:t.input,encoding:"utf8",timeout:5000});
  if(r.status!==0||!outputsMatch(r.stdout,t.output,p.unordered))fail.push([q.id,q.title,(r.stderr||r.stdout).slice(0,180),t.output.slice(0,100)]);
  checked++;
 }
}
console.log(JSON.stringify({checked,failures:fail.length,examples:fail.slice(0,30)},null,2));
fs.rmSync(dir,{recursive:true,force:true});process.exitCode=fail.length?1:0;
