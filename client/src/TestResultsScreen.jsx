import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import "./TestResultsScreen.css";

export default function TestResultsScreen({results=[],error="",running=false,runtime="",onClose}) {
  const [selected,setSelected]=useState(0);
  const root=useRef(null),close=useRef(onClose);
  useEffect(()=>{close.current=onClose;},[onClose]);
  useEffect(()=>{
    const previous=document.activeElement;
    const el=root.current;
    el?.querySelector("button")?.focus();
    const key=e=>{
      if(e.key==="Escape"){e.preventDefault();close.current();return;}
      if(e.key==="Tab"){
        const items=[...el.querySelectorAll("button:not(:disabled),[tabindex='0']")];
        if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}
        else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus();}
      }
    };
    document.addEventListener("keydown",key,true);
    return()=>{document.removeEventListener("keydown",key,true);previous?.focus?.();};
  },[]);
  const item=results[selected]||results[0];
  const passed=results.filter(r=>r.accepted).length;
  return createPortal(<section className="test-results-screen" role="dialog" aria-modal="true" aria-label="Test results" ref={root}>
    <header><div><small>ACEVIA · CODE WORKSPACE</small><h2>Test results</h2></div>
      <button type="button" onClick={onClose}>← Back to editor</button></header>
    <main><div className="test-results-summary" role="status">
      <strong>{running?"Running tests…":error?"Run unavailable":results.length?(passed===results.length?"Accepted":"Tests failed"):"No results yet"}</strong>
      <span>{running?"Compiling and checking your solution.":error||`${passed}/${results.length} cases passed`}</span>
      {runtime&&<small>{runtime}</small>}
    </div>
    {!running&&results.length>0&&<><nav aria-label="Test cases">{results.map((r,i)=><button key={i} type="button" className={i===selected?"active":""} onClick={()=>setSelected(i)}>Case {i+1} {r.accepted?"✓":"×"}</button>)}</nav>
      {item&&<article><h3 className={item.accepted?"pass":"fail"}>{item.status|| (item.accepted?"Accepted":"Failed")}</h3>
        {item.runnerUnavailable?<p>Compiler unavailable. Please retry.</p>:<>
          <label>Expected output</label><pre>{item.expectedOutput||"(empty)"}</pre>
          <label>Your output</label><pre>{item.actualOutput||"(empty)"}</pre>
          {(item.compileOutput||item.stderr)&&<><label>Compiler / runtime message</label><pre className="test-error-text">{item.compileOutput||item.stderr}</pre></>}
        </>}
      </article>}</>}
    </main>
  </section>,document.body);
}
