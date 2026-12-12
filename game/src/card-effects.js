// Resolves a played card's effect list against the battle.
// ctx: { run, battle, rng, events, target } — events drive floating numbers and sound.
import { damageEnemy, drawCards, livingEnemies } from "./combat-engine.js";

export function stampActive(battle, card) {
  return battle.lastType !== null && battle.lastType !== card.type;
}

export function previewDamage(run, battle, card, target) {
  // Best single-target damage this card would deal right now (for LETHAL tags).
  let total = 0;
  let rawTotal = 0; // Ink Detonation ignores Strength/Exposed, like applyCard
  for (const ef of card.effects) {
    if (ef.k === "damage") total += ef.n * (ef.hits || 1);
    if (ef.k === "stampDamage" && stampActive(battle, card)) total += ef.n;
    if (ef.k === "damagePerBlock") total += run.player.block + (ef.bonus || 0);
    if (ef.k === "damagePerPlayed") total += ef.n * battle.cardsPlayedTurn;
    if (ef.k === "inkDetonate" && target) rawTotal += ef.n * target.ink;
  }
  if (total > 0) {
    total += run.player.strength;
    if (run.player.dampened > 0) total = Math.floor(total * 0.75);
    if (target && target.exposed > 0) total = Math.floor(total * 1.5);
  }
  return total + rawTotal;
}

export function applyCard(ctx, card) {
  const { run, battle, rng, events, target } = ctx;
  const stamp = stampActive(battle, card);
  const firstAttack = card.type === "attack" && !battle.firstAttackDone;
  let firstBonus = 0;
  if (firstAttack && run.relics.includes("gilded-quill")) firstBonus += 5;
  if (firstAttack && battle.powers.includes("lastclerk")) firstBonus += 6;
  if (firstAttack && battle.powers.includes("lastclerk2")) firstBonus += 9;
  if (card.type === "attack") battle.firstAttackDone = true;

  for (const ef of card.effects) {
    switch (ef.k) {
      case "damage": {
        const hits = ef.hits || 1;
        for (let h = 0; h < hits && target && target.hp > 0; h++) {
          damageEnemy(ctx, target, ef.n, { firstAttackBonus: h === 0 ? firstBonus : 0 });
        }
        break;
      }
      case "damageAll":
        for (const e of livingEnemies(battle)) damageEnemy(ctx, e, ef.n, { firstAttackBonus: firstBonus });
        break;
      case "stampDamage":
        if (stamp && target) damageEnemy(ctx, target, ef.n, {});
        break;
      case "damagePerBlock":
        if (target) damageEnemy(ctx, target, run.player.block + (ef.bonus || 0), { firstAttackBonus: firstBonus });
        break;
      case "damagePerPlayed":
        if (target) damageEnemy(ctx, target, ef.n * battle.cardsPlayedTurn, { firstAttackBonus: firstBonus });
        break;
      case "inkDetonate":
        if (target) {
          const boom = ef.n * target.ink;
          target.ink = 0;
          damageEnemy(ctx, target, boom, { raw: true });
          events.push({ type: "boom", targetUid: target.uid });
        }
        break;
      case "block":
        run.player.block += ef.n;
        events.push({ type: "block", amount: ef.n });
        break;
      case "blockPerHand":
        run.player.block += ef.n * battle.hand.length;
        events.push({ type: "block", amount: ef.n * battle.hand.length });
        break;
      case "draw": drawCards(battle, rng, ef.n, events); break;
      case "energy":
        battle.energy += ef.n;
        events.push({ type: "energy", amount: ef.n });
        break;
      case "stampEnergy":
        if (stamp) {
          battle.energy += ef.n;
          events.push({ type: "energy", amount: ef.n });
          if (ef.draw) drawCards(battle, rng, ef.draw, events);
        } else drawCards(battle, rng, 1, events);
        break;
      case "ink":
        if (target) { target.ink += ef.n; events.push({ type: "status", targetUid: target.uid, label: `+${ef.n} Ink` }); }
        break;
      case "exposed":
        if (target) { target.exposed += ef.n; events.push({ type: "status", targetUid: target.uid, label: `+${ef.n} Exposed` }); }
        break;
      case "exposedAll":
        for (const e of livingEnemies(battle)) e.exposed += ef.n;
        break;
      case "dampened":
        if (target) { target.dampened += ef.n; events.push({ type: "status", targetUid: target.uid, label: `+${ef.n} Dampened` }); }
        break;
      case "strength":
        run.player.strength += ef.n;
        events.push({ type: "status", label: `+${ef.n} Strength` });
        break;
      case "heal":
        run.player.hp = Math.min(run.player.maxHp, run.player.hp + ef.n);
        events.push({ type: "heal", amount: ef.n });
        break;
      case "gold":
        run.gold += ef.n;
        events.push({ type: "gold", amount: ef.n });
        break;
      case "power":
        battle.powers.push(ef.id);
        events.push({ type: "power", label: card.name });
        if (run.relics.includes("mirror-coin")) battle.energy += 1;
        break;
      default: break;
    }
  }
  battle.lastType = card.type;
  return events;
}
