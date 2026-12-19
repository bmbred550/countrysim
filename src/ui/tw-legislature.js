// Legislative Yuan screens (Taiwan game): the Politics → 🏛️ Legislature tab (seats, the bill being debated with
// lobbying, laws in force, proposing a bill), the intro card when a bill is introduced, and the top-bar chip.
// Same look as the US Congress screens (src/ui/congress.js). Rules in src/systems/tw-legislature.js.
// Classic-script style: reads the game globals and publishes its functions on window.

// Effect chips: [icon, good direction (+1 good when up, −1 good when down, 0 depends), unit].
var TPL_FX_LABELS = {
  approval: ["👍", 1, ""], treasury: ["💰", 1, "bn"], us: ["🇺🇸🤝", 1, ""], cn: ["🇨🇳🤝", 1, ""], wish: ["💭", 0, ""], chips: ["💾", 1, ""],
  growth: ["📈", 1, ""], infl: ["🔥", -1, ""], revenue: ["💰", 1, "bn/mo"], usMo: ["🇺🇸🤝", 1, "/mo"], cnMo: ["🇨🇳🤝", 1, "/mo"],
  polAut: ["🗳️ autonomy", 0, ""], econAut: ["💰 autonomy", 0, ""]
};
var TPL_LEAN = { "2": ["✓✓", "firm yes"], "1": ["✓", "leaning yes"], "0": ["?", "undecided"], "-1": ["✗", "leaning no"], "-2": ["✗✗", "firm no"] };
function tplChip(text, good) { return '<span class="lawchip ' + (good > 0 ? "up" : good < 0 ? "down" : "mut") + '">' + text + '</span>'; }
function tplWire(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
function tpLawFxHTML(law) {
  var out = [], add = function (k, v) {
    var L = TPL_FX_LABELS[k]; if (!L || !v) return;
    out.push(tplChip(L[0] + " " + (v > 0 ? "+" : "−") + Math.abs(v) + L[2], L[1] * Math.sign(v)));
  };
  var o = law.once || {}, f = law.fx || {}, k;
  for (k in o) add(k, o[k]);
  for (k in f) {
    if (k === "min") for (var m in f.min) out.push(tplChip(budgetSector(m).icon + " min " + (f.min[m] > 0 ? "+" : "−") + Math.abs(f.min[m]) + "%", 0));
    else if (k === "mainland") out.push(tplChip("🇨🇳 $ ×" + f.mainland, 0));
    else if (k === "infMul") out.push(tplChip("◆/mo ×" + f.infMul, f.infMul >= 1 ? 1 : -1));
    else add(k, f[k]);
  }
  out.push(tplChip("⏳ " + law.years + "y", 0));
  return '<div class="lawchips">' + out.join("") + '</div>';
}
function tpPartyOf(id) { return TP().parties.filter(function (p) { return p.id === id; })[0]; }
function tpBillByLabel(by) {
  if (by === "you") return "📜 your bill";
  if (by === "both") return "🤝 bipartisan";
  var p = tpPartyOf(by); return p.icon + " " + p.name + " bill";
}

// Half-circle of 20 seats (outer row 11, inner row 9), your party on the left. Moderates are hollow.
function tpHemicycleSVG(seats, lean) {
  var pts = [], rows = [[11, 88], [9, 60]];
  rows.forEach(function (r) {
    for (var i = 0; i < r[0]; i++) { var a = Math.PI * (1 - i / (r[0] - 1)); pts.push({ a: a, x: 110 + r[1] * Math.cos(a), y: 100 - r[1] * Math.sin(a) }); }
  });
  pts.sort(function (p, q) { return q.a - p.a; });
  var me = tpPartyOf(G.party), them = tpPartyOf(tpOtherParty(G.party));
  return '<svg class="hemi" viewBox="0 0 220 108" role="img" aria-label="Legislative Yuan: ' + me.icon + ' ' + tpLegCount(me.id) + ', ' + them.icon + ' ' + tpLegCount(them.id) + '">' +
    seats.map(function (s, i) {
      var c = tpPartyOf(s.p).color, p = pts[i];
      var ring = lean ? (lean[i] > 0 ? "#2ee6a8" : lean[i] < 0 ? "#ff6f61" : "#e8b64c") : c;
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="8.5" fill="' + (s.mod ? "#0f1a30" : c) +
        '" stroke="' + (lean ? ring : c) + '" stroke-width="' + (lean ? 3 : s.mod ? 3 : 0) + '"/>';
    }).join("") + '<text x="110" y="100" text-anchor="middle" font-size="13" fill="#edf2fa" font-weight="800">' +
    (lean ? lean.filter(function (l) { return l > 0; }).length + "–" + lean.filter(function (l) { return l < 0; }).length : "20") + '</text></svg>';
}

function tpDebateTallyHTML(bill) {
  var t = tpDebateTally(bill), days = Math.max(0, bill.voteDay - G.day);
  return '<div class="tally"><b class="' + (t.pass ? "up" : t.yes + t.und >= TPL_PASS ? "gold" : "down") + '">' + t.yes + '–' + t.no +
    (t.und ? ' · ' + t.und + ' ?' : '') + '</b> · ' + TPL_PASS + ' to pass · 🗳️ vote in <b>' + days + 'd</b></div>';
}

// The bill being debated: lobby members. n lobbies on one bill = ◆n² in total.
function tpDebateHTML() {
  var c = tpLeg(), bill = c.bill; if (!bill || !bill.lean) return "";
  var law = tpLawById(bill.id), cost = tpLobbyCost(bill);
  var seatBtns = c.seats.map(function (s, i) {
    var l = bill.lean[i], L = TPL_LEAN[String(l)], done = l === 2 * bill.want, P = tpPartyOf(s.p);
    return '<button class="seat ' + s.p + (s.mod ? " mod" : "") + (bill.lobbied[i] ? " flipped" : "") + '" data-tplobby="' + i + '" ' +
      (done ? "disabled " : "") + 'aria-label="Seat ' + (i + 1) + ', ' + P.name + (s.mod ? " moderate" : " loyalist") + ', ' + L[1] +
      (bill.lobbied[i] ? ", lobbied" : "") + '. Tap to lobby." title="' + P.name + (s.mod ? " moderate" : " loyalist") + ' · ' + L[1] + '">' +
      '<b class="' + (l > 0 ? "up" : l < 0 ? "down" : "gold") + '">' + L[0] + '</b>' + (s.mod ? '<small>m</small>' : "") + '</button>';
  }).join("");
  return '<div class="card goldcard" id="tpDebateCard"><h3>🗳️ Debating: ' + law.icon + ' ' + law.name + '</h3>' +
    '<span class="sm mut">' + tpBillByLabel(bill.by) + '</span>' + tpLawFxHTML(law) + tpHemicycleSVG(c.seats, bill.lean) + tpDebateTallyHTML(bill) +
    '<div class="tabs"><button data-tpwant="1" class="' + (bill.want > 0 ? "sel" : "") + '">Lobby for ✓ yes</button>' +
    '<button data-tpwant="-1" class="' + (bill.want < 0 ? "sel" : "") + '">Lobby for ✗ no</button></div>' +
    '<div class="sm mut">Tap a legislator to lobby: next ◆' + cost + ' (have ' + Math.floor(G.influence) + ') · n lobbies = ◆n² · ' +
    '✓✓ firm · ✓ leaning · ? undecided (coin flip) · gold = lobbied, may slip back every 10d</div>' +
    '<div class="seats">' + seatBtns + '</div></div>';
}

// Politics → 🏛️ Legislature tab.
function tpLegTabHTML() {
  var c = tpLeg(), me = tpPartyOf(G.party), them = tpPartyOf(tpOtherParty(G.party)), maj = tpLegMajority();
  var h = '<div class="sect">🏛️ Legislative Yuan</div>' + (c.bill && c.bill.lean ? tpDebateHTML() : tpHemicycleSVG(c.seats)) +
    '<p class="sm" style="text-align:center;margin:2px 0 8px">' + me.icon + ' <b>' + tpLegCount(me.id) + '</b> · ' + them.icon + ' <b>' + tpLegCount(them.id) + '</b> · ' +
    (maj ? tpPartyOf(maj).icon + " majority" : "split") + ' · ' + TPL_PASS + ' to pass · ' + (c.bill ? '🗳️ debate on' : 'next bill ≈ ' + durStr(Math.max(0, c.nextBill - G.day))) +
    ' · ✓' + c.passed + ' ✗' + c.failed + '</p>' +
    '<p class="sm mut" style="text-align:center;margin:0 0 8px">20 seats, each about 6 of the real 113 · elected with the president in Year 4 and Year 8</p>';
  h += '<div class="card"><h3>📜 Laws in force (' + c.laws.length + ')</h3>' + (c.laws.length ? c.laws.map(function (l) {
      var law = tpLawById(l.id);
      return '<div class="lawrow"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">⏳ ' + durStr(l.until - G.day) + '</span>' + tpLawFxHTML(law) + '</div>';
    }).join("") : '<p class="sm mut">None yet.</p>') + '</div>';
  var cd = c.propCd > 0 ? ' · ⏳ ' + durStr(c.propCd) : "";
  h += '<div class="sect">📜 Propose a bill · ◆' + TPL_PROPOSE_COST + ' · 1 per 6mo' + cd + '</div>' +
    '<p class="sm mut">Tally = how the Legislative Yuan leans today; the 30-day debate can still move it. Game approximations, not real legislation.</p>' +
    tpLaws().filter(function (l) { return l.side !== "opp"; }).map(function (law) {
      var p = tpProposePreview(law.id), t = tpBillTally(law), inForce = tpLawInForce(law.id), need = TPL_PASS - t.yes;
      return '<div class="pathcard"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">' +
        (law.side === "both" ? "🤝 bipartisan" : tpPartyOf(law.side).icon + " " + tpPartyOf(law.side).name) + '</span>' +
        tpLawFxHTML(law) + '<div class="sm">' + (inForce ? '<span class="mut">✅ in force</span>' :
          '<b class="' + (t.pass ? "up" : "down") + '">' + (t.pass ? "It would pass " : "It would fail ") + t.yes + '–' + t.no + '</b>' +
          (t.pass ? "" : ' · ' + need + ' lobb' + (need > 1 ? "ies" : "y") + ' ≈ ◆' + need * need)) + '</div>' +
        '<div class="btnrow"><button data-tppropose="' + law.id + '" ' + (p.ok ? "" : "disabled") + '>📜 Propose ◆' + TPL_PROPOSE_COST +
        (p.ok || inForce ? "" : ' · ' + p.why) + '</button></div></div>';
    }).join("");
  return h;
}

function tpWireLeg(reopen) {
  tplWire("[data-tplobby]", function (b) { b.onclick = function () { tpLobby(+b.getAttribute("data-tplobby")); reopen(); tpRenderHUD(); }; });
  tplWire("[data-tpwant]", function (b) { b.onclick = function () { tpLeg().bill.want = +b.getAttribute("data-tpwant"); reopen(); }; });
  tplWire("[data-tppropose]", function (b) { b.onclick = function () { if (tpPropose(b.getAttribute("data-tppropose"))) { tpRenderHUD(); tpOpenDebate(); } }; });
}

// Politics → Legislature, scrolled to the bill being debated.
function tpOpenDebate() {
  window.tpPolTab = "legis"; openScreen("politics");
  var el = document.getElementById("tpDebateCard"); if (el && el.scrollIntoView) el.scrollIntoView();
}

// Short card when a bill is introduced: let the debate run, or open it to lobby. Pauses the game.
function tpShowBillIntro() {
  var c = tpLeg(), bill = c.bill; if (!bill || pendingEvent || typeof document === "undefined") return;
  var law = tpLawById(bill.id), was = speed;
  pendingEvent = { title: "🏛️ Bill introduced", bill: true,
    body: '<b>' + law.icon + ' ' + law.name + '</b> · ' + tpBillByLabel(bill.by) + tpLawFxHTML(law) +
      tpHemicycleSVG(c.seats, bill.lean) + tpDebateTallyHTML(bill) +
      '<div class="infpill">◆ <b>' + Math.floor(G.influence) + '</b> <span class="sm mut">/ 24 · +' + tpInfluenceRate().toFixed(1) + '/mo · 1st lobby ◆1, n lobbies = ◆n²</span></div>' +
      '<span class="sm mut">30-day debate in the Legislative Yuan: lobby legislators in 🗳️ Politics → 🏛️ Legislature (◆n²). Moderates drift every 10 days and lobbied members can slip back.</span>',
    choices: [
      { label: "▶ Let the debate run", fn: function () { if (was > 0) setTimeout(function () { if (!pendingEvent) setSpeed(was); }, 0); } },
      { label: "🏛️ Open the debate", fn: function () { pendingEvent = null; tpOpenDebate(); } }] };
  setSpeed(0); showEvent();
}

// Top-bar chip while a bill is debated.
function tpLegChipHTML() {
  var b = tpLegBill(); if (!b || !b.lean) return "";
  var t = tpDebateTally(b);
  return '<button class="stat" id="tpHudBill" title="Legislative Yuan debate — open it to lobby"><small>🏛️ VOTE</small><span>' + Math.max(0, b.voteDay - G.day) + 'd · ' + t.yes + '–' + t.no + '</span></button>';
}

Object.assign(window, { tpLawFxHTML, tpHemicycleSVG, tpDebateHTML, tpLegTabHTML, tpWireLeg, tpOpenDebate, tpShowBillIntro, tpLegChipHTML });
