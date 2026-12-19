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
  tickDay() { taiwanTickDay(); },
  afterChoice() { renderAll(); },
  renderHUD() { return tpRenderHUD(); },
  renderMap() { return tpRenderMap(); },
  renderDock() { return tpRenderDock(); },
  openScreen(k) { return tpOpenScreen(k); },
};
