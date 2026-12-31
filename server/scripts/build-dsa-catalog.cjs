// Generate the shared catalog and typed function definitions. Run with a JDK on PATH.
const fs=require("node:fs"), path=require("node:path"), os=require("node:os"), cp=require("node:child_process");
const specs=require("../content/dsa-extended-specs.cjs");
const descriptions=require("../content/dsa-descriptions.cjs");
const root=path.resolve(__dirname,"../..");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"acevia-dsa-"));
const parameterOverrides={
  "hard-cut-stick":[7,5,5],"hard-inversion-permutation":[1,3,0],
  "max-subarray-k":[2,2,1],"max-card-score":[3,2,1],"minimum-window-sum":[2,2,2],
  "find-closest-elements-sum":[2,2,1],"max-two-windows":[2,2,1],"min-size-sum":[7,4,5],
  "kth-smallest":[2,2,1],"kth-largest-distinct":[2,2,1],"hard-maximum-rectangle":[3,2,2],
  "hard-sliding-median":[3,2,1],"hard-max-sum-three-windows":[2,1,1],
  "hard-max-three-sum":[2,1,1],"hard-min-path-grid":[3,2,1],
  "hard-largest-square":[3,2,1],"hard-chessboard-paths":[3,2,1],
  "hard-maximum-rectangle-sum":[2,3,1],"hard-kth-xor":[3,2,1],
  "hard-egg-drop":[2,3,2],"hard-allocate-books":[2,3,2],
  "hard-smallest-range-lists":[3,2,4],"hard-partition-k-subsets":[4,2,2],
  "hard-minimum-incompatibility":[2,2,2],"hard-min-sessions":[3,4,2],
  "hard-split-largest":[2,3,2],"hard-kth-subarray-sum":[5,4,2],
  "hard-max-sum-no-overlap":[2,2,1],"hard-constrained-subsequence":[2,1,2],
  "hard-max-jump-score":[2,1,2],"hard-knapsack":[5,3,4],
  "hard-minimum-incompatibility":[2,2,2],"hard-max-submatrix-no-larger":[2,4,0],
  "town-judge":[2,3,3],"binary-gap":[22,8,5],"add-digits":[38,0,99],
  "ugly-number":[6,14,1],"arrange-coins":[5,8,1],"perfect-square":[16,14,1],
  "digit-product-difference":[234,4421,5],"count-divisible":[2,3,1],"multiples-three":[3,4,1]
};
const cases=specs.map(s=>s.cases.map((a,i)=>({a:s.id==="hard-matrix-chain"&&a.length<2?[1,1]:a,k:parameterOverrides[s.id]?.[i]??(s.parameter?Math.max(1,Math.min(3,a.length||1)):1)})));
const java="import java.util.*; import static java.util.Arrays.sort; public class Check {\n"+
specs.map((s,i)=>`static class P${i} { static long solve(int[] a,int k){ ${s.body} } }`).join("\n")+
"\npublic static void main(String[] args){\n"+specs.map((s,i)=>cases[i].map(({a,k},j)=>
  `try{System.out.println("${i}:${j}:"+P${i}.solve(new int[]{${a.join(",")}},${k}));}catch(Throwable e){System.out.println("${i}:${j}:ERROR");}`).join("\n")).join("\n")+"\n}}";
try {
 fs.writeFileSync(path.join(tmp,"Check.java"),java);
 cp.execFileSync("javac",["Check.java"],{cwd:tmp,stdio:"pipe",timeout:120000});
 const output=cp.execFileSync("java",["-cp",tmp,"Check"],{cwd:tmp,encoding:"utf8",timeout:120000}).trim().split(/\r?\n/);
 const values=new Map(output.map(line=>{const [i,j,v]=line.split(":");return [i+":"+j,v];}));
 if(output.some(x=>x.endsWith(":ERROR"))){throw Error("Reference execution failed: "+output.filter(x=>x.endsWith(":ERROR")).join(", "));}
 const catalog=specs.map((s,i)=>{
  const name=s.id.replace(/-([a-z0-9])/g,(_,c)=>c.toUpperCase()).replace(/^[0-9]/,"p$&");
  const signature=`static long ${name}(int[] a${s.parameter?", int k":""})`;
  // All return values are numeric. The checker has a k parameter for uniformity.
  const driver=`int n = sc.nextInt(); int[] a = readInts(sc, n); ${s.parameter?"int k = sc.nextInt(); ":""}System.out.println(Solution.${name}(a${s.parameter?", k":""}));`;
  const tests=cases[i].map(({a,k},j)=>({input:[a.length,...a,...(s.parameter?[k]:[])].join(" ")+"\n",output:values.get(i+":"+j)}));
  return {id:s.id,title:s.title,topic:s.topic,difficulty:s.difficulty,
    description:s.description||descriptions[s.id]||`Given an integer array, compute the ${s.title.toLowerCase()}.`,
    format:`First n, then n integers${s.parameter?", then k":""}. Return one integer.`,
    hint:"Work through the example and identify the invariant before implementing the function.",
    approach:"Implement the function using the problem's stated rules. Check boundary cases.",
    tests,typed:{signature,stub:"return 0L;",solution:s.body,driver},generated:true};
 });
 const file=path.join(root,"server/content/dsa-extended.json");
 fs.writeFileSync(file,JSON.stringify(catalog,null,2)+"\n");
 fs.writeFileSync(path.join(root,"client/src/dsa-extended.json"),JSON.stringify(catalog,null,2)+"\n");
 console.log(`Generated ${catalog.length} problems with ${output.length} executed Java reference cases.`);
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
