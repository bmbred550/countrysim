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
  if (HN().values[v.id] === v.side) { HN().vStr[v.id] = clamp(HN().vStr[v.id] + 0.15, 0.05, 0.92); return ""; }
  HN().vStr[v.id] -= 0.15;
  if (HN().vStr[v.id] < 0.12) {
    HN().values[v.id] = v.side; HN().vStr[v.id] = 0.18;
    return " ⚖️ → " + val.icon + " " + (v.side === 0 ? val.a : val.b);
  }
  return "";
}

function enactLaw(law) {
  var c = ensureCongress(), o = law.once || {};
  if (o.approval) G.approval = clamp(G.approval + o.approval, 2, 96);
  if (o.treasury) G.treasury += o.treasury;
  if (o.relation) G.relations[HF_PAIR] = clamp(G.relations[HF_PAIR] + o.relation, -100, 100);
  if (o.green) G.greenStock = clamp(G.greenStock + o.green, 0, 100);
  c.laws.push({ id: law.id, until: G.day + law.years * 360 });
  _lawFxCache.key = "";
  var note = law.value ? pushValue(law.value) : "";
  return note + lawMinNote(law, catById, sectorMin);
}

// " · 🛡️ min now 16%": what a law in force does to budget minimums, for the news line when it passes.
// Shared by every legislature: cat(id) gives the sector, minNow(id) its minimum with the law counted.
function lawMinNote(law, cat, minNow) {
  cat = cat || budgetSector; minNow = minNow || budgetMin; // default: the played engine's sectors (src/systems/sectors.js)
  var m = (law.fx || {}).min || law.min, out = ""; // laws: fx.min · China policies: min
  if (m) for (var id in m) { var c = cat(id); if (c) out += " · " + c.icon + " " + c.name + " min now " + minNow(id) + "%"; }
  return out;
}

// ===== Debate: every bill is debated for 30 days, then voted by itself =====
// bill: {id, by, day, voteDay, nextDrift, lean[20], base[20], lobbied[20], lobbyN, want}
// lean per seat: +2 firm yes · +1 leaning yes · 0 undecided · −1 leaning no · −2 firm no.
var DEBATE_DAYS = 30, DRIFT_EVERY = 10;

function startDebate(bill) {
  var c = ensureCongress(), law = lawById(bill.id), v = defaultVotes(law);
  bill.voteDay = G.day + DEBATE_DAYS; bill.nextDrift = G.day + DRIFT_EVERY;
  bill.base = v.map(function (y) { return y ? 1 : -1; });
  bill.lean = v.map(function (y, i) { return (y ? 1 : -1) * (c.seats[i].mod ? 1 : 2); });
  bill.lobbied = v.map(function () { return 0; }); bill.lobbyN = 0;
  if (bill.want == null) bill.want = (bill.by === "you" || bill.by === G.party || bill.by === "both") ? 1 : -1;
  c.bill = bill;
  var t = debateTally(bill);
  news("🏛️ " + law.icon + " " + law.name + " introduced — now " + t.yes + "–" + t.no + (t.und ? " (" + t.und + " ?)" : "") +
    ", vote in " + DEBATE_DAYS + "d.");
  if (typeof window.showBillIntro === "function") window.showBillIntro();
}

function debateTally(bill) {
  var yes = 0, no = 0, und = 0;
  bill.lean.forEach(function (l) { if (l > 0) yes++; else if (l < 0) no++; else und++; });
  return { yes: yes, no: no, und: und, pass: yes >= CONGRESS_PASS };
}

// The next lobby on this bill costs ◆(2n+1), so n lobbies cost ◆n² in total.
function lobbyCost(bill) { return flipCost(bill.lobbyN + 1) - flipCost(bill.lobbyN); }

// Lobby seat i toward dir (+1 yes / −1 no, default the bill's `want`): the member becomes firm on that side.
function lobbyMember(i, dir) {
  var c = ensureCongress(), bill = c.bill; if (!bill || !bill.lean) return false;
  dir = dir || bill.want;
  if (bill.lean[i] === 2 * dir) return false;
  var cost = lobbyCost(bill);
  if (G.influence < cost) return false;
  G.influence -= cost; bill.lobbyN++;
  bill.lean[i] = 2 * dir; bill.lobbied[i] = dir;
  return true;
}

// Every 10 days: moderates drift with your approval; lobbied members working against their party line can slip.
function driftBill(bill) {
  var c = ensureCongress(), moved = 0;
  var byPres = bill.by === "you" || bill.by === G.party, byOpp = bill.by !== "both" && !byPres;
  var appeal = byPres ? (G.approval - 50) / 150 : byOpp ? (50 - G.approval) / 150 : (G.approval - 50) / 300;
  c.seats.forEach(function (s, i) {
    var l = bill.lean[i];
    if (bill.lobbied[i] && bill.lobbied[i] !== bill.base[i]) {
      if (rnd() < (s.mod ? 0.10 : 0.25)) { bill.lean[i] = l + bill.base[i]; moved++; }
    } else if (s.mod && !bill.lobbied[i]) {
      var up = clamp(0.2 + appeal, 0.05, 0.4), down = clamp(0.2 - appeal, 0.05, 0.4), r = rnd();
      if (r < up && l < 1) { bill.lean[i] = l + 1; moved++; }
      else if (r >= up && r < up + down && l > -1) { bill.lean[i] = l - 1; moved++; }
    }
  });
  if (moved) {
    var law = lawById(bill.id), t = debateTally(bill);
    news("🏛️ " + moved + " member" + (moved > 1 ? "s" : "") + " wavered on " + law.name + " — now " + t.yes + "–" + t.no +
      (t.und ? " (" + t.und + " ?)" : "") + ".");
  }
  return moved;
}

// Vote day: leaning and firm members vote their way; each undecided member is a coin flip.
function resolveBill() {
  var c = ensureCongress(), bill = c.bill; if (!bill) return null;
  var law = lawById(bill.id), yes = 0, note = "";
  bill.lean.forEach(function (l) { if (l > 0 || (l === 0 && rnd() < 0.5)) yes++; });
  var t = { yes: yes, no: CONGRESS_SEATS - yes, pass: yes >= CONGRESS_PASS };
  c.bill = null;
  if (t.pass) { c.passed++; note = enactLaw(law); } else c.failed++;
  if (bill.by === G.party || bill.by === "you") G.approval = clamp(G.approval + (t.pass ? 1 : -1), 2, 96);
  var msg = "🏛️ " + law.icon + " " + law.name + (t.pass ? " passed " : " failed ") + t.yes + "–" + t.no;
  news(msg + "." + note);
  if (typeof toast === "function" && typeof document !== "undefined") toast(msg + (t.pass ? lawMinNote(law, catById, sectorMin) : ""));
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
  startDebate({ id: id, by: "you", day: G.day, want: 1 });
  return true;
}

// Sum of the laws in force. Every number is 0 (or ×1) when no law is in force, so passive runs without laws
// replay unchanged.
var _lawFxCache = { key: "", fx: null };
function lawFx() {
  var fx = { revenue: 0, growth: 0, raw: 0, supply: 0, flow: 0, conf: 0, hc: 0, infMul: 1, impeach: 0,
    eff: { debt: 0, infra: 0, education: 0, social: 0, security: 0, energy: 0 }, min: {} };
  if (!G || !G.congress || !G.congress.laws.length) return fx;
  var key = G.congress.laws.map(function (l) { return l.id; }).join(",");
  if (_lawFxCache.key === key) return _lawFxCache.fx;
  G.congress.laws.forEach(function (l) {
    var f = (lawById(l.id) || {}).fx || {};
    ["revenue", "growth", "raw", "supply", "flow", "conf", "hc", "impeach"].forEach(function (k) { if (f[k]) fx[k] += f[k]; });
    if (f.infMul) fx.infMul *= f.infMul;
    if (f.eff) for (var k in f.eff) fx.eff[k] += f.eff[k];
    if (f.min) for (k in f.min) fx.min[k] = (fx.min[k] || 0) + f.min[k]; // budget minimum % points (sectorMin)
  });
  _lawFxCache = { key: key, fx: fx };
  return fx;
}

function tickCongress() {
  if (G.over) return;
  var c = ensureCongress();
  if (c.propCd > 0) c.propCd--;
  // laws expire
  var left = [], gone = [];
  c.laws.forEach(function (l) { if (G.day >= l.until) gone.push(lawById(l.id)); else left.push(l); });
  if (gone.length) {
    c.laws = left; _lawFxCache.key = "";
    gone.forEach(function (law) { news("🏛️ " + law.icon + " " + law.name + " expired." + lawMinNote(law, catById, sectorMin).replace(/ now /g, " back to ")); });
  }
  // re-seat after each presidential election, from that election's electoral votes
  if (G.lastResults && G.electionsHeld !== c.seatedFor) {
    c.seatedFor = G.electionsHeld;
    c.seats = makeSeats(seatsFromEV(G.lastResults.demEV));
    news("🏛️ New Congress: 🔵 " + congressCount("D") + " · 🔴 " + congressCount("R") + ".");
  }
  // the bill on the floor: drift every 10 days, vote on day 30 (a bill from an older save starts its debate now)
  if (c.bill) {
    if (!c.bill.lean) { startDebate(c.bill); return; }
    if (G.day >= c.bill.nextDrift) { driftBill(c.bill); c.bill.nextDrift += DRIFT_EVERY; }
    if (G.day >= c.bill.voteDay) resolveBill();
    return;
  }
  // a new bill every 90–150 days (counted from the last vote)
  if (G.day >= c.nextBill && !pendingEvent) {
    c.nextBill = G.day + DEBATE_DAYS + 90 + Math.floor(rnd() * 61);
    var bill = draftBill();
    if (bill) startDebate(bill);
  }
}

function registerCongress(clock) { clock.onDay("congress", tickCongress); }

Object.assign(window, { DEBATE_DAYS, CONGRESS_SEATS, CONGRESS_PASS, PROPOSE_COST, lawById, makeSeats, seatsFromEV, ensureCongress,
  congressCount, congressMajority, billParty, lawInForce, defaultVotes, flipCost, billTally, draftPool, draftBill,
  pushValue, enactLaw, lawMinNote, startDebate, debateTally, lobbyCost, lobbyMember, driftBill, resolveBill, proposePreview, congressPropose, lawFx, tickCongress, registerCongress });
