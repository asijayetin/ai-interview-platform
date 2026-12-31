import {useState} from "react";
import "./CustomTestPanel.css";

function encodeArguments(types,values){
  const encode=(type,value)=>{
    const inner=type.endsWith("[]")?type.slice(0,-2):type.startsWith("List<")?
      ({Integer:"int",Boolean:"boolean",Double:"double"}[type.slice(5,-1)]||type.slice(5,-1)):null;
    if(inner||type.endsWith("Node")){
      if(!Array.isArray(value))throw Error("Use an array for "+type);
      return [String(value.length),...value.flatMap(v=>type.endsWith("Node")?[String(v)]:encode(inner,v))];
    }
    if(type==="String"||type==="char"){
      if(typeof value!=="string")throw Error("Use a quoted string.");
      const bytes=new TextEncoder().encode(value);
      return [btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(""))];
    }
    if(type==="boolean"?typeof value!=="boolean":typeof value!=="number")throw Error("Invalid "+type+" value.");
    return [String(value)];
  };
  return types.flatMap(({type,name})=>encode(type,values[name])).join("\n")+"\n";
}
export default function CustomTestPanel({cases=[],argumentTypes,input,onInput,output="",running=false,onRun}) {
  const [open,setOpen]=useState(false);
  const [selected,setSelected]=useState(0);
  const [draft,setDraft]=useState(""),[error,setError]=useState("");
  const choose=i=>{setSelected(i);setError("");onInput(String(cases[i]?.input??""));
    if(argumentTypes&&cases[i]?.args)setDraft(JSON.stringify(Object.fromEntries(argumentTypes.map(({name},j)=>[name,cases[i].args[j]])),null,2));};
  return <section className="custom-test-panel">
    <button type="button" className="custom-test-toggle" aria-expanded={open} onClick={()=>{
      if(!open&&cases[0]&&(argumentTypes||!input))choose(0);
      setOpen(!open);
    }}>
      <span><strong>Custom test input</strong><small>Try your solution with your own values</small></span><span>{open?"−":"+"}</span>
    </button>
    {open&&<div className="custom-test-body">
      <div className="custom-test-label">Load a sample</div>
      <div className="custom-test-samples">{cases.map((_,i)=><button key={i} type="button" className={selected===i?"active":""} onClick={()=>choose(i)}>Case {i+1}</button>)}</div>
      {argumentTypes?<label className="custom-test-label">Function arguments (JSON)<textarea value={draft} onChange={e=>{
        const text=e.target.value;setDraft(text);setSelected(-1);
        try{onInput(encodeArguments(argumentTypes,JSON.parse(text)));setError("");}catch(err){setError(err.message);}
      }} spellCheck={false}/></label>:
      <label className="custom-test-label">Input<textarea value={input} onChange={e=>{setSelected(-1);onInput(e.target.value);}} placeholder="Enter input in the problem format" spellCheck={false}/></label>}
      {error&&<p role="alert">{error}</p>}
      <button className="custom-test-run" type="button" disabled={running||Boolean(error)} onClick={onRun}>{running?"Running…":"▶ Run custom input"}</button>
      {output&&<div className="custom-test-output" role="status"><strong>Program output</strong><pre>{output}</pre></div>}
    </div>}
  </section>;
}
