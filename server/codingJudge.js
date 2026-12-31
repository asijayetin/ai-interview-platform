// Match output tokens while preserving their order and spelling. This accepts
// ordinary differences in spaces, tabs, line endings and trailing whitespace.
const outputTokens=value=>String(value??"").trim().split(/\s+/).filter(Boolean);
function outputsMatch(actual,expected,unordered=false){
  // Structured outputs may be formatted differently by each language.
  const parse=value=>{try{return JSON.parse(String(value).trim());}catch{return undefined;}};
  const aJson=parse(actual),bJson=parse(expected);
  const equal=(a,b)=>typeof a==="number"&&typeof b==="number"
    ? Number.isInteger(a)&&Number.isInteger(b)?a===b:Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b))
    : Array.isArray(a)&&Array.isArray(b)
      ? a.length===b.length&&a.every((v,i)=>equal(v,b[i]))
      : a===b;
  if(aJson!==undefined&&bJson!==undefined){
    if(unordered&&Array.isArray(aJson)&&Array.isArray(bJson)){
      const remaining=[...aJson];
      return remaining.length===bJson.length&&bJson.every(v=>{
        const i=remaining.findIndex(x=>equal(x,v));
        if(i<0)return false;
        remaining.splice(i,1);return true;
      });
    }
    return equal(aJson,bJson);
  }
  const a=outputTokens(actual),b=outputTokens(expected);
  // Numeric outputs are commonly printed on separate lines or with spaces.
  // Preserve internal whitespace for text answers where it can be meaningful.
  const numeric=token=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(token);
  if(b.length&&b.every(numeric))return a.length===b.length&&a.every((token,i)=>token===b[i]);
  const text=value=>String(value??"").replace(/\r\n/g,"\n").trim();
  return text(actual)===text(expected);
}

// Piston reports compilation and execution separately. A failed compilation
// may have no run result at all.
function readCompilerResult(result={}){
  const compile=result.compile||{},run=result.run||{};
  const code=stage=>stage.code==null||stage.code===""?null:Number(stage.code);
  const compileCode=code(compile),runCode=code(run);
  const compileFailed=compileCode!==null&&compileCode!==0;
  return {
    stdout:run.stdout||"",
    stderr:run.stderr||"",
    compileOutput:compileFailed?(compile.stderr||compile.output||compile.stdout||"Compilation failed."):"",
    compileFailed,
    exitCode:compileFailed?compileCode:Number.isFinite(runCode)?runCode:null,
    message:run.message||compile.message||null,
    status:run.status??compile.status??null
  };
}
module.exports={outputsMatch,readCompilerResult};
