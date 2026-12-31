import {useEffect,useState} from "react";
import {getToken} from "./authStorage";
import {apiUrl,Metrics} from "./codingData";
export function SearchField({value,onChange,placeholder="Search by role or interview type..."}){
 return <div className="workspace-search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/>{value&&<button type="button" aria-label="Clear search" onClick={()=>onChange("")}>×</button>}</div>;
}
export default function PerformanceSummary(){
 const [rows,setRows]=useState(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const c=new AbortController();fetch(apiUrl+"/api/interviews",{headers:{Authorization:"Bearer "+getToken()},signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{setRows(d.interviews||[]);setError(false);}).catch(()=>{if(!c.signal.aborted)setError(true);});return()=>c.abort();},[retry]);
 if(error)return <p role="alert">Could not load performance. <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>;
 if(!rows)return <p>Loading performance…</p>;
 const scored=rows.filter(r=>r.score!=null&&Number.isFinite(Number(r.score))).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
 const avg=scored.length?scored.reduce((s,r)=>s+Number(r.score),0)/scored.length:null;
 const measures=[["Communication","communicationScore"],["Answer structure","clarityScore"],["Technical relevance","relevanceScore"]];
 return <main className="coding-dashboard"><Metrics items={[["Average score",avg==null?null:avg.toFixed(1)+"/10","◎"],["Highest score",scored.length?Math.max(...scored.map(r=>r.score))+"/10":null,"◇"],["Latest evaluation",scored.length?scored[0].score+"/10":null,"▦"],["Evaluated",scored.length,"✓"]]}/>
 <div className="coding-columns"><section className="coding-panel"><h2>Score distribution</h2>{["0–3","4–6","7–10"].map((label,i)=>{const n=scored.filter(r=>i===0?r.score<4:i===1?r.score>=4&&r.score<7:r.score>=7).length;return <div className="coding-meter" key={label}><span>{label} · {n} interviews</span><i><b style={{width:(scored.length?100*n/scored.length:0)+"%"}}/></i></div>;})}</section>
 <section className="coding-panel"><h2>Performance dimensions</h2>{measures.map(([label,key])=>{const a=rows.filter(r=>r[key]!=null&&Number.isFinite(Number(r[key])));const n=a.length?a.reduce((s,r)=>s+Number(r[key]),0)/a.length:null;return <div className="coding-meter" key={key}><span>{label} · {n==null?"Not assessed":n.toFixed(1)+"/10"}</span><i><b style={{width:(n||0)*10+"%"}}/></i></div>;})}<small>Structure uses the recorded clarity score where available.</small></section></div>
 <section className="coding-panel"><h2>Role performance</h2>{[...new Set(scored.map(r=>r.role))].map(role=>{const a=scored.filter(r=>r.role===role),n=a.reduce((s,r)=>s+Number(r.score),0)/a.length;return <div className="coding-meter" key={role}><span>{role} · {n.toFixed(1)}/10 · {a.length} evaluations</span><i><b style={{width:n*10+"%"}}/></i></div>;})}{!scored.length&&<p>Complete an evaluation to see role performance.</p>}</section></main>;
}
