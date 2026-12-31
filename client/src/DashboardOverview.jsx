import { useEffect, useMemo, useState } from "react";
import Button from "./Button";
import {getToken} from "./authStorage";
import DashboardCharts from "./DashboardCharts";
import "./DashboardCharts.css";
import { timeGreeting, useLocalTime } from "./localTime";
import FooterWordmark from "./FooterWordmark";

export default function DashboardOverview({user, interviews, loading, error, onNavigate}) {
  const [plan,setPlan]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    const api=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
    fetch(api+"/api/payments/subscription",{headers:{Authorization:"Bearer "+getToken()},signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(setPlan).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  const scored = useMemo(() => interviews.filter(i => i.score != null && Number.isFinite(Number(i.score)))
    .slice().sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)), [interviews]);
  const localTime = useLocalTime();
  const greeting = timeGreeting(localTime);
  const name = (user?.name || "there").trim().split(/\s+/)[0];
  const average = scored.length ? Math.round(scored.reduce((s,i)=>s+Number(i.score)*10,0)/scored.length) : null;
  const best = scored.length ? Math.round(Math.max(...scored.map(i=>Number(i.score)*10))) : null;
  const latest = scored[0];
  const trend = scored.slice(0, 8).reverse();
  const activity = Array.from({length:7}, (_, index) => {
    const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate() - (6-index));
    const next = new Date(date); next.setDate(next.getDate()+1);
    return { date, count: interviews.filter(item => { const created=new Date(item.createdAt); return created >= date && created < next; }).length };
  });
  const maxActivity = Math.max(1, ...activity.map(day => day.count));
  const practiceDates = new Set(interviews.map(i => new Date(i.createdAt).toDateString()));
  const streakDate = new Date();
  streakDate.setHours(0,0,0,0);
  if (!practiceDates.has(streakDate.toDateString())) streakDate.setDate(streakDate.getDate()-1);
  let streak = 0;
  while (practiceDates.has(streakDate.toDateString())) { streak++; streakDate.setDate(streakDate.getDate()-1); }
  const profileFields = ["role","level","category","mode"];
  const completion = Math.round(profileFields.filter(k => Boolean(user?.candidateProfile?.[k])).length / profileFields.length * 100);
  const dimensions = [["communicationScore","Communication"],["relevanceScore","Relevance"],["clarityScore","Clarity"]]
    .filter(([key])=>latest?.[key] != null && Number.isFinite(Number(latest[key])))
    .sort(([a],[b])=>Number(latest[a])-Number(latest[b]));
  const weakest = dimensions[0];
  const value = n => loading || error ? "—" : n ?? "—";
  return <main className="av-dashboard">
    <p className="av-label">WORKSPACE / OVERVIEW</p>
    <section className="av-dashboard-intro"><div><p className="av-label">YOUR PERSONAL PRACTICE SPACE</p><h1>{greeting}, {name}.</h1>
      <p>Prepare for your next interview and track your progress in one place.</p></div>
      <div className="av-form-actions"><Button variant="primary" onClick={()=>onNavigate("interview-hub")}>Start mock interview <span>↗</span></Button>
      <Button onClick={()=>onNavigate("resume-review")}>Analyze resume <span>→</span></Button></div>
    </section>
    {error && <p role="alert">{error}</p>}
    <section className="av-next"><div><p className="av-label">RECOMMENDED NEXT</p>
      <h2>{loading ? "Loading your activity…" : error ? "Activity unavailable" : weakest ? "Improve "+weakest[1].toLowerCase() : scored.length ? "Continue your preparation" : "Complete your first interview"}</h2>
      <p>{weakest ? "Review your latest feedback and practise this skill again." : "A practice round gives you personalised feedback to guide your next steps."}</p></div>
      <button className="av-button" disabled={loading || !!error} onClick={()=>onNavigate(weakest ? "interview-report" : "interview-hub")}>{weakest ? "Review feedback" : "Explore interviews"} →</button>
    </section>
    <div className="av-context"><span>Target role <b>{user?.candidateProfile?.role || "Not set"}</b></span>
      <button onClick={()=>onNavigate("edit-profile")}>Edit preferences →</button></div>
    <section><p className="av-label">PREPARATION TOOLS</p><h2>Explore practice</h2>
      <div className="av-journey">{[["Resume analysis","Review your resume","resume-review"],["Mock interviews","Configure a live round","interview-hub"],["Coding interviews","Practise coding rounds","coding-interview"],["Question practice","Browse interview formats","practice-library"]].map(([title,desc,page],i)=>
        <button key={page} onClick={()=>onNavigate(page)}><small>0{i+1}</small><strong>{title} ↗</strong><span>{desc}</span></button>)}</div>
    </section>
    <section><p className="av-label">YOUR PROGRESS</p><h2>Interview readiness</h2>
      <div className="av-metrics">{[["Average score",average==null?"—":`${average}/100`],["Completed evaluations",value(scored.length)],["Practice streak",value(streak+" days")],["Profile completion",completion+"%"],["Best score",best==null?"—":`${best}/100`]].map(([label,n])=><div key={label}><span>{label}</span><strong>{n}</strong></div>)}</div>
    </section>
    <DashboardCharts interviews={interviews} scored={scored} loading={loading}/>
    <section className="av-dashboard-viz-grid" aria-label="Practice activity and score trends">
      <article className="av-dashboard-viz"><header><div><p className="av-label">SCORE TREND</p><h2>Your recent results</h2></div><span>Last {trend.length} evaluated rounds</span></header>
        {trend.length>1?<div className="av-trend-chart"><svg viewBox="0 0 700 190" preserveAspectRatio="none" role="img" aria-label="Overall scores across recent evaluated interviews">
          {[0,1,2,3].map(i=><line key={i} x1="0" x2="700" y1={15+i*50} y2={15+i*50}/>)}
          <polyline points={trend.map((item,index)=>`${index*700/Math.max(1,trend.length-1)},${165-Math.max(0,Math.min(10,Number(item.score)))*14}`).join(" ")}/>
          {trend.map((item,index)=><circle key={item._id || index} cx={index*700/Math.max(1,trend.length-1)} cy={165-Math.max(0,Math.min(10,Number(item.score)))*14} r="4"><title>{item.role || "Interview"}: {Math.round(Number(item.score)*10)}/100</title></circle>)}
        </svg><div className="av-trend-labels"><span>{trend[0]?.role || "First round"}</span><span>{trend.at(-1)?.role || "Most recent"}</span></div></div>:<p className="av-viz-empty">{loading?"Loading your progress…":"Finish two evaluated interviews to see your score trend."}</p>}
      </article>
      <article className="av-dashboard-viz"><header><div><p className="av-label">WEEKLY PRACTICE</p><h2>Sessions this week</h2></div><strong>{activity.reduce((sum,day)=>sum+day.count,0)} total</strong></header>
        <div className="av-activity-chart" role="img" aria-label={`${activity.reduce((sum,day)=>sum+day.count,0)} interview sessions over the last seven days`}>
          {activity.map(day=><div key={day.date.toISOString()} title={`${day.count} interview sessions on ${day.date.toLocaleDateString()}`}><span>{day.count||""}</span><i><b style={{height:Math.max(day.count?12:3,day.count/maxActivity*100)+"%"}}/></i><small>{day.date.toLocaleDateString(undefined,{weekday:"short"})}</small></div>)}
        </div>
      </article>
    </section>
    <section><p className="av-label">PREPARATION JOURNEY</p><h2>Prepare, perform, improve</h2>
      <div className="av-journey">{[["Prepare","Review your resume and interview questions.","resume-review"],["Perform","Practise with a live mock interview.","interview-hub"],["Improve","Review feedback from saved rounds.","interview-report"]].map(([t,d,p],i)=>
        <button key={t} onClick={()=>onNavigate(p)}><small>0{i+1}</small><strong>{t} ↗</strong><span>{d}</span></button>)}</div>
    </section>
    <div className="av-dashboard-columns"><section><p className="av-label">LATEST EVALUATION</p><h2>Skill breakdown</h2>
      {dimensions.length ? dimensions.map(([key,label])=><div className="av-skill" key={key}><span>{label}</span><b>{Number(latest[key]).toFixed(1)}/10</b><i><em style={{width:Math.max(0,Math.min(100,Number(latest[key])*10))+"%"}}/></i></div>) : <p>{loading ? "Loading skills…" : "Skill scores appear after an evaluated round."}</p>}
    </section><section><p className="av-label">RECENT ACTIVITY</p><h2>Latest reports</h2>
      {scored.length ? scored.slice(0,3).map(s=><button className="av-activity-row" key={s._id} onClick={()=>{sessionStorage.setItem("reportSessionId",s._id);onNavigate("interview-report");}}><span>{s.role || s.interviewType || "Interview"}</span><b>{Math.round(Number(s.score)*10)}/100 →</b></button>) : <p>{loading ? "Loading activity…" : "Your evaluated rounds will appear here."}</p>}
      <button className="av-button" onClick={()=>onNavigate("interview-report")}>All reports →</button>
    </section></div>
    <section className="av-next"><div><p className="av-label">PLAN ACCESS</p><h2>{plan ? (plan.isActive?"Active study plan":"Standard access") : "Plan status unavailable"}</h2>
      <p>{plan?.isActive && plan.accessUntil ? "Access until "+new Date(plan.accessUntil).toLocaleDateString()+" · "+(plan.testCredits||0)+" test credits" : "Review your available plans and access options."}</p></div>
      <button className="av-button" onClick={()=>onNavigate("upgrade")}>View plans →</button></section>
    <footer className="av-workspace-footer"><div className="av-footer-links"><button onClick={()=>onNavigate("settings")}>Settings</button><button onClick={()=>onNavigate("privacy")}>Privacy</button><button onClick={()=>onNavigate("upgrade")}>Plans</button><a href="mailto:acevia.support@gmail.com">Contact support</a></div><FooterWordmark/></footer>
  </main>;
}
