import {SmartSelect} from "./SelectionControls";
import { QUESTIONS } from "./dsaQuestions";
import DsaCertificateDialog from "./DsaCertificateDialog";
import { Award } from "lucide-react";
import { getToken } from "./authStorage";
import { getCachedDsaWorkspace, loadDsaWorkspace, watchDsaWorkspace } from "./dsaWorkspaceData";
import { useEffect, useMemo, useRef, useState } from "react";
import CodeEditor from "./CodeEditor";
import InlineTestResults from "./InlineTestResults";
import CustomTestPanel from "./CustomTestPanel";
import ProblemDetails from "./ProblemDetails";
import { TYPED_FUNCTIONS } from "./dsaJava";
import CodingWorkspace from "./CodingWorkspace";
import { buildJavaTemplate, isJavaDraftForQuestion, normalizeJavaDraftForQuestion } from "./dsaJava";
import { buildCppTemplate } from "./dsaCpp";
import { buildPythonTemplate } from "./dsaPython";
import { buildJavaScriptTemplate } from "./dsaJavaScript";
import { buildCsharpTemplate } from "./dsaCsharp";
import "./DSASheet.css";

const API_URL=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).trim().replace(/\/+$/,"").replace(/\/api$/i,"");
const LANGS={java:{label:"Java",ext:"java"},cpp:{label:"C++",ext:"cpp"},python:{label:"Python",ext:"py"},javascript:{label:"JavaScript",ext:"js"},csharp:{label:"C#",ext:"cs"}};

// Every listed exercise below has its own statement, examples, three judged
// cases, hint, approach and Java reference solution. A tick is saved only when
// all three cases pass in the hosted runner.
const TRACK_KEY="arenaDsaProgress:v3";
const accountKey=(accountId)=>accountId||"unresolved-account";
const getProgress=(language,accountId)=>{try{return JSON.parse(localStorage.getItem(`${TRACK_KEY}:${accountKey(accountId)}:${language||"java"}`)||"{}");}catch{return {};}};
const acceptedCodeKey=(language,id,accountId)=>`dsaAcceptedCode:${accountKey(accountId)}:${language}:${id}`;
const acceptedResultsKey=(language,id,accountId)=>`dsaAcceptedResults:${accountKey(accountId)}:${language}:${id}`;

function DSASheet({onNavigate,onProblemActiveChange}){

 const [lastDiagnostic,setLastDiagnostic]=useState("");
 const [certificateOpen,setCertificateOpen]=useState(false);
 const [access,setAccess]=useState(()=>getCachedDsaWorkspace()),[topic,setTopic]=useState("All topics"),[difficulty,setDifficulty]=useState("All levels"),[query,setQuery]=useState(""),[selectedId,setSelectedId]=useState(()=>sessionStorage.getItem("acevia-dsa-target")||QUESTIONS[0].id),[problemOpen,setProblemOpen]=useState(()=>Boolean(sessionStorage.getItem("acevia-dsa-target"))),[panel,setPanel]=useState(""),[progress,setProgress]=useState(()=>{const d=getCachedDsaWorkspace();return d?getProgress(d.studyPlanLanguage,d.accountId):{};}),[language,setLanguage]=useState(()=>getCachedDsaWorkspace()?.studyPlanLanguage||""),[languageReady,setLanguageReady]=useState(()=>Boolean(getCachedDsaWorkspace())),[accountId,setAccountId]=useState(()=>getCachedDsaWorkspace()?.accountId||""),[studentName,setStudentName]=useState(()=>getCachedDsaWorkspace()?.studentName||""),[code,setCode]=useState(""),[runnerReady,setRunnerReady]=useState(false),[runnerMessage,setRunnerMessage]=useState(""),[running,setRunning]=useState(false),[results,setResults]=useState([]),[error,setError]=useState(""),[runtime,setRuntime]=useState("");
 useEffect(()=>{sessionStorage.removeItem("acevia-dsa-target");},[]);
 useEffect(()=>{
   onProblemActiveChange?.(problemOpen);
   return ()=>onProblemActiveChange?.(false);
 },[problemOpen,onProblemActiveChange]);
 const question=QUESTIONS.find(q=>q.id===selectedId)||QUESTIONS[0];
 const currentRun=useRef(null);
 const [customInput,setCustomInput]=useState(""),[customOutput,setCustomOutput]=useState(""),[customRunning,setCustomRunning]=useState(false);
 const runCustom=async()=>{
   setCustomRunning(true);setCustomOutput("");
   try{
     const r=await fetch(`${API_URL}/api/code/run`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${getToken()}`},body:JSON.stringify({language,code,stdin:customInput})});
     const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||"Could not run code.");
     setCustomOutput([d.compileOutput,d.stdout,d.stderr].filter(Boolean).join("\n")||"Program finished with no output.");
   }catch(e){setCustomOutput(e.message);}finally{setCustomRunning(false);}
 };
 useEffect(()=>{currentRun.current={id:question.id,language,code};},[question.id,language,code]);
 useEffect(()=>{if(problemOpen)window.scrollTo({top:0,behavior:"instant"});},[problemOpen]);
 const topicNames=["All topics",...new Set(QUESTIONS.map(q=>q.topic))];
 const filtered=useMemo(()=>QUESTIONS.filter(q=>(topic==="All topics"||q.topic===topic)&&(difficulty==="All levels"||q.difficulty===difficulty)&&(!query||q.title.toLowerCase().includes(query.toLowerCase()))),[topic,difficulty,query]);
  const doneCount=QUESTIONS.filter(item=>progress[item.id]).length; const sheetIsComplete=doneCount===QUESTIONS.length; const testsAccepted=results.length===3&&results.every(result=>result.accepted); const submitQuestion=()=>{if(!testsAccepted)return;const currentIndex=QUESTIONS.indexOf(question);setPanel("");setResults([]);if(currentIndex===QUESTIONS.length-1){setProblemOpen(false);}else{setSelectedId(QUESTIONS[currentIndex+1].id);setProblemOpen(true);}};
 // These effects synchronize the browser-local workspace and server-owned access.
 /* eslint-disable react-hooks/set-state-in-effect */
 useEffect(()=>{if(!languageReady||!language)return;const token=getToken();fetch(`${API_URL}/api/code/runtimes`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{const runtime=d.languages?.find(item=>item.id===language);setRunnerReady(Boolean(d.configured&&runtime?.available));setRunnerMessage(d.message||(runtime&&!runtime.available?`${LANGS[language]?.label||language} compiler is currently unavailable.`:""));}).catch(()=>{setRunnerReady(false);setRunnerMessage("Compiler is temporarily unavailable.");});},[language,languageReady]);
 useEffect(()=>{
   let active=true;
   loadDsaWorkspace().then(data=>{
     if(!active)return;
     setAccess(data);
     setAccountId(data.accountId||"");
     setStudentName(data.studentName||"");
     setLanguage(data.studyPlanLanguage||"");
     setProgress(getProgress(data.studyPlanLanguage,data.accountId));
   }).catch(()=>{
     if(active){setAccess({isActive:false,error:true});setLanguage("");setAccountId("");}
   }).finally(()=>{if(active)setLanguageReady(true);});
   return ()=>{active=false;};
 },[]);
 useEffect(()=>watchDsaWorkspace(data=>{
   setAccess(data);
   setAccountId(data.accountId||"");
   setStudentName(data.studentName||"");
   setLanguage(data.studyPlanLanguage||"");
   setProgress(getProgress(data.studyPlanLanguage,data.accountId));
   setLanguageReady(true);
   if(!data.isActive&&!data.isPaymentAdmin || !data.studyPlanLanguage) setProblemOpen(false);
 }),[]);
 useEffect(()=>{if(!languageReady||!language||!accountId)return;const key=`dsaFunctionCode:${accountKey(accountId)}:${language}:${question.id}`;const saved=localStorage.getItem(key);let nextCode="";if(language==="java"){const normalized=saved?normalizeJavaDraftForQuestion(question,saved):"";if(normalized&&isJavaDraftForQuestion(question,normalized)){nextCode=normalized;if(normalized!==saved)localStorage.setItem(key,normalized);}else nextCode=buildJavaTemplate(question);}else if(language==="cpp")nextCode=saved||buildCppTemplate(question);else if(language==="python")nextCode=saved||buildPythonTemplate(question);else if(language==="javascript")nextCode=saved||buildJavaScriptTemplate(question);else if(language==="csharp")nextCode=saved||buildCsharpTemplate(question);setCode(nextCode);setProgress(getProgress(language,accountId));try{const acceptedCode=localStorage.getItem(acceptedCodeKey(language,question.id,accountId));const priorResults=JSON.parse(localStorage.getItem(acceptedResultsKey(language,question.id,accountId))||"[]");setResults(acceptedCode===nextCode?priorResults:[]);}catch{setResults([]);}setError("");setLastDiagnostic("");setCustomInput("");setCustomOutput("");},[question,language,languageReady,accountId]);
 /* eslint-enable react-hooks/set-state-in-effect */
 useEffect(()=>{if(!sheetIsComplete||!accountId||!language)return;const certificateKey=`dsaCertificateDate:${accountKey(accountId)}:${language}`;if(!localStorage.getItem(certificateKey))localStorage.setItem(certificateKey,new Date().toISOString());},[sheetIsComplete,accountId,language]);
 const updateCode=(nextCode)=>{setCode(nextCode);localStorage.setItem(`dsaFunctionCode:${accountKey(accountId)}:${language}:${question.id}`,nextCode);if(localStorage.getItem(acceptedCodeKey(language,question.id,accountId))!==nextCode){const nextProgress={...getProgress(language,accountId)};delete nextProgress[question.id];setProgress(nextProgress);localStorage.setItem(`${TRACK_KEY}:${accountKey(accountId)}:${language}`,JSON.stringify(nextProgress));localStorage.removeItem(acceptedCodeKey(language,question.id,accountId));localStorage.removeItem(acceptedResultsKey(language,question.id,accountId));}};
 const runTests=async()=>{const snapshot={id:question.id,language,code};setError("");setResults([]);if(!code.trim()){setError("Write your solution before running tests.");return;}setRunning(true);try{const r=await fetch(`${API_URL}/api/code/run-tests`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${getToken()}`},body:JSON.stringify({language,code,testCases:question.tests,submission:{source:"DSA Sheet",problemId:question.id,requestId:crypto.randomUUID()}})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||"Could not run test cases.");const current=currentRun.current;if(current.id!==snapshot.id||current.language!==snapshot.language)return;const nextResults=d.results||[];setResults(nextResults);setLastDiagnostic(nextResults.find(r=>r.compileOutput)?.compileOutput||"");setRuntime(d.runtime||"");const runnerAvailable=nextResults.some(item=>!item.runnerUnavailable);setRunnerReady(runnerAvailable);setRunnerMessage(runnerAvailable?"":"Compiler is temporarily unavailable. You can retry tests.");if(current.code===snapshot.code&&d.accepted&&d.passedCount===3){const next={...getProgress(language,accountId),[question.id]:true};setProgress(next);localStorage.setItem(`${TRACK_KEY}:${accountKey(accountId)}:${language}`,JSON.stringify(next));localStorage.setItem(acceptedCodeKey(language,question.id,accountId),code);localStorage.setItem(acceptedResultsKey(language,question.id,accountId),JSON.stringify(nextResults));if(QUESTIONS.every(item=>next[item.id])){const certificateKey=`dsaCertificateDate:${accountKey(accountId)}:${language}`;if(!localStorage.getItem(certificateKey))localStorage.setItem(certificateKey,new Date().toISOString());}} }catch(e){setError(e.message||"Could not reach compiler.");setRunnerMessage(e.message||"Compiler is temporarily unavailable. You can retry tests.");}finally{setRunning(false);}};
 if(access===null)return <main className="dsa-page"><section className="dsa-gate"><h1>Checking DSA Sheet access…</h1></section></main>;
 if(access.error)return <main className="dsa-page"><section className="dsa-gate"><h1>Could not load your DSA access</h1><p>Check your connection and try again.</p><button type="button" onClick={()=>{setAccess(null);loadDsaWorkspace().then(data=>{setAccess(data);setLanguage(data.studyPlanLanguage||"");setAccountId(data.accountId||"");setStudentName(data.studentName||"");setProgress(getProgress(data.studyPlanLanguage,data.accountId));setLanguageReady(true);}).catch(()=>setAccess({error:true}));}}>Retry →</button></section></main>;
 if(!access.isActive&&!access.isPaymentAdmin)return <main className="dsa-page"><section className="dsa-gate dsa-gate-premium"><span className="dsa-gate-mark" aria-hidden="true">⌘</span><p className="dsa-eyebrow">ACEVIA · CODING LIBRARY</p><h1>Unlock the DSA practice sheet</h1><p>Explore topic-wise problems, a coding workspace and language notes with Study Plan Plus.</p>
   <div className="dsa-gate-features"><span>✓ DSA problems</span><span>✓ Code & tests</span><span>✓ Language notes</span></div>
   <button onClick={()=>onNavigate?.("study-plan")}>Explore Study Plan →</button></section></main>;
 if(!languageReady)return <main className="dsa-page"><section className="dsa-gate"><h1>Loading your saved language…</h1></section></main>;
 if(!language)return <main className="dsa-page"><section className="dsa-gate"><span>⌘</span><p className="dsa-eyebrow">CHOOSE YOUR LANGUAGE</p><h1>Set up your Study Plan first</h1><p>Choose your programming language in Study Plan before opening the DSA practice sheet.</p><button onClick={()=>onNavigate?.("study-plan")}>Choose language →</button></section></main>;
 if(!LANGS[language])return <main className="dsa-page"><section className="dsa-gate"><span>⌘</span><p className="dsa-eyebrow">LANGUAGE VERSIONS</p><h1>That DSA language version is not ready yet</h1><p>Choose Java, C++, Python, JavaScript or C# in your Study Plan.</p><button onClick={()=>onNavigate?.("study-plan")}>Back to Study Plan →</button></section></main>;
 if(problemOpen) return <main className="dsa-page"><CodingWorkspace
 toolbar={<><div className="cw-toolbar-title"><div className="dsa-open-toolbar"><button onClick={()=>setProblemOpen(false)}>← All questions</button><div><span>Problem {QUESTIONS.indexOf(question)+1} of {QUESTIONS.length}</span><button disabled={QUESTIONS.indexOf(question)===0} onClick={()=>{setSelectedId(QUESTIONS[QUESTIONS.indexOf(question)-1].id);setPanel("");}}>← Previous</button><button disabled={QUESTIONS.indexOf(question)===QUESTIONS.length-1} onClick={()=>{setSelectedId(QUESTIONS[QUESTIONS.indexOf(question)+1].id);setPanel("");}}>Next →</button></div></div></div><div className="dsa-editor-toolbar"><label className="dsa-language-static">Language <strong>{LANGS[language].label}</strong><small>Fixed to your Study Plan</small></label><div className="dsa-run-actions"><button onClick={runTests} disabled={running}>{running?<><span className="run-test-spinner" aria-hidden="true"/> Running tests…</>:"▶ Run 3 tests"}</button>{testsAccepted&&<button type="button" className="dsa-submit-next" onClick={submitQuestion}>{QUESTIONS.indexOf(question)===QUESTIONS.length-1?"Finish sheet":"Submit & Next →"}</button>}</div></div></>}
 description={<section className="dsa-problem-pane"><ProblemDetails key={question.id} problem={question} number={QUESTIONS.indexOf(question)+1} signature={question.typed?.signature || TYPED_FUNCTIONS[question.id]?.signature}/> <div className="dsa-help-row"><button onClick={()=>setPanel(panel==="hint"?"":"hint")}>💡 {panel==="hint"?"Hide hint":"Hint"}</button><button onClick={()=>setPanel(panel==="approach"?"":"approach")}>▤ {panel==="approach"?"Hide approach":"Approach"}</button>{language==="java"&&<button onClick={()=>setPanel(panel==="solution"?"":"solution")}>⌘ {panel==="solution"?"Hide answer":"Answer"}</button>}</div>{panel&&<div className="dsa-approach"><strong>{panel==="hint"?"Hint":panel==="solution"?"Reference solution · Java":"Suggested approach"}</strong><p>{panel==="hint"?question.hint:panel==="approach"?question.approach:"Readable Java function and any helper methods for this exact problem."}</p>{panel==="solution"&&<pre>{buildJavaTemplate(question,{answer:true})}</pre>}</div>}</section>}
 editor={<div className="dsa-workspace-card"><div className="dsa-editor-title"><span className="dsa-live-dot"/>{question.title.replace(/[^a-z0-9]/gi,"")}.{LANGS[language].ext}<small>{runnerReady?(runtime||"Online compiler ready"):runnerMessage||"Connecting compiler…"}</small><small className="dsa-lock-label">{language==="java"?"Class fields, function body & helpers editable · runner locked":"Function body + helpers editable · runner locked"}</small></div><CodeEditor diagnostic={lastDiagnostic} key={`${question.id}:${language}`} language={language} value={code} onChange={updateCode} onRun={runTests} ariaLabel={`${LANGS[language].label} function editor`} className="dsa-code-editor" lockOutsideSolution/></div>}
 results={<><CustomTestPanel cases={question.tests} input={customInput} onInput={setCustomInput} output={customOutput} running={customRunning} onRun={runCustom}/><InlineTestResults results={results} error={error} running={running} runtime={runtime}/></>}
 /></main>;
 return <main className="dsa-page"><header className="dsa-hero"><div><p className="dsa-eyebrow">INTERVIEW PRACTICE · DSA SHEET</p><h1>Practise DSA, one problem at a time.</h1><p>Choose a problem to open its own {LANGS[language].label} function workspace. The test runner is locked; write the solution and any helper methods.</p></div><div className="dsa-progress-card"><span>ACCEPTED · {LANGS[language].label.toUpperCase()}</span><strong>{doneCount}<small> / {QUESTIONS.length}</small></strong><div><i style={{width:`${doneCount/QUESTIONS.length*100}%`}}/></div><small>Tick appears only after all 3 tests pass</small></div></header>
 <section className="dsa-certificate-link"><div><Award size={22}/><span><strong>Completion certificate</strong><small>{sheetIsComplete?"Your personalized certificate is ready.":"Preview the certificate you can earn by completing the DSA sheet."}</small></span></div>
 <button type="button" onClick={()=>setCertificateOpen(true)}><Award size={17}/> {sheetIsComplete?"View certificate":"Preview certificate"}</button></section>
 {certificateOpen&&<DsaCertificateDialog onClose={()=>setCertificateOpen(false)} complete={sheetIsComplete} studentName={studentName} language={language} doneCount={doneCount} completedOn={localStorage.getItem(`dsaCertificateDate:${accountKey(accountId)}:${language}`)}/>}
 {<div className="dsa-layout"><aside className="dsa-topics"><p className="dsa-eyebrow">TOPICS</p>{topicNames.map(t=><button key={t} className={topic===t?"is-active":""} onClick={()=>setTopic(t)}>{t}<span>{t==="All topics"?QUESTIONS.length:QUESTIONS.filter(q=>q.topic===t).length}</span></button>)}</aside>
 <section className="dsa-list-panel"><div className="dsa-list-heading"><div><h2>{topic}</h2><p>{filtered.length} curated questions · progress is saved separately for this account in this browser</p></div><div className="dsa-filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search problems" aria-label="Search DSA problems"/><SmartSelect value={difficulty} onChange={e=>setDifficulty(e.target.value)} aria-label="Difficulty"><option>All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></SmartSelect></div></div><div className="dsa-question-list">{filtered.map(q=><button key={q.id} className={`dsa-question-row${q.id===question.id?" is-selected":""}`} onClick={()=>{setSelectedId(q.id);setPanel("");setProblemOpen(true);}}><span className="dsa-number">{String(QUESTIONS.indexOf(q)+1).padStart(2,"0")}</span><span className="dsa-q-title"><strong>{q.title}</strong><small>{q.topic}</small></span><span className={`dsa-difficulty is-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span><span className={`dsa-done-mark${progress[q.id]?" is-done":""}`}>{progress[q.id]?"✓":"›"}</span></button>)}</div></section></div>}
 </main>;
}
export default DSASheet;
