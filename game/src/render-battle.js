// Enemy portraits (hand-drawn SVG silhouettes) and the battle arena.
import { intentView, bossPhase } from "./enemy-ai.js";
import { esc } from "./hud-and-hand.js";

const SHAPES = {
  crab: `<ellipse cx="100" cy="102" rx="58" ry="40"/><circle cx="34" cy="62" r="24"/><circle cx="166" cy="62" r="24"/><path d="M46 132 L20 152 M70 140 L52 158 M154 132 L180 152 M130 140 L148 158" stroke-width="9" fill="none"/>`,
  eel: `<path d="M18 118 Q60 40 104 84 Q142 120 184 52 L192 88 Q150 152 100 116 Q54 84 26 140 Z"/>`,
  moth: `<ellipse cx="52" cy="70" rx="48" ry="30" transform="rotate(-28 52 70)"/><ellipse cx="148" cy="70" rx="48" ry="30" transform="rotate(28 148 70)"/><ellipse cx="100" cy="96" rx="20" ry="46"/><path d="M92 52 Q76 24 58 18 M108 52 Q124 24 142 18" stroke-width="6" fill="none"/>`,
  golem: `<rect x="52" y="34" width="96" height="104" rx="14"/><rect x="24" y="58" width="30" height="72" rx="12"/><rect x="146" y="58" width="30" height="72" rx="12"/><circle cx="100" cy="22" r="16"/>`,
  wraith: `<path d="M100 14 Q152 34 148 92 L138 146 L118 122 L100 148 L82 122 L62 146 L52 92 Q48 34 100 14 Z"/>`,
  imp: `<circle cx="100" cy="88" r="46"/><path d="M62 58 L40 22 L78 42 M138 58 L160 22 L122 42"/><circle cx="52" cy="128" r="14"/><circle cx="148" cy="128" r="14"/>`,
  hound: `<ellipse cx="96" cy="104" rx="62" ry="36"/><circle cx="158" cy="72" r="30"/><path d="M140 50 L128 16 L158 40 M52 84 Q16 70 14 40" stroke-width="10" fill="none"/><path d="M60 136 L56 156 M128 136 L132 156" stroke-width="10" fill="none"/>`,
  serpent: `<path d="M30 146 Q30 92 84 92 Q140 92 138 52 Q137 22 168 18 L178 44 Q156 50 158 78 Q160 122 96 124 Q52 126 52 146 Z"/>`,
  warden: `<path d="M100 10 L152 44 L144 146 L56 146 L48 44 Z"/><rect x="78" y="118" width="44" height="26" rx="6"/><circle cx="100" cy="70" r="20"/>`,
  notary: `<path d="M64 146 L74 58 Q100 34 126 58 L136 146 Z"/><circle cx="100" cy="40" r="24"/><path d="M132 84 L172 44" stroke-width="8" fill="none"/><circle cx="176" cy="40" r="10"/>`,
  auditor: `<path d="M100 4 L162 40 L152 150 L48 150 L38 40 Z"/><path d="M62 30 L44 2 L86 18 M138 30 L156 2 L114 18" fill="#c9972f"/><path d="M100 44 L100 150 M64 96 L136 96" stroke="#7a1f2b" stroke-width="5" fill="none"/><circle cx="100" cy="122" r="17" fill="#c9972f"/><path d="M30 96 L8 140 M170 96 L192 140" stroke-width="12" fill="none"/>`,
};

const EYES = {
  crab: [84, 92], eel: [158, 74], moth: [92, 76], golem: [84, 66], wraith: [84, 72],
  imp: [84, 82], hound: [150, 66], serpent: [158, 34], warden: [88, 66], notary: [90, 38],
  auditor: [82, 68],
};

export function enemySvg(enemy) {
  const shape = SHAPES[enemy.shape] || SHAPES.imp;
  const boss = enemy.boss;
  const [ex, ey] = EYES[enemy.shape] || [84, 78];
  const gap = boss ? 36 : 30;
  const r = boss ? 8 : 6.5;
  return `<svg class="enemy-svg ${boss ? "boss-svg" : ""}" viewBox="0 0 200 162" aria-hidden="true">
    <g fill="${enemy.hue}" stroke="#0b2b33" stroke-width="4" stroke-linejoin="round">${shape}</g>
    <circle cx="${ex}" cy="${ey}" r="${r}" fill="#fff7e0"/>
    <circle cx="${ex + gap}" cy="${ey}" r="${r}" fill="#fff7e0"/>
    <circle cx="${ex}" cy="${ey}" r="3.2" fill="#12262e"/>
    <circle cx="${ex + gap}" cy="${ey}" r="3.2" fill="#12262e"/>
    <path d="M${ex + 2} ${ey + 24} Q${ex + gap / 2} ${ey + 14} ${ex + gap - 2} ${ey + 24}" stroke="#12262e" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export function enemyHtml(enemy, opts = {}) {
  const intent = intentView(enemy);
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const phase = bossPhase(enemy);
  const statuses = [
    enemy.ink > 0 ? `<span class="status ink">⬤ Ink ${enemy.ink}</span>` : "",
    enemy.exposed > 0 ? `<span class="status exposed">✦ Exposed ${enemy.exposed}</span>` : "",
    enemy.dampened > 0 ? `<span class="status dampened">◍ Dampened ${enemy.dampened}</span>` : "",
    enemy.strength > 0 ? `<span class="status strength">⬆ Str +${enemy.strength}</span>` : "",
    enemy.block > 0 ? `<span class="status block">▣ ${enemy.block}</span>` : "",
  ].join("");
  const dead = enemy.hp <= 0;
  return `<div class="enemy ${enemy.boss ? "boss" : ""} ${enemy.elite ? "elite" : ""} ${dead ? "dead" : ""} ${opts.targetable ? "targetable" : ""}"
      data-action="enemy" data-uid="${enemy.uid}" title="${esc(enemy.name)} — ${esc(intent.text)}">
    ${dead ? "" : `<div class="intent intent-${intent.kind} ${opts.lethalIntent ? "lethal-pulse" : ""}">
      <span class="intent-icon">${intent.icon}</span><span class="intent-label">${intent.label}</span>
    </div>`}
    ${enemySvg(enemy)}
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' <span class="elite-tag">ELITE</span>' : ""}</div>
    ${phase ? `<div class="boss-phase">${esc(phase.name)}</div>` : ""}
    <div class="enemy-hp"><div class="enemy-hp-fill" style="width:${hpPct}%"></div><span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span></div>
    <div class="enemy-status">${statuses}</div>
    ${opts.lethal ? `<div class="lethal-tag">LETHAL</div>` : ""}
  </div>`;
}

export function playerHtml(run) {
  const p = run.player;
  return `<div class="player-figure" id="player-figure">
    <svg class="player-svg" viewBox="0 0 200 162" aria-hidden="true">
      <path d="M62 150 L76 66 Q100 44 124 66 L138 150 Z" fill="#14586b" stroke="#0b2b33" stroke-width="4"/>
      <circle cx="100" cy="46" r="26" fill="#f2d8a7" stroke="#0b2b33" stroke-width="4"/>
      <path d="M70 34 Q100 8 130 34 L124 22 Q100 6 76 22 Z" fill="#c9972f" stroke="#0b2b33" stroke-width="3"/>
      <circle cx="90" cy="46" r="3.5" fill="#12262e"/><circle cx="110" cy="46" r="3.5" fill="#12262e"/>
      <path d="M90 60 Q100 66 110 60" stroke="#12262e" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="118" y="84" width="52" height="40" rx="5" fill="#f7ead0" stroke="#0b2b33" stroke-width="3" transform="rotate(8 144 104)"/>
      <path d="M128 96 L160 92 M128 106 L156 102" stroke="#14586b" stroke-width="3"/>
      <circle cx="66" cy="104" r="17" fill="#c9972f" stroke="#0b2b33" stroke-width="3"/>
      <text x="66" y="112" text-anchor="middle" font-size="18" fill="#0b2b33" font-weight="bold">§</text>
    </svg>
    <div class="enemy-name">The Last Tide-Clerk</div>
    <div class="enemy-status">
      ${p.block > 0 ? `<span class="status block">▣ Block ${p.block}</span>` : ""}
      ${p.strength > 0 ? `<span class="status strength">⚔ Str +${p.strength}</span>` : ""}
      ${p.exposed > 0 ? `<span class="status exposed">✦ Exposed ${p.exposed}</span>` : ""}
      ${p.dampened > 0 ? `<span class="status dampened">◍ Dampened ${p.dampened}</span>` : ""}
    </div>
  </div>`;
}
