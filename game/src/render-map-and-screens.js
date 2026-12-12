// Map, title, and end screens.
import { NODE_META, reachableIds, nodeById } from "./run-map.js";
import { esc } from "./hud-and-hand.js";

export function mapHtml(run) {
  const map = run.map;
  const cols = map.columns.length;
  const reach = new Set(reachableIds(map, run.currentNodeId));
  const pos = (n) => ({
    x: 4 + (n.col / (cols - 1)) * 92,
    y: 50 + (n.row - (n.rows - 1) / 2) * 33,
  });
  let lines = "";
  for (const n of map.nodes) {
    for (const targetId of n.edges) {
      const t = nodeById(map, targetId);
      const a = pos(n); const b = pos(t);
      const active = n.id === run.currentNodeId && reach.has(targetId);
      const walked = n.visited && t.visited;
      lines += `<line x1="${a.x * 10}" y1="${a.y * 5.2}" x2="${b.x * 10}" y2="${b.y * 5.2}"
        class="map-path ${active ? "active" : ""} ${walked ? "walked" : ""}"/>`;
    }
  }
  const nodes = map.nodes.map((n) => {
    const p = pos(n);
    const meta = NODE_META[n.type];
    const cls = ["map-node", "node-" + n.type];
    if (n.visited) cls.push("visited");
    if (n.id === run.currentNodeId) cls.push("current");
    if (reach.has(n.id)) cls.push("reachable");
    return `<button class="${cls.join(" ")}" data-action="node" data-id="${n.id}"
        style="left:${p.x}%;top:${p.y}%" title="${meta.label} — ${meta.blurb}" ${reach.has(n.id) ? "" : "disabled"}>
      <span class="node-icon">${meta.icon}</span><span class="node-label">${meta.label}</span>
    </button>`;
  }).join("");
  const legend = Object.entries(NODE_META).map(([type, m]) =>
    `<span class="legend-item node-${type}"><b>${m.icon}</b> ${m.label}</span>`).join("");
  const depth = run.currentNodeId === null ? 0 : nodeById(map, run.currentNodeId).col + 1;
  return `<section class="screen map-screen">
    <h2 class="screen-title">The Flooded Vault — choose your next room</h2>
    <p class="screen-sub">Depth ${depth} of ${cols}. Glowing rooms are reachable. Elites pay relics; rests keep you alive; the Auditor waits at the end.</p>
    <div class="map-board">
      <svg class="map-lines" viewBox="0 0 1000 520" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

export function titleHtml(seed) {
  return `<section class="screen title-screen">
    <div class="title-art" aria-hidden="true">
      <div class="title-moon"></div>
      <svg class="title-waves" viewBox="0 0 1200 220" preserveAspectRatio="none">
        <path d="M0 90 Q150 40 300 90 T600 90 T900 90 T1200 90 L1200 220 L0 220 Z" fill="#0e4a5c" opacity="0.85"/>
        <path d="M0 130 Q150 84 300 130 T600 130 T900 130 T1200 130 L1200 220 L0 220 Z" fill="#08303e"/>
        <path d="M0 168 Q150 128 300 168 T600 168 T900 168 T1200 168 L1200 220 L0 220 Z" fill="#051e28"/>
      </svg>
      <div class="title-cards"><span>⚔</span><span>▣</span><span>✒</span><span>♛</span></div>
    </div>
    <h1 class="game-title">TIDEBOUND<br/>LEDGER</h1>
    <p class="title-tag">You are the last tide-clerk of a drowned counting-house. Fight ledger-beasts with stamped paper cards, chart the flooded vault, and defeat <b>THE AUDITOR OF DEPTHS</b> before the ledger closes.</p>
    <div class="howto">
      <div><h3>WIN / LOSE</h3><p>Cross 8 columns of rooms and beat the Auditor. If your HP hits 0, the tide takes the ledger — run over.</p></div>
      <div><h3>COMBAT</h3><p>3 Energy per turn. Click a card, then an enemy. Intents above enemies show their next move — plan Block, Ink and Stamp combos around them.</p></div>
      <div><h3>KEYS</h3><p><b>1–5</b> select card · <b>Space</b> end turn · <b>Esc</b> cancel/pause · <b>M</b> mute · <b>R</b> restart</p></div>
    </div>
    <button class="big-btn" data-action="start">▶ &nbsp;BEGIN THE RUN</button>
    <p class="title-seed">seed <b>${esc(seed)}</b> — same seed, same map and draws. Add <code>?seed=anything</code> to the URL for a new run.</p>
  </section>`;
}

export function endHtml(run, won) {
  const s = run.stats;
  const minutes = Math.max(0, Math.round((Date.now() - run.startedAt) / 1000));
  const time = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  const score = s.damageDealt + s.kills * 40 + run.relics.length * 60 + (won ? 500 : 0) + Math.max(0, run.player.hp) * 4;
  const grade = !won ? "—" : score >= 1500 ? "S" : score >= 1150 ? "A" : score >= 850 ? "B" : "C";
  return `<section class="screen end-screen ${won ? "won" : "lost"}">
    <div class="end-stamp">${won ? "LEDGER BALANCED" : "LEDGER LOST"}</div>
    <h2 class="screen-title">${won ? "The Auditor is stamped, filed, and sunk." : "The tide closes over the counting-house."}</h2>
    ${won ? `<div class="grade">GRADE <span>${grade}</span></div>` : ""}
    <div class="end-stats">
      <div><b>${s.turns}</b><span>turns</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${s.kills}</b><span>beasts filed</span></div>
      <div><b>${run.relics.length}</b><span>relics</span></div>
      <div><b>${run.deck.length}</b><span>deck size</span></div>
      <div><b>${time}</b><span>time</span></div>
      <div><b>${score}</b><span>score</span></div>
    </div>
    <button class="big-btn" data-action="restart">↻ &nbsp;NEW RUN (R)</button>
    <p class="title-seed">seed ${esc(run.seed)}</p>
  </section>`;
}
