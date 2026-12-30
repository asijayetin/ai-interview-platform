import { useId } from "react";
export default function BrandMark() {
  const gradient = useId().replace(/:/g, "");
  return <svg viewBox="90 10 100 95" fill="none" aria-hidden="true">
    <defs><linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor="#0891B2"/><stop offset="100%" stopColor="#5EEAD4"/></linearGradient></defs>
    <path d="M105 92 L140 22 L175 92" stroke={`url(#${gradient})`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M120 68 L134 80 L173 35" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M155 35 H173 V53" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
