import { useRef, useState } from "react";
import "./CodingWorkspace.css";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function CodingWorkspace({ toolbar, description, editor, results }) {
  const main = useRef(null);
  const right = useRef(null);
  const [leftWidth, setLeftWidth] = useState(40);
  const [editorHeight, setEditorHeight] = useState(62);
  const [dragging, setDragging] = useState("");

  const resize = (axis, event) => {
    const rect = (axis === "x" ? main : right).current?.getBoundingClientRect();
    if (!rect) return;
    if (axis === "x") setLeftWidth(clamp((event.clientX - rect.left) / rect.width * 100, 25, 65));
    else setEditorHeight(clamp((event.clientY - rect.top) / rect.height * 100, 30, 80));
  };
  const divider = axis => <div className={`coding-divider coding-divider-${axis}`} role="separator" tabIndex={0}
    aria-label={axis === "x" ? "Resize problem panel" : "Resize editor panel"}
    aria-orientation={axis === "x" ? "vertical" : "horizontal"}
    aria-valuemin={axis === "x" ? 25 : 30} aria-valuemax={axis === "x" ? 65 : 80}
    aria-valuenow={Math.round(axis === "x" ? leftWidth : editorHeight)}
    onPointerDown={event => { if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); setDragging(axis); event.preventDefault(); }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) resize(axis, event); }}
    onLostPointerCapture={() => setDragging("")}
    onKeyDown={event => {
      const direction = axis === "x" ? ({ ArrowLeft: -2, ArrowRight: 2 })[event.key] : ({ ArrowUp: -2, ArrowDown: 2 })[event.key];
      if (!direction) return;
      event.preventDefault();
      if (axis === "x") setLeftWidth(n => clamp(n + direction, 25, 65));
      else setEditorHeight(n => clamp(n + direction, 30, 80));
    }} />;

  return <section className={`coding-workspace${dragging ? ` is-resizing resize-${dragging}` : ""}`} aria-label="Coding workspace"
    style={{ "--left-width": `${leftWidth}%`, "--editor-height": `${editorHeight}%` }}>
    <header className="coding-workspace-toolbar">{toolbar}</header>
    <div className="coding-workspace-main" ref={main}>
      <section className="coding-workspace-description" aria-label="Problem description">{description}</section>
      {divider("x")}
      <div className="coding-workspace-right" ref={right}>
        <section className="coding-workspace-editor" aria-label="Code editor">{editor}</section>
        {divider("y")}
        <section className="coding-workspace-results" aria-label="Test results">{results}</section>
      </div>
    </div>
  </section>;
}
