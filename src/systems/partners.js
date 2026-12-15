// Partner countries: China and Germany (data/countries/cn.js, de.js). The US player deals with them but does
// not play them. Each partner has its own relation (−100…+100), timed deals, tariffs and cooldowns in
// G.partners, saved with the game. Classic-script style like the other systems: reads G by name and
// publishes its functions on window.
//
// Rules (game approximations):
// - Relation drifts each month toward a baseline: the partner's relationBase plus 6 per social value that
//   matches the US (minus 4 matches), plus goodwill from summits. Active deals push it up, tariffs and
//   controls push it down. The drift is itemised for the screen.
// - Effects on the US side come only from actions the player takes (deals, tariffs, controls) and from
//   retaliation those provoke. With no action every effect is exactly zero, and no random numbers are
//   used, so seeded games replay as before.
// - Retaliation: at a month end, if the relation is below −40 while US tariffs or export controls on that
//   partner are active, the partner answers with its own tariffs for 6 months.

var PARTNER_DAYS_PER_MONTH = 30;

window.PARTNER_ACTIONS = [
  { id: "trade", icon: "📦", name: "Trade deal", who: ["cn", "de"], inf: 4, cash: 5, cd: 420, dur: 360, rel: 6,
    fx: "🤝+6 · 📈▲ · ⛏️ prices▼ · 📦 trade states▲ · ⏳12mo" },
  { id: "summit", icon: "🤝", name: "Summit", who: ["cn", "de"], inf: 3, cash: 0, cd: 240, dur: 0, rel: 5, goodwill: 3,
    fx: "🤝+5 · 🧭 baseline +3 (max +15) · ⏳8mo" },
  { id: "research", icon: "🔬", name: "Research partnership", who: ["cn", "de"], inf: 3, cash: 6, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🎓 human capital▲ · 🎓 university states▲ · ⏳12mo", needRel: -20 },
  { id: "climate", icon: "🌱", name: "Climate & energy pact", who: ["de"], inf: 3, cash: 4, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🌱 green stock builds faster (green ON) · ☀️ states▲ 🛢️ states▼ · ⏳12mo" },
  { id: "defence", icon: "🛡️", name: "Defence cooperation", who: ["de"], inf: 3, cash: 0, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🛡️ security spending +6% effect · ⏳12mo", needRel: 0 },
  { id: "supply", icon: "🔗", name: "Supply-chain deal", who: ["cn"], inf: 4, cash: 5, cd: 420, dur: 360, rel: 5,
    fx: "🤝+5 · ⛏️ prices▼▼ → 🔥▼ · 🏭 factory states▼ · ⏳12mo", needRel: -30 },
  { id: "tariff", icon: "🧾", name: "Tariffs", who: ["cn", "de"], inf: 2, cash: 0, cd: 300, dur: 240, rel: -12,
    fx: "💰+$4bn · 👍+2 · 🤝−12 · ⛏️ prices▲ · 📈▼ · retaliation risk · ⏳8mo" },
  { id: "controls", icon: "🚫", name: "Export controls", who: ["cn"], inf: 2, cash: 0, cd: 300, dur: 300, rel: -15,
    fx: "🤝−15 · 🛡️ security states▲ · 🎓 tech states▼ · 📈▼ · retaliation risk · ⏳10mo" },
];

function partnerAction(id) { return PARTNER_ACTIONS.filter(function (a) { return a.id === id; })[0]; }
function partnerIds() { return (window.GameData && GameData.partners) || []; }
function partnerData(pid) { return GameData.countries[pid]; }

// Social values the partner holds (0 = left pole, 1 = right pole of each VALUES pair) vs the US now.
function partnerValueMatches(pid) {
  var pv = partnerData(pid).values || {}, m = 0;
  VALUES.forEach(function (v) { if (G.valuesUS[v.id] === pv[v.id]) m++; });
  return m;
}

// ---- Regions: one live object per province/Land, like MX for Mexico (saved as PR in the save file) ----
// Static fields come from the data file; ideo, sent, dev, unemp, out and the US shares change in play.
window.PR = {};

function makePartnerRegion(pid, r) {
  var o = {};
  for (var k in r) o[k] = r[k];
  o.pid = pid; o.country = pid.toUpperCase();
  o.ideo0 = r.ideo; o.dev0 = r.dev; o.unemp0 = r.unemp; o.out0 = r.out;
  return o;
}

function resetPartnerRegion(s) {
  s.ideo = s.ideo0; s.dev = s.dev0; s.unemp = s.unemp0; s.out = s.out0;
  s.sent = 0; s.sharePriv = 0; s.shareGov = 0; s.share = 0;
}

function partnerRegions(pid) {
  if (!PR[pid]) PR[pid] = partnerData(pid).regions.map(function (r) { var o = makePartnerRegion(pid, r); resetPartnerRegion(o); return o; });
  return PR[pid];
}

// New game (and before loading a save): every region back to its data values.
function resetPartnerRegions() { partnerIds().forEach(function (pid) { partnerRegions(pid).forEach(resetPartnerRegion); }); }

function isPartnerRegion(s) { return !!(s && s.pid); }

// Population-weighted stance of the whole country (−100 state-led/left … +100 market/right).
function partnerIdeo(pid) {
  var p = 0, t = 0; partnerRegions(pid).forEach(function (s) { p += s.pop; t += s.pop * s.ideo; }); return p ? t / p : 0;
}

function partnerGap(pid) { return Math.abs(G.usIdeo - partnerIdeo(pid)); }

function newPartnerState(pid) {
  return { rel: 0, goodwill: 0, deals: {}, cd: {}, retaliation: 0, parts: [], init: false };
}

// Creates G.partners for new games and for saves made before partners existed.
function ensurePartners() {
  if (!G) return null;
  if (!G.partners) G.partners = {};
  partnerIds().forEach(function (pid) {
    var p = G.partners[pid];
    if (!p) p = G.partners[pid] = newPartnerState(pid);
    if (!p.init) {
      p.rel = partnerBaseline(pid); p.init = true;
      partnerRegions(pid).forEach(function (s) { s.sent = Math.round(p.rel * 0.5); });
    }
  });
  return G.partners;
}

function partnerBaseline(pid) {
  var d = partnerData(pid), p = G.partners && G.partners[pid];
  return clamp((d.relationBase || 0) + (partnerValueMatches(pid) - 4) * 6 + (p ? p.goodwill : 0), -80, 85);
}

function partnerActive(pid, id) { var p = G && G.partners && G.partners[pid]; return !!(p && p.deals[id] > 0); }

// Every US-side effect of partner deals, tariffs and retaliation, summed over partners.
// All zero when nothing is active, so passive play is unchanged.
function partnerFx() {
  var fx = { growth: 0, raw: 0, hc: 0, green: 0, secEff: 0,
    lean: { trade: 0, agriculture: 0, manufacturing: 0, education: 0, security: 0, green: 0, fossil: 0 } };
  if (!G || !G.partners) return fx;
  partnerIds().forEach(function (pid) {
    var p = G.partners[pid]; if (!p) return;
    var big = pid === "cn" ? 1 : 0.6; // China is the larger trade partner in this game
    var on = function (id) { return p.deals[id] > 0; };
    if (on("trade")) { fx.growth += 0.15 * big; fx.raw -= 3 * big; fx.lean.trade += 0.3 * big; fx.lean.agriculture += 0.1 * big; }
    if (on("research")) { fx.hc += 2; fx.lean.education += 0.2; }
    if (on("climate")) { fx.green += 6; fx.lean.green += 0.3; fx.lean.fossil -= 0.3; }
    if (on("defence")) { fx.secEff += 0.06; }
    if (on("supply")) { fx.raw -= 6; fx.lean.manufacturing -= 0.15; }
    if (on("tariff")) { fx.raw += 6 * big; fx.growth -= 0.2 * big; fx.lean.trade -= 0.3 * big; }
    if (on("controls")) { fx.growth -= 0.1; fx.lean.security += 0.2; fx.lean.education -= 0.15; }
    if (p.retaliation > 0) { fx.growth -= 0.25 * big; fx.lean.agriculture -= 0.5 * big; fx.lean.manufacturing -= 0.2 * big; }
  });
  return fx;
}

// State-lean contribution for one US state (added in src/systems/lean.js).
function partnerLeanEffect(s) {
  if (!G || !G.partners) return 0;
  var l = partnerFx().lean;
  return s.trade * l.trade + s.agriculture * l.agriculture + s.manufacturing * l.manufacturing +
    s.education * l.education + s.security * l.security + s.green * l.green + s.fossil * l.fossil;
}

function canPartnerAction(pid, id) {
  var a = partnerAction(id), p = ensurePartners()[pid];
  if (!a || a.who.indexOf(pid) < 0) return { ok: false, why: "not offered" };
  if (p.cd[id] > 0) return { ok: false, why: "⏳ " + Math.ceil(p.cd[id] / 30) + "mo" };
  if (G.influence < a.inf) return { ok: false, why: "◆" + a.inf + " needed" };
  if (G.treasury < a.cash) return { ok: false, why: "$" + a.cash + "bn needed" };
  if (a.needRel !== undefined && p.rel <= a.needRel) return { ok: false, why: "🤝 must be above " + a.needRel };
  return { ok: true, why: "" };
}

function doPartnerAction(pid, id) {
  var chk = canPartnerAction(pid, id);
  if (!chk.ok) { toast("⏳ Not now · " + chk.why); return false; }
  var a = partnerAction(id), p = G.partners[pid], d = partnerData(pid);
  G.influence -= a.inf; G.treasury -= a.cash;
  p.rel = clamp(p.rel + (a.rel > 0 ? relGain(a.rel) : a.rel), -100, 100);
  if (a.dur) p.deals[id] = a.dur;
  if (a.goodwill) p.goodwill = Math.min(15, p.goodwill + a.goodwill);
  if (id === "tariff") { G.treasury += 4; G.approval = clamp(G.approval + 2, 2, 96); }
  p.cd[id] = a.cd;
  news(a.icon + " " + d.flag + " " + a.name + " · 🤝 " + Math.round(p.rel) + ".");
  return true;
}

// Daily: count down deals, cooldowns and retaliation; drift the relation (monthly rates prorated).
function tickPartners(G) {
  ensurePartners();
  var D = 1 / PARTNER_DAYS_PER_MONTH;
  partnerIds().forEach(function (pid) {
    var p = G.partners[pid], parts = [], rd = 0, base = partnerBaseline(pid);
    for (var k in p.deals) if (p.deals[k] > 0) p.deals[k]--;
    for (var c in p.cd) if (p.cd[c] > 0) p.cd[c]--;
    if (p.retaliation > 0) p.retaliation--;
    var bp = (base - p.rel) * 0.04; rd += bp;
    parts.push(["⚖️ values " + partnerValueMatches(pid) + "✓ → baseline " + Math.round(base), bp]);
    var gp = clamp((40 - partnerGap(pid)) / 40, -1, 0.5); rd += gp;
    parts.push(["🧭 gap " + Math.round(partnerGap(pid)), gp]);
    ["trade", "research", "climate", "defence", "supply"].forEach(function (id) {
      if (p.deals[id] > 0) { rd += 0.5; parts.push([partnerAction(id).icon + " " + partnerAction(id).name, 0.5]); }
    });
    if (p.deals.tariff > 0) { rd -= 1.2; parts.push(["🧾 US tariffs", -1.2]); }
    if (p.deals.controls > 0) { rd -= 1.0; parts.push(["🚫 export controls", -1.0]); }
    if (p.retaliation > 0) { rd -= 0.5; parts.push(["↩️ their tariffs", -0.5]); }
    p.rel = clamp(p.rel + rd * D, -100, 100);
    p.parts = parts;
    // regional politics: stance drifts home, sentiment follows the relation (US shares join in step 5)
    partnerRegions(pid).forEach(function (s) {
      s.ideo = clamp(s.ideo + (s.ideo0 - s.ideo) * 0.01 * D, -95, 95);
      s.sent = clamp(s.sent + (p.rel * 0.5 - s.sent) * 0.04 * D, -90, 90);
    });
  });
}

// Month end: retaliation when pressure meets a bad relation.
function monthlyPartners(G) {
  ensurePartners();
  partnerIds().forEach(function (pid) {
    var p = G.partners[pid];
    if (p.retaliation <= 0 && p.rel < -40 && (p.deals.tariff > 0 || p.deals.controls > 0)) {
      p.retaliation = 180;
      news("↩️ " + partnerData(pid).flag + " retaliates with tariffs on US goods (6mo) · 🌾🏭 states▼.");
    }
  });
}

// Called by src/main.js once the engine clock exists.
function registerPartners(clock) {
  clock.onDay("partners", tickPartners);
  clock.onMonth("partners", monthlyPartners);
}

Object.assign(window, { makePartnerRegion, resetPartnerRegion, partnerRegions, resetPartnerRegions, isPartnerRegion,
  partnerIdeo, partnerGap, partnerAction, partnerIds, partnerData, partnerValueMatches, ensurePartners, partnerBaseline,
  partnerActive, partnerFx, partnerLeanEffect, canPartnerAction, doPartnerAction, tickPartners, monthlyPartners, registerPartners });
