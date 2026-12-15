// Congress screens: the vote card (pauses the game when a bill reaches the floor), the Congress section in
// Politics (seats, laws in force, proposing a bill) and the effect chips. Rules live in src/systems/congress.js.
// Classic-script style: reads the game globals and publishes its functions on window.

var billFlips = []; // seat indexes the player is flipping on the bill on the floor

// Effect chips for a law: green = good for the treasury/economy/you, red = bad, grey = depends on your goals.
var LAW_FX_LABELS = {
  approval: ["👍", 1, ""], treasury: ["💰", 1, "bn"], relation: ["🤝🇲🇽", 1, ""], green: ["🌱 stock", 0, ""],
  revenue: ["💰", 1, "bn/mo"], growth: ["📈", 1, ""], raw: ["⛏️ prices", -1, ""], supply: ["⛏️ supply", 1, ""],
  flow: ["🚧 flow", 0, ""], conf: ["🏢 confidence", 1, ""], hc: ["🎓 human cap.", 1, ""], impeach: ["🏛️⚠️", -1, ""]
};
var LAW_EFF_LABELS = { debt: "💳", infra: "🛣️", education: "🎓", social: "🧑‍🤝‍🧑", security: "🛡️", energy: "⚡" };

function lawChip(text, good) {
  return '<span class="lawchip ' + (good > 0 ? "up" : good < 0 ? "down" : "mut") + '">' + text + '</span>';
}

function lawFxHTML(law) {
  var out = [], add = function (src, k, v) {
    var L = LAW_FX_LABELS[k]; if (!L || !v) return;
    out.push(lawChip(L[0] + " " + (v > 0 ? "+" : "−") + Math.abs(v) + L[2], L[1] * Math.sign(v)));
  };
  var o = law.once || {}, f = law.fx || {};
  for (var k in o) add(o, k, o[k]);
  for (k in f) {
    if (k === "eff") for (var e in f.eff) out.push(lawChip(LAW_EFF_LABELS[e] + " eff. " + (f.eff[e] > 0 ? "+" : "−") +
      Math.round(Math.abs(f.eff[e]) * 100) + "%", Math.sign(f.eff[e])));
    else if (k === "infMul") out.push(lawChip("◆/mo ×" + f.infMul, f.infMul >= 1 ? 1 : -1));
    else add(f, k, f[k]);
  }
  if (law.value) { var v = valById(law.value.id);
    out.push(lawChip("⚖️ → " + v.icon + " " + (law.value.side === 0 ? v.a : v.b), 0)); }
  out.push(lawChip("⏳ " + law.years + "y", 0));
  return '<div class="lawchips">' + out.join("") + '</div>';
}

function billByLabel(by) {
  return by === "you" ? "📜 your bill" : by === "both" ? "🤝 bipartisan" : PARTIES[by].icon + " " + PARTIES[by].short + " bill";
}

// Half-circle of 20 seats (outer row 11, inner row 9). Moderates are hollow. votes: optional yes/no per seat.
function hemicycleSVG(seats, votes) {
  var pts = [], rows = [[11, 88], [9, 60]];
  rows.forEach(function (r) {
    for (var i = 0; i < r[0]; i++) { var a = Math.PI * (1 - i / (r[0] - 1)); pts.push({ a: a, x: 110 + r[1] * Math.cos(a), y: 100 - r[1] * Math.sin(a) }); }
  });
  pts.sort(function (p, q) { return q.a - p.a; }); // left to right
  return '<svg class="hemi" viewBox="0 0 220 108" role="img" aria-label="Congress: 🔵 ' +
    seats.filter(function (s) { return s.p === "D"; }).length + ', 🔴 ' + seats.filter(function (s) { return s.p === "R"; }).length + '">' +
    seats.map(function (s, i) {
      var c = PARTIES[s.p].color, p = pts[i];
      var ring = votes ? (votes[i] ? "var(--up)" : "var(--down)") : c;
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="8.5" fill="' + (s.mod ? "#0f1a30" : c) +
        '" stroke="' + (s.mod ? c : ring) + '" stroke-width="' + (s.mod ? 3 : votes ? 2.5 : 0) + '"/>';
    }).join("") + '<text x="110" y="100" text-anchor="middle" font-size="13" fill="#edf2fa" font-weight="800">' +
    (votes ? votes.filter(Boolean).length + "–" + (20 - votes.filter(Boolean).length) : "20") + '</text></svg>';
}

// The vote card. Each seat is a button: tap to flip its vote. n flips cost ◆n².
function billVoteBody() {
  var c = ensureCongress(), law = lawById(c.bill.id), t = billTally(law, billFlips), cost = flipCost(billFlips.length);
  var seatBtns = c.seats.map(function (s, i) {
    var flipped = billFlips.indexOf(i) >= 0, yes = t.votes[i];
    return '<button class="seat ' + s.p + (s.mod ? " mod" : "") + (flipped ? " flipped" : "") + '" data-seat="' + i + '" ' +
      'aria-label="Seat ' + (i + 1) + ', ' + PARTIES[s.p].name + (s.mod ? " moderate" : " loyalist") + ', votes ' + (yes ? "yes" : "no") +
      (flipped ? " (flipped)" : "") + '. Tap to flip." title="' + PARTIES[s.p].name + (s.mod ? " moderate" : " loyalist") + '">' +
      '<b class="' + (yes ? "up" : "down") + '">' + (yes ? "✓" : "✗") + '</b>' + (s.mod ? '<small>m</small>' : "") + '</button>';
  }).join("");
  return '<b>' + law.icon + ' ' + law.name + '</b> · ' + billByLabel(c.bill.by) + lawFxHTML(law) +
    hemicycleSVG(c.seats, t.votes) +
    '<div class="tally"><b class="' + (t.pass ? "up" : "down") + '">' + t.yes + '–' + t.no + ' ' + (t.pass ? "✓ passes" : "✗ fails") +
    '</b> · ' + CONGRESS_PASS + ' needed · ◆' + cost + ' (have ' + Math.floor(G.influence) + ')</div>' +
    '<div class="sm mut">Tap a seat to flip it · n flips = ◆n² (1·4·9·16) · hollow / m = moderate</div>' +
    '<div class="seats">' + seatBtns + '</div>';
}

function showBillVote() {
  var c = ensureCongress(); if (!c.bill) return;
  billFlips = [];
  var law = lawById(c.bill.id);
  pendingEvent = { title: "🏛️ Congress votes", body: billVoteBody(), bill: true,
    choices: [{ label: "", fn: function () {
      var t = congressVote(billFlips);
      if (!t) { toast("Need ◆" + flipCost(billFlips.length)); return false; }
      billFlips = [];
      toast("🏛️ " + law.name + (t.pass ? " passed " : " failed ") + t.yes + "–" + t.no);
    } }] };
  // pause for the vote, then play on at the speed the player had
  var was = speed; pendingEvent.reopen = renderBillVote;
  var vote = pendingEvent.choices[0].fn;
  pendingEvent.choices[0].fn = function () { var r = vote(); if (r !== false && was > 0) setTimeout(function () { if (!pendingEvent) setSpeed(was); }, 0); return r; };
  setSpeed(0); renderBillVote();
}

function renderBillVote() {
  var ev = pendingEvent; if (!ev || !ev.bill) return;
  var cost = flipCost(billFlips.length), t = billTally(lawById(ensureCongress().bill.id), billFlips);
  ev.body = billVoteBody();
  ev.choices[0].label = "🗳️ Vote — " + (t.pass ? "passes " : "fails ") + t.yes + "–" + t.no + (cost ? " · ◆" + cost : "");
  showEvent();
  Array.prototype.forEach.call(document.querySelectorAll("[data-seat]"), function (b) {
    b.onclick = function () {
      var i = +b.getAttribute("data-seat"), k = billFlips.indexOf(i);
      if (k >= 0) billFlips.splice(k, 1); else billFlips.push(i);
      renderBillVote();
    };
  });
}

// Congress section for the Politics screen.
function congressHTML() {
  var c = ensureCongress(), d = congressCount("D"), r = congressCount("R"), maj = congressMajority();
  var h = '<div class="sect">🏛️ Congress</div>' + hemicycleSVG(c.seats) +
    '<p class="sm" style="text-align:center;margin:2px 0 8px">🔵 <b>' + d + '</b> · 🔴 <b>' + r + '</b> · ' +
    (maj ? PARTIES[maj].icon + " majority" : "split") + ' · ' + CONGRESS_PASS + ' to pass · next bill ≈ ' +
    durStr(Math.max(0, c.nextBill - G.day)) + ' · ✓' + c.passed + ' ✗' + c.failed + '</p>';
  h += '<div class="card"><h3>📜 Laws in force (' + c.laws.length + ')</h3>' + (c.laws.length ? c.laws.map(function (l) {
      var law = lawById(l.id);
      return '<div class="lawrow"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">⏳ ' + durStr(l.until - G.day) + '</span>' + lawFxHTML(law) + '</div>';
    }).join("") : '<p class="sm mut">None yet.</p>') + '</div>';
  var cd = c.propCd > 0 ? ' · ⏳ ' + durStr(c.propCd) : "";
  h += '<div class="sect">📜 Propose a bill · ◆' + PROPOSE_COST + ' · 1 per 6mo' + cd + '</div>' +
    '<p class="sm mut">Tally = how Congress votes now, before flips.</p>' +
    GameData.laws.filter(function (l) { return l.side !== "opp"; }).map(function (law) {
      var p = proposePreview(law.id), t = billTally(law, []);
      var inForce = lawInForce(law.id);
      return '<div class="pathcard"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">' +
        (law.side === "both" ? "🤝 bipartisan" : PARTIES[law.side].icon + " " + PARTIES[law.side].short) + '</span>' +
        lawFxHTML(law) + '<div class="sm">' + (inForce ? '<span class="mut">✅ in force</span>' :
          '<b class="' + (t.pass ? "up" : "down") + '">' + (t.pass ? "Congress favours it " : "Congress is against it ") + t.yes + '–' + t.no + '</b>' +
          (t.pass ? "" : ' · ' + (CONGRESS_PASS - t.yes) + ' flip' + (CONGRESS_PASS - t.yes > 1 ? "s" : "") + ' = ◆' + flipCost(CONGRESS_PASS - t.yes))) + '</div>' +
        '<div class="btnrow"><button data-propose="' + law.id + '" ' + (p.ok ? "" : "disabled") + '>📜 Propose ◆' + PROPOSE_COST +
        (p.ok || inForce ? "" : ' · ' + p.why) + '</button></div></div>';
    }).join("");
  return h;
}

function wireCongress() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-propose]"), function (b) {
    b.onclick = function () { if (!congressPropose(b.getAttribute("data-propose"))) toast("Can't propose now"); };
  });
}

Object.assign(window, { lawFxHTML, hemicycleSVG, billVoteBody, showBillVote, renderBillVote, congressHTML, wireCongress });
