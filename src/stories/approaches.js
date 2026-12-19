// Computer-run countries approaching you (step 2 of the Global Journal design): offers you can accept or decline,
// and pressure such as warnings, tariffs and sanctions. Moves are defined in data/ai/profiles.js (`moves`); the AI
// engine decides when a country makes one and calls storyApproach() through src/ai/actions.js.
//
// Effects on you go through storyFx (src/stories/stories.js), so they work the same in US, China and Taiwan games:
// your relation with that country, mood, cash, influence, and monthly flows for a number of months.
// State in G.stories (offers, flows, moveDay, level), created on first use. No random numbers.

function aiMovesData() { return ((window.GameData && GameData.ai) || {}).moves || []; }
function aiMoveDef(id) { return aiMovesData().filter(function (m) { return m.id === id; })[0]; }

function ensureApproaches() {
  var S = ensureStories();
  if (!S.offers) S.offers = [];
  if (!S.flows) S.flows = [];
  if (!S.moveDay) S.moveDay = {};
  if (!S.level) S.level = "normal";
  return S;
}

// Has this country a relation with you yet (a partner, or a contact you have dealt with)?
function storyKnows(cid) {
  if (!G || cid === storyMe()) return false;
  if (G.partners && G.partners[cid]) return true;
  return storyMe() !== GameData.home && relHas(cid); // China/Taiwan games: anyone in the pair table
}
function storyRelWith(cid) { return window.journalMetric ? journalMetric("rel_" + cid) : 0; }

function storyMoveReady(cid, m) {
  var S = ensureApproaches(), last = (S.moveDay[cid] || {})[m.id];
  if (last != null && G.day - last < m.gap) return false;
  if (m.kind === "offer" && S.offers.some(function (o) { return o.cid === cid; })) return false;
  if (S.flows.some(function (f) { return f.cid === cid && f.id === m.id; })) return false;
  var n = m.need || {}, rel = storyRelWith(cid), prof = aiProfile(cid), me = storyMe();
  if (n.relMin != null && rel < n.relMin) return false;
  if (n.relMax != null && rel > n.relMax) return false;
  if (n.rival && prof.rivals.indexOf(me) < 0) return false;
  if (n.friend && prof.friends.indexOf(me) < 0) return false;
  return true;
}

function storyStartFlow(cid, id, fx) {
  if (fx && fx.monthly && fx.months) ensureApproaches().flows.push({ cid: cid, id: id, until: G.day + fx.months * 30, monthly: fx.monthly });
}
function storyFxWith(cid, fx) {
  if (!fx) return;
  var f = Object.assign({}, fx);
  if (f.rel != null && typeof f.rel === "number") { var r = {}; r[cid] = f.rel; f.rel = r; }
  delete f.monthly; delete f.months;
  storyFx(f, cid);
}
function storyMoveFxText(fx) {
  if (!fx) return "";
  var t = storyFxText({ cash: fx.cash, inf: fx.inf, mood: fx.mood, relChooser: fx.rel });
  if (fx.monthly) t += (t ? " · " : "") + storyFxText(fx.monthly) + "/mo × " + fx.months;
  return t;
}

// The move itself — called for a computer-run country by src/ai/actions.js.
function storyApproach(cid, id, why) {
  var m = aiMoveDef(id); if (!m || !storyMoveReady(cid, m)) return false;
  var S = ensureApproaches();
  (S.moveDay[cid] = S.moveDay[cid] || {})[m.id] = G.day;
  var who = storyFlag(cid) + " " + storyName(cid);
  if (m.kind === "offer") {
    S.offers.push({ cid: cid, id: m.id, until: G.day + (m.days || 60), why: why || "" });
    news("🌍✉️ " + m.icon + " " + who + " " + m.text + " Answer in ☰ → 📔 Journal → 🌍.");
  } else {
    storyFxWith(cid, m.fx); storyStartFlow(cid, m.id, m);
    news("🌍 " + m.icon + " " + who + " " + m.text + (why ? " (" + why + ")" : "") + " " + storyMoveFxText(Object.assign({}, m.fx, { monthly: m.monthly, months: m.months })) + ".");
  }
  return true;
}

function storyOfferList() { return ensureApproaches().offers.slice(); }
function storyOfferCount() { return G ? ensureApproaches().offers.length : 0; }

// You accept (yes) or decline an offer.
function storyAnswerOffer(cid, id, yes) {
  var S = ensureApproaches(), i = -1;
  S.offers.forEach(function (o, k) { if (o.cid === cid && o.id === id) i = k; });
  if (i < 0) return false;
  var m = aiMoveDef(id); S.offers.splice(i, 1);
  var fx = yes ? m.accept : m.decline;
  storyFxWith(cid, fx); if (yes) storyStartFlow(cid, id, fx);
  news("🌍 " + m.icon + " " + m.name + " with " + storyFlag(cid) + " " + storyName(cid) + (yes ? " accepted" : " declined") + (fx ? " — " + storyMoveFxText(fx) : "") + ".");
  return true;
}

// Month end: running flows pay out (or cost), offers that were never answered lapse.
function storyApproachesMonth() {
  var S = ensureApproaches();
  S.flows = S.flows.filter(function (f) {
    if (G.day > f.until) return false;
    storyFx(f.monthly, f.cid);
    return true;
  });
  S.offers = S.offers.filter(function (o) {
    if (G.day < o.until) return true;
    var m = aiMoveDef(o.id); news("🌍 " + (m ? m.icon + " " + m.name : "Offer") + " from " + storyFlag(o.cid) + " lapsed.");
    return false;
  });
}

function storySetLevel(id) {
  var L = ((window.GameData && GameData.ai) || {}).levels || {};
  if (!L[id]) return false;
  ensureApproaches().level = id;
  return true;
}
function storyLevel() { return ensureApproaches().level; }

Object.assign(window, {
  aiMovesData, aiMoveDef, ensureApproaches, storyKnows, storyRelWith, storyMoveReady, storyApproach, storyOfferList,
  storyOfferCount, storyAnswerOffer, storyApproachesMonth, storySetLevel, storyLevel, storyMoveFxText,
});
