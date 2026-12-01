// Sunpatch Acres — small seeded random source.
// One deterministic generator drives weather rolls, aphid arrivals and
// scene setups, so a ?seed= link always grows the same garden.

export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    // Integer in [0, n).
    int(n) {
      return Math.floor(next() * n);
    },
    // Float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Integer in [min, max).
    rangeInt(min, max) {
      return min + Math.floor(next() * (max - min));
    },
    // True with probability p.
    chance(p) {
      return next() < p;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // Weighted pick: weights must sum to ~1.
    weighted(items, weights) {
      let roll = next();
      for (let i = 0; i < items.length; i++) {
        roll -= weights[i];
        if (roll <= 0) return items[i];
      }
      return items[items.length - 1];
    },
    // Fisher–Yates, returns a fresh array.
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
