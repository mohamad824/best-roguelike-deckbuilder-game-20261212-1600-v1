// Deterministic seeded randomness: the same seed always deals the same run.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || "tidebound");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRng {
  constructor(seedText) {
    this.seedText = String(seedText || "tidebound-1");
    this.state = hashSeed(this.seedText) || 2654435769;
  }
  next() {
    // mulberry32
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
  chance(p) {
    return this.next() < p;
  }
  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  sample(list, count) {
    return this.shuffle(list).slice(0, count);
  }
}

export function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  return params.get("seed") || "ledger-1201";
}
export function shotFromUrl() {
  const params = new URLSearchParams(location.search);
  return params.get("shot") || "";
}
