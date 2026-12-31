import { useEffect, useRef } from "react";
export default function AviDialog({children,onClose,label,className=""}) {
  const ref=useRef(null), close=useRef(onClose);
  useEffect(()=>{close.current=onClose;},[onClose]);
  useEffect(()=>{
    const previous=document.activeElement, el=ref.current;
    const focusable=()=>[...el.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex='0']")].filter(n=>n.getClientRects().length);
    (focusable()[0] || el).focus();
    const key=e=>{
      if(e.key==="Escape") {e.stopPropagation();close.current();}
      if(e.key==="Tab") {const list=focusable(), first=list[0], last=list.at(-1);
        if(!first) {e.preventDefault();el.focus();}
        else if(e.shiftKey && document.activeElement===first) {e.preventDefault();last.focus();}
        else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus();}
      }
    };
    document.addEventListener("keydown",key);
    return ()=>{document.removeEventListener("keydown",key);if(previous?.isConnected) previous.focus();};
  },[]);
  return <div className="avi-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget) onClose();}}>
    <section ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={"avi-dialog "+className}>{children}</section>
  </div>;
}
