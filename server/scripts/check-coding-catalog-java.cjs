const fs=require("fs"),os=require("os"),path=require("path"),cp=require("child_process");
const {buildCatalog}=require("../codingCatalogPrograms");
const rows=buildCatalog("Java"),dir=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-catalog-"));
let failures=[];
for(let start=0;start<rows.length;start+=40){
 const batch=rows.slice(start,start+40), files=[];
 batch.forEach((p,i)=>{
  const n=start+i, name="Main"+n;
  const source=p.starterCode.replace(/\b(Solution|Main|TreeNode|ListNode)\b/g,x=>x+n);
  const file=path.join(dir,name+".java");fs.writeFileSync(file,source);files.push(file);
 });
 const result=cp.spawnSync("javac",files,{encoding:"utf8",maxBuffer:5e6});
 if(result.status!==0){failures.push(result.stderr);break;}
}
console.log("Java scaffold compilation:",failures.length?"FAILED":"passed",rows.length);
if(failures.length)console.error(failures[0].slice(0,5000));
// Temporary compiler output is confined to the directory created above.
fs.rmSync(dir,{recursive:true,force:true});
process.exitCode=failures.length?1:0;
