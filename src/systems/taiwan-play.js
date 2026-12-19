// Taiwan mode: the player leads Taiwan (chosen on the start screen). Numbers in data/taiwan-play.js, regions in
// data/countries/tw.js, the independence bars in src/systems/taiwan.js. Classic-script style like the other
// systems: reads and writes the game globals and publishes its functions on window.
//
// A Taiwan game has G.mode === "tw". tickDay() in src/game-core.js hands the whole day to taiwanTickDay(), so
// nothing here runs in a US or China game. Model in one breath: each region votes for or against your party by
// its own lean, your 👍 approval, the economy, how far its 💭 independence wish is from your party's line, your
// visits and investment, minus fatigue for terms already served. Presidential elections come in Year 4 and
// Year 8 (popular vote, 50%+ wins); win both and reach Year 10 to win. All randomness goes through rnd().

function TP() { return window.GameData.taiwanPlay; }
function tpParty() { var id = G.party; return TP().parties.filter(function (p) { return p.id === id; })[0] || TP().parties[0]; }
function tpReg() { return G.twReg; }
function tpFind(a) { return tpReg().filter(function (s) { return s.a === a; })[0]; }
function tpStance() { return G.stance != null ? G.stance : tpParty().stance; }

// ---------- new game ----------
function tpMakeReg(r) {
  var o = {};
  ["a", "n", "cap", "kind", "x", "y", "pop", "ideo", "dev", "out", "unemp", "ind", "res", "geo"].forEach(function (k) { if (r[k] !== undefined) o[k] = r[k]; });
  o.country = "TW"; o.dev0 = r.dev; o.unemp0 = r.unemp; o.out0 = r.out;
  o.visit = 0; o.visitCd = 0; o.inv = 0;
  return o;
}

function taiwanFreshGame(partyId) {
  var P = TP(), st = P.start;
  rngSeed(nextSeed());
  var party = P.parties.filter(function (p) { return p.id === partyId; })[0] || P.parties[0];
  var g = {
    mode: "tw", party: party.id, stance: party.stance, day: 0, month: 0, over: false, endKind: null, log: [],
    treasury: st.treasury, debt: st.debt, influence: st.influence, approval: st.approval,
    econ: { growth: st.growth, infl: st.infl, unemp: st.unemp, hist: [] },
    termsWon: 0, nextElection: P.electionEvery, electionWarned: 0, lastNet: 0, lastParts: [], lastVote: null,
    twReg: window.GameData.countries.tw.regions.map(tpMakeReg),
  };
  g.econ.hist.push({ g: g.econ.growth, i: g.econ.infl, f: g.econ.unemp });
  tpEnsure(g);
  return g;
}

// Budget, chips and diplomacy state (also fills them in on saves made before they existed).
function tpEnsure(g) {
  g = g || G; var P = TP();
  if (!g.budget) g.budget = Object.assign({}, P.budget.start);
  if (g.chips == null) g.chips = P.chips.start;
  if (!g.rel) { g.rel = {}; P.partners.forEach(function (p) { g.rel[p.id] = p.start; }); }
  if (!g.dip) { g.dip = {}; P.partners.forEach(function (p) { g.dip[p.id] = { deal: 0, tariff: 0, cd: 0 }; }); }
  if (!g.usCd) g.usCd = { arms: 0, plant: 0 };
  if (g.screen == null) g.screen = false;
  if (g.arms == null) g.arms = 0;
  if (g.mainlandN == null) g.mainlandN = 0;
  if (!g.press) g.press = { drills: 0, sanc: 0, firm: 0, sancDay: -9999, blockDay: -9999 };
  if (g.pact === undefined) g.pact = null;
  if (g.invadeAt == null) g.invadeAt = 0;
  if (g.rearmAt == null) g.rearmAt = 0;
  if (g.cnBaseAdj == null) g.cnBaseAdj = 0;
  if (g.stepDay == null) g.stepDay = -9999;
  return g;
}

// ---------- budget ----------
function tpSector(id) { return TP().budget.sectors.filter(function (c) { return c.id === id; })[0]; }
// A sector's minimum % today: data floor + 🏛️ laws in force (tpLawFx().min). Read this, never c.min.
function tpSectorMin(id) { var lf = window.tpLawFx ? tpLawFx().min[id] || 0 : 0; return Math.max(0, tpSector(id).min + lf); }
// A demilitarised Taiwan has no Defence minimum.
function tpSectorExempt(id) { return id === "defence" && tpDemil(); }
function tpUnderfunded() { return TP().budget.sectors.filter(function (c) { return G.budget[c.id] < tpSectorMin(c.id) && !tpSectorExempt(c.id); }); }
function tpDemil() { return !!(G.taiwan && G.taiwan.demil); }
function tpSpend() { var B = TP().budget; return B.total * (100 - G.budget.reserve) / 100; }
function tpBudgetShift(id, d) {
  var b = G.budget;
  if (d > 0) {
    var from = b.reserve > 0 ? "reserve" : null;
    if (!from) { var best = null; Object.keys(b).forEach(function (k) { if (k !== id && k !== "reserve" && (!best || b[k] > b[best])) best = k; }); from = best; }
    if (!from || b[from] <= 0) return false;
    b[from]--; b[id]++;
  } else {
    if (b[id] <= 0) return false;
    b[id]--; b.reserve++;
  }
  return true;
}
function tpOff(id) { return G.budget[id] - tpSector(id).base; }

// ---------- economy ----------
function tpMainlandBn() { var t = G.taiwan, bn = 0; if (t && t.cnInv) for (var k in t.cnInv) bn += t.cnInv[k]; return bn; }
// Trend growth, itemised: {total, parts}.
function tpGrowthTarget() {
  var P = TP(), E = P.economy, B = P.budget, Dp = P.diplomacy, parts = [], t = E.growth;
  function add(label, v) { if (Math.abs(v) >= 0.01) { parts.push([label, v]); t += v; } }
  add("⏳ maturing economy", -G.day / 360 * E.slowdown);
  var invStock = 0; tpReg().forEach(function (s) { invStock += s.inv; });
  add("💼 region investment", Math.min(1, invStock * 0.01));
  add("💾 chips " + Math.round(G.chips), (G.chips - P.chips.start) * P.chips.growth);
  add("🎓 education", tpOff("education") * B.education);
  var en = G.budget.energy, emin = tpSectorMin("energy");
  if (en < emin) add("⚡ power shortages", -(emin - en) * B.shortage);
  P.partners.forEach(function (p) {
    var d = G.dip[p.id];
    if (d.deal > 0) add("📦 " + p.flag + " trade deal", Dp.deal.growth[p.id] || 0);
    if (d.tariff > 0) add("🧾 tariffs on " + p.flag, Dp.tariff.growth);
  });
  add("🇨🇳 mainland investment", Math.min(Dp.mainland.growthMax, tpMainlandBn() * Dp.mainland.growthPerBn));
  if (window.tpLawFx) add("🏛️ laws in force", tpLawFx().growth);
  var Q = P.question;
  if (G.dip.cn.deal > 0 && tpDemil()) add("🕊️ demilitarised trade package", P.demil.dealBonus);
  if (G.pact === "cn") add("🕊️ peace across the strait", P.pact.cn.growth);
  if (G.press.drills > 0) add("🚢 China's drills", Q.drills.growth);
  if (G.press.sanc > 0) add("🚫 China's sanctions", Q.sanctions.growth);
  if (G.press.firm > 0) add("⚓ blockade standoff", Q.blockade.firmFail.growth);
  return { total: t, parts: parts };
}

// ---------- votes ----------
// Margin (points) for your party in one region, itemised: {total, parts}.
function tpMargin(s) {
  var V = TP().vote, e = G.econ, parts = [], t = 0, party = tpParty();
  function add(label, v) { if (Math.abs(v) >= 0.05) { parts.push([label, v]); t += v; } }
  add("🧭 local lean", s.ideo * party.sign * V.lean);
  add("👍 approval " + Math.round(G.approval) + "%", (G.approval - 50) * V.approval);
  add("📈 economy", (e.growth - 3) * V.growth);
  add("🧭 " + Math.round(Math.abs(taiwanWish(s.a) - tpStance())) + " pts from your Taiwan line", V.lineBonus - Math.abs(taiwanWish(s.a) - tpStance()) * V.lineGap);
  if (s.visit > 0) add("🚶 visit", TP().region.visit.margin * s.visit / TP().region.visit.days);
  if (s.inv > 0) add("💼 investment", Math.min(TP().region.invest.marginMax, s.inv / 5 * TP().region.invest.marginPer5));
  var nSteps = tpStepCount();
  if (nSteps) add("📜 " + nSteps + " step" + (nSteps > 1 ? "s" : "") + " taken", nSteps * (taiwanWish(s.a) - TP().question.stepMid) * TP().question.stepRegion);
  if (G.termsWon > 0) add("⏳ " + G.termsWon + " term" + (G.termsWon > 1 ? "s" : "") + " in office", -V.fatigue * G.termsWon);
  return { total: t, parts: parts };
}
function tpShare(s) { return clamp(50 + tpMargin(s).total / 2, 5, 95); }
function tpNationalShare() {
  var p = 0, t = 0; tpReg().forEach(function (s) { p += s.pop; t += s.pop * tpShare(s); });
  return p ? t / p : 50;
}

// ---------- approval ----------
function tpApprovalTarget() {
  var A = TP().approval, e = G.econ, parts = [], t = A.base;
  function add(label, v) { if (Math.abs(v) >= 0.05) { parts.push([label, v]); t += v; } }
  add("📈 growth " + e.growth.toFixed(1) + "%", (e.growth - 3) * A.growth);
  add("👷 jobs " + e.unemp.toFixed(1) + "%", -(e.unemp - 3.7) * A.unemp);
  if (e.infl > 2) add("🔥 prices " + e.infl.toFixed(1) + "%", -(e.infl - 2) * A.infl);
  add("💭 wish " + Math.round(taiwanWish()) + " vs your line " + Math.round(tpStance()), A.lineBonus - Math.abs(taiwanWish() - tpStance()) * A.lineGap);
  add("🧑‍🤝‍🧑 social spending", tpOff("social") * TP().budget.social);
  var uf = tpUnderfunded(); if (uf.length) add("⚠️ underfunded: " + uf.map(function (c) { return c.icon; }).join(""), -uf.length * TP().budget.underfunded);
  if (G.treasury < 0) add("💸 empty treasury", -4);
  return { total: clamp(t, 5, 95), parts: parts };
}
function tpInfluenceRate() { return (0.2 + 1.4 / (1 + Math.exp(-(G.approval - 50) / 7))) * (window.tpLawFx ? tpLawFx().infMul : 1); }

// ---------- region actions ----------
function tpVisit(s) {
  var V = TP().region.visit;
  if (s.visitCd > 0) { toast("⏳ " + s.visitCd + "d"); return false; }
  if (G.influence < V.cost) { toast("Need ◆" + V.cost); return false; }
  G.influence -= V.cost; s.visit = V.days; s.visitCd = V.cooldown;
  news("🚶 Visit to " + s.n + " — 🗳️▲ there.");
  return true;
}
function tpInvest(s) {
  var I = TP().region.invest;
  if (G.treasury < I.amount) { toast("💰 need " + fmt(I.amount)); return false; }
  G.treasury -= I.amount; s.inv += I.amount;
  news("💼 " + fmt(I.amount) + " invested in " + s.n + " — 🏭▲ 👷▼ 🗳️▲.");
  return true;
}

// ---------- the day ----------
function taiwanTickDay() {
  if (!G || G.over || pendingEvent) return;
  G.day++; G.month = Math.floor(G.day / 30);
  tpEnsure();
  var D = 1 / 30, P = TP(), E = P.economy, e = G.econ;
  var gT = tpGrowthTarget().total;
  e.growth = clamp(e.growth + (gT - e.growth) * 0.02, -4, 9);
  var lf = window.tpLawFx ? tpLawFx() : { infl: 0, revenue: 0 };
  var iT = 1.6 + (e.growth - 3) * 0.6 - Math.max(0, tpOff("energy")) * P.budget.energyInfl + lf.infl;
  e.infl = clamp(e.infl + (iT - e.infl) * 0.02, -2, 10);
  var uT = 3.7 - (e.growth - 3) * 0.4;
  e.unemp = clamp(e.unemp + (uT - e.unemp) * 0.02, 2, 12);
  var revenue = E.revenue + (e.growth - 3) * 0.8 + lf.revenue, spend = tpSpend(), interest = G.debt * E.interest;
  G.lastNet = revenue - spend - interest; G.treasury += G.lastNet * D;
  if (G.treasury < 0) { G.debt += -G.treasury; G.treasury = 0; }
  tpReg().forEach(function (s) {
    var devT = s.dev0 + Math.min(10, s.inv / 5 * P.region.invest.devPer5);
    s.dev = clamp(s.dev + (devT - s.dev) * 0.01 * D, 5, 99);
    var uT2 = s.unemp0 - (e.growth - 3) * 0.4 - Math.min(1, s.inv * 0.02);
    s.unemp = clamp(s.unemp + (uT2 - s.unemp) * 0.05 * D, 1.5, 12);
    s.out = s.out0 * (1 + (s.dev - s.dev0) * 0.012);
    s.inv *= Math.pow(0.997, D);
    if (s.visit > 0) s.visit--; if (s.visitCd > 0) s.visitCd--;
  });
  var at = tpApprovalTarget(); G.lastParts = at.parts;
  G.approval = clamp(G.approval + (at.total - G.approval) * P.approval.speed * D * 3, 5, 95);
  G.influence = clamp(G.influence + tpInfluenceRate() * D, 0, 24);
  P.partners.forEach(function (p) { var d = G.dip[p.id]; if (d.deal > 0) d.deal--; if (d.tariff > 0) d.tariff--; if (d.cd > 0) d.cd--; });
  if (G.usCd.arms > 0) G.usCd.arms--; if (G.usCd.plant > 0) G.usCd.plant--;
  ["drills", "sanc", "firm"].forEach(function (k) { if (G.press[k] > 0) G.press[k]--; });
  if (G.rearmAt && G.day >= G.rearmAt) { G.rearmAt = 0; G.taiwan.demil = false; G.taiwan.actual = twActualNow(G.taiwan); news("🛡️ Taiwan's armed forces are rebuilt — 🛡️ military autonomy back."); }
  if (G.invadeAt && G.day >= G.invadeAt && tpDemil() && !G.pact) { taiwanGameOver("twinvaded", "With no army and no protector, the People's Liberation Army landed. Taiwan's government has fallen."); renderAll(); return; }
  if (window.tpTickLeg) tpTickLeg(); // 🏛️ Legislative Yuan: bills, debate, votes (src/systems/tw-legislature.js)
  if (G.day % 30 === 0) taiwanMonthEnd();
  if (G.day % 30 === 0 && window.tickJournal) tickJournal(G);
  if (G.day % 30 === 0 && window.tickTaiwan) tickTaiwan(G); // 💭 wish drift (Taiwan's steps are your choice in a Taiwan game)
  if (!G.over && !pendingEvent && G.day >= G.nextElection) taiwanElection();
  else if (!G.over && !pendingEvent && G.day >= P.totalDays) taiwanGameOver("twwin", "Ten years in office for your party. 👍 " + Math.round(G.approval) + "% · 🏛️ independence " + Math.round(taiwanActual()) + ".");
  if (G.day % 30 === 0 && !pendingEvent && !G.over) saveGame(true);
  renderAll();
  if (sheetKind && !pendingEvent) refreshSheet();
}

// Month end: 💾 chips move toward the budget's target, relations drift toward base plus budget pushes, mainland investment.
function tpMonthlyStrait() {
  var P = TP(), B = P.budget, Dp = P.diplomacy, C = P.chips;
  var chipsT = clamp(C.start + tpOff("industry") * B.chipsPer, 0, 100);
  G.chips = clamp(G.chips + (chipsT - G.chips) * B.chipsSpeed, 0, 100);
  var lf = window.tpLawFx ? tpLawFx() : { usMo: 0, cnMo: 0, mainland: 1 };
  var push = { us: tpOff("defence") * B.defUs + (G.chips - C.start) * C.us + lf.usMo, cn: tpOff("defence") * B.defCn + (G.screen ? Dp.mainland.screenRel : 0) + lf.cnMo };
  P.partners.forEach(function (p) { var base = p.base + (p.id === "cn" ? G.cnBaseAdj : 0); G.rel[p.id] = clamp(G.rel[p.id] + (base - G.rel[p.id]) * Dp.drift + (push[p.id] || 0), -100, 100); });
  tpQuestionMonth();
  var M = Dp.mainland;
  if (G.month % M.every === 0 && !G.screen && G.rel.cn > M.needRel) {
    var regs = tpReg().slice().sort(function (a, b) { return b.out - a.out; }), s = regs[G.mainlandN % regs.length], t = ensureTaiwan();
    var amt = M.amount * lf.mainland;
    G.mainlandN++; t.cnInv = t.cnInv || {}; t.cnInv[s.a] = (t.cnInv[s.a] || 0) + amt;
    taiwanShift(M.wish * lf.mainland, s.a); t.actual = twActualNow(t);
    news("🏭 Mainland firms invest " + fmt(amt) + " in " + s.n + " — 📈▲ 💭▼ there, 💰 autonomy▼.");
  }
}

function taiwanMonthEnd() {
  var e = G.econ;
  tpMonthlyStrait();
  e.hist.push({ g: e.growth, i: e.infl, f: e.unemp }); if (e.hist.length > 37) e.hist.shift();
  var left = G.nextElection - G.day;
  news("📈 " + e.growth.toFixed(1) + "% · 🔥 " + e.infl.toFixed(1) + "% · 👷 " + e.unemp.toFixed(1) + "% · 👍 " + Math.round(G.approval) + "% · 🗳️ " + tpNationalShare().toFixed(1) + "%.");
  if (left > 0 && left <= 180 && G.electionWarned !== G.nextElection) {
    G.electionWarned = G.nextElection; news("🗳️ Presidential election in " + left + "d — polls " + tpNationalShare().toFixed(1) + "%.");
  }
  if (rnd() < 0.25) {
    var regs = tpReg(), pick = function () { return regs[Math.floor(rnd() * regs.length)]; };
    var evs = [
      function () { var s = pick(); G.treasury -= 2; s.dev = clamp(s.dev - 1, 5, 99); news("🌀 Typhoon hits " + s.n + " — 💰 −$2bn repairs."); },
      function () { e.growth = clamp(e.growth + 0.3, -4, 9); news("💾 Chip orders surge — 📈▲."); },
      function () { var s = pick(); G.treasury -= 1; news("🌏 Earthquake shakes " + s.n + " — little damage, 💰 −$1bn."); },
      function () { G.approval = clamp(G.approval - 2, 5, 95); news("📰 A minister resigns over a scandal — 👍▼."); },
      function () { news("🏮 Lantern festival lights up the night markets."); },
    ];
    evs[Math.floor(rnd() * evs.length)]();
  }
}

// ---------- the Taiwan question (your steps, China's answers, protection, demilitarising) ----------
function tpStepCount() { var t = G.taiwan, n = 0; if (t && t.steps) for (var k in t.steps) n += t.steps[k]; return n; }
function tpCanStep(id) {
  var Q = TP().question, s = twStep(id); if (!s) return { ok: false, why: "?" };
  var chk = taiwanStepCheck(s); if (!chk.ok) return chk;
  var wait = Q.stepGap - (G.day - G.stepDay); if (wait > 0) return { ok: false, why: "⏳ " + durStr(wait) };
  if (G.influence < Q.stepCost) return { ok: false, why: "need ◆" + Q.stepCost };
  return { ok: true };
}
function tpTakeStep(id) {
  var chk = tpCanStep(id); if (!chk.ok) { toast("🇹🇼 " + chk.why); return false; }
  var Q = TP().question, s = twStep(id);
  G.influence -= Q.stepCost; G.stepDay = G.day;
  taiwanTakeStep(s); taiwanShift(Q.stepWish);
  G.press.drills = Q.drills.days;
  news("🚢 China answers with drills around the island — 📈 " + Q.drills.growth + " for " + durStr(Q.drills.days) + ".");
  if (G.pact === "cn") { G.pact = null; news("🕊️❌ Beijing tears up the peace agreement."); }
  ensureTaiwan().actual = twActualNow(G.taiwan);
  return true;
}
function tpCanPact(side) {
  var Pa = TP().pact[side]; if (!Pa) return { ok: false, why: "?" };
  if (G.pact === side) return { ok: false, why: "in force" };
  if (G.rel[side] < Pa.needRel) return { ok: false, why: (side === "us" ? "🇺🇸" : "🇨🇳") + "🤝 ≥ " + Pa.needRel };
  if (side === "cn" && G.day - G.stepDay < Pa.quietDays) return { ok: false, why: "no step for " + durStr(Pa.quietDays) };
  if (G.influence < Pa.cost) return { ok: false, why: "need ◆" + Pa.cost };
  return { ok: true };
}
function tpPact(side) {
  var chk = tpCanPact(side); if (!chk.ok) { toast(chk.why); return false; }
  var Pa = TP().pact[side];
  G.influence -= Pa.cost; G.pact = side; G.invadeAt = 0;
  if (side === "cn") { taiwanShift(Pa.wish); news("🕊️ Peace agreement with Beijing — 💭 " + Pa.wish + ", 📈 calm while it holds; a step ends it."); }
  else news("🛡️ US protection pact signed — the US will defend Taiwan while 🇺🇸🤝 stays ≥ " + Pa.lapseAt + ".");
  return true;
}
function tpDemilitarise() {
  if (tpDemil()) return false;
  var Dm = TP().demil, b = G.budget;
  if (b.defence > Dm.defence) { b.reserve += b.defence - Dm.defence; b.defence = Dm.defence; }
  var t = ensureTaiwan(); t.demil = true; t.actual = twActualNow(t); G.rearmAt = 0;
  G.rel.cn = clamp(G.rel.cn + Dm.cnRel, -100, 100); G.cnBaseAdj += Dm.cnBase; G.rel.us = clamp(G.rel.us + Dm.usRel, -100, 100);
  news("🕊️ Taiwan demilitarises — 🛡️ Defence " + Dm.defence + "%, 🇨🇳🤝 +" + Dm.cnRel + ", 🇺🇸🤝 " + Dm.usRel + ", 🛡️ military autonomy 0.");
  tpCheckInvasion();
  return true;
}
function tpCanRearm() {
  var R = TP().rearm;
  if (!tpDemil() || G.rearmAt) return { ok: false, why: G.rearmAt ? "⏳ " + durStr(G.rearmAt - G.day) : "army intact" };
  if (G.treasury < R.cost) return { ok: false, why: "need " + fmt(R.cost) };
  if (G.influence < R.inf) return { ok: false, why: "need ◆" + R.inf };
  return { ok: true };
}
function tpRearm() {
  var chk = tpCanRearm(); if (!chk.ok) { toast("🛡️ " + chk.why); return false; }
  var R = TP().rearm;
  G.treasury -= R.cost; G.influence -= R.inf; G.rearmAt = G.day + R.days;
  news("🛡️ Taiwan starts rebuilding its army — ready in " + durStr(R.days) + ". Raise 🛡️ Defence in the Budget.");
  return true;
}
// Starts (or clears) the countdown to an invasion: demilitarised and no protector.
function tpCheckInvasion(lapsed) {
  var Dm = TP().demil;
  if (!tpDemil() || G.pact) { if (G.invadeAt) news("🛡️ Taiwan is protected again — the invasion threat recedes."); G.invadeAt = 0; return; }
  if (!G.invadeAt) {
    G.invadeAt = G.day + (lapsed ? Dm.warnLapse : Dm.warn);
    news("⚠️ No army and no protector: Beijing could move in within " + durStr(G.invadeAt - G.day) + ". Sign a 🇺🇸 pact or a 🇨🇳 peace agreement.");
    toast("⚠️ Taiwan is unprotected");
  }
}
function tpQuestionMonth() {
  var Q = TP().question, Pa = TP().pact, act = taiwanActual(), lapsed = false;
  if (G.pact === "us" && G.rel.us < Pa.us.lapseAt) { G.pact = null; lapsed = true; news("🛡️❌ The US protection pact lapses (🇺🇸🤝 below " + Pa.us.lapseAt + ")."); }
  if (G.pact === "cn" && G.rel.cn < Pa.cn.lapseAt) { G.pact = null; lapsed = true; news("🕊️❌ The peace agreement collapses (🇨🇳🤝 below " + Pa.cn.lapseAt + ")."); }
  tpCheckInvasion(lapsed);
  if (G.invadeAt) news("⚠️ Unprotected: invasion threat in " + durStr(Math.max(0, G.invadeAt - G.day)) + ".");
  var S = Q.sanctions;
  if (G.rel.cn <= S.at && act >= S.actual && G.day - G.press.sancDay >= S.gap) {
    G.press.sancDay = G.day; G.press.sanc = S.days;
    news("🚫 China sanctions Taiwanese goods — 📈 " + S.growth + " for " + durStr(S.days) + ".");
  }
  var B = Q.blockade;
  if (!pendingEvent && G.rel.cn <= B.at && act >= B.actual && G.day - G.press.blockDay >= B.gap) {
    G.press.blockDay = G.day; tpBlockadeEvent();
  }
}
function tpBlockadeEvent() {
  var B = TP().question.blockade, backed = G.pact === "us" || G.rel.us >= B.firmUs;
  pendingEvent = { title: "⚓ Blockade threat",
    body: "China's navy gathers around Taiwan and warns that ships may be stopped. 🏛️ independence " + Math.round(taiwanActual()) + " · 🇺🇸🤝 " + Math.round(G.rel.us) + (G.pact === "us" ? " · 🛡️ US pact" : "") + ".",
    choices: [
      { label: "🛡️ Stand firm" + (backed ? " (the US backs you)" : " (the US is lukewarm)"), fn: function () {
        if (backed) { taiwanShift(3); G.approval = clamp(G.approval + 4, 5, 95); G.rel.cn = clamp(G.rel.cn - 5, -100, 100); news("🛡️ Taiwan stands firm with US backing — the ships turn back. 👍 +4, 💭 +3."); }
        else { G.press.firm = B.firmFail.days; G.approval = clamp(G.approval - 4, 5, 95); news("⚓ A tense standoff without US backing — shipping slows, 📈 " + B.firmFail.growth + ", 👍 −4."); } } },
      { label: "🤝 Open talks (◆" + Math.min(3, Math.floor(G.influence)) + ")", fn: function () {
        G.influence = Math.max(0, G.influence - 3); G.rel.cn = clamp(G.rel.cn + 15, -100, 100); taiwanShift(-2); news("🤝 Emergency talks with Beijing — 🇨🇳🤝 +15, 💭 −2."); } },
      { label: "↩️ Step back", fn: function () {
        G.rel.cn = clamp(G.rel.cn + 20, -100, 100); taiwanShift(-4); G.approval = clamp(G.approval - 6, 5, 95); news("↩️ Taipei steps back — 🇨🇳🤝 +20, 💭 −4, 👍 −6."); } }] };
  setSpeed(0); showEvent();
}

// ---------- diplomacy ----------
function tpPartner(pid) { return TP().partners.filter(function (p) { return p.id === pid; })[0]; }
function tpDiploNeed(pid) { var Dp = TP().diplomacy.deal; return pid === "cn" ? Dp.needRelCn : Dp.needRel; }
function tpDiplo(pid, act) {
  var Dp = TP().diplomacy, d = G.dip[pid], p = tpPartner(pid), cn = pid === "cn";
  if (!d || !p) return false;
  if (act === "summit") {
    if (d.cd > 0) { toast("⏳ " + d.cd + "d"); return false; }
    if (G.influence < Dp.summit.cost) { toast("Need ◆" + Dp.summit.cost); return false; }
    G.influence -= Dp.summit.cost; d.cd = Dp.summit.cooldown; G.rel[pid] = clamp(G.rel[pid] + Dp.summit.rel, -100, 100);
    news((cn ? "🤝 Cross-strait talks" : "🤝 Summit with " + p.flag + " " + p.name) + " — 🤝 +" + Dp.summit.rel + ".");
  } else if (act === "deal") {
    if (d.deal > 0) { toast("📦 deal already running"); return false; }
    if (G.rel[pid] < tpDiploNeed(pid)) { toast("🤝 needs ≥ " + tpDiploNeed(pid)); return false; }
    if (G.influence < Dp.deal.cost) { toast("Need ◆" + Dp.deal.cost); return false; }
    G.influence -= Dp.deal.cost; d.deal = Dp.deal.days; d.tariff = 0; G.rel[pid] = clamp(G.rel[pid] + Dp.deal.rel, -100, 100);
    news("📦 " + (cn ? "Cross-strait trade agreement" : "Trade deal with " + p.flag + " " + p.name) + " — 📈▲ for " + Dp.deal.days + "d" + (cn ? ", 💰 autonomy▼." : "."));
  } else if (act === "tariff") {
    if (d.tariff > 0) { d.tariff = 0; news("🧾 Tariffs on " + p.flag + " lifted."); return true; }
    d.tariff = Dp.tariff.days; d.deal = 0; G.rel[pid] = clamp(G.rel[pid] + Dp.tariff.rel, -100, 100);
    news("🧾 Tariffs on " + p.flag + " " + p.name + " — 🤝▼" + (cn ? ", 💰 autonomy▲." : "."));
  } else if (act === "arms" && pid === "us") {
    var A = Dp.arms;
    if (G.usCd.arms > 0) { toast("⏳ " + G.usCd.arms + "d"); return false; }
    if (G.influence < A.cost || G.treasury < A.money) { toast("Need ◆" + A.cost + " + " + fmt(A.money)); return false; }
    G.influence -= A.cost; G.treasury -= A.money; G.usCd.arms = A.cooldown; G.arms++;
    G.rel.us = clamp(G.rel.us + A.rel, -100, 100); G.rel.cn = clamp(G.rel.cn + A.cnRel, -100, 100);
    news("🛡️ US arms package bought — 🇺🇸🤝 +" + A.rel + ", 🇨🇳🤝 " + A.cnRel + ".");
  } else if (act === "plant" && pid === "us") {
    var Pl = Dp.plant;
    if (G.usCd.plant > 0) { toast("⏳ " + G.usCd.plant + "d"); return false; }
    if (G.influence < Pl.cost) { toast("Need ◆" + Pl.cost); return false; }
    G.influence -= Pl.cost; G.usCd.plant = Pl.cooldown; G.chips = clamp(G.chips + Pl.chips, 0, 100);
    G.rel.us = clamp(G.rel.us + Pl.rel, -100, 100);
    news("🏗️ A Taiwanese chipmaker opens a plant in the US — 🇺🇸🤝 +" + Pl.rel + ", 💾 " + Pl.chips + ".");
  } else return false;
  if (cn && Dp.cnWish[act] && !(act === "tariff" && d.tariff <= 0)) taiwanShift(Dp.cnWish[act]);
  if (G.taiwan) G.taiwan.actual = twActualNow(G.taiwan);
  return true;
}
function tpSetScreen(on) {
  if (G.screen === on) return;
  G.screen = on;
  news(on ? "🔍 Mainland investment screened — no new mainland money, 🇨🇳🤝▼ each month." : "🔓 Mainland investment allowed again.");
}

function taiwanElection() {
  var share = tpNationalShare(), n = G.termsWon + 1, party = tpParty(), win = share >= 50;
  var won = tpReg().filter(function (s) { return tpShare(s) >= 50; }).length;
  G.lastVote = { day: G.day, share: share, regions: won };
  if (!win) { taiwanGameOver("twelection", party.icon + " " + party.name + " lost the presidential election with " + share.toFixed(1) + "% (" + won + "/22 regions)."); return; }
  G.termsWon++; G.nextElection += TP().electionEvery;
  if (window.tpLegReseat) tpLegReseat(share);
  pendingEvent = { title: "🗳️ Election " + n + "/2 — " + party.icon + " " + party.name + " wins",
    body: "Your party wins <b>" + share.toFixed(1) + "%</b> of the vote and " + won + " of 22 regions." +
      (n === 1 ? " You serve a second term." : " Your party's candidate succeeds you, and the government carries on.") +
      "<br>Fatigue grows with each term: −" + TP().vote.fatigue + " margin per term served.",
    choices: [{ label: "OK", fn: function () { news("🗳️ " + party.name + " re-elected with " + share.toFixed(1) + "%."); } }] };
  setSpeed(0); showEvent();
}

function taiwanGameOver(kind, detail) {
  G.over = true; G.endKind = kind; clearSave(); setSpeed(0); pendingEvent = null;
  var titles = { twwin: "🏆 Victory — 10 years, 2/2 elections", twelection: "🗳️ Election lost", twinvaded: "⚔️ Invaded — Taiwan has fallen" };
  news(titles[kind] + ".");
  if (window.openTaiwanEnd) window.openTaiwanEnd(titles[kind], detail);
}

Object.assign(window, { TP, tpParty, tpReg, tpFind, tpStance, taiwanFreshGame, tpMargin, tpShare, tpNationalShare, tpApprovalTarget,
  tpInfluenceRate, tpVisit, tpInvest, tpEnsure, tpSector, tpSectorMin, tpSectorExempt, tpUnderfunded, tpSpend, tpBudgetShift, tpGrowthTarget, tpMainlandBn,
  tpMonthlyStrait, tpDemil, tpStepCount, tpCanStep, tpTakeStep, tpCanPact, tpPact, tpDemilitarise, tpCanRearm, tpRearm, tpCheckInvasion,
  tpQuestionMonth, tpBlockadeEvent, tpPartner, tpDiploNeed, tpDiplo, tpSetScreen, taiwanTickDay, taiwanMonthEnd, taiwanElection, taiwanGameOver });
