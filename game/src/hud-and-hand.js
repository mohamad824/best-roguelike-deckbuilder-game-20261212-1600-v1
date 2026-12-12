// Card faces, the fanned hand, and the top HUD bar.
import { cardView } from "./card-catalog.js";
import { RELIC_BY_ID } from "./relic-catalog.js";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const TYPE_LABEL = { attack: "ATTACK", skill: "SKILL", power: "POWER" };

export function cardHtml(instance, opts = {}) {
  const card = cardView(instance);
  const cls = ["card", "rarity-" + card.rarity, "type-" + card.type];
  if (opts.selected) cls.push("selected");
  if (opts.unplayable) cls.push("unplayable");
  if (opts.mini) cls.push("mini");
  const keywords = [
    card.exhaust ? "Exhaust" : "",
    card.retain ? "Retain" : "",
  ].filter(Boolean).join(" · ");
  return `<button class="${cls.join(" ")}" data-action="${opts.action || "card"}" data-uid="${instance.uid ?? ""}" data-card-id="${card.id}"
      ${opts.style ? `style="${opts.style}"` : ""} title="${esc(card.name)} — ${esc(card.text)}">
    <span class="card-cost">${card.cost}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art art-${card.type}"><span class="card-icon">${card.icon}</span></span>
    <span class="card-type">${TYPE_LABEL[card.type]}${keywords ? " · " + keywords : ""}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : ""}
    ${opts.price !== undefined ? `<span class="card-price">◎ ${opts.price} gold</span>` : ""}
  </button>`;
}

export function handHtml(battle, selectedUid) {
  const n = battle.hand.length;
  return battle.hand.map((inst, i) => {
    const view = cardView(inst);
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 4.5;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(inst, {
      selected: inst.uid === selectedUid,
      unplayable: view.cost > battle.energy,
      keyHint: i < 5 ? String(i + 1) : "",
      style: `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${i + 1}`,
    });
  }).join("");
}

export function hudHtml(run, extra = "") {
  const p = run.player;
  const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`;
  }).join("");
  return `<header class="hud">
    <div class="hud-title">TIDEBOUND LEDGER</div>
    <div class="hud-hp">
      <span class="hud-heart">♥</span>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span>${p.hp} / ${p.maxHp}</span></div>
      ${p.block > 0 ? `<span class="hud-block">▣ ${p.block} Block</span>` : ""}
      ${p.strength > 0 ? `<span class="hud-buff">⚔ +${p.strength} Str</span>` : ""}
      ${p.exposed > 0 ? `<span class="hud-debuff">✦ Exposed ${p.exposed}</span>` : ""}
      ${p.dampened > 0 ? `<span class="hud-debuff">◍ Dampened ${p.dampened}</span>` : ""}
    </div>
    <div class="hud-mid">${relics || '<span class="relic-none">no relics yet</span>'}</div>
    <div class="hud-right">
      <span class="hud-gold">◎ ${run.gold} gold</span>
      <button class="hud-btn" data-action="deck">Deck ${run.deck.length}</button>
      <span class="hud-seed" title="Seed — same seed, same run">seed ${esc(run.seed)}</span>
      ${extra}
    </div>
  </header>`;
}
