/* eslint-disable react-refresh/only-export-components */
import {useId,useState,Children,isValidElement} from "react";
import "./SelectionControls.css";

export function SelectionGroup({label,options,value,onChange,variant="pills",disabled=false,description}){
  const id=useId();
  return <fieldset className={"selection-group selection-"+variant} disabled={disabled}>
    <legend>{label}</legend>
    {description&&<p id={id+"-help"}>{description}</p>}
    <div className="selection-options" aria-describedby={description?id+"-help":undefined}>
      {options.map(option=>{
        const item=typeof option==="object"?option:{value:option,label:option};
        return <label key={item.value} className={"selection-option"+(value===item.value?" selected":"")+(item.disabled?" unavailable":"")}>
          <input type="radio" name={id} value={item.value} checked={value===item.value} disabled={item.disabled} onChange={()=>onChange(item.value)}/>
          {item.icon&&<span aria-hidden="true" className="selection-icon">{item.icon}</span>}
          <span><strong>{item.label??item.value}</strong>{item.description&&<small>{item.description}</small>}</span>
          <span className="selection-check" aria-hidden="true">{value===item.value?"✓":""}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}
export function EnhancedSelect({label,value,onChange,options,disabled=false}){
  const id=useId();
  return <label className="enhanced-select" htmlFor={id}>{label}
    <select id={id} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}>
      {options.map(o=>typeof o==="object"?<option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>:<option key={o}>{o}</option>)}
    </select>
  </label>;
}

export function SearchableChoice({label,value,onChange,options,allowCustom=false}){
  const id=useId();
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [active,setActive]=useState(0);
  const matches=options.filter(option=>option.toLowerCase().includes(query.toLowerCase().trim()));
  const choices=allowCustom&&query.trim()&&!options.some(o=>o.toLowerCase()===query.trim().toLowerCase())
    ? [...matches,query.trim()] : matches;
  const choose=option=>{onChange(option);setQuery("");setOpen(false);setActive(0);};
  return <div className="searchable-choice" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setQuery("");}}}>
    <label htmlFor={id}>{label}</label>
    <div className="choice-input"><span aria-hidden="true">◈</span>
      <input id={id} role="combobox" aria-expanded={open} aria-controls={id+"-list"}
        aria-autocomplete="list" aria-activedescendant={open&&choices[active]!==undefined?id+"-option-"+active:undefined}
        maxLength={80} value={open?query:value} placeholder={value||"Search roles"}
        onFocus={()=>{setOpen(true);setQuery("");setActive(0);}}
        onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true);if(allowCustom)onChange(e.target.value);}}
        onKeyDown={e=>{
          if(e.key==="Escape"){setOpen(false);setQuery("");e.stopPropagation();}
          else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);setActive(i=>Math.max(0,Math.min(choices.length-1,i+(e.key==="ArrowDown"?1:-1))));}
          else if(e.key==="Enter"&&open&&choices[active]!==undefined){e.preventDefault();choose(choices[active]);}
        }}/>
      <button type="button" aria-label={open?"Close options":"Show options"} onMouseDown={e=>e.preventDefault()}
        onClick={()=>{setOpen(v=>!v);setQuery("");setActive(0);}}>⌄</button>
    </div>
    {open&&<div id={id+"-list"} role="listbox" className="choice-list">
      {choices.length?choices.map((option,i)=><button type="button" role="option" aria-selected={value===option}
        id={id+"-option-"+i} key={option} tabIndex={-1} className={i===active?"active":""}
        onMouseDown={e=>e.preventDefault()} onClick={()=>choose(option)}>{option}</button>):<p>No matching roles.</p>}
    </div>}
  </div>;
}
export const difficultyOptions=[
  {value:"Beginner",label:"Warm-up",icon:"◌",description:"Fundamentals and supportive questions"},
  {value:"Intermediate",label:"Standard",icon:"◈",description:"Balanced, realistic interview questions"},
  {value:"Advanced",label:"Tough",icon:"✦",description:"Deeper concepts and demanding follow-ups"},
];
export const modeOptions=[
  {value:"Text",label:"Text",icon:"✎"},
  {value:"Voice",label:"Voice",icon:"♩"},
  {value:"Video",label:"Video avatar · Upcoming",icon:"▣",disabled:true},
];

// Preserve native form semantics for large lists and expose short lists as pills.
export function SmartSelect({children,value,onChange,disabled,...props}){
  const options=Children.toArray(children);
  const simple=options.length>0&&options.length<=6&&options.every(o=>isValidElement(o)&&o.type==="option"&&!o.props.disabled&&
    (typeof o.props.children==="string"||typeof o.props.children==="number"));
  if(!simple||props.name||props.required)return <select {...props} value={value} onChange={onChange} disabled={disabled}>{children}</select>;
  return <span id={props.id} role="group" aria-label={props["aria-label"]||"Select an option"} className="smart-select">
    {options.map(o=>{
      const v=String(o.props.value??o.props.children);
      return <button type="button" key={v} disabled={disabled} aria-pressed={String(value)===v}
        onClick={()=>onChange?.({target:{value:v},currentTarget:{value:v}})}>{o.props.children}</button>;
    })}
  </span>;
}
