import {useEffect,useState} from "react";
import {useMicrophone} from "./useMicrophone";
import { applyInterviewerVoice, hasVoiceForPreference, voicePreferenceKey } from "./interviewerVoice";

export function ParticipantOrb({level=0,active=false}) {
  return <div className={"participant-orb"+(active?" is-active":"")} style={{"--audio-level":level}} aria-hidden="true"><i/><i/><b/></div>;
}

export default function AudioCheck({onStart,onCancel,onText}) {
  const [enabled,setEnabled]=useState(false),[device,setDevice]=useState(""),[speaker,setSpeaker]=useState(false);
  const {devices,level,status}=useMicrophone(enabled,device);
  const [heard,setHeard]=useState(false);
  const [voices,setVoices]=useState([]);
  const [voice,setVoice]=useState(()=>["female","male"].includes(localStorage.getItem(voicePreferenceKey)) ? localStorage.getItem(voicePreferenceKey) : "female");
  useEffect(()=>{
    const synth=window.speechSynthesis;
    if(!synth)return;
    const update=()=>setVoices(synth.getVoices().filter(item=>/^en(?:-|_)/i.test(item.lang)));
    update(); synth.addEventListener("voiceschanged",update);
    return ()=>synth.removeEventListener("voiceschanged",update);
  },[]);
  useEffect(()=>()=>{window.speechSynthesis?.cancel();},[]);
  const testSpeaker=()=>{
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance)return;
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance("Hello, I'm your Acevia interviewer. Let's practise together.");
    applyInterviewerVoice(utterance);window.speechSynthesis.speak(utterance);
    setSpeaker(true);
  };
  return <main className="audio-check-page"><header><span>Acevia / Audio check</span><button className="av-button" onClick={onCancel}>Cancel</button></header>
    <div className="audio-check-grid"><section><p className="av-label">INTERVIEW SETUP</p><h1>Audio check</h1>
      <div className="audio-check-visual"><ParticipantOrb level={level} active={enabled && status==="Microphone detected"}/>
        <p>{status}</p><div className="audio-level" role="meter" aria-label="Microphone input level" aria-valuenow={Math.round(level*100)} aria-valuemin={0} aria-valuemax={100}><i style={{width:level*100+"%"}}/></div>
        {!enabled && <button className="av-button av-button-primary" onClick={()=>setEnabled(true)}>Enable microphone</button>}
        {enabled && status!=="Microphone detected" && <button className="av-button" onClick={()=>{setEnabled(false);setTimeout(()=>setEnabled(true),100);}}>Retry microphone</button>}
      </div></section>
      <aside><h2>Almost ready</h2><p>Check your devices before starting the interview.</p>
        <fieldset className="interviewer-voice-picker"><legend>Interviewer voice</legend>
          <div>{[["female","Isha","Female voice"],["male","Rohit","Male voice"]].map(([value,name,description]) =>
            <button key={value} type="button" aria-pressed={voice===value} onClick={()=>{window.speechSynthesis?.cancel();setVoice(value);localStorage.setItem(voicePreferenceKey,value);setHeard(false);setSpeaker(false);}}>
              <strong>{name}</strong><small>{description}</small>
            </button>)}
          </div>
        </fieldset>
        <small>{hasVoiceForPreference(voices,voice) ? "Using the matching English voice available on this device." : "Your browser will use its closest available English voice for this choice."}</small>
        <label>Microphone<select disabled={!devices.length} value={device} onChange={e=>setDevice(e.target.value)}><option value="">System default</option>{devices.map(d=><option key={d.deviceId} value={d.deviceId}>{d.label || "Microphone"}</option>)}</select></label>
        <small>Speech recognition uses your browser’s configured microphone.</small>
        <button className="av-button" onClick={testSpeaker}>Test speaker</button>
        {speaker && <label><input type="checkbox" checked={heard} onChange={e=>setHeard(e.target.checked)}/> I heard the test sound</label>}
        <button className="av-button av-button-primary" disabled={status!=="Microphone detected"} onClick={onStart}>Start interview →</button>
        <button className="auth-text-link" onClick={onText}>Use text mode instead</button>
      </aside></div></main>;
}
