import {useEffect, useRef, useState} from "react";
import "./AuthJourney.css";

function PortalArt({type}) {
  return <svg viewBox="0 0 180 96" aria-hidden="true" className="portal-art">
    <path d="M12 80H168" stroke="currentColor" opacity=".3"/>
    {type==="Candidate"?<>
      <rect x="69" y="16" width="83" height="57" rx="7" fill="#f8fffc" stroke="currentColor"/>
      <circle cx="125" cy="41" r="13" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="62 20"/>
      <path d="M81 57h21m-21 6h15" stroke="currentColor" strokeWidth="3"/>
      <circle cx="43" cy="32" r="12" fill="#f2ba95"/><path d="M31 30q-2-19 15-16 14 2 12 17l-11-7z" fill="#263c3a"/>
      <path d="M23 77q1-31 20-32 16 0 22 24l12 5-4 6-20-6-4-12-2 17z" fill="#309d89"/>
    </>:type==="Employer"?<>
      <path d="M42 79V25l39-12 39 12v54" fill="#f8fffc" stroke="currentColor" strokeWidth="2"/>
      {[33,46,59].map(y=><path key={y} d={`M53 ${y}h12m10 0h12m10 0h12`} stroke="currentColor" strokeWidth="4"/>)}
      <rect x="113" y="42" width="43" height="35" rx="5" fill="#fff" stroke="currentColor"/><path d="m121 53 4 4 8-8m-12 17 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2"/>
    </>:<>
      <path d="M33 78V43l51-26 51 26v35z" fill="#f8fffc" stroke="currentColor" strokeWidth="2"/>
      <path d="M48 50v23m18-23v23m18-23v23m18-23v23m18-23v23" stroke="currentColor" strokeWidth="5"/>
      <path d="m111 25 24-10 24 10-24 10z m8 6v9q16 9 32 0v-9" fill="#7188b4" stroke="currentColor"/>
    </>}
  </svg>;
}
function JourneyArt({motionRef}){
  return <svg viewBox="0 0 600 180" className="journey-art" aria-hidden="true">
    <path id="walk-path" d="M45 127 C155 148 190 56 300 105 S440 138 500 78" fill="none" stroke="#4a9c8d" strokeWidth="2" strokeDasharray="3 7"/>
    <g className="journey-walker">
      <animateMotion ref={motionRef} begin="indefinite" dur="1.8s" fill="freeze" path="M45 127 C155 148 190 56 300 105 S440 138 500 78"/>
      <g className="walk-body">
        <circle cx="0" cy="-28" r="10" fill="#e9af88"/><path d="M-10-29q-3-15 11-15 12 2 10 15l-10-7z" fill="#243e39"/>
        <path d="M-8-16q8-6 16 0l3 25h-21z" fill="#239580"/>
        <path className="walk-arm" d="M-6-13l-7 17-9 5" fill="none" stroke="#239580" strokeWidth="6" strokeLinecap="round"/>
        <path className="walk-leg one" d="M-5 8l-5 16-8 12" fill="none" stroke="#304b49" strokeWidth="6" strokeLinecap="round"/>
        <path className="walk-leg two" d="M5 8l8 15 7 12" fill="none" stroke="#304b49" strokeWidth="6" strokeLinecap="round"/>
      </g>
    </g>
    <g className="journey-destination">
      <rect x="465" y="15" width="121" height="92" rx="12" fill="#f7fffb" stroke="#459e8d"/>
      <circle cx="495" cy="47" r="15" fill="none" stroke="#239580" strokeWidth="4" strokeDasharray="72 23"/>
      <text x="495" y="51" textAnchor="middle" fontSize="9" fill="#205a4d">78</text>
      <text x="480" y="102" fontSize="7" fill="#205a4d">DEMO SCORE</text>
      {[8,16,25,12,22,10].map((h,i)=><path key={i} d={`M${520+i*8} ${48-h/2}v${h}`} stroke="#239580" strokeWidth="4" strokeLinecap="round"/>)}
      <path d="M480 78h88m-88 9h55" stroke="#8dbab0" strokeWidth="4" strokeLinecap="round"/>
    </g>
  </svg>;
}
export default function AuthJourney({intent,onClose,onNavigate}){
  const [stage,setStage]=useState("select"),[unavailable,setUnavailable]=useState("");
  const dialog=useRef(null),motion=useRef(null),cancelled=useRef(false),navigate=useRef(onNavigate);
  useEffect(()=>{navigate.current=onNavigate;},[onNavigate]);
  useEffect(()=>{
    const previous=document.activeElement; dialog.current?.focus();
    return()=>{previous?.focus?.();};
  },[]);
  useEffect(()=>{
    if(stage!=="walk")return;
    const animation=motion.current;
    let finished=false;
    const finish=()=>{
      if(finished||cancelled.current)return;
      finished=true;
      navigate.current(intent);
    };
    animation?.addEventListener("endEvent",finish);
    const timer=window.setTimeout(finish,2100);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else animation?.beginElement?.();
    return()=>{finished=true;window.clearTimeout(timer);animation?.removeEventListener("endEvent",finish);};
  },[stage,intent]);
  const choose=()=>setStage("walk");
  const close=()=>{cancelled.current=true;onClose();};
  const keys=e=>{
    if(e.key==="Escape"){e.preventDefault();close();}
    if(e.key==="Tab"){
      const items=[...dialog.current.querySelectorAll("button:not([disabled]),a[href]")];
      if(!items.length)return;
      if(e.shiftKey&&(document.activeElement===items[0]||document.activeElement===dialog.current)){e.preventDefault();items.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}
    }
  };
  return <div className="auth-journey-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close();}}>
    <section className="auth-journey-dialog" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Choose an Acevia portal" onKeyDown={keys}>
      <button className="journey-close" onClick={close} aria-label="Close">×</button>
      {stage==="select"?<>
        <small>LOG IN OR SIGN UP</small><h2>Where are you headed?</h2><p>Choose how you want to use Acevia.</p>
        <div className="portal-grid">{[["Candidate","Practice interviews, improve your skills, and prepare for your next opportunity."],["Employer","Discover talent and streamline candidate assessments."],["Partner","Support students with career preparation and placement readiness."]].map(([type,description])=>
          <button key={type} className={"portal-card portal-"+type.toLowerCase()} onClick={()=>type==="Candidate"?choose():setUnavailable(type)}>
            <PortalArt type={type}/><strong>{type}</strong><span>{description}</span><b>{type==="Candidate"?"Sign in or try free →":"Coming soon →"}</b>
          </button>)}</div>
        {unavailable&&<p role="status" className="portal-notice">{unavailable} access is coming soon. Candidate access is available now.</p>}
      </>:<>
        <JourneyArt motionRef={motion}/><small>ACEVIA CANDIDATE</small>
        <h2>{intent==="signup"?"Your journey to interview confidence starts here.":"Welcome back. Your next opportunity awaits."}</h2>
        <p>{intent==="signup"?"Taking the first step toward your next opportunity.":"Getting your interview workspace ready."}</p>
      </>}
    </section>
  </div>;
}
