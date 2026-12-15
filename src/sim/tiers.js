// Simulation tiers (restructure step 11): detail where the player looks, cheap updates elsewhere.
//   playable  data/countries/*.js  every region, every day (the game core and src/systems/)
//   major     data/world/world.js  one national total each, monthly
//   minor     data/world/world.js  regional blocs, every 3 months
// World state lives in G.world so it is saved with the game. Deterministic: no random numbers are used
// here, so it never changes the seeded game. Not shown on screen yet; future steps read it.

export const MINOR_EVERY_MONTHS = 3;

export function initWorld(world) {
  const w = { majors: {}, blocs: {}, month: 0 };
  for (const c of world.majors) w.majors[c.id] = { gdp: c.gdp, pop: c.pop };
  for (const b of world.blocs) w.blocs[b.id] = { gdp: b.gdp, pop: b.pop };
  return w;
}

function grow(state, growthPct, months) {
  state.gdp *= Math.pow(1 + growthPct / 100, months / 12);
}

// Called once per game month by the engine clock.
export function monthlyWorld(G, world) {
  if (!G.world) G.world = initWorld(world); // games saved before step 11
  const w = G.world;
  w.month++;
  for (const c of world.majors) grow(w.majors[c.id], c.growth, 1);
  if (w.month % MINOR_EVERY_MONTHS === 0) for (const b of world.blocs) grow(w.blocs[b.id], b.growth, MINOR_EVERY_MONTHS);
}

export function registerTiers(clock, world) {
  clock.onMonth("world", (G) => monthlyWorld(G, world));
}
