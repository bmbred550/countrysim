// Simulation tiers: detail where the player looks, cheap updates elsewhere.
//   playable  data/countries/*.js        every region, every day (the game core and src/systems/)
//   major     data/world/countries.js    big economies (and partner countries): one national total each, monthly
//   minor     data/world/countries.js    every other country: one national total each, every 3 months
// World state lives in G.world so it is saved with the game. Deterministic: no random numbers are used
// here, so it never changes the seeded game. Not shown on screen yet; future steps read it.

export const MINOR_EVERY_MONTHS = 3;
// Economies at least this big ($ trillions a year) update monthly.
export const MAJOR_GDP = 0.5;

// Split the world list into the two tiers. skip = ids simulated in full detail by the game (not in the tiers);
// always = ids that are always major (partner countries, shown on screen).
export function tierWorld(list, skip, always) {
  const majors = [], minors = [];
  for (const c of list) {
    if (skip.includes(c.id)) continue;
    (always.includes(c.id) || c.gdp >= MAJOR_GDP ? majors : minors).push(c);
  }
  return { majors, minors };
}

export function initWorld(world) {
  const w = { majors: {}, minors: {}, month: 0 };
  for (const c of world.majors) w.majors[c.id] = { gdp: c.gdp, pop: c.pop };
  for (const c of world.minors) w.minors[c.id] = { gdp: c.gdp, pop: c.pop };
  return w;
}

function grow(state, growthPct, months) {
  state.gdp *= Math.pow(1 + growthPct / 100, months / 12);
}

// Games saved before the world list (stage 2 of the world plan) hold 11 majors and 6 regional blocs: keep the
// countries they have, add the missing ones from the data, and drop the blocs.
function catchUp(w, world) {
  if (w.blocs) delete w.blocs;
  if (!w.minors) w.minors = {};
  for (const c of world.majors) if (!w.majors[c.id]) w.majors[c.id] = w.minors[c.id] || { gdp: c.gdp, pop: c.pop };
  for (const c of world.minors) if (!w.minors[c.id]) w.minors[c.id] = { gdp: c.gdp, pop: c.pop };
}

// Called once per game month by the engine clock.
export function monthlyWorld(G, world) {
  if (!G.world) G.world = initWorld(world); // games saved before step 11
  const w = G.world;
  if (w.blocs || !w.minors) catchUp(w, world);
  w.month++;
  for (const c of world.majors) grow(w.majors[c.id], c.growth, 1);
  if (w.month % MINOR_EVERY_MONTHS === 0) for (const c of world.minors) grow(w.minors[c.id], c.growth, MINOR_EVERY_MONTHS);
}

export function registerTiers(clock, world) {
  clock.onMonth("world", (G) => monthlyWorld(G, world));
}
