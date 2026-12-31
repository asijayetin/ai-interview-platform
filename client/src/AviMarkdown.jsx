import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
function CodeBlock({code,language}) {
  const [copied,setCopied]=useState(false);
  const tokens=code.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:function|return|const|let|var|class|if|else|for|while|import|from|def|public|static|int|void|new|true|false|null|None)\b)/g);
  return <div className="avi-code"><div><span>{language || "Code"}</span><button onClick={async()=>{
    try{await navigator.clipboard.writeText(code);setCopied(true);}catch{setCopied(false);}
  }}>{copied?"Copied":"Copy"}</button></div><pre><code>{tokens.map((v,i)=><span key={i}
    className={i%2?(v[0]==='"'||v[0]==="'"?"avi-token-string":"avi-token-keyword"):undefined}>{v}</span>)}</code></pre></div>;
}
export default function AviMarkdown({text}) {
  return <div className="avi-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml
    components={{
      a:({href,children})=><a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
      pre:({children})=>{const child=Array.isArray(children)?children[0]:children;
        const code=String(child?.props?.children || "").replace(/\n$/,"");
        return <CodeBlock code={code} language={child?.props?.className?.replace("language-","")}/>;
      }
    }}>{text}</ReactMarkdown></div>;
}
