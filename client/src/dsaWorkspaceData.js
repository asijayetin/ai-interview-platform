import { getToken } from "./authStorage";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");
let cached = null;
let pending = null;
const maxAge = 15000;

export function getCachedDsaWorkspace() {
  const token = getToken();
  return token && cached?.token === token && Date.now() - cached.time < maxAge ? cached.data : null;
}

export function invalidateDsaWorkspace() {
  cached = null;
  pending = null;
}

// Revalidate access when an organizer changes a learner's account elsewhere.
export function watchDsaWorkspace(onUpdate) {
  let active = true;
  const refresh = () => {
    if (!active || document.visibilityState === "hidden" || !getToken()) return;
    invalidateDsaWorkspace();
    loadDsaWorkspace().then(data => { if (active) onUpdate(data); }).catch(() => {});
  };
  const timer = window.setInterval(refresh, 15000);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    active = false;
    window.clearInterval(timer);
    window.removeEventListener("focus", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export function loadDsaWorkspace() {
  const token = getToken();
  if (!token) return Promise.reject(new Error("Please sign in again."));
  const data = getCachedDsaWorkspace();
  if (data) return Promise.resolve(data);
  if (pending?.token === token) return pending.promise;
  const request = { token };
  request.promise = fetch(api + "/api/payments/subscription", {
    headers: { Authorization: "Bearer " + token }, cache: "no-store",
  }).then(async response => {
    if (!response.ok) throw new Error("Could not load DSA access.");
    const result = await response.json();
    if (getToken() === token && pending === request) cached = { token, data: result, time: Date.now() };
    return result;
  }).finally(() => { if (pending === request) pending = null; });
  pending = request;
  return request.promise;
}
