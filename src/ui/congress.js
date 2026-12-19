// Congress screens: the vote card (pauses the game when a bill reaches the floor), the Congress section in
// Politics (seats, laws in force, proposing a bill) and the effect chips. Rules live in src/systems/congress.js.
// Classic-script style: reads the game globals and publishes its functions on window.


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
    else if (k === "min") for (var m in f.min) out.push(lawChip(catById(m).icon + " min " + (f.min[m] > 0 ? "+" : "−") +
      Math.abs(f.min[m]) + "%", 0));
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

// Half-circle of 20 seats (outer row 11, inner row 9). Moderates are hollow. lean: optional per-seat lean
// (+ yes, − no, 0 undecided) drawn as a green / red / gold ring.
function hemicycleSVG(seats, lean) {
  var pts = [], rows = [[11, 88], [9, 60]];
  rows.forEach(function (r) {
    for (var i = 0; i < r[0]; i++) { var a = Math.PI * (1 - i / (r[0] - 1)); pts.push({ a: a, x: 110 + r[1] * Math.cos(a), y: 100 - r[1] * Math.sin(a) }); }
  });
  pts.sort(function (p, q) { return q.a - p.a; }); // left to right
  return '<svg class="hemi" viewBox="0 0 220 108" role="img" aria-label="Congress: 🔵 ' +
    seats.filter(function (s) { return s.p === "D"; }).length + ', 🔴 ' + seats.filter(function (s) { return s.p === "R"; }).length + '">' +
    seats.map(function (s, i) {
      var c = PARTIES[s.p].color, p = pts[i];
      var ring = lean ? (lean[i] > 0 ? "#2ee6a8" : lean[i] < 0 ? "#ff6f61" : "#e8b64c") : c;
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="8.5" fill="' + (s.mod ? "#0f1a30" : c) +
        '" stroke="' + (lean ? ring : c) + '" stroke-width="' + (lean ? 3 : s.mod ? 3 : 0) + '"/>';
    }).join("") + '<text x="110" y="100" text-anchor="middle" font-size="13" fill="#edf2fa" font-weight="800">' +
    (lean ? lean.filter(function (l) { return l > 0; }).length + "–" + lean.filter(function (l) { return l < 0; }).length : "20") + '</text></svg>';
}

var LEAN_LABEL = { "2": ["✓✓", "firm yes"], "1": ["✓", "leaning yes"], "0": ["?", "undecided"], "-1": ["✗", "leaning no"], "-2": ["✗✗", "firm no"] };

function debateTallyHTML(bill) {
  var t = debateTally(bill), days = Math.max(0, bill.voteDay - G.day);
  return '<div class="tally"><b class="' + (t.pass ? "up" : t.yes + t.und >= CONGRESS_PASS ? "gold" : "down") + '">' + t.yes + '–' + t.no +
    (t.und ? ' · ' + t.und + ' ?' : '') + '</b> · ' + CONGRESS_PASS + ' to pass · 🗳️ vote in <b>' + days + 'd</b></div>';
}

// The bill on the floor: lobby members during the debate. n lobbies on one bill = ◆n² in total.
function debateHTML() {
  var c = ensureCongress(), bill = c.bill; if (!bill || !bill.lean) return "";
  var law = lawById(bill.id), cost = lobbyCost(bill);
  var seatBtns = c.seats.map(function (s, i) {
    var l = bill.lean[i], L = LEAN_LABEL[String(l)], done = l === 2 * bill.want;
    return '<button class="seat ' + s.p + (s.mod ? " mod" : "") + (bill.lobbied[i] ? " flipped" : "") + '" data-lobby="' + i + '" ' +
      (done ? "disabled " : "") + 'aria-label="Seat ' + (i + 1) + ', ' + PARTIES[s.p].name + (s.mod ? " moderate" : " loyalist") + ', ' + L[1] +
      (bill.lobbied[i] ? ", lobbied" : "") + '. Tap to lobby." title="' + PARTIES[s.p].name + (s.mod ? " moderate" : " loyalist") + ' · ' + L[1] + '">' +
      '<b class="' + (l > 0 ? "up" : l < 0 ? "down" : "gold") + '">' + L[0] + '</b>' + (s.mod ? '<small>m</small>' : "") + '</button>';
  }).join("");
  return '<div class="card goldcard" id="debateCard"><h3>🗳️ On the floor: ' + law.icon + ' ' + law.name + '</h3>' +
    '<span class="sm mut">' + billByLabel(bill.by) + '</span>' + lawFxHTML(law) + hemicycleSVG(c.seats, bill.lean) + debateTallyHTML(bill) +
    '<div class="tabs"><button data-want="1" class="' + (bill.want > 0 ? "sel" : "") + '">Lobby for ✓ yes</button>' +
    '<button data-want="-1" class="' + (bill.want < 0 ? "sel" : "") + '">Lobby for ✗ no</button></div>' +
    '<div class="sm mut">Tap a member to lobby: next ◆' + cost + ' (have ' + Math.floor(G.influence) + ') · n lobbies = ◆n² · ' +
    '✓✓ firm · ✓ leaning · ? undecided (coin flip) · gold = lobbied, may slip back every 10d</div>' +
    '<div class="seats">' + seatBtns + '</div></div>';
}

function wireDebate(again) {
  Array.prototype.forEach.call(document.querySelectorAll("[data-lobby]"), function (b) {
    b.onclick = function () {
      if (!lobbyMember(+b.getAttribute("data-lobby"))) toast("Need ◆" + lobbyCost(ensureCongress().bill));
      again();
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-want]"), function (b) {
    b.onclick = function () { ensureCongress().bill.want = +b.getAttribute("data-want"); again(); };
  });
}

// Short card when a bill is introduced: let the debate run, or open it to lobby.
function showBillIntro() {
  var c = ensureCongress(), bill = c.bill; if (!bill || pendingEvent) return;
  if (bill.by === "you") { openDebate(); return; } // you proposed it from Politics: go straight to the debate
  var law = lawById(bill.id), was = speed;
  pendingEvent = { title: "🏛️ Bill introduced", bill: true,
    body: '<b>' + law.icon + ' ' + law.name + '</b> · ' + billByLabel(bill.by) + lawFxHTML(law) +
      hemicycleSVG(c.seats, bill.lean) + debateTallyHTML(bill) +
      '<div class="infpill">◆ <b>' + Math.floor(G.influence) + '</b> <span class="sm mut">/ 24 · +' + influenceRate().toFixed(1) +
      '/mo · 1st lobby ◆1, n lobbies = ◆n²</span></div>' +
      '<span class="sm mut">30-day debate: lobby members in 🗳️ Politics → 🏛️ Congress (◆n²). Moderates drift every 10 days and lobbied members can slip back.</span>',
    choices: [
      { label: "▶ Let the debate run", fn: function () { if (was > 0) setTimeout(function () { if (!pendingEvent) setSpeed(was); }, 0); } },
      { label: "🏛️ Open the debate", fn: function () { pendingEvent = null; openDebate(); } }] };
  setSpeed(0); showEvent();
}

// Politics, scrolled to the bill on the floor.
function openDebate() {
  politicsTab = "congress"; openPolitics();
  var el = document.getElementById("debateCard"); if (el && el.scrollIntoView) el.scrollIntoView();
}

// Congress section for the Politics screen.
function congressHTML() {
  var c = ensureCongress(), d = congressCount("D"), r = congressCount("R"), maj = congressMajority();
  var h = '<div class="sect">🏛️ Congress</div>' + (c.bill && c.bill.lean ? debateHTML() : hemicycleSVG(c.seats)) +
    '<p class="sm" style="text-align:center;margin:2px 0 8px">🔵 <b>' + d + '</b> · 🔴 <b>' + r + '</b> · ' +
    (maj ? PARTIES[maj].icon + " majority" : "split") + ' · ' + CONGRESS_PASS + ' to pass · ' + (c.bill ? '🗳️ debate on' : 'next bill ≈ ' + durStr(Math.max(0, c.nextBill - G.day))) + ' · ✓' + c.passed + ' ✗' + c.failed + '</p>';
  h += '<div class="card"><h3>📜 Laws in force (' + c.laws.length + ')</h3>' + (c.laws.length ? c.laws.map(function (l) {
      var law = lawById(l.id);
      return '<div class="lawrow"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">⏳ ' + durStr(l.until - G.day) + '</span>' + lawFxHTML(law) + '</div>';
    }).join("") : '<p class="sm mut">None yet.</p>') + '</div>';
  var cd = c.propCd > 0 ? ' · ⏳ ' + durStr(c.propCd) : "";
  h += '<div class="sect">📜 Propose a bill · ◆' + PROPOSE_COST + ' · 1 per 6mo' + cd + '</div>' +
    '<p class="sm mut">Tally = how Congress leans today; the 30-day debate can still move it.</p>' +
    GameData.laws.filter(function (l) { return l.side !== "opp"; }).map(function (law) {
      var p = proposePreview(law.id), t = billTally(law, []);
      var inForce = lawInForce(law.id);
      return '<div class="pathcard"><b>' + law.icon + ' ' + law.name + '</b> <span class="sm mut">' +
        (law.side === "both" ? "🤝 bipartisan" : PARTIES[law.side].icon + " " + PARTIES[law.side].short) + '</span>' +
        lawFxHTML(law) + '<div class="sm">' + (inForce ? '<span class="mut">✅ in force</span>' :
          '<b class="' + (t.pass ? "up" : "down") + '">' + (t.pass ? "Congress favours it " : "Congress is against it ") + t.yes + '–' + t.no + '</b>' +
          (t.pass ? "" : ' · ' + (CONGRESS_PASS - t.yes) + ' lobb' + (CONGRESS_PASS - t.yes > 1 ? "ies" : "y") + ' ≈ ◆' + flipCost(CONGRESS_PASS - t.yes))) + '</div>' +
        '<div class="btnrow"><button data-propose="' + law.id + '" ' + (p.ok ? "" : "disabled") + '>📜 Propose ◆' + PROPOSE_COST +
        (p.ok || inForce ? "" : ' · ' + p.why) + '</button></div></div>';
    }).join("");
  return h;
}

function wireCongress() {
  wireDebate(function () { openPolitics(); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-propose]"), function (b) {
    b.onclick = function () { if (!congressPropose(b.getAttribute("data-propose"))) toast("Can't propose now"); };
  });
}

Object.assign(window, { lawFxHTML, hemicycleSVG, debateHTML, showBillIntro, openDebate, congressHTML, wireCongress });
