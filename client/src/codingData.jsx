/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import "./CodingDashboard.css";
const api=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
export function useCodingData(){
  const [rows,setRows]=useState(null),[error,setError]=useState(""),[retry,setRetry]=useState(0);
  useEffect(()=>{const c=new AbortController();fetch(api+"/api/code/submissions",{headers:{Authorization:"Bearer "+getToken()},signal:c.signal})
    .then(r=>{if(!r.ok)throw Error("Could not load coding submissions.");return r.json();})
    .then(d=>{setRows(d.submissions||[]);setError("");}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[retry]);
  return {rows,error,retry:()=>setRetry(n=>n+1)};
}
export const apiUrl=api;
export const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function codingStats(rows=[]){
  const accepted=rows.filter(r=>r.status==="Accepted");
  const solved=[...new Map(accepted.map(r=>[r.problemId,r])).values()];
  const days=new Map();
  for(const r of rows){const k=dayKey(new Date(r.createdAt));days.set(k,(days.get(k)||0)+1);}
  const cursor=new Date();cursor.setHours(0,0,0,0);
  if(!days.has(dayKey(cursor)))cursor.setDate(cursor.getDate()-1);
  let streak=0;while(days.has(dayKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
  let longest=0,run=0,prev=null;
  for(const key of [...days.keys()].sort()){
    const d=new Date(key+"T12:00:00");const before=new Date(d);before.setDate(before.getDate()-1);
    run=prev===dayKey(before)?run+1:1;longest=Math.max(longest,run);prev=key;
  }
  return {accepted,solved,days,streak,longest,rate:rows.length?Math.round(100*accepted.length/rows.length):null};
}
export function Metrics({items}){return <div className="coding-metrics">{items.map(([label,value,icon])=><div key={label}><span className="metric-icon" aria-hidden="true">{icon}</span><small>{label}</small><strong>{value??"—"}</strong></div>)}</div>;}
export function Heatmap({days}){
  const cells=Array.from({length:91},(_,i)=>{const d=new Date();d.setDate(d.getDate()-90+i);return [dayKey(d),days.get(dayKey(d))||0];});
  return <div className="heatmap" aria-label="Coding activity over the last 91 days">{cells.map(([d,n])=><span key={d} title={d+" · "+n+" submissions"} data-level={Math.min(n,4)}/>)}</div>;
}
