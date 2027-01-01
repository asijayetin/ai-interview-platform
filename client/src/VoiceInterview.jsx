import { getToken } from "./authStorage";
import { useEffect, useRef, useState } from "react";
import AudioCheck, { ParticipantOrb } from "./AudioCheck";
import { useMicrophone } from "./useMicrophone";
import { useVoiceConversation } from "./useVoiceConversation";
import "./VoiceInterview.css";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");

export default function VoiceInterviewFlow({ onNavigate, configured = false, initialFile = null }) {
  const [type,setType]=useState(""), [role,setRole]=useState("");
  const [id,setId]=useState(""), [setup,setSetup]=useState(true);
  const [question,setQuestion]=useState(""), [turns,setTurns]=useState([]);
  const [report,setReport]=useState(null), [starting,setStarting]=useState(false);
  const [error,setError]=useState(""), [checked,setChecked]=useState(false);
  const [endConfirm,setEndConfirm]=useState(false);
  const [restoring,setRestoring]=useState(()=>Boolean(sessionStorage.getItem("acevia-active-voice")));
  const [evaluating,setEvaluating]=useState(false);
  const [deadline,setDeadline]=useState(null), [remaining,setRemaining]=useState(null);
  const [packet,setPacket]=useState(null);
  const speechSupported=Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const busy=useRef(false), lastRequest=useRef(null), started=useRef(false);
  const voice=useVoiceConversation({onAnswer: answer=>submitAnswer(false,answer)});
  const mic=useMicrophone(voice.recording);
  const queueSpeech=(text,after=null,delay=300)=>setPacket({text,after,delay});
  useEffect(()=>{
    if(packet) voice.speak(packet.text,packet.after,packet.delay);
    // Each packet is a distinct turn, even when a question is repeated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[packet]);

  useEffect(()=>{
    const active=sessionStorage.getItem("acevia-active-voice");
    if(!active)return;
    const controller=new AbortController();
    started.current=true;
    fetch(API_URL+"/api/ai/voice-interview/"+encodeURIComponent(active),{
      headers:{Authorization:"Bearer "+getToken()},signal:controller.signal
    }).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.message || "Could not restore your interview.");return d;})
      .then(d=>{
        if(d.complete){sessionStorage.removeItem("acevia-active-voice");sessionStorage.setItem("reportSessionId",active);onNavigate?.("interview-report");return;}
        setId(active);setQuestion(d.question);setType(d.interviewType);setRole(d.role);
        setTurns(d.turns || []);setSetup(d.setup);setChecked(true);
        if(d.startedAt && d.duration)setDeadline(new Date(d.startedAt).getTime()+d.duration*60000);
        if(d.pending){lastRequest.current=d.pending;setError(d.evaluationStatus==="Evaluating" ? "Your report may still be processing. Retry submission to check its status." : "Your last response is saved. Retry submission to finish processing.");}
        else queueSpeech(d.question);
      }).catch(e=>{if(!controller.signal.aborted){setError(e.message);sessionStorage.removeItem("acevia-active-voice");started.current=false;}})
      .finally(()=>{if(!controller.signal.aborted)setRestoring(false);});
    return ()=>controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  async function startInterview(){
    setError("");setStarting(true);
    try {
      const configuration=configured ? JSON.parse(sessionStorage.getItem("acevia-interview-config") || "null") : undefined;
      let startRequestId=sessionStorage.getItem("acevia-voice-start-request");
      if(!startRequestId){startRequestId=crypto.randomUUID();sessionStorage.setItem("acevia-voice-start-request",startRequestId);}
      const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
      let body;
      if(initialFile){body=new FormData();body.append("configuration",JSON.stringify(configuration));body.append("resume",initialFile);body.append("startRequestId",startRequestId);body.append("timeZone",timeZone);}
      else body=JSON.stringify({configuration,startRequestId,timeZone});
      const r=await fetch(API_URL+"/api/ai/voice-interview/start",{method:"POST",
        headers:{...(!initialFile?{"Content-Type":"application/json"}:{}),Authorization:"Bearer "+getToken()},body});
      const d=await r.json();if(!r.ok)throw Error(d.message || "Could not start the interview.");
      sessionStorage.removeItem("acevia-voice-start-request");
      sessionStorage.setItem("acevia-active-voice",d.interviewId);
      setId(d.interviewId);setQuestion(d.question);setSetup(d.setup);
      setType(d.interviewType);setRole(d.role);
      if(d.startedAt && d.duration)setDeadline(new Date(d.startedAt).getTime()+d.duration*60000);
      queueSpeech(d.question);
    } catch(e){setError(e.message);} finally{setStarting(false);}
  }
  useEffect(()=>{
    if(checked && !started.current){started.current=true;startInterview();}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[checked]);

  async function submitAnswer(finishEarly=false, spokenAnswer=""){
    if(busy.current || !id)return;
    const request={answer:spokenAnswer || (finishEarly ? "No response provided." : ""),question,finishEarly};
    if(!request.answer)return;
    lastRequest.current=request;busy.current=true;voice.stop();setError("");
    if(finishEarly)setEvaluating(true);
    try{
      const r=await fetch(API_URL+"/api/ai/voice-interview/"+encodeURIComponent(id)+"/answer",{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+getToken()},body:JSON.stringify(request)});
      const d=await r.json();
      if(r.status===409){
        await reconcileSession(request);
        return;
      }
      if(!r.ok)throw Error(d.message || "Could not process your response.");
      if(d.savedTurn)setTurns(t=>[...t,{...d.savedTurn,feedback:d.feedback}]);
      voice.clearTranscript();lastRequest.current=null;
      if(d.complete){
        const finish=()=>{
          setReport(d.report);sessionStorage.removeItem("acevia-active-voice");
          sessionStorage.setItem("reportSessionId",id);onNavigate?.("interview-report");
        };
        queueSpeech(d.closingMessage || "Thank you for your time. Your practice report is ready.",finish);
      } else {
        setQuestion(d.question);setType(d.interviewType);setRole(d.role);setSetup(d.setup);
        queueSpeech(d.spokenResponse || [d.feedback,d.question].filter(Boolean).join(" "),null,d.listenDelay || 300);
      }
    } catch(e){setError(e.message);} finally{busy.current=false;setEvaluating(false);}
  }
  async function reconcileSession(request){
    // A previous request may have succeeded even if its response never reached us.
    for(let attempt=0;attempt<8;attempt++){
      const r=await fetch(API_URL+"/api/ai/voice-interview/"+encodeURIComponent(id),{
        headers:{Authorization:"Bearer "+getToken()},cache:"no-store"
      });
      const d=await r.json();
      if(!r.ok)throw Error(d.message || "Could not refresh your interview.");
      if(d.complete){
        lastRequest.current=null;voice.clearTranscript();
        sessionStorage.removeItem("acevia-active-voice");
        sessionStorage.setItem("reportSessionId",id);
        onNavigate?.("interview-report");
        return;
      }
      if(d.question && d.question!==request.question){
        lastRequest.current=null;voice.clearTranscript();
        setTurns(d.turns || []);setQuestion(d.question);setType(d.interviewType);
        setRole(d.role);setSetup(d.setup);setError("");queueSpeech(d.question);
        return;
      }
      if(d.evaluationStatus!=="Evaluating"){
        setError("Your response is saved for retry. Please retry submission.");
        return;
      }
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    setError("Your response is still being processed. Please retry to refresh its status.");
  }
  function retrySubmission(){
    const r=lastRequest.current;
    if(r)submitAnswer(Boolean(r.finishEarly),r.answer);
  }
  function reset(){
    voice.stop();voice.clearTranscript();
    sessionStorage.removeItem("acevia-active-voice");sessionStorage.removeItem("acevia-voice-start-request");
    setId("");setQuestion("");setTurns([]);setReport(null);setError("");
    setType("");setRole("");setSetup(true);setChecked(false);setDeadline(null);
    setPacket(null);started.current=false;
  }
  useEffect(()=>{
    if(!deadline)return;
    const update=()=>setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
    update();const timer=setInterval(update,1000);return ()=>clearInterval(timer);
  },[deadline]);
  useEffect(()=>{
    if(remaining===0 && id && !report && !busy.current && !lastRequest.current)submitAnswer(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[remaining]);

  return <main className="voice-interview-page">
    {!id && checked && <header className="voice-interview-hero"><div><p className="voice-eyebrow">YOUR AI INTERVIEWER</p><h1>Let’s talk through your next interview.</h1><p>Speak naturally. Your interviewer will adapt to your answers.</p></div></header>}
    {restoring && <p role="status">Restoring your interview…</p>}
    {evaluating && <section className="voice-conversation-loading" role="status"><h2>Preparing your interview report</h2></section>}
    {!restoring && !checked && !id && !report && <AudioCheck onStart={()=>setChecked(true)}
      onCancel={()=>onNavigate?.("interview-hub")} onText={()=>{
        if(configured){const config=JSON.parse(sessionStorage.getItem("acevia-interview-config") || "{}");
          sessionStorage.setItem("acevia-interview-config",JSON.stringify({...config,mode:"Text"}));onNavigate?.("text-interview");}
        else onNavigate?.("interview-setup");
      }}/>}
    {checked && !id && !report && <section className="voice-setup voice-conversation-loading" aria-live="polite">
      <span className="voice-loading-orb">✦</span><h2>{starting ? "Your interviewer is joining…" : "Getting your conversation ready…"}</h2>
      {error && <p className="voice-error" role="alert">{error} <button type="button" onClick={startInterview}>Try again</button></p>}
    </section>}
    {id && !report && <section className="voice-session">
      <div className="voice-session-top"><span>{setup ? "Getting to know your goal" : type+" · "+role}</span>
        <span>{remaining!=null ? Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0")+" remaining" : "Live practice"}</span></div>
      <div className="voice-participants">
        <div className={"voice-participant"+(voice.status==="Interviewer is speaking"?" is-speaking":voice.status.startsWith("Processing")?" is-thinking":"")}><ParticipantOrb active={voice.status==="Interviewer is speaking"}/><strong>AI interviewer</strong><small>Interviewer</small><span>{voice.status==="Interviewer is speaking"?"Speaking":voice.status.startsWith("Processing")?"Thinking":"Ready"}</span></div>
        <div className="voice-participant"><ParticipantOrb active={voice.recording} level={mic.level}/><strong>You</strong><small>Candidate</small><span>{voice.recording?"Listening":voice.paused?"Paused":"Waiting"}</span></div>
      </div>
      <div className="voice-session-controls">
        <button type="button" onClick={voice.paused?voice.resume:voice.pause}>{voice.paused?"▶ Resume":"Ⅱ Pause"}</button>
        <button type="button" disabled={voice.paused} onClick={voice.replay}>↻ Replay question</button>
        <button type="button" disabled={voice.paused} onClick={voice.pause}>◉ Mute mic</button>
        <button type="button" className="voice-end" onClick={()=>{voice.pause();setEndConfirm(true);}}>End interview</button>
      </div>
      <div className="voice-question-copy"><span>INTERVIEWER</span><h2>{question}</h2></div>
      <div className="voice-answer-box">
        <div className="voice-answer-heading"><strong>Your answer</strong><span>{voice.transcript.trim().split(/\s+/).filter(Boolean).length} words</span></div>
        {/recognition lost its network connection|recognition is unavailable|microphone access is blocked|No microphone was detected/i.test(voice.status) && !voice.recording ?
          <textarea className="voice-transcript-fallback" aria-label="Type your answer" placeholder="You can type your answer here while the microphone reconnects." value={voice.transcript} onChange={e=>voice.editTranscript(e.target.value)}/> :
          <div className={"voice-transcript-display"+(voice.transcript?"":" is-empty")} role="log" aria-live="polite">{voice.transcript || (voice.recording?"Listening for your answer…":"Your spoken answer will appear here automatically…")}</div>}
        <div className="voice-answer-actions"><span className="voice-speech-status">{voice.status}</span>
          {/microphone|recognition|microphone access/i.test(voice.status) && !voice.recording && !voice.paused &&
            <button type="button" onClick={voice.retryListening}>Retry microphone</button>}
          <button type="button" disabled={!voice.transcript.trim() || voice.paused} onClick={voice.finish}>Finish answer</button></div>
      </div>
      {!speechSupported && <p role="alert">Speech recognition is unavailable in this browser. Use a supported browser for voice interviews.</p>}
      {error && lastRequest.current && <p className="voice-speech-status">Your saved response is available. Retry it to continue or finish your report.</p>}
      {error && <p className="voice-error" role="alert">{error} <button type="button" onClick={retrySubmission}>Retry submission</button></p>}
    </section>}
      {report && <section className="voice-report">
        <div className="voice-report-header"><div><p className="voice-eyebrow">INTERVIEW COMPLETE</p><h2>Your practice report</h2><p>{type} interview · {role}</p></div><div className="voice-report-actions">{onNavigate && <button type="button" onClick={() => { if (id) sessionStorage.setItem("reportSessionId", id); onNavigate("interview-report"); }}>View saved report</button>}<button type="button" onClick={reset}>Start another interview</button></div></div>
        <div className="voice-score-hero"><div className="voice-overall-score"><strong>{report.scores?.overall ?? "—"}</strong><span>/100</span></div><div><span>OVERALL SCORE</span><p>{report.feedback}</p></div></div>
        <div className="voice-report-grid">{[
          ["Role knowledge", "roleKnowledge"],
          ["Communication", "communication"],
          ["Answer structure", "answerStructure"],
          ["Problem solving", "problemSolving"],
        ].map(([label, key]) => {
          const score = report.scores?.[key];
          return <article className="voice-report-skill" key={key}><div><strong>{label}</strong><span>{score === null || score === undefined ? "Not enough evidence" : score + "%"}</span></div><i><b style={{ width: (score ?? 0) + "%" }} /></i><p>{report.skillEvidence?.[key] || "Not enough interview evidence to assess this skill."}</p></article>;
        })}</div>
        <p className="voice-transcript-caveat">Scores use the recognized answer transcript. This browser feature does not measure voice tone, accent, or vocal confidence.</p>
        <div className="voice-report-columns"><article><h3>What went well</h3>{report.strengths?.length ? <ul>{report.strengths.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>Keep practising to build a stronger evidence base.</p>}</article><article><h3>Work on next</h3>{report.improvements?.length ? <ul>{report.improvements.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>No major gap was identified in this short round.</p>}</article></div>
        <article className="voice-next-steps"><h3>Your next practice steps</h3><ol>{(report.nextSteps || []).map((item, index) => <li key={index}>{item}</li>)}</ol></article>
        <div className="voice-answer-review"><h3>Answer-by-answer feedback</h3>{turns.map((turn, index) => <details key={index}><summary>Question {index + 1}: {turn.question}</summary><p className="voice-review-answer"><strong>Your answer:</strong> {turn.answer}</p><p>{report.answerFeedback?.find((item) => item.questionIndex === index)?.improvement || turn.feedback}</p></details>)}</div>
      </section>}
    {endConfirm && <div className="av-command-backdrop"><section className="av-command end-dialog" role="alertdialog" aria-modal="true" aria-label="End interview">
      <h2>End this interview?</h2><p>Your saved responses will be submitted for evaluation.</p>
      <div className="auth-actions"><button className="av-button" onClick={()=>{setEndConfirm(false);voice.resume();}}>Continue interview</button>
        <button className="av-button av-button-primary" onClick={()=>{setEndConfirm(false);submitAnswer(true);}}>End and submit</button></div>
    </section></div>}
  </main>;
}
