// TIDEBOUND LEDGER — run state, screen flow, and combat turns.
import { SeededRng, seedFromUrl, shotFromUrl } from "./seeded-rng.js";
import { CARDS, CARD_BY_ID, starterDeckIds, draftPool, cardView } from "./card-catalog.js";
import { encounterFor } from "./enemy-catalog.js";
import { RELICS, RELIC_BY_ID } from "./relic-catalog.js";
import { generateMap, nodeById, reachableIds, NODE_META } from "./run-map.js";
import { createBattle, drawCards, damageEnemy, damagePlayer, livingEnemies, makeEnemy, nextUid } from "./combat-engine.js";
import { applyCard, previewDamage } from "./card-effects.js";
import { chooseIntent, intentView, incomingDamage } from "./enemy-ai.js";
import { cardHtml, handHtml, hudHtml, esc } from "./hud-and-hand.js";
import { enemyHtml, playerHtml } from "./render-battle.js";
import { mapHtml, titleHtml, endHtml } from "./render-map-and-screens.js";
import { floatText, burst, flyStamp, shake, centerOf } from "./particles-and-damage.js";
import { sfx, toggleMute, isMuted } from "./audio-synth.js";

const app = document.getElementById("app");
const fx = document.getElementById("fx");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  screen: "title",
  seed: seedFromUrl(),
  shot: shotFromUrl(),
  run: null,
  battle: null,
  selectedUid: null,
  overlay: null, // "deck" | "pause"
  reward: null,
  shop: null,
  event: null,
  restMode: null,
  removeMode: false,
  message: "",
  shotDecor: [],
  runCount: 0,
};

function newRun(seed) {
  const rng = new SeededRng(seed);
  const run = {
    seed, rng,
    player: { hp: 72, maxHp: 72, block: 0, strength: 0, exposed: 0, dampened: 0 },
    gold: 60,
    deck: starterDeckIds().map((cardId) => ({ uid: nextUid(), cardId, upgraded: false })),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null,
    startedAt: Date.now(),
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, kills: 0 },
  };
  return run;
}

function startRun(seed = state.seed) {
  state.run = newRun(seed);
  state.battle = null;
  state.selectedUid = null;
  state.overlay = null;
  state.message = "Choose a glowing room to begin the descent.";
  state.screen = "map";
  render();
}

function toast(msg) { state.message = msg; }

/* ---------------- battle ---------------- */

function startBattle(kind, depth) {
  const run = state.run;
  const enemyIds = encounterFor(run.rng, kind, depth);
  state.battle = createBattle(run, enemyIds, run.rng, depth);
  state.battle.kind = kind;
  state.battle.depth = depth;
  const opening = 5 + (run.relics.includes("tide-lantern") ? 1 : 0);
  drawCards(state.battle, run.rng, opening, []);
  run.stats.turns += 1;
  state.selectedUid = null;
  state.screen = "battle";
  toast(kind === "boss" ? "THE AUDITOR OF DEPTHS rises from the vault water." :
    kind === "elite" ? "An elite warden blocks the page. Win a relic." :
    "Ledger-beasts! Read their intents, then stamp your plan.");
  render();
}

function selectedInstance() {
  if (!state.battle || state.selectedUid === null) return null;
  return state.battle.hand.find((c) => c.uid === state.selectedUid) || null;
}

function processEvents(events) {
  for (const ev of events) {
    if (ev.type === "damage" || ev.type === "status" || ev.type === "boom") {
      const el = app.querySelector(`.enemy[data-uid="${ev.targetUid}"]`);
      const c = centerOf(el);
      if (ev.type === "damage") {
        floatText(fx, c.x - 20 + Math.random() * 30, c.y - 30, ev.amount > 0 ? `-${ev.amount}` : "BLOCKED", ev.amount >= 14 ? "big-dmg" : "dmg");
        burst(fx, c.x, c.y, ev.killed ? "#ffd166" : "#ff8fa3", ev.killed ? 26 : 12);
        sfx.hit(ev.amount >= 14);
      } else if (ev.type === "status") {
        floatText(fx, c.x - 34, c.y - 58, ev.label, "status-float");
      } else {
        burst(fx, c.x, c.y, "#7dd3fc", 30);
        sfx.stamp();
      }
    } else if (ev.type === "playerDamage") {
      const c = centerOf(document.getElementById("player-figure"));
      floatText(fx, c.x - 20, c.y - 40, ev.amount > 0 ? `-${ev.amount}` : "BLOCKED", "player-dmg");
      if (ev.amount > 0) { shake(app); sfx.hurt(); }
    } else if (ev.type === "block") {
      const c = centerOf(document.getElementById("player-figure"));
      floatText(fx, c.x - 44, c.y - 66, `▣ +${ev.amount} BLOCK`, "block-float");
      sfx.block();
    } else if (ev.type === "heal") {
      const c = centerOf(document.getElementById("player-figure"));
      floatText(fx, c.x - 24, c.y - 66, `+${ev.amount} HP`, "heal-float");
    } else if (ev.type === "energy") {
      floatText(fx, innerWidth / 2 - 40, innerHeight - 210, `+${ev.amount} ENERGY`, "energy-float");
      sfx.coin();
    } else if (ev.type === "gold") {
      floatText(fx, innerWidth / 2 - 30, 90, `+${ev.amount} gold`, "gold-float");
      sfx.coin();
    } else if (ev.type === "power") {
      floatText(fx, innerWidth / 2 - 90, innerHeight / 2 - 120, `POWER: ${ev.label}`, "power-float");
      sfx.power();
    } else if (ev.type === "kill") {
      toast(`${ev.name} is filed away.`);
    }
  }
}

async function playCard(instance, target) {
  const run = state.run;
  const battle = state.battle;
  if (!battle || battle.busy || battle.over) return;
  const card = cardView(instance);
  if (card.cost > battle.energy) {
    toast(`Not enough Energy for ${card.name} (costs ${card.cost}).`);
    sfx.select();
    render();
    return;
  }
  const cardEl = app.querySelector(`.card[data-uid="${instance.uid}"]`);
  const targetEl = target ? app.querySelector(`.enemy[data-uid="${target.uid}"]`) : document.getElementById("player-figure");
  flyStamp(fx, cardEl, targetEl, card.icon + " " + card.name.split(" ")[0].toUpperCase());
  sfx.card();
  if (card.type === "attack") sfx.stamp();

  battle.hand = battle.hand.filter((c) => c.uid !== instance.uid);
  battle.energy -= card.cost;
  battle.cardsPlayedTurn += 1;
  battle.cardsPlayedTotal += 1;
  run.stats.cardsPlayed += 1;
  state.selectedUid = null;

  const events = [];
  applyCard({ run, battle, rng: run.rng, events, target }, card);

  // Chain bonuses: playing many cards in one turn pays off.
  const thresholds = run.relics.includes("storm-bell") ? [2, 4] : [3, 5];
  if (battle.cardsPlayedTurn === thresholds[0]) {
    run.player.block += 5;
    events.push({ type: "block", amount: 5 });
    toast(`CHAIN ×${battle.cardsPlayedTurn}! +5 Block.`);
  }
  if (battle.cardsPlayedTurn === thresholds[1]) {
    drawCards(battle, run.rng, 1, events);
    battle.energy += 1;
    events.push({ type: "energy", amount: 1 });
    toast(`CHAIN ×${battle.cardsPlayedTurn}! Draw 1, +1 Energy.`);
  }

  if (card.exhaust || card.type === "power") battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);

  render();
  setTimeout(() => processEvents(events), 130);
  await sleep(260);
  await checkBattleEnd();
  render();
}

async function checkBattleEnd() {
  const run = state.run;
  const battle = state.battle;
  if (!battle || battle.over) return false;
  if (run.player.hp <= 0) {
    battle.over = true;
    sfx.lose();
    await sleep(700);
    state.screen = "defeat";
    render();
    return true;
  }
  if (livingEnemies(battle).length === 0) {
    battle.over = true;
    sfx.win();
    await sleep(650);
    if (battle.kind === "boss") {
      state.screen = "victory";
      render();
      return true;
    }
    if (run.relics.includes("wax-heart")) run.player.hp = Math.min(run.player.maxHp, run.player.hp + 3);
    let gold = battle.kind === "elite" ? run.rng.int(45, 70) : run.rng.int(18, 34);
    if (run.relics.includes("coin-purse")) gold = Math.round(gold * 1.25);
    run.gold += gold;
    state.reward = {
      gold,
      cards: draftChoices(3),
      relics: battle.kind === "elite" ? relicChoices(3) : [],
      pickedCard: false,
      pickedRelic: battle.kind !== "elite",
      title: battle.kind === "elite" ? "Elite filed! Choose a card and a relic" : "Victory — draft a card",
    };
    state.screen = "reward";
    render();
    return true;
  }
  return false;
}

function draftChoices(n) {
  const run = state.run;
  const ids = new Set();
  let guard = 0;
  while (ids.size < n && guard++ < 60) {
    ids.add(run.rng.pick(draftPool(run.rng.next())).id);
  }
  return [...ids];
}

function relicChoices(n) {
  const owned = new Set(state.run.relics);
  return state.run.rng.sample(RELICS.filter((r) => !owned.has(r.id)), n).map((r) => r.id);
}

async function endTurn() {
  const run = state.run;
  const battle = state.battle;
  if (!battle || battle.busy || battle.over) return;
  battle.busy = true;
  state.selectedUid = null;
  // Discard hand except Retain cards.
  const kept = [];
  for (const inst of battle.hand) {
    if (cardView(inst).retain) kept.push(inst);
    else battle.discardPile.push(inst);
  }
  battle.hand = kept;
  toast("The beasts act on their intents…");
  render();
  await sleep(420);

  // Ink ticks before enemies act.
  for (const enemy of livingEnemies(battle)) {
    if (enemy.ink > 0) {
      const events = [];
      const tick = enemy.ink + (run.relics.includes("ink-stone") ? 1 : 0);
      damageEnemy({ run, battle, rng: run.rng, events }, enemy, tick, { raw: true });
      enemy.ink -= 1;
      render();
      processEvents(events);
      await sleep(380);
    }
  }
  if (await checkBattleEnd()) return;

  for (const enemy of livingEnemies(battle)) {
    const it = enemy.intent;
    const events = [];
    enemy.block = 0;
    switch (it.kind) {
      case "attack":
      case "bigAttack": {
        const hits = it.hits || 1;
        for (let h = 0; h < hits; h++) {
          damagePlayer({ run, battle, rng: run.rng, events }, it.n + enemy.strength, enemy);
          render();
          processEvents(events.splice(0));
          await sleep(330);
          if (run.player.hp <= 0) break;
        }
        break;
      }
      case "defend": enemy.block += it.n; toast(`${enemy.name} gains ${it.n} Block.`); break;
      case "buff": enemy.strength += it.n; toast(`${enemy.name} gains ${it.n} Strength!`); break;
      case "debuffWeak": run.player.dampened += it.n; toast(`You are Dampened ${it.n} (attacks -25%).`); break;
      case "debuffVuln": run.player.exposed += it.n; toast(`You are Exposed ${it.n} (take +50%).`); break;
      case "charge": toast(`${enemy.name} is CHARGING a huge hit!`); sfx.stamp(); break;
      case "summon":
        if (livingEnemies(battle).length < 4) {
          enemy.summonedOnce = true;
          battle.enemies.push(makeEnemy(it.id, run.rng, battle.depth));
          toast(`${enemy.name} summons help!`);
        } else toast(`${enemy.name} calls, but the vault is full.`);
        break;
      case "stealEnergy": battle.energyPenalty += it.n; toast(`${enemy.name} steals ${it.n} Energy next turn!`); break;
      default: break;
    }
    render();
    await sleep(400);
    if (await checkBattleEnd()) return;
  }

  // Statuses decay, then a fresh player turn.
  for (const e of battle.enemies) {
    if (e.exposed > 0) e.exposed -= 1;
    if (e.dampened > 0) e.dampened -= 1;
  }
  if (run.player.exposed > 0) run.player.exposed -= 1;
  if (run.player.dampened > 0) run.player.dampened -= 1;

  battle.turn += 1;
  run.stats.turns += 1;
  battle.cardsPlayedTurn = 0;
  battle.lastType = null;
  battle.firstAttackDone = false;
  run.player.block = run.relics.includes("anchor-charm") ? Math.min(10, run.player.block) : 0;
  battle.energy = Math.max(0, battle.maxEnergy - battle.energyPenalty);
  battle.energyPenalty = 0;
  if (run.relics.includes("paper-crown") && battle.turn % 3 === 0) battle.energy += 1;
  if (battle.powers.includes("brassheart") && battle.turn % 2 === 1) run.player.strength += 1;
  const inkPower = battle.powers.includes("inkwell2") ? 2 : battle.powers.includes("inkwell") ? 1 : 0;
  if (inkPower && livingEnemies(battle).length) {
    const victim = run.rng.pick(livingEnemies(battle));
    victim.ink += inkPower;
    toast(`Bottomless Inkwell inks ${victim.name}.`);
  }
  const drawN = 5 + (battle.powers.includes("eternal") ? 1 : 0);
  drawCards(battle, run.rng, drawN, []);
  for (const e of livingEnemies(battle)) chooseIntent(run.rng, e);
  battle.busy = false;
  sfx.turn();
  toast(`Turn ${battle.turn}. Incoming damage: ${incomingDamage(battle.enemies)}.`);
  render();
}

/* ---------------- map nodes ---------------- */

function enterNode(node) {
  const run = state.run;
  run.currentNodeId = node.id;
  node.visited = true;
  state.removeMode = false;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startBattle(node.type, node.col);
  } else if (node.type === "rest") {
    state.restMode = null;
    state.screen = "rest";
    render();
  } else if (node.type === "shop") {
    const discount = run.relics.includes("deep-pockets") ? 0.75 : 1;
    const price = (base) => Math.round(base * discount);
    state.shop = {
      cards: draftChoices(3).map((id) => ({ id, price: price({ common: 45, uncommon: 75, rare: 130 }[CARD_BY_ID[id].rarity] || 60), sold: false })),
      relic: (() => { const [id] = relicChoices(1); return id ? { id, price: price(150), sold: false } : null; })(),
      removePrice: price(75),
      removed: false,
    };
    state.screen = "shop";
    render();
  } else if (node.type === "treasure") {
    const gold = run.rng.int(35, 60);
    run.gold += gold;
    state.reward = { gold, cards: [], relics: relicChoices(3), pickedCard: true, pickedRelic: false, title: "Treasure! Choose a brass relic" };
    state.screen = "reward";
    sfx.coin();
    render();
  } else if (node.type === "event") {
    state.event = makeEvent();
    state.screen = "event";
    render();
  }
}

function makeEvent() {
  const events = [
    {
      title: "The Sunken Safe",
      text: "A brass safe glints under black water. Something inside is still counting.",
      choices: [
        { id: "safe-open", label: "Force it open", detail: "+90 gold, lose 8 HP" },
        { id: "safe-leave", label: "Leave it counting", detail: "Nothing happens" },
      ],
    },
    {
      title: "The Ink Fountain",
      text: "A fountain of living ink. Clerks once dipped their best pages here.",
      choices: [
        { id: "ink-dip", label: "Dip a page", detail: "Upgrade a random card" },
        { id: "ink-drink", label: "Drink deep", detail: "Heal 14 HP" },
      ],
    },
    {
      title: "The Drowned Clerk",
      text: "A ghost in a clerk's visor offers a trade, ledger to ledger.",
      choices: [
        { id: "ghost-trade", label: "Trade 50 gold", detail: "Gain a random relic" },
        { id: "ghost-listen", label: "Listen to the tide", detail: "Heal 10 HP, gain 20 gold" },
      ],
    },
  ];
  return { ...state.run.rng.pick(events), result: null };
}

function resolveEvent(choiceId) {
  const run = state.run;
  let result = "";
  if (choiceId === "safe-open") { run.gold += 90; run.player.hp = Math.max(1, run.player.hp - 8); result = "Gold spills out. So does something sharp. +90 gold, -8 HP."; sfx.coin(); }
  if (choiceId === "safe-leave") result = "You leave it to its counting. The water settles.";
  if (choiceId === "ink-dip") {
    const plain = run.deck.filter((c) => !c.upgraded);
    if (plain.length) { const c = run.rng.pick(plain); c.upgraded = true; result = `${CARD_BY_ID[c.cardId].name} comes out gilded and stronger!`; }
    else result = "Every page is already gilded.";
    sfx.power();
  }
  if (choiceId === "ink-drink") { run.player.hp = Math.min(run.player.maxHp, run.player.hp + 14); result = "It tastes of midnight and second chances. +14 HP."; }
  if (choiceId === "ghost-trade") {
    if (run.gold >= 50) {
      run.gold -= 50;
      const [id] = relicChoices(1);
      if (id) { run.relics.push(id); result = `The ghost stamps your ledger. Gained ${RELIC_BY_ID[id].name}!`; }
      else result = "The ghost has nothing left to give.";
    } else result = "You cannot pay. The ghost sighs like a turning page.";
  }
  if (choiceId === "ghost-listen") { run.player.hp = Math.min(run.player.maxHp, run.player.hp + 10); run.gold += 20; result = "The tide hums an old counting song. +10 HP, +20 gold."; }
  state.event.result = result;
  render();
}

function toMap() {
  state.screen = "map";
  state.reward = null;
  state.shop = null;
  state.event = null;
  toast("Choose your next room.");
  render();
}

/* ---------------- rendering ---------------- */

function battleHtml() {
  const run = state.run;
  const battle = state.battle;
  const sel = selectedInstance();
  const selCard = sel ? cardView(sel) : null;
  const incoming = incomingDamage(battle.enemies);
  const unblocked = Math.max(0, incoming - run.player.block);
  const enemies = battle.enemies.map((e) => {
    let lethal = false;
    if (selCard && selCard.target === "enemy" && e.hp > 0) {
      lethal = previewDamage(run, battle, selCard, e) >= e.hp + e.block;
    }
    const iv = intentView(e);
    return enemyHtml(e, {
      targetable: !!selCard && selCard.target === "enemy" && e.hp > 0,
      lethal,
      lethalIntent: iv.total > 0 && iv.total > run.player.hp + run.player.block,
    });
  }).join("");
  const powers = battle.powers.length
    ? `<div class="powers">Powers: ${battle.powers.map((p) => `<span class="power-chip">${esc(p)}</span>`).join("")}</div>` : "";
  const decor = state.shotDecor.map((d) =>
    `<span class="shot-decor ${d.cls}" style="left:${d.x}%;top:${d.y}%">${esc(d.text)}</span>`).join("");
  return `${hudHtml(run)}
  <section class="battle">
    <div class="arena">
      ${decor}
      <div class="arena-side player-side">${playerHtml(run)}</div>
      <div class="arena-center">
        <div class="turn-badge">TURN ${battle.turn}</div>
        <div class="incoming ${unblocked > 0 ? "danger" : "safe"}">
          Incoming ⚔ ${incoming}${run.player.block ? ` · Block ▣ ${run.player.block}` : ""}${unblocked > 0 ? ` · <b>${unblocked} through!</b>` : incoming ? " · fully blocked" : ""}
        </div>
        <div class="chain-badge ${battle.cardsPlayedTurn >= 2 ? "hot" : ""}">CHAIN ×${battle.cardsPlayedTurn}${battle.cardsPlayedTurn >= 2 ? " 🔥" : ""}</div>
        ${powers}
        <p class="battle-msg">${esc(state.message)}</p>
        ${selCard ? `<p class="target-prompt">Choose a target for <b>${esc(selCard.name)}</b> — or Esc to cancel</p>` : ""}
      </div>
      <div class="arena-side enemies-side">${enemies}</div>
    </div>
    <div class="hand-bar">
      <div class="pile-box">
        <div class="pile draw-pile" title="Draw pile">☰<b>${battle.drawPile.length}</b><span>draw</span></div>
        <div class="energy-orb" title="Energy"><b>${battle.energy}</b><span>/ ${battle.maxEnergy} ⚡</span></div>
      </div>
      <div class="hand">${handHtml(battle, state.selectedUid)}</div>
      <div class="pile-box right">
        <div class="pile discard-pile" title="Discard pile">♻<b>${battle.discardPile.length}</b><span>discard</span></div>
        <div class="pile exhaust-pile" title="Exhausted">✕<b>${battle.exhaustPile.length}</b><span>exhaust</span></div>
        <button class="end-turn" data-action="end-turn" ${battle.busy ? "disabled" : ""}>END TURN ⏎</button>
      </div>
    </div>
  </section>`;
}

function rewardHtml() {
  const run = state.run;
  const r = state.reward;
  const cardRow = r.cards.length ? `
    <h3 class="draft-head">Choose 1 card ${r.pickedCard ? "✓" : ""}</h3>
    <div class="draft-row">${r.cards.map((id, i) =>
      cardHtml({ uid: "draft" + i, cardId: id, upgraded: false }, { action: "reward-card" })).join("")}</div>
    ${r.pickedCard ? "" : `<button class="ghost-btn" data-action="reward-skip-card">Skip card</button>`}` : "";
  const relicRow = r.relics.length ? `
    <h3 class="draft-head">Choose 1 relic ${r.pickedRelic ? "✓" : ""}</h3>
    <div class="relic-row">${r.relics.map((id) => {
      const relic = RELIC_BY_ID[id];
      return `<button class="relic-card" data-action="reward-relic" data-id="${id}">
        <span class="relic-icon">${relic.icon}</span><b>${esc(relic.name)}</b><span>${esc(relic.text)}</span></button>`;
    }).join("")}</div>
    ${r.pickedRelic ? "" : `<button class="ghost-btn" data-action="reward-skip-relic">Skip relic</button>`}` : "";
  return `${hudHtml(run)}
  <section class="screen reward-screen">
    <div class="end-stamp small">VICTORY STAMP</div>
    <h2 class="screen-title">${esc(r.title)}</h2>
    <p class="screen-sub">+${r.gold} gold collected · HP ${run.player.hp}/${run.player.maxHp} · deck ${run.deck.length} cards</p>
    ${cardRow}${relicRow}
    <button class="big-btn" data-action="reward-continue" ${r.pickedCard && r.pickedRelic ? "" : "disabled"}>CONTINUE TO THE MAP →</button>
  </section>`;
}

function restHtml() {
  const run = state.run;
  const healAmt = Math.round(run.player.maxHp * 0.3) + (run.relics.includes("second-ledger") ? 15 : 0);
  if (state.restMode === "upgrade") {
    const plain = run.deck.filter((c) => !c.upgraded);
    return `${hudHtml(run)}<section class="screen">
      <h2 class="screen-title">☾ Rest — upgrade one card</h2>
      <div class="deck-grid">${plain.map((inst) => cardHtml(inst, { action: "upgrade-card", mini: true })).join("") || "<p>Every card is already upgraded.</p>"}</div>
      <button class="ghost-btn" data-action="rest-back">← Back</button>
    </section>`;
  }
  return `${hudHtml(run)}<section class="screen choice-screen">
    <div class="choice-art">☾</div>
    <h2 class="screen-title">A dry ledge above the water</h2>
    <p class="screen-sub">Rest here — but only one mercy per ledge. HP ${run.player.hp}/${run.player.maxHp}.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><span class="choice-icon">♥</span><b>Rest &amp; Heal</b><span>Recover ${healAmt} HP</span></button>
      <button class="choice-card" data-action="rest-upgrade"><span class="choice-icon">✪</span><b>Study &amp; Upgrade</b><span>Upgrade one card in your deck (+ version)</span></button>
    </div>
  </section>`;
}

function shopHtml() {
  const run = state.run;
  const shop = state.shop;
  if (state.removeMode) {
    return `${hudHtml(run)}<section class="screen">
      <h2 class="screen-title">◎ Remove one card (${shop.removePrice} gold)</h2>
      <div class="deck-grid">${run.deck.map((inst) => cardHtml(inst, { action: "shop-remove-pick", mini: true })).join("")}</div>
      <button class="ghost-btn" data-action="shop-back">← Back to shop</button>
    </section>`;
  }
  const cards = shop.cards.map((item, i) => item.sold
    ? `<div class="card sold-card">SOLD</div>`
    : cardHtml({ uid: "shop" + i, cardId: item.id, upgraded: false }, { action: "shop-card", price: item.price })).join("");
  const relic = shop.relic ? (shop.relic.sold
    ? `<div class="relic-card sold-card">SOLD</div>`
    : `<button class="relic-card" data-action="shop-relic"><span class="relic-icon">${RELIC_BY_ID[shop.relic.id].icon}</span><b>${esc(RELIC_BY_ID[shop.relic.id].name)}</b><span>${esc(RELIC_BY_ID[shop.relic.id].text)}</span><span class="card-price">◎ ${shop.relic.price} gold</span></button>`) : "";
  return `${hudHtml(run)}<section class="screen shop-screen">
    <h2 class="screen-title">◎ The Smuggler's Stall</h2>
    <p class="screen-sub">You have <b>${run.gold} gold</b>. Cards, one relic, or burn a page from your deck.</p>
    <div class="draft-row">${cards}${relic}</div>
    <div class="choice-row">
      <button class="choice-card" data-action="shop-remove" ${shop.removed || run.gold < shop.removePrice ? "disabled" : ""}>
        <span class="choice-icon">✕</span><b>Remove a card</b><span>${shop.removed ? "Done" : shop.removePrice + " gold"}</span></button>
      <button class="choice-card" data-action="to-map"><span class="choice-icon">→</span><b>Leave</b><span>Back to the vault map</span></button>
    </div>
    <p class="battle-msg">${esc(state.message)}</p>
  </section>`;
}

function eventHtml() {
  const run = state.run;
  const ev = state.event;
  return `${hudHtml(run)}<section class="screen choice-screen">
    <div class="choice-art">?</div>
    <h2 class="screen-title">${esc(ev.title)}</h2>
    <p class="screen-sub">${esc(ev.text)}</p>
    ${ev.result ? `<p class="event-result">${esc(ev.result)}</p>
      <button class="big-btn" data-action="to-map">CONTINUE →</button>`
    : `<div class="choice-row">${ev.choices.map((c) =>
      `<button class="choice-card" data-action="event-choice" data-id="${c.id}"><b>${esc(c.label)}</b><span>${esc(c.detail)}</span></button>`).join("")}</div>`}
  </section>`;
}

function overlayHtml() {
  if (!state.overlay || !state.run) return "";
  if (state.overlay === "deck") {
    const run = state.run;
    return `<div class="overlay"><div class="overlay-box wide">
      <h2>Your deck (${run.deck.length})</h2>
      <div class="deck-grid">${run.deck.map((inst) => cardHtml(inst, { action: "none", mini: true })).join("")}</div>
      <button class="big-btn" data-action="close-overlay">CLOSE (Esc)</button></div></div>`;
  }
  return `<div class="overlay"><div class="overlay-box">
    <h2>⏸ Paused</h2>
    <p>The tide waits for no clerk — but it will wait for you.</p>
    <button class="big-btn" data-action="close-overlay">RESUME (Esc)</button>
    <button class="ghost-btn" data-action="mute">${isMuted() ? "🔇 Sound: OFF" : "🔊 Sound: ON"} (M)</button>
    <button class="ghost-btn" data-action="restart">↻ Restart run (R)</button>
    <button class="ghost-btn" data-action="title">Title screen</button>
  </div></div>`;
}

function render() {
  let html = "";
  if (state.screen === "title") html = titleHtml(state.seed);
  else if (state.screen === "map") html = hudHtml(state.run) + mapHtml(state.run);
  else if (state.screen === "battle") html = battleHtml();
  else if (state.screen === "reward") html = rewardHtml();
  else if (state.screen === "rest") html = restHtml();
  else if (state.screen === "shop") html = shopHtml();
  else if (state.screen === "event") html = eventHtml();
  else if (state.screen === "victory") html = hudHtml(state.run) + endHtml(state.run, true);
  else if (state.screen === "defeat") html = hudHtml(state.run) + endHtml(state.run, false);
  app.innerHTML = html + overlayHtml();
}

/* ---------------- input ---------------- */

function clickCard(uid) {
  const battle = state.battle;
  if (!battle || battle.busy) return;
  const inst = battle.hand.find((c) => String(c.uid) === String(uid));
  if (!inst) return;
  const card = cardView(inst);
  if (card.cost > battle.energy) {
    toast(`Not enough Energy for ${card.name}.`);
    render();
    return;
  }
  if (card.target === "enemy") {
    const living = livingEnemies(battle);
    if (living.length === 1 && state.selectedUid === inst.uid) { playCard(inst, living[0]); return; }
    state.selectedUid = state.selectedUid === inst.uid ? null : inst.uid;
    sfx.select();
    render();
  } else {
    playCard(inst, null);
  }
}

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const run = state.run;
  switch (action) {
    case "start": sfx.stamp(); startRun(); break;
    case "restart":
      state.runCount += 1;
      state.overlay = null;
      startRun(state.runCount ? `${state.seed}-${state.runCount + 1}` : state.seed);
      break;
    case "title": state.overlay = null; state.screen = "title"; render(); break;
    case "node": {
      const node = nodeById(run.map, Number(el.dataset.id));
      if (node && reachableIds(run.map, run.currentNodeId).includes(node.id)) { sfx.select(); enterNode(node); }
      break;
    }
    case "card": clickCard(el.dataset.uid); break;
    case "enemy": {
      const sel = selectedInstance();
      if (sel) {
        const target = state.battle.enemies.find((e) => String(e.uid) === el.dataset.uid);
        if (target && target.hp > 0) playCard(sel, target);
      }
      break;
    }
    case "end-turn": endTurn(); break;
    case "deck": state.overlay = "deck"; render(); break;
    case "close-overlay": state.overlay = null; render(); break;
    case "mute": toggleMute(); render(); break;
    case "reward-card": {
      if (state.reward.pickedCard) break;
      const id = el.dataset.cardId;
      run.deck.push({ uid: nextUid(), cardId: id, upgraded: false });
      state.reward.pickedCard = true;
      toast(`${CARD_BY_ID[id].name} added to your deck.`);
      sfx.coin();
      render();
      break;
    }
    case "reward-skip-card": state.reward.pickedCard = true; render(); break;
    case "reward-relic": {
      if (state.reward.pickedRelic) break;
      run.relics.push(el.dataset.id);
      state.reward.pickedRelic = true;
      sfx.power();
      render();
      break;
    }
    case "reward-skip-relic": state.reward.pickedRelic = true; render(); break;
    case "reward-continue": toMap(); break;
    case "rest-heal": {
      const amt = Math.round(run.player.maxHp * 0.3) + (run.relics.includes("second-ledger") ? 15 : 0);
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + amt);
      sfx.power();
      toMap();
      break;
    }
    case "rest-upgrade": state.restMode = "upgrade"; render(); break;
    case "rest-back": state.restMode = null; render(); break;
    case "upgrade-card": {
      const inst = run.deck.find((c) => String(c.uid) === el.dataset.uid);
      if (inst) { inst.upgraded = true; sfx.power(); }
      toMap();
      break;
    }
    case "shop-card": {
      const idx = Number(el.dataset.uid.replace("shop", ""));
      const item = state.shop.cards[idx];
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price;
        item.sold = true;
        run.deck.push({ uid: nextUid(), cardId: item.id, upgraded: false });
        toast(`${CARD_BY_ID[item.id].name} bought.`);
        sfx.coin();
      } else toast("Not enough gold.");
      render();
      break;
    }
    case "shop-relic": {
      const item = state.shop.relic;
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price;
        item.sold = true;
        run.relics.push(item.id);
        sfx.power();
      } else toast("Not enough gold.");
      render();
      break;
    }
    case "shop-remove": state.removeMode = true; render(); break;
    case "shop-back": state.removeMode = false; render(); break;
    case "shop-remove-pick": {
      const idx = run.deck.findIndex((c) => String(c.uid) === el.dataset.uid);
      if (idx >= 0 && run.gold >= state.shop.removePrice) {
        run.gold -= state.shop.removePrice;
        run.deck.splice(idx, 1);
        state.shop.removed = true;
      }
      state.removeMode = false;
      render();
      break;
    }
    case "event-choice": resolveEvent(el.dataset.id); break;
    case "to-map": toMap(); break;
    default: break;
  }
});

document.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "m" || key === "M") { toggleMute(); if (state.overlay) render(); return; }
  if (key === "Escape") {
    if (state.overlay) { state.overlay = null; render(); }
    else if (state.selectedUid !== null) { state.selectedUid = null; render(); }
    else if (state.screen === "battle" || state.screen === "map") { state.overlay = "pause"; render(); }
    return;
  }
  if (key === "r" || key === "R") {
    if (state.screen === "victory" || state.screen === "defeat" || state.overlay === "pause") {
      state.runCount += 1;
      state.overlay = null;
      startRun(`${state.seed}-${state.runCount + 1}`);
    }
    return;
  }
  if (state.screen === "title" && (key === " " || key === "Enter")) { event.preventDefault(); startRun(); return; }
  if (state.screen !== "battle" || state.overlay) return;
  if (key === " " || key === "Enter") { event.preventDefault(); endTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 5 && state.battle.hand[n - 1]) clickCard(state.battle.hand[n - 1].uid);
});

/* ---------------- screenshot scenes ---------------- */

function setupShot(shot) {
  if (shot === "title") { state.screen = "title"; render(); return; }
  startRun(state.seed);
  const run = state.run;
  run.relics = ["brass-compass", "gilded-quill", "tide-lantern", "ink-stone"];
  run.gold = 148;
  if (shot === "map") {
    run.player.hp = 54;
    // Walk a plausible path so visited/current/reachable all read clearly.
    let current = null;
    for (let col = 0; col < 3; col++) {
      const reach = reachableIds(run.map, current);
      const node = nodeById(run.map, reach[Math.min(1, reach.length - 1)]);
      node.visited = true;
      current = node.id;
    }
    run.currentNodeId = current;
    run.deck.push(
      { uid: nextUid(), cardId: "floodgate", upgraded: true },
      { uid: nextUid(), cardId: "ink-explosion", upgraded: false },
      { uid: nextUid(), cardId: "wax-seal", upgraded: false },
    );
    toast("Depth 3. An elite guards a relic on the upper lane — the rest ledge is safer.");
    state.screen = "map";
    render();
    return;
  }
  if (shot === "draft") {
    run.player.hp = 47;
    state.reward = {
      gold: 62,
      cards: ["tide-tyrant", "ink-explosion", "eternal-ledger"],
      relics: ["storm-bell", "anchor-charm", "paper-crown"],
      pickedCard: false, pickedRelic: false,
      title: "Elite filed! Choose a card and a relic",
    };
    state.screen = "reward";
    render();
    return;
  }
  if (shot === "cover" || shot === "boss") {
    run.player.hp = 51;
    run.deck.push(
      { uid: nextUid(), cardId: "vault-breaker", upgraded: true },
      { uid: nextUid(), cardId: "floodgate", upgraded: false },
      { uid: nextUid(), cardId: "deep-ink", upgraded: false },
      { uid: nextUid(), cardId: "gilded-stamp", upgraded: false },
    );
    startBattle("boss", 8);
    const battle = state.battle;
    battle.enemies.push(makeEnemy("ink-eel", run.rng, 6));
    const boss = battle.enemies[0];
    boss.hp = 128;
    boss.ink = 5;
    boss.exposed = 2;
    boss.intent = { kind: "attack", n: 14 };
    battle.enemies[1].hp = 19;
    battle.enemies[1].intent = { kind: "attack", n: 5, hits: 2 };
    battle.turn = 6;
    battle.cardsPlayedTurn = 3;
    battle.energy = 3;
    run.player.block = 9;
    run.player.strength = 2;
    battle.hand = ["vault-breaker", "floodgate", "deep-ink", "gilded-stamp", "parchment-guard"]
      .map((cardId, i) => ({ uid: nextUid(), cardId, upgraded: i === 0 }));
    battle.discardPile = battle.drawPile.splice(0, 4);
    state.shotDecor = [
      { x: 64, y: 13, text: "-18", cls: "dmg" },
      { x: 84, y: 26, text: "+5 Ink", cls: "status-float" },
      { x: 9, y: 30, text: "▣ +9 BLOCK", cls: "block-float" },
    ];
    toast("Phase II — Ink Floods the Vault. Stamp the Auditor before the ledger closes!");
    render();
    return;
  }
  if (shot === "victory") {
    run.stats = { turns: 34, cardsPlayed: 96, damageDealt: 812, kills: 21 };
    run.player.hp = 38;
    state.screen = "victory";
    render();
  }
}

if (state.shot) setupShot(state.shot);
else render();

// Small automation surface for playtesting (also handy for curious clerks).
window.TIDEBOUND = { state, startRun, enterNode, endTurn, clickCard, playCard, render };
