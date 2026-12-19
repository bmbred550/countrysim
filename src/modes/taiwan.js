// The Taiwan engine: hooks that hand the day, the screens and the start over to the Taiwan rules
// (src/systems/taiwan-play.js) and screens (src/ui/taiwan-play.js). Registered in src/main.js.
export default {
  intro: "twIntro",
  start() {
    G = taiwanFreshGame(pendingTwParty);
    G.seed = RNG.seed;
    return function () {
      news("🇹🇼 " + tpParty().icon + " " + tpParty().name + ". 🗳️ Presidential elections Y4 · Y8 — 50%+ to win, then reach Y10 = 🏆.");
      hint("Tap a region: 🚶 visit · 💼 invest · 🗳️ Politics: polls · +Day/▶.");
    };
  },
  // Budget (shared rules: src/systems/sectors.js): sectors from data/taiwan-play.js, 🏛️ laws raise minimums,
  // a demilitarised Taiwan has no Defence minimum.
  budget() { return GameData.taiwanPlay.budget; },
  minBonus(id) { return tpLawMinBonus(id); },
  minExempt(id) { return tpSectorExempt(id); },
  tickDay() { taiwanTickDay(); },
  afterChoice() { renderAll(); },
  renderHUD() { return tpRenderHUD(); },
  renderMap() { return tpRenderMap(); },
  renderDock() { return tpRenderDock(); },
  openScreen(k) { return tpOpenScreen(k); },
};
