const crypto=require("node:crypto");

const tasks=[
  ["Sum of values","Easy","arrays","Return the sum of all integers.","int total=0; for(int v:a) total+=v; return total;",a=>a.reduce((s,v)=>s+v,0)],
  ["Largest value","Easy","arrays","Return the largest integer, or 0 for an empty array.","if(a.length==0) return 0; int best=a[0]; for(int v:a) if(v>best) best=v; return best;",a=>a.length?Math.max(...a):0],
  ["Even value count","Easy","arrays","Count the even integers.","int total=0; for(int v:a) if(v%2==0) total++; return total;",a=>a.filter(v=>v%2===0).length],
  ["Positive value count","Easy","arrays","Count the strictly positive integers.","int total=0; for(int v:a) if(v>0) total++; return total;",a=>a.filter(v=>v>0).length],
  ["Smallest value","Easy","arrays","Return the smallest integer, or 0 for an empty array.","if(a.length==0) return 0; int best=a[0]; for(int v:a) if(v<best) best=v; return best;",a=>a.length?Math.min(...a):0],
  ["Negative value count","Easy","arrays","Count the strictly negative integers.","int total=0; for(int v:a) if(v<0) total++; return total;",a=>a.filter(v=>v<0).length],
  ["Maximum subarray sum","Medium","dynamic programming","Return the greatest sum of a nonempty contiguous subarray, or 0 for an empty array.","if(a.length==0) return 0; int best=a[0], cur=a[0]; for(int i=1;i<a.length;i++){cur=Math.max(a[i],cur+a[i]); best=Math.max(best,cur);} return best;",a=>{if(!a.length)return 0;let b=a[0],c=b;for(const v of a.slice(1)){c=Math.max(v,c+v);b=Math.max(b,c);}return b;}],
  ["Longest increasing run","Medium","arrays","Return the length of the longest strictly increasing contiguous run.","if(a.length==0) return 0; int best=1,cur=1; for(int i=1;i<a.length;i++){cur=a[i]>a[i-1]?cur+1:1; best=Math.max(best,cur);} return best;",a=>{let b=0,c=0;for(let i=0;i<a.length;i++){c=i&&a[i]>a[i-1]?c+1:1;b=Math.max(b,c);}return b;}],
  ["Maximum pair difference","Medium","arrays","Return the largest a[j] - a[i] for i < j, or 0 if fewer than two values. A negative result is allowed.","if(a.length<2) return 0; int low=a[0],best=a[1]-a[0]; for(int i=1;i<a.length;i++){best=Math.max(best,a[i]-low);low=Math.min(low,a[i]);} return best;",a=>{if(a.length<2)return 0;let low=a[0],best=a[1]-a[0];for(const v of a.slice(1)){best=Math.max(best,v-low);low=Math.min(low,v);}return best;}],
  ["Zero count","Easy","arrays","Count the values equal to zero.","int total=0; for(int v:a) if(v==0) total++; return total;",a=>a.filter(v=>v===0).length],
  ["Adjacent matches","Easy","arrays","Count adjacent pairs whose values are equal.","int total=0; for(int i=1;i<a.length;i++) if(a[i]==a[i-1]) total++; return total;",a=>a.slice(1).filter((v,i)=>v===a[i]).length],
  ["Absolute value sum","Easy","arrays","Return the sum of the absolute values of all integers.","int total=0; for(int v:a) total+=Math.abs(v); return total;",a=>a.reduce((s,v)=>s+Math.abs(v),0)],
  ["Descending steps","Easy","sorting","Count positions where a value is smaller than the previous value.","int total=0; for(int i=1;i<a.length;i++) if(a[i]<a[i-1]) total++; return total;",a=>a.slice(1).filter((v,i)=>v<a[i]).length],
  ["Longest equal run","Medium","arrays","Return the length of the longest contiguous run of equal values, or 0 for an empty array.","int best=0,cur=0; for(int i=0;i<a.length;i++){cur=(i>0 && a[i]==a[i-1])?cur+1:1;best=Math.max(best,cur);} return best;",a=>{let b=0,c=0;for(let i=0;i<a.length;i++){c=i&&a[i]===a[i-1]?c+1:1;b=Math.max(b,c);}return b;}],
  ["Largest window of two","Medium","sliding window","Return the greatest sum of two adjacent values, or 0 if fewer than two values.","if(a.length<2) return 0; int best=a[0]+a[1]; for(int i=2;i<a.length;i++) best=Math.max(best,a[i]+a[i-1]); return best;",a=>a.length<2?0:Math.max(...a.slice(1).map((v,i)=>v+a[i]))],
  ["Longest nonincreasing run","Medium","sorting","Return the length of the longest contiguous run in which each value is at most the previous value.","int best=0,cur=0; for(int i=0;i<a.length;i++){cur=(i>0 && a[i]<=a[i-1])?cur+1:1;best=Math.max(best,cur);} return best;",a=>{let b=0,c=0;for(let i=0;i<a.length;i++){c=i&&a[i]<=a[i-1]?c+1:1;b=Math.max(b,c);}return b;}]
];

function translate(body,lang){
  if(lang==="java")return body;
  if(lang==="cpp")return body.replaceAll("a.length","(int)a.size()").replaceAll("Math.max","std::max").replaceAll("Math.min","std::min").replaceAll("Math.abs","std::abs").replace(/for\(int v:a\)/g,"for(int v:a)");
  if(lang==="csharp")return body.replaceAll("a.length","a.Length").replaceAll("Math.max","Math.Max").replaceAll("Math.min","Math.Min").replaceAll("Math.abs","Math.Abs").replace(/for\(int v:a\)/g,"foreach(int v in a)");
  if(lang==="javascript")return body.replace(/for\(int v:a\)/g,"for(const v of a)").replace(/\bint /g,"let ").replaceAll("Math.max","Math.max");
  // Python uses a direct implementation of the same task, supplied separately.
}
const pythonBodies=[
  "return sum(a)","return max(a, default=0)","return sum(v % 2 == 0 for v in a)",
  "return sum(v > 0 for v in a)","return min(a, default=0)","return sum(v < 0 for v in a)",
  "if not a: return 0\nbest = cur = a[0]\nfor v in a[1:]:\n    cur = max(v, cur + v)\n    best = max(best, cur)\nreturn best",
  "best = cur = 0\nfor i, v in enumerate(a):\n    cur = cur + 1 if i and v > a[i-1] else 1\n    best = max(best, cur)\nreturn best",
  "if len(a) < 2: return 0\nlow, best = a[0], a[1]-a[0]\nfor v in a[1:]:\n    best = max(best, v-low)\n    low = min(low, v)\nreturn best",
  "return sum(v == 0 for v in a)","return sum(a[i] == a[i-1] for i in range(1, len(a)))",
  "return sum(abs(v) for v in a)","return sum(a[i] < a[i-1] for i in range(1, len(a)))",
  "best = cur = 0\nfor i, v in enumerate(a):\n    cur = cur + 1 if i and v == a[i-1] else 1\n    best = max(best, cur)\nreturn best",
  "return max((a[i]+a[i-1] for i in range(1, len(a))), default=0)",
  "best = cur = 0\nfor i, v in enumerate(a):\n    cur = cur + 1 if i and v <= a[i-1] else 1\n    best = max(best, cur)\nreturn best"
];
function program(index,language,reference){
  const lang=({Java:"java","C++":"cpp","C#":"csharp",JavaScript:"javascript",Python:"python"})[language];
  const body=reference?(lang==="python"?pythonBodies[index]:translate(tasks[index][4],lang)):null;
  if(lang==="python")return "def solve(a):\n    # BEGIN SOLUTION\n"+(body||"return None").split("\n").map(s=>"    "+s).join("\n")+"\n    # END SOLUTION\n\n# BEGIN DRIVER\nimport sys\na = list(map(int, sys.stdin.read().split()))\nprint(solve(a))\n# END DRIVER\n";
  const stub=lang==="javascript"?"return null;":lang==="java"?"return 0;":"return 0;";
  const method="    // BEGIN SOLUTION\n    "+(body||stub)+"\n    // END SOLUTION";
  if(lang==="java")return "import java.util.*;\nclass Solution {\n  static int solve(int[] a) {\n"+method+"\n  }\n  // BEGIN HELPERS\n  // END HELPERS\n}\n// BEGIN DRIVER\nclass Main { public static void main(String[] args) { Scanner s=new Scanner(System.in); List<Integer> l=new ArrayList<>(); while(s.hasNextInt()) l.add(s.nextInt()); int[] a=l.stream().mapToInt(Integer::intValue).toArray(); System.out.println(Solution.solve(a)); } }\n// END DRIVER\n";
  if(lang==="cpp")return "#include <algorithm>\n#include <iostream>\n#include <vector>\nint solve(std::vector<int> a) {\n"+method+"\n}\n// BEGIN DRIVER\nint main(){std::vector<int> a; int v; while(std::cin>>v) a.push_back(v); std::cout<<solve(a)<<'\\n';}\n// END DRIVER\n";
  if(lang==="csharp")return "using System;\nusing System.Linq;\nclass Solution { public static int solve(int[] a) {\n"+method+"\n} }\n// BEGIN DRIVER\nclass Program { static void Main(){string s=Console.In.ReadToEnd(); int[] a=s.Split((char[])null,StringSplitOptions.RemoveEmptyEntries).Select(int.Parse).ToArray(); Console.WriteLine(Solution.solve(a));} }\n// END DRIVER\n";
  return "function solve(a) {\n"+method+"\n}\n// BEGIN DRIVER\nconst input=require('fs').readFileSync(0,'utf8').trim();\nconsole.log(solve(input?input.split(/\\s+/).map(Number):[]));\n// END DRIVER\n";
}
function fallback(language,excluded=[]){
  const pool=tasks.map((t,i)=>({t,i}));
  const recentTitles=new Set(excluded.map(title=>String(title).trim().toLowerCase()));
  const pick=d=>{
    const unused=pool.filter(x=>x.t[1]===d);
    const fresh=unused.filter(x=>!recentTitles.has(x.t[0].toLowerCase()));
    const available=fresh.length?fresh:unused;
    const x=available[crypto.randomInt(available.length)];
    pool.splice(pool.indexOf(x),1);
    return x;
  };
  return ["Easy","Easy","Medium"].map(pick).map(({t,i})=>{
    const cases=[[3,-2,7,0],[],[4,4,-5]].map(a=>({input:a.join(" "),output:String(t[5](a))}));
    return {id:crypto.randomUUID(),title:t[0],difficulty:t[1],category:t[2],question:t[3]+" Input is a space-separated sequence of integers (each between -1000 and 1000).",
      functionName:"solve",starterCode:program(i,language,false),referenceCode:program(i,language,true),
      exampleInput:cases[0].input,exampleOutput:cases[0].output,testCases:cases};
  });
}
const publicProblems=problems=>problems.map(({id,leetcodeId,argumentTypes,description,constraints,title,difficulty,category,question,functionName,starterCode,exampleInput,exampleOutput,testCases})=>
  ({id,leetcodeId,argumentTypes,description,constraints,title,difficulty,category,question,functionName,starterCode,exampleInput,exampleOutput,testCases}));
function codingValidationIssues(problems){
  if(!Array.isArray(problems))return ["not_array"];
  const issues=[];
  if(problems.length!==3)issues.push("count");
  if(problems.map(p=>p?.difficulty).sort().join()!=="Easy,Easy,Medium")issues.push("difficulty");
  if(new Set(problems.map(p=>String(p?.title||"").trim().toLowerCase())).size!==3)issues.push("titles");
  for(const p of problems){
    if(!p||typeof p!=="object"){issues.push("object");continue;}
    if(typeof p.title!=="string"||!p.title.trim())issues.push("title");
    if(typeof p.question!=="string"||p.question.length<=15)issues.push("question");
    if(typeof p.category!=="string"||!p.category.trim())issues.push("category");
    if(!/^[A-Za-z_][A-Za-z0-9_]{0,49}$/.test(p.functionName||""))issues.push("functionName");
    if(typeof p.starterCode!=="string"||!hasFunctionScaffold(p.starterCode,p.functionName))issues.push("starterScaffold");
    if(typeof p.referenceCode!=="string"||p.referenceCode.length<=10)issues.push("referenceCode");
    if(!Array.isArray(p.testCases)||p.testCases.length!==3||p.testCases.some(t=>!t||typeof t.input!=="string"||t.input.length>10000||typeof t.output!=="string"||t.output.length>2000))issues.push("testCases");
    else {
      if(new Set(p.testCases.map(t=>t.input)).size!==3)issues.push("distinctInputs");
      if(p.exampleInput!==p.testCases[0].input||p.exampleOutput!==p.testCases[0].output)issues.push("exampleMismatch");
    }
  }
  return [...new Set(issues)];
}
// Markers alone are insufficient. A malformed template can hide the entire
// function when the editor removes the locked driver.
function hasFunctionScaffold(source,name){
  if(typeof source!=="string"||!/^[A-Za-z_][A-Za-z0-9_]{0,49}$/.test(name||""))return false;
  const begin=/^[ \t]*(?:\/\/|#)[ \t]*BEGIN SOLUTION[ \t]*\r?$/m.exec(source);
  const end=/^[ \t]*(?:\/\/|#)[ \t]*END SOLUTION[ \t]*\r?$/m.exec(source);
  if(!begin||!end||end.index<=begin.index)return false;
  const before=source.slice(0,begin.index);
  const declaration=new RegExp(`(?:\\bdef\\s+|`+
    `(?:[A-Za-z_$][\\w.$<>?,\\[\\]*&]*[ \\t]+)+)${name}\\s*\\([^)]*\\)[^\\n{;]*[:{]`,"m");
  if(!declaration.test(before))return false;
  const driver=/^[ \t]*(?:\/\/|#)[ \t]*BEGIN DRIVER[ \t]*\r?$/m.exec(source);
  return !driver || driver.index>end.index;
}
function validateProblems(problems){
  return codingValidationIssues(problems).length===0;
}
function markEditableFunction(source, name, language){
  if(typeof source!=="string"||!/^[A-Za-z_][A-Za-z0-9_]{0,49}$/.test(name||""))return source;
  if(source.includes("BEGIN SOLUTION")&&source.includes("END SOLUTION"))return source;
  if(language==="Python"){
    const match=new RegExp(`^([ \\t]*)def[ \\t]+${name}\\s*\\([^\\n]*\\)[^\\n]*:[ \\t]*\\r?\\n`,"m").exec(source);
    if(!match)return source;
    const start=match.index+match[0].length, indent=match[1], rest=source.slice(start);
    const lines=rest.split(/(?<=\n)/); let length=0;
    for(const line of lines){if(line.trim()&&!line.startsWith(indent+" ")&&!line.startsWith(indent+"\t"))break;length+=line.length;}
    if(!length)return source;
    const body=rest.slice(0,length).trimEnd();
    return source.slice(0,start)+indent+"    # BEGIN SOLUTION\n"+body+"\n"+indent+"    # END SOLUTION\n\n"+rest.slice(length);
  }
  const match=new RegExp(`\\b${name}\\s*\\([^;{}]*\\)\\s*(?:[^;{}\\n]*\\s*)?\\{`,"m").exec(source);
  if(!match)return source;
  const start=match.index+match[0].length; let depth=1, quote="", comment="", end=-1;
  for(let i=start;i<source.length;i++){
    const c=source[i],n=source[i+1];
    if(comment==="line"){if(c==="\n")comment="";continue;}
    if(comment==="block"){if(c==="*"&&n==="/"){comment="";i++;}continue;}
    if(quote){if(c==="\\")i++;else if(c===quote)quote="";continue;}
    if(c==='"'||c==="'"||c==="`"){quote=c;continue;}
    if(c==="/"&&n==="/"){comment="line";i++;continue;}
    if(c==="/"&&n==="*"){comment="block";i++;continue;}
    if(c==="{")depth++;
    if(c==="}"&&!--depth){end=i;break;}
  }
  if(end<0)return source;
  return source.slice(0,start)+"\n    // BEGIN SOLUTION\n"+source.slice(start,end).trimEnd()+"\n    // END SOLUTION\n"+source.slice(end);
}
function normalizeGeneratedProblems(problems,language){
  if(!Array.isArray(problems))return problems;
  return problems.map(p=>{
    if(!p||typeof p!=="object")return p;
    const scalarText=v=>typeof v==="string"?v:typeof v==="number"||typeof v==="boolean"?String(v):v;
    const tests=Array.isArray(p.testCases)?p.testCases.map(t=>t&&({input:scalarText(t.input),output:scalarText(t.output)})):p.testCases;
    const difficulty=typeof p.difficulty==="string"?({easy:"Easy",medium:"Medium"}[p.difficulty.toLowerCase().trim()]||p.difficulty):p.difficulty;
    return {...p,difficulty,starterCode:markEditableFunction(p.starterCode,p.functionName,language),testCases:tests,exampleInput:tests?.[0]?.input,exampleOutput:tests?.[0]?.output};
  });
}
module.exports={fallback,publicProblems,program,tasks,validateProblems,codingValidationIssues,normalizeGeneratedProblems,hasFunctionScaffold};
