import {useEffect,useState} from "react";
import {getToken} from "./authStorage";
import DashboardOverview from "./DashboardOverview";

const api=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
export default function Dashboard({onNavigate}){
  const [interviews,setInterviews]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
  let user={};try{user=JSON.parse(localStorage.getItem("user") || "{}");}catch{/* unavailable */}
  useEffect(()=>{
    const controller=new AbortController();
    fetch(api+"/api/interviews",{headers:{Authorization:"Bearer "+getToken()},signal:controller.signal})
      .then(async r=>{if(!r.ok)throw new Error("Could not load your interview activity.");return r.json();})
      .then(data=>setInterviews(data.interviews || []))
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[attempt]);
  return <><DashboardOverview user={user} interviews={interviews} loading={loading} error={error} onNavigate={onNavigate}/>
    {error && <button className="av-button" onClick={()=>{setError("");setLoading(true);setAttempt(n=>n+1);}}>Retry activity</button>}</>;
}
