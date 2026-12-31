import { useEffect, useRef, useState } from "react";

const icons = {
  profile: "M20 21a8 8 0 0 0-16 0 M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
  logout: "M10 17v4H4V3h6v4 M9 12h12 M17 8l4 4-4 4"
};
export default function AccountMenu({ onNavigate, onLogout, onSupport }) {
  const [open,setOpen] = useState(false);
  const ref = useRef(null), trigger = useRef(null);
  let user = {};
  try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch { /* unavailable */ }
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = e => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", key); };
  }, [open]);
  const initials = (user.name || "User").trim().split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase();
  const icon = name => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;
  const go = id => { setOpen(false); onNavigate(id); };
  return <div className="av-account-menu" ref={ref}>
    <button ref={trigger} type="button" className="av-account-avatar" aria-label="Account menu" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
      {user.avatarUrl || user.profileImage ? <img src={user.avatarUrl || user.profileImage} alt=""/> : initials}
    </button>
    {open && <div className="av-account-popup">
      <div><strong>{user.name || "Your account"}</strong><small>{user.email}</small></div>
      <button onClick={()=>go("profile")}>{icon("profile")} Profile</button>
      <button onClick={()=>go("settings")}>{icon("settings")} Settings</button>
      <button onClick={()=>{setOpen(false);onSupport();}}>Help & support</button>
      <button className="av-account-logout" onClick={()=>{setOpen(false);onLogout();}}>{icon("logout")} Sign out</button>
    </div>}
  </div>;
}
