import { getToken } from "./authStorage";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");
let cached = null;
let pending = null;
const maxAge = 5000;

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
  let revision = 0;
  let controller;
  let reconnect;
  const refresh = () => {
    if (!active || document.visibilityState === "hidden" || !getToken()) return;
    const current = ++revision;
    invalidateDsaWorkspace();
    loadDsaWorkspace().then(data => { if (active && current === revision) onUpdate(data); }).catch(() => {});
  };
  // The stream handles changes on this server. Periodic revalidation also covers
  // changes made on another server instance or while the stream was offline.
  const connect = async () => {
    const token = getToken();
    if (!active || !token) return;
    controller = new AbortController();
    try {
      const response = await fetch(api + "/api/payments/subscription/events", {
        headers: { Authorization: "Bearer " + token }, signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error("Stream unavailable");
      refresh();
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (active) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const messages = buffer.split("\n\n");
        buffer = messages.pop() || "";
        if (messages.some(message => message.includes("event: access-changed"))) refresh();
      }
    } catch { /* Reconnect after a network interruption. */ }
    if (active) reconnect = window.setTimeout(connect, 5000);
  };
  connect();
  const timer = window.setInterval(refresh, 5000);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    active = false;
    controller?.abort();
    window.clearTimeout(reconnect);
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
