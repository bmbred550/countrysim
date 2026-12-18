// CountrySim — Night Atlas map palette, by Cucu (painter) for Claude (engineer).
// Fixed colour bins, not continuous gradients: a tile visibly steps when it crosses
// a threshold, colours stay comparable over time, and toss-ups read as undecided.
// Integration: import in src/main.js with the current ?v=N, then in tileBg()
// (src/ui/hud.js) return NightAtlasPalette.political(demMargin) etc. instead of
// building hsl() strings. Each function returns a style fragment setting
// --tile-a / --tile-b / --tile-ink, consumed by styles/night-atlas.css.

function naStyle(a, b, ink) {
  return "--tile-a:" + a + ";--tile-b:" + b + ";--tile-ink:" + (ink || "#fff") + ";";
}
function naBin(v, edges) { // index of the bin |v| falls into
  var a = Math.abs(v);
  for (var i = 0; i < edges.length; i++) if (a < edges[i]) return i;
  return edges.length;
}

// Political: margin in points, + = Democratic, − = Republican.
// Bins: toss-up <2 · lean 2–5 · likely 5–10 · strong 10–20 · safe 20+.
var NA_DEM = [["#e8dcc0", "#d8c69c", "#3a2f16"], ["#b9d2ea", "#93b8dc", "#16233c"],
  ["#7fa8d0", "#5d8cbd"], ["#4a7fb8", "#35649c"], ["#2c5f9e", "#1d4478"]];
var NA_REP = [["#e8dcc0", "#d8c69c", "#3a2f16"], ["#eec0b4", "#df9c8a", "#3c1a12"],
  ["#dd8f7d", "#c96f5a"], ["#c65f4c", "#a84836"], ["#93332b", "#6f241d"]];
function naPolitical(margin) {
  var t = (margin >= 0 ? NA_DEM : NA_REP)[naBin(margin, [2, 5, 10, 20])];
  return naStyle(t[0], t[1], t[2]);
}

// Ideology: −100 statist (violet) … +100 market (orange). Never party red/blue.
var NA_IDEO_L = [["#cfc4e4", "#b3a3d4", "#241640"], ["#a78bdb", "#8a68c9"],
  ["#7c53c4", "#623da6"], ["#5b3496", "#452470"]];
var NA_IDEO_R = [["#eed9b8", "#e0c08c", "#3a2a10"], ["#e0aa5e", "#cc8c3e"],
  ["#c97a2e", "#a85f1e"], ["#96500f", "#733c0a"]];
function naIdeology(v) {
  var t = (v < 0 ? NA_IDEO_L : NA_IDEO_R)[naBin(v, [15, 35, 60])];
  return naStyle(t[0], t[1], t[2]);
}

// Share / control: 0–100%. Dark slate base filling with brass.
var NA_SHARE = [["#2a3c58", "#1e2e46"], ["#5c5a3c", "#47452c"], ["#8a743c", "#6d5a2c"],
  ["#b08c3e", "#8f702c", "#2c1e04"], ["#d9b36c", "#b98f42", "#2c1e04"]];
function naShare(v) {
  var t = NA_SHARE[naBin(v, [1, 10, 25, 50])];
  return naStyle(t[0], t[1], t[2]);
}

// Development: 0–100, parchment-to-teal sequential (not good/bad).
var NA_ECON = [["#3a4658", "#2c3646"], ["#4a6a6e", "#38545a"], ["#4a8a7d", "#386c61"],
  ["#55a884", "#3f8a6c"], ["#7cc79a", "#57a87c", "#0e2a1c"]];
function naEcon(dev) {
  var t = NA_ECON[naBin(dev, [25, 45, 65, 82])];
  return naStyle(t[0], t[1], t[2]);
}

// Sentiment: −100…+100 diverging rust → ivory → jade. No red/green rainbow.
var NA_SENT_NEG = [["#e8dcc0", "#d8c69c", "#3a2f16"], ["#e0b49a", "#cc9474", "#3c2012"],
  ["#c97a52", "#a85c38"], ["#9c4a2c", "#78361e"]];
var NA_SENT_POS = [["#e8dcc0", "#d8c69c", "#3a2f16"], ["#bcd8b8", "#97bf94", "#16301c"],
  ["#6fae7d", "#528c61"], ["#3f8a5c", "#2c6c46"]];
function naSentiment(v) {
  var t = (v < 0 ? NA_SENT_NEG : NA_SENT_POS)[naBin(v, [10, 30, 60])];
  return naStyle(t[0], t[1], t[2]);
}

window.NightAtlasPalette = {
  political: naPolitical, ideology: naIdeology, share: naShare,
  econ: naEcon, sentiment: naSentiment
};
Object.assign(window, { naPolitical, naIdeology, naShare, naEcon, naSentiment });
