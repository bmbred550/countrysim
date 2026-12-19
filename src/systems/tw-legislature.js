// Taiwan's Legislative Yuan (Taiwan game only): 20 seats that debate and vote on bills, with the same rules as
// the US Congress (src/systems/congress.js) so a player who knows one knows the other. Kept in its own file so
// the US game and its golden runs cannot change. Bills from data/tw-laws.js (GameData.twLaws). Classic-script
// style: reads and writes G by name and publishes its functions on window. Randomness only through rnd(), only
// in a Taiwan game.
//
// State (the played country's record: myNation().legislature, created on first use, so older Taiwan saves get one on load): seats [{p:"green"|"blue",
// mod}] ×20, nextBill (day), bill (the one being debated or null), laws [{id, until}], propCd (days until the
// player can propose again), passed / failed (counts).
// Bill: {id, by: "you"|"both"|party id, day, voteDay, nextDrift, lean[20], base[20], lobbied[20], lobbyN, want}
// lean per seat: +2 firm yes · +1 leaning yes · 0 undecided · −1 leaning no · −2 firm no.

var TPL_SEATS = 20, TPL_PASS = 11, TPL_MODS = 3, TPL_PROPOSE_COST = 3, TPL_PROPOSE_CD = 180, TPL_DEBATE = 30, TPL_DRIFT = 10;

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
function tpLegCount(p) { return tpLeg().seats.filter(function (s) { return s.p === p; }).length; }
function tpLegMajority() { var m = tpLegCount(G.party); return m > 10 ? G.party : m < 10 ? tpOtherParty(G.party) : null; }
function tpLawInForce(id) { return tpLeg().laws.some(function (l) { return l.id === id; }); }
function tpBillParty(law) { return law.side === "opp" ? tpOtherParty(G.party) : law.side === "both" ? null : law.side; }

// Re-seat on election day (the legislature and the president are elected together), from that vote.
function tpLegReseat(share) {
  var c = tpLeg(); c.seats = tpMakeSeats(tpSeatsFromShare(share));
  news("🏛️ New Legislative Yuan: " + tpLegLabel(G.party) + " " + tpLegCount(G.party) + " · " + tpLegLabel(tpOtherParty(G.party)) + " " + tpLegCount(tpOtherParty(G.party)) + ".");
}
function tpLegLabel(p) { var x = TP().parties.filter(function (q) { return q.id === p; })[0]; return x ? x.icon : p; }

// How each seat leans before any lobbying: the writing party yes, the other no; bipartisan: all yes except
// the opposition's loyalists. 👍 > 55 wins one opposition moderate on your party's bills; 👍 < 35 loses one of yours.
function tpDefaultVotes(law) {
  var c = tpLeg(), by = tpBillParty(law), opp = tpOtherParty(G.party);
  var votes = c.seats.map(function (s) { return by ? s.p === by : !(s.p === opp && !s.mod); });
  if (by === G.party) {
    var pick = function (party, want) {
      for (var i = 0; i < c.seats.length; i++) if (c.seats[i].p === party && c.seats[i].mod && votes[i] !== want) { votes[i] = want; return; }
    };
    if (G.approval > 55) pick(opp, true); else if (G.approval < 35) pick(G.party, false);
  }
  return votes;
}
function tpBillTally(law) { var yes = tpDefaultVotes(law).filter(Boolean).length; return { yes: yes, no: TPL_SEATS - yes, pass: yes >= TPL_PASS }; }

// A law that sets a minimum for a sector with none today (Defence after demilitarising) is not drafted.
function tpLawUsable(l) {
  var m = (l.fx || {}).min; if (!m) return true;
  for (var id in m) if (tpSectorExempt(id)) return false;
  return true;
}
function tpDraftPool(party) {
  return tpLaws().filter(function (l) {
    if (tpLawInForce(l.id) || !tpLawUsable(l)) return false;
    if (party === null) return l.side === "both";
    if (l.side === "opp") return party !== G.party;
    return l.side === party;
  });
}
// The majority writes 2 in 3 bills, the minority 1 in 3; 1 in 5 is bipartisan. A 10–10 split: either side alike.
function tpDraftBill() {
  var r = rnd(), maj = tpLegMajority(), cut = maj ? 2 / 3 : 1 / 2;
  if (!maj) maj = G.party;
  var party = r < 0.2 ? null : r < 0.2 + 0.8 * cut ? maj : tpOtherParty(maj);
  var pool = tpDraftPool(party);
  if (!pool.length) pool = tpDraftPool(null).concat(tpDraftPool("green"), tpDraftPool("blue"));
  if (!pool.length) return null;
  var law = pool[Math.floor(rnd() * pool.length)];
  return { id: law.id, by: tpBillParty(law) || "both", day: G.day };
}

function tpEnactLaw(law) {
  var c = tpLeg(), o = law.once || {};
  if (o.approval) G.approval = clamp(G.approval + o.approval, 5, 95);
  if (o.treasury) G.treasury += o.treasury;
  if (o.us) relSet("us", clamp(relOf("us") + o.us, -100, 100));
  if (o.cn) relSet("cn", clamp(relOf("cn") + o.cn, -100, 100));
  if (o.wish) taiwanShift(o.wish);
  if (o.chips) G.chips = clamp(G.chips + o.chips, 0, 100);
  c.laws.push({ id: law.id, until: G.day + law.years * 360 });
  if (G.taiwan) G.taiwan.actual = twActualNow(G.taiwan);
  return lawMinNote(law);
}

// Sum of the laws in force; all zero (×1) when none is in force.
function tpLawFx() {
  var fx = { growth: 0, infl: 0, revenue: 0, usMo: 0, cnMo: 0, polAut: 0, econAut: 0, mainland: 1, infMul: 1, min: {} };
  if (!G || G.mode !== "tw" || !myNation().legislature) return fx;
  myNation().legislature.laws.forEach(function (l) {
    var f = (tpLawById(l.id) || {}).fx || {};
    ["growth", "infl", "revenue", "usMo", "cnMo", "polAut", "econAut"].forEach(function (k) { if (f[k]) fx[k] += f[k]; });
    if (f.mainland != null) fx.mainland *= f.mainland;
    if (f.infMul) fx.infMul *= f.infMul;
    if (f.min) for (var k in f.min) fx.min[k] = (fx.min[k] || 0) + f.min[k]; // budget minimum % points (budgetMin)
  });
  return fx;
}

// ---------- debate ----------
function tpStartDebate(bill) {
  var c = tpLeg(), law = tpLawById(bill.id), v = tpDefaultVotes(law);
  bill.voteDay = G.day + TPL_DEBATE; bill.nextDrift = G.day + TPL_DRIFT;
  bill.base = v.map(function (y) { return y ? 1 : -1; });
  bill.lean = v.map(function (y, i) { return (y ? 1 : -1) * (c.seats[i].mod ? 1 : 2); });
  bill.lobbied = v.map(function () { return 0; }); bill.lobbyN = 0;
  if (bill.want == null) bill.want = (bill.by === "you" || bill.by === G.party || bill.by === "both") ? 1 : -1;
  c.bill = bill;
  var t = tpDebateTally(bill);
  news("🏛️ " + law.icon + " " + law.name + " introduced in the Legislative Yuan — now " + t.yes + "–" + t.no + (t.und ? " (" + t.und + " ?)" : "") + ", vote in " + TPL_DEBATE + "d.");
  if (bill.by !== "you" && typeof window.tpShowBillIntro === "function") window.tpShowBillIntro();
}
function tpDebateTally(bill) {
  var yes = 0, no = 0, und = 0;
  bill.lean.forEach(function (l) { if (l > 0) yes++; else if (l < 0) no++; else und++; });
  return { yes: yes, no: no, und: und, pass: yes >= TPL_PASS };
}
// The next lobby on this bill costs ◆(2n+1), so n lobbies cost ◆n² in total.
function tpLobbyCost(bill) { var n = bill.lobbyN; return (n + 1) * (n + 1) - n * n; }
function tpLobby(i, dir) {
  var bill = tpLeg().bill; if (!bill || !bill.lean) return false;
  dir = dir || bill.want;
  if (bill.lean[i] === 2 * dir) return false;
  var cost = tpLobbyCost(bill);
  if (G.influence < cost) { toast("Need ◆" + cost); return false; }
  G.influence -= cost; bill.lobbyN++; bill.lean[i] = 2 * dir; bill.lobbied[i] = dir;
  return true;
}
// Every 10 days: moderates drift with your approval; lobbied members working against their party can slip back.
function tpDriftBill(bill) {
  var c = tpLeg(), moved = 0;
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
    var law = tpLawById(bill.id), t = tpDebateTally(bill);
    news("🏛️ " + moved + " legislator" + (moved > 1 ? "s" : "") + " wavered on " + law.name + " — now " + t.yes + "–" + t.no + (t.und ? " (" + t.und + " ?)" : "") + ".");
  }
  return moved;
}
// Vote day: leaning and firm members vote their way; each undecided member is a coin flip.
function tpResolveBill() {
  var c = tpLeg(), bill = c.bill; if (!bill) return null;
  var law = tpLawById(bill.id), yes = 0, note = "";
  bill.lean.forEach(function (l) { if (l > 0 || (l === 0 && rnd() < 0.5)) yes++; });
  var t = { yes: yes, no: TPL_SEATS - yes, pass: yes >= TPL_PASS };
  c.bill = null;
  if (t.pass) { c.passed++; note = tpEnactLaw(law); } else c.failed++;
  if (bill.by === G.party || bill.by === "you") G.approval = clamp(G.approval + (t.pass ? 1 : -1), 5, 95);
  var msg = "🏛️ " + law.icon + " " + law.name + (t.pass ? " passed " : " failed ") + t.yes + "–" + t.no;
  news(msg + "." + note); toast(msg + note);
  return t;
}

// ---------- proposing ----------
function tpProposePreview(id) {
  var c = tpLeg(), law = tpLawById(id);
  if (!law || law.side === "opp") return { ok: false, why: "not available" };
  if (tpLawInForce(id)) return { ok: false, why: "in force" };
  if (!tpLawUsable(law)) return { ok: false, why: "no army to fund" };
  if (c.bill) return { ok: false, why: "a bill is being debated" };
  if (c.propCd > 0) return { ok: false, why: "⏳ " + durStr(c.propCd) };
  var t = tpBillTally(law);
  if (G.influence < TPL_PROPOSE_COST) return { ok: false, why: "◆" + TPL_PROPOSE_COST + " needed", tally: t };
  return { ok: true, why: "", tally: t, cost: TPL_PROPOSE_COST };
}
function tpPropose(id) {
  var p = tpProposePreview(id); if (!p.ok) { toast(p.why); return false; }
  G.influence -= TPL_PROPOSE_COST; tpLeg().propCd = TPL_PROPOSE_CD;
  tpStartDebate({ id: id, by: "you", day: G.day, want: 1 });
  return true;
}

// ---------- the day ----------
function tpTickLeg() {
  if (G.over || G.mode !== "tw") return;
  var c = tpLeg();
  if (c.propCd > 0) c.propCd--;
  var gone = [], left = c.laws.filter(function (l) { if (G.day < l.until) return true; gone.push(tpLawById(l.id)); return false; });
  if (gone.length) {
    c.laws = left; if (G.taiwan) G.taiwan.actual = twActualNow(G.taiwan);
    gone.forEach(function (law) { news("🏛️ " + law.icon + " " + law.name + " expired." + lawMinNote(law).replace(/ now /g, " back to ")); });
  }
  if (c.bill) {
    if (G.day >= c.bill.nextDrift) { tpDriftBill(c.bill); c.bill.nextDrift += TPL_DRIFT; }
    if (G.day >= c.bill.voteDay) tpResolveBill();
    return;
  }
  // a new bill every 90–150 days, counted from the last vote
  if (G.day >= c.nextBill && !pendingEvent) {
    c.nextBill = G.day + TPL_DEBATE + 90 + Math.floor(rnd() * 61);
    var bill = tpDraftBill();
    if (bill) tpStartDebate(bill);
  }
}

Object.assign(window, { TPL_SEATS, TPL_PASS, TPL_PROPOSE_COST, TPL_DEBATE, tpLaws, tpLawById, tpOtherParty, tpMakeSeats, tpSeatsFromShare,
  tpLeg, tpLegBill, tpLegCount, tpLegMajority, tpLawInForce, tpBillParty, tpLegReseat, tpLegLabel, tpDefaultVotes, tpBillTally, tpDraftPool,
  tpLawUsable, tpDraftBill, tpEnactLaw, tpLawFx, tpStartDebate, tpDebateTally, tpLobbyCost, tpLobby, tpDriftBill, tpResolveBill, tpProposePreview,
  tpPropose, tpTickLeg });
