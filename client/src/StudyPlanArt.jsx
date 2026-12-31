import { useId } from "react";
import "./StudyPlanArt.css";

export default function StudyPlanArt() {
  const id=useId().replace(/:/g,"");
  return <div className="study-plan-art" role="img" aria-label="Animated illustration of a coding workspace">
    <svg viewBox="0 0 480 250" aria-hidden="true">
      <defs>
        <radialGradient id={id+"glow"}><stop stopColor="#1a877b" stopOpacity=".55"/><stop offset="1" stopColor="#15332f" stopOpacity="0"/></radialGradient>
        <linearGradient id={id+"screen"} x2="1" y2="1"><stop stopColor="#203e3d"/><stop offset="1" stopColor="#0b171b"/></linearGradient>
      </defs>
      <ellipse cx="245" cy="130" rx="225" ry="120" fill={`url(#${id}glow)`}/>
      <g fill="none" stroke="#50c7b5" strokeWidth="1" opacity=".3">
        <path d="M0 58Q85 15 174 55T480 38 M0 192Q96 149 187 184T480 166"/>
        <path d="M-10 210Q100 171 208 205T490 190"/>
      </g>
      <g className="study-art-window">
        <rect x="103" y="41" width="275" height="155" rx="12" fill={`url(#${id}screen)`} stroke="#61bdb0" strokeWidth="2"/>
        <path d="M105 64h271" stroke="#46746d"/>
        {[0,1,2].map(n=><circle key={n} cx={119+n*10} cy="53" r="3" fill={["#ef977c","#e4c277","#58c8a6"][n]}/>)}
        <g className="study-art-code" strokeWidth="4" strokeLinecap="round">
          {[[128,81,43],[181,81,65],[140,95,77],[226,95,44],[140,109,38],[186,109,91],[151,123,60],[219,123,84],[140,137,82],[232,137,44],[128,151,53]].map(([x,y,w],i)=><path key={i} d={`M${x} ${y}h${w}`} stroke={["#75e3cc","#8aaee8","#c1a4ed"][i%3]} opacity=".85"/>)}
          <path className="study-art-caret" d="M190 151h7" stroke="#a7f3df"/>
        </g>
        <path d="M103 196h275l25 14q1 6-9 6H86q-10 0-9-6z" fill="#254840" stroke="#61bdb0" strokeWidth="1.5"/>
        <path d="M211 199h57l6 6h-69z" fill="#497a6e"/>
      </g>
      <g className="study-art-float" fill="#16342e" stroke="#62d8be">
        <rect x="36" y="80" width="48" height="36" rx="9"/><path d="m52 91-7 7 7 7m16-14 7 7-7 7" fill="none" strokeWidth="2"/>
      </g>
      <g className="study-art-float second" fill="#16342e" stroke="#62d8be">
        <rect x="396" y="77" width="46" height="35" rx="9"/><path d="m408 95 6 6 15-15" fill="none" strokeWidth="2"/>
      </g>
    </svg>
  </div>;
}
