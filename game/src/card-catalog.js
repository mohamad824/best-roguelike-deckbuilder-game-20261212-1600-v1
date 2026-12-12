// The tide-clerk's paper arsenal. Effects are data; card-effects.js resolves them.
// Keywords: Ink = damage over time. Exposed = takes +50% damage. Dampened = deals -25%.
// Stamp = bonus if the previous card played this turn was a different type.
const C = (id, name, cost, type, rarity, target, icon, text, effects, extra = {}) =>
  ({ id, name, cost, type, rarity, target, icon, text, effects, ...extra });

export const CARDS = [
  C("brass-strike", "Brass Strike", 1, "attack", "starter", "enemy", "⚔", "Deal 6 damage.", [{ k: "damage", n: 6 }],
    { upText: "Deal 9 damage.", upEffects: [{ k: "damage", n: 9 }] }),
  C("parchment-guard", "Parchment Guard", 1, "skill", "starter", "self", "▣", "Gain 5 Block.", [{ k: "block", n: 5 }],
    { upText: "Gain 8 Block.", upEffects: [{ k: "block", n: 8 }] }),
  C("ink-dart", "Ink Dart", 0, "attack", "common", "enemy", "✒", "Deal 3 damage. Apply 2 Ink.", [{ k: "damage", n: 3 }, { k: "ink", n: 2 }],
    { upText: "Deal 4 damage. Apply 3 Ink.", upEffects: [{ k: "damage", n: 4 }, { k: "ink", n: 3 }] }),
  C("tide-slap", "Tide Slap", 1, "attack", "common", "enemy", "≈", "Deal 7 damage. Stamp: +4 damage.", [{ k: "damage", n: 7 }, { k: "stampDamage", n: 4 }],
    { upText: "Deal 9 damage. Stamp: +5 damage.", upEffects: [{ k: "damage", n: 9 }, { k: "stampDamage", n: 5 }] }),
  C("ledger-wall", "Ledger Wall", 2, "skill", "common", "self", "▦", "Gain 11 Block.", [{ k: "block", n: 11 }],
    { upText: "Gain 15 Block.", upEffects: [{ k: "block", n: 15 }] }),
  C("quick-audit", "Quick Audit", 1, "skill", "common", "self", "☰", "Draw 2 cards.", [{ k: "draw", n: 2 }],
    { upText: "Draw 3 cards.", upEffects: [{ k: "draw", n: 3 }], upCost: 1 }),
  C("salt-rub", "Salt Rub", 1, "skill", "common", "enemy", "✦", "Apply 2 Exposed.", [{ k: "exposed", n: 2 }],
    { upText: "Apply 3 Exposed.", upEffects: [{ k: "exposed", n: 3 }] }),
  C("dampen-seal", "Dampen Seal", 1, "skill", "common", "enemy", "◍", "Apply 2 Dampened.", [{ k: "dampened", n: 2 }],
    { upText: "Apply 3 Dampened.", upEffects: [{ k: "dampened", n: 3 }] }),
  C("double-entry", "Double Entry", 1, "attack", "common", "enemy", "⚖", "Deal 4 damage twice.", [{ k: "damage", n: 4, hits: 2 }],
    { upText: "Deal 5 damage twice.", upEffects: [{ k: "damage", n: 5, hits: 2 }] }),
  C("floodgate", "Floodgate", 2, "attack", "uncommon", "all", "≋", "Deal 8 damage to ALL enemies.", [{ k: "damageAll", n: 8 }],
    { upText: "Deal 11 damage to ALL enemies.", upEffects: [{ k: "damageAll", n: 11 }] }),
  C("inkwell", "Bottomless Inkwell", 1, "power", "uncommon", "self", "⬢", "Power: at turn start, apply 1 Ink to a random enemy.", [{ k: "power", id: "inkwell" }],
    { upText: "Power: at turn start, apply 2 Ink to a random enemy.", upEffects: [{ k: "power", id: "inkwell2" }] }),
  C("brass-heart", "Brass Heart", 2, "power", "uncommon", "self", "♥", "Power: gain 1 Strength now and every other turn.", [{ k: "strength", n: 1 }, { k: "power", id: "brassheart" }],
    { upText: "Power: gain 2 Strength now, +1 every other turn.", upEffects: [{ k: "strength", n: 2 }, { k: "power", id: "brassheart" }] }),
  C("counterfeit-coin", "Counterfeit Coin", 0, "skill", "uncommon", "self", "◎", "Gain 1 Energy. Exhaust.", [{ k: "energy", n: 1 }], { exhaust: true,
    upText: "Gain 2 Energy. Exhaust.", upEffects: [{ k: "energy", n: 2 }] }),
  C("riptide-ledger", "Riptide Ledger", 2, "attack", "uncommon", "enemy", "↯", "Deal damage equal to your Block.", [{ k: "damagePerBlock", n: 1 }],
    { upText: "Deal damage equal to Block +6.", upEffects: [{ k: "damagePerBlock", n: 1, bonus: 6 }] }),
  C("paper-storm", "Paper Storm", 2, "attack", "uncommon", "enemy", "❋", "Deal 3 damage for each card played this turn.", [{ k: "damagePerPlayed", n: 3 }],
    { upText: "Deal 4 damage for each card played this turn.", upEffects: [{ k: "damagePerPlayed", n: 4 }] }),
  C("wax-seal", "Wax Seal", 1, "skill", "common", "self", "⬣", "Gain 6 Block. Retain.", [{ k: "block", n: 6 }], { retain: true,
    upText: "Gain 9 Block. Retain.", upEffects: [{ k: "block", n: 9 }] }),
  C("deep-ink", "Deep Ink Baptism", 2, "skill", "uncommon", "enemy", "⬤", "Apply 6 Ink. Exhaust.", [{ k: "ink", n: 6 }], { exhaust: true,
    upText: "Apply 9 Ink. Exhaust.", upEffects: [{ k: "ink", n: 9 }] }),
  C("second-wind", "Second Wind", 1, "skill", "uncommon", "self", "↻", "Heal 4. Draw 1.", [{ k: "heal", n: 4 }, { k: "draw", n: 1 }],
    { upText: "Heal 7. Draw 1.", upEffects: [{ k: "heal", n: 7 }, { k: "draw", n: 1 }] }),
  C("gilded-stamp", "Gilded Stamp", 1, "skill", "uncommon", "self", "✪", "Stamp: gain 2 Energy. Otherwise draw 1.", [{ k: "stampEnergy", n: 2 }],
    { upText: "Stamp: gain 2 Energy and draw 1. Otherwise draw 1.", upEffects: [{ k: "stampEnergy", n: 2, draw: 1 }] }),
  C("harbor-chain", "Harbor Chain", 2, "attack", "uncommon", "enemy", "⛓", "Deal 9 damage. Apply 1 Dampened.", [{ k: "damage", n: 9 }, { k: "dampened", n: 1 }],
    { upText: "Deal 12 damage. Apply 2 Dampened.", upEffects: [{ k: "damage", n: 12 }, { k: "dampened", n: 2 }] }),
  C("vault-breaker", "Vault Breaker", 3, "attack", "rare", "enemy", "♜", "Deal 20 damage.", [{ k: "damage", n: 20 }],
    { upText: "Deal 27 damage.", upEffects: [{ k: "damage", n: 27 }] }),
  C("tide-tyrant", "Tide Tyrant's Decree", 3, "attack", "rare", "all", "♛", "Deal 12 to ALL. Apply 2 Exposed to ALL. Exhaust.", [{ k: "damageAll", n: 12 }, { k: "exposedAll", n: 2 }], { exhaust: true,
    upText: "Deal 16 to ALL. Apply 3 Exposed to ALL. Exhaust.", upEffects: [{ k: "damageAll", n: 16 }, { k: "exposedAll", n: 3 }] }),
  C("eternal-ledger", "The Eternal Ledger", 2, "power", "rare", "self", "♾", "Power: draw +1 card each turn.", [{ k: "power", id: "eternal" }],
    { upCost: 1, upText: "Power: draw +1 card each turn.", upEffects: [{ k: "power", id: "eternal" }] }),
  C("ink-explosion", "Ink Detonation", 1, "attack", "rare", "enemy", "✸", "Deal damage equal to 3× target's Ink. Remove its Ink.", [{ k: "inkDetonate", n: 3 }],
    { upText: "Deal damage equal to 4× target's Ink. Remove its Ink.", upEffects: [{ k: "inkDetonate", n: 4 }] }),
  C("mirror-page", "Mirror Page", 1, "skill", "rare", "self", "◐", "Gain Block equal to cards in hand ×3.", [{ k: "blockPerHand", n: 3 }],
    { upText: "Gain Block equal to cards in hand ×4.", upEffects: [{ k: "blockPerHand", n: 4 }] }),
  C("last-clerk", "Last Clerk Standing", 2, "power", "rare", "self", "⚑", "Power: the first Attack each turn deals +6.", [{ k: "power", id: "lastclerk" }],
    { upText: "Power: the first Attack each turn deals +9.", upEffects: [{ k: "power", id: "lastclerk2" }] }),
  C("smuggled-page", "Smuggled Page", 0, "skill", "common", "self", "✉", "Draw 1. Gain 3 Block. Exhaust.", [{ k: "draw", n: 1 }, { k: "block", n: 3 }], { exhaust: true,
    upText: "Draw 2. Gain 3 Block. Exhaust.", upEffects: [{ k: "draw", n: 2 }, { k: "block", n: 3 }] }),
  C("anchor-drop", "Anchor Drop", 2, "attack", "common", "enemy", "⚓", "Deal 11 damage. Gain 4 Block.", [{ k: "damage", n: 11 }, { k: "block", n: 4 }],
    { upText: "Deal 14 damage. Gain 6 Block.", upEffects: [{ k: "damage", n: 14 }, { k: "block", n: 6 }] }),
  C("tithe-collector", "Tithe Collector", 1, "attack", "uncommon", "enemy", "⚜", "Deal 6 damage. Gain 8 gold.", [{ k: "damage", n: 6 }, { k: "gold", n: 8 }],
    { upText: "Deal 8 damage. Gain 12 gold.", upEffects: [{ k: "damage", n: 8 }, { k: "gold", n: 12 }] }),
  C("calm-harbor", "Calm Harbor", 2, "skill", "uncommon", "self", "☾", "Gain 8 Block. Heal 3. Retain.", [{ k: "block", n: 8 }, { k: "heal", n: 3 }], { retain: true,
    upText: "Gain 11 Block. Heal 5. Retain.", upEffects: [{ k: "block", n: 11 }, { k: "heal", n: 5 }] }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function starterDeckIds() {
  return [
    "brass-strike", "brass-strike", "brass-strike", "brass-strike",
    "parchment-guard", "parchment-guard", "parchment-guard", "parchment-guard",
    "ink-dart", "tide-slap",
  ];
}

export function draftPool(rarityRoll) {
  // rarityRoll 0..1 from the run RNG
  const rarity = rarityRoll < 0.55 ? "common" : rarityRoll < 0.88 ? "uncommon" : "rare";
  return CARDS.filter((c) => c.rarity === rarity);
}

export function cardView(instance) {
  const def = CARD_BY_ID[instance.cardId];
  if (!instance.upgraded) return { ...def, upgraded: false };
  return {
    ...def,
    upgraded: true,
    name: def.name + "+",
    cost: def.upCost ?? def.cost,
    text: def.upText || def.text,
    effects: def.upEffects || def.effects,
  };
}
