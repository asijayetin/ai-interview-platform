import { getToken } from "./authStorage";
export const aviBase=(import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/,"").replace(/\/api$/i,"")+"/api/avi";
export async function aviFetch(path, options={}) {
  const token=getToken(), headers=new Headers(options.headers || {});
  if(token) headers.set("Authorization","Bearer "+token);
  if(options.body && !(options.body instanceof FormData)) headers.set("Content-Type","application/json");
  let r;
  try { r=await fetch(aviBase+path,{...options,headers}); }
  catch(e) { if(e.name==="AbortError") throw e; throw Error("Cannot reach Acevia. Please try again.",{cause:e}); }
  if(!r.ok) { const data=await r.json().catch(()=>({})); throw Error(data.message || "Request failed. Please try again."); }
  return r;
}
export async function aviJson(path,options={}) { return (await aviFetch(path,options)).json(); }
export function localProfile() {
  try { return getToken() ? JSON.parse(localStorage.getItem("user") || "{}") : {}; } catch { return {}; }
}
