// Parameterized variants of explicitly specified problems. Each family has an
// independent JavaScript oracle and matching compiled-language implementations.
// The parameter is part of the statement and identity, never hidden in a test.
const families=[
  ["Count values above threshold","Easy","Arrays","Count values strictly greater than K.",
    "int r=0; for(int x:a){if(x>k)r++;} return r;","return sum(x>k for x in a)"],
  ["Count values below threshold","Easy","Arrays","Count values strictly less than K.",
    "int r=0; for(int x:a){if(x<k)r++;} return r;","return sum(x<k for x in a)"],
  ["Sum values above threshold","Easy","Arrays","Sum values strictly greater than K.",
    "int r=0; for(int x:a){if(x>k)r+=x;} return r;","return sum(x for x in a if x>k)"],
  ["Sum values below threshold","Easy","Arrays","Sum values strictly less than K.",
    "int r=0; for(int x:a){if(x<k)r+=x;} return r;","return sum(x for x in a if x<k)"],
  ["Count adjacent gaps","Easy","Arrays","Count adjacent pairs whose absolute difference is greater than K.",
    "int r=0; for(int i=1;i<a.length;i++){if(Math.abs(a[i]-a[i-1])>k)r++;} return r;","return sum(abs(a[i]-a[i-1])>k for i in range(1,len(a)))"],
  ["Count bounded values","Easy","Arrays","Count values between 0 and K inclusive.",
    "int r=0; for(int x:a){if(x>=0 && x<=k)r++;} return r;","return sum(0<=x<=k for x in a)"],
  ["Sum small magnitudes","Easy","Math","Sum absolute values whose magnitude is at most K.",
    "int r=0; for(int x:a){if(Math.abs(x)<=k)r+=Math.abs(x);} return r;","return sum(abs(x) for x in a if abs(x)<=k)"],
  ["Count multiples","Easy","Math","Count values divisible by K, including zero.",
    "int r=0; for(int x:a){if(x%k==0)r++;} return r;","return sum(x%k==0 for x in a)"],
  ["Sum multiples","Easy","Math","Sum values divisible by K.",
    "int r=0; for(int x:a){if(x%k==0)r+=x;} return r;","return sum(x for x in a if x%k==0)"],
  ["Count remainder matches","Easy","Math","Count nonnegative values whose remainder modulo K+1 is K.",
    "int r=0; for(int x:a){if(x>=0 && x%(k+1)==k)r++;} return r;","return sum(x>=0 and x%(k+1)==k for x in a)"],
  ["Count rising steps","Easy","Arrays","Count adjacent increases of at least K.",
    "int r=0; for(int i=1;i<a.length;i++){if(a[i]-a[i-1]>=k)r++;} return r;","return sum(a[i]-a[i-1]>=k for i in range(1,len(a)))"],
  ["Count falling steps","Easy","Arrays","Count adjacent decreases of at least K.",
    "int r=0; for(int i=1;i<a.length;i++){if(a[i-1]-a[i]>=k)r++;} return r;","return sum(a[i-1]-a[i]>=k for i in range(1,len(a)))"],
  ["Sum first elements","Easy","Arrays","Sum the first min(K, array length) elements.",
    "int r=0; for(int i=0;i<a.length && i<k;i++){r+=a[i];} return r;","return sum(a[:k])"],
  ["Sum last elements","Easy","Arrays","Sum the last min(K, array length) elements.",
    "int r=0; for(int i=a.length-1;i>=0 && i>=a.length-k;i--){r+=a[i];} return r;","return sum(a[max(0,len(a)-k):])"],
  ["Count prefix threshold crossings","Medium","Prefix sums","Count prefixes whose sum is at least K.",
    "int r=0,s=0; for(int x:a){s+=x; if(s>=k)r++;} return r;","s=r=0\nfor x in a:\n    s+=x\n    if s>=k: r+=1\nreturn r"],
  ["Longest bounded run","Medium","Dynamic programming","Return the longest contiguous run of values in [0,K].",
    "int b=0,r=0; for(int x:a){if(x>=0 && x<=k){r++; if(r>b)b=r;}else r=0;} return b;","b=r=0\nfor x in a:\n    r=r+1 if 0<=x<=k else 0\n    b=max(b,r)\nreturn b"],
  ["Maximum fixed window sum","Medium","Sliding window","Return the greatest sum of a contiguous window of length K, or 0 if K exceeds the array length.",
    "if(k>a.length)return 0; int s=0; for(int i=0;i<k;i++)s+=a[i]; int b=s; for(int i=k;i<a.length;i++){s+=a[i]-a[i-k]; if(s>b)b=s;} return b;","if k>len(a): return 0\ns=sum(a[:k]); b=s\nfor i in range(k,len(a)):\n    s+=a[i]-a[i-k]; b=max(b,s)\nreturn b"],
  ["Minimum fixed window sum","Medium","Sliding window","Return the smallest sum of a contiguous window of length K, or 0 if K exceeds the array length.",
    "if(k>a.length)return 0; int s=0; for(int i=0;i<k;i++)s+=a[i]; int b=s; for(int i=k;i<a.length;i++){s+=a[i]-a[i-k]; if(s<b)b=s;} return b;","if k>len(a): return 0\ns=sum(a[:k]); b=s\nfor i in range(k,len(a)):\n    s+=a[i]-a[i-k]; b=min(b,s)\nreturn b"],
  ["Count high sum subarrays","Medium","Prefix sums","Count nonempty contiguous subarrays with sum at least K. Arrays may contain negatives.",
    "int r=0; for(int i=0;i<a.length;i++){int s=0; for(int j=i;j<a.length;j++){s+=a[j]; if(s>=k)r++;}} return r;","r=0\nfor i in range(len(a)):\n    s=0\n    for j in range(i,len(a)):\n        s+=a[j]\n        if s>=k: r+=1\nreturn r"],
  ["Count low sum subarrays","Medium","Prefix sums","Count nonempty contiguous subarrays with sum at most K. Arrays may contain negatives.",
    "int r=0; for(int i=0;i<a.length;i++){int s=0; for(int j=i;j<a.length;j++){s+=a[j]; if(s<=k)r++;}} return r;","r=0\nfor i in range(len(a)):\n    s=0\n    for j in range(i,len(a)):\n        s+=a[j]\n        if s<=k: r+=1\nreturn r"],
  ["Longest rising streak","Medium","Arrays","Return the longest contiguous run where each increase is at least K. A single element has length 1; empty input has length 0.",
    "int b=0,r=0; for(int i=0;i<a.length;i++){if(i==0 || a[i]-a[i-1]<k)r=1; else r++; if(r>b)b=r;} return b;","b=r=0\nfor i,x in enumerate(a):\n    r=1 if i==0 or x-a[i-1]<k else r+1\n    b=max(b,r)\nreturn b"],
  ["Count distant pairs","Medium","Arrays","Count pairs of indices i < j with a[j]-a[i] at least K.",
    "int r=0; for(int i=0;i<a.length;i++){for(int j=i+1;j<a.length;j++){if(a[j]-a[i]>=k)r++;}} return r;","return sum(a[j]-a[i]>=k for i in range(len(a)) for j in range(i+1,len(a)))"],
  ["Longest alternating threshold run","Medium","Dynamic programming","Return the longest contiguous run alternating between values below K and values at least K.",
    "int b=0,r=0; for(int i=0;i<a.length;i++){if(i==0 || (a[i]>=k)==(a[i-1]>=k))r=1; else r++; if(r>b)b=r;} return b;","b=r=0\nfor i,x in enumerate(a):\n    r=1 if i==0 or (x>=k)==(a[i-1]>=k) else r+1\n    b=max(b,r)\nreturn b"]
];

function makeProgram(language,body,reference){
  const stub=language==="Python"?"return 0":"return 0;";
  let code=reference?body:stub;
  if(language==="Python")return `def solve(a, k):\n    # BEGIN SOLUTION\n${code.split("\n").map(s=>"    "+s).join("\n")}\n    # END SOLUTION\n\n# BEGIN DRIVER\nimport sys\nv=list(map(int,sys.stdin.read().split()))\nn=v[0]; a=v[1:1+n]; k=v[n+1]\nprint(solve(a,k))\n# END DRIVER\n`;
  if(language==="JavaScript")code=code.replace(/\bint\b/g,"let").replace(/for\(let x:a\)/g,"for(const x of a)");
  else if(language==="C++")code=code.replaceAll("a.length","(int)a.size()").replaceAll("Math.abs","std::abs");
  else if(language==="C#")code=code.replaceAll("a.length","a.Length").replaceAll("Math.abs","Math.Abs").replace(/for\(int x:a\)/g,"foreach(int x in a)");
  const method=`    // BEGIN SOLUTION\n    ${code}\n    // END SOLUTION`;
  if(language==="Java")return `import java.util.*;\nclass Solution {\n  static int solve(int[] a,int k) {\n${method}\n  }\n  // BEGIN HELPERS\n  // END HELPERS\n}\n// BEGIN DRIVER\nclass Main { public static void main(String[] args){Scanner s=new Scanner(System.in);int n=s.nextInt();int[] a=new int[n];for(int i=0;i<n;i++)a[i]=s.nextInt();int k=s.nextInt();System.out.println(Solution.solve(a,k));}}\n// END DRIVER\n`;
  if(language==="C++")return `#include <iostream>\n#include <vector>\n#include <cstdlib>\nint solve(std::vector<int> a,int k){\n${method}\n}\n// BEGIN DRIVER\nint main(){int n;std::cin>>n;std::vector<int>a(n);for(int& x:a)std::cin>>x;int k;std::cin>>k;std::cout<<solve(a,k)<<'\\n';}\n// END DRIVER\n`;
  if(language==="C#")return `using System;\nclass Solution { public static int solve(int[] a,int k){\n${method}\n} }\n// BEGIN DRIVER\nclass Program { static void Main(){var v=Console.In.ReadToEnd().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);int n=int.Parse(v[0]);int[] a=new int[n];for(int i=0;i<n;i++)a[i]=int.Parse(v[i+1]);Console.WriteLine(Solution.solve(a,int.Parse(v[n+1])));}}\n// END DRIVER\n`;
  return `function solve(a,k){\n${method}\n}\n// BEGIN DRIVER\nconst v=require('fs').readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);const n=v[0];console.log(solve(v.slice(1,n+1),v[n+1]));\n// END DRIVER\n`;
}

// Keep the sample stable. Include threshold boundaries, repeated values,
// negatives and a window longer than K in the other cases.
function bankInputs(k){
  const longer=Array.from({length:k+3},(_,i)=>((i*7+3)%(2*k+5))-k-2);
  return [[-3,0,2,5,8],[-k,0,k-1,k,k,k+1],longer];
}
function legacyBankCases(k,oracle){
  return [[-3,0,2,5,8],[],[k,-k,k+1,0,2*k]].map(a=>({
    input:[a.length,...a,k].join(" ")+"\n",output:String(oracle(a,k))
  }));
}
function bankCases(k,oracle){
  return bankInputs(k).map(a=>({input:[a.length,...a,k].join(" ")+"\n",output:String(oracle(a,k))}));
}
function buildBank(language){
  const rows=[];
  for(const [title,difficulty,category,description,body,python] of families){
    // Oracle is authored locally from the same reviewed algorithm, with JS
    // syntax conversion. No generated user code is executed here.
    const oracle=new Function("a","k",body.replace(/\bint\b/g,"let").replace(/for\(let x:a\)/g,"for(const x of a)"));
    for(let k=1;k<=50;k++){
      const tests=bankCases(k,oracle);
      const name=`${title} · K=${k}`;
      rows.push({title:name,difficulty,category,question:`${description} Here K = ${k}. Input: n, then n integers, then K. Return one integer. n may be 0; values are between -1000 and 1000.`,
        functionName:"solve",starterCode:makeProgram(language,body,false),referenceCode:makeProgram(language,language==="Python"?python:body,true),
        exampleInput:tests[0].input,exampleOutput:tests[0].output,testCases:tests});
    }
  }
  return rows;
}
// Upgrade only our own previously published variants. Never rewrite an
// independently generated problem merely because its title happens to match.
const canonicalBanks=new Map();
function repairBankProblem(problem,language){
  if(problem?.leetcodeId)return problem;
  if(!problem||!["Java","C++","Python","JavaScript","C#"].includes(language))return problem;
  if(!canonicalBanks.has(language))canonicalBanks.set(language,new Map(buildBank(language).map(p=>[p.title,p])));
  const canonical=canonicalBanks.get(language).get(problem.title);
  if(!canonical||problem.referenceCode!==canonical.referenceCode)return problem;
  if(JSON.stringify(problem.testCases)===JSON.stringify(canonical.testCases))return problem;
  const k=Number(problem.title.match(/ · K=(\d+)$/)?.[1]);
  const family=families.find(f=>problem.title===`${f[0]} · K=${k}`);
  if(!family)return problem;
  const oracle=new Function("a","k",family[4].replace(/\bint\b/g,"let").replace(/for\(let x:a\)/g,"for(const x of a)"));
  if(JSON.stringify(problem.testCases)!==JSON.stringify(legacyBankCases(k,oracle)))return problem;
  return {...problem,testCases:canonical.testCases,exampleInput:canonical.exampleInput,exampleOutput:canonical.exampleOutput};
}
module.exports={buildBank,families,makeProgram,bankInputs,bankCases,legacyBankCases,repairBankProblem};
