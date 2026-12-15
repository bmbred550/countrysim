// Congress: 20 seats that vote on bills; passed bills become laws with buffs, debuffs and value pushes.
// Classic-script style: reads and writes G by name and publishes its functions on window.
// Bills come from data/laws.js (GameData.laws). Randomness only through rnd(), only on bill days.
//
// State (G.congress): seats [{p:"D"|"R", mod:true|false}] ×20, nextBill (day), bill (the one on the floor or
// null), laws [{id, until}], propCd (days until the player can propose again), seatedFor (election number
// the seats come from), passed / failed (counts).

var CONGRESS_SEATS = 20, CONGRESS_PASS = 11, CONGRESS_MODS = 3, PROPOSE_COST = 3, PROPOSE_CD = 180;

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

function congressCount(p) { return ensureCongress().seats.filter(function (s) { return s.p === p; }).length; }
function congressMajority() { var d = congressCount("D"); return d > 10 ? "D" : d < 10 ? "R" : null; }

// Which party writes a bill: "D"/"R" for party bills, the opposition for "opp", null for bipartisan.
function billParty(law) {
  if (law.side === "opp") return otherParty(G.party);
  return law.side === "both" ? null : law.side;
}

function lawInForce(id) { return ensureCongress().laws.some(function (l) { return l.id === id; }); }

// How seat i votes before any flips: the writing party yes, the other party no. Bipartisan: all yes
// except the opposition's loyalists. A popular president (👍>55) wins one opposition moderate on their own
// party's bills; an unpopular one (👍<35) loses one of their own moderates on them.
function defaultVotes(law) {
  var c = ensureCongress(), by = billParty(law), opp = otherParty(G.party);
  var votes = c.seats.map(function (s) {
    if (!by) return !(s.p === opp && !s.mod);
    return s.p === by;
  });
  if (by === G.party) {
    var pick = function (party, want) {
      for (var i = 0; i < c.seats.length; i++)
        if (c.seats[i].p === party && c.seats[i].mod && votes[i] !== want) { votes[i] = want; return; }
    };
    if (G.approval > 55) pick(opp, true);
    else if (G.approval < 35) pick(G.party, false);
  }
  return votes;
}

// The tally with the player's flips (seat indexes) applied. Flipping n votes costs ◆n².
function flipCost(n) { return n * n; }
function billTally(law, flips) {
  var votes = defaultVotes(law);
  (flips || []).forEach(function (i) { votes[i] = !votes[i]; });
  var yes = votes.filter(Boolean).length;
  return { votes: votes, yes: yes, no: CONGRESS_SEATS - yes, pass: yes >= CONGRESS_PASS };
}

// Bills Congress can write now: not already in force; the Oversight Act only from the opposition.
function draftPool(party) {
  return (GameData.laws || []).filter(function (l) {
    if (lawInForce(l.id)) return false;
    if (party === null) return l.side === "both";
    if (l.side === "opp") return party !== G.party;
    return l.side === party;
  });
}

// Pick the next bill: majority party 2 in 3, minority 1 in 3, and 1 in 5 bipartisan.
function draftBill() {
  var c = ensureCongress(), maj = congressMajority() || G.party, r = rnd();
  var party = r < 0.2 ? null : r < 0.2 + 0.8 * 2 / 3 ? maj : otherParty(maj);
  var pool = draftPool(party);
  if (!pool.length) pool = draftPool(null).concat(draftPool("D"), draftPool("R"));
  if (!pool.length) return null;
  var law = pool[Math.floor(rnd() * pool.length)];
  return { id: law.id, by: billParty(law) || "both", day: G.day };
}

// Push one social value toward a pole: stronger if it is already there, weaker (and flipped when weak) if not.
function pushValue(v) {
  var val = valById(v.id); if (!val) return "";
  if (G.valuesUS[v.id] === v.side) { G.vStrUS[v.id] = clamp(G.vStrUS[v.id] + 0.15, 0.05, 0.92); return ""; }
  G.vStrUS[v.id] -= 0.15;
  if (G.vStrUS[v.id] < 0.12) {
    G.valuesUS[v.id] = v.side; G.vStrUS[v.id] = 0.18;
    return " ⚖️ → " + val.icon + " " + (v.side === 0 ? val.a : val.b);
  }
  return "";
}

function enactLaw(law) {
  var c = ensureCongress(), o = law.once || {};
  if (o.approval) G.approval = clamp(G.approval + o.approval, 2, 96);
  if (o.treasury) G.treasury += o.treasury;
  if (o.relation) G.relation = clamp(G.relation + o.relation, -100, 100);
  if (o.green) G.greenStock = clamp(G.greenStock + o.green, 0, 100);
  c.laws.push({ id: law.id, until: G.day + law.years * 360 });
  _lawFxCache.key = "";
  return law.value ? pushValue(law.value) : "";
}

// Resolve the bill on the floor with the player's flips. Returns the tally, or null if ◆ is short.
function congressVote(flips) {
  var c = ensureCongress(), bill = c.bill; if (!bill) return null;
  flips = flips || [];
  var cost = flipCost(flips.length);
  if (G.influence < cost) return null;
  G.influence -= cost;
  var law = lawById(bill.id), t = billTally(law, flips), note = "";
  c.bill = null;
  if (t.pass) { c.passed++; note = enactLaw(law); } else c.failed++;
  if (bill.by === G.party || bill.by === "you") G.approval = clamp(G.approval + (t.pass ? 1 : -1), 2, 96);
  news("🏛️ " + law.icon + " " + law.name + (t.pass ? " passed " : " failed ") + t.yes + "–" + t.no +
    (flips.length ? " (◆" + cost + ")" : "") + "." + note);
  return t;
}

// The player sends a bill: ◆3, once every 180 days, not the Oversight Act or a law in force.
function proposePreview(id) {
  var c = ensureCongress(), law = lawById(id);
  if (!law || law.side === "opp") return { ok: false, why: "not available" };
  if (lawInForce(id)) return { ok: false, why: "in force" };
  if (c.bill) return { ok: false, why: "a bill is on the floor" };
  if (c.propCd > 0) return { ok: false, why: "⏳ " + durStr(c.propCd) };
  var t = billTally(law, []);
  if (G.influence < PROPOSE_COST) return { ok: false, why: "◆" + PROPOSE_COST + " needed", tally: t };
  return { ok: true, why: "", tally: t, cost: PROPOSE_COST };
}

function congressPropose(id) {
  var p = proposePreview(id); if (!p.ok) return false;
  var c = ensureCongress();
  G.influence -= PROPOSE_COST; c.propCd = PROPOSE_CD;
  c.bill = { id: id, by: "you", day: G.day };
  congressFloor();
  return true;
}

// A bill reaches the floor. The vote card (screens) can replace this; without it the bill is voted as is.
function congressFloor() {
  if (typeof window.showBillVote === "function") { window.showBillVote(); return; }
  congressVote([]);
}

// Sum of the laws in force. Every number is 0 (or ×1) when no law is in force, so passive runs without laws
// replay unchanged.
var _lawFxCache = { key: "", fx: null };
function lawFx() {
  var fx = { revenue: 0, growth: 0, raw: 0, supply: 0, flow: 0, conf: 0, hc: 0, infMul: 1, impeach: 0,
    eff: { debt: 0, infra: 0, education: 0, social: 0, security: 0, energy: 0 } };
  if (!G || !G.congress || !G.congress.laws.length) return fx;
  var key = G.congress.laws.map(function (l) { return l.id; }).join(",");
  if (_lawFxCache.key === key) return _lawFxCache.fx;
  G.congress.laws.forEach(function (l) {
    var f = (lawById(l.id) || {}).fx || {};
    ["revenue", "growth", "raw", "supply", "flow", "conf", "hc", "impeach"].forEach(function (k) { if (f[k]) fx[k] += f[k]; });
    if (f.infMul) fx.infMul *= f.infMul;
    if (f.eff) for (var k in f.eff) fx.eff[k] += f.eff[k];
  });
  _lawFxCache = { key: key, fx: fx };
  return fx;
}

function tickCongress() {
  if (G.over) return;
  var c = ensureCongress();
  if (c.propCd > 0) c.propCd--;
  // laws expire
  var left = [];
  c.laws.forEach(function (l) {
    if (G.day >= l.until) { var law = lawById(l.id); news("🏛️ " + law.icon + " " + law.name + " expired."); }
    else left.push(l);
  });
  if (left.length !== c.laws.length) { c.laws = left; _lawFxCache.key = ""; }
  // re-seat after each presidential election, from that election's electoral votes
  if (G.lastResults && G.electionsHeld !== c.seatedFor) {
    c.seatedFor = G.electionsHeld;
    c.seats = makeSeats(seatsFromEV(G.lastResults.demEV));
    news("🏛️ New Congress: 🔵 " + congressCount("D") + " · 🔴 " + congressCount("R") + ".");
  }
  // a bill left on the floor (a save loaded mid-vote) comes back to the vote card
  if (c.bill && !pendingEvent) { congressFloor(); return; }
  // a new bill every 90–150 days
  if (!c.bill && G.day >= c.nextBill && !pendingEvent) {
    c.nextBill = G.day + 90 + Math.floor(rnd() * 61);
    c.bill = draftBill();
    if (c.bill) congressFloor();
  }
}

function registerCongress(clock) { clock.onDay("congress", tickCongress); }

Object.assign(window, { CONGRESS_SEATS, CONGRESS_PASS, PROPOSE_COST, lawById, makeSeats, seatsFromEV, ensureCongress,
  congressCount, congressMajority, billParty, lawInForce, defaultVotes, flipCost, billTally, draftPool, draftBill,
  pushValue, enactLaw, congressVote, proposePreview, congressPropose, congressFloor, lawFx, tickCongress, registerCongress });
