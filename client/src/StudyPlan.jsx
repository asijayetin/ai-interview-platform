import CheckoutTestGuide from "./CheckoutTestGuide";
import { getToken } from "./authStorage";
import { invalidateDsaWorkspace, watchDsaWorkspace } from "./dsaWorkspaceData";
import { useEffect, useState } from "react";
import RazorpayCheckout from "./RazorpayCheckout";
import { openPaidStudyPlan, PAID_STUDY_INTENT } from "./paidStudyFlow";
import StudyPlanArt from "./StudyPlanArt";
import { downloadLanguageNotes, getLanguageNotes, STUDY_LANGUAGES } from "./studyNotes";
import { DSA_QUESTION_COUNT, printDsaCertificate } from "./dsaCertificate";
import "./StudyPlan.css";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");
const QR_IMAGE_URL = import.meta.env.VITE_UPI_QR_IMAGE_URL || "/study-plan-upi-qr.png";

function StudyPlanHighlights() {
  return <section className="study-plan-highlights" aria-label="Study Plan Plus specifications">
    <div className="study-plan-highlight-heading"><span>ACEVIA · STUDY LIBRARY</span><h1>Study Plan Plus</h1>
      <p>A focused coding library for interview preparation.</p></div>
    <div className="study-plan-highlight-grid">
      {[["⌘","DSA problem bank","Topic-wise challenges across easy, medium and hard levels."],
        ["{ }","Coding workspace","Practice with a language-specific editor, test cases and saved drafts."],
        ["▤","Language notes","Download revision notes for your selected programming language."],
        ["✓","Completion certificate","Earn a certificate after completing the full DSA sheet."]].map(([icon,title,description])=>
        <article key={title}><span aria-hidden="true">{icon}</span><div><h2>{title}</h2><p>{description}</p></div></article>)}
    </div>
  </section>;
}

function StudyPlan({ onNavigate }) {
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [dsaComplete, setDsaComplete] = useState(false);
  const [languageLocked, setLanguageLocked] = useState(false);
  const [languageLoading, setLanguageLoading] = useState(true);
  const [languageSaving, setLanguageSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [utr, setUtr] = useState("");
  const [request, setRequest] = useState(null);
  const [access, setAccess] = useState(null);
  const [adminRequests, setAdminRequests] = useState([]);
  const [reviewingId, setReviewingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const refreshCheckout = () => {
    const headers = { Authorization: "Bearer " + getToken() };
    fetch(API_URL + "/api/checkout/status", { headers, cache:"no-store" })
      .then(r=>r.ok?r.json():null).then(setCheckout).catch(()=>{});
    fetch(API_URL + "/api/payments/subscription", { headers, cache:"no-store" })
      .then(r=>r.ok?r.json():null).then(d=>{if(d)setAccess(d);}).catch(()=>{});
  };
  useEffect(()=>{
    refreshCheckout();
    window.addEventListener("acevia-plan-updated",refreshCheckout);
    return ()=>window.removeEventListener("acevia-plan-updated",refreshCheckout);
  },[]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      const timer = window.setTimeout(() => setAccess({ isActive: false, accessUntil: null, isPaymentAdmin: false }), 0);
      return () => window.clearTimeout(timer);
    }
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_URL}/api/payments/manual-request/latest`, { headers, cache: "no-store" }),
      fetch(`${API_URL}/api/payments/subscription`, { headers, cache: "no-store" }),
    ])
      .then(async ([requestResponse, accessResponse]) => {
        const [requestData, accessData] = await Promise.all([requestResponse.json(), accessResponse.json()]);
        if (requestResponse.ok) setRequest(requestData.request || null);
        if (accessResponse.ok) setAccess(accessData);
        if (accessResponse.ok && accessData.isPaymentAdmin) {
          const adminResponse = await fetch(`${API_URL}/api/payments/admin/requests`, { headers });
          const adminData = await adminResponse.json();
          if (adminResponse.ok) setAdminRequests(adminData.requests || []);
        }
      })
      .catch(() => setAccess({ isActive: false, accessUntil: null, isPaymentAdmin: false }));
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) { const timer = window.setTimeout(() => setLanguageLoading(false), 0); return () => window.clearTimeout(timer); }
    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${API_URL}/api/auth/me`, { headers, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load your saved language.");
        if (getToken() !== token) return;
        setAccountName(data.user?.name || "");
        setAccountEmail(data.user?.email || "");
        setAccountId(String(data.user?._id || data.user?.id || data.user?.email || "").toLowerCase());
        const accountLanguage = data.user?.studyPlanLanguage || "";
        if (accountLanguage) {
          setSelectedLanguage(accountLanguage);
          setLanguageLocked(true);
          return;
        }
        setSelectedLanguage("");
        setLanguageLocked(false);
      })
      .catch(() => {
        setSelectedLanguage("");
        setLanguageLocked(false);
      })
      .finally(() => setLanguageLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    if (!accountId || !selectedLanguage) { setDsaComplete(false); return; }
    try {
      const progress = JSON.parse(localStorage.getItem(`arenaDsaProgress:v3:${accountId}:${selectedLanguage}`) || "{}");
      setDsaComplete(Object.values(progress).filter(Boolean).length >= DSA_QUESTION_COUNT);
    } catch {
      setDsaComplete(false);
    }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [accountId, selectedLanguage]);

  const reviewRequest = async (requestId, decision) => {
    setError("");
    setMessage("");
    setReviewingId(requestId);
    const token = getToken();
    try {
      const response = await fetch(`${API_URL}/api/payments/admin/requests/${requestId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ decision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not review this request.");
      setMessage(data.message);
      setAdminRequests((current) => current.filter((item) => item._id !== requestId));
      if (decision === "approve") {
        const latest = await fetch(`${API_URL}/api/payments/subscription`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const latestData = await latest.json();
        if (latest.ok) setAccess(latestData);
      }
    } catch (reviewError) {
      setError(reviewError.message || "Could not review this request.");
    } finally {
      setReviewingId("");
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const token = getToken();
    if (!token) {
      setError("Please sign in again before submitting a payment request.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/payments/manual-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ utr }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not submit your payment request.");
      setMessage(data.message);
      setUtr("");
      const latest = await fetch(`${API_URL}/api/payments/manual-request/latest`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const latestData = await latest.json();
      if (latest.ok) setRequest(latestData.request || null);
    } catch (submitError) {
      setError(submitError.message || "Could not submit your payment request.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => watchDsaWorkspace(data => {
    setAccess(data);
    setAccountName(data.studentName || "");
    setAccountId(data.accountId || "");
    setSelectedLanguage(data.studyPlanLanguage || "");
    setLanguageLocked(Boolean(data.studyPlanLanguage));
    setLanguageLoading(false);
  }), []);

  const chooseLanguage = async (language) => {
    if (languageLocked || languageSaving) return;
    setError("");
    setLanguageSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/study-plan-language`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ language }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save your language choice.");
      invalidateDsaWorkspace();
      const savedLanguage = data.language || language;
      setSelectedLanguage(savedLanguage);
      setLanguageLocked(true);
      setActiveTab("home");
      if (sessionStorage.getItem(PAID_STUDY_INTENT)) {
        sessionStorage.removeItem(PAID_STUDY_INTENT);
        onNavigate?.("dsa-sheet");
      }
    } catch (languageError) {
      setError(languageError.message || "Could not save your language choice.");
    } finally {
      setLanguageSaving(false);
    }
  };

  const notes = getLanguageNotes(selectedLanguage);

  if (access === null) {
    return (
      <main className="study-plan-page study-plan-loading" aria-busy="true" aria-live="polite">
        <div className="study-plan-loading-card"><span className="study-plan-loading-mark">✦</span><strong>Loading your Study Plan</strong><span>Checking your access and saved language…</span></div>
      </main>
    );
  }

  return (
    <main className="study-plan-page">
      {!access.isActive && <StudyPlanHighlights/>}
      {access.isActive ? (
        <>
          <header className="study-plan-hero study-plan-library-hero">
            <div>
              <p className="study-plan-eyebrow">YOUR STUDY PLAN</p>
              <h1>{selectedLanguage ? `${notes.name} interview prep` : "Choose your coding language"}</h1>
              <p>{selectedLanguage ? "Your notes, DSA questions, and coding workspace are tied to this language." : "Pick the language you want to practise. This choice will be saved to your account."}</p>
            </div>
            <div className="study-plan-hero-mark" aria-hidden="true">{selectedLanguage ? notes.name === "Python" ? "Py" : notes.name.slice(0, 1) : "✦"}</div>
          </header>

          <section className="study-plan-language-picker" aria-label="Choose programming language">
            <div className="study-plan-section-heading">
              <p className="study-plan-eyebrow">{languageLocked ? "YOUR LANGUAGE" : "ONE-TIME SETUP · STEP 1"}</p>
              <h2>{languageLocked ? `${notes.name} practice is ready` : "Choose a language for this account"}</h2>
              <p>{languageLoading ? "Loading your saved choice…" : languageLocked ? `Your notes and DSA workspace use this account’s saved language${accountEmail ? ` · ${accountEmail}` : ""}.` : `Choose the language you want to use for your Study Plan${accountEmail ? ` · ${accountEmail}` : ""}.`}</p>
            </div>
            {languageLoading && <div className="study-plan-locked-language"><span>…</span><div><strong>Loading your account’s language choice</strong><small>Each account keeps its own Study Plan language.</small></div></div>}
            {!languageLocked && !languageLoading && <>
              <div className="study-plan-language-commitment" role="note">
                <span aria-hidden="true">✓</span>
                <div><strong>This choice is permanent for this account</strong><p>After you select a language, its notes and DSA sheet will be unlocked. You cannot change it later. Each account on this device gets its own language choice.</p></div>
              </div>
              <div className="study-plan-language-grid">
                {STUDY_LANGUAGES.map((language) => (
                  <button type="button" key={language.id} className={selectedLanguage === language.id ? "is-selected" : ""} disabled={languageSaving} onClick={() => chooseLanguage(language.id)}>
                    <span>{language.icon}</span><strong>{language.label}</strong><small>{languageSaving ? "Saving choice…" : "Notes + 100 DSA questions"}</small>
                  </button>
                ))}
              </div>
            </>}
            {error && <p className="study-plan-feedback is-error" role="alert">{error}</p>}
          </section>

          {selectedLanguage && <div className="study-plan-learning-layout">
            <nav className="study-plan-learning-nav" aria-label="Study Plan sections">
              <p className="study-plan-eyebrow">YOUR MATERIALS</p>
              <button type="button" className={activeTab === "home" ? "is-active" : ""} onClick={() => setActiveTab("home")}>⌂ <span>Study Plan</span></button>
              <button type="button" className={activeTab === "dsa" ? "is-active" : ""} onClick={() => setActiveTab("dsa")}>⌘ <span>DSA Sheet</span></button>
              <button type="button" className={activeTab === "notes" ? "is-active" : ""} onClick={() => setActiveTab("notes")}>▤ <span>{notes.name} Notes</span></button>
              <button type="button" className={activeTab === "certificate" ? "is-active" : ""} onClick={() => setActiveTab("certificate")}>🏅 <span>Certificate</span>{dsaComplete ? <small className="study-plan-certificate-nav-status is-earned">Earned</small> : <small className="study-plan-certificate-nav-status">Locked</small>}</button>
              <div className="study-plan-learning-nav-note">Selected language<br/><strong>{notes.name}</strong></div>
            </nav>

            <section className="study-plan-learning-content">
              {activeTab === "home" && <>
                <div className="study-plan-section-heading">
                  <p className="study-plan-eyebrow">STEP 2 · LEARN AND PRACTISE</p>
                  <h2>{notes.name} learning workspace</h2>
                  <p>Open the DSA sheet to solve interview problems, or download your language notes for offline revision.</p>
                </div>
                <div className="study-plan-resource-grid">
                  <article><span className="study-plan-resource-icon">⌘</span><p className="study-plan-eyebrow">PRACTICE</p><h3>DSA Sheet</h3><p>{`Browse 100+ topic-wise questions, use the ${notes.name} coding editor, and track accepted solutions.`}</p><button type="button" onClick={() => setActiveTab("dsa")}>Open DSA Sheet →</button></article>
                  <article><span className="study-plan-resource-icon">▤</span><p className="study-plan-eyebrow">OFFLINE REFERENCE</p><h3>{notes.name} Notes</h3><p>Review syntax, data structures, common patterns, and complexity reminders.</p><button type="button" onClick={() => setActiveTab("notes")}>View notes →</button></article>
                </div>
              </>}

              {activeTab === "dsa" && <>
                <div className="study-plan-section-heading">
                  <p className="study-plan-eyebrow">DSA QUESTION BANK</p>
                  <h2>{notes.name} coding practice</h2>
                  <p>{`Open the 100+ question sheet and continue your saved ${notes.name} progress.`}</p>
                </div>
                <button className="study-plan-primary-action" type="button" onClick={() => onNavigate?.("dsa-sheet")}>Open {notes.name} DSA Sheet →</button>
              </>}

              {activeTab === "notes" && <>
                <div className="study-plan-notes-heading">
                  <div className="study-plan-section-heading">
                    <p className="study-plan-eyebrow">LANGUAGE QUICK REFERENCE</p>
                    <h2>{notes.name} DSA notes</h2>
                    <p>{notes.subtitle}. Download the PDF to revise offline.</p>
                  </div>
                  <button className="study-plan-primary-action" type="button" onClick={() => downloadLanguageNotes(selectedLanguage)}>↓ Download PDF</button>
                </div>
                <div className="study-plan-notes-list">{notes.sections.map(([title, bullets, code, exercise], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><ul>{bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul><p className="study-plan-notes-code-label">{notes.name} example</p><pre className="study-plan-notes-code"><code>{code}</code></pre><p className="study-plan-notes-exercise"><strong>Try it:</strong> {exercise}</p></div></article>)}</div>
              </>}

              {activeTab === "certificate" && <section className="study-plan-certificate-page">
                <div className="study-plan-certificate-page-heading"><div><p className="study-plan-eyebrow">YOUR ACHIEVEMENT</p><h2>{dsaComplete ? "Your DSA certificate" : "Certificate preview"}</h2><p>{dsaComplete ? "You completed the full DSA sheet. Your personalized certificate is ready." : `Complete all ${DSA_QUESTION_COUNT} ${notes.name} DSA questions and pass every compiler test to earn the real certificate.`}</p></div><span className={`study-plan-certificate-status${dsaComplete ? " is-earned" : ""}`}>{dsaComplete ? "✓ CERTIFICATE EARNED" : "🔒 LOCKED UNTIL COMPLETION"}</span></div>
                <div className={`study-plan-certificate-stage${dsaComplete ? " is-earned" : " is-preview"}`}>
                  <div className="study-plan-certificate-paper"><div className="study-plan-certificate-inner"><strong className="study-plan-certificate-brand">ACEVIA</strong><span className="study-plan-certificate-check">✓</span><small>CERTIFICATE OF COMPLETION</small><h4>DSA Practice Sheet</h4><span className="study-plan-certificate-presented">This certificate is presented to</span><strong className="study-plan-certificate-name">{dsaComplete ? (accountName || "Student") : "Your Name"}</strong><p>In recognition of completing the {notes.name} DSA Practice Sheet and demonstrating proficiency in algorithmic problem-solving.</p><b>COURSE COMPLETED SUCCESSFULLY</b>{!dsaComplete && <em>PREVIEW · NOT EARNED YET</em>}</div>{!dsaComplete && <span className="study-plan-certificate-watermark" aria-hidden="true">PREVIEW</span>}</div>
                </div>
                <div className="study-plan-certificate-actions">{dsaComplete ? <button type="button" className="study-plan-primary-action" onClick={() => printDsaCertificate({ studentName: accountName, language: selectedLanguage, questionCount: DSA_QUESTION_COUNT, completedOn: localStorage.getItem(`dsaCertificateDate:${accountId}:${selectedLanguage}`) })}>↓ Download certificate · Save as PDF</button> : <><p>Your name stays as a sample in this preview. The real certificate with your registered name becomes available only after the full sheet is completed.</p><button type="button" className="study-plan-primary-action" onClick={() => setActiveTab("dsa")}>Open DSA Sheet →</button></>}</div>
              </section>}
            </section>
          </div>}
        </>
      ) : <>
      <header className="study-plan-hero">
        <div>
          <p className="study-plan-eyebrow">PERSONAL INTERVIEW PREPARATION</p>
          <h1>A study plan that knows what to work on next.</h1>
          <p>Turn resume feedback and interview practice into a focused weekly routine.</p>
        </div>
        <div className="study-plan-hero-mark" aria-hidden="true">✦</div>
      </header>

      <div className="study-plan-layout">
        <section className="study-plan-includes">
          <div className="study-plan-section-heading">
            <p className="study-plan-eyebrow">WHAT YOU GET</p>
            <h2>Make each practice session count</h2>
            <p>A focused DSA practice library with a compiler, topic filters, and saved progress.</p>
          </div>
          <div className="study-plan-feature-list">
            <article><span>01</span><div><h3>Topic-wise DSA practice</h3><p>Practise curated array, string, stack, queue, graph, and dynamic programming problems.</p></div></article>
            <article><span>02</span><div><h3>Easy to hard</h3><p>Browse problems by topic and difficulty, then focus on one challenge at a time.</p></div></article>
            <article><span>03</span><div><h3>Hints and approaches</h3><p>Reveal a nudge when stuck or review a suggested algorithmic approach.</p></div></article>
            <article><span>04</span><div><h3>Built-in compiler</h3><p>Practise in Java, Python, C++, JavaScript, or C# with saved drafts.</p></div></article>
          </div>
          <div className="study-plan-note"><span>i</span><p>Open the DSA Sheet from Prepare in the top navigation whenever you are ready to practise.</p></div>
        </section>

        <aside className="study-plan-purchase">
          <StudyPlanArt/>
          <div className="study-plan-plan-label"><span>✦</span> STUDY PLAN PLUS</div>
          <h2 className="study-plan-purchase-title">Study Plan Plus</h2>
          <p className="study-plan-billing-note">30 days of access · no automatic renewal</p>
          {access.isActive && (
            <div className="study-plan-active-banner">
              <span>✓</span>
              <div><strong>Study Plan access is active</strong><small>Valid through {new Date(access.accessUntil).toLocaleDateString()}</small></div>
              <button type="button" onClick={() => onNavigate?.("dsa-sheet")}>Open DSA Sheet →</button>
            </div>
          )}

          {!access.isActive && checkout?.enabled && <>
            <CheckoutTestGuide/>
            <div className="study-plan-pay-button"><RazorpayCheckout onStatus={setCheckoutNotice} onComplete={()=>openPaidStudyPlan(onNavigate)}>Pay ₹259 →</RazorpayCheckout></div>
            {checkoutNotice && <p role="status">{checkoutNotice}</p>}
          </>}
          {!access.isActive && !checkout?.enabled && <>
          <div className={`study-plan-qr${QR_IMAGE_URL ? " has-qr" : ""}`}>
            {QR_IMAGE_URL ? (
              <img src={QR_IMAGE_URL} alt="UPI payment QR code" />
            ) : (
              <div className="study-plan-qr-placeholder"><span>▦</span><strong>UPI QR will appear here</strong><small>Send your QR image and we can add it.</small></div>
            )}
          </div>

          <ol className="study-plan-payment-steps">
            <li>Scan the QR and pay ₹259 using your UPI app.</li>
            <li>Enter the UTR / transaction ID shown in the payment details.</li>
            <li>Access stays pending until the payment is checked manually.</li>
          </ol>

          {request && (
            <div className={`study-plan-request-status is-${request.status}`}>
              <strong>Latest request: {request.status}</strong>
              <span>₹{request.amount} · UTR {request.utr}</span>
            </div>
          )}

          <form className="study-plan-payment-form" onSubmit={submitPayment}>
            <label htmlFor="study-plan-utr">UPI UTR / transaction ID</label>
            <input
              id="study-plan-utr"
              value={utr}
              onChange={(event) => setUtr(event.target.value)}
              placeholder="Enter the payment reference"
              minLength={8}
              maxLength={32}
              disabled={!QR_IMAGE_URL || submitting}
              required
            />
            <button type="submit" disabled={!QR_IMAGE_URL || submitting || !utr.trim()}>
              {submitting ? "Submitting…" : "Submit payment request"}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
            {!QR_IMAGE_URL && <small className="study-plan-qr-hint">Payment submission will open after the QR is added.</small>}
          </form>
          {message && <p className="study-plan-feedback is-success" role="status">{message}</p>}
          {error && <p className="study-plan-feedback is-error" role="alert">{error}</p>}
          <p className="study-plan-payment-footnote">Never share your UPI PIN or OTP. Keep your payment receipt until your request is reviewed.</p>
          </>}
        </aside>
      </div>
      </>}

      {access.isPaymentAdmin && (
        <section className="study-plan-admin-panel">
          <div className="study-plan-section-heading">
            <p className="study-plan-eyebrow">ADMIN · MANUAL UPI REVIEW</p>
            <h2>Payment requests</h2>
            <p>Match each UTR against your UPI account before approving access.</p>
          </div>
          {adminRequests.length === 0 ? (
            <div className="study-plan-admin-empty">No pending payment requests.</div>
          ) : (
            <div className="study-plan-admin-list">
              {adminRequests.map((item) => (
                <article className="study-plan-admin-request" key={item._id}>
                  <div className="study-plan-admin-person">
                    <strong>{item.name}</strong><span>{item.email}</span>
                  </div>
                  <div className="study-plan-admin-payment">
                    <strong>₹{item.amount}</strong><span>UTR: <code>{item.utr}</code></span>
                    <small>{new Date(item.createdAt).toLocaleString()}</small>
                  </div>
                  <div className="study-plan-admin-actions">
                    <button type="button" className="is-reject" disabled={Boolean(reviewingId)} onClick={() => reviewRequest(item._id, "reject")}>{reviewingId === item._id ? "Working…" : "Reject"}</button>
                    <button type="button" className="is-approve" disabled={Boolean(reviewingId)} onClick={() => reviewRequest(item._id, "approve")}>{reviewingId === item._id ? "Working…" : "Verify & grant 30 days"}</button>
                  </div>git add client/src/DSASheet.jsx client/src/DSASheet.css
                </article>
              ))}
            </div>
          )}
          {message && <p className="study-plan-feedback is-success" role="status">{message}</p>}
          {error && <p className="study-plan-feedback is-error" role="alert">{error}</p>}
        </section>
      )}
    </main>
  );
}

export default StudyPlan;
