export function getToken() {
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}
export function saveToken(token, remember = true) {
  sessionStorage.removeItem("token");
  localStorage.removeItem("token");
  (remember ? localStorage : sessionStorage).setItem("token", token);
}
export function clearToken() {
  sessionStorage.removeItem("token");
  localStorage.removeItem("token");
}
