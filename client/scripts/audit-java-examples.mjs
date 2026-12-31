import {QUESTIONS} from "../src/dsaQuestions.js";
import {buildJavaTemplate} from "../src/dsaJava.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";

// Compile and execute the same Java templates shown in the workspace.
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-audit-"));
const failures=[];
const quote=s=>JSON.stringify(String(s)).replace(/\\u2028/g," ");
try{
  const batches=[];
  for(let start=0;start<QUESTIONS.length;start+=25){
    const group=QUESTIONS.slice(start,start+25);
    let source="import java.util.*; import static java.util.Arrays.sort;\n";
    for(let j=0;j<group.length;j++){
      const q=group[j],i=start+j;
      const code=buildJavaTemplate(q,{answer:true}).replace(/^import .*?;\s*/gm,"")
        .replace(/\bSolution\b/g,`Solution${i}`).replace(/\bMain\b/g,`Main${i}`);
      source+=code+"\n";
    }
    const checks=group.flatMap((q,j)=>q.tests.map((t,k)=>
      `check(${start+j},${k},${quote(t.input)},${quote(t.output)});`)).join("\n");
    source+=`public class Audit${start} {
      static void check(int id,int example,String input,String expected) {
        java.io.PrintStream old=System.out;
        java.io.InputStream oldIn=System.in;
        java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
        try {
          System.setIn(new java.io.ByteArrayInputStream(input.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
          System.setOut(new java.io.PrintStream(bytes));
          Class.forName("Main"+id).getMethod("main",String[].class).invoke(null,(Object)new String[0]);
        } catch(Throwable e) { old.println(id+":"+example+":EXCEPTION "+e.getCause()); }
        finally { System.setOut(old); System.setIn(oldIn); }
        String actual=bytes.toString().trim().replaceAll("\\\\s+"," ");
        if(!actual.equals(expected.trim().replaceAll("\\\\s+"," "))) old.println(id+":"+example+":EXPECTED "+expected+" ACTUAL "+actual);
      }
      public static void main(String[] args){${checks}}
    }`;
    // Package-private entry classes need reflective access.
    source=source.replace('Class.forName("Main"+id).getMethod("main",String[].class).invoke(null,(Object)new String[0]);',
      'java.lang.reflect.Method m=Class.forName("Main"+id).getDeclaredMethod("main",String[].class);m.setAccessible(true);m.invoke(null,(Object)new String[0]);');
    const file=`Audit${start}.java`;
    fs.writeFileSync(path.join(dir,file),source);
    const compile=spawnSync("javac",[file],{cwd:dir,encoding:"utf8",timeout:120000});
    if(compile.status!==0){failures.push(`Batch ${start} compile: ${compile.stderr}`);continue;}
    const run=spawnSync("java",["-cp",dir,`Audit${start}`],{cwd:dir,encoding:"utf8",timeout:120000});
    if(run.status!==0)failures.push(`Batch ${start} runtime: ${run.stderr}`);
    if(run.stdout.trim())failures.push(run.stdout.trim());
    batches.push(group.length);
  }
  console.log(`Audited ${batches.reduce((a,b)=>a+b,0)} Java problems.\n`+failures.join("\n"));
  if(failures.length)process.exitCode=1;
}finally{fs.rmSync(dir,{recursive:true,force:true});}
