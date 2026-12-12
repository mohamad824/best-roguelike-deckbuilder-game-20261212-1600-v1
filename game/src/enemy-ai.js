// Intent selection: each beast cycles its pattern with a little seeded jitter,
// so intents are readable plans, not dice rolls you cannot play around.
import { ENEMY_BY_ID } from "./enemy-catalog.js";

export function bossPhase(enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  if (!def.boss) return null;
  const frac = enemy.hp / enemy.maxHp;
  return def.phases.find((p) => frac > p.above) || def.phases[def.phases.length - 1];
}

export function chooseIntent(rng, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  const phase = bossPhase(enemy);
  const moves = phase ? phase.moves : def.moves;
  // Walk the pattern in order; occasionally repeat an attack for pressure.
  let move = moves[enemy.moveIndex % moves.length];
  enemy.moveIndex += 1;
  if (move.kind === "summon" && enemy.summonedOnce) move = { kind: "attack", n: 8 };
  const intent = { ...move };
  if ((intent.kind === "attack" || intent.kind === "bigAttack") && rng.chance(0.25)) intent.n += 1;
  enemy.intent = intent;
  return intent;
}

export function intentView(enemy) {
  const it = enemy.intent || { kind: "attack", n: 0 };
  const str = enemy.strength || 0;
  const weakMult = enemy.dampened > 0 ? 0.75 : 1;
  const dmg = Math.floor(((it.n || 0) + str) * weakMult);
  switch (it.kind) {
    case "attack": return { icon: "⚔", label: it.hits > 1 ? `${dmg}×${it.hits}` : `${dmg}`, kind: "attack", total: dmg * (it.hits || 1), text: `Attacks for ${dmg}${it.hits > 1 ? ` × ${it.hits}` : ""}` };
    case "bigAttack": return { icon: "☠", label: `${dmg}`, kind: "attack", total: dmg, text: `UNLEASHES ${dmg} damage!` };
    case "charge": return { icon: "◉", label: "CHARGE", kind: "charge", total: 0, text: "Charging a huge hit — block or kill it now!" };
    case "defend": return { icon: "▣", label: `${it.n}`, kind: "defend", total: 0, text: `Gains ${it.n} Block` };
    case "buff": return { icon: "⬆", label: `+${it.n}`, kind: "buff", total: 0, text: `Gains ${it.n} Strength` };
    case "debuffWeak": return { icon: "◍", label: `${it.n}`, kind: "debuff", total: 0, text: `Applies ${it.n} Dampened to you` };
    case "debuffVuln": return { icon: "✦", label: `${it.n}`, kind: "debuff", total: 0, text: `Applies ${it.n} Exposed to you` };
    case "summon": return { icon: "♟", label: "CALL", kind: "summon", total: 0, text: "Summons a minion" };
    case "stealEnergy": return { icon: "◎", label: `-${it.n}⚡`, kind: "debuff", total: 0, text: `Steals ${it.n} Energy next turn` };
    default: return { icon: "?", label: "", kind: "attack", total: 0, text: "" };
  }
}

export function incomingDamage(enemies) {
  return enemies.filter((e) => e.hp > 0).reduce((sum, e) => sum + intentView(e).total, 0);
}
