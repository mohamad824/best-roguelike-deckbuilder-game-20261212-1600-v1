# Tidebound Ledger — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mohamad824/best-roguelike-deckbuilder-game-20261212-1600-v1/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mohamad824/best-roguelike-deckbuilder-game-20261212-1600-v1/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Repository: `mohamad824/best-roguelike-deckbuilder-game-20261212-1600-v1`

You are the last tide-clerk of a drowned counting-house. Fight ledger-beasts
with stamped paper cards, chart a branching map through the flooded vault,
draft cards and brass relics, and defeat **THE AUDITOR OF DEPTHS** — a
three-phase final boss — before the tide ledger closes.

![Cover](screenshots/1-cover.jpg)

## How to play

- **Win / lose:** cross 8 columns of rooms and beat the Auditor. If your HP
  reaches 0, the run ends.
- **Map:** choose glowing reachable rooms — battles, elites (relic rewards),
  rests, shops, events, treasure, then the boss. Risky lanes pay better;
  rest ledges keep you alive.
- **Combat:** you have 3 Energy per turn and draw 5 cards. Click a card,
  then click an enemy to target it. Enemy **intents** above each beast show
  exactly what it will do next — attack, defend, buff, debuff, charge a huge
  hit, summon, or steal Energy — so every turn is a planning puzzle.
- **Keywords:** *Ink* damages over time, *Exposed* enemies take +50% damage,
  *Dampened* enemies deal −25%, *Stamp* cards bonus when the previous card
  was a different type, *Retain* cards stay in hand, *Exhaust* cards leave
  the battle. Playing 3+ cards in a turn triggers **Chain** bonuses.
- **Progression:** after each battle draft 1 of 3 cards (or skip). Elites and
  treasure grant a choice of brass relics (14 to find). Rest to heal or
  upgrade a card; shop to buy cards/relics or remove a card; events trade
  HP, gold, upgrades and relics.

## Controls

| Input | Action |
|---|---|
| Click card → click enemy | Play a targeted card |
| Click card | Play a self/AoE card immediately |
| `1`–`5` | Select a card in hand |
| `Space` / `Enter` | End turn |
| `Esc` | Cancel targeting / pause |
| `M` | Mute |
| `R` | Restart (end screens / pause) |

## Features

- 30 distinct cards across starter/common/uncommon/rare and
  attack/skill/power, each with an upgraded `+` version
- 11 enemy types with readable intent patterns, 2 elites, and a 3-phase
  final boss with named phases
- 14 relics with real mechanical effects
- Branching seeded map — same `?seed=` in the URL, same map and draws
- Card fan with hover lift, fly-to-target stamps, floating damage numbers,
  particles, screen shake, lethal tags, incoming-damage preview
- Synthesized WebAudio sound (no audio files), victory grade S/A/B/C with
  full run stats

## Run it

Serve the `game/` folder with any static server and open `index.html`:

```sh
python3 -m http.server --directory game 8000
# then visit http://localhost:8000/?seed=ledger-1201
```

Screenshot scenes: `?shot=cover`, `?shot=map`, `?shot=draft`, `?shot=title`.

## Structure

`game/src/` is split into single-job modules: `seeded-rng`, `card-catalog`,
`enemy-catalog`, `relic-catalog`, `run-map`, `combat-engine`, `card-effects`,
`enemy-ai`, `render-battle`, `render-map-and-screens`, `hud-and-hand`,
`audio-synth`, `particles-and-damage`, and `main-game-loop`.
`main.ts` copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` with the vendored `buildDossier`.

## License

MIT — see `LICENSE` (added at repository root).
