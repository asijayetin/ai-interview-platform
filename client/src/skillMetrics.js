export const skills=[["Communication","communicationScore"],["Relevance","relevanceScore"],["Clarity","clarityScore"]];
export const validScore=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=10;
export function evaluated(rows) {
  const seen=new Set();
  return rows.filter(r=>{
    if(!r._id||seen.has(r._id)||!validScore(r.score)||!Number.isFinite(Date.parse(r.createdAt)))return false;
    if(r.evaluationStatus&&r.evaluationStatus!=="Completed")return false;
    seen.add(r._id);return true;
  }).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
}
export const average=values=>values.length?values.reduce((s,v)=>s+v,0)/values.length:null;
export function bucket(rows,key) {
  const map=new Map();
  for(const r of rows){const k=key(r);map.set(k,[...(map.get(k)||[]),r]);}
  return [...map].map(([label,items])=>({label,count:items.length,score:average(items.map(r=>r.score))}));
}
