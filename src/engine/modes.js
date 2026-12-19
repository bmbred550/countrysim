// Game engines ("modes") and which one runs a country (world plan, stage 5).
// A playable country names its engine in data (`play: { engine, goal }` in data/countries/*.js). The core asks
// the current engine for its day, screens and start instead of checking which country is played.
// Today there are three engines: "classic" (the US game, the default for everything it does not override),
// "china" and "taiwan" (src/modes/). Stage 5 folds them into one, piece by piece; a new playable country picks
// an engine in data and needs no change here. DOM-free.
export function createModes() {
  const engines = {};
  return {
    // Add an engine. Every hook is optional: a missing hook means "do what the classic game does".
    register(id, hooks) { engines[id] = Object.assign({ id }, hooks); return engines[id]; },
    get(id) { return engines[id] || null; },
    ids() { return Object.keys(engines); },
    // The engine that runs a country, from its data file; null if the country is not playable.
    forCountry(country) {
      const id = country && country.play && country.play.engine;
      return (id && engines[id]) || null;
    },
  };
}
