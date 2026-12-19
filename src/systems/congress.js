// Congress: 20 seats that vote on bills; passed bills become laws with buffs, debuffs and value pushes.
// The rules (debate, lobbying, votes, laws in force) are the shared legislature in src/systems/legislature.js;
// this file describes the US chamber (CONGRESS below) and keeps the US names the screens and tests use.
// Classic-script style: reads and writes G by name and publishes its functions on window.
// Bills come from data/laws.js (GameData.laws). Randomness only through rnd(), only on bill days.
//
// State (G.congress): seats [{p:"D"|"R", mod:true|false}] ×20, nextBill (day), bill (the one on the floor or
// null), laws [{id, until}], propCd (days until the player can propose again), seatedFor (election number
// the seats come from), passed / failed (counts).

var CONGRESS_SEATS = LEG_SEATS, CONGRESS_PASS = LEG_PASS, CONGRESS_MODS = LEG_MODS, PROPOSE_COST = LEG_PROPOSE_COST, PROPOSE_CD = LEG_PROPOSE_CD;

function lawById(id) { return (GameData.laws || []).filter(function (l) { return l.id === id; })[0]; }

// Seats for a given number of Democratic seats: loyalists, then moderates, each party in a block
// (D loyal · D moderate · R moderate · R loyal), so the screen can draw a half-circle left to right.
function makeSeats(dSeats) {
  var seats = [], rSeats = CONGRESS_SEATS - dSeats, i;
  for (i = 0; i < dSeats; i++) seats.push({ p: "D", mod: i >= dSeats - CONGRESS_MODS });
  for (i = 0; i < rSeats; i++) seats.push({ p: "R", mod: i < CONGRESS_MODS });
  return seats;
}

// Seat split from an electoral-vote share: 20 × Democratic EV share, 6–14 seats a party.
function seatsFromEV(demEV) {
  return clamp(Math.round(CONGRESS_SEATS * demEV / TOTAL_EV), 6, 14);
}

function ensureCongress() {
  if (G.congress) return G.congress;
  var demEV = 0;
  evProjection("selfOwn").rows.forEach(function (r) { if (r.demMargin >= 0) demEV += r.st.ev; });
  G.congress = { seats: makeSeats(seatsFromEV(demEV)), nextBill: G.day + 120, bill: null, laws: [],
    propCd: 0, seatedFor: G.electionsHeld, passed: 0, failed: 0 };
  return G.congress;
}


// The US chamber for the shared legislature (field meanings: top of src/systems/legislature.js).
var CONGRESS = {
  state: function () { return ensureCongress(); },
  laws: function () { return GameData.laws || []; },
  parties: ["D", "R"],
  other: function (p) { return otherParty(p); },
  approval: [2, 96],
  tieHalf: false,
  once: function (law) {
    var o = law.once || {};
    if (o.approval) G.approval = clamp(G.approval + o.approval, 2, 96);
    if (o.treasury) G.treasury += o.treasury;
    if (o.relation) G.relations[HF_PAIR] = clamp(G.relations[HF_PAIR] + o.relation, -100, 100);
    if (o.green) G.greenStock = clamp(G.greenStock + o.green, 0, 100);
  },
  after: function (law) {
    var note = law.value ? pushValue(law.value) : "";
    return note + lawMinNote(law, catById, sectorMin);
  },
  lawsChanged: function () { _lawFxCache.key = ""; },
  minNote: function (law) { return lawMinNote(law, catById, sectorMin); },
  intro: " introduced",
  member: "member",
  showIntro: function () { if (typeof window.showBillIntro === "function") window.showBillIntro(); },
  resolved: function (msg, note, law, pass) {
    if (typeof toast === "function" && typeof document !== "undefined") toast(msg + (pass ? lawMinNote(law, catById, sectorMin) : ""));
  },
  // re-seat after each presidential election, from that election's electoral votes; a bill from an older
  // save starts its debate now
  beforeDay: function (c) {
    if (G.lastResults && G.electionsHeld !== c.seatedFor) {
      c.seatedFor = G.electionsHeld;
      c.seats = makeSeats(seatsFromEV(G.lastResults.demEV));
      news("🏛️ New Congress: 🔵 " + congressCount("D") + " · 🔴 " + congressCount("R") + ".");
    }
    if (c.bill && !c.bill.lean) { legStartDebate(CONGRESS, c.bill); return true; }
    return false;
  },
};

function congressCount(p) { return legCount(CONGRESS, p); }
function congressMajority() { return legMajority(CONGRESS); }
function billParty(law) { return legBillParty(CONGRESS, law); }
function lawInForce(id) { return legLawInForce(CONGRESS, id); }
function defaultVotes(law) { return legDefaultVotes(CONGRESS, law); }
function flipCost(n) { return legFlipCost(n); }
function billTally(law, flips) { return legBillTally(CONGRESS, law, flips); }
function draftPool(party) { return legDraftPool(CONGRESS, party); }
function draftBill() { return legDraftBill(CONGRESS); }

// Push one social value toward a pole: stronger if it is already there, weaker (and flipped when weak) if not.
function pushValue(v) {
  var val = valById(v.id); if (!val) return "";
  if (HN().values[v.id] === v.side) { HN().vStr[v.id] = clamp(HN().vStr[v.id] + 0.15, 0.05, 0.92); return ""; }
  HN().vStr[v.id] -= 0.15;
  if (HN().vStr[v.id] < 0.12) {
    HN().values[v.id] = v.side; HN().vStr[v.id] = 0.18;
    return " ⚖️ → " + val.icon + " " + (v.side === 0 ? val.a : val.b);
  }
  return "";
}

function enactLaw(law) { return legEnact(CONGRESS, law); }

// " · 🛡️ min now 16%": what a law in force does to budget minimums, for the news line when it passes.
// Shared by every legislature: cat(id) gives the sector, minNow(id) its minimum with the law counted.
function lawMinNote(law, cat, minNow) {
  cat = cat || budgetSector; minNow = minNow || budgetMin; // default: the played engine's sectors (src/systems/sectors.js)
  var m = (law.fx || {}).min || law.min, out = ""; // laws: fx.min · China policies: min
  if (m) for (var id in m) { var c = cat(id); if (c) out += " · " + c.icon + " " + c.name + " min now " + minNow(id) + "%"; }
  return out;
}

// ===== Debate: every bill is debated for 30 days, then voted by itself (shared rules) =====
var DEBATE_DAYS = LEG_DEBATE, DRIFT_EVERY = LEG_DRIFT;
function startDebate(bill) { return legStartDebate(CONGRESS, bill); }
function debateTally(bill) { return legDebateTally(bill); }
function lobbyCost(bill) { return legLobbyCost(bill); }
function lobbyMember(i, dir) { return legLobby(CONGRESS, i, dir); }
function driftBill(bill) { return legDriftBill(CONGRESS, bill); }
function resolveBill() { return legResolveBill(CONGRESS); }
function proposePreview(id) { return legProposePreview(CONGRESS, id); }
function congressPropose(id) { return legPropose(CONGRESS, id); }

// Sum of the laws in force (cached by the list of laws). Every number is 0 (or ×1) when no law is in force, so
// passive runs without laws replay unchanged.
var _lawFxCache = { key: "", fx: null };
function emptyLawFx() {
  return { revenue: 0, growth: 0, raw: 0, supply: 0, flow: 0, conf: 0, hc: 0, infMul: 1, impeach: 0,
    eff: { debt: 0, infra: 0, education: 0, social: 0, security: 0, energy: 0 }, min: {} };
}
function lawFx() {
  if (!G || !G.congress || !G.congress.laws.length) return emptyLawFx();
  var key = G.congress.laws.map(function (l) { return l.id; }).join(",");
  if (_lawFxCache.key === key) return _lawFxCache.fx;
  _lawFxCache = { key: key, fx: legLawFx(CONGRESS, emptyLawFx, ["infMul"]) };
  return _lawFxCache.fx;
}

function tickCongress() {
  if (G.over) return;
  legTick(CONGRESS);
}

function registerCongress(clock) { clock.onDay("congress", tickCongress); }

Object.assign(window, { CONGRESS, DEBATE_DAYS, CONGRESS_SEATS, CONGRESS_PASS, PROPOSE_COST, lawById, makeSeats, seatsFromEV, ensureCongress,
  congressCount, congressMajority, billParty, lawInForce, defaultVotes, flipCost, billTally, draftPool, draftBill,
  pushValue, enactLaw, lawMinNote, startDebate, debateTally, lobbyCost, lobbyMember, driftBill, resolveBill, proposePreview, congressPropose, lawFx, tickCongress, registerCongress });
