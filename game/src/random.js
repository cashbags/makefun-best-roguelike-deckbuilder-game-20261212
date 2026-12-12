// Seeded randomness. A run is a seed string ("EMBER-4217", or the daily
// date): the same seed deals the same map, the same foes, the same rewards,
// so a run can be shared, retried, and replayed byte-for-byte. The generator
// state is one integer, which is what makes a saved run a plain JSON object.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'CINDERFOLIO');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seedText) {
    this.state = hashSeed(seedText) || 1;
  }

  // mulberry32: small, fast, good enough for shuffling a burning library.
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(lo, hi) { // inclusive both ends
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(p) {
    return this.next() < p;
  }

  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Weighted pick over [value, weight] pairs.
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) {
      roll -= w;
      if (roll <= 0) return value;
    }
    return pairs[pairs.length - 1][0];
  }
}

const SEED_WORDS = ['EMBER', 'ASHEN', 'MOTH', 'INKWELL', 'CINDER', 'FOLIO', 'STACKS', 'LANTERN', 'SOOT', 'BINDING'];

export function randomSeed(rng) {
  return `${rng.pick(SEED_WORDS)}-${rng.int(1000, 9999)}`;
}

export function dailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `DAILY-${y}${m}${d}`;
}
