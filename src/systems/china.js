// China mode: the player leads China instead of the United States (chosen on the start screen).
// Classic-script style like the other systems: reads and writes the game globals (G, rnd, news, …) and
// publishes its functions on window. Numbers come from data/china-play.js, provinces from data/countries/cn.js.
//
// A China game has G.mode === "cn". tickDay() in src/game-core.js hands the whole day to chinaTickDay(),
// so nothing here runs in a US game and the US rules never see China-mode state.
//
// Model in one breath: each province has 😊 happiness (0–100) that drifts toward a target built from its
// development, jobs, prices, welfare, pollution, how far its stance is from the leader's line, policing,
// investment, tours and crackdowns. Unhappy provinces build 🔥 unrest and then protest. ⭐ Party confidence
// follows growth, national happiness and stability; the Party Congress re-confirms the leader at Year 5 and
// Year 10 when confidence is at least 50. All randomness goes through rnd().

function CP() { return window.GameData.chinaPlay; }
function cnLine() { var id = G.line; return CP().lines.filter(function (l) { return l.id === id; })[0] || CP().lines[1]; }
function cnGov() { return window.Engine.cnGov || (window.Engine.cnGov = window.Engine.createGovernment(window.GameData.countries.cn)); }
function cnTotalDays() { return cnGov().totalDays; }
function cnHas(id) { return !!(G.pol && G.pol[id]); }
function cnProv() { return G.cnProv; }
function cnSector(id) { return CP().budget.sectors.filter(function (s) { return s.id === id; })[0]; }

// Effective budget share: diminishing above 1.5× base, weak below the minimum.
function cnEff(id) {
  var c = cnSector(id), v = G.budget[id];
  if (v > c.base * 1.5) v = c.base * 1.5 + (v - c.base * 1.5) * 0.5;
  if (v < cnSectorMin(id)) v = v * 0.7;
  return v;
}
// A sector's minimum % today: data floor + 📜 policies in force that raise it (policy `min`). Read this, never c.min.
function cnSectorMin(id) {
  var m = cnSector(id).min;
  CP().policies.forEach(function (p) { if (p.min && p.min[id] && cnHas(p.id)) m += p.min[id]; });
  return Math.max(0, m);
}
function cnUnderfunded() { return CP().budget.sectors.filter(function (c) { return G.budget[c.id] < cnSectorMin(c.id); }); }

function cnHeavy(s) { return /⚫|🔩|⚙️|🛢️ refining|coal/.test(s.ind + " " + s.res); }
function cnMarket(s) { return s.sar || s.ideo > 10; }
function cnPoor(s) { return s.dev < 65; }

// ---------- new game ----------
function cnMakeProv(r) {
  var o = {};
  ["a", "n", "cap", "kind", "sar", "x", "y", "pop", "ideo", "dev", "out", "unemp", "ind", "res", "geo"].forEach(function (k) { if (r[k] !== undefined) o[k] = r[k]; });
  o.country = "CN"; o.sar = !!r.sar;
  o.ideo0 = r.ideo; o.dev0 = r.dev; o.unemp0 = r.unemp; o.out0 = r.out;
  o.happy = 0; o.unrest = 0; o.inv = 0; o.priv = 0; o.tour = 0; o.crack = 0; o.tourCd = 0;
  return o;
}

function chinaFreshGame(lineId) {
  var P = CP(), st = P.start;
  rngSeed(nextSeed());
  var line = P.lines.filter(function (l) { return l.id === lineId; })[0] || P.lines[1];
  var rel = {}, dip = {};
  P.partners.forEach(function (p) { rel[p.id] = p.start; dip[p.id] = { deal: 0, tariff: 0, their: 0, cd: 0 }; });
  var g = {
    mode: "cn", line: line.id, day: 0, month: 0, over: false, endKind: null, log: [],
    treasury: st.treasury, debt: st.debt, influence: st.influence, confidence: line.conf, happy: 50,
    econ: { growth: st.growth + line.growth, infl: st.infl, unemp: st.unemp, hist: [] },
    budget: JSON.parse(JSON.stringify(P.budget.start)), eduStock: 50,
    greenDev: line.id !== "security", greenStock: st.greenStock, propertyRisk: st.propertyRisk, crash: 0,
    privCap: st.privCap, pol: {}, polCd: {}, rel: rel, dip: dip,
    congressesWon: 0, nextCongress: cnGov().electionEveryDays, congressWarned: 0,
    warned: false, rallyCd: 0, rallyUses: 0, purge: 0, purgeCd: 0, lastNet: 0, lastParts: [],
    cnProv: window.GameData.countries.cn.regions.map(cnMakeProv),
  };
  g.econ.hist.push({ g: g.econ.growth, i: g.econ.infl, f: g.econ.unemp });
  return g;
}

// Called after G is set: start every province at its target so the first months do not lurch.
function chinaSettle() {
  cnProv().forEach(function (s) { s.happy = Math.round(cnHappyTarget(s).total); });
  G.happy = cnNationalHappy();
  G.confidence = Math.round(G.confidence);
}

// ---------- policies ----------
function cnPolicyFx() {
  var f = { growth: 0, infl: 0, rev: 0, spend: 0, conf: 0, unemp: 0, unrestMul: 1, relUs: 0, relDe: 0, propertyMul: 1 };
  if (cnHas("hukou")) { f.unemp -= 0.2; f.rev -= 1; f.conf -= 2; }
  if (cnHas("property")) { f.growth += 0.2; f.spend += 1.5; f.propertyMul = 0.5; }
  if (cnHas("prosperity")) { f.rev += 2; f.growth -= 0.2; }
  if (cnHas("tech")) { f.growth += 0.3; f.conf += 2; f.spend += 2; f.relUs -= 0.3; }
  if (cnHas("opendoor")) { f.growth += 0.3; f.conf -= 2; f.relUs += 0.3; f.relDe += 0.3; }
  if (cnHas("consume")) { f.growth += 0.4; f.infl += 0.6; f.spend += 2.5; }
  if (cnHas("stability")) { f.unrestMul = 0.5; f.conf += 3; f.relUs -= 0.3; f.relDe -= 0.3; }
  return f;
}

function cnTogglePolicy(id) {
  var p = CP().policies.filter(function (x) { return x.id === id; })[0];
  if (!p) return false;
  if (G.pol[id]) { delete G.pol[id]; G.polCd[id] = CP().repealDays; news("📜 " + p.icon + " " + p.name + " repealed." + lawMinNote(p, cnSector, cnSectorMin).replace(/ now /g, " back to ")); return true; }
  if ((G.polCd[id] || 0) > 0) { toast("⏳ " + G.polCd[id] + "d before it can return"); return false; }
  if (G.influence < p.cost) { toast("Need ◆" + p.cost); return false; }
  G.influence -= p.cost; G.pol[id] = 1;
  var note = lawMinNote(p, cnSector, cnSectorMin);
  news("📜 " + p.icon + " " + p.name + " in force." + note);
  if (note) toast(p.icon + note.slice(3));
  return true;
}

// ---------- happiness ----------
// Returns {total, parts:[[label, points]]} so the province sheet can show why.
function cnHappyTarget(s) {
  var H = CP().happiness, e = G.econ, parts = [], t = H.base;
  function add(label, v) { if (Math.abs(v) >= 0.05) { parts.push([label, v]); t += v; } }
  add("🏭 development", (s.dev - 65) * H.dev);
  add("📈 national growth", (e.growth - 4) * H.growth);
  add("👷 jobs", -(s.unemp - 5) * H.unemp);
  if (e.infl > 2) add("🔥 prices", -(e.infl - 2) * H.infl);
  add("🧑‍🤝‍🧑 welfare", (cnEff("social") - cnSector("social").base) * H.welfare * (cnPoor(s) ? 1.5 : 1));
  add("🎓 schools", (cnEff("education") - cnSector("education").base) * H.education);
  if (cnHeavy(s) && !G.greenDev) add("🏭 smog", -H.pollution * (1 - G.greenStock / 100));
  add("🌱 clean air", G.greenStock * H.green - 1.5);
  add("🧭 line gap", -Math.abs(s.ideo - cnLine().ideo) * H.lineGap + 2);
  var sec = cnEff("security") - cnSector("security").base;
  if (sec > 0 && cnMarket(s)) add("🛡️ policing", -sec * H.control * (s.sar ? 2 : 1));
  add("💼 investment", Math.min(H.investMax, (s.inv + s.priv) * H.invest));
  if (s.tour > 0) add("🚶 inspection tour", H.tour * s.tour / H.tourDays);
  if (s.crack > 0) add("🛡️ crackdown", -H.crackdown * s.crack / H.crackDays);
  if (G.crash > 0) add("🏚️ property crash", -H.propertyCrash);
  cnUnderfunded().forEach(function (c) { if (c.id === "social" || c.id === "education" || c.id === "energy") add(c.icon + " underfunded", -3); });
  if (cnHas("hukou") && s.pop >= 40 && s.dev < 70) add("🏠 hukou reform", 5);
  if (cnHas("property")) add("🏚️ property rescue", 2);
  if (cnHas("prosperity")) add("⚖️ prosperity tax", s.dev < 70 ? 4 : s.dev >= 80 ? -4 : 0);
  if (cnHas("opendoor") && cnMarket(s)) add("🌐 open door", 2);
  if (cnHas("consume")) add("🛍️ stimulus", 3);
  if (cnHas("stability")) add("📹 stability drive", cnMarket(s) ? -6 : -3);
  if (G.purge > 0) add("🧹 anti-corruption", CP().party.purge.happy);
  return { total: clamp(t, 2, 98), parts: parts };
}

function cnNationalHappy() {
  var p = 0, t = 0;
  cnProv().forEach(function (s) { p += s.pop; t += s.pop * s.happy; });
  return p ? t / p : 50;
}
function cnUnrestList(min) { return cnProv().filter(function (s) { return s.unrest >= (min || 50); }); }

// ---------- Party confidence ----------
function cnConfidenceTarget() {
  var P = CP().party, e = G.econ, parts = [], t = P.base;
  function add(label, v) { if (Math.abs(v) >= 0.05) { parts.push([label, v]); t += v; } }
  add("📈 growth " + e.growth.toFixed(1) + "%", (e.growth - 4) * P.growth);
  if (cnLine().confBonus) add(cnLine().icon + " cadres back the line", cnLine().confBonus);
  add("😊 happiness " + Math.round(G.happy), (G.happy - 55) * P.happy);
  var un = cnUnrestList(50).length; if (un) add("🔥 unrest in " + un, -un * P.unrest);
  if (G.debt > P.debt) add("💳 debt", -P.debtHit);
  if (G.borrowing > 0) add("💰 borrowing " + fmt(G.borrowing, 1) + "/mo", -Math.min(P.treasuryHit, 2 + G.borrowing * 0.8));
  if (G.crash > 0) add("🏚️ property crash", -5);
  var pf = cnPolicyFx().conf; if (pf) add("📜 policies", pf);
  if (G.purge > 0) add("🧹 anti-corruption", 4);
  var tw = window.taiwanConfPart && taiwanConfPart(); if (tw) add(tw[0], tw[1]);
  var tar = 0; CP().partners.forEach(function (p) { if (G.dip[p.id].tariff > 0) tar++; }); if (tar) add("🧾 tough on tariffs", 2);
  return { total: clamp(t, 0, 100), parts: parts };
}

function cnInfluenceRate() { return 0.2 + 1.4 / (1 + Math.exp(-(G.confidence - 50) / 7)); }

function cnRally() {
  var r = CP().party.rally;
  if (G.rallyCd > 0) { toast("⏳ " + G.rallyCd + "d"); return false; }
  if (G.influence < r.cost) { toast("Need ◆" + r.cost); return false; }
  G.influence -= r.cost;
  var gain = r.gain * Math.pow(0.75, G.rallyUses);
  G.rallyUses++; G.rallyCd = r.cooldown;
  G.confidence = clamp(G.confidence + gain, 0, 100);
  news("🎖️ Cadres rallied — ⭐ +" + gain.toFixed(1) + ".");
  return true;
}

function cnPurge() {
  var p = CP().party.purge;
  if (G.purgeCd > 0) { toast("⏳ " + G.purgeCd + "d"); return false; }
  if (G.influence < p.cost) { toast("Need ◆" + p.cost); return false; }
  G.influence -= p.cost; G.purge = p.days; G.purgeCd = p.cooldown;
  G.confidence = clamp(G.confidence + p.gain, 0, 100);
  news("🧹 Anti-corruption campaign — ⭐ +" + p.gain + " · 😊▲ · 📈▼ for " + p.days + "d.");
  return true;
}

// ---------- provinces ----------
function cnInvest(s, kind) {
  var P = CP().province, amt = P.invest;
  if (kind === "priv") {
    if (G.influence < P.priv.cost) { toast("Need ◆" + P.priv.cost); return false; }
    if (G.privCap < P.priv.cap) { toast("🏢 private capital " + fmt(G.privCap, 1) + " — wait"); return false; }
    G.influence -= P.priv.cost; G.privCap -= amt; s.priv += amt;
    news("🏢 Private investment " + fmt(amt) + " → " + s.n + ".");
  } else {
    if (G.treasury < amt) { toast("💰 need " + fmt(amt)); return false; }
    G.treasury -= amt; G.debt += amt * P.soe.debt; s.inv += amt;
    news("🏛️ State investment " + fmt(amt) + " → " + s.n + ".");
  }
  return true;
}

function cnTour(s) {
  var P = CP().province.tour;
  if (s.tourCd > 0) { toast("⏳ " + s.tourCd + "d"); return false; }
  if (G.influence < P.cost) { toast("Need ◆" + P.cost); return false; }
  G.influence -= P.cost; s.tour = CP().happiness.tourDays; s.tourCd = P.cooldown;
  s.unrest = clamp(s.unrest - 10, 0, 100);
  news("🚶 Inspection tour of " + s.n + " — 😊▲.");
  return true;
}

function cnConcede(s) {
  var c = CP().province.concede;
  if (G.influence < c.cost) { toast("Need ◆" + c.cost); return false; }
  if (G.treasury < c.money) { toast("💰 need " + fmt(c.money)); return false; }
  G.influence -= c.cost; G.treasury -= c.money;
  s.happy = clamp(s.happy + c.happy, 0, 100); s.unrest = clamp(s.unrest + c.unrest, 0, 100);
  G.confidence = clamp(G.confidence + c.conf, 0, 100);
  news("🤝 Concessions in " + s.n + " — 😊▲ 🔥▼.");
  return true;
}

function cnCrackdown(s) {
  var c = CP().province.crackdown;
  s.unrest = c.unrest; s.crack = CP().happiness.crackDays;
  G.confidence = clamp(G.confidence + c.conf, 0, 100);
  G.rel.us = clamp(G.rel.us + c.relUs, -100, 100); G.rel.de = clamp(G.rel.de + c.relDe, -100, 100);
  cnProv().forEach(function (o) { if (o !== s && cnMarket(o)) o.happy = clamp(o.happy - c.spread, 0, 100); });
  news("🛡️ Crackdown in " + s.n + " — 🔥 0 · 😊▼ · 🇺🇸🇩🇪 🤝▼.");
  return true;
}

// ---------- budget / energy ----------
function cnBudgetShift(id, d) {
  var b = G.budget;
  if (d > 0) {
    // take 1% from the largest other line that is above its minimum (reserve first)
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

function cnSetGreen(on) {
  if (G.greenDev === on) return;
  G.greenDev = on;
  news(on ? "🌱 Green industry first — coal winds down." : "⛏️ Coal and conventional power first.");
}

// ---------- diplomacy ----------
function cnDiplo(pid, act) {
  var D = CP().diplomacy, d = G.dip[pid], p = CP().partners.filter(function (x) { return x.id === pid; })[0];
  if (act === "summit") {
    if (d.cd > 0) { toast("⏳ " + d.cd + "d"); return false; }
    if (G.influence < D.summit.cost) { toast("Need ◆" + D.summit.cost); return false; }
    G.influence -= D.summit.cost; d.cd = D.summit.cooldown; G.rel[pid] = clamp(G.rel[pid] + D.summit.rel, -100, 100);
    news("🤝 Summit with " + p.flag + " " + p.name + " — 🤝 +" + D.summit.rel + ".");
  } else if (act === "deal") {
    if (d.deal > 0) { toast("📦 deal already running"); return false; }
    if (G.rel[pid] < D.deal.needRel) { toast("🤝 needs ≥ " + D.deal.needRel); return false; }
    if (G.influence < D.deal.cost) { toast("Need ◆" + D.deal.cost); return false; }
    G.influence -= D.deal.cost; d.deal = D.deal.days; d.tariff = 0; G.rel[pid] = clamp(G.rel[pid] + D.deal.rel, -100, 100);
    news("📦 Trade deal with " + p.flag + " " + p.name + " — 📈▲ for " + D.deal.days + "d.");
  } else if (act === "tariff") {
    if (d.tariff > 0) { d.tariff = 0; news("🧾 Tariffs on " + p.flag + " lifted."); return true; }
    d.tariff = D.tariff.days; d.deal = 0; G.rel[pid] = clamp(G.rel[pid] + D.tariff.rel, -100, 100);
    news("🧾 Tariffs on " + p.flag + " " + p.name + " — 🤝▼ ⭐▲.");
  } else return false;
  if (pid === "tw" && window.taiwanCnDiplo) taiwanCnDiplo(act, d); // 🇹🇼 moves the independence wish (src/systems/taiwan.js)
  return true;
}

// Partners added after a save was made (🇹🇼 Taiwan) start at their starting relation.
function cnEnsurePartners() {
  if (!G || G.mode !== "cn" || !G.rel) return;
  CP().partners.forEach(function (p) {
    if (G.rel[p.id] == null) G.rel[p.id] = p.start;
    if (!G.dip[p.id]) G.dip[p.id] = { deal: 0, tariff: 0, their: 0, cd: 0 };
  });
}

// ---------- the day ----------
function chinaTickDay() {
  if (!G || G.over || pendingEvent) return;
  cnEnsurePartners();
  G.day++; G.month = Math.floor(G.day / 30);
  var D = 1 / 30, P = CP(), H = P.happiness, e = G.econ, pf = cnPolicyFx(), line = cnLine();
  // economy
  var deals = 0, ours = 0, theirs = 0;
  P.partners.forEach(function (p) { var d = G.dip[p.id]; if (d.deal > 0) deals++; if (d.tariff > 0) ours++; if (d.their) theirs++; });
  var privStock = 0, soeStock = 0; cnProv().forEach(function (s) { privStock += s.priv; soeStock += s.inv; });
  var gT = 4.2 - G.day / 360 * P.slowdown + line.growth + (cnEff("infra") - 22) * 0.05 + (G.eduStock - 50) * 0.02 + (cnEff("energy") - 12) * 0.04
    + (G.greenDev ? -0.25 + G.greenStock * 0.008 : 0.25) + pf.growth + deals * P.diplomacy.deal.growth
    + ours * P.diplomacy.tariff.growth + theirs * P.diplomacy.theirTariffGrowth - (G.crash > 0 ? 1.6 : 0)
    - Math.max(0, G.debt - 4500) * 0.001 + Math.min(1, privStock * 0.004) + (G.purge > 0 ? P.party.purge.growth : 0)
    - cnUnderfunded().length * 0.3;
  e.growth = clamp(e.growth + (gT - e.growth) * 0.02, -4, 10);
  var iT = 0.8 + (e.growth - 4.6) * 0.7 + pf.infl + (G.greenDev ? 0 : 0.2) + ours * 0.2;
  e.infl = clamp(e.infl + (iT - e.infl) * 0.02, -3, 12);
  var uT = 5.2 - (e.growth - 4.6) * 0.45 + pf.unemp;
  e.unemp = clamp(e.unemp + (uT - e.unemp) * 0.02, 2, 15);
  G.eduStock = clamp(G.eduStock + (cnEff("education") * 3.5 - G.eduStock) * 0.002, 0, 100);
  var gsT = G.greenDev ? clamp(cnEff("energy") * 5, 0, 95) : 8;
  G.greenStock = clamp(G.greenStock + (gsT - G.greenStock) * 0.002, 0, 100);
  // 🏚️ property market
  if (G.crash > 0) { G.crash--; if (!G.crash) { G.propertyRisk = 50; news("🏚️ Property market steadies."); } }
  else {
    var pT = 30 + (cnEff("infra") - 22) * 2 + Math.max(0, e.growth - 5.5) * 10 - cnEff("debt") * 1.5 + 12;
    pT = pT * pf.propertyMul;
    G.propertyRisk = clamp(G.propertyRisk + (pT - G.propertyRisk) * 0.006, 0, 100);
  }
  // budget / treasury
  var B = P.budget.total, b = G.budget;
  var revenue = 59.5 + (e.growth - 4.6) * 2.5 + pf.rev + soeStock * 0.004 + privStock * 0.003;
  var spend = B * (1 - b.reserve / 100) + pf.spend, interest = G.debt * 0.0012;
  var net = revenue - spend - interest;
  G.lastNet = net; G.treasury += net * D;
  // an empty treasury borrows: the shortfall becomes debt and cadres notice
  G.borrowing = 0;
  if (G.treasury < 0) { G.debt += -G.treasury; G.borrowing = Math.max(0, -net); G.treasury = 0; }
  G.debt = clamp(G.debt + (3 - B * b.debt / 100) * D, 500, 9000);
  G.privCap = clamp(G.privCap + (1.5 + (cnHas("opendoor") ? 1 : 0) + Math.max(0, line.ideo) * 0.02) * D, 0, 60);
  // provinces
  var unrestMul = line.unrestMul * pf.unrestMul * clamp(1 - (cnEff("security") - 20) * 0.03, 0.5, 1.5);
  cnProv().forEach(function (s) {
    var t = cnHappyTarget(s).total;
    s.happy = clamp(s.happy + (t - s.happy) * H.speed * D, 0, 100);
    if (s.happy < H.unrestBelow) s.unrest = clamp(s.unrest + (H.unrestBelow - s.happy) * 0.8 * unrestMul * D, 0, 100);
    else s.unrest = clamp(s.unrest - 3 * D, 0, 100);
    var stock = s.inv + s.priv;
    var devT = s.dev0 + Math.min(12, stock * 0.4) + (cnEff("infra") - 22) * 0.2;
    s.dev = clamp(s.dev + (devT - s.dev) * 0.01 * D, 5, 98);
    var uT2 = s.unemp0 - (e.growth - 4.6) * 0.4 - Math.min(1.5, stock * 0.05) + pf.unemp;
    s.unemp = clamp(s.unemp + (uT2 - s.unemp) * 0.05 * D, 1.5, 15);
    s.out = s.out0 * (1 + (s.dev - s.dev0) * 0.012);
    if (s.priv > 0) s.ideo = clamp(s.ideo + (60 - s.ideo) * Math.min(0.03, s.priv * 0.0006) * D, -95, 95);
    s.ideo = clamp(s.ideo + (s.ideo0 - s.ideo) * 0.004 * D, -95, 95);
    var dep = Math.pow(0.997, D); s.inv *= dep; s.priv *= dep;
    if (s.tour > 0) s.tour--; if (s.tourCd > 0) s.tourCd--; if (s.crack > 0) s.crack--;
  });
  G.happy = cnNationalHappy();
  // Party
  var ct = cnConfidenceTarget(); G.lastParts = ct.parts;
  G.confidence = clamp(G.confidence + (ct.total - G.confidence) * P.party.speed * D, 0, 100);
  G.influence = clamp(G.influence + cnInfluenceRate() * D, 0, 24);
  ["rallyCd", "purge", "purgeCd"].forEach(function (k) { if (G[k] > 0) G[k]--; });
  Object.keys(G.polCd).forEach(function (k) { if (G.polCd[k] > 0) G.polCd[k]--; });
  // relations
  P.partners.forEach(function (p) {
    var d = G.dip[p.id], drift = (p.base - G.rel[p.id]) * 0.02;
    if (d.deal > 0) { drift += 0.3; d.deal--; }
    if (d.tariff > 0) { drift -= 0.6; d.tariff--; }
    if (p.id === "us") drift += pf.relUs; else if (p.id === "de") drift += pf.relDe; else drift += (pf.relUs + pf.relDe) / 4;
    if (window.taiwanCnRelPush) drift += taiwanCnRelPush(p.id); // 🇹🇼 China's Taiwan policy (src/systems/taiwan.js)
    G.rel[p.id] = clamp(G.rel[p.id] + drift * D, -100, 100);
    d.their = G.rel[p.id] <= P.diplomacy.theirTariffAt ? 1 : 0;
    if (d.cd > 0) d.cd--;
  });
  if (G.day % 30 === 0) chinaMonthEnd();
  if (G.day % 30 === 0 && window.tickJournal) tickJournal(G); // 📔 Journal (src/systems/journal.js): month end, no random numbers
  if (G.day % 30 === 0 && window.tickTaiwan) tickTaiwan(G); // 🇹🇼 Taiwan status (src/systems/taiwan.js): month end, no random numbers
  if (!G.over && !pendingEvent && G.day >= G.nextCongress) chinaCongress();
  if (G.day % 30 === 0 && !pendingEvent && !G.over) saveGame(true);
  renderAll();
  if (sheetKind && !pendingEvent) refreshSheet();
}

function chinaMonthEnd() {
  var P = CP(), e = G.econ;
  e.hist.push({ g: e.growth, i: e.infl, f: e.unemp }); if (e.hist.length > 37) e.hist.shift();
  news("📈 " + e.growth.toFixed(1) + "% · 🔥 " + e.infl.toFixed(1) + "% · 👷 " + e.unemp.toFixed(1) + "% · 😊 " + Math.round(G.happy) + " · ⭐ " + Math.round(G.confidence) + ".");
  // Party Congress warning
  var left = G.nextCongress - G.day;
  if (left <= P.party.congress.warnDays && G.congressWarned !== G.nextCongress) {
    G.congressWarned = G.nextCongress;
    news("🏟️ Party Congress in " + left + "d — ⭐ needs " + cnGov().winTarget + ".");
  }
  // property crash
  if (!G.crash && G.propertyRisk >= 85 && rnd() < 0.35) {
    G.crash = 540; G.confidence = clamp(G.confidence - 4, 0, 100);
    pendingEvent = { title: "🏚️ Property crash", body: "Developers default and unbuilt flats stand empty. 📈 −1.6 and 😊 −8 everywhere for 18 months.<br><br>🏚️ risk was <b>" + Math.round(G.propertyRisk) + "</b>. Less 🛣️ infrastructure, more 💳 debt repayment or 🏚️ Property rescue keep it down.",
      choices: [{ label: "OK", fn: function () {} }] };
    setSpeed(0); showEvent(); return;
  }
  // confidence warning and removal
  if (G.confidence < P.party.warnAt && !G.warned) { G.warned = true; news("⭐⚠️ Politburo restless — ⭐ " + Math.round(G.confidence) + ". 🗳️ Politics: rally ◆4 · 📈/😊▲."); }
  else if (G.confidence >= P.party.warnAt + 8) G.warned = false;
  if (G.warned && G.confidence <= P.party.removeAt) { chinaRemovalVote(); return; }
  // protests
  var hot = cnProv().filter(function (s) { return s.unrest >= 60; }).sort(function (a, b) { return b.unrest - a.unrest; })[0];
  if (hot && rnd() < 0.6) { chinaProtest(hot); return; }
  // small events
  if (rnd() < 0.25) {
    var evs = [
      function () { var s = cnProv()[Math.floor(rnd() * cnProv().length)]; s.happy = clamp(s.happy - 5, 0, 100); G.treasury -= 3; news("🌊 Floods in " + s.n + " — 💰 −$3bn relief · 😊▼."); },
      function () { e.growth = clamp(e.growth + 0.3, -4, 10); news("🚢 Export orders surge — 📈▲."); },
      function () { var s = cnProv()[Math.floor(rnd() * cnProv().length)]; s.dev = clamp(s.dev + 2, 5, 98); news("🔬 Tech breakthrough in " + s.n + " — 🏭▲."); },
      function () { G.confidence = clamp(G.confidence - 2, 0, 100); news("📰 Local officials caught in a scandal — ⭐▼."); },
      function () { news("🏮 Festival season — trains packed, shops busy."); },
    ];
    evs[Math.floor(rnd() * evs.length)]();
  }
}

function chinaProtest(s) {
  var c = CP().province.concede;
  pendingEvent = { title: "📢 Protests in " + s.n,
    body: "😊 <b>" + Math.round(s.happy) + "</b> · 🔥 <b>" + Math.round(s.unrest) + "</b><br>People in " + s.n + " are protesting over jobs, prices and local officials.",
    choices: [
      { label: "🤝 Concede ◆" + c.cost + " + " + fmt(c.money) + " — 😊▲ 🔥▼", fn: function () { return cnConcede(s); } },
      { label: "🛡️ Crack down — 🔥 0 · 😊▼ · 🇺🇸🇩🇪 🤝▼", fn: function () { return cnCrackdown(s); } },
      { label: "👀 Wait — ⭐ −4 · 🔥 spreads", fn: function () {
        G.confidence = clamp(G.confidence - 4, 0, 100);
        cnProv().forEach(function (o) { if (o !== s && Math.abs(o.x - s.x) <= 1 && Math.abs(o.y - s.y) <= 1) o.unrest = clamp(o.unrest + 10, 0, 100); });
        news("👀 Protests in " + s.n + " left to run — ⭐▼ 🔥 spreads."); } },
    ] };
  setSpeed(0); showEvent();
}

function chinaRemovalVote() {
  pendingEvent = { title: "🏛️ Politburo meets",
    body: "⭐ confidence <b>" + Math.round(G.confidence) + "</b> — senior members want a new leader.<br>Calling in favours costs ◆6 and buys time (⭐ +12).",
    choices: [
      { label: "🎖️ Call in favours ◆6 — ⭐ +12", fn: function () {
        if (G.influence < 6) { toast("Need ◆6"); return false; }
        G.influence -= 6; G.confidence = clamp(G.confidence + 12, 0, 100); news("🎖️ Favours called in — ⭐ " + Math.round(G.confidence) + ".");
      } },
      { label: "🚪 Step down", fn: function () { chinaGameOver("cnremoved", "The Politburo replaced you. ⭐ " + Math.round(G.confidence) + "."); } },
    ] };
  setSpeed(0); showEvent();
}

function chinaCongress() {
  var need = cnGov().winTarget, ok = G.confidence >= need, last = G.day >= cnTotalDays(), n = G.congressesWon + 1;
  if (ok) {
    G.congressesWon++; G.nextCongress += cnGov().electionEveryDays;
    if (last) { chinaGameOver("cnwin", "The Party Congress re-confirmed you for a second time. ⭐ " + Math.round(G.confidence) + " · 😊 " + Math.round(G.happy) + "."); return; }
    pendingEvent = { title: "🏟️ Party Congress " + n + "/2 — re-confirmed",
      body: "⭐ <b>" + Math.round(G.confidence) + "</b> ≥ " + need + ". The Congress backs you for another five years.", choices: [{ label: "OK", fn: function () { news("🏟️ Re-confirmed — next Congress in 5 years."); } }] };
    setSpeed(0); showEvent();
  } else {
    chinaGameOver("cncongress", "The Party Congress chose someone else. ⭐ " + Math.round(G.confidence) + " (needed " + need + ").");
  }
}

function chinaGameOver(kind, detail) {
  G.over = true; G.endKind = kind; clearSave(); setSpeed(0); pendingEvent = null;
  var titles = { cnwin: "🏆 Victory — 2/2 Congresses", cncongress: "🏟️ Replaced at the Congress", cnremoved: "🏛️ Replaced by the Politburo" };
  news(titles[kind] + ".");
  if (window.openChinaEnd) window.openChinaEnd(titles[kind], detail);
}

Object.assign(window, { cnEnsurePartners, cnLine, cnGov, cnTotalDays, cnHas, cnProv, cnSector, cnSectorMin, cnEff, cnUnderfunded, cnMarket, chinaFreshGame, chinaSettle,
  cnPolicyFx, cnTogglePolicy, cnHappyTarget, cnNationalHappy, cnUnrestList, cnConfidenceTarget, cnInfluenceRate, cnRally, cnPurge,
  cnInvest, cnTour, cnConcede, cnCrackdown, cnBudgetShift, cnSetGreen, cnDiplo, chinaTickDay, chinaMonthEnd, chinaProtest,
  chinaRemovalVote, chinaCongress, chinaGameOver });
