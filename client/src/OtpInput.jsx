import { useRef, useState } from "react";
import "./OtpInput.css";

export default function OtpInput({value,onChange,label="Verification code",disabled=false}) {
  const refs=useRef([]);
  const [slots,setSlots]=useState(()=>Array.from({length:6},(_,i)=>value[i] || ""));
  const digits=slots.join("")===value ? slots : Array.from({length:6},(_,i)=>value[i] || "");
  const update=(index,text)=>{
    const clean=text.replace(/\D/g,"").slice(0,6-index);
    const next=[...digits];
    if(!clean) next[index]="";
    else for(let n=0;n<clean.length;n++)next[index+n]=clean[n];
    setSlots(next);onChange(next.join(""));
    if(clean)refs.current[Math.min(5,index+clean.length)]?.focus();
  };
  return <div className="otp-input" role="group" aria-label={label}>
    {digits.map((digit,i)=><input key={i} ref={el=>{refs.current[i]=el;}} aria-label={label+" digit "+(i+1)}
      type="text" inputMode="numeric" autoComplete={i===0?"one-time-code":"off"} value={digit} disabled={disabled}
      onFocus={e=>e.target.select()} onChange={e=>{
        const text=e.target.value.replace(/\D/g,"");
        update(i,i===0 && text.length===6 ? text : text.slice(-1));
      }}
      onPaste={e=>{e.preventDefault();update(i,e.clipboardData.getData("text"));}}
      onKeyDown={e=>{
        if(e.key==="Backspace" && !digit && i>0){e.preventDefault();refs.current[i-1]?.focus();update(i-1,"");}
        if(e.key==="ArrowLeft" && i>0){e.preventDefault();refs.current[i-1]?.focus();}
        if(e.key==="ArrowRight" && i<5){e.preventDefault();refs.current[i+1]?.focus();}
      }}/>)}
  </div>;
}
