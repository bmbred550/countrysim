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
  return g;
}

// ---------- budget ----------
function tpSector(id) { return TP().budget.sectors.filter(function (c) { return c.id === id; })[0]; }
function tpUnderfunded() { return TP().budget.sectors.filter(function (c) { return G.budget[c.id] < c.min; }); }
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
  var en = G.budget.energy, emin = tpSector("energy").min;
  if (en < emin) add("⚡ power shortages", -(emin - en) * B.shortage);
  P.partners.forEach(function (p) {
    var d = G.dip[p.id];
    if (d.deal > 0) add("📦 " + p.flag + " trade deal", Dp.deal.growth[p.id] || 0);
    if (d.tariff > 0) add("🧾 tariffs on " + p.flag, Dp.tariff.growth);
  });
  add("🇨🇳 mainland investment", Math.min(Dp.mainland.growthMax, tpMainlandBn() * Dp.mainland.growthPerBn));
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
  add("💭 wish " + Math.round(taiwanWish(s.a)) + " vs your line " + Math.round(tpStance()), V.lineBonus - Math.abs(taiwanWish(s.a) - tpStance()) * V.lineGap);
  if (s.visit > 0) add("🚶 visit", TP().region.visit.margin * s.visit / TP().region.visit.days);
  if (s.inv > 0) add("💼 investment", Math.min(TP().region.invest.marginMax, s.inv / 5 * TP().region.invest.marginPer5));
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
function tpInfluenceRate() { return 0.2 + 1.4 / (1 + Math.exp(-(G.approval - 50) / 7)); }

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
  var iT = 1.6 + (e.growth - 3) * 0.6 - Math.max(0, tpOff("energy")) * P.budget.energyInfl;
  e.infl = clamp(e.infl + (iT - e.infl) * 0.02, -2, 10);
  var uT = 3.7 - (e.growth - 3) * 0.4;
  e.unemp = clamp(e.unemp + (uT - e.unemp) * 0.02, 2, 12);
  var revenue = E.revenue + (e.growth - 3) * 0.8, spend = tpSpend(), interest = G.debt * E.interest;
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
  var push = { us: tpOff("defence") * B.defUs + (G.chips - C.start) * C.us, cn: tpOff("defence") * B.defCn + (G.screen ? Dp.mainland.screenRel : 0) };
  P.partners.forEach(function (p) { G.rel[p.id] = clamp(G.rel[p.id] + (p.base - G.rel[p.id]) * Dp.drift + (push[p.id] || 0), -100, 100); });
  var M = Dp.mainland;
  if (G.month % M.every === 0 && !G.screen && G.rel.cn > M.needRel) {
    var regs = tpReg().slice().sort(function (a, b) { return b.out - a.out; }), s = regs[G.mainlandN % regs.length], t = ensureTaiwan();
    G.mainlandN++; t.cnInv = t.cnInv || {}; t.cnInv[s.a] = (t.cnInv[s.a] || 0) + M.amount;
    taiwanShift(M.wish, s.a); t.actual = twActualNow(t);
    news("🏭 Mainland firms invest " + fmt(M.amount) + " in " + s.n + " — 📈▲ 💭▼ there, 💰 autonomy▼.");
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
  pendingEvent = { title: "🗳️ Election " + n + "/2 — " + party.icon + " " + party.name + " wins",
    body: "Your party wins <b>" + share.toFixed(1) + "%</b> of the vote and " + won + " of 22 regions." +
      (n === 1 ? " You serve a second term." : " Your party's candidate succeeds you, and the government carries on.") +
      "<br>Fatigue grows with each term: −" + TP().vote.fatigue + " margin per term served.",
    choices: [{ label: "OK", fn: function () { news("🗳️ " + party.name + " re-elected with " + share.toFixed(1) + "%."); } }] };
  setSpeed(0); showEvent();
}

function taiwanGameOver(kind, detail) {
  G.over = true; G.endKind = kind; clearSave(); setSpeed(0); pendingEvent = null;
  var titles = { twwin: "🏆 Victory — 10 years, 2/2 elections", twelection: "🗳️ Election lost" };
  news(titles[kind] + ".");
  if (window.openTaiwanEnd) window.openTaiwanEnd(titles[kind], detail);
}

Object.assign(window, { TP, tpParty, tpReg, tpFind, tpStance, taiwanFreshGame, tpMargin, tpShare, tpNationalShare, tpApprovalTarget,
  tpInfluenceRate, tpVisit, tpInvest, tpEnsure, tpSector, tpUnderfunded, tpSpend, tpBudgetShift, tpGrowthTarget, tpMainlandBn,
  tpMonthlyStrait, tpPartner, tpDiploNeed, tpDiplo, tpSetScreen, taiwanTickDay, taiwanMonthEnd, taiwanElection, taiwanGameOver });
