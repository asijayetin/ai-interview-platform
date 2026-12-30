import { useState } from "react";

export default function DashboardCharts({ interviews: allInterviews, scored: allScored, loading }) {
  const [range, setRange] = useState("All time");
  const [now] = useState(() => Date.now());
  const daysBack = range === "Last 7 days" ? 7 : range === "Last 30 days" ? 30 : null;
  const cutoff = daysBack ? now - daysBack * 86400000 : 0;
  const interviews = allInterviews.filter(r => new Date(r.createdAt).getTime() >= cutoff);
  const scored = allScored.filter(r => new Date(r.createdAt).getTime() >= cutoff);
  const recent = scored.slice(0, 12).reverse();
  const average = scored.length ? scored.reduce((s,r)=>s+Number(r.score)*10,0)/scored.length : null;
  const dimensions = [["communicationScore","Communication"],["relevanceScore","Relevance"],["clarityScore","Clarity"]];
  const skills = dimensions.map(([key,label])=>{
    const values=scored.filter(r=>r[key]!=null && Number.isFinite(Number(r[key])));
    return {label,value:values.length ? values.reduce((s,r)=>s+Number(r[key])*10,0)/values.length : null};
  });
  const days = Array.from({length:28},(_,i)=>{
    const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-27+i);
    const end=new Date(d); end.setDate(end.getDate()+1);
    return {date:d,count:interviews.filter(r=>new Date(r.createdAt)>=d&&new Date(r.createdAt)<end).length};
  });
  const categories = Object.entries(interviews.reduce((a,r)=>{
    const type=r.interviewType||"Other"; a[type]=(a[type]||0)+1; return a;
  },{}));
  const colors=["#2dd4bf","#60a5fa","#a78bfa","#fbbf24","#fb7185"];
  let offset=0;
  const point=(i,scale)=>{const a=-Math.PI/2+i*2*Math.PI/skills.length;return [110+Math.cos(a)*70*scale,100+Math.sin(a)*70*scale];};
  const polygon=scale=>skills.map((_,i)=>point(i,scale).join(",")).join(" ");
  const months = [1,0].map(delta=>{
    const start=new Date();start.setDate(1);start.setHours(0,0,0,0);start.setMonth(start.getMonth()-delta);
    const end=new Date(start);end.setMonth(end.getMonth()+1);
    const values=scored.filter(r=>new Date(r.createdAt)>=start&&new Date(r.createdAt)<end);
    return {label:start.toLocaleDateString(undefined,{month:"short",year:"numeric"}),value:values.length?values.reduce((s,r)=>s+Number(r.score)*10,0)/values.length:null};
  });
  return <><div className="dc-range"><label>Chart range <select value={range} onChange={e=>setRange(e.target.value)}>{["All time","Last 7 days","Last 30 days"].map(r=><option key={r}>{r}</option>)}</select></label></div><section className="dc-grid" aria-label="Practice analytics">
    <article><h2>Interview readiness</h2><div className="dc-gauge" style={{background:`conic-gradient(#2dd4bf ${average||0}%, #263235 0)`}}><strong>{average==null?"—":Math.round(average)}</strong></div><p>Average evaluated score</p></article>
    <article><h2>Skill assessment</h2>{skills.every(s=>s.value!=null) ? <svg viewBox="0 0 220 205" role="img" aria-label="Average skill scores">
      {[.25,.5,.75,1].map(n=><polygon key={n} points={polygon(n)} fill="none" stroke="#405052"/>)}
      <polygon points={skills.map((s,i)=>point(i,Math.max(0,Math.min(100,s.value))/100).join(",")).join(" ")} fill="#2dd4bf55" stroke="#2dd4bf"/>
      {skills.map((s,i)=>{const [x,y]=point(i,1.27);return <text key={s.label} x={x} y={y} textAnchor="middle" fill="currentColor" fontSize="10">{s.label}</text>;})}
    </svg> : <p>{loading?"Loading skills…":"Evaluate interviews to see your skill chart."}</p>}</article>
    <article><h2>Interview categories</h2>{categories.length ? <>
      <div className="dc-gauge" style={{background:`conic-gradient(${categories.map(([,n],i)=>{const from=offset;offset+=n/interviews.length*100;return `${colors[i%colors.length]} ${from}% ${offset}%`;}).join(",")})`}}><strong>{interviews.length}</strong></div>
      {categories.map(([name,n])=><p key={name}>{name} · {n}</p>)}
    </> : <p>No interview sessions yet.</p>}</article>
    <article><h2>Monthly improvement</h2>{months.map(m=><div className="dc-month" key={m.label}><span>{m.label}</span><b>{m.value==null?"—":Math.round(m.value)+"/100"}</b><i><em style={{width:Math.max(0,Math.min(100,m.value||0))+"%"}}/></i></div>)}
      <p>{months.every(m=>m.value!=null)?`Change: ${Math.round(months[1].value-months[0].value)} points`:"Two months of scores are needed for comparison."}</p>
    </article>
    <article><h2>Practice consistency</h2><div className="dc-heat">{days.map(d=><span key={d.date.toISOString()} title={`${d.date.toLocaleDateString()}: ${d.count} sessions`} style={{background:d.count?"#2dd4bf":"#263235"}}/>)}</div><p>Last 28 days</p></article>
    <article><h2>Recent score history</h2>{recent.length ? recent.map(r=><div className="dc-month" key={r._id}><span>{r.role||r.interviewType||"Interview"}</span><b>{Math.round(Number(r.score)*10)}</b><i><em style={{width:Math.max(0,Math.min(100,Number(r.score)*10))+"%"}}/></i></div>) : <p>No evaluated rounds yet.</p>}</article>
  </section></>;
}
