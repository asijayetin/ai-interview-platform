// Shared motion parameters for every dashboard curve.
const RADIUS = 95;
const PULL = 0.30;
const SPRING = 12;
const DAMPING = 1;
const PARTICLE_SPEED = 32;

export function stepSpring(state, target, dt) {
  state.velocity += (SPRING * SPRING * (target - state.value)
    - 2 * DAMPING * SPRING * state.velocity) * dt;
  state.value += state.velocity * dt;
}

function nearestOnPath(points, x, y) {
  let distance = Infinity, position = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < distance) { distance = d; position = i - 1 + t; }
  }
  return { distance, position };
}

function particleAt(points, distance) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = lengths.at(-1) || 1;
  const at = ((distance % total) + total) % total;
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < at) i++;
  const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  return {
    x: points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
    y: points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t,
    opacity: Math.min(1, at / 28, (total - at) / 28) * 0.75,
  };
}

export function startDashboardMotion({ element, curves, sampleCurve, spline, paths, labelPaths, dots, texts, highlights }) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let lines = [], mouse = null, frame = 0, last = 0, elapsed = 0, ripple = null, wasNear = false;
  const spring = () => ({ value: 0, velocity: 0 });
  const resize = () => {
    const width = element.clientWidth, height = element.clientHeight;
    lines = curves.map(curve => {
      const base = sampleCurve(curve, width, height);
      return { base, points: base, offsets: base.map(() => [spring(), spring()]), light: spring() };
    });
    render(0);
  };
  function render(dt) {
    // Fixed-size substeps keep the same damping at different display refresh rates.
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const step = dt / steps;
    lines.forEach((line, index) => {
      const distance = mouse ? nearestOnPath(line.base, ...mouse).distance : Infinity;
      const brightness = Math.exp(-(distance * distance) / (2 * RADIUS * RADIUS));
      for (let n = 0; n < steps; n++) {
        line.base.forEach(([x, y], i) => {
          const dx = mouse ? mouse[0] - x : 0, dy = mouse ? mouse[1] - y : 0;
          const weight = mouse ? Math.exp(-(dx * dx + dy * dy) / (2 * RADIUS * RADIUS)) : 0;
          stepSpring(line.offsets[i][0], dx * PULL * weight, step);
          stepSpring(line.offsets[i][1], dy * PULL * weight, step);
        });
        stepSpring(line.light, brightness, step);
      }
      line.points = line.base.map(([x, y], i) => {
        const drift = Math.sin(elapsed * 0.35 + index * 0.8 + i / (line.base.length - 1) * 3) * 2;
        return [x + line.offsets[i][0].value, y + line.offsets[i][1].value + drift];
      });
      const path = paths.current[index];
      if (!path) return;
      const d = spline(line.points);
      path.setAttribute("d", d);
      path.style.opacity = String(0.55 + line.light.value * 0.32);
      const reversed = line.base[0][0] > line.base.at(-1)[0];
      labelPaths.current[index]?.setAttribute("d", spline(reversed ? [...line.points].reverse() : line.points));
      texts.current[index]?.forEach(text => { if (text) text.style.opacity = String(0.35 + line.light.value * 0.22); });
      const highlight = highlights.current[index];
      if (highlight) {
        highlight.setAttribute("d", d);
        let strength = 0, position = 0;
        if (ripple) {
          const age = elapsed - ripple.time;
          const near = nearestOnPath(line.points, ripple.x, ripple.y);
          const center = near.position / (line.points.length - 1) * 100;
          const spread = age * 22;
          strength = Math.exp(-Math.pow(near.distance / RADIUS, 2)) * Math.exp(-age * 2.5);
          position = Math.max(0, Math.min(100, center + spread));
        }
        highlight.style.opacity = String(strength * 0.45);
        highlight.setAttribute("stroke-dashoffset", String(3 - position));
      }
      const dot = dots.current[index];
      if (dot) {
        const p = particleAt(line.points, elapsed * PARTICLE_SPEED + index * 73);
        dot.setAttribute("cx", p.x);
        dot.setAttribute("cy", p.y);
        dot.setAttribute("opacity", p.opacity);
      }
    });
  }
  const move = e => {
    if (e.pointerType === "touch" || media.matches) return;
    mouse = [e.clientX, e.clientY];
    const near = lines.some(line => nearestOnPath(line.points, ...mouse).distance < 12);
    if (near && !wasNear) ripple = { x: mouse[0], y: mouse[1], time: elapsed };
    wasNear = near;
  };
  const leave = () => { mouse = null; wasNear = false; };
  const tick = time => {
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    elapsed += dt;
    if (ripple && elapsed - ripple.time > 2) ripple = null;
    render(dt);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (!document.hidden && !media.matches) frame = requestAnimationFrame(tick);
    else {
      leave(); ripple = null;
      lines.forEach(line => {
        line.offsets.forEach(pair => pair.forEach(s => { s.value = 0; s.velocity = 0; }));
        line.light.value = 0; line.light.velocity = 0;
      });
      render(0);
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  resize();
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  document.addEventListener("visibilitychange", sync);
  media.addEventListener("change", sync);
  sync();
  return () => {
    cancelAnimationFrame(frame); observer.disconnect();
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    window.removeEventListener("blur", leave);
    document.removeEventListener("visibilitychange", sync);
    media.removeEventListener("change", sync);
  };
}
