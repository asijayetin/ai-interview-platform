import {SmartSelect} from "./SelectionControls";
import {useState} from "react";
import {useCodingData,codingStats,Metrics,Heatmap} from "./codingData";
import "./CodingDashboard.css";

export default function CodingAnalytics({onNavigate}) {
  const {rows,error,retry}=useCodingData();
  const [period,setPeriod]=useState("30");
  const [source,setSource]=useState("All");
  const [now]=useState(()=>Date.now());
  const cutoff=period==="All"?0:now-Number(period)*86400000;
  const selected=(rows||[]).filter(r=>new Date(r.createdAt).getTime()>=cutoff&&(source==="All"||r.source===source));
  const stats=codingStats(selected);
  const groups=(key)=>[...new Set(selected.map(r=>r[key]).filter(Boolean))].map(label=>{
    const list=selected.filter(r=>r[key]===label);
    return {label,total:list.length,accepted:list.filter(r=>r.status==="Accepted").length};
  }).sort((a,b)=>b.total-a.total);
  const days=Array.from({length:14},(_,i)=>{
    const date=new Date(now);date.setHours(0,0,0,0);date.setDate(date.getDate()-13+i);
    const next=new Date(date);next.setDate(next.getDate()+1);
    const list=selected.filter(r=>new Date(r.createdAt)>=date&&new Date(r.createdAt)<next);
    return {date,count:list.length};
  });
  const peak=Math.max(1,...days.map(d=>d.count));
  return <main className="coding-dashboard"><header className="dashboard-heading"><div><h1>Coding Analytics</h1><p>Explore submission activity and acceptance across your coding workspaces.</p></div><button onClick={()=>onNavigate("submissions")}>View submissions →</button></header>
    <div className="coding-actions"><label>Period <SmartSelect value={period} onChange={e=>setPeriod(e.target.value)}>{["7","30","90","All"].map(n=><option key={n} value={n}>{n==="All"?"All time":n+" days"}</option>)}</SmartSelect></label>
      <label>Source <SmartSelect value={source} onChange={e=>setSource(e.target.value)}>{["All","DSA Sheet","Coding Practice","Coding Interview"].map(n=><option key={n}>{n}</option>)}</SmartSelect></label></div>
    {error?<p role="alert">{error} <button onClick={retry}>Retry</button></p>:!rows?<p>Loading analytics…</p>:<>
      <Metrics items={[["Submissions",selected.length,"▦"],["Accepted",stats.accepted.length,"✓"],["Acceptance rate",stats.rate==null?null:stats.rate+"%","◎"],["Problems solved",stats.solved.length,"◇"]]}/>
      <div className="coding-columns"><section className="coding-panel"><h2>Daily submissions</h2><p>Last 14 days within the selected period</p>
        <div className="activity-bars">{days.map(d=><div key={+d.date} title={d.date.toLocaleDateString()+": "+d.count}><i style={{height:Math.max(2,90*d.count/peak)+"px"}}/><small>{d.date.getDate()}</small></div>)}</div></section>
        <section className="coding-panel"><h2>Activity heatmap</h2><p>Submission activity over 91 days</p><Heatmap days={stats.days}/><small>Less ▪ ▪ ▪ ▪ More</small></section></div>
      <div className="coding-columns">{[["Topic performance","topic"],["Language usage","language"],["Difficulty breakdown","difficulty"]].map(([title,key])=>
        <section className="coding-panel" key={key}><h2>{title}</h2>{groups(key).length?groups(key).map(g=><div className="coding-meter" key={g.label}><span>{g.label} · {g.accepted}/{g.total} accepted</span><i><b style={{width:100*g.accepted/g.total+"%"}}/></i></div>):<p>No recorded activity for this filter.</p>}</section>)}</div>
    </>}
  </main>;
}
