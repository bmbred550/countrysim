// Taiwan's status: 💭 independence wish and 🏛️ actual independence (numbers in data/taiwan.js).
// Classic-script style like the other systems: reads G by name and publishes its functions on window.
//
// - Actual independence = 💰 economic + 🗳️ political + 🛡️ military autonomy (taiwanAutonomy) + step points.
//   G.taiwan.actual is a cache refreshed by ensureTaiwan() and after every change.
// - Runs at each month end in both games: onMonth("taiwan") in a US game, chinaTickDay() in a China game.
// - State lives in G.taiwan, created on first use, so older saves load unchanged (no save bump).
//   base = national wish before regional leans · adj = extra wish per region (abbr → points) ·
//   steps = times each step was taken · stepPts = their points · last = day of the last step · net = China's
//   influence network level · tradeAdj = extra trade dependence from events · demil = no own army · cnInv = mainland $bn.
// - Standing policies (data `policies`): China's in a China game (G.taiwan.cnPolicy), the US's in a US game
//   (G.taiwan.usPolicy). The defaults (Do nothing / Strategic ambiguity) change nothing, so golden runs replay.
// - No random numbers. Changes reach the rest of the game only through step costs, policies and actions.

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
  var D = TWD(), A = D.autonomy;
  if (!G.taiwan) {
    // pick the base so that the population average starts at start.wish
    var base = D.start.wish, off = twAverage(base, {}) - base;
    G.taiwan = { base: base - off, adj: {}, steps: {}, stepPts: 0, last: -99999, net: A.netStart, tradeAdj: 0, demil: false };
  }
  var t = G.taiwan;
  if (t.stepPts == null) { // a save from before the autonomies: re-count the steps at their new values
    t.stepPts = 0; D.steps.forEach(function (s) { t.stepPts += (t.steps[s.id] || 0) * s.add; });
    t.net = A.netStart; t.tradeAdj = 0; t.demil = !!t.reunified;
  }
  t.actual = twActualNow(t);
  return t;
}

// ---- the three autonomies ----
// Salience-weighted share (0…1) of social values on which Taiwan differs from China.
function twValueGap() {
  var tw = (G.taiwan && G.taiwan.values) || GameData.countries.tw.values, cn = GameData.countries.cn.values, d = 0, all = 0;
  (window.VALUES || []).forEach(function (v) { all += v.sal; if (tw[v.id] !== cn[v.id]) d += v.sal; });
  return all ? d / all : 0.5;
}
function twTradeDep(t) {
  var A = TWD().autonomy, x = A.trade0 + (t.tradeAdj || 0), d = G.dip && (G.mode === "cn" ? G.dip.tw : G.mode === "tw" ? G.dip.cn : null);
  if (d && d.deal > 0) x += A.tradeDeal;
  if (d && d.tariff > 0) x -= A.tradeTariff;
  return clamp(x, 0, 1);
}
function twInvDep(t) {
  var A = TWD().autonomy, bn = 0; for (var k in (t.cnInv || {})) bn += t.cnInv[k];
  return clamp(A.inv0 + bn * A.invPerBn, 0, 1);
}
function taiwanAutonomy(t) {
  t = t || G.taiwan; var A = TWD().autonomy;
  var trade = twTradeDep(t), inv = twInvDep(t), gap = twValueGap(), net = t.net || 0;
  var lf = G && G.mode === "tw" && window.tpLawFx ? tpLawFx() : { econAut: 0, polAut: 0 }; // Taiwan game: laws in force
  return { trade: trade, inv: inv, gap: gap, net: net,
    econ: clamp(A.each * (1 - (trade + inv) / 2) + lf.econAut, 0, A.each),
    pol: clamp(A.each * (A.polFloor + (1 - A.polFloor) * gap) * (1 - A.netCut * net) + lf.polAut, 0, A.each),
    mil: t.demil ? 0 : A.each };
}
function twActualNow(t) { var a = taiwanAutonomy(t); return clamp(a.econ + a.pol + a.mil + (t.stepPts || 0), 0, 100); }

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
  if (G.mode === "tw") { var Q = GameData.taiwanPlay.question; // Taiwan game: by your relations
    if (key === "usRecognises") return !!(relHas("us") && relOf("us") >= Q.usRecognisesAt);
    if (key === "noVeto") return !!(relHas("cn") && relOf("cn") >= Q.cnAbstainsAt);
  }
  if (key === "usRecognises") return cn ? !!(relHas("us") && relOf("us") <= -40) : !!t.usRecognised;
  if (key === "noVeto") return cn ? taiwanPolicyId() === "support" : false; // in a US game Beijing always vetoes
  return false;
}

// Why a step can or cannot happen now: { ok, why }.
function taiwanStepCheck(s) {
  var t = ensureTaiwan(), n = t.steps[s.id] || 0, w = taiwanWish();
  if (n >= (s.times || 1)) return { ok: false, done: true, why: "done" };
  var missing = (s.after || []).filter(function (id) { return !t.steps[id]; });
  if (missing.length) return { ok: false, why: "after " + (missing.length > 1 ? missing.length + " steps" : twStep(missing[0]).name) };
  if (w < s.wish) return { ok: false, why: "💭 " + s.wish + "+" };
  if (s.need && !taiwanNeed(s.need)) return { ok: false, why: taiwanNeedText(s.need) };
  return { ok: true };
}
var TAIWAN_NEED_TEXT = { usRecognises: "needs the US to recognise it", noVeto: "needs no 🇨🇳 veto at the UN" };
function taiwanNeedText(key) {
  if (G.mode === "tw") { var Q = GameData.taiwanPlay.question;
    if (key === "usRecognises") return "needs 🇺🇸🤝 ≥ " + Q.usRecognisesAt;
    if (key === "noVeto") return "needs 🇨🇳🤝 ≥ " + Q.cnAbstainsAt + " (no veto)"; }
  return TAIWAN_NEED_TEXT[key] || key;
}
function twStep(id) { return TWD().steps.filter(function (s) { return s.id === id; })[0]; }

function taiwanTakeStep(s) {
  var t = ensureTaiwan(), D = TWD(), cn = G.mode === "cn", support = taiwanPolicyId() === "support";
  t.steps[s.id] = (t.steps[s.id] || 0) + 1; t.last = G.day;
  t.stepPts += s.add; t.actual = twActualNow(t);
  if (cn) { if (!support) journalApply(D.stepFx.cn); }
  else if (G.mode === "tw") journalApply(GameData.taiwanPlay.question.stepFx);
  else journalApply(D.stepFx.us);
  news("🇹🇼 " + s.icon + " " + s.name + " — 🏛️ independence " + Math.round(t.actual) + "/100.");
  toast("🇹🇼 " + s.icon + " " + s.name);
  if (s.id === "unseat" && !t.full) { // full independence comes with the UN seat
    t.full = G.day || 1;
    if (cn) { if (!support) journalApply(D.full.cn); } else journalApply(D.full.us);
    news("🇹🇼🎉 Taiwan is fully independent, with a seat at the UN" + (cn && !support ? " — a heavy blow to the Party (⭐)." : "."));
  }
}

// Reunification talks succeed: the formal steps are undone and defence passes to Beijing (no own army).
function taiwanReunify() {
  var t = ensureTaiwan();
  t.steps = {}; t.stepPts = 0; t.last = G.day; t.reunified = G.day; t.full = 0; t.demil = true;
  taiwanShift(-10); t.actual = twActualNow(t);
  news("🇹🇼🤝 Cross-strait reunification talks agree a framework — Taiwan's defence passes to Beijing, 🏛️ independence " + Math.round(t.actual) + ".");
}

// ---- China game: China's influence network in Taiwan (lowers political autonomy) ----
function canTaiwanNet(dir) {
  var t = ensureTaiwan(), N = TWD().network, A = TWD().autonomy; t.cd = t.cd || {};
  if (G.mode !== "cn") return { ok: false, why: "not available" };
  if (dir > 0 && t.net >= A.netMax) return { ok: false, why: "lv" + A.netMax + " max" };
  if (dir < 0 && t.net <= 0) return { ok: false, why: "no network" };
  if (dir > 0 && t.cd.net > G.day) return { ok: false, why: "⏳ " + durStr(t.cd.net - G.day) };
  if (dir > 0 && G.influence < N.cost) return { ok: false, why: "need ◆" + N.cost };
  return { ok: true };
}
function taiwanNet(dir) {
  var chk = canTaiwanNet(dir);
  if (!chk.ok) { toast("🕵️ " + chk.why); return false; }
  var t = ensureTaiwan(), N = TWD().network;
  if (dir > 0) { G.influence -= N.cost; t.cd.net = G.day + N.cd; }
  t.net += dir > 0 ? 1 : -1; t.actual = twActualNow(t);
  news("🕵️ China's influence network in Taiwan " + (dir > 0 ? "grows" : "pulls back") + " — lv" + t.net + " · 🗳️ political autonomy " + taiwanAutonomy(t).pol.toFixed(1) + ".");
  return true;
}
// Monthly exposure check (China game, above the safe level only, so passive games draw no random numbers here).
function twNetExposure(t) {
  var N = TWD().network;
  if (G.mode !== "cn" || t.net <= N.safeLevel) return;
  if (rnd() * 100 >= t.net * N.exposePct) return;
  t.net--; journalApply(N.exposed);
  news("🕵️❗ Taiwan exposes a mainland influence network — lv" + t.net + " · " + journalFxText(N.exposed) + ".");
  toast("🕵️❗ Network exposed in Taiwan");
}

// ---- standing policies ----
function taiwanSide() { return G.mode === "cn" ? "cn" : "us"; }
function taiwanPolicyData(side) { return TWD().policies[side || taiwanSide()]; }
function taiwanPolicyId(side) {
  side = side || taiwanSide(); var t = ensureTaiwan(), k = side === "cn" ? "cnPolicy" : "usPolicy";
  return t[k] || taiwanPolicyData(side).start;
}
function taiwanPolicy(side) {
  var id = taiwanPolicyId(side); return taiwanPolicyData(side).options.filter(function (o) { return o.id === id; })[0];
}

function canSetTaiwanPolicy(id) {
  var P = taiwanPolicyData(), t = ensureTaiwan();
  if (!P.options.some(function (o) { return o.id === id; })) return { ok: false, why: "no such policy" };
  if (taiwanPolicyId() === id) return { ok: false, why: "current" };
  var wait = P.gap - (G.day - (t.polDay != null ? t.polDay : -99999));
  if (wait > 0) return { ok: false, why: "⏳ " + durStr(wait) };
  if (G.influence < P.cost) return { ok: false, why: "need ◆" + P.cost };
  return { ok: true };
}

function setTaiwanPolicy(id) {
  var chk = canSetTaiwanPolicy(id);
  if (!chk.ok) { toast("🇹🇼 " + chk.why); return false; }
  var P = taiwanPolicyData(), t = ensureTaiwan(), o = P.options.filter(function (x) { return x.id === id; })[0];
  G.influence -= P.cost; t.polDay = G.day;
  t[taiwanSide() === "cn" ? "cnPolicy" : "usPolicy"] = id;
  journalApply(o.once);
  news("🇹🇼 " + (taiwanSide() === "cn" ? "Beijing" : "Washington") + "'s Taiwan policy: " + o.icon + " " + o.name + ".");
  return true;
}

// Monthly relation push from the US policy, as itemised drift parts for src/systems/partners.js.
function taiwanUsDriftParts(pid) {
  if (G.mode === "cn" || !G.taiwan) return [];
  var o = taiwanPolicy("us"), v = o.relMo && o.relMo[pid];
  return v ? [["🇹🇼 " + o.icon + " " + o.name, v]] : [];
}
// China game: push on the relation with pid (relOf) per month (src/systems/china.js daily relation loop).
function taiwanCnRelPush(pid) {
  if (G.mode !== "cn" || !G.taiwan) return 0;
  var o = taiwanPolicy("cn"); return (o.relMo && o.relMo[pid]) || 0;
}
// China game: ⭐ Party confidence target part from the Taiwan question, or null.
function taiwanConfPart() {
  if (G.mode !== "cn" || !G.taiwan) return null;
  var o = taiwanPolicy("cn"), v = o.conf || 0;
  if (G.taiwan.full && o.id !== "support") v += TWD().full.cnPart;
  return v ? ["🇹🇼 " + (G.taiwan.full ? "Taiwan lost" : o.name), v] : null;
}

// ---- China-game actions ----
function twAction(id) { return TWD().cnActions.filter(function (a) { return a.id === id; })[0]; }
function canTaiwanAction(id) {
  var a = twAction(id), t = ensureTaiwan(); t.cd = t.cd || {};
  if (!a || G.mode !== "cn") return { ok: false, why: "not available" };
  if (taiwanPolicyId("cn") !== a.policy) return { ok: false, why: "needs " + taiwanPolicyData("cn").options.filter(function (o) { return o.id === a.policy; })[0].name };
  if (t.cd[id] > G.day) return { ok: false, why: "⏳ " + durStr(t.cd[id] - G.day) };
  if (G.influence < (a.inf || 0)) return { ok: false, why: "need ◆" + a.inf };
  if (a.cash && G.treasury < a.cash) return { ok: false, why: "need $" + a.cash + "bn" };
  return { ok: true };
}
function doTaiwanAction(id) {
  var chk = canTaiwanAction(id);
  if (!chk.ok) { toast("🇹🇼 " + chk.why); return false; }
  var a = twAction(id), t = ensureTaiwan();
  G.influence -= a.inf || 0; if (a.cash) G.treasury -= a.cash;
  t.cd[id] = G.day + a.cd;
  journalApply(a.fx);
  if (a.delay) t.last = Math.max(t.last, G.day);       // Taiwan's next step waits a full year
  if (a.now) t.last = -99999;                           // Taiwan may take its next step at this month end
  news("🇹🇼 " + a.icon + " " + a.name + " — " + journalFxText(a.fx) + ".");
  return true;
}

// ---- China game: Diplo with Taiwan and mainland investment ----
function taiwanCnDiplo(act, d) {
  var v = TWD().cnDiploWish[act];
  if (act === "tariff" && !(d && d.tariff > 0)) return; // lifting tariffs does not move the wish
  if (v) taiwanShift(v);
}

function canCnInvestTaiwan(abbr) {
  var I = TWD().cnInvest;
  if (G.mode !== "cn") return { ok: false, why: "not available" };
  if (relOf("tw") <= I.needRel) return { ok: false, why: "🇹🇼🤝 must be above " + I.needRel };
  if (G.treasury < I.amount) return { ok: false, why: "need " + fmt(I.amount) };
  return { ok: true };
}
// Effect of the next tap in a region: [wish change, $bn invested so far].
function cnInvestTaiwanNext(abbr) {
  var I = TWD().cnInvest, t = ensureTaiwan(), done = (t.cnInv && t.cnInv[abbr]) || 0;
  return [I.wish * Math.pow(I.decay, Math.round(done / I.amount)), done];
}
function cnInvestTaiwan(abbr) {
  var chk = canCnInvestTaiwan(abbr);
  if (!chk.ok) { toast("🇹🇼 " + chk.why); return false; }
  var I = TWD().cnInvest, t = ensureTaiwan(), nx = cnInvestTaiwanNext(abbr);
  t.cnInv = t.cnInv || {};
  G.treasury -= I.amount; t.cnInv[abbr] = nx[1] + I.amount;
  taiwanShift(nx[0], abbr);
  relSet("tw", clamp(relOf("tw") + I.rel, -100, 100)); t.actual = twActualNow(t);
  var r = twRegionsData().filter(function (x) { return x.a === abbr; })[0];
  news("🏭 Mainland firms invest " + fmt(I.amount) + " in 🇹🇼 " + (r ? r.n : abbr) + " — 💭 " + sgn(nx[0], 1) + " there.");
  return true;
}

// ---- US game: formal recognition ----
function canUsRecognise() {
  var t = ensureTaiwan(), r = TWD().usRecognise;
  if (G.mode === "cn") return { ok: false, why: "not available" };
  if (t.usRecognised) return { ok: false, why: "done" };
  if (taiwanPolicyId("us") !== "taipei") return { ok: false, why: "needs 🛡️ Back Taipei" };
  if (G.influence < r.inf) return { ok: false, why: "need ◆" + r.inf };
  return { ok: true };
}
function usRecogniseTaiwan() {
  var chk = canUsRecognise();
  if (!chk.ok) { toast("🇹🇼 " + chk.why); return false; }
  var t = ensureTaiwan(), r = TWD().usRecognise;
  G.influence -= r.inf; t.usRecognised = true; t.usRecDay = G.day; journalApply(r.fx);
  news("🇺🇸🇹🇼 Washington is ready to recognise Taiwan — " + journalFxText(r.fx) + ". Taiwan takes the step once 💭 70+.");
  return true;
}

function tickTaiwan(g) {
  if (!g || g.over || !TWD() || !(GameData.countries && GameData.countries.tw)) return;
  var t = ensureTaiwan(), D = TWD(), pol = G.mode === "tw" ? {} : taiwanPolicy(); // the home side's policy
  var gapScale = twValueGap() / (t.gap0 || (t.gap0 = twValueGap())); // values closer to China's → the wish grows slower
  t.base = clamp(t.base + D.drift * gapScale + (pol.wishMo || 0), -20, 120);
  twNetExposure(t);
  t.actual = twActualNow(t);
  if (G.mode === "tw") return; // playing Taiwan: the steps are the player's choice (src/systems/taiwan-play.js)
  var gap = (G.mode === "cn" && taiwanPolicy("cn").stepGap) || D.stepGap;
  if (G.day - t.last < gap) return;
  for (var i = 0; i < D.steps.length; i++) if (taiwanStepCheck(D.steps[i]).ok) { taiwanTakeStep(D.steps[i]); return; }
}

function registerTaiwan(clock) { clock.onMonth("taiwan", tickTaiwan); }

Object.assign(window, {
  ensureTaiwan, taiwanWish, taiwanActual, taiwanShift, taiwanNeed, taiwanStepCheck, taiwanTakeStep, twStep, taiwanNeedText, tickTaiwan, registerTaiwan, taiwanReunify,
  taiwanSide, taiwanPolicyData, taiwanPolicyId, taiwanPolicy, canSetTaiwanPolicy, setTaiwanPolicy, taiwanUsDriftParts,
  taiwanCnRelPush, taiwanConfPart, canTaiwanAction, doTaiwanAction, canUsRecognise, usRecogniseTaiwan,
  taiwanCnDiplo, canCnInvestTaiwan, cnInvestTaiwanNext, cnInvestTaiwan, taiwanAutonomy, twActualNow, twValueGap, canTaiwanNet, taiwanNet,
});
