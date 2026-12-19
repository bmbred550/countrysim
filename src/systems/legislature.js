// One legislature for every country (world plan, stage 5e): seats, bills, debate, lobbying, votes and laws in
// force. A country's chamber is a small description (see congress.js for the US Congress, tw-legislature.js
// for Taiwan's Legislative Yuan): where its state lives, its bills, its two parties, and the few things that
// differ (what a law does the day it passes, how the news is worded). Everything else is written once here,
// so a new country with a legislature needs a chamber description and a list of bills, not new rules.
// Classic-script style: reads and writes G by name and publishes its functions on window. Randomness only
// through rnd(), in the same order as before, so recorded games replay unchanged.
//
// State (chamber.state()): seats [{p, mod}] ×20, nextBill (day), bill (the one being debated or null),
// laws [{id, until}], propCd (days until the player can propose again), passed / failed (counts).
// Bill: {id, by: "you"|"both"|party id, day, voteDay, nextDrift, lean[20], base[20], lobbied[20], lobbyN, want}
// lean per seat: +2 firm yes · +1 leaning yes · 0 undecided · −1 leaning no · −2 firm no.
//
// Chamber description (C):
//   state()            the state above, created on first use
//   laws()             the bills this chamber can pass (data)
//   parties            [a, b], the two parties; other(p) gives the other one
//   approval           [lo, hi] clamp for approval changes
//   tieHalf            true: in a 10–10 split either side writes bills alike (else the player's side counts as majority)
//   usable(law)        optional: false for a bill that cannot be drafted now
//   once(law)          what a law does the day it passes (before it is in force)
//   after(law)         after it is in force; returns the news note
//   lawsChanged()      optional: laws came or went (caches, derived numbers)
//   intro              words after the bill name: " introduced" / " introduced in the Legislative Yuan"
//   member             "member" / "legislator"
//   showIntro(bill)    optional: open the bill card
//   resolved(msg, note, law, pass)   optional: the toast on vote day
//   short(why)         optional: tell the player why lobbying or proposing failed
//   beforeDay(c)       optional: return true to skip the rest of the day (re-seating, old saves…)

var LEG_SEATS = 20, LEG_PASS = 11, LEG_MODS = 3, LEG_PROPOSE_COST = 3, LEG_PROPOSE_CD = 180, LEG_DEBATE = 30, LEG_DRIFT = 10;

function legLawById(C, id) { return C.laws().filter(function (l) { return l.id === id; })[0]; }
function legCount(C, p) { return C.state().seats.filter(function (s) { return s.p === p; }).length; }
function legMajority(C) { var m = legCount(C, G.party); return m > 10 ? G.party : m < 10 ? C.other(G.party) : null; }
function legLawInForce(C, id) { return C.state().laws.some(function (l) { return l.id === id; }); }
// Which party writes a bill: a party id, the opposition for "opp", null for bipartisan.
function legBillParty(C, law) { return law.side === "opp" ? C.other(G.party) : law.side === "both" ? null : law.side; }

// How each seat leans before any lobbying: the writing party yes, the other no; bipartisan: all yes except the
// opposition's loyalists. 👍 > 55 wins one opposition moderate on the player's party's bills; 👍 < 35 loses one of theirs.
function legDefaultVotes(C, law) {
  var c = C.state(), by = legBillParty(C, law), opp = C.other(G.party);
  var votes = c.seats.map(function (s) { return by ? s.p === by : !(s.p === opp && !s.mod); });
  if (by === G.party) {
    var pick = function (party, want) {
      for (var i = 0; i < c.seats.length; i++) if (c.seats[i].p === party && c.seats[i].mod && votes[i] !== want) { votes[i] = want; return; }
    };
    if (G.approval > 55) pick(opp, true); else if (G.approval < 35) pick(G.party, false);
  }
  return votes;
}
// Flipping (lobbying) n members costs ◆n² in total.
function legFlipCost(n) { return n * n; }
function legBillTally(C, law, flips) {
  var votes = legDefaultVotes(C, law);
  (flips || []).forEach(function (i) { votes[i] = !votes[i]; });
  var yes = votes.filter(Boolean).length;
  return { votes: votes, yes: yes, no: LEG_SEATS - yes, pass: yes >= LEG_PASS };
}

// Bills the chamber can write now: not in force, usable; "opp" bills only from the opposition.
function legDraftPool(C, party) {
  return C.laws().filter(function (l) {
    if (legLawInForce(C, l.id) || (C.usable && !C.usable(l))) return false;
    if (party === null) return l.side === "both";
    if (l.side === "opp") return party !== G.party;
    return l.side === party;
  });
}
// The majority writes 2 in 3 bills, the minority 1 in 3; 1 in 5 is bipartisan.
function legDraftBill(C) {
  var maj = legMajority(C), cut = maj || !C.tieHalf ? 2 / 3 : 1 / 2, r = rnd();
  if (!maj) maj = G.party;
  var party = r < 0.2 ? null : r < 0.2 + 0.8 * cut ? maj : C.other(maj);
  var pool = legDraftPool(C, party);
  if (!pool.length) pool = legDraftPool(C, null).concat(legDraftPool(C, C.parties[0]), legDraftPool(C, C.parties[1]));
  if (!pool.length) return null;
  var law = pool[Math.floor(rnd() * pool.length)];
  return { id: law.id, by: legBillParty(C, law) || "both", day: G.day };
}

function legEnact(C, law) {
  var c = C.state();
  C.once(law);
  c.laws.push({ id: law.id, until: G.day + law.years * 360 });
  if (C.lawsChanged) C.lawsChanged();
  return C.after(law);
}

// ---------- debate: 30 days, then a vote ----------
function legStartDebate(C, bill) {
  var c = C.state(), law = legLawById(C, bill.id), v = legDefaultVotes(C, law);
  bill.voteDay = G.day + LEG_DEBATE; bill.nextDrift = G.day + LEG_DRIFT;
  bill.base = v.map(function (y) { return y ? 1 : -1; });
  bill.lean = v.map(function (y, i) { return (y ? 1 : -1) * (c.seats[i].mod ? 1 : 2); });
  bill.lobbied = v.map(function () { return 0; }); bill.lobbyN = 0;
  if (bill.want == null) bill.want = (bill.by === "you" || bill.by === G.party || bill.by === "both") ? 1 : -1;
  c.bill = bill;
  var t = legDebateTally(bill);
  news("🏛️ " + law.icon + " " + law.name + C.intro + " — now " + t.yes + "–" + t.no + (t.und ? " (" + t.und + " ?)" : "") +
    ", vote in " + LEG_DEBATE + "d.");
  if (C.showIntro) C.showIntro(bill);
}
function legDebateTally(bill) {
  var yes = 0, no = 0, und = 0;
  bill.lean.forEach(function (l) { if (l > 0) yes++; else if (l < 0) no++; else und++; });
  return { yes: yes, no: no, und: und, pass: yes >= LEG_PASS };
}
// The next lobby on this bill costs ◆(2n+1), so n lobbies cost ◆n² in total.
function legLobbyCost(bill) { return legFlipCost(bill.lobbyN + 1) - legFlipCost(bill.lobbyN); }
// Lobby seat i toward dir (+1 yes / −1 no, default the bill's `want`): the member becomes firm on that side.
function legLobby(C, i, dir) {
  var bill = C.state().bill; if (!bill || !bill.lean) return false;
  dir = dir || bill.want;
  if (bill.lean[i] === 2 * dir) return false;
  var cost = legLobbyCost(bill);
  if (G.influence < cost) { if (C.short) C.short("Need ◆" + cost); return false; }
  G.influence -= cost; bill.lobbyN++;
  bill.lean[i] = 2 * dir; bill.lobbied[i] = dir;
  return true;
}
// Every 10 days: moderates drift with your approval; lobbied members working against their party can slip back.
function legDriftBill(C, bill) {
  var c = C.state(), moved = 0;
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
    var law = legLawById(C, bill.id), t = legDebateTally(bill);
    news("🏛️ " + moved + " " + C.member + (moved > 1 ? "s" : "") + " wavered on " + law.name + " — now " + t.yes + "–" + t.no +
      (t.und ? " (" + t.und + " ?)" : "") + ".");
  }
  return moved;
}
// Vote day: leaning and firm members vote their way; each undecided member is a coin flip.
function legResolveBill(C) {
  var c = C.state(), bill = c.bill; if (!bill) return null;
  var law = legLawById(C, bill.id), yes = 0, note = "";
  bill.lean.forEach(function (l) { if (l > 0 || (l === 0 && rnd() < 0.5)) yes++; });
  var t = { yes: yes, no: LEG_SEATS - yes, pass: yes >= LEG_PASS };
  c.bill = null;
  if (t.pass) { c.passed++; note = legEnact(C, law); } else c.failed++;
  if (bill.by === G.party || bill.by === "you") G.approval = clamp(G.approval + (t.pass ? 1 : -1), C.approval[0], C.approval[1]);
  var msg = "🏛️ " + law.icon + " " + law.name + (t.pass ? " passed " : " failed ") + t.yes + "–" + t.no;
  news(msg + "." + note);
  if (C.resolved) C.resolved(msg, note, law, t.pass);
  return t;
}

// ---------- the player proposes a bill: ◆3, once every 180 days ----------
function legProposePreview(C, id) {
  var c = C.state(), law = legLawById(C, id);
  if (!law || law.side === "opp") return { ok: false, why: "not available" };
  if (legLawInForce(C, id)) return { ok: false, why: "in force" };
  if (C.usable && !C.usable(law)) return { ok: false, why: C.unusableWhy || "not available" };
  if (c.bill) return { ok: false, why: C.busyWhy || "a bill is on the floor" };
  if (c.propCd > 0) return { ok: false, why: "⏳ " + durStr(c.propCd) };
  var t = legBillTally(C, law, []);
  if (G.influence < LEG_PROPOSE_COST) return { ok: false, why: "◆" + LEG_PROPOSE_COST + " needed", tally: t };
  return { ok: true, why: "", tally: t, cost: LEG_PROPOSE_COST };
}
function legPropose(C, id) {
  var p = legProposePreview(C, id); if (!p.ok) { if (C.short) C.short(p.why); return false; }
  G.influence -= LEG_PROPOSE_COST; C.state().propCd = LEG_PROPOSE_CD;
  legStartDebate(C, { id: id, by: "you", day: G.day, want: 1 });
  return true;
}

// Sum of the laws in force: adds numbers, multiplies the keys listed in `mul`, adds eff / min objects.
// fx starts as empty() (all 0 / ×1), so a game with no law in force replays unchanged.
function legLawFx(C, empty, mul) {
  var fx = empty();
  C.state().laws.forEach(function (l) {
    var f = (legLawById(C, l.id) || {}).fx || {};
    for (var k in fx) {
      if (f[k] == null || typeof fx[k] === "object") continue;
      if (mul.indexOf(k) >= 0) fx[k] *= f[k]; else fx[k] += f[k];
    }
    if (f.eff && fx.eff) for (var e in f.eff) fx.eff[e] += f.eff[e];
    if (f.min) for (var m in f.min) fx.min[m] = (fx.min[m] || 0) + f.min[m]; // budget minimum % points (budgetMin)
  });
  return fx;
}

// ---------- the day ----------
function legTick(C) {
  var c = C.state();
  if (c.propCd > 0) c.propCd--;
  // laws expire
  var left = [], gone = [];
  c.laws.forEach(function (l) { if (G.day >= l.until) gone.push(legLawById(C, l.id)); else left.push(l); });
  if (gone.length) {
    c.laws = left;
    if (C.lawsChanged) C.lawsChanged();
    gone.forEach(function (law) { news("🏛️ " + law.icon + " " + law.name + " expired." + C.minNote(law).replace(/ now /g, " back to ")); });
  }
  if (C.beforeDay && C.beforeDay(c)) return;
  // the bill being debated: drift every 10 days, vote on day 30
  if (c.bill) {
    if (G.day >= c.bill.nextDrift) { legDriftBill(C, c.bill); c.bill.nextDrift += LEG_DRIFT; }
    if (G.day >= c.bill.voteDay) legResolveBill(C);
    return;
  }
  // a new bill every 90–150 days, counted from the last vote
  if (G.day >= c.nextBill && !pendingEvent) {
    c.nextBill = G.day + LEG_DEBATE + 90 + Math.floor(rnd() * 61);
    var bill = legDraftBill(C);
    if (bill) legStartDebate(C, bill);
  }
}

Object.assign(window, { LEG_SEATS, LEG_PASS, LEG_MODS, LEG_PROPOSE_COST, LEG_PROPOSE_CD, LEG_DEBATE, LEG_DRIFT,
  legLawById, legCount, legMajority, legLawInForce, legBillParty, legDefaultVotes, legFlipCost, legBillTally, legDraftPool,
  legDraftBill, legEnact, legStartDebate, legDebateTally, legLobbyCost, legLobby, legDriftBill, legResolveBill,
  legProposePreview, legPropose, legLawFx, legTick });
