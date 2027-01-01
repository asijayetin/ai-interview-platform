import { useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { indentUnit, StreamLanguage } from "@codemirror/language";
import { protectEditorBoundaries } from "./solutionProtection";
import { ensureHelperRegion, ensureJavaMembersRegion, getDriverRange } from "./codingScaffold";
import { csharp } from "@codemirror/legacy-modes/mode/clike";
import { keymap } from "@codemirror/view";
import { closeBrackets, autocompletion, startCompletion } from "@codemirror/autocomplete";
import { linter } from "@codemirror/lint";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import "./CodeEditor.css";

const LANGUAGE_EXTENSIONS = {
  javascript,
  python,
  java,
  cpp,
  csharp: () => StreamLanguage.define(csharp),
};
const aceviaEditorTheme=EditorView.theme({
  "&":{backgroundColor:"#101817",color:"#dbe9e4"},
  ".cm-gutters":{backgroundColor:"#14201d",color:"#829a91",borderRight:"1px solid #30413a"},
  ".cm-activeLine, .cm-activeLineGutter":{backgroundColor:"#1c2c26"},
  ".cm-cursor":{borderLeftColor:"#5eead4"},
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground":{backgroundColor:"#24675c !important"},
  "::selection":{backgroundColor:"#24675c"}
},{dark:true});

// Offer identifiers already in the file as well as common language terms.
function codeSuggestions(context) {
  const word=context.matchBefore(/[\w$]*/);
  if(!word || (word.from===word.to&&!context.explicit))return null;
  const source=context.state.doc.toString();
  const names=[...new Set(source.match(/\b[A-Za-z_$][\w$]*\b/g)||[])];
  const common=["dp","solve","for","while","if","else","return","int","static","long","new","class","void","boolean","String","Math","Arrays","HashMap","ArrayList","def","const","let","function","vector"];
  return {from:word.from,options:[...new Set([...names,...common])].filter(n=>n.toLowerCase().startsWith(word.text.toLowerCase()))
    .map(label=>({label,type:names.includes(label)?"variable":"keyword"})),validFor:/^[\w$]*$/};
}

// Lightweight local hints. Compiler diagnostics remain authoritative.
function localDiagnostics(language,diagnostic) {
  return linter(view=>{
    const diagnostics=[];
    const doc=view.state.doc;
    for(let n=1;n<=doc.lines;n++){
      const line=doc.line(n), text=line.text;
      const trimmed=text.trim();
      if(!trimmed||/^(\/\/|#|\*)/.test(trimmed))continue;
      if(language==="java"||language==="cpp"||language==="csharp"){
        const typo=/\.lenght\b/.exec(text);
        if(typo)diagnostics.push({from:line.from+typo.index,to:line.from+typo.index+typo[0].length,severity:"error",message:"Did you mean .length?"});
        if(/^(return\b|(?:[\w$]+(?:\[[^\]]*\])?\s*(?:=|\+=|-=|\+\+|--)))/.test(trimmed)&&
          !/[;{}:]\s*(?:\/\/.*)?$/.test(trimmed)&&!trimmed.includes("//")&&!/[,(+\-*/=]$/.test(trimmed)){
          diagnostics.push({from:line.from+text.search(/\S/),to:line.to,severity:"warning",message:"Possible missing semicolon."});
        }
      }
    }
    // Keep the last compiler message visible while editing until a new run
    // replaces it. Ignore driver lines that are hidden from the editor.
    if(diagnostic){
      const match=diagnostic.match(/(?:Main|Solution|main)\.(?:java|cs|cpp|py|js):(\d+)(?::(\d+))?/i);
      if(match){
        const n=Number(match[1]);
        if(n>=1&&n<=doc.lines){
          const line=doc.line(n), column=Math.max(0,Number(match[2]||1)-1);
          diagnostics.push({from:Math.min(line.to,line.from+column),to:line.to,severity:"error",
            message:"Last run: "+diagnostic.split("\n").slice(0,4).join("\n")});
        }
      }
    }
    return diagnostics;
  },{delay:350});
}

function CodeEditor({ language = "javascript", value, onChange, onRun, diagnostic = "", ariaLabel = "Code editor", className = "", lockOutsideSolution = false, readOnly = false }) {
  const [copyStatus,setCopyStatus] = useState("");
  const copyTimer = useRef(null);
  useEffect(()=>()=>clearTimeout(copyTimer.current),[]);
  const showCopyStatus = status => {
    clearTimeout(copyTimer.current);
    setCopyStatus(status);
    copyTimer.current=setTimeout(()=>setCopyStatus(""),1800);
  };
  const onRunRef = useRef(onRun);
  useEffect(() => { onRunRef.current = onRun; }, [onRun]);

  // Interview mode shows only the solution class. Keep the runner in the
  // submitted source while hiding it from the editor; Practice stays full-file.
  // Some starter templates have adjacent markers. Give those regions an
  // editable blank line while keeping the closing marker on its own line.
  const source = lockOutsideSolution && typeof value === "string"
    ? ensureJavaMembersRegion(ensureHelperRegion(value, language), language).replace(/(^[ \t]*(?:\/\/|#)[ \t]*BEGIN (MEMBERS|SOLUTION|HELPERS)[ \t]*\r?\n)(?=[ \t]*(?:\/\/|#)[ \t]*END \2[ \t]*\r?$)/gm, "$1\n")
    : value;
  const driverRange = lockOutsideSolution && typeof source === "string" ? getDriverRange(source, language) : null;
  const editorValue = driverRange
    ? `${source.slice(0, driverRange.from)}${source.slice(driverRange.to)}`
    : source;
  const handleEditorChange = (nextEditorValue) => {
    if (!driverRange) {
      onChange?.(nextEditorValue);
      return;
    }
    const driverSource = source.slice(driverRange.from, driverRange.to);
    const nextDriverStart = Math.max(0, Math.min(
      nextEditorValue.length,
      driverRange.from + nextEditorValue.length - editorValue.length
    ));
    onChange?.(`${nextEditorValue.slice(0, nextDriverStart)}${driverSource}${nextEditorValue.slice(nextDriverStart)}`);
  };

  const extensions = useMemo(() => {
    const solutionLock = lockOutsideSolution ? [
      protectEditorBoundaries,
    ] : [];

    return [
      LANGUAGE_EXTENSIONS[language]?.() || javascript(),
      aceviaEditorTheme,
      indentUnit.of("    "),
      closeBrackets(),
      autocompletion({override:[codeSuggestions],activateOnTyping:true}),
      localDiagnostics(language,diagnostic),
      EditorView.domEventHandlers({
        copy: (_event,view) => {
          if (!view.state.selection.main.empty) showCopyStatus("Copied selection");
          return false;
        },
        cut: (_event,view) => {
          if (!view.state.selection.main.empty) showCopyStatus("Copied selection");
          return false;
        }
      }),
      // The key handler reads the latest callback only when a key is pressed.
      // eslint-disable-next-line react-hooks/refs
      keymap.of([{ key: "Mod-Enter", run: () => { onRunRef.current?.(); return true; } },
        {key:"Ctrl-Space",run:startCompletion}]),
      ...solutionLock,
    ];
  }, [language, lockOutsideSolution, diagnostic]);

  return (
    <div className={`arena-code-editor ${className}`.trim()}>
      {copyStatus && <span className="editor-copy-status" role="status">✓ {copyStatus}</span>}
      <CodeMirror
        value={editorValue}
        readOnly={readOnly}
        editable={!readOnly}
        indentWithTab
        onChange={handleEditorChange}
        extensions={extensions}
        theme={oneDark}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLineGutter: true,
          highlightActiveLine: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: true,
          indentOnInput: true,
          tabSize: 4,
        }}
        aria-label={ariaLabel}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
      />
    </div>
  );
}

export default CodeEditor;
