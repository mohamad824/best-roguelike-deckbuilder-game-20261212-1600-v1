// Brass relics fished from the vault. `hook` names where main-game-loop.js applies them.
const R = (id, name, icon, text, hook) => ({ id, name, icon, text, hook });

export const RELICS = [
  R("brass-compass", "Brass Compass", "✦", "Start each battle with 6 Block.", "battleBlock"),
  R("tide-lantern", "Tide Lantern", "☀", "Draw +1 card on the first turn of each battle.", "firstDraw"),
  R("ink-stone", "Ink Stone", "⬤", "Your Ink deals +1 damage when it ticks.", "inkBonus"),
  R("gilded-quill", "Gilded Quill", "✒", "The first Attack each battle deals +5 damage.", "firstAttack"),
  R("anchor-charm", "Anchor Charm", "⚓", "Block no longer resets at turn start (keep up to 10).", "keepBlock"),
  R("coin-purse", "Coin Purse", "◎", "Gain 25% more gold from battles.", "goldBonus"),
  R("wax-heart", "Wax Heart", "♥", "Heal 3 HP after each battle.", "healAfter"),
  R("storm-bell", "Storm Bell", "♪", "Chain bonus triggers one card earlier (at 2 and 4).", "chainEarly"),
  R("paper-crown", "Paper Crown", "♛", "+1 max Energy every third turn.", "energyPulse"),
  R("salt-idol", "Salt Idol", "♜", "Enemies start each battle with 1 Exposed.", "startExposed"),
  R("deep-pockets", "Deep Pockets", "▣", "Shop prices are 25% lower.", "shopDiscount"),
  R("second-ledger", "Second Ledger", "☰", "Rest sites heal 15 extra HP.", "restBonus"),
  R("flood-key", "Flood Key", "⚿", "Start each battle with 1 Strength.", "battleStrength"),
  R("mirror-coin", "Mirror Coin", "◐", "Gain 1 Energy when you play a Power.", "powerEnergy"),
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
