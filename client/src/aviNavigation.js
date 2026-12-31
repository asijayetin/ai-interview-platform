import { routeEntries } from "./workspaceRoutes.js";

// Only these in-app destinations may be opened by Avi.
const destinations = {
  dashboard: ["dashboard"],
  "interview-hub": ["ai mock interview", "ai mock interviews", "mock interview", "mock interviews", "ai interview", "interview hub"],
  "interview-library": ["interview library"],
  "resume-review": ["resume analyzer", "resume analyser"],
  "resume-builder": ["resume builder"],
  "jd-matcher": ["job description matcher", "jd matcher"],
  "question-library": ["question bank", "interview question bank"],
  "daily-practice": ["daily practice"],
  flashcards: ["flashcards", "flash cards"],
  assessments: ["assessments"],
  aptitude: ["aptitude"],
  "learning-roadmap": ["learning roadmap"],
  "dsa-sheet": ["dsa sheet", "dsa"],
  compiler: ["online compiler", "compiler"],
  practice: ["coding practice"],
  jobs: ["explore jobs"],
  "skill-analysis": ["skill analysis"],
  "interview-report": ["interview reports", "interview report"],
  "interview-history": ["interview history"],
  "weekly-progress": ["weekly progress"],
  "career-profile": ["career profile"],
  "career-goals": ["career goals"],
  upgrade: ["plans", "pricing", "payment page", "payments page", "payment", "checkout", "pricing page", "study plan plus"],
  "study-plan": ["study plan"],
  settings: ["settings"]
};
const normalize = text => String(text || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const known = new Set(routeEntries.map(([id]) => id));
// Include the real menu labels and route IDs so new workspace pages work automatically.
for (const [id, label] of routeEntries) {
  destinations[id] = [...new Set([...(destinations[id] || []), normalize(id), normalize(label)])];
}
function matches(text) {
  const normalized = " " + normalize(text) + " ";
  const found = Object.entries(destinations).flatMap(([id, names]) =>
    known.has(id) ? names.flatMap(name => {
      const start = normalized.indexOf(" " + name + " ");
      return start < 0 ? [] : [{id, start, end:start + name.length + 2}];
    }) : []);
  return [...new Set(found.filter(x => !found.some(y =>
    y.start <= x.start && y.end >= x.end && (y.start < x.start || y.end > x.end)
  )).map(x => x.id))];
}
// Chat commands often contain a typo or the Hindi shorthand "m" for me.
function closeToRedirect(word) {
  if (["redirect","navigate","reddurrect","reddurect","redurect"].includes(word)) return true;
  if (word.length < 6 || word.length > 11) return false;
  const target = "redirect";
  let previous = Array.from({length:target.length+1}, (_,i)=>i);
  for (let i=1;i<=word.length;i++) {
    const current=[i];
    for (let j=1;j<=target.length;j++)
      current[j]=Math.min(current[j-1]+1,previous[j]+1,previous[j-1]+(word[i-1]===target[j-1]?0:1));
    previous=current;
  }
  return previous[target.length]<=2;
}
function previousDestination(messages) {
  const previous=messages.at(-1);
  if(previous?.role!=="assistant")return null;
  const offered=[...new Set((previous.actions||[]).filter(a=>known.has(a.id)).map(a=>a.id))];
  if(offered.length===1)return offered[0];
  const offer=previous.content.split(/(?<=[.!?])\s+/).filter(s=>
    /(?:would you like|do you want|shall i|can i|want me to|opening|navigating|redirecting)/i.test(s)
  ).at(-1);
  const offeredNames=matches(offer);
  if(offeredNames.length===1)return offeredNames[0];
  const mentioned=matches(previous.content);
  if(mentioned.length===1)return mentioned[0];
  if(mentioned.length>1)return null;
  return null;
}
export function navigationIntent(question, messages = []) {
  const q = normalize(question);
  // Explicit commands resolve locally, without asking the AI to narrate navigation.
  const command=q.replace(/^(?:please |(?:can|could|will) you (?:please )?)/, "");
  const redirect=command.match(/^(?:redirect|navigate|open|go to|take me to|show me|re direct)(?:\s+|$)(.*)$/);
  if(redirect) {
    const target=redirect[1].replace(/^(?:me|m|us)(?:\s+|$)/,"")
      .replace(/^(?:to\s+)?(?:the\s+)?/,"").replace(/\s+(?:page|please|now)$/,"").trim();
    if(!target || /^(?:there|it)$/.test(target))return previousDestination(messages);
    const ids=matches(target);
    return ids.length===1?ids[0]:null;
  }
  if(/^(?:yes|yeah|yep|haan|han|ok|okay|sure) (?:please )?(?:redirect|navigate|open)(?: me| it| there)?$/.test(q)) {
    return previousDestination(messages);
  }
  const words=q.replace(/^please /,"").split(" ");
  if(closeToRedirect(words[0]) && ["me","m","there"].includes(words[1])) {
    const direct=matches(q);
    return direct.length===1?direct[0]:direct.length>1?null:previousDestination(messages);
  }
  if (/^(?:yes|yes please|yes open|yes open it|haan|han|haan karo|kar do|open it|go there)$/.test(q)) {
    const previous=messages.at(-1);
    if(previous?.role==="assistant" && /(?:would you like|do you want|shall i|can i|want me to|opening|navigating to|open .* now)/i.test(previous.content))
      return previousDestination(messages);
  }
  if (/^(?:please )?(?:redirect|reddur?ect|redirec?t|re direct|redirecte|redrect|redurect|navigate|take) (?:me|me there|there|to .+|me to .+)$/.test(q) ||
      /^(?:please )?(?:redirect me|take me there|navigate me|open it|go there)$/.test(q)) {
    const direct = matches(q);
    if (direct.length === 1) return direct[0];
    if (direct.length > 1) return null;
    const previous = messages.at(-1);
    if (previous?.role === "assistant") {
      const offered = previous.actions?.filter(a => known.has(a.id)) || [];
      if (offered.length === 1) return offered[0].id;
      const ids = matches(previous.content);
      if (ids.length === 1) return ids[0];
    }
    const lastUser = messages.findLast(m => m.role === "user");
    const ids = matches(lastUser?.content);
    return ids.length === 1 ? ids[0] : null;
  }
  if (/^(yes|yes please|yeah|yep|sure|okay|ok|please do|go ahead|take me there|open it|haan|ha|han|ji haan|kar do|haan kar do)$/.test(q)) {
    const previous = messages.at(-1);
    if (previous?.role !== "assistant" || !/(?:would you like|do you want|shall i|can i|want me to)[^.!?]*(?:open|navigate|take you|redirect)[^.!?]*\?/.test(previous.content.toLowerCase())) return null;
    const offer = previous.content.split(/(?<=[.!?])\s+/).filter(s => /(?:would you like|do you want|shall i|can i|want me to)/i.test(s)).at(-1);
    const ids = matches(offer);
    if (ids.length === 1) return ids[0];
    const offered = previous.actions?.filter(a => known.has(a.id)) || [];
    return offered.length === 1 ? offered[0].id : null;
  }
  if (/^(?:i want|i would like|take me to|open) (?:to (?:open|visit) )?(?:the )?(?:coding practice|dsa sheet|online compiler|interview reports|flashcards|mock interview)$/.test(q)) {
    const ids = matches(q);
    return ids.length === 1 ? ids[0] : null;
  }
  if (!/^(?:(?:please|can you|could you|will you|please can you) )?(?:open|go to|take me to|navigate to|redirect me to|show me the)\b/.test(q)) return null;
  const ids = matches(q);
  return ids.length === 1 ? ids[0] : null;
}
