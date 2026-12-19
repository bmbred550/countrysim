// The China engine (a one-party game): hooks that hand the day, the screens and the start over to the China
// rules (src/systems/china.js) and screens (src/ui/china.js). Registered in src/main.js. The functions are
// looked up on window when called, so load order does not matter.
export default {
  intro: "cnIntro",
  // Build the new game in G; return what to say once the start screen is gone.
  start() {
    G = chinaFreshGame(pendingLine);
    G.seed = RNG.seed;
    chinaSettle();
    return function () {
      news("🇨🇳 " + cnLine().icon + " " + cnLine().name + ". 🏟️ Party Congress Y5 · Y10 — ⭐ 50+ = 🏆.");
      hint("Tap a province: 🏛️/🏢 invest · 🚶 tour · 🗳️ Politics: policies · +Day/▶.");
    };
  },
  // Budget (shared rules: src/systems/sectors.js): sectors from data/china-play.js, 📜 policies raise minimums.
  budget() { return GameData.chinaPlay.budget; },
  minBonus(id) { return cnPolicyMinBonus(id); },
  tickDay() { chinaTickDay(); },
  afterChoice() { renderAll(); },
  renderHUD() { return cnRenderHUD(); },
  renderMap() { return cnRenderMap(); },
  renderDock() { return cnRenderDock(); },
  openScreen(k) { return cnOpenScreen(k); },
};
