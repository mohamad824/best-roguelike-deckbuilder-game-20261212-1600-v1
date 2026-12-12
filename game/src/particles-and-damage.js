// Floating combat text, ink-splash particles, and the flying stamp.
export function floatText(layer, x, y, text, cls = "") {
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "float-text " + cls;
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

export function burst(layer, x, y, color = "#ffd166", count = 14) {
  if (!layer) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 34 + Math.random() * 66;
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.style.background = color;
    p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    p.style.setProperty("--dy", Math.sin(angle) * dist - 26 + "px");
    layer.appendChild(p);
    setTimeout(() => p.remove(), 720);
  }
}

export function flyStamp(layer, fromEl, toEl, label) {
  if (!layer || !fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "fly-stamp";
  el.textContent = label;
  el.style.left = a.left + a.width / 2 - 34 + "px";
  el.style.top = a.top + "px";
  layer.appendChild(el);
  el.animate([
    { transform: "translate(0,0) rotate(-8deg) scale(1)", opacity: 1 },
    { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - a.top - 30}px) rotate(10deg) scale(1.35)`, opacity: 0.95 },
  ], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
  setTimeout(() => el.remove(), 320);
}

export function shake(stage) {
  if (!stage) return;
  stage.classList.remove("shake");
  void stage.offsetWidth;
  stage.classList.add("shake");
}

export function centerOf(el) {
  if (!el) return { x: innerWidth / 2, y: innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 3 };
}
