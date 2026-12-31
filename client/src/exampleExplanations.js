// Explanations use only the visible input, output and statement.
const worked={
  "two-sum":[
    "The values at indices 0 and 1 are 2 and 7. Their sum is 9, the target, so return 0 1.",
    "At indices 1 and 2, 2 + 4 = 6. These indices form the required pair.",
    "The two 3s are at different indices, 0 and 1. Their sum is 6."
  ],
  "max-subarray":[
    "The contiguous segment 4, -1, 2, 1 sums to 6. No contiguous segment has a larger sum.",
    "The only nonempty segment is [5], so its sum is 5.",
    "All values are negative. The single value -2 gives the largest sum."
  ],
  "contains-duplicate":[
    "The value 1 occurs at indices 0 and 3, so the result is true.",
    "Every value occurs once, so the result is false.",
    "The two zeroes occur at indices 0 and 1, so the result is true."
  ],
  "climbing-stairs":[
    "Reach step 2 with 1+1 or 2: two distinct ways.",
    "The possibilities are 1+1+1, 1+2 and 2+1, giving three ways.",
    "Only one single step reaches step 1."
  ],
  "pivot-index":[
    "At index 3, the left sum is 1+7+3 = 11 and the right sum is 5+6 = 11.",
    "No index has equal left and right sums, so return -1.",
    "At index 0 the left sum is 0 and the right sum is 1+(-1) = 0."
  ]
};
function explainArrayExample(problem,input,output){
  const id=problem.id;
  const v=input.split(/\s+/).map(Number);
  if(!v.length||!v.every(Number.isFinite))return "";
  const n=v[0],a=v.slice(1,1+n);
  if(a.length!==n)return "";
  const sum=a.reduce((s,x)=>s+x,0);
  if(["running-sum","adjacent-distance","count-increases","first-descent","zero-run","sign-changes","range-width","sum-positive","absolute-sum","even-digit-count","longest-equal-run","max-consecutive-ones","single-number"].includes(id)){
    const rules={
      "running-sum":()=>{let s=0;return `The running totals are ${a.map(x=>s+=x).join(", ")}.`;},
      "adjacent-distance":()=>`The absolute differences between neighbours are ${a.slice(1).map((x,i)=>Math.abs(x-a[i])).join(", ")||"none"}; their sum is ${output}.`,
      "count-increases":()=>`There are ${a.slice(1).filter((x,i)=>x>a[i]).length} adjacent increases in the array.`,
      "first-descent":()=>{const i=a.findIndex((x,i)=>i>0&&x<a[i-1]);return i<0?"No value is smaller than its predecessor, so return -1.":`The first drop is from ${a[i-1]} to ${a[i]} at index ${i}.`;},
      "zero-run":()=>`The longest consecutive sequence of zeroes has length ${output}.`,
      "sign-changes":()=>`Ignoring zeroes, the signs change ${output} times.`,
      "range-width":()=>a.length?`The maximum is ${Math.max(...a)} and the minimum is ${Math.min(...a)}. Their difference is ${output}.`:"The array is empty, so the range is 0.",
      "sum-positive":()=>`The positive values are ${a.filter(x=>x>0).join(", ")||"none"}. Their sum is ${output}.`,
      "absolute-sum":()=>`Taking absolute values gives ${a.map(Math.abs).join(", ")||"no values"}. Their sum is ${output}.`,
      "even-digit-count":()=>`The values with an even number of decimal digits are ${a.filter(x=>String(Math.abs(x)).length%2===0).join(", ")||"none"}. Count = ${output}.`,
      "longest-equal-run":()=>`Group consecutive equal values. The longest group has ${output} elements.`,
      "max-consecutive-ones":()=>`The longest uninterrupted run of 1s has length ${output}.`,
      "single-number":()=>`Matching pairs cancel when XORed. The value left without a pair is ${output}.`
    };
    return rules[id]();
  }
  return "";
}
function explainCommon(problem,input,output){
  const id=problem.id, numbers=input.split(/\s+/).map(Number);
  if(["valid-anagram","is-subsequence","reverse-string","reverse-words","valid-palindrome","valid-parentheses","roman-to-integer","pangram","first-unique"].includes(id)){
    const words=input.trim().split(/\s+/);
    if(id==="valid-anagram"){
      const [a,b]=words;
      const same=[...a].sort().join("")===[...b].sort().join("");
      return `Sorting the letters gives \"${[...a].sort().join("")}\" and \"${[...b].sort().join("")}\". They ${same?"match":"differ"}, so the result is ${output}.`;
    }
    if(id==="is-subsequence"){
      const [a,b]=words;let i=0;
      for(const c of b)if(c===a[i])i++;
      return `Scanning \"${b}\" from left to right matches ${i} of ${a.length} characters of \"${a}\" in order. The result is ${output}.`;
    }
    if(id==="reverse-string")return `Reading the characters of \"${input}\" from right to left gives \"${output}\".`;
    if(id==="reverse-words")return `The words are ${words.join(" | ")}. Reversing their order gives \"${output}\".`;
    if(id==="valid-palindrome"){
      const clean=input.toLowerCase().replace(/[^a-z0-9]/g,"");
      return `After removing punctuation and spaces, compare \"${clean}\" with \"${[...clean].reverse().join("")}\". The result is ${output}.`;
    }
    if(id==="valid-parentheses")return `Match each closing bracket to the most recent unmatched opening bracket. For \"${input}\", the result is ${output}.`;
    if(id==="pangram"){
      const missing=[..."abcdefghijklmnopqrstuvwxyz"].filter(c=>!input.toLowerCase().includes(c));
      return missing.length?`The sentence is missing ${missing.join(", ")}, so it is not a pangram.`:"Every English letter appears at least once, so the result is true.";
    }
    if(id==="first-unique"){
      const unique=[...input].findIndex(c=>input.indexOf(c)===input.lastIndexOf(c));
      return unique<0?"Every character repeats, so no unique index exists.":`The first character appearing exactly once is \"${input[unique]}\" at index ${unique}.`;
    }
    return `Convert the Roman symbols from right to left, subtracting a symbol when a larger one follows it. The value of ${input} is ${output}.`;
  }
  if(!numbers.every(Number.isFinite))return "";
  if(["binary-search","search-rotated-array","kth-largest","best-time-stock","house-robber","pivot-index","coin-change"].includes(id)){
    const n=numbers[0],a=numbers.slice(-n),target=numbers[1];
    if(id==="binary-search"||id==="search-rotated-array")return output==="-1"
      ?`The target ${target} does not appear in the array. Return -1.`
      :`The target ${target} is at zero-based index ${output} in the array.`;
    if(id==="kth-largest"){const k=target,sorted=[...a].sort((x,y)=>y-x);return `Sorting in descending order gives ${sorted.join(", ")}. The value at position ${k} is ${output}.`;}
    if(id==="best-time-stock")return `Compare each selling price with the lowest earlier buying price. The maximum possible profit is ${output}.`;
    if(id==="house-robber")return `Choose non-adjacent amounts from ${a.join(", ")}. The best total without choosing neighbouring houses is ${output}.`;
    if(id==="pivot-index"){const i=Number(output);return i<0?"No index has equal sums on both sides.":`At index ${i}, the values to the left sum to ${a.slice(0,i).reduce((s,x)=>s+x,0)} and those to the right sum to ${a.slice(i+1).reduce((s,x)=>s+x,0)}.`;}
    return `With the listed coin denominations, the minimum number needed for amount ${target} is ${output==="-1"?"unavailable":output}.`;
  }
  if(id==="contains-duplicate"){
    const a=numbers.slice(1),dup=a.find((x,i)=>a.indexOf(x)!==i);
    return dup===undefined?"Each value appears only once, so the result is false.":`The value ${dup} appears more than once, so the result is true.`;
  }
  return "";
}
function explainByRule(problem,input,output){
  const nums=input.split(/\s+/).map(Number);
  if(!nums.every(Number.isFinite))return "";
  const id=String(problem.id||"");
  if(["sum-positive","count-target","sum-multiples","count-divisible","count-above-average","last-index-target","range-width","parity-balance","sum-at-even-indices","rotate-sum-prefix"].includes(id)){
    const n=nums[0],a=nums.slice(1,n+1),k=nums[n+1];
    if(id==="count-target")return `The target ${k} occurs ${a.filter(x=>x===k).length} times in the array.`;
    if(id==="last-index-target")return output==="-1"?`The target ${k} is absent.`:`The last occurrence of ${k} is at index ${output}.`;
    if(id==="count-divisible"||id==="sum-multiples"){const v=a.filter(x=>x%k===0);return `The multiples of ${k} are ${v.join(", ")||"none"}. ${id==="count-divisible"?"Their count":"Their sum"} is ${output}.`;}
    if(id==="count-above-average"){const avg=a.reduce((s,x)=>s+x,0)/n;return `The average is ${avg}. The values above it are ${a.filter(x=>x>avg).join(", ")||"none"}, giving ${output}.`;}
    if(id==="parity-balance")return `There are ${a.filter(x=>x%2===0).length} even and ${a.filter(x=>x%2!==0).length} odd values. Even count minus odd count is ${output}.`;
    if(id==="sum-at-even-indices")return `Add the values at indices 0, 2, 4, …: ${a.filter((_,i)=>i%2===0).join(" + ")||"0"} = ${output}.`;
    if(id==="rotate-sum-prefix")return `The first ${Math.min(k,n)} values sum to ${output}.`;
    return `The positive values ${a.filter(x=>x>0).join(", ")||"none"} sum to ${output}.`;
  }
  return "";
}
function variantExplanation(title,a,k,output){
  const sum=v=>v.reduce((s,x)=>s+x,0);
  const show=v=>v.length?v.join(", "):"none";
  const pairs=a.slice(1).map((v,i)=>[a[i],v]);
  const windows=[];
  for(let i=0;i+k<=a.length;i++)windows.push(sum(a.slice(i,i+k)));
  const key=title.split(" · k=")[0];
  const details={
    "count values above threshold":()=>{const v=a.filter(x=>x>k);return `Values greater than ${k}: ${show(v)}. Count = ${v.length}.`;},
    "count values below threshold":()=>{const v=a.filter(x=>x<k);return `Values less than ${k}: ${show(v)}. Count = ${v.length}.`;},
    "sum values above threshold":()=>{const v=a.filter(x=>x>k);return `Keep ${show(v)} because each value is above ${k}. Their sum is ${sum(v)}.`;},
    "sum values below threshold":()=>{const v=a.filter(x=>x<k);return `Keep ${show(v)} because each value is below ${k}. Their sum is ${sum(v)}.`;},
    "count adjacent gaps":()=>{const v=pairs.map(([x,y])=>Math.abs(y-x));return `Adjacent absolute differences are ${show(v)}. ${v.filter(x=>x>k).length} exceed ${k}.`;},
    "count bounded values":()=>`Values in [0, ${k}] are ${show(a.filter(x=>x>=0&&x<=k))}. Count = ${output}.`,
    "sum small magnitudes":()=>`Absolute values at most ${k} are ${show(a.map(Math.abs).filter(x=>x<=k))}. Their sum is ${output}.`,
    "count multiples":()=>`Values divisible by ${k} are ${show(a.filter(x=>x%k===0))}, including zero. Count = ${output}.`,
    "sum multiples":()=>`The multiples of ${k} are ${show(a.filter(x=>x%k===0))}. Their sum is ${output}.`,
    "count remainder matches":()=>`Nonnegative values with remainder ${k} modulo ${k+1} are ${show(a.filter(x=>x>=0&&x%(k+1)===k))}. Count = ${output}.`,
    "count rising steps":()=>`Adjacent increases of at least ${k} occur in ${show(pairs.filter(([x,y])=>y-x>=k).map(p=>p.join(" → ")))}. Count = ${output}.`,
    "count falling steps":()=>`Adjacent decreases of at least ${k} occur in ${show(pairs.filter(([x,y])=>x-y>=k).map(p=>p.join(" → ")))}. Count = ${output}.`,
    "sum first elements":()=>`The first ${Math.min(k,a.length)} values are ${show(a.slice(0,k))}. Their sum is ${output}.`,
    "sum last elements":()=>`The last ${Math.min(k,a.length)} values are ${show(a.slice(-k))}. Their sum is ${output}.`,
    "count prefix threshold crossings":()=>{let s=0;const v=a.map(x=>s+=x);return `Prefix sums are ${show(v)}. ${v.filter(x=>x>=k).length} are at least ${k}.`;},
    "longest bounded run":()=>`Scan for consecutive values in [0, ${k}], restarting at each value outside the range. The longest run has length ${output}.`,
    "maximum fixed window sum":()=>`The length-${k} window sums are ${show(windows)}. ${windows.length?`The greatest is ${output}.`:"No such window exists, so return 0."}`,
    "minimum fixed window sum":()=>`The length-${k} window sums are ${show(windows)}. ${windows.length?`The smallest is ${output}.`:"No such window exists, so return 0."}`,
    "count high sum subarrays":()=>`Consider each nonempty contiguous segment and add its values. Exactly ${output} have sum at least ${k}.`,
    "count low sum subarrays":()=>`Consider each nonempty contiguous segment and add its values. Exactly ${output} have sum at most ${k}.`,
    "longest rising streak":()=>`Extend a run only when the next value increases by at least ${k}. The longest qualifying run has ${output} elements.`,
    "count distant pairs":()=>`For each i < j, compare a[j] − a[i] with ${k}. Exactly ${output} pairs meet the threshold.`,
    "longest alternating threshold run":()=>`Classify each value as below ${k} or at least ${k}. The longest contiguous run alternating between these groups has length ${output}.`
  };
  return details[key]?.();
}
export function explainExample(problem,test,index) {
  if(test.explanation)return test.explanation;
  if(worked[problem.id]?.[index])return worked[problem.id][index];
  const input=String(test.input??"").trim();
  const output=String(test.output??"").trim()||"(empty output)";
  const common=explainCommon(problem,input,output);
  if(common)return common;
  const ruleExample=explainByRule(problem,input,output);
  if(ruleExample)return ruleExample;
  const arrayExample=explainArrayExample(problem,input,output);
  if(arrayExample)return arrayExample;
  const title=String(problem.title||"").toLowerCase();
  const tokens=input.split(/\s+/).map(Number);
  // Bundled parameterized exercises use n, n values, K.
  if(/· K=\d+$/.test(problem.title||"")&&tokens.every(Number.isFinite)){
    const n=tokens[0],a=tokens.slice(1,n+1),k=tokens[n+1];
    const workedVariant=variantExplanation(title,a,k,output);
    if(workedVariant)return workedVariant;
    const values=a.length?`[${a.join(", ")}]`:"an empty array";
    let detail="";
    if(title.startsWith("count values below threshold"))detail=`The values below ${k} are ${a.filter(x=>x<k).join(", ")||"none"}. Count them to get ${output}.`;
    else if(title.startsWith("count values above threshold"))detail=`The values above ${k} are ${a.filter(x=>x>k).join(", ")||"none"}. Their count is ${output}.`;
    else if(title.startsWith("sum values above threshold")||title.startsWith("sum values below threshold")){
      const selected=a.filter(x=>title.includes("above")?x>k:x<k);
      detail=`The qualifying values are ${selected.join(", ")||"none"}. Their sum is ${output}.`;
    }else if(title.startsWith("sum first elements")||title.startsWith("sum last elements")){
      const selected=title.startsWith("sum first")?a.slice(0,k):a.slice(-k);
      detail=`Take ${selected.length} value(s): ${selected.join(" + ")||"0"}. The sum is ${output}.`;
    }else detail=`${String(problem.question||"").split(" Here K")[0]} Applying that rule gives ${output}.`;
    return `For K = ${k} and ${values}, ${detail.charAt(0).toLowerCase()+detail.slice(1)}`;
  }
  const rule=String(problem.description||problem.question||"").split(/(?<=[.!?])\s+/)[0];
  const hint=String(problem.hint||"").trim();
  return `Start with the input ${JSON.stringify(input)}. ${rule?rule+" ":""}${hint?"To work through it, "+hint.charAt(0).toLowerCase()+hint.slice(1)+" ":""}The resulting output is ${output}.`;
}
