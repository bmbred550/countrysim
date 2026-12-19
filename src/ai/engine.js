// Computer-run countries: the engine. It only chooses. For each move open to a country it adds up how much the
// move serves that country's goals (data/ai/profiles.js) and picks the best one. It never changes the game
// itself: every move goes through src/ai/actions.js, which calls the same functions as the player's buttons.
// Design doc: https://claude.ai/artifact/1XBdEUfQdixHAYkHspMNyj
//
// Classic-script style like the systems: reads G and GameData by name and publishes its functions on window.
// Deterministic: the small "noise" that varies close calls comes from a hash of the game seed, the country, the
// decision and the day, never from rnd(), so the game's own random stream is untouched.
// ?ai=0 in the page address switches computer players off (other countries then stay passive, as before).

function aiOn() { return !/[?&]ai=0\b/.test((window.location && location.search) || ""); }
function aiData() { return (window.GameData && GameData.ai) || { goals: {}, governments: {}, countries: {}, engine: {} }; }
function aiPlayer() { return (G && G.mode) || (window.GameData && GameData.home); }

// The country's entry in the world list (data/world/countries.js): name, flag, government type, GDP.
function aiWorldEntry(cid) {
  var w = window.GameData && GameData.world;
  return (w && w.byId && w.byId[cid]) || null;
}

// A country's full profile: its hand-tuned entry, filled in from its government type's defaults.
function aiProfile(cid) {
  var D = aiData(), own = D.countries[cid] || {}, cd = window.GameData && GameData.countries && GameData.countries[cid];
  var maj = aiWorldEntry(cid);
  var gov = own.gov || (cd && cd.government && cd.government.type) || (maj && maj.gov) || "default";
  var base = D.governments[gov] || D.governments["default"] || { goals: [], bold: 0.5, ideo: {} };
  return {
    id: cid, gov: gov,
    name: (cd && cd.name) || own.name || (maj && maj.name) || cid,
    flag: (cd && cd.flag) || own.flag || (maj && maj.flag) || "🏳️",
    gdp: own.gdp || (cd && cd.national && cd.national.gdp) || (maj && maj.gdp) || 0.5,
    goals: own.goals || base.goals || [],
    bold: own.bold != null ? own.bold : (base.bold != null ? base.bold : 0.5),
    ideo: Object.assign({}, base.ideo || {}, own.ideo || {}),
    friends: own.friends || [], rivals: own.rivals || [],
  };
}

// How one country feels about another: friend +1, rival −1, else 0; toward you, your relation counts too.
function aiStance(cid, other) {
  if (!other || other === cid) return 0;
  var p = aiProfile(cid);
  return p.friends.indexOf(other) >= 0 ? 1 : p.rivals.indexOf(other) >= 0 ? -1 : 0;
}
function aiRelWithPlayer(cid) {
  return (window.journalMetric && cid !== aiPlayer()) ? journalMetric("rel_" + cid) : 0;
}

// Seeded noise in −1…+1 (FNV-1a hash), the same for the same game, country, decision and day.
function aiNoise(cid, key) {
  var str = (G && G.seed || 0) + "|" + cid + "|" + key + "|" + (G ? G.day : 0), h = 2166136261;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

// Score one option {tags, toward, sides, bias} for a country. Returns {score, why} — why = the main reason in words.
function aiScore(cid, opt, key) {
  var D = aiData(), E = D.engine || {}, p = aiProfile(cid), tags = opt.tags || [], score = 0, best = { v: 0, why: "" };
  var has = function (t) { return tags.indexOf(t) >= 0; };
  p.goals.forEach(function (g) {
    var goal = D.goals[g[0]]; if (!goal) return;
    var v = 0; tags.forEach(function (t) { v += (goal.like[t] || 0); });
    v *= g[1]; score += v;
    if (v > best.v) best = { v: v, why: goal.name };
  });
  var ideo = p.ideo || {};
  if (has("green")) score += (ideo.green || 0) * (E.ideo || 0);
  if (has("trade")) score += (ideo.trade || 0) * (E.ideo || 0);
  if (has("protect")) score -= (ideo.trade || 0) * (E.ideo || 0);
  if (has("confront")) score += (p.bold - 0.5) * (E.bold || 0);
  if (has("cost")) score += (p.bold - 0.5) * (E.boldCost || 0);
  var me = aiPlayer();
  if (opt.toward) {
    var st = aiStance(cid, opt.toward), rp = opt.toward === me ? aiRelWithPlayer(cid) / 100 * (E.relPlayer || 0) : 0;
    if (has("confront")) {
      var tv = -st * (E.toward || 0) - rp; score += tv;
      if (tv > best.v) best = { v: tv, why: "against " + aiProfile(opt.toward).name };
    }
    if (has("trade") || has("appease") || has("cooperate")) score += st * (E.towardSoft || 0) + rp;
  }
  if (opt.sides && opt.sides !== cid) {
    var sv = aiStance(cid, opt.sides) * (E.sides || 0) + (opt.sides === me ? aiRelWithPlayer(cid) / 100 * (E.relPlayer || 0) : 0);
    score += sv;
    if (sv > best.v) best = { v: sv, why: "standing with " + aiProfile(opt.sides).name };
  }
  score += opt.bias || 0; // e.g. the 🤖 Easy / Hard setting
  score += aiNoise(cid, key) * (E.noise || 0);
  return { score: score, why: best.why };
}

// Pick the best of several options. Ties go to the first. Returns {i, why, scores}.
function aiChoose(cid, opts, key) {
  var bi = 0, bs = -Infinity, why = "", scores = [];
  opts.forEach(function (o, i) {
    var r = aiScore(cid, o, key + ":" + i); scores.push(r.score);
    if (r.score > bs) { bs = r.score; bi = i; why = r.why; }
  });
  return { i: bi, why: why, scores: scores };
}

Object.assign(window, { aiOn, aiData, aiPlayer, aiProfile, aiStance, aiNoise, aiScore, aiChoose });
