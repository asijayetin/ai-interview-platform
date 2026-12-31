import { getToken } from "./authStorage";

export const PAID_STUDY_INTENT = "acevia-paid-study-intent";
const api=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
const languages=new Set(["java","cpp","python","javascript","csharp"]);

export async function openPaidStudyPlan(onNavigate) {
  let language="";
  try {
    const response=await fetch(api+"/api/auth/me",{headers:{Authorization:"Bearer "+getToken()},cache:"no-store"});
    if(response.ok) language=(await response.json()).user?.studyPlanLanguage || "";
  } catch { /* The Study Plan screen can retry loading the profile. */ }
  if(languages.has(language)) {
    sessionStorage.removeItem(PAID_STUDY_INTENT);
    onNavigate?.("dsa-sheet");
  } else {
    sessionStorage.setItem(PAID_STUDY_INTENT,"1");
    onNavigate?.("study-plan");
  }
}
