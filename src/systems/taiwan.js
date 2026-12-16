// Taiwan's status: 💭 independence wish and 🏛️ actual independence (numbers in data/taiwan.js).
// Classic-script style like the other systems: reads G by name and publishes its functions on window.
//
// - Runs at each month end in both games: onMonth("taiwan") in a US game, chinaTickDay() in a China game.
// - State lives in G.taiwan, created on first use, so older saves load unchanged (no save bump).
//   base = national wish before regional leans · adj = extra wish per region (abbr → points) ·
//   actual = actual independence · steps = times each step was taken · last = day of the last step.
// - No random numbers. Changes reach the rest of the game only through stepFx (relations / ⭐).

function TWD() { return window.GameData && GameData.taiwan; }
function twRegionsData() { var c = GameData.countries && GameData.countries.tw; return c ? c.regions : []; }

// Wish of one region (data entry from data/countries/tw.js) for a given national base.
function twRegionWish(r, base, adj) {
  return clamp(base - r.ideo * TWD().regionPull + ((adj && adj[r.a]) || 0), 0, 100);
}
function twAverage(base, adj) {
  var t = 0, p = 0; twRegionsData().forEach(function (r) { t += twRegionWish(r, base, adj) * r.pop; p += r.pop; });
  return p ? t / p : base;
}

function ensureTaiwan() {
  if (!G.taiwan) {
    var D = TWD();
    // pick the base so that the population average starts at start.wish
    var base = D.start.wish, off = twAverage(base, {}) - base;
    G.taiwan = { base: base - off, adj: {}, actual: D.start.actual, steps: {}, last: -99999 };
  }
  return G.taiwan;
}

function taiwanWish(abbr) {
  var t = ensureTaiwan();
  if (abbr) { var r = twRegionsData().filter(function (x) { return x.a === abbr; })[0]; return r ? twRegionWish(r, t.base, t.adj) : 0; }
  return twAverage(t.base, t.adj);
}
function taiwanActual() { return ensureTaiwan().actual; }

// Move the national wish (all regions alike), or one region's wish when abbr is given.
function taiwanShift(d, abbr) {
  var t = ensureTaiwan();
  if (abbr) t.adj[abbr] = clamp((t.adj[abbr] || 0) + d, -60, 60);
  else t.base = clamp(t.base + d, -20, 120);
}

// Outside conditions a step can need.
function taiwanNeed(key) {
  var cn = G.mode === "cn", t = ensureTaiwan();
  if (key === "usRecognises") return cn ? !!(G.rel && G.rel.us <= -40) : !!t.usRecognised;
  if (key === "noVeto") return cn ? t.cnPolicy === "support" : false; // in a US game Beijing always vetoes
  return false;
}

// Why a step can or cannot happen now: { ok, why }.
function taiwanStepCheck(s) {
  var t = ensureTaiwan(), n = t.steps[s.id] || 0, w = taiwanWish();
  if (n >= (s.times || 1)) return { ok: false, done: true, why: "done" };
  var missing = (s.after || []).filter(function (id) { return !t.steps[id]; });
  if (missing.length) return { ok: false, why: "after " + (missing.length > 1 ? missing.length + " steps" : twStep(missing[0]).name) };
  if (w < s.wish) return { ok: false, why: "💭 " + s.wish + "+" };
  if (s.need && !taiwanNeed(s.need)) return { ok: false, why: TAIWAN_NEED_TEXT[s.need] || s.need };
  return { ok: true };
}
var TAIWAN_NEED_TEXT = { usRecognises: "needs the US to recognise it", noVeto: "needs no 🇨🇳 veto at the UN" };
function twStep(id) { return TWD().steps.filter(function (s) { return s.id === id; })[0]; }

function taiwanTakeStep(s) {
  var t = ensureTaiwan(), D = TWD();
  t.steps[s.id] = (t.steps[s.id] || 0) + 1; t.last = G.day;
  t.actual = clamp(t.actual + s.add, 0, 100);
  if (G.mode === "cn") { if (t.cnPolicy !== "support") journalApply(D.stepFx.cn); }
  else journalApply(D.stepFx.us);
  news("🇹🇼 " + s.icon + " " + s.name + " — 🏛️ independence " + Math.round(t.actual) + "/100.");
  toast("🇹🇼 " + s.icon + " " + s.name);
}

function tickTaiwan(g) {
  if (!g || g.over || !TWD() || !(GameData.countries && GameData.countries.tw)) return;
  var t = ensureTaiwan(), D = TWD();
  t.base = clamp(t.base + D.drift, -20, 120);
  if (G.day - t.last < D.stepGap) return;
  for (var i = 0; i < D.steps.length; i++) if (taiwanStepCheck(D.steps[i]).ok) { taiwanTakeStep(D.steps[i]); return; }
}

function registerTaiwan(clock) { clock.onMonth("taiwan", tickTaiwan); }

Object.assign(window, {
  ensureTaiwan, taiwanWish, taiwanActual, taiwanShift, taiwanNeed, taiwanStepCheck, tickTaiwan, registerTaiwan,
});
