import {EnhancedSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { request } from "./workspaceApi";
import { skills, validScore, evaluated, average, bucket } from "./skillMetrics";
import "./LearningWorkspace.css";
const colors=["#2dd4bf","#8b83ed","#f0b978","#629bd4","#dd8bad"];
function donut(rows){const total=rows.reduce((s,r)=>s+r.count,0);if(!total)return "#344343";let at=0;return "conic-gradient("+rows.map((r,i)=>{const start=at;at+=100*r.count/total;return colors[i%colors.length]+" "+start+"% "+at+"%";}).join(",")+")";}
const fmt=n=>n==null?"—":n.toFixed(1)+"/10";
const day=d=>{const x=new Date(d);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,"0"),String(x.getDate()).padStart(2,"0")].join("-");};
function Bars({rows,max=10}){return rows.length?<div className="metric-bars">{rows.map(r=><div key={r.label}><span>{r.label}</span><i><b style={{width:100*(r.score??r.count)/max+"%"}}/></i><strong>{r.score==null?r.count:fmt(r.score)}</strong></div>)}</div>:<p>Insufficient data for this chart.</p>;}
function Trend({series}) {
  const colors=["#2dd4bf","#a5a0ff","#f0b978"];
  return series.some(s=>s.values.length>1)?<svg className="metric-chart" viewBox="0 0 360 155" role="img" aria-label="Score trend, zero to ten">
    {[0,5,10].map(v=><g key={v}><path d={`M28 ${130-v*11} H348`} stroke="#405050" strokeDasharray="3 4"/><text x="3" y={134-v*11}>{v}</text></g>)}
    {series.map((s,i)=><g key={s.label}><polyline fill="none" stroke={colors[i%3]} strokeWidth="2.5" points={s.values.map((v,n)=>v==null?"":`${28+n*320/Math.max(1,s.values.length-1)},${130-v*11}`).filter(Boolean).join(" ")}/>
      {s.values.map((v,n)=>v==null?null:<circle key={n} cx={28+n*320/Math.max(1,s.values.length-1)} cy={130-v*11} r="3" fill={colors[i%3]}><title>{s.label}: {fmt(v)}</title></circle>)}</g>)}
  </svg>:<p>At least two evaluated data points are needed.</p>;
}
export default function SkillIntelligence({onNavigate}){
  const [now]=useState(()=>Date.now());
  const [rows,setRows]=useState(null),[error,setError]=useState(""),[retry,setRetry]=useState(0);
  const [period,setPeriod]=useState("30"),[role,setRole]=useState("All"),[category,setCategory]=useState("All"),[difficulty,setDifficulty]=useState("All"),[skill,setSkill]=useState("All");
  useEffect(()=>{let live=true;request("/api/interviews").then(d=>{if(live){setRows(d.interviews||[]);setError("");}}).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[retry]);
  const all=evaluated(rows||[]);
  const options=(key)=>["All",...new Set(all.map(r=>r[key]).filter(Boolean))];
  const filtered=all.filter(r=>(period==="All"||now-Date.parse(r.createdAt)<=Number(period)*86400000)&&
    (role==="All"||r.role===role)&&(category==="All"||r.interviewType===category)&&(difficulty==="All"||r.difficulty===difficulty));
  const proficiency=skills.map(([label,key])=>({label,score:average(filtered.map(r=>r[key]).filter(validScore))})).filter(x=>x.score!=null);
  const visible=skill==="All"?filtered:filtered.filter(r=>validScore(r[skills.find(s=>s[0]===skill)?.[1]]));
  const avg=average(visible.map(r=>r.score));
  const ranked=proficiency.slice().sort((a,b)=>b.score-a.score);
  const cats=bucket(visible,r=>r.interviewType||"Unspecified");
  const months=bucket(visible,r=>day(r.createdAt).slice(0,7));
  const weeks=bucket(visible,r=>{const d=new Date(r.createdAt);d.setDate(d.getDate()-((d.getDay()+6)%7));return day(d);});
  const dist=[0,2,4,6,8,10].slice(0,5).map(n=>({label:n+"–"+(n+2),count:visible.filter(r=>r.score>=n&&(n===8?r.score<=10:r.score<n+2)).length}));
  const recent=visible.slice(-12);
  const topics=bucket(visible.flatMap(r=>(r.codingTopics||[]).filter(Boolean).map(topic=>({...r,topic}))),r=>r.topic);
  const heat=Array.from({length:28},(_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);return {date:day(d),count:visible.filter(r=>day(r.createdAt)===day(d)).length};});
  let running=0;for(let i=27;i>=0&&heat[i].count;i--)running++;
  const chart=(title,content)=> <section className="learn-card"><h2>{title}</h2>{content}</section>;
  const select=(label,value,set,opts)=><EnhancedSelect key={label} label={label} value={value} onChange={set} options={opts.map(x=>({value:x,label:label==="Period"&&x!=="All"?x+" days":x}))}/>;
  const openReport=r=>{sessionStorage.setItem("reportSessionId",r._id);onNavigate("interview-report");};
  return <main className="fw-page learning-workspace skill-intelligence"><p className="fw-kicker">ACEVIA / INSIGHTS</p><h1>Skill Intelligence</h1>
    <p className="fw-intro">Understand your evaluated interviews and choose your next practice activity.</p>
    {error&&<p className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
    {rows===null?(error?null:<p role="status">Loading interview analytics…</p>):<>
    <div className="study-filters">{select("Period",period,setPeriod,["7","30","90","All"])}{select("Role",role,setRole,options("role"))}
      {select("Category",category,setCategory,options("interviewType"))}{select("Difficulty",difficulty,setDifficulty,options("difficulty"))}
      {select("Skill",skill,setSkill,["All",...skills.map(s=>s[0])])}</div>
    <div className="study-stats">{[["Readiness",avg==null?"—":Math.round(avg*10)+"/100"],["Average score",fmt(avg)],["Evaluated",visible.length],["Assessed skills",proficiency.length],
      ["Strongest",ranked[0]?.label||"—"],["Weakest",ranked.at(-1)?.label||"—"],["Recent change",recent.length<2?"—":(recent.at(-1).score-recent[0].score).toFixed(1)],["Current streak",`${running} ${running===1?"day":"days"}`]].map(([k,v])=><div key={k}><small>{k}</small><strong className={k==="Strongest"||k==="Weakest"?"skill-value-text":undefined}>{v}</strong></div>)}</div>
    <div className="metric-grid">
      {chart("Overall readiness",<div className="readiness-ring" style={{background:`conic-gradient(#2dd4bf ${(avg||0)*10}%, #344343 0)`}}><strong>{avg==null?"—":Math.round(avg*10)+"%"}</strong></div>)}
      {chart("Interview performance",<Trend series={[{label:"Overall",values:recent.map(r=>r.score)}]}/>)}
      {chart("Skill radar",proficiency.length===3?<svg viewBox="0 0 260 170" className="metric-chart skill-radar-chart" role="img" aria-label="Three skill scores">
        {[.33,.66,1].map(f=><polygon key={f} points={[[120,80-65*f],[120+65*f,80+38*f],[120-65*f,80+38*f]].map(p=>p.join(",")).join(" ")} stroke="#435353" fill="none"/>)}
        <polygon points={[[120,80-65*proficiency[0].score/10],[120+65*proficiency[1].score/10,80+38*proficiency[1].score/10],[120-65*proficiency[2].score/10,80+38*proficiency[2].score/10]].map(p=>p.join(",")).join(" ")} fill="#2dd4bf44" stroke="#2dd4bf"/>
        <text x="120" y="12" textAnchor="middle">Communication</text><text x="184" y="140" textAnchor="middle">Relevance</text><text x="55" y="140" textAnchor="middle">Clarity</text></svg>:<p>All three skill scores are required.</p>)}
      {chart("Skill proficiency",<Bars rows={proficiency}/>)}
      {chart("Skill improvement",<><Trend series={skills.map(([label,key])=>({label,values:recent.map(r=>validScore(r[key])?r[key]:null)}))}/><small>Teal · Communication / Violet · Relevance / Gold · Clarity</small></>)}
      {chart("Category distribution",<><div className="category-donut" style={{background:donut(cats)}} aria-label="Interview category distribution"/><Bars rows={cats.map(x=>({...x,score:null}))} max={Math.max(1,...cats.map(x=>x.count))}/></>)}
      {chart("Weekly activity",<Bars rows={weeks.map(x=>({...x,score:null}))} max={Math.max(1,...weeks.map(x=>x.count))}/>)}
      {chart("Monthly score comparison",<Bars rows={months}/>)}
      {chart("Practice consistency",<div className="heat-grid">{heat.map(d=><span key={d.date} title={d.date+": "+d.count+" evaluated"} style={{background:d.count?"#2a9d88":"#304040"}}/>)}</div>)}
      {chart("Score distribution",<div className="histogram">{dist.map(d=><div key={d.label}><strong>{d.count}</strong><i style={{height:Math.max(3,d.count/Math.max(1,...dist.map(x=>x.count))*90)+"px"}}/><small>{d.label}</small></div>)}</div>)}
      {chart("Strengths and focus areas",<Bars rows={ranked}/>)}
      {chart("Topic performance",<>{topics.length?<Bars rows={topics}/>:<p>No evaluated interviews with recorded topic labels in this period.</p>}</>)}
    </div>
    <section className="learn-card"><h2>Recommended practice</h2><p>{ranked.length?"Focus on "+ranked.at(-1).label.toLowerCase()+" in your next round.":"Complete an evaluated interview to receive score-based recommendations."}</p>
      <button className="fw-button" onClick={()=>onNavigate("flashcards")}>Review flashcards</button> <button className="fw-primary" onClick={()=>onNavigate("interview-hub")}>Start interview</button></section>
    <section className="learn-card"><h2>Recent evaluated interviews</h2>{recent.slice().reverse().map(r=><div className="insight-row" key={r._id}><span>{r.role} · {day(r.createdAt)}</span><strong>{fmt(r.score)}</strong><button className="fw-button" onClick={()=>openReport(r)}>Report</button></div>)}</section>
    </>}</main>;
}


