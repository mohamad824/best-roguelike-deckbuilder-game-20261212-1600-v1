// Branching vault map: 8 columns of rooms, then the Auditor's door.
// Risky lanes (elites, treasure) trade against safe lanes (rest, shop).
export const NODE_META = {
  battle: { icon: "⚔", label: "Battle", blurb: "Ledger-beasts guard the page." },
  elite: { icon: "♜", label: "Elite", blurb: "A warden. Hard fight, relic reward." },
  rest: { icon: "☾", label: "Rest", blurb: "Heal, or upgrade a card." },
  shop: { icon: "◎", label: "Shop", blurb: "Buy cards, a relic, or remove a card." },
  event: { icon: "?", label: "Event", blurb: "Something stirs in the flooded stacks." },
  treasure: { icon: "✦", label: "Treasure", blurb: "A brass relic, unguarded. Mostly." },
  boss: { icon: "♛", label: "THE AUDITOR", blurb: "The final reckoning. Win the run." },
};

export function generateMap(rng) {
  const columns = [];
  const COLS = 8;
  let id = 0;
  for (let col = 0; col < COLS; col++) {
    const rows = col === 0 ? 3 : rng.int(2, 3);
    const nodes = [];
    for (let row = 0; row < rows; row++) {
      let type = "battle";
      const roll = rng.next();
      if (col === 0) type = "battle";
      else if (col === COLS - 1) type = roll < 0.6 ? "rest" : "shop"; // breathe before the boss
      else if (col === 3 && row === 0) type = "treasure";
      else if (roll < 0.42) type = "battle";
      else if (roll < 0.56) type = col >= 2 ? "elite" : "battle";
      else if (roll < 0.68) type = "rest";
      else if (roll < 0.8) type = "shop";
      else if (roll < 0.92) type = "event";
      else type = "treasure";
      nodes.push({ id: id++, col, row, rows, type, visited: false, edges: [] });
    }
    columns.push(nodes);
  }
  const boss = { id: id++, col: COLS, row: 0, rows: 1, type: "boss", visited: false, edges: [] };
  columns.push([boss]);

  const yOf = (n) => (n.rows === 1 ? 0.5 : n.row / (n.rows - 1));
  for (let col = 0; col < columns.length - 1; col++) {
    const from = columns[col];
    const to = columns[col + 1];
    for (const node of from) {
      const sorted = to.slice().sort((a, b) => Math.abs(yOf(a) - yOf(node)) - Math.abs(yOf(b) - yOf(node)));
      node.edges.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.edges.push(sorted[1].id);
    }
    // guarantee every next node is reachable from somewhere
    const reached = new Set(from.flatMap((n) => n.edges));
    for (const target of to) {
      if (!reached.has(target.id)) {
        const nearest = from.slice().sort((a, b) => Math.abs(yOf(a) - yOf(target)) - Math.abs(yOf(b) - yOf(target)))[0];
        nearest.edges.push(target.id);
      }
    }
    for (const node of from) node.edges = [...new Set(node.edges)];
  }
  return { columns, nodes: columns.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

export function reachableIds(map, currentId) {
  if (currentId === null || currentId === undefined) return map.columns[0].map((n) => n.id);
  const cur = nodeById(map, currentId);
  return cur ? cur.edges.slice() : [];
}
