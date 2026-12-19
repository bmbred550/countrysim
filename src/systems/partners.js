// Partner countries: China, Germany and Taiwan (data/countries/cn.js, de.js, tw.js), plus every other country in the world
// list as a light "contact" (below). The US player deals with them but does not play them. Each partner has its own relation (−100…+100), timed deals, tariffs and cooldowns in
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
// - Rivals: a partner's data may name a rival (Taiwan names China). Friendly US moves with that partner cut the
//   rival's relation a little at once (rival.onAction) and, while deals run, its monthly drift (rival.perDeal,
//   at most rival.maxDrift). Only relations move; the US side is untouched until the player acts.

var PARTNER_DAYS_PER_MONTH = 30;

// Who is offered an action comes from data, never from a list of country codes (world plan): `need` is empty for
// actions every country offers; minGdp = national gdp at least this ($tn, world list); offer = the country's data
// lists it in `offers`; orBloc = or the country shares this bloc with the player's country (data/world/countries.js).
window.PARTNER_ACTIONS = [
  { id: "trade", icon: "📦", name: "Trade deal", need: {}, inf: 4, cash: 5, cd: 420, dur: 360, rel: 6,
    fx: "🤝+6 · 📈▲ · ⛏️ prices▼ · 📦 trade states▲ · ⏳12mo" },
  { id: "summit", icon: "🤝", name: "Summit", need: {}, inf: 3, cash: 0, cd: 240, dur: 0, rel: 5, goodwill: 3,
    fx: "🤝+5 · 🧭 baseline +3 (max +15) · ⏳8mo" },
  { id: "research", icon: "🔬", name: "Research partnership", need: { minGdp: 0.3 }, inf: 3, cash: 6, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🎓 human capital▲ · 🎓 university states▲ · ⏳12mo", needRel: -20 },
  { id: "climate", icon: "🌱", name: "Climate & energy pact", need: { offer: "climate" }, inf: 3, cash: 4, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🌱 green stock builds faster (green ON) · ☀️ states▲ 🛢️ states▼ · ⏳12mo" },
  { id: "defence", icon: "🛡️", name: "Defence cooperation", need: { offer: "defence", orBloc: "nato" }, inf: 3, cash: 0, cd: 420, dur: 360, rel: 4,
    fx: "🤝+4 · 🛡️ security spending +6% effect · ⏳12mo", needRel: 0 },
  { id: "supply", icon: "🔗", name: "Supply-chain deal", need: { offer: "supply" }, inf: 4, cash: 5, cd: 420, dur: 360, rel: 5,
    fx: "🤝+5 · ⛏️ prices▼▼ → 🔥▼ · 🏭 factory states▼ · ⏳12mo", needRel: -30 },
  { id: "chips", icon: "💾", name: "Chip supply deal", need: { offer: "chips" }, inf: 4, cash: 6, cd: 420, dur: 360, rel: 5,
    fx: "🤝+5 · 📈▲ · ⛏️ prices▼ · 🎓 tech states▲ · 🏭 factory states▲ · ⏳12mo", needRel: -20 },
  { id: "tariff", icon: "🧾", name: "Tariffs", need: {}, inf: 2, cash: 0, cd: 300, dur: 240, rel: -12,
    fx: "💰+$4bn · 👍+2 · 🤝−12 · ⛏️ prices▲ · 📈▼ · retaliation risk · ⏳8mo" },
  { id: "controls", icon: "🚫", name: "Export controls", need: { offer: "controls" }, inf: 2, cash: 0, cd: 300, dur: 300, rel: -15,
    fx: "🤝−15 · 🛡️ security states▲ · 🎓 tech states▼ · 📈▼ · retaliation risk · ⏳10mo" },
];

function partnerAction(id) { return PARTNER_ACTIONS.filter(function (a) { return a.id === id; })[0]; }
function partnerIds() { return (window.GameData && GameData.partners) || []; }
function partnerData(pid) { return GameData.countries[pid] || contactData(pid); }

// ---- Contacts (world plan, stage 3): every other country in the world list, met in Diplo without a detailed file.
// No regions, investment or rivals; a relation, drift and the actions their data allows. Their state in G.partners
// is created only when the player first acts, so passive games and older saves are unchanged.
function worldEntry(id) { var W = window.GameData && GameData.world; return W && W.byId ? W.byId[id] : null; }
var CONTACT_IDS = null, CONTACT_DATA = {};
function contactIds() {
  if (!CONTACT_IDS) {
    var skip = [GameData.home, GameData.foreign].concat(partnerIds());
    CONTACT_IDS = ((GameData.world && GameData.world.countries) || []).filter(function (c) { return skip.indexOf(c.id) < 0; })
      .map(function (c) { return c.id; });
  }
  return CONTACT_IDS;
}
function isContact(pid) { return !GameData.countries[pid] && !!worldEntry(pid); }
function blocsOf(id) { return ((GameData.world && GameData.world.blocs) || []).filter(function (b) { return b.members.indexOf(id) >= 0; }); }
function sharesBloc(id, bloc) {
  return blocsOf(id).some(function (b) { return b.id === bloc && b.members.indexOf(GameData.home) >= 0; });
}
// A partner-shaped record for a contact, built from its world-list entry (cached).
function contactData(pid) {
  if (CONTACT_DATA[pid]) return CONTACT_DATA[pid];
  var e = worldEntry(pid); if (!e) return undefined;
  var R = GameData.worldDiplomacy;
  return (CONTACT_DATA[pid] = { id: e.id, name: e.name, flag: e.flag, contact: true, continent: e.continent, borders: e.borders,
    government: { type: e.gov }, national: { pop: e.pop, gdp: e.gdp, growth: e.growth },
    tradeWeight: clamp(e.gdp / R.tradeScale, R.tradeMin, 1), offers: e.offers || [] });
}
// Itemised starting relation of a contact with the player's country (rules in data/world/diplomacy.js).
function contactBaseParts(pid) {
  var R = GameData.worldDiplomacy, home = worldEntry(GameData.home), e = worldEntry(pid), parts = [["🌐 base", R.base]];
  blocsOf(pid).forEach(function (b) { if (b.members.indexOf(GameData.home) >= 0 && R.blocs[b.id]) parts.push([b.flag + " " + b.name, R.blocs[b.id]]); });
  if (e.borders.indexOf(GameData.home) >= 0) parts.push(["🧭 neighbours", R.neighbour]);
  var f1 = home && R.families[home.gov], f2 = R.families[e.gov];
  if (f1 && f2) parts.push([f1 === f2 ? "🏛️ similar system" : "🏛️ different system", f1 === f2 ? R.sameSystem : -R.sameSystem]);
  return parts;
}
// Does partner/contact pid offer action a? (see `need` above PARTNER_ACTIONS)
function partnerOffers(pid, a) {
  var n = a.need || {}, d = partnerData(pid);
  if (!d) return false;
  if (n.minGdp !== undefined && !(d.national && d.national.gdp >= n.minGdp)) return false;
  if (n.offer && (d.offers || []).indexOf(n.offer) < 0 && !(n.orBloc && sharesBloc(pid, n.orBloc))) return false;
  return true;
}
// The state of a partner or contact; for a contact the player has not dealt with yet, a fresh one that is not saved.
function partnerState(pid) {
  var P = ensurePartners();
  if (P[pid]) return P[pid];
  var p = newPartnerState(pid); p.init = true; p.contact = true;
  return p;
}
// The relation with the played country, from the shared pair table (G.relations, stage 5d). A contact the
// player has not dealt with yet has no entry: it shows its starting baseline.
function partnerRel(pid) {
  if (relHas(pid)) return relOf(pid);
  return isContact(pid) && !(G.partners && G.partners[pid]) ? partnerBaseline(pid) : 0;
}
// Partners with state: the detailed ones, then contacts the player has dealt with (in the order first met).
function activePartnerIds() {
  var ids = partnerIds().slice();
  if (G && G.partners) for (var k in G.partners) if (ids.indexOf(k) < 0 && isContact(k)) ids.push(k);
  return ids;
}

// Social values the partner holds (0 = left pole, 1 = right pole of each VALUES pair) vs the US now.
function partnerValueMatches(pid) {
  var pv = partnerData(pid).values || {}, m = 0;
  VALUES.forEach(function (v) { if (HN().values[v.id] === pv[v.id]) m++; });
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

function partnerGap(pid) { return Math.abs(HN().ideo - partnerIdeo(pid)); }

function newPartnerState(pid) {
  return { goodwill: 0, deals: {}, cd: {}, retaliation: 0, parts: [], init: false, pushback: 0, lastDiv: 0, cumDiv: 0 };
}

// ---- Investment (step 5): Mexico's two channels and three funding sources, each country's own caps ----
function partnerRules(pid) { return partnerData(pid).invest; }

function partnerShareW(pid, key) {
  var p = 0, t = 0; partnerRegions(pid).forEach(function (s) { p += s.pop; t += s.pop * (s[key] || 0); }); return p ? t / p : 0;
}
function partnerWeightedShare(pid) { return partnerShareW(pid, "share"); }

function partnerMaxGov(s) { var r = partnerRules(s.pid); return s.sar && r.sarMaxGov !== undefined ? r.sarMaxGov : r.maxGov; }

// Returns per region: richer = steadier, poorer = higher but bumpier (Mexico has these in its data).
function partnerRet(s) { return clamp(0.9 + (80 - s.dev0) * 0.006, 0.85, 1.25); }
function partnerVol(s) { return clamp(0.3 + (80 - s.dev0) * 0.012, 0.25, 0.9); }

function partnerPriceParts(s) {
  var p = ensurePartners()[s.pid], r = partnerRules(s.pid);
  var base = s.out * 0.055 * (0.7 + s.dev / 200);
  var relM = clamp(1 - partnerRel(s.pid) / 220, 0.55, 1.45);
  var gapM = 1 + partnerGap(s.pid) / 350;
  var stanceM = G.stance.invDisc;
  var banned = partnerRel(s.pid) <= r.banAt || (r.banWhileRetaliating && p.retaliation > 0);
  return { base: base, relM: relM, gapM: gapM, stanceM: stanceM, per1: base * relM * gapM * stanceM, banned: banned };
}

// Preview one investment; same shape as investPreview() for Mexico, so the screens can share code.
function partnerInvestPreview(s, channel, amt, source) {
  var pv = investPreview(s, channel, amt, source); // funding sources, private capacity, influence (home-style)
  var p = ensurePartners()[s.pid], r = partnerRules(s.pid), pp = partnerPriceParts(s);
  var eff = channel === "priv" ? privEff() : 1;
  var room = Math.max(0, r.maxShare - s.share);
  if (channel === "gov") room = Math.min(room, Math.max(0, partnerMaxGov(s) - s.shareGov));
  var gain = Math.min(amt * eff / pp.per1, room);
  pv.eff = eff; pv.gain = gain; pv.pp = pp; pv.divMo = gain / 100 * s.out * 0.10 * partnerRet(s);
  if (pp.banned) { pv.ok = false; pv.reason = p.retaliation > 0 && r.banWhileRetaliating ? "🚫 Frozen while " + partnerData(s.pid).flag + " retaliates" : "🚫 Blocked — 🤝 " + Math.round(partnerRel(s.pid)) + " ≤ " + r.banAt; }
  else if (channel === "gov" && partnerRel(s.pid) <= r.govNeedRel) { pv.ok = false; pv.reason = "🏛️ screened — needs 🤝 > " + r.govNeedRel; }
  else if (gain <= 0.05) { pv.ok = false; pv.reason = channel === "gov" && s.shareGov >= partnerMaxGov(s) - 0.05 ? "🏛️ cap " + partnerMaxGov(s) + "%" : "Cap " + r.maxShare + "%"; }
  return pv;
}

// Buys shares; returns true when done. Screens refresh themselves (src/ui/partners.js).
function partnerInvest(s, amt, channel, source) {
  channel = channel || "gov";
  var pv = partnerInvestPreview(s, channel, amt, source);
  if (!pv.ok) { toast(pv.reason); return false; }
  var p = G.partners[s.pid], d = partnerData(s.pid), gain = pv.gain, paid;
  if (channel === "priv") {
    G.influence -= pv.costInf; G.privCap = Math.max(0, G.privCap - amt); s.sharePriv += gain;
    s.sent = clamp(s.sent - (gain > 18 ? 4 : 1), -90, 90);
    G.approval = clamp(G.approval + clamp(amt * 0.03, 0, 0.8), 2, 96); G.cumPrivInv += amt;
    paid = "◆" + pv.costInf + " · 🏢 cap " + fmt(G.privCap, 1) + " left";
  } else {
    paid = payGovSource(amt, pv.source); s.shareGov += gain;
    s.sent = clamp(s.sent - (gain > 18 ? 8 : 3), -90, 90);
    p.pushback = clamp((p.pushback || 0) + gain * 0.18, 0, 100);
    relAdd(s.pid, -clamp(gain * 0.06, 0.2, 1.6));
    G.approval = clamp(G.approval + (usVal("econ") === 1 ? 0.4 : -0.4) * Math.min(1, amt / 10), 2, 96);
    G.cumGovInv += amt;
  }
  s.share = s.sharePriv + s.shareGov;
  news((channel === "priv" ? "🏢" : "🏛️") + " " + fmt(amt, 1) + " → " + d.flag + " " + s.n + ": +" + gain.toFixed(1) + "pts (total " + s.share.toFixed(1) + "%) · " + paid);
  return true;
}

function partnerDivestPreview(s, pts) {
  pts = Math.min(pts || 5, s.share); var per1 = partnerPriceParts(s).per1;
  var govCut = Math.min(pts, s.shareGov), privCut = pts - govCut;
  return { pts: pts, govCut: govCut, privCut: privCut, toReserve: govCut * per1 * 0.7, toTreasury: privCut * per1 * 0.7 * 0.25 };
}

function partnerDivest(s, pts) {
  var pv = partnerDivestPreview(s, pts); if (pv.pts <= 0) return false;
  var p = G.partners[s.pid];
  s.shareGov -= pv.govCut; s.sharePriv -= pv.privCut; s.share = s.sharePriv + s.shareGov;
  G.reserveFund = clamp(G.reserveFund + pv.toReserve, 0, 150); G.treasury += pv.toTreasury;
  G.privCap = clamp(G.privCap + pv.privCut * partnerPriceParts(s).per1 * 0.56, 0, privCapMax());
  p.pushback = clamp((p.pushback || 0) - pv.pts * 0.5, 0, 100);
  relAdd(s.pid, pv.pts * 0.15);
  news("↩️ Sold " + pv.pts.toFixed(0) + "pts " + partnerData(s.pid).flag + " " + s.n + ": " + fmt(pv.toReserve, 1) + " → 🏦" +
    (pv.privCut > 0.05 ? ", " + fmt(pv.toTreasury, 1) + " 🏢 exit tax" : "") + ".");
  return true;
}

// Raw-material supply from US shares in resource regions (fed into the US economy like Mexico's).
function partnerResShare() {
  var t = 0;
  partnerIds().forEach(function (pid) { partnerRegions(pid).forEach(function (s) { if (s.share > 0 && isResourceState(s)) t += s.share; }); });
  return t;
}

// Creates G.partners for new games and for saves made before partners existed.
function ensurePartners() {
  if (!G) return null;
  if (!G.partners) G.partners = {};
  partnerIds().forEach(function (pid) {
    var p = G.partners[pid];
    if (!p) p = G.partners[pid] = newPartnerState(pid);
    if (!p.init) {
      relSet(pid, partnerBaseline(pid)); p.init = true;
      partnerRegions(pid).forEach(function (s) { s.sent = Math.round(partnerRel(pid) * 0.5 + partnerSentBase(s)); });
    }
  });
  return G.partners;
}

// 😊 How a region feels about the US on top of half the national relation: market-leaning, richer regions and
// the SARs are warmer, state-led and poorer ones cooler (−12…+15). Before this every region showed the same number.
function partnerSentBase(s) {
  return clamp(s.ideo * 0.15 + (s.dev - 70) * 0.2 + (s.sar ? 6 : 0), -12, 15);
}

function partnerBaseline(pid) {
  var d = partnerData(pid), p = G.partners && G.partners[pid];
  if (d.contact) {
    var t = 0; contactBaseParts(pid).forEach(function (x) { t += x[1]; });
    return clamp(t + (p ? p.goodwill : 0), -80, 85);
  }
  return clamp((d.relationBase || 0) + (partnerValueMatches(pid) - 4) * 6 + (p ? p.goodwill : 0), -80, 85);
}

// Rival link (data `rival`, e.g. Taiwan → China). Returns null when the partner has none.
function partnerRival(pid) { var r = partnerData(pid) && partnerData(pid).rival; return r && partnerIds().indexOf(r.id) >= 0 ? r : null; }
// Instant change to the rival's relation when the US takes action `id` with partner pid (0 if none).
function rivalHit(pid, id) { var r = partnerRival(pid); return r && r.onAction && r.onAction[id] ? r.onAction[id] : 0; }
// Monthly drift on partner `target` from US deals with partners that name it as their rival, itemised.
function rivalDriftParts(target) {
  var out = [];
  partnerIds().forEach(function (pid) {
    var r = partnerRival(pid), p = G.partners && G.partners[pid];
    if (!r || r.id !== target || !p) return;
    var n = 0; for (var k in p.deals) if (p.deals[k] > 0 && r.onAction && r.onAction[k]) n++;
    if (n) out.push([partnerData(pid).flag + " US–" + partnerData(pid).name + " ties ×" + n, Math.max(r.maxDrift, n * r.perDeal)]);
  });
  return out;
}

function partnerActive(pid, id) { var p = G && G.partners && G.partners[pid]; return !!(p && p.deals[id] > 0); }

// Every US-side effect of partner deals, tariffs and retaliation, summed over partners.
// All zero when nothing is active, so passive play is unchanged.
function partnerFx() {
  var fx = { growth: 0, raw: 0, hc: 0, green: 0, secEff: 0, supply: 0,
    lean: { trade: 0, agriculture: 0, manufacturing: 0, education: 0, security: 0, green: 0, fossil: 0 } };
  if (!G || !G.partners) return fx;
  var rs = partnerResShare(); if (rs > 0) fx.supply = Math.sqrt(rs) * 1.5;
  activePartnerIds().forEach(function (pid) {
    var p = G.partners[pid]; if (!p) return;
    var big = partnerData(pid).tradeWeight; if (big === undefined) big = 0.6; // data: China 1, Germany 0.6, Taiwan 0.4
    var on = function (id) { return p.deals[id] > 0; };
    if (on("trade")) { fx.growth += 0.15 * big; fx.raw -= 3 * big; fx.lean.trade += 0.3 * big; fx.lean.agriculture += 0.1 * big; }
    if (on("research")) { fx.hc += 2; fx.lean.education += 0.2; }
    if (on("climate")) { fx.green += 6; fx.lean.green += 0.3; fx.lean.fossil -= 0.3; }
    if (on("defence")) { fx.secEff += 0.06; }
    if (on("supply")) { fx.raw -= 6; fx.lean.manufacturing -= 0.15; }
    if (on("chips")) { fx.growth += 0.05; fx.raw -= 2; fx.lean.education += 0.15; fx.lean.manufacturing += 0.1; }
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
  var a = partnerAction(id);
  if (!a || !partnerOffers(pid, a)) return { ok: false, why: "not offered" };
  var p = partnerState(pid);
  if (p.cd[id] > 0) return { ok: false, why: "⏳ " + Math.ceil(p.cd[id] / 30) + "mo" };
  if (G.influence < a.inf) return { ok: false, why: "◆" + a.inf + " needed" };
  if (G.treasury < a.cash) return { ok: false, why: "$" + a.cash + "bn needed" };
  if (a.needRel !== undefined && partnerRel(pid) <= a.needRel) return { ok: false, why: "🤝 must be above " + a.needRel };
  return { ok: true, why: "" };
}

function doPartnerAction(pid, id) {
  var chk = canPartnerAction(pid, id);
  if (!chk.ok) { toast("⏳ Not now · " + chk.why); return false; }
  var a = partnerAction(id), d = partnerData(pid);
  if (!G.partners[pid]) { G.partners[pid] = partnerState(pid); relSet(pid, partnerBaseline(pid)); } // a contact's first deal: its state and relation are saved from now on
  var p = G.partners[pid];
  G.influence -= a.inf; G.treasury -= a.cash;
  relAdd(pid, (a.rel > 0 ? relGain(a.rel) : a.rel));
  if (a.dur) p.deals[id] = a.dur;
  if (a.goodwill) p.goodwill = Math.min(15, p.goodwill + a.goodwill);
  if (id === "tariff") { G.treasury += 4; G.approval = clamp(G.approval + 2, 2, 96); }
  p.cd[id] = a.cd;
  var hit = rivalHit(pid, id), rv = partnerRival(pid), rtxt = "";
  if (hit) {
    ensurePartners(); relAdd(rv.id, hit);
    rtxt = " · " + partnerData(rv.id).flag + " 🤝 " + hit + " → " + Math.round(partnerRel(rv.id));
  }
  news(a.icon + " " + d.flag + " " + a.name + " · 🤝 " + Math.round(partnerRel(pid)) + rtxt + ".");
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
    var bp = (base - partnerRel(pid)) * 0.04; rd += bp;
    parts.push(["⚖️ values " + partnerValueMatches(pid) + "✓ → baseline " + Math.round(base), bp]);
    var gp = clamp((40 - partnerGap(pid)) / 40, -1, 0.5); rd += gp;
    parts.push(["🧭 gap " + Math.round(partnerGap(pid)), gp]);
    ["trade", "research", "climate", "defence", "supply", "chips"].forEach(function (id) {
      if (p.deals[id] > 0) { rd += 0.5; parts.push([partnerAction(id).icon + " " + partnerAction(id).name, 0.5]); }
    });
    if (p.deals.tariff > 0) { rd -= 1.2; parts.push(["🧾 US tariffs", -1.2]); }
    if (p.deals.controls > 0) { rd -= 1.0; parts.push(["🚫 export controls", -1.0]); }
    if (p.retaliation > 0) { rd -= 0.5; parts.push(["↩️ their tariffs", -0.5]); }
    rivalDriftParts(pid).forEach(function (x) { rd += x[1]; parts.push(x); });
    if (window.taiwanUsDriftParts) taiwanUsDriftParts(pid).forEach(function (x) { rd += x[1]; parts.push(x); }); // 🇹🇼 US Taiwan policy (src/systems/taiwan.js)
    if ((p.pushback || 0) > 55) { var pb = -(p.pushback - 55) * 0.18; rd += pb; parts.push(["😠 pushback " + Math.round(p.pushback), pb]); }
    relAdd(pid, rd * D);
    p.parts = parts;
    // regional politics and US-owned shares (same shape as Mexico's daily loop in src/game-core.js)
    var r = partnerRules(pid), div = 0;
    partnerRegions(pid).forEach(function (s) {
      if (s.share > 0) {
        var noise = 1 + (rnd() - 0.5) * 0.16 * partnerVol(s) * Math.sqrt(D) * 3; // only drawn when the US owns a share
        var dBase = s.out * 0.10 * partnerRet(s) * noise * D;
        var dGov = s.shareGov / 100 * dBase, dPriv = s.sharePriv / 100 * dBase;
        div += dGov + 0.25 * dPriv; // 🏛️ revenue to the treasury; 🏢 mostly private, 25% tax slice
        s.dev = clamp(s.dev + (s.shareGov + 0.8 * s.sharePriv) * 0.012 * D, 5, 97);
        s.unemp = clamp(s.unemp - s.share * 0.004 * D, 1.5, 12);
        var ctrl = s.shareGov * 1.15 + s.sharePriv * 0.55;
        var rate = (ctrl < 10 ? 0.004 : ctrl < 30 ? 0.028 : 0.045) * r.ideoPull, resist = s.sent < 0 ? 0.45 : 1;
        s.ideo = clamp(s.ideo + (HN().ideo - s.ideo) * rate * (ctrl / 30) * resist * D, -95, 95);
        s.sent = clamp(s.sent + (partnerRel(pid) * 0.5 + partnerSentBase(s) - (s.shareGov * 0.75 + s.sharePriv * 0.35) - s.sent) * 0.06 * D, -90, 90);
      } else {
        s.ideo = clamp(s.ideo + (s.ideo0 - s.ideo) * 0.01 * D, -95, 95);
        s.sent = clamp(s.sent + (partnerRel(pid) * 0.5 + partnerSentBase(s) - s.sent) * 0.04 * D, -90, 90);
      }
    });
    if (div) { G.treasury += div; p.cumDiv = (p.cumDiv || 0) + div; }
    p.lastDiv = div * PARTNER_DAYS_PER_MONTH;
    // pushback: a large US stake builds resistance (like Mexico's grievance, without demand events)
    var wsEff = partnerShareW(pid, "shareGov") + 0.55 * partnerShareW(pid, "sharePriv");
    var pbd = wsEff > 12 ? (wsEff - 12) * 0.9 : wsEff > 8 ? (wsEff - 8) * 0.4 : -1.6;
    p.pushback = clamp((p.pushback || 0) + pbd * D, 0, 100);
  });
  tickContacts(G);
}

// Contacts the player has dealt with: deals, cooldowns and retaliation count down, and the relation drifts to its
// baseline. Called at the end of tickPartners (no regions, gap or rivals).
function tickContacts(G) {
  var D = 1 / PARTNER_DAYS_PER_MONTH;
  activePartnerIds().forEach(function (pid) {
    if (!isContact(pid)) return;
    var p = G.partners[pid], parts = [], rd = 0, base = partnerBaseline(pid);
    for (var k in p.deals) if (p.deals[k] > 0) p.deals[k]--;
    for (var c in p.cd) if (p.cd[c] > 0) p.cd[c]--;
    if (p.retaliation > 0) p.retaliation--;
    var bp = (base - partnerRel(pid)) * 0.04; rd += bp; parts.push(["🧭 baseline " + Math.round(base), bp]);
    ["trade", "research", "climate", "defence", "supply", "chips"].forEach(function (id) {
      if (p.deals[id] > 0) { rd += 0.5; parts.push([partnerAction(id).icon + " " + partnerAction(id).name, 0.5]); }
    });
    if (p.deals.tariff > 0) { rd -= 1.2; parts.push(["🧾 tariffs", -1.2]); }
    if (p.deals.controls > 0) { rd -= 1.0; parts.push(["🚫 export controls", -1.0]); }
    if (p.retaliation > 0) { rd -= 0.5; parts.push(["↩️ their tariffs", -0.5]); }
    relAdd(pid, rd * D);
    p.parts = parts;
  });
}

// Month end: retaliation when pressure meets a bad relation.
function monthlyPartners(G) {
  ensurePartners();
  activePartnerIds().forEach(function (pid) {
    var p = G.partners[pid];
    if (p.retaliation <= 0 && partnerRel(pid) < -40 && (p.deals.tariff > 0 || p.deals.controls > 0)) {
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

Object.assign(window, { partnerSentBase, makePartnerRegion, resetPartnerRegion, partnerRegions, resetPartnerRegions, isPartnerRegion,
  partnerIdeo, partnerGap, partnerRules, partnerShareW, partnerWeightedShare, partnerMaxGov, partnerRet, partnerVol,
  partnerPriceParts, partnerInvestPreview, partnerInvest, partnerDivestPreview, partnerDivest, partnerResShare, partnerAction, partnerIds, partnerData, partnerValueMatches, ensurePartners, partnerBaseline,
  partnerRel, partnerActive, partnerRival, worldEntry, contactIds, isContact, blocsOf, sharesBloc, contactData, contactBaseParts, partnerOffers,
  partnerState, activePartnerIds, tickContacts, rivalHit, rivalDriftParts, partnerFx, partnerLeanEffect, canPartnerAction, doPartnerAction, tickPartners, monthlyPartners, registerPartners });
