// Seeded chance for Sunpatch Acres (mulberry32). A ?seed= in the
// address bar always grows the same garden, which is what the
// screenshot scenes lean on to stay reproducible.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    between: (lo, hi) => lo + next() * (hi - lo),
    whole: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    hits: (p) => next() < p,
  };
}
