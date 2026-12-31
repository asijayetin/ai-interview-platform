import { useEffect, useRef } from "react";
import { FileText, Code, Mic, MessageSquare, BarChart3, Target } from "lucide-react";
import "./WorkspaceStory.css";

const features = [
  { title: "Resume review", detail: "Spot skill gaps", icon: FileText, visual: "lines" },
  { title: "Voice interviews", detail: "Practise speaking", icon: Mic, visual: "wave" },
  { title: "Coding practice", detail: "Solve and test", icon: Code, visual: "code" },
  { title: "Mock interviews", detail: "Rehearse your answers", icon: MessageSquare, visual: "lines" },
  { title: "Skill insights", detail: "Track your progress", icon: BarChart3, visual: "bars" },
  { title: "Focused practice", detail: "Build a study path", icon: Target, visual: "target" },
];

function FeatureCard({ feature, index }) {
  const Icon = feature.icon;
  return <article className={`av-story-card av-story-card-${index}`}>
    <div className="av-story-card-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true"/></div>
    <div className="av-story-card-copy"><strong>{feature.title}</strong><small>{feature.detail}</small></div>
    <div className={`av-story-mini av-story-mini-${feature.visual}`} aria-hidden="true">
      {feature.visual === "code" ? "‹/›" : feature.visual === "target" ? "◎" :
        Array.from({ length: 5 }, (_, i) => <i key={i} style={{ "--mini-index": i }}/>)}
    </div>
  </article>;
}

export default function WorkspaceStory({ onStart }) {
  const section = useRef(null);
  const stage = useRef(null);
  useEffect(() => {
    const element = section.current;
    const scene = stage.current;
    if (!element || !scene) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cards = [...scene.querySelectorAll(".av-story-card")];
    let frame = 0;
    let pointer = null;
    const clamp = value => Math.max(0, Math.min(1, value));
    const update = () => {
      frame = 0;
      if (motion.matches) {
        cards.forEach(card => card.style.removeProperty("--story-reveal"));
        scene.style.removeProperty("--scene-reveal");
        return;
      }
      const rect = scene.getBoundingClientRect();
      const height = window.innerHeight;
      const enter = clamp((height - rect.top) / (height * .48));
      const exit = clamp(rect.bottom / (height * .32));
      const scrollReveal = Math.min(enter, exit);
      let proximity = 0;
      if (pointer) {
        const dx = Math.max(rect.left - pointer.x, 0, pointer.x - rect.right);
        const dy = Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom);
        proximity = 1 - clamp(Math.hypot(dx, dy) / 150);
      }
      const reveal = Math.max(scrollReveal, proximity);
      scene.style.setProperty("--scene-reveal", String(reveal));
      cards.forEach((card, index) => {
        const value = Math.max(proximity, clamp((scrollReveal - index * .045) / .775));
        card.style.setProperty("--story-reveal", String(value));
      });
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const move = event => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const leave = () => { pointer = null; schedule(); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    motion.addEventListener("change", schedule);
    update();
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", schedule);
      cards.forEach(card => card.style.removeProperty("--story-reveal"));
      scene.style.removeProperty("--scene-reveal");
    };
  }, []);
  return <section ref={section} className="av-story" aria-labelledby="av-story-title">
    <header className="av-story-heading">
      <p className="av-kicker">THE ACEVIA WORKSPACE</p>
      <h2 id="av-story-title">Your preparation. <em>All in one place.</em></h2>
      <p>From your first resume review to your next technical round, keep your practice connected.</p>
    </header>
    <div className="av-story-stage" ref={stage}>
      <div className="av-story-orbit" aria-hidden="true"><i/><i/><i/></div>
      <div className="av-story-person" aria-hidden="true">
        <img src="/learner-workspace.webp" alt="" width="755" height="850" loading="lazy" decoding="async"/>
      </div>
      {features.map((feature, index) => <FeatureCard key={feature.title} feature={feature} index={index}/>)}
    </div>
    <div className="av-story-action"><button type="button" className="av-primary" onClick={onStart}>Explore your workspace <span>→</span></button></div>
  </section>;
}
