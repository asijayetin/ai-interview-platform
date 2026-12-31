import { explainExample } from "./exampleExplanations";
import { formatExampleInput } from "./exampleInputFormat";
import "./ProblemDetails.css";

// Only display information supplied by the problem or its visible test cases.
function sections(text) {
  const parts = String(text || "").split(/(?:^|\s)(Constraints|Input Format|Output Format|Explanation|Examples?)\s*:/gi);
  const extra = {};
  for (let i=1; i<parts.length; i+=2) extra[parts[i].toLowerCase()] = parts[i+1].trim();
  return { statement: parts[0].trim(), ...extra };
}
function signatureFromStarter(source, name) {
  if (!source || !name) return "";
  const pattern = new RegExp("\\b" + name.replace(/[^a-zA-Z0-9_]/g, "") + "\\s*\\(");
  const beforeBody = source.split(/^[ \t]*(?:\/\/|#)[ \t]*BEGIN SOLUTION[ \t]*$/m)[0];
  const line = beforeBody.split("\n").reverse().find(s => pattern.test(s) && !/^\s*(?:\/\/|#)/.test(s) &&
    (/^\s*(?:def\s+|(?:[\w<>\x5b\x5d,:*&]+\s+)+)/.test(s)) && !/\b(?:return|print|println|new)\b/.test(s));
  return line?.trim().replace(/\s*\{\s*$/, "").replace(/:\s*$/, "") || "";
}
function statedConstraints(statement) {
  // Preserve only explicit conditions stated by the author.
  return statement.match(/[^.!?]*(?:at least|at most|exactly|between|non-empty|nonnegative|positive integer|sorted|distinct|unique|zero-based|one-based|may contain|return -1|return 0)[^.!?]*[.!?]?/gi)?.map(s=>s.trim()) || [];
}
const explanations = {
  "two-sum": ["The values at indices 0 and 1 are 2 and 7, which add to 9.",
    "The values at indices 1 and 2 are 2 and 4, which add to 6.",
    "The two equal values occupy different indices, 0 and 1."],
  "max-subarray": ["The contiguous values 4, -1, 2, 1 have sum 6.",
    "The only non-empty subarray contains 5.",
    "The best non-empty subarray contains only -2."],
};
const descriptiveTitles = {
  "largest value": "Find the Largest Element in an Array",
  "smallest value": "Find the Smallest Element in an Array",
  "sum of values": "Sum of Array Elements",
  "even value count": "Count Even Elements in an Array",
  "positive value count": "Count Positive Elements in an Array",
  "negative value count": "Count Negative Elements in an Array",
  "zero count": "Count Zero Elements in an Array",
};
export default function ProblemDetails({ problem, number, signature, children }) {
  const parsed = sections(problem.description || problem.question);
  const format = sections(problem.format);
  const formatParts = String(problem.format || "").split(/\bOutput\s*:\s*|(?<=\.)\s+(?=Return\s+)/i);
  const inputFormat = parsed["input format"] || format["input format"] || formatParts[0];
  const outputFormat = parsed["output format"] || format["output format"] || formatParts[1];
  const constraints = problem.constraints || parsed.constraints || format.constraints || statedConstraints(parsed.statement);
  const tests = problem.examples || problem.tests || problem.testCases ||
    (problem.exampleInput != null ? [{input:problem.exampleInput,output:problem.exampleOutput}] : []);
  const required = signature || signatureFromStarter(problem.starterCode, problem.functionName);
  return <div className="problem-details">
    <div className="problem-details-heading">
      <div className="problem-details-meta"><span>Problem {number}</span>
        {(problem.topic || problem.category) && <span>{problem.topic || problem.category}</span>}
        {problem.difficulty && <span className={"problem-level " + problem.difficulty.toLowerCase()}>{problem.difficulty}</span>}
      </div>
      <h2>{descriptiveTitles[problem.title?.toLowerCase()] || problem.title || (problem.functionName ? problem.functionName.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c=>c.toUpperCase()) : "Coding challenge")}</h2>
    </div>
    <div className="problem-tab-content">
      <>
        <section><h3>Problem statement</h3><p>{parsed.statement}</p></section>
        {inputFormat && <section><h3>Input format</h3><p>{inputFormat.replace(/^Input\s*:\s*/i,"").trim()}</p></section>}
        {outputFormat && <section><h3>Output format</h3><p>{outputFormat}</p></section>}
        {required && <section><h3>Required function</h3><p>Implement the designated function in the editor.</p><pre>{required}</pre></section>}
      </>
      {tests.map((test,i)=><section className="problem-example-card" key={i}>
        <h3>Example {i+1}</h3><span>Input</span><pre>{test.displayInput || formatExampleInput(problem,test.input)}</pre>
        <span>Expected output</span><pre>{String(test.output ?? "").trim() || "(empty)"}</pre>
        <div className="problem-example-explanation"><strong>Explanation</strong><p>{test.explanation || explanations[problem.id]?.[i] || explainExample(problem,test,i)}</p></div>
      </section>)}
      {Boolean(typeof constraints==="string"?constraints:constraints.length) && <section><h3>Constraints</h3>
        {Array.isArray(constraints) && constraints.length ? <ul>{constraints.map((c,i)=><li key={i}>{c}</li>)}</ul> :
          Array.isArray(constraints) ? <p>No additional limits are specified in this problem.</p> :
          <p>{constraints || "No additional limits are specified in this problem."}</p>}
      </section>}
    </div>
    {children}
  </div>;
}
