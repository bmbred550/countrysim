// Taiwan's Legislative Yuan (Taiwan game only): 20 seats that debate and vote on bills. The rules are the shared
// legislature (src/systems/legislature.js), the same as the US Congress; this file describes Taiwan's chamber
// (TW_YUAN below) and keeps the tp* names the screens and tests use. Bills from data/tw-laws.js (GameData.twLaws). Classic-script
// style: reads and writes G by name and publishes its functions on window. Randomness only through rnd(), only
// in a Taiwan game.
//
// State (the played country's record: myNation().legislature, created on first use, so older Taiwan saves get one on load): seats [{p:"green"|"blue",
// mod}] ×20, nextBill (day), bill (the one being debated or null), laws [{id, until}], propCd (days until the
// player can propose again), passed / failed (counts).
// Bill: {id, by: "you"|"both"|party id, day, voteDay, nextDrift, lean[20], base[20], lobbied[20], lobbyN, want}
// lean per seat: +2 firm yes · +1 leaning yes · 0 undecided · −1 leaning no · −2 firm no.

var TPL_SEATS = LEG_SEATS, TPL_PASS = LEG_PASS, TPL_MODS = LEG_MODS, TPL_PROPOSE_COST = LEG_PROPOSE_COST, TPL_PROPOSE_CD = LEG_PROPOSE_CD, TPL_DEBATE = LEG_DEBATE, TPL_DRIFT = LEG_DRIFT;

function tpLaws() { return window.GameData.twLaws || []; }
function tpLawById(id) { return tpLaws().filter(function (l) { return l.id === id; })[0]; }
function tpOtherParty(p) { return p === "green" ? "blue" : "green"; }

// Seats for a given number of the player's party: theirs first (loyal, then moderates), then the other party
// (moderates, then loyal), so the screen draws a half-circle from your side to theirs.
function tpMakeSeats(mine) {
  var seats = [], me = G.party, other = tpOtherParty(me), theirs = TPL_SEATS - mine, i;
  for (i = 0; i < mine; i++) seats.push({ p: me, mod: i >= mine - TPL_MODS });
  for (i = 0; i < theirs; i++) seats.push({ p: other, mod: i < TPL_MODS });
  return seats;
}
// Seats from the national vote share of your party: 20 × share, 6–14 a party.
function tpSeatsFromShare(share) { return clamp(Math.round(TPL_SEATS * share / 100), 6, 14); }

function tpLeg() {
  var me = myNation();
  if (me.legislature) return me.legislature;
  me.legislature = { seats: tpMakeSeats(tpSeatsFromShare(tpNationalShare())), nextBill: G.day + 120, bill: null, laws: [], propCd: 0, passed: 0, failed: 0 };
  return me.legislature;
}
function tpLegBill() { return G && G.mode === "tw" && myNation().legislature ? myNation().legislature.bill : null; }
function tpLegCount(p) { return legCount(TW_YUAN, p); }
function tpLegMajority() { return legMajority(TW_YUAN); }
function tpLawInForce(id) { return legLawInForce(TW_YUAN, id); }
function tpBillParty(law) { return legBillParty(TW_YUAN, law); }

// Re-seat on election day (the legislature and the president are elected together), from that vote.
function tpLegReseat(share) {
  var c = tpLeg(); c.seats = tpMakeSeats(tpSeatsFromShare(share));
  news("🏛️ New Legislative Yuan: " + tpLegLabel(G.party) + " " + tpLegCount(G.party) + " · " + tpLegLabel(tpOtherParty(G.party)) + " " + tpLegCount(tpOtherParty(G.party)) + ".");
}
function tpLegLabel(p) { var x = TP().parties.filter(function (q) { return q.id === p; })[0]; return x ? x.icon : p; }

// A law that sets a minimum for a sector with none today (Defence after demilitarising) is not drafted.
function tpLawUsable(l) {
  var m = (l.fx || {}).min; if (!m) return true;
  for (var id in m) if (tpSectorExempt(id)) return false;
  return true;
}

// Taiwan's chamber for the shared legislature (field meanings: top of src/systems/legislature.js).
var TW_YUAN = {
  state: function () { return tpLeg(); },
  laws: function () { return tpLaws(); },
  parties: ["green", "blue"],
  other: function (p) { return tpOtherParty(p); },
  approval: [5, 95],
  tieHalf: true,
  usable: function (law) { return tpLawUsable(law); },
  unusableWhy: "no army to fund",
  busyWhy: "a bill is being debated",
  once: function (law) {
    var o = law.once || {};
    if (o.approval) G.approval = clamp(G.approval + o.approval, 5, 95);
    if (o.treasury) G.treasury += o.treasury;
    if (o.us) relSet("us", clamp(relOf("us") + o.us, -100, 100));
    if (o.cn) relSet("cn", clamp(relOf("cn") + o.cn, -100, 100));
    if (o.wish) taiwanShift(o.wish);
    if (o.chips) G.chips = clamp(G.chips + o.chips, 0, 100);
  },
  after: function (law) { return lawMinNote(law); },
  lawsChanged: function () { if (G.taiwan) G.taiwan.actual = twActualNow(G.taiwan); },
  minNote: function (law) { return lawMinNote(law); },
  intro: " introduced in the Legislative Yuan",
  member: "legislator",
  showIntro: function (bill) { if (bill.by !== "you" && typeof window.tpShowBillIntro === "function") window.tpShowBillIntro(); },
  resolved: function (msg, note) { toast(msg + note); },
  short: function (why) { toast(why); },
};

function tpDefaultVotes(law) { return legDefaultVotes(TW_YUAN, law); }
function tpBillTally(law) { var t = legBillTally(TW_YUAN, law, []); return { yes: t.yes, no: t.no, pass: t.pass }; }
function tpDraftPool(party) { return legDraftPool(TW_YUAN, party); }
function tpDraftBill() { return legDraftBill(TW_YUAN); }
function tpEnactLaw(law) { return legEnact(TW_YUAN, law); }

// Sum of the laws in force; all zero (×1) when none is in force.
function emptyTpLawFx() { return { growth: 0, infl: 0, revenue: 0, usMo: 0, cnMo: 0, polAut: 0, econAut: 0, mainland: 1, infMul: 1, min: {} }; }
function tpLawFx() {
  if (!G || G.mode !== "tw" || !myNation().legislature) return emptyTpLawFx();
  return legLawFx(TW_YUAN, emptyTpLawFx, ["mainland", "infMul"]);
}

// ---------- debate, proposing (shared rules) ----------
function tpStartDebate(bill) { return legStartDebate(TW_YUAN, bill); }
function tpDebateTally(bill) { return legDebateTally(bill); }
function tpLobbyCost(bill) { return legLobbyCost(bill); }
function tpLobby(i, dir) { return legLobby(TW_YUAN, i, dir); }
function tpDriftBill(bill) { return legDriftBill(TW_YUAN, bill); }
function tpResolveBill() { return legResolveBill(TW_YUAN); }
function tpProposePreview(id) { return legProposePreview(TW_YUAN, id); }
function tpPropose(id) { return legPropose(TW_YUAN, id); }

// ---------- the day ----------
function tpTickLeg() {
  if (G.over || G.mode !== "tw") return;
  legTick(TW_YUAN);
}

Object.assign(window, { TW_YUAN, TPL_SEATS, TPL_PASS, TPL_PROPOSE_COST, TPL_DEBATE, tpLaws, tpLawById, tpOtherParty, tpMakeSeats, tpSeatsFromShare,
  tpLeg, tpLegBill, tpLegCount, tpLegMajority, tpLawInForce, tpBillParty, tpLegReseat, tpLegLabel, tpDefaultVotes, tpBillTally, tpDraftPool,
  tpLawUsable, tpDraftBill, tpEnactLaw, tpLawFx, tpStartDebate, tpDebateTally, tpLobbyCost, tpLobby, tpDriftBill, tpResolveBill, tpProposePreview,
  tpPropose, tpTickLeg });
