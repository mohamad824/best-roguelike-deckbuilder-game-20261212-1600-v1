// Ledger-beasts of the drowned counting-house. `moves` is the AI pattern enemy-ai.js reads.
const E = (id, name, hp, shape, hue, moves, extra = {}) => ({ id, name, hp, shape, hue, moves, ...extra });

export const ENEMIES = [
  E("receipt-crab", "Receipt Crab", 34, "crab", "#e2703a", [
    { kind: "attack", n: 6 }, { kind: "defend", n: 7 }, { kind: "attack", n: 8 },
  ]),
  E("ink-eel", "Ink Eel", 28, "eel", "#3a86c8", [
    { kind: "attack", n: 5, hits: 2 }, { kind: "debuffWeak", n: 1 }, { kind: "attack", n: 9 },
  ]),
  E("paper-moth", "Paper Moth", 24, "moth", "#c8b06a", [
    { kind: "buff", n: 2 }, { kind: "attack", n: 5 }, { kind: "attack", n: 7 },
  ]),
  E("stamp-golem", "Stamp Golem", 52, "golem", "#7a8a99", [
    { kind: "charge", n: 0 }, { kind: "bigAttack", n: 17 }, { kind: "defend", n: 10 },
  ]),
  E("coin-wraith", "Coin Wraith", 36, "wraith", "#9a6ac8", [
    { kind: "stealEnergy", n: 1 }, { kind: "attack", n: 8 }, { kind: "debuffVuln", n: 1 },
  ]),
  E("barnacle-imp", "Barnacle Imp", 22, "imp", "#5aa86a", [
    { kind: "attack", n: 4 }, { kind: "summon", id: "barnacle-imp" }, { kind: "attack", n: 6 },
  ]),
  E("tide-hound", "Tide Hound", 40, "hound", "#2a9d8f", [
    { kind: "attack", n: 10 }, { kind: "attack", n: 6, hits: 2 }, { kind: "buff", n: 1 },
  ]),
  E("quill-serpent", "Quill Serpent", 44, "serpent", "#c84a6a", [
    { kind: "debuffWeak", n: 2 }, { kind: "attack", n: 11 }, { kind: "defend", n: 8 }, { kind: "attack", n: 7, hits: 2 },
  ]),
  // Elites
  E("vault-warden", "Vault Warden", 95, "warden", "#b8860b", [
    { kind: "attack", n: 13 }, { kind: "defend", n: 14 }, { kind: "charge", n: 0 }, { kind: "bigAttack", n: 24 },
  ], { elite: true }),
  E("drowned-notary", "The Drowned Notary", 82, "notary", "#4a6ac8", [
    { kind: "summon", id: "paper-moth" }, { kind: "attack", n: 10, hits: 2 }, { kind: "buff", n: 2 }, { kind: "debuffVuln", n: 2 },
  ], { elite: true }),
  // Final boss — three named phases (enemy-ai.js switches patterns by HP).
  E("auditor", "THE AUDITOR OF DEPTHS", 210, "auditor", "#d64545", [
    { kind: "attack", n: 12 }, { kind: "debuffVuln", n: 1 }, { kind: "attack", n: 8, hits: 2 }, { kind: "defend", n: 12 },
  ], {
    boss: true,
    phases: [
      { above: 0.66, name: "Phase I — The Reckoning Begins", moves: [
        { kind: "attack", n: 12 }, { kind: "debuffVuln", n: 1 }, { kind: "attack", n: 8, hits: 2 }, { kind: "defend", n: 12 } ] },
      { above: 0.33, name: "Phase II — Ink Floods the Vault", moves: [
        { kind: "summon", id: "ink-eel" }, { kind: "attack", n: 14 }, { kind: "stealEnergy", n: 1 }, { kind: "attack", n: 9, hits: 2 } ] },
      { above: 0, name: "Phase III — THE LEDGER CLOSES", moves: [
        { kind: "charge", n: 0 }, { kind: "bigAttack", n: 28 }, { kind: "buff", n: 3 }, { kind: "attack", n: 16 } ] },
    ],
  }),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export function encounterFor(rng, kind, depth) {
  if (kind === "boss") return ["auditor"];
  if (kind === "elite") return [rng.pick(ENEMIES.filter((e) => e.elite)).id];
  const normals = ENEMIES.filter((e) => !e.elite && !e.boss).map((e) => e.id);
  const count = depth <= 1 ? rng.int(1, 2) : rng.int(2, 3);
  const picks = [];
  for (let i = 0; i < count; i++) picks.push(rng.pick(normals));
  return picks;
}
