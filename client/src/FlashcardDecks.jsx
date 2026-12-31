import {SmartSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { request, useWorkspace, WorkspaceStatus } from "./workspaceApi";
import { parseDeckImport } from "./deckImport";
import "./StudyLibrary.css";
import "./LearningWorkspace.css";
const empty={bookmarks:[],learned:[],recent:[],reviews:{},history:[]};
export default function FlashcardDecks() {
  const personal=useWorkspace("personal-decks");
  const legacy=useWorkspace("flashcards");
  const [progress,setProgress]=useState(empty),[facets,setFacets]=useState([]),[category,setCategory]=useState("");
  const [clock,setClock]=useState(()=>Date.now()),[cards,setCards]=useState([]),[index,setIndex]=useState(0),[flip,setFlip]=useState(false),[mode,setMode]=useState("all");
  const [error,setError]=useState(""),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
  const [editor,setEditor]=useState(null),[lastDeck,setLastDeck]=useState(()=>sessionStorage.getItem("acevia-last-deck")||"");
  const [importText,setImportText]=useState(""),[importError,setImportError]=useState("");
  useEffect(()=>{
    let live=true;
    Promise.all([request("/api/study-content/facets"),request("/api/study-content/progress")]).then(([f,p])=>{
      if(live){setFacets(f.facets);setProgress({...empty,...p.data});setReady(true);setError("");}
    }).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};
  },[retry]);
  useEffect(()=>{const t=setInterval(()=>setClock(Date.now()),60000);return ()=>clearInterval(t);},[]);
  const decks=facets.filter(f=>f.type==="Technical"||f.type==="HR"||f.type==="Communication"||f.type==="Aptitude"||f.type==="Reasoning"||f.type==="Verbal");
  const open=async (c,startIndex=0)=>{
    setCategory(c);setLastDeck(c);sessionStorage.setItem("acevia-last-deck",c);setCards([]);setIndex(startIndex);setFlip(false);setMode("all");
    try {let list=[],page=1,total=1;while(list.length<total){const d=await request("/api/study-content?category="+encodeURIComponent(c)+"&page="+page++);list.push(...d.items);total=d.total;if(!d.items.length)break;}setCards(list);}
    catch(e){setError(e.message);}
  };
  const save=async next=>{setBusy(true);try{await request("/api/study-content/progress",{method:"PUT",body:JSON.stringify({data:next})});setProgress(next);setError("");return true;}catch(e){setError(e.message);return false;}finally{setBusy(false);}};
  const custom=personal.data?.decks||[];
  const personalDeck=custom.find(d=>d.id===category);
  const source=personalDeck?personalDeck.cards.map(c=>({...c,title:c.question,answer:c.answer})):cards;
  const queue=source.filter(c=>mode==="due"?!progress.reviews?.[c.id]||progress.reviews[c.id].due<=clock:mode==="bookmarked"?progress.bookmarks.includes(c.id):true);
  const card=queue[index%Math.max(1,queue.length)];
  const rate=async (rating,time)=>{
    if(!card||busy)return;
    const old=progress.reviews?.[card.id]?.interval||0;
    const interval=rating==="Again"?0:rating==="Hard"?Math.max(1,Math.round(old*1.2)):rating==="Good"?Math.max(2,old*2):Math.max(4,old*3);
    const days=Math.min(365,interval);
    const next={...progress,lastSession:{deck:category,index:(index+1)%Math.max(1,queue.length)},reviews:{...progress.reviews,[card.id]:{interval:days,due:time+(days?days*86400000:600000)}},
      history:[{id:card.id,rating,time},...(progress.history||[])].slice(0,1000)};
    if(await save(next)){setFlip(false);if(mode!=="due")setIndex(i=>(i+1)%Math.max(1,queue.length));}
  };
  const move=delta=>{setIndex(i=>(i+delta+queue.length)%Math.max(1,queue.length));setFlip(false);};
  useEffect(()=>{
    if(!category||!card||editor)return;
    const key=e=>{if(["INPUT","TEXTAREA","SELECT","BUTTON"].includes(e.target.tagName))return;
      if(e.code==="Space"){e.preventDefault();setFlip(v=>!v);}if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1);};
    window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);
  });
  const saveDeck=async()=>{
    if(!editor.title.trim()||!editor.cards.length||editor.cards.some(c=>!c.question.trim()||!c.answer.trim()))return;
    const deck={...editor,id:editor.id||crypto.randomUUID(),cards:editor.cards.map(c=>({...c,id:c.id||"custom-"+crypto.randomUUID()}))};
    const next=custom.some(d=>d.id===deck.id)?custom.map(d=>d.id===deck.id?deck:d):[deck,...custom];
    if(await personal.save({...personal.data,decks:next}))setEditor(null);
  };
  const importCards=()=>{
    try{
      const imported=parseDeckImport(importText);
      if(!imported.length)throw Error("Add at least one question and answer.");
      if(editor.cards.length+imported.length>200)throw Error("A personal deck can contain up to 200 cards.");
      const existing=editor.cards.filter(c=>c.question.trim()||c.answer.trim());
      setEditor({...editor,cards:[...existing,...imported]});setImportText("");setImportError("");
    }catch(e){setImportError(e.message);}
  };
  const days=Array.from({length:7},(_,i)=>{const d=new Date(clock);d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return {d,count:(progress.history||[]).filter(h=>h.time>=+d&&h.time<+d+86400000).length};});
  let streak=0;for(let i=6;i>=0&&days[i].count;i--)streak++;
  const libraryCount=decks.reduce((s,f)=>s+f.count,0);
  const scheduledLibrary=Object.entries(progress.reviews||{}).filter(([id,r])=>!id.startsWith("custom-")&&r.due>clock).length;
  return <main className="fw-page learning-workspace"><p className="fw-kicker">ACEVIA / LEARNING</p><h1>Flashcard Studio</h1>
    <p className="fw-intro">Review by topic with spaced repetition and build your own decks.</p>
    {error&&<p role="alert" className="fw-status">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
    <div className="study-stats">{[["Library cards",libraryCount],["Reviewed",Object.keys(progress.reviews||{}).length],["Library due",Math.max(0,libraryCount-scheduledLibrary)],["Current streak",streak+" days"]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    <section className="learn-card"><h2>Revision this week</h2><div className="revision-days">{days.map(({d,count})=><div key={+d} title={count+" reviews"}><b style={{opacity:count?1:.25}}>{count}</b><small>{d.toLocaleDateString(undefined,{weekday:"short"})}</small></div>)}</div></section>
    {category?<section className="learn-card"><div className="study-actions"><button className="fw-button" onClick={()=>{setCategory("");setCards([]);}}>← Deck library</button><strong>{personalDeck?.title||category}</strong>
      <SmartSelect aria-label="Review mode" value={mode} onChange={e=>{setMode(e.target.value);setIndex(0);setFlip(false);}}>{[["all","All cards"],["due","Due now"],["bookmarked","Bookmarks"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</SmartSelect></div>
      {card?<><p>{index%queue.length+1} / {queue.length} · {card.difficulty||"Personal"}</p>
      <button className="flashcard-face" onClick={()=>setFlip(v=>!v)}><small>{flip?"Answer":"Question"} · Space to flip</small><strong>{flip?card.answer:card.title}</strong></button>
      <div className="study-actions"><button className="fw-button" onClick={()=>move(-1)}>← Previous</button><button className="fw-button" onClick={()=>move(1)}>Next →</button>
      <button className="fw-button" disabled={busy||!ready} onClick={()=>save({...progress,bookmarks:progress.bookmarks.includes(card.id)?progress.bookmarks.filter(x=>x!==card.id):[...progress.bookmarks,card.id]})}>{progress.bookmarks.includes(card.id)?"Bookmarked":"Bookmark"}</button>
      <button className="fw-button" onClick={()=>{setCards(c=>{const a=c.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;});setIndex(0);setFlip(false);}}>Shuffle</button></div>
      {flip&&<div className="study-actions">{["Again","Hard","Good","Easy"].map(r=><button className="fw-button" key={r} disabled={busy} onClick={()=>rate(r,Date.now())}>{r}</button>)}</div>}</>:<p>{cards.length||personalDeck?"No cards in this view.":"Loading deck…"}</p>}</section>:
      <><div className="study-actions"><h2>Deck library</h2><button className="fw-primary" disabled={!personal.data} onClick={()=>setEditor({title:"",cards:[{question:"",answer:""}]})}>+ Create deck</button></div>
      <WorkspaceStatus workspace={personal}/>
      {!personal.data?.legacyImported&&!!legacy.data?.items?.length&&<button className="fw-button" disabled={personal.busy||!personal.data} onClick={async()=>{const imported={id:crypto.randomUUID(),title:"Imported flashcards",cards:legacy.data.items.filter(c=>c.Question&&c.Answer).map(c=>({id:"custom-"+crypto.randomUUID(),question:c.Question,answer:c.Answer}))};if(imported.cards.length)await personal.save({...personal.data,legacyImported:true,decks:[imported,...custom]});}}>Import existing flashcards</button>}
      {(progress.lastSession?.deck||lastDeck)&&<button className="fw-button" onClick={()=>{
        const deck=progress.lastSession?.deck||lastDeck,position=progress.lastSession?.index||0;
        if(custom.some(d=>d.id===deck)){setCategory(deck);setIndex(position);setMode("all");setFlip(false);}else open(deck,position);
      }}>Continue last deck →</button>}
      <div className="learning-grid">{custom.map(d=><article className="learn-card" key={d.id}><small>Personal deck</small><h2>{d.title}</h2><p>{d.cards.length} cards</p>
      <button className="fw-button" onClick={()=>{setCategory(d.id);setLastDeck(d.id);sessionStorage.setItem("acevia-last-deck",d.id);setIndex(0);setFlip(false);setMode("all");}}>Start revision</button>
      <button className="fw-button" onClick={()=>setEditor(d)}>Edit</button>
      <button className="fw-button" onClick={()=>{if(window.confirm("Delete this deck?"))personal.save({...personal.data,decks:custom.filter(x=>x.id!==d.id)});}}>Delete</button></article>)}
      {Array.from(new Map(decks.map(d=>[d.category,d])).values()).map(d=><article className="learn-card" key={d.category}><small>{d.type} · {d.difficulty}</small><h2>{d.category}</h2>
        <p>{decks.filter(x=>x.category===d.category).reduce((s,x)=>s+x.count,0)} study cards</p><button className="fw-button" onClick={()=>open(d.category)}>Start revision →</button></article>)}</div></>}
    {editor&&<div className="workspace-overlay"><section className="learn-card workspace-dialog" role="dialog" aria-modal="true" aria-label="Edit deck">
      <h2>Personal deck</h2><label className="workspace-label">Deck title<input value={editor.title} onChange={e=>setEditor({...editor,title:e.target.value})}/></label>
      <details><summary>Import cards from CSV or TSV</summary>
        <p>Paste two columns, question and answer. An optional header is supported.</p>
        <label className="workspace-label">Card data<textarea value={importText} onChange={e=>setImportText(e.target.value)} placeholder={'Question,Answer\nWhat is a stack?,A last-in first-out collection'}/></label>
        {importError&&<p role="alert">{importError}</p>}
        <button className="fw-button" onClick={importCards}>Add imported cards</button>
      </details>
      {editor.cards.map((c,i)=><div className="workspace-fields" key={i}>{["question","answer"].map(k=><label key={k}>{k}<textarea value={c[k]} onChange={e=>setEditor({...editor,cards:editor.cards.map((x,n)=>n===i?{...x,[k]:e.target.value}:x)})}/></label>)}
        <button className="fw-button" onClick={()=>setEditor({...editor,cards:editor.cards.filter((_,n)=>n!==i)})}>Remove card</button></div>)}
      <div className="study-actions"><button className="fw-button" onClick={()=>setEditor({...editor,cards:[...editor.cards,{question:"",answer:""}]})}>Add card</button>
      <button className="fw-primary" disabled={personal.busy||!editor.title.trim()||!editor.cards.length} onClick={saveDeck}>Save deck</button>
      <button className="fw-button" onClick={()=>setEditor(null)}>Cancel</button></div></section></div>}
  </main>;
}





