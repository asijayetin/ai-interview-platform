import { loadDsaWorkspace } from "./dsaWorkspaceData";

export const PAID_STUDY_INTENT = "acevia-paid-study-intent";
const languages=new Set(["java","cpp","python","javascript","csharp"]);

export async function openPaidStudyPlan(onNavigate) {
  let language="";
  try {
    language=(await loadDsaWorkspace()).studyPlanLanguage || "";
  } catch { /* The Study Plan screen can retry loading the profile. */ }
  if(languages.has(language)) {
    sessionStorage.removeItem(PAID_STUDY_INTENT);
    onNavigate?.("dsa-sheet");
  } else {
    sessionStorage.setItem(PAID_STUDY_INTENT,"1");
    onNavigate?.("study-plan");
  }
}
