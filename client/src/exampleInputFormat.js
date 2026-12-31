// Keep the original stdin unchanged for the runner. Format only the display
// for the bundled n / array / K exercises.
export function formatExampleInput(problem,input) {
  const raw=String(input??"").trim();
  if(!/· K=\d+$/.test(problem.title||""))return raw||"(empty)";
  const tokens=raw.split(/\s+/);
  const n=Number(tokens[0]);
  if(!Number.isInteger(n)||n<0||tokens.length!==n+2)return raw||"(empty)";
  return `n = ${n}\na = [${tokens.slice(1,n+1).join(", ")}]\nK = ${tokens[n+1]}`;
}
