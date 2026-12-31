/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
export const api=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
export async function request(path,options={}) {
  let r;
  try { r=await fetch(api+path,{...options,headers:{Authorization:"Bearer "+getToken(),"Content-Type":"application/json",...options.headers}}); }
  catch {throw Error("Cannot reach the API. Check that the server is running.");}
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(r.status===401?"Your session expired. Sign in again.":data.message||"Request failed.");
  return data;
}
export function useWorkspace(feature) {
  const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let live=true;
    request("/api/workspace/"+feature).then(d=>{if(live){setData(d.data||{});setError("");}}).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[feature,retry]);
  const save=async next=>{
    if(busy||!data)return false;
    setBusy(true);setError("");
    try {const d=await request("/api/workspace/"+feature,{method:"PUT",body:JSON.stringify({data:next})});setData(d.data);return true;}
    catch(e){setError(e.message);return false;}finally{setBusy(false);}
  };
  return {data,error,busy,save,reload:()=>setRetry(n=>n+1)};
}
export function WorkspaceStatus({workspace}) {
  return workspace.error?<p role="alert" className="fw-status">{workspace.error} <button className="fw-button" onClick={workspace.reload}>Reload</button></p>:
    !workspace.data?<p role="status">Loading your workspace…</p>:null;
}


