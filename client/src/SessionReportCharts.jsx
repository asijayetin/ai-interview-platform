import "./SessionReportCharts.css";

const scoreValue = value => value == null || value === "" || !Number.isFinite(Number(value))
  ? null : Math.max(0, Math.min(100, Number(value)));
const labelFor = key => key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c => c.toUpperCase());

export function reportMetrics(session) {
  const voice = session.voiceReport;
  const overall = scoreValue(session.score == null ? voice?.scores?.overall : Number(session.score) * 10);
  let metrics;
  if (voice?.dimensions?.length) {
    metrics = voice.dimensions.map(d => ({ label: d.name, score: scoreValue(d.score), evidence: d.evidence }));
  } else if (voice?.scores) {
    metrics = Object.entries(voice.scores).filter(([key]) => key !== "overall").map(([key, value]) => ({
      label: labelFor(key), score: scoreValue(value), evidence: voice.skillEvidence?.[key]
    }));
  } else {
    metrics = [["relevanceScore", "Relevance"], ["communicationScore", "Communication"], ["clarityScore", "Clarity"]]
      .map(([key, label]) => ({ label, score: session[key] == null ? null : scoreValue(Number(session[key]) * 10) }));
  }
  return { overall, metrics };
}

export default function SessionReportCharts({ session }) {
  const { overall, metrics } = reportMetrics(session);
  const assessed = metrics.filter(m => m.score != null).length;
  const circumference = 2 * Math.PI * 50;
  return <div className="session-charts">
    <section className="session-chart-card session-overall-chart" aria-label="Overall interview score">
      <p className="session-chart-kicker">PERFORMANCE</p>
      <h3>Overall score</h3>
      <div className="session-score-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" className="session-ring-track"/>
          {overall != null && <circle cx="60" cy="60" r="50" className="session-ring-fill"
            strokeDasharray={circumference} strokeDashoffset={circumference * (1 - overall / 100)}/>}
        </svg>
        <div><strong>{overall == null ? "—" : Math.round(overall)}</strong><span>{overall == null ? "Unscored" : "out of 100"}</span></div>
      </div>
      <p>{overall == null ? "Complete an evaluated response to receive a score." : "Coaching score from this interview."}</p>
    </section>
    <section className="session-chart-card session-skills-chart">
      <p className="session-chart-kicker">SKILL BREAKDOWN</p>
      <h3>Performance by skill</h3>
      <p>{assessed} of {metrics.length} skills assessed</p>
      <div className="session-chart-bars">{metrics.map((m, i) => <div className="session-chart-bar" key={m.label + i}>
        <div><strong>{m.label}</strong><span>{m.score == null ? "Not assessed" : Math.round(m.score) + "/100"}</span></div>
        <div className="session-bar-track" role="meter" aria-label={m.label}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={m.score ?? undefined}
          aria-valuetext={m.score == null ? "Not assessed" : undefined}>
          <i style={{width: (m.score ?? 0) + "%"}}/>
        </div>
        {m.evidence && <p>{m.evidence}</p>}
      </div>)}</div>
    </section>
  </div>;
}
