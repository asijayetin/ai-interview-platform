import { useId } from "react";
import AviIcon from "./AviIcons";
const cards=[
  ["code","Coding Help","Recommend coding questions for me."],
  ["target","Interview Preparation","Help me prepare for my next interview."],
  ["book","Learn & Revise","How should I revise with flashcards?"],
  ["chart","Track Progress","Explain my interview performance."],
  ["compass","Navigate Acevia","What can I do on Acevia?"],
  ["support","Get Support",null]
];
export function AviAvatar({state="idle"}) {
  const id=useId().replace(/:/g,""), metal=id+"metal", dark=id+"dark", glow=id+"glow";
  return <svg className="avi-robot" data-state={state} viewBox="0 0 280 250" role="img" aria-label="Avi, the Acevia companion">
    <defs>
      <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f0faff"/><stop offset=".24" stopColor="#91b6c6"/><stop offset=".5" stopColor="#38556b"/><stop offset=".75" stopColor="#b8d3da"/><stop offset="1" stopColor="#304859"/></linearGradient>
      <linearGradient id={dark} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#263d4b"/><stop offset=".55" stopColor="#08131b"/><stop offset="1" stopColor="#163442"/></linearGradient>
      <radialGradient id={glow}><stop stopColor="#48f8dc" stopOpacity=".6"/><stop offset="1" stopColor="#24bfae" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="140" cy="222" rx="102" ry="23" fill={`url(#${glow})`} className="avi-platform-glow"/>
    <g className="avi-platform-ring" fill="none" stroke="#3ce6d0"><ellipse cx="140" cy="220" rx="67" ry="11" strokeWidth="2"/><ellipse cx="140" cy="220" rx="48" ry="7" strokeDasharray="4 7"/></g>
    <g className="avi-robot-float">
      <g className="avi-robot-arm"><path d="M178 139 Q201 142 213 111 L224 115 Q218 156 183 157Z" fill={`url(#${metal})`} stroke="#598995"/><circle cx="219" cy="110" r="10" fill={`url(#${metal})`}/></g>
      <path d="M99 141 Q76 143 67 159 Q70 170 82 167 L108 153Z" fill={`url(#${metal})`} stroke="#598995"/>
      <path d="M100 131 Q140 114 180 133 Q193 155 176 184 Q160 203 139 204 Q108 198 98 175 Q89 151 100 131Z" fill={`url(#${metal})`} stroke="#75a8b4"/>
      <circle cx="140" cy="162" r="20" fill={`url(#${dark})`} stroke="#51cbbd"/>
      <path d="m128 173 12-24 13 24 M133 163l6 5 12-14" fill="none" stroke="#47e6d2" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M77 88 Q73 34 132 25 Q198 18 212 75" fill="none" stroke="#58c5c1" strokeWidth="5"/>
      <path d="M79 82 Q77 38 134 31 Q193 23 206 75" fill="none" stroke="#385a6a" strokeWidth="4"/>
      <path d="M79 75 Q85 39 132 34 Q187 27 202 67 Q216 105 181 125 Q151 140 104 126 Q73 114 79 75Z" fill={`url(#${metal})`} stroke="#83b8c2"/>
      <path d="M96 74 Q102 49 139 46 Q180 41 193 72 Q202 95 179 110 Q153 122 118 115 Q94 109 94 91Z" fill={`url(#${dark})`} stroke="#4e858f" strokeWidth="2"/>
      <path d="M105 65 Q128 48 160 51" fill="none" stroke="#b8eff1" opacity=".32" strokeWidth="2" strokeLinecap="round"/>
      <g className="avi-robot-eyes" fill="none" stroke="#46f3dc" strokeWidth="5" strokeLinecap="round">
        <path d={state==="error"?"M112 84q8-8 16 0 M155 82q8-8 16 0":"M112 88q8-15 16-2 M155 85q8-15 16-2"}/>
      </g>
      <ellipse cx="79" cy="92" rx="15" ry="23" fill={`url(#${metal})`} stroke="#52ddce" strokeWidth="2"/>
      <ellipse cx="78" cy="92" rx="8" ry="15" fill={`url(#${dark})`} stroke="#40a99f"/>
    </g>
  </svg>;
}
export default function AviCompanion({state,onQuestion,onSupport}) {
  return <aside className="avi-companion">
    <div className="avi-companion-scene">
      <svg className="avi-scene-lines" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-20 80Q80 140 180 85T420 65 M-20 225Q110 150 220 219T420 180 M-20 245Q90 198 220 240T420 220" fill="none" stroke="currentColor"/>
      </svg>
      <AviAvatar state={state}/>
      <div className="avi-feature-cards">{cards.map(([icon,label,q])=><button key={label} onClick={()=>q?onQuestion(q):onSupport()}><AviIcon name={icon}/><span>{label}</span></button>)}</div>
    </div>
    <div className="avi-companion-intro"><h2>Meet <em>Avi</em></h2>
      <p>Your intelligent guide for interview preparation, learning and everything on Acevia.</p>
      <div><span>Get Answers</span><span>Find Resources</span><span>Personalized Tips</span></div>
    </div>
  </aside>;
}
