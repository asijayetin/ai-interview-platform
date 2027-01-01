import { lazy, Suspense, useEffect, useRef, useState } from "react";
import BrandMark from "./BrandMark";
import AviVoiceInput from "./AviVoiceInput";
import AviIcon from "./AviIcons";
import { aviFetch, aviJson } from "./aviApi";
import { getToken } from "./authStorage";
import { pathFor, routeEntries } from "./workspaceRoutes";
import { navigationIntent } from "./aviNavigation";
import Companion, { AviAvatar } from "./AviCompanion";
import "./AviSupport.css";
const Support=lazy(()=>import("./HelpSupport"));
const AviMarkdown=lazy(()=>import("./AviMarkdown"));
const suggestions=["Help me prepare for my next interview.","Recommend coding questions for me.","How can I improve my resume?",
  "Create a preparation roadmap.","Explain my interview performance.","What can I do on Acevia?","Help me with aptitude.","How do I contact support?"];
const allowed=new Set(routeEntries.map(([id])=>id));
export default function AviSupport({page,disabled,loginSignal=0,restricted=false,navigationBlocked=false,onNavigate,supportMode,setSupportMode}) {
  const [open,setOpen]=useState(false),[expanded,setExpanded]=useState(true),[history,setHistory]=useState(false);
  const [messages,setMessages]=useState([]),[id,setId]=useState(null),[input,setInput]=useState("");
  const [state,setState]=useState("idle"),[error,setError]=useState(""),[last,setLast]=useState(null);
  const [list,setList]=useState([]),[historyError,setHistoryError]=useState(""),[rename,setRename]=useState(null);
  const [guestChats,setGuestChats]=useState([]);
  const [retryRegenerate,setRetryRegenerate]=useState(false);
  const [atBottom,setAtBottom]=useState(true),[prefill,setPrefill]=useState(null),[copied,setCopied]=useState(-1);
  const controller=useRef(null), scroll=useRef(null), composer=useRef(null), launcher=useRef(null), bottom=useRef(true);
  const welcomedLogin=useRef(0);
  useEffect(()=>{
    if (!loginSignal || welcomedLogin.current === loginSignal || !getToken() || disabled || supportMode) return;
    const timer=setTimeout(()=>{
      welcomedLogin.current=loginSignal;
      setExpanded(true);
      setOpen(true);
    },0);
    return ()=>clearTimeout(timer);
  },[loginSignal,disabled,supportMode]);
  const close=()=>{controller.current?.abort();setOpen(false);setHistory(false);setState("idle");};
  useEffect(()=>{
    if(!disabled)return;
    controller.current?.abort();
    const timer=setTimeout(()=>{setOpen(false);setState("idle");},0);
    return ()=>clearTimeout(timer);
  },[disabled]);
  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{
    if(!restricted)return;
    controller.current?.abort();
    controller.current=null;
    const timer=setTimeout(()=>{
      setState("idle");setError("");setHistory(false);setMessages([]);setLast(null);setInput("");
    },0);
    return ()=>clearTimeout(timer);
  },[restricted]);
  useEffect(()=>{if(bottom.current && scroll.current) scroll.current.scrollTop=scroll.current.scrollHeight;},[messages,state,open,history]);
  useEffect(()=>{
    if(!open || supportMode) return;
    const key=e=>{if(e.key==="Escape"){close();launcher.current?.focus();}};
    document.addEventListener("keydown",key);return ()=>document.removeEventListener("keydown",key);
  },[open,supportMode]);
  const newChat=()=>{controller.current?.abort();controller.current=null;setState("idle");setMessages([]);setId(null);setHistory(false);setError("");setLast(null);bottom.current=true;setAtBottom(true);};
  const showSupport=(mode="home",data=null)=>{setPrefill(data);setSupportMode(mode);};
  const ask=async(question=input,regenerate=false,retry=false)=>{
    const q=question.trim();
    if(!q || q.length>3000 || controller.current) return;
    // Navigation is available even during a session. It never provides a solution.
    const destination=!regenerate && !retry ? navigationIntent(q,messages) : null;
    if(destination && allowed.has(destination) && pathFor(destination)) {
      setInput("");
      if(navigationBlocked) {
        setError("");
        setMessages(current=>[...current,{role:"user",content:q},{role:"assistant",content:"Please finish or exit your active assessment first. Then I can open that page for you."}]);
        return;
      }
      navigate(destination);
      return;
    }
    if(restricted) {
      setInput("");setHistory(false);setError("");setState("idle");
      setMessages(current=>[...current,{role:"user",content:q},{role:"assistant",content:"Your assessment is in progress. I can’t help solve questions during an active assessment. Finish or exit the session, then ask me for explanations and practice guidance."}]);
      return;
    }
    const ctrl=new AbortController();controller.current=ctrl;
    setRetryRegenerate(regenerate);
    const previous=(regenerate || retry)?messages.slice(0,messages.findLastIndex(m=>m.role==="user")):messages;
    const base=[...previous,{role:"user",content:q,createdAt:new Date().toISOString()}];
    setMessages([...base,{role:"assistant",content:""}]);setInput("");setError("");setHistory(false);setState("thinking");
    setLast(q);bottom.current=true;setAtBottom(true);
    try {
      const res=await aviFetch("/chat",{method:"POST",signal:ctrl.signal,body:JSON.stringify({
        message:q,page,conversationId:getToken()?id:undefined,regenerate,history:getToken()?undefined:(regenerate?messages:previous).map(({role,content})=>({role,content}))
      })});
      const reader=res.body.getReader(), decoder=new TextDecoder();let buffer="",answer="",doneEvent=false;
      const handle=line=>{
        if(!line.trim())return;
        const event=JSON.parse(line);
        if(event.type==="text"){answer+=event.text;setState("responding");setMessages([...base,{role:"assistant",content:answer}]);}
        if(event.type==="error") throw Error(event.message);
        if(event.type==="done"){doneEvent=true;if(event.id)setId(event.id);
          const completed=[...base,{role:"assistant",content:answer,actions:event.actions,support:event.support}];
          setMessages(completed);
          if(!getToken()) {
            const guestId=id || crypto.randomUUID();
            setId(guestId);
            setGuestChats(current=>[{_id:guestId,title:q.slice(0,80),messages:completed},...current.filter(c=>c._id!==guestId)].slice(0,30));
          }
        }
      };
      while(true){const r=await reader.read();buffer+=decoder.decode(r.value || new Uint8Array(),{stream:!r.done});
        const lines=buffer.split("\n");buffer=lines.pop();for(const line of lines)handle(line);
        if(r.done){if(buffer.trim())handle(buffer);break;}}
      if(!doneEvent) throw Error("The response was interrupted. Please retry.");
    } catch(e) {
      if(controller.current!==ctrl)return;
      if(e.name!=="AbortError"){setError(e.message);setState("error");}
      setMessages(current=>current.at(-1)?.role==="assistant" && !current.at(-1).content?current.slice(0,-1):current);
    } finally {if(controller.current===ctrl){controller.current=null;setState(s=>s==="error"?s:"idle");}}
  };
  const retryLast=()=>ask(last,retryRegenerate,true);
  const showHistory=async()=>{
    setHistory(true);setHistoryError("");
    if(!getToken()){setList(guestChats);return;}
    try{setList(await aviJson("/conversations"));}catch(e){setHistoryError(e.message);}
  };
  const loadChat=async c=>{
    if(controller.current)return;
    if(!getToken()){setId(c._id);setMessages(c.messages);setLast(c.messages.findLast(m=>m.role==="user")?.content || null);setHistory(false);setError("");bottom.current=true;return;}
    try{const data=await aviJson("/conversations/"+c._id);setId(data._id);setMessages(data.messages);
      setLast(data.messages.findLast(m=>m.role==="user")?.content || null);setHistory(false);setError("");bottom.current=true;}
    catch(e){setHistoryError(e.message);}
  };
  const manage=async(action,c)=>{
    setHistoryError("");
    if(!getToken()){
      if(action==="rename"){setGuestChats(current=>current.map(x=>x._id===c._id?{...x,title:rename.value}:x));setRename(null);}
      else {setGuestChats(current=>c?current.filter(x=>x._id!==c._id):[]);if(!c || c._id===id)newChat();}
      setHistory(true);
      setList(current=>action==="rename"?current.map(x=>x._id===c._id?{...x,title:rename.value}:x):c?current.filter(x=>x._id!==c._id):[]);
      return;
    }
    try{
      if(action==="rename"){await aviJson("/conversations/"+c._id,{method:"PATCH",body:JSON.stringify({title:rename.value})});setRename(null);}
      else {await aviJson("/conversations"+(c?"/"+c._id:""),{method:"DELETE"});if(!c || c._id===id)newChat();}
      await showHistory();
    }catch(e){setHistoryError(e.message);}
  };
  const navigate=destination=>{
    if(!allowed.has(destination) || !pathFor(destination))return;
    close();onNavigate(destination);
  };
  const copy=async (content,i)=>{try{await navigator.clipboard.writeText(content);setCopied(i);}catch{setError("Could not copy response.");}};
  const busy=state==="thinking" || state==="responding";
  return <>
    {!disabled && !supportMode && <button ref={launcher} className="avi-launcher" title="Ask Avi" aria-label="Ask Avi" aria-expanded={open}
      onClick={()=>{if(open)close();else {setExpanded(true);setOpen(true);setState("welcome");setTimeout(()=>setState(s=>s==="welcome"?"idle":s),900);}}}>
      <span className="avi-launch-orbit"/><BrandMark/>
    </button>}
    {open && !disabled && !supportMode && <div className={"avi-chat "+(expanded?"avi-expanded":"")} role="region" aria-label="Avi assistant">
      {expanded && <Companion state={state} onQuestion={q=>ask(q)} onSupport={()=>showSupport()}/>}
      <section className="avi-chat-main">
        <header className="avi-chat-head"><span className="avi-logo-tile"><BrandMark/></span>
          <div className="avi-chat-title"><strong>Avi</strong><small>Your Acevia AI assistant</small></div>
          <div className="avi-head-actions">
            <button className="avi-icon-btn" title="New chat" aria-label="New chat" onClick={newChat}><AviIcon name="plus"/></button>
            <button className="avi-icon-btn" title="Conversation history" aria-label="Conversation history" onClick={history?()=>setHistory(false):showHistory}><AviIcon name="history"/></button>
            <button className="avi-icon-btn avi-expand-btn" title={expanded?"Compact view":"Expand"} aria-label={expanded?"Compact view":"Expand"} onClick={()=>setExpanded(!expanded)}><AviIcon name="expand"/></button>
            <button className="avi-icon-btn" title="Minimize" aria-label="Minimize" onClick={close}><AviIcon name="minus"/></button>
            <button className="avi-icon-btn" title="Close Avi" aria-label="Close Avi" onClick={()=>{close();launcher.current?.focus();}}><AviIcon name="close"/></button>
          </div>
        </header>
        {expanded && <div className="avi-mobile-avatar"><AviAvatar state={state}/><span>Meet <strong>Avi</strong></span></div>}
        <div className="avi-chat-scroll" ref={scroll} onScroll={e=>{const n=e.currentTarget;const b=n.scrollHeight-n.scrollTop-n.clientHeight<70;bottom.current=b;setAtBottom(b);}}>
          {history ? <div className="avi-history"><h3>Conversation history</h3>
            {!getToken() && <p>Guest conversations are available until you leave or reload this session.</p>}
            <>
              {historyError && <p role="alert">{historyError}</p>}
              {list.map(c=><div className="avi-history-row" key={c._id}>
                {rename!==null && rename.id===c._id?<><input aria-label="Conversation name" maxLength={100} value={rename.value} onChange={e=>setRename({...rename,value:e.target.value})}/>
                  <button onClick={()=>manage("rename",{_id:c._id})}>Save</button><button onClick={()=>setRename(null)}>Cancel</button></>:
                <><button onClick={()=>loadChat(c)}>{c.title}</button><button title="Rename" aria-label="Rename" onClick={()=>setRename({id:c._id,value:c.title})}><AviIcon name="edit"/></button>
                  <button title="Delete" aria-label="Delete" onClick={()=>manage("delete",c)}><AviIcon name="trash"/></button></>}
              </div>)}
              {!list.length && <p>No saved conversations yet.</p>}
              {!!list.length && <button className="avi-text-btn" onClick={()=>manage("delete",null)}>Clear all history</button>}
            </>
          </div> : restricted && !messages.length ? <div className="avi-welcome">
            <span className="avi-welcome-logo"><BrandMark/></span><h2>Assessment in progress</h2>
            <p>I’m here if you need a reminder. Solution guidance is available after you finish or exit your current session.</p>
          </div> : !messages.length ? <div className="avi-welcome">
            <span className="avi-welcome-logo"><BrandMark/></span><h2>Hey, I'm Avi!</h2>
            <p>From your first practice session to your dream interview, I'm here to help.</p>
            <div className="avi-suggestions">{suggestions.map(q=><button key={q} onClick={()=>ask(q)}>{q}<AviIcon name="arrow" size={15}/></button>)}</div>
          </div> : <div className="avi-messages">{messages.map((m,i)=><div className={"avi-message "+m.role} key={i}>
            {m.role==="assistant" && <span className="avi-message-logo"><BrandMark/></span>}
            <div className="avi-message-content">{m.content?<Suspense fallback={<p>{m.content}</p>}><AviMarkdown text={m.content}/></Suspense>:<span className="avi-thinking" aria-label="Avi is thinking"><i/><i/><i/></span>}
              {m.role==="assistant" && m.content && !busy && <div className="avi-message-tools">
                <button onClick={()=>copy(m.content,i)} title="Copy response">{copied===i?"Copied":"Copy"}</button>
                {i===messages.length-1 && last && <button onClick={()=>ask(last,true)}>Regenerate</button>}
              </div>}
              {m.actions?.filter(a=>allowed.has(a.id)).map(a=><button className="avi-action-link" key={a.id} onClick={()=>navigate(a.id)}>Open {a.label} →</button>)}
              {m.support && <div className="avi-support-links"><button onClick={()=>showSupport()}>Help & Support</button>
                <button onClick={()=>showSupport("form",{subject:"Issue with Acevia",suggested:messages.filter(x=>x.role==="user").at(-1)?.content || ""})}>Report an issue</button></div>}
            </div></div>)}</div>}
          {error && <div className="avi-alert" role="alert">{error} {last && <button onClick={retryLast}>Retry</button>}</div>}
        </div>
        {!atBottom && !history && <button className="avi-latest" onClick={()=>{scroll.current.scrollTop=scroll.current.scrollHeight;bottom.current=true;setAtBottom(true);}}>↓ Scroll to latest</button>}
        {!history && <form className="avi-composer" onSubmit={e=>{e.preventDefault();ask();}}>
          <textarea ref={composer} placeholder="Ask Avi anything..." aria-label="Ask Avi anything" value={input} maxLength={3000} rows={1}
            onChange={e=>{setInput(e.target.value);e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,120)+"px";}}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();ask();}}}/>
          <AviVoiceInput disabled={disabled || busy || restricted || !open || Boolean(supportMode)} onTranscript={ask}/>
          {busy?<button type="button" className="avi-send" aria-label="Stop generating" title="Stop generating" onClick={()=>controller.current?.abort()}>■</button>:
            <button className="avi-send" aria-label="Send message" disabled={!input.trim()}><AviIcon name="send"/></button>}
        </form>}
        <footer className="avi-chat-foot">Intelligence by Acevia</footer>
      </section>
    </div>}
    {supportMode && <Suspense fallback={null}><Support key={supportMode} initialMode={supportMode} page={page} prefill={prefill}
      onClose={()=>{setSupportMode("");setPrefill(null);}} onAsk={()=>{setSupportMode("");setExpanded(true);setOpen(true);setState("welcome");setTimeout(()=>setState("idle"),900);}}/></Suspense>}
  </>;
}
