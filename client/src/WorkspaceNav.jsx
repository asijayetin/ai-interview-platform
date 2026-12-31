import { useEffect, useMemo, useRef, useState } from "react";
import { getToken } from "./authStorage";
import BrandMark from "./BrandMark";
import { workspaceGroups } from "./workspaceRoutes";
import AccountMenu from "./AccountMenu";
import { localTimeDetails, useLocalTime } from "./localTime";

const groups = Object.fromEntries(Object.entries(workspaceGroups).map(([name, entries]) =>
  [name, entries.map(([id, title, icon]) => [id, title, icon])]));
const accountLinks = [
  ["profile", "My profile", "user"], ["edit-profile", "Edit profile", "user"],
  ["upgrade", "Plans & billing", "card"], ["settings", "Settings", "settings"],
  ["privacy", "Privacy", "shield"]
];
const icons = {
  grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  mic:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4",
  file:"M6 3h8l5 5v13H6z M14 3v6h5 M9 13h7 M9 17h7",
  book:"M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1z M12 6v14",
  spark:"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
  code:"M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18",
  chart:"M3 21h18 M6 17v-5 M12 17V7 M18 17V3",
  card:"M3 5h18v14H3z M3 10h18 M7 15h4",
  settings:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M17 7l2-2 M5 19l2-2",
  user:"M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21a8 8 0 0 1 16 0",
  shield:"M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z",
  search:"M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15 M16 16l5 5"
};
export function NavIcon({name}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name] || icons.grid}/></svg>;
}
const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
export default function WorkspaceNav({currentPage, onNavigate, onLogout}) {
  const date = useLocalTime();
  const { city, time, offset } = localTimeDetails(date);
  const [menu, setMenu] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(0);
  const [access, setAccess] = useState(null);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  const [recent, setRecent] = useState(() => { try { return JSON.parse(sessionStorage.getItem("acevia-recent") || "[]"); } catch { return []; } });
  const nav = useRef(null), input = useRef(null), trigger = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => fetch(api + "/api/payments/subscription", { headers: { Authorization: "Bearer " + getToken() }, signal: controller.signal, cache:"no-store" })
      .then(r => r.ok ? r.json() : null).then(setAccess).catch(() => {});
    refresh(); window.addEventListener("acevia-plan-updated",refresh);
    return () => {controller.abort();window.removeEventListener("acevia-plan-updated",refresh);};
  }, [currentPage]);
  useEffect(() => {
    const key = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); setMenu(null); setDrawer(false); setQuery(""); setActive(0);
      }
      if (e.key === "Escape") { setMenu(null); setDrawer(false); setQuery(null); trigger.current?.focus(); }
    };
    const outside = e => { if (!nav.current?.contains(e.target)) { setMenu(null); setDrawer(false); } };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", outside); };
  }, []);
  const paletteOpen = query !== null;
  useEffect(() => { if (paletteOpen) input.current?.focus(); }, [paletteOpen]);
  const go = id => {
    const next = [id, ...recent.filter(x => x !== id)].slice(0, 6);
    setRecent(next); sessionStorage.setItem("acevia-recent", JSON.stringify(next));
    setMenu(null); setDrawer(false); setQuery(null);
    onNavigate(id);
  };
  const searchable = useMemo(() => [
    ["dashboard","Dashboard","grid","Workspace"],
    ...Object.entries(groups).flatMap(([group,items]) => items.filter(x => x[1] !== "Progress").map(x => [x[0],x[1],x[2],group])),
    ...accountLinks.map(x => [x[0],x[1],x[2],"Account"])
  ], []);
  const results = query?.trim()
    ? searchable.filter(x => (x[1] + " " + x[3]).toLowerCase().includes(query.toLowerCase().trim()))
    : [...recent.map(id => searchable.find(x => x[0] === id)).filter(Boolean), ...searchable.filter(x => !recent.includes(x[0]))];
  const openSearch = e => { trigger.current = e.currentTarget; setMenu(null); setDrawer(false); setQuery(""); setActive(0); };
  const toggle = name => setMenu(old => old === name ? null : name);
  const item = ([id,title,icon,description]) => <button type="button" key={title} className="av-nav-item" aria-current={currentPage === id ? "page" : undefined} onClick={() => go(id)}>
    <span className="av-nav-icon"><NavIcon name={icon}/></span><span><strong>{title}</strong>{description && <small>{description}</small>}</span>
  </button>;
  return <>
    <header className="av-topbar" ref={nav}>
      <div className="av-time-bar">
        <span>ACEVIA WORKSPACE</span>
        <time dateTime={date.toISOString()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z"/></svg>{city} <strong>{time}</strong> <span>{offset}</span></time>
      </div>
      <div className="av-topbar-inner">
        <button className="av-wordmark" onClick={() => go("dashboard")} aria-label="Acevia dashboard"><BrandMark/><span>Acevia</span></button>
        <nav className="av-desktop-nav" aria-label="Workspace navigation" onKeyDown={e => {
          if (!["ArrowDown","ArrowUp"].includes(e.key)) return;
          const wrap = e.target.closest(".av-nav-wrap");
          if (!wrap) return;
          const links = [...wrap.querySelectorAll(".av-nav-item")];
          if (!links.length) return;
          e.preventDefault();
          const index = links.indexOf(document.activeElement);
          links[(index + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length]?.focus();
        }}>
          <button className="av-nav-trigger" aria-current={currentPage === "dashboard" ? "page" : undefined} onClick={() => go("dashboard")}>Dashboard</button>
          {Object.entries(groups).map(([name,links]) => <div className="av-nav-wrap" key={name}>
            <button className="av-nav-trigger" aria-expanded={menu === name} aria-controls={"nav-"+name} onClick={() => toggle(name)}>{name}<span className="av-chevron">⌄</span></button>
            {menu === name && <div className="av-nav-pop" id={"nav-"+name}><p>{name}</p>{links.map(item)}</div>}
          </div>)}
        </nav>
        <div className="av-nav-actions">
          <button className="av-search-trigger" onClick={openSearch}><NavIcon name="search"/><span>Search</span><kbd>⌘ K</kbd></button>
          <button className="av-nav-control" aria-label="Notifications" onClick={()=>go("notifications")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4"/></svg></button>
          <button className="av-nav-control" aria-label={theme==="dark"?"Switch to light theme":"Switch to dark theme"} onClick={()=>{
            const next=theme==="dark"?"light":"dark"; document.documentElement.dataset.theme=next; localStorage.setItem("acevia-theme",next); setTheme(next);
          }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={theme==="dark"?"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2":"M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11"}/></svg></button>
          <button className="av-plan-trigger" onClick={() => go("upgrade")}>{access?.isActive ? "Active plan" : "Plans"} <span>↗</span></button>
          {access?.isActive && <span className="av-nav-credit">{access.testCredits || 0} test credits</span>}
          {access?.isPaymentAdmin && <button className="av-plan-trigger" onClick={()=>go("organizer")}>Payment review</button>}
          <AccountMenu onNavigate={go} onLogout={onLogout}/>
          <button className="av-mobile-trigger" aria-label="Open navigation" aria-expanded={drawer} onClick={() => {setDrawer(!drawer); setMenu(null);}}>☰</button>
        </div>
      </div>
      {drawer && <div className="av-mobile-drawer"><button onClick={() => go("dashboard")}>Dashboard</button>
        {Object.entries(groups).map(([name,links]) => <section key={name}><p>{name}</p>{links.map(item)}</section>)}</div>}
    </header>
    {query !== null && <div className="av-command-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) {setQuery(null); trigger.current?.focus();} }}>
      <section className="av-command" role="dialog" aria-modal="true" aria-label="Search workspace" onKeyDown={e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setActive(n => results.length ? (n + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0); }
        if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active][0]); }
        if (e.key === "Tab") { e.preventDefault(); input.current?.focus(); }
      }}>
        <div className="av-command-input"><NavIcon name="search"/><input ref={input} value={query} placeholder="Search workspace…" onChange={e => {setQuery(e.target.value); setActive(0);}} aria-label="Search destinations"/><button onClick={() => {setQuery(null); trigger.current?.focus();}}>Esc</button></div>
        <div className="av-command-results">{results.length ? results.map(([id,title,icon,group], i) => <button key={id} className={i === active ? "is-active" : ""} onMouseEnter={() => setActive(i)} onClick={() => go(id)}><NavIcon name={icon}/><span>{title}</span><small>{group}</small></button>) : <p>No matching destinations.</p>}</div>
        <footer>↑ ↓ Navigate <span>↵ Open</span></footer>
      </section>
    </div>}
  </>;
}
