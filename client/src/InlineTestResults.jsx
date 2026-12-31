import "./InlineTestResults.css";

export default function InlineTestResults({results=[],error="",running=false,runtime=""}) {
  const passed=results.filter(r=>r.accepted).length;
  return <section className="inline-test-results" aria-label="Test results" aria-live="polite">
    <header><strong>Test results</strong><small>{runtime}</small></header>
    {running?<div className="inline-test-loading" role="status"><i aria-hidden="true"/> Running test cases…</div>:
      error?<p className="inline-test-error" role="alert">{error}</p>:
      results.length?<><p className={passed===results.length?"inline-test-pass":"inline-test-error"}>{passed}/{results.length} passed</p>
        <div className="inline-test-cases">{results.map((r,i)=><details key={i} open={!r.accepted}>
          <summary className={r.accepted?"inline-test-pass":"inline-test-error"}>{r.accepted?"✓":"×"} Case {i+1} · {r.status||(r.accepted?"Accepted":"Failed")}</summary>
          {!r.accepted&&<><label>Expected</label><pre>{r.expectedOutput||"(empty)"}</pre><label>Your output</label><pre>{r.actualOutput||"(empty)"}</pre>
            {(r.compileOutput||r.stderr)&&<><label>Compiler message</label><pre>{r.compileOutput||r.stderr}</pre></>}</>}
        </details>)}</div></>:
      <p className="inline-test-empty">Run tests to check your solution.</p>}
  </section>;
}
