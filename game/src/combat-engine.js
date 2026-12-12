// Battle state and the arithmetic every hit goes through.
import { ENEMY_BY_ID } from "./enemy-catalog.js";
import { chooseIntent } from "./enemy-ai.js";

let uidCounter = 1;
export function nextUid() { return uidCounter++; }

export function makeEnemy(defId, rng, depth = 0) {
  const def = ENEMY_BY_ID[defId];
  const scale = def.boss ? 1 : 1 + Math.max(0, depth - 2) * 0.07;
  const hp = Math.round(def.hp * scale * (0.92 + rng.next() * 0.16));
  const enemy = {
    uid: nextUid(), defId, name: def.name, shape: def.shape, hue: def.hue,
    hp, maxHp: hp, block: 0, strength: 0, ink: 0, exposed: 0, dampened: 0,
    // Charge-pattern beasts always telegraph before their big hit.
    moveIndex: def.moves.some((m) => m.kind === "charge") ? 0 : rng.int(0, 1),
    intent: null, summonedOnce: false,
    elite: !!def.elite, boss: !!def.boss, flash: 0,
  };
  chooseIntent(rng, enemy);
  return enemy;
}

export function createBattle(run, enemyIds, rng, depth) {
  const drawPile = rng.shuffle(run.deck.map((c) => ({ ...c })));
  const battle = {
    enemies: enemyIds.map((id) => makeEnemy(id, rng, depth)),
    hand: [], drawPile, discardPile: [], exhaustPile: [],
    turn: 1, energy: 3, maxEnergy: 3, energyPenalty: 0,
    cardsPlayedTurn: 0, cardsPlayedTotal: 0, lastType: null,
    firstAttackDone: false, powers: [], busy: false, over: false,
    damageDealt: 0, kind: "battle",
  };
  run.player.block = run.relics.includes("brass-compass") ? 6 : 0;
  run.player.strength = run.relics.includes("flood-key") ? 1 : 0;
  run.player.exposed = 0;
  run.player.dampened = 0;
  if (run.relics.includes("salt-idol")) for (const e of battle.enemies) e.exposed += 1;
  return battle;
}

export function drawCards(battle, rng, n, events) {
  for (let i = 0; i < n; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      events.push({ type: "shuffle" });
    }
    if (battle.hand.length >= 10) return;
    battle.hand.push(battle.drawPile.pop());
  }
}

// One hit on an enemy. Returns HP actually lost.
export function damageEnemy(ctx, enemy, base, opts = {}) {
  const { run, battle, events } = ctx;
  if (enemy.hp <= 0) return 0;
  let amount = base;
  if (!opts.raw) {
    amount += run.player.strength;
    if (run.player.dampened > 0) amount = Math.floor(amount * 0.75);
    if (enemy.exposed > 0) amount = Math.floor(amount * 1.5);
    if (opts.firstAttackBonus) amount += opts.firstAttackBonus;
  }
  amount = Math.max(0, Math.floor(amount));
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const lost = Math.min(enemy.hp, amount - blocked);
  enemy.hp -= lost;
  enemy.flash = Date.now();
  battle.damageDealt += lost;
  run.stats.damageDealt += lost;
  events.push({ type: "damage", targetUid: enemy.uid, amount: amount - blocked, blocked, killed: enemy.hp <= 0 });
  if (enemy.hp <= 0) {
    run.stats.kills += 1;
    events.push({ type: "kill", targetUid: enemy.uid, name: enemy.name });
  }
  return lost;
}

export function damagePlayer(ctx, base, source) {
  const { run, events } = ctx;
  let amount = base;
  if (source && source.dampened > 0) amount = Math.floor(amount * 0.75);
  if (run.player.exposed > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, Math.floor(amount));
  const blocked = Math.min(run.player.block, amount);
  run.player.block -= blocked;
  const lost = Math.min(run.player.hp, amount - blocked);
  run.player.hp -= lost;
  events.push({ type: "playerDamage", amount: amount - blocked, blocked });
  return lost;
}

export function livingEnemies(battle) {
  return battle.enemies.filter((e) => e.hp > 0);
}
