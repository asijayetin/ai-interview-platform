import { useEffect, useRef } from "react";

const labels = ["COMMUNICATION", "AI FEEDBACK", "SYSTEM DESIGN", "READINESS", "ALGORITHMS", "TECHNICAL SKILLS", "ROLE MATCH", "INTERVIEW SCORE"];

export default function SignalField({ panel = false, intensity = "medium" }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!ctx) return;
    if (intensity === "off") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, time = 0;
    let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0, pull = 0, targetPull = 0;
    const move = event => {
      if (event.pointerType === "touch") return;
      const bounds = panel ? el.getBoundingClientRect() : { left: 0, top: 0 };
      targetX = event.clientX - bounds.left;
      targetY = event.clientY - bounds.top;
      if (!targetPull && pull < .01) { pointerX = targetX; pointerY = targetY; }
      targetPull = 1;
    };
    const leave = () => { targetPull = 0; };
    const focus = () => { if (document.hidden) leave(); };
    const resize = () => {
      const bounds = panel ? el.getBoundingClientRect() : null;
      width = bounds?.width || window.innerWidth;
      height = bounds?.height || window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };
    const wave = (x, row) => {
      const u = x / width;
      const t = Math.max(0, Math.min(1, u)), v = 1 - t;
      const base = height * (
        v*v*v * (.12 + row*.12) +
        3*v*v*t * (-.26 + row*.15 + Math.sin(time*.19+row*.35)*.07) +
        3*v*t*t * (.62 + row*.09 + Math.cos(time*.15+row*.41)*.09) +
        t*t*t * (.04 + row*.13)
      );
      // Nearby strands converge at the pointer, with a smooth falloff on both axes.
      const dx = (x - pointerX) / Math.max(180, width * .29);
      const influence = Math.exp(-2.6 * dx * dx) * pull;
      return base + (pointerY - base) * influence;
    };
    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      for (let row = 0; row < 8; row++) {
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, "rgba(20,184,166,.10)");
        gradient.addColorStop(.5, "rgba(94,234,212,.44)");
        gradient.addColorStop(1, "rgba(20,184,166,.10)");
        ctx.beginPath();
        for (let x = 0; x <= width + 8; x += 5) {
          const y = wave(x, row);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = gradient;
        ctx.lineWidth = row % 3 === 0 ? 1.5 : 1;
        ctx.stroke();
        const x = ((row * .173 + time * (.008 + row * .0007)) % 1) * width;
        const y = wave(x, row);
        ctx.save();
        ctx.shadowColor = "#5eead4";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#99f6e4";
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (width > 800 && row % 2 === 0) {
          const labelX = Math.min(width - 150, width * (.19 + row * .085));
          ctx.font = "9px ui-monospace, Consolas, monospace";
          ctx.fillStyle = "rgba(148,200,201,.48)";
          ctx.fillText(labels[row], labelX, wave(labelX, row) - 9);
        }
      }
      if (pull > .01) {
        const glow = ctx.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, 52);
        glow.addColorStop(0, `rgba(94,234,212,${.25 * pull})`);
        glow.addColorStop(.35, `rgba(8,145,178,${.12 * pull})`);
        glow.addColorStop(1, "rgba(8,145,178,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(pointerX - 52, pointerY - 52, 104, 104);
      }
    }
    const tick = stamp => {
      const dt = last ? Math.min(stamp - last, 50) : 16;
      time += dt / 1000;
      const ease = 1 - Math.exp(-dt / 85);
      pointerX += (targetX - pointerX) * ease;
      pointerY += (targetY - pointerY) * ease;
      pull += (targetPull - pull) * ease;
      last = stamp;
      draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
      else draw();
    };
    resize();
    update();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", focus);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", focus);
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, [panel, intensity]);
  return <div className={panel ? "ambient-field ambient-panel" : "ambient-field"} data-intensity={intensity} aria-hidden="true"><canvas ref={canvas} /></div>;
}
