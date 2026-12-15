// Seeded random numbers (mulberry32). Same seed + same player actions = same game.
// `state` is a plain object so it can be saved and restored: {seed, s}.

export function createRng(seed = 0) {
  const state = { seed: 0, s: 0 };
  const rng = {
    state,
    seed(n) { state.seed = n >>> 0; state.s = state.seed; },
    next() {
      let t = (state.s = (state.s + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
  rng.seed(seed);
  return rng;
}

// ?seed=123 in the page address replays a game; otherwise pick a fresh seed.
export function seedFromUrl(search) {
  const m = /[?&]seed=(\d+)/.exec(search || "");
  if (m) return Number(m[1]) >>> 0;
  return ((Date.now() % 4294967296) ^ Math.floor(Math.random() * 4294967296)) >>> 0;
}
