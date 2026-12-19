// Taiwan mode screens: top bar, region map, dock, Economy, Politics (elections + Taiwan's status), Regions,
// region sheet, Menu, Help and the end card. Rules in src/systems/taiwan-play.js. Classic-script style:
// builds HTML from the game globals and publishes its functions on window. src/ui/hud.js and sheet.js hand
// over to these when G.mode === "tw".

var tpMapMode = "vote", tpRegSort = "margin", tpDiploCountry = "us";
// 🗳️ Politics tabs, in the same order as the US: election · legislature · the country question (independence).
window.tpPolTab = "election";
function tpWire(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
function tpPartsHTML(parts) {
  return parts.map(function (p) {
    return '<div class="sm" style="display:flex;justify-content:space-between;gap:8px"><span>' + p[0] + '</span><b class="' + (p[1] >= 0 ? "up" : "down") + '">' + sgn(p[1], 1) + '</b></div>';
  }).join("");
}

// ---------- top bar ----------
function tpRenderHUD() {
  tpEnsure();
  var e = G.econ, party = tpParty(), left = Math.max(0, G.nextElection - G.day), share = tpNationalShare();
  document.getElementById("hud").innerHTML =
    '<div class="stat" id="clockbox"><span class="date">' + hudIcon("clock", "📅") + ' ' + dateStr() + '</span>' +
    '<span class="sm mut">Y' + (1 + Math.floor(G.month / 12)) + '/10 · M' + (G.month + 1) + '/120</span>' +
    '<div id="termbar"><div id="termfill" style="width:' + Math.min(100, G.day / TP().totalDays * 100) + '%"></div></div></div>' +
    '<span class="stat hud2" title="President of Taiwan and your party"><small>🇹🇼 PRESIDENT</small>' + party.icon + ' You · ' + party.name + '</span>' +
    '<span class="stat" title="Presidential elections in Year 4 and Year 8; 50% of the vote wins"><small>🗳️ ' + Math.min(2, G.termsWon + 1) + '/2</small>' +
      (G.over || G.termsWon >= 2 ? "—" : left + "d") + ' · <span class="' + (share >= 50 ? "up" : "down") + '">' + share.toFixed(1) + '%</span></span>' +
    '<span class="stat" title="👍 Approval"><small>' + hudIcon("approval", "👍") + '</small>' + naCount("approval", G.approval, "pct", G.approval < 45 ? "down" : "up") + '</span>' +
    '<span class="stat goldstat" title="Treasury"><small>' + hudIcon("treasury", "💰") + '</small>' + naCount("treasury", G.treasury, "money", "v") + ' <span class="sm ' + (G.lastNet >= 0 ? "up" : "down") + '">' + sgn(G.lastNet, 1) + '/mo</span></span>' +
    '<span class="stat" title="◆ political capital — grows faster with 👍 approval (cap ◆24)"><small>' + hudIcon("influence", "◆") + '</small>' + naCount("influence", G.influence, "floor") + ' <span class="sm mut">+' + tpInfluenceRate().toFixed(1) + '/mo</span></span>' +
    (window.tpLegChipHTML ? tpLegChipHTML() : "") +
    (G.invadeAt ? '<button class="stat chip down" id="tpThreat" title="Unprotected: invasion threat"><small>⚠️ UNPROTECTED</small>' + Math.max(0, G.invadeAt - G.day) + 'd</button>' : "") +
    '<span class="stat hud2" title="Economy: growth / inflation / jobless"><small>📈 ECON</small>' + e.growth.toFixed(1) + '% · 🔥' + e.infl.toFixed(1) + '% · 👷' + e.unemp.toFixed(1) + '%</span>' +
    hudMoreHTML("president, economy") +
    '<span class="speed"><button id="btnDay" title="Advance one day">+Day ▸</button>' +
    '<button id="btnPause" aria-label="Pause" class="' + (speed === 0 ? "sel" : "") + '">⏸</button>' +
    '<button data-speed="1" class="' + (speed === 1 ? "sel" : "") + '" title="Play: days tick by">▶</button>' +
    '<button data-speed="2" class="' + (speed === 2 ? "sel" : "") + '" title="Faster">▶▶</button>' +
    '<button data-speed="3" class="' + (speed === 3 ? "sel" : "") + '" title="Fastest">⏩</button></span>';
  naAnimateCounts();
  wireHudMore();
  document.getElementById("btnDay").onclick = function () { setSpeed(0); if (reshowEvent()) return; tickDay(); };
  document.getElementById("btnPause").onclick = function () { setSpeed(0); };
  if (document.getElementById("tpHudBill")) document.getElementById("tpHudBill").onclick = function () { tpOpenDebate(); };
  if (document.getElementById("tpThreat")) document.getElementById("tpThreat").onclick = function () { window.tpPolTab = "indep"; openScreen("politics"); };
  tpWire("[data-speed]", function (b) { b.onclick = function () { setSpeed(+b.getAttribute("data-speed")); reshowEvent(); }; });
}

// ---------- map ----------
function tpTileStyle(s) {
  var v, hue, sat;
  if (tpMapMode === "econ") return "background:linear-gradient(180deg,hsl(140,50%," + Math.round(58 - s.dev * 0.26) + "%),hsl(150,55%," + Math.round(42 - s.dev * 0.2) + "%))";
  if (tpMapMode === "invest") { v = Math.min(100, s.inv * 4);
    return "background:linear-gradient(180deg,hsl(45,85%," + Math.round(62 - v * 0.3) + "%),hsl(38,80%," + Math.round(46 - v * 0.24) + "%));color:" + (v > 55 ? "#2c1e04" : "#fff"); }
  // vote: your party's colour when you lead, grey-red when you trail
  var m = tpMargin(s).total, a = Math.min(1, Math.abs(m) / 20);
  if (m >= 0) { hue = G.party === "green" ? 150 : 218; return "background:linear-gradient(180deg,hsl(" + hue + "," + Math.round(25 + a * 50) + "%,50%),hsl(" + hue + "," + Math.round(30 + a * 50) + "%,34%))"; }
  return "background:linear-gradient(180deg,hsl(0," + Math.round(10 + a * 45) + "%,48%),hsl(0," + Math.round(12 + a * 45) + "%,32%))";
}
function tpTileVal(s) {
  if (tpMapMode === "econ") return Math.round(s.dev);
  if (tpMapMode === "invest") return s.inv >= 0.5 ? fmt(s.inv) : "";
  return Math.round(tpShare(s)) + "%";
}
function tpRenderMap() {
  if (["vote", "econ", "invest"].indexOf(tpMapMode) < 0) tpMapMode = "vote";
  var modes = [["vote", "🗳️", "Vote"], ["econ", "🏭", "Development"], ["invest", "💼", "Investment"]];
  var h = '<div class="mapwrap"' + mapBackdrop("tw") + '><div class="panel"><div class="maphead"><h2>🇹🇼 Taiwan</h2><span class="modes">' + modes.map(function (m) {
    return '<button data-tpmode="' + m[0] + '" class="' + (tpMapMode === m[0] ? "sel" : "") + '" title="' + m[2] + '" aria-label="' + m[2] + '">' + m[1] + '</button>';
  }).join("") + '</span></div>' +
    '<div class="tilegrid" style="grid-template-columns:repeat(8,1fr)" aria-label="Taiwan tile map">' + tpReg().map(function (s) {
      var sel = selected && selected.country === "TW" && selected.a === s.a;
      return '<button class="tile' + (s.a.length >= 3 ? " long" : "") + (sel ? " selected" : "") + '" data-tptile="' + s.a + '" style="grid-column:' + (s.x + 2) + ';grid-row:' + (s.y + 1) + ';' + tpTileStyle(s) +
        '" aria-label="' + s.n + '" title="' + s.n + '"><b>' + s.a + '</b><span>' + tpTileVal(s) + '</span></button>';
    }).join("") + '</div>' +
    '<div class="sm mut" style="text-align:center;margin-top:6px">' + (tpMapMode === "vote" ? tpParty().icon + ' your vote share · colour = you lead / 🔴 trail' : '22 counties & cities') + ' · tap = details</div></div></div>';
  var m = document.getElementById("main"), st = m.scrollTop; m.innerHTML = h; m.scrollTop = st;
  tpWire("[data-tpmode]", function (b) { b.onclick = function () { tpMapMode = b.getAttribute("data-tpmode"); tpRenderMap(); }; });
  tpWire("[data-tptile]", function (b) { b.onclick = function () { var s = tpFind(b.getAttribute("data-tptile")); selected = s; tpRenderMap(); openTpRegion(s); }; });
}

// ---------- dock ----------
var TP_DOCK = [["map", "🗺️", "Map"], ["budget", "🏛️", "Budget"], ["economy", "📈", "Economy"], ["politics", "🗳️", "Politics"],
  ["invest", "🏞️", "Regions"], ["diplo", "🤝", "Diplo"], ["menu", "☰", "Menu"]];
function tpRenderDock() {
  document.getElementById("dock").innerHTML = TP_DOCK.map(function (d) {
    var badge = (d[0] === "politics" && (G.nextElection - G.day <= 180 || tpNationalShare() < 50)) || (d[0] === "budget" && budgetUnderfunded().length) ? '<span class="badge">!</span>'
      : (d[0] === "menu" && window.journalCount && journalCount()) ? '<span class="badge">❗</span>' : "";
    var sel = sheetKind === d[0] || (d[0] === "invest" && sheetKind === "tpreg") || (d[0] === "menu" && ["news", "help", "journal"].indexOf(sheetKind) >= 0);
    return '<button data-dock="' + d[0] + '" class="' + (sel ? "sel" : "") + '" aria-label="' + d[2] + '"><span class="ic">' + uiIcon(d[0], d[1]) + '</span><span class="lbl">' + d[2] + '</span>' + badge + '</button>';
  }).join("");
  tpWire("[data-dock]", function (b) { b.onclick = function () { openScreen(b.getAttribute("data-dock")); }; });
  fitViewport();
}

// openScreen() in src/ui/sheet.js calls this first in Taiwan mode; true = handled here.
function tpOpenScreen(k) {
  if (k === "budget") openTpBudget(); else if (k === "diplo") openTpDiplo(); else if (k === "economy") openTpEconomy(); else if (k === "politics") openTpPolitics(); else if (k === "invest") openTpRegions();
  else if (k === "menu") openTpMenu(); else if (k === "help") openTpHelp();
  else if (k === "tpreg") { if (selected && selected.country === "TW") openTpRegion(selected); }
  else if (k === "end") { /* game-over card stays */ }
  else return false;
  return true;
}

// ---------- Economy ----------
function openTpEconomy() {
  var e = G.econ, gt = tpGrowthTarget();
  var tiles = [["📈 GROWTH", e.growth.toFixed(1) + "%", e.growth >= 3 ? "up" : e.growth < 1.5 ? "down" : "gold", "🎯 3%+"],
    ["🔥 INFLATION", e.infl.toFixed(1) + "%", e.infl > 3 ? "down" : "up", "🎯 ≤2%"],
    ["👷 JOBLESS", e.unemp.toFixed(1) + "%", e.unemp > 4.5 ? "down" : "up", "🎯 ≤3.7%"],
    ["💳 DEBT", fmt(G.debt), G.debt > 300 ? "down" : "gold", "💰 " + fmt(G.treasury)]];
  var hist = e.hist, W = 340, Hh = 110, lo = -1, hi = 7;
  function X(i) { return 26 + (W - 34) * (hist.length < 2 ? 0 : i / (hist.length - 1)); }
  function Y(v) { return 8 + (Hh - 26) * (1 - (clamp(v, lo, hi) - lo) / (hi - lo)); }
  function line(k, c) { return '<polyline fill="none" stroke="' + c + '" stroke-width="2.4" points="' + hist.map(function (p, i) { return X(i).toFixed(1) + "," + Y(p[k]).toFixed(1); }).join(" ") + '"/>'; }
  var chart = '<svg class="ecochart" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Growth, inflation and jobless history">' +
    [0, 3, 6].map(function (v) { return '<line x1="26" x2="' + (W - 8) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#2b3f61"/><text x="2" y="' + (Y(v) + 4) + '" fill="#9db1c9" font-size="10">' + v + '%</text>'; }).join("") +
    line("g", "#2dd4bf") + line("i", "#ff6f61") + line("f", "#e8b64c") + '</svg><div class="sm mut">🩵 📈 growth · 🔴 🔥 inflation · 🟡 👷 jobless</div>';
  var h = '<div class="ecotiles">' + tiles.map(function (t) { return '<div class="ecotile"><small>' + t[0] + '</small><span class="v ' + t[2] + '">' + t[1] + '</span><div class="z">' + t[3] + '</div></div>'; }).join("") + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>📊 ' + (hist.length - 1) + 'mo</h3>' + chart + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>📈 Trend growth → ' + gt.total.toFixed(1) + '%</h3>' + tpPartsHTML([["base", TP().economy.growth]].concat(gt.parts)) + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>💾 Chip industry ' + Math.round(G.chips) + '/100</h3>' +
      meterHTML("💾 silicon shield", G.chips, 0, 100, "#2dd4bf", Math.round(G.chips) + " · start " + TP().chips.start, TP().chips.start) +
      '<p class="sm mut" style="line-height:1.6">Follows 💾 Industry in the Budget. Above ' + TP().chips.start + ': 📈 +' + TP().chips.growth + ' and 🇺🇸🤝 a little each month per point. 🏗️ US plants lower it.</p></div>' +
    '<div class="kv"><div><small>💵 REVENUE − SPENDING</small>' + sgn(G.lastNet, 1) + '/mo</div><div><small>🇨🇳 MAINLAND $</small>' + fmt(tpMainlandBn()) + (G.screen ? ' · 🔍 screened' : '') + '</div></div>';
  openSheet("📈 Economy", h, "economy");
}

// ---------- Budget ----------
function openTpBudget() {
  var B = TP().budget;
  // Midnight Atlas: same budget look as the US sheet (header band, medallion rows with a gold track, detail folded)
  var h = maBudHead('Year ' + (1 + Math.floor(G.month / 12)) + ' · spending ' + fmt(tpSpend(), 1) + '/mo of ' + fmt(B.total) + ' · 💳 ' + fmt(G.debt), fmt(G.treasury), 'Treasury · ' + sgn(G.lastNet, 1) + '/mo', G.treasury < 0);
  h += B.sectors.map(function (c) {
    var mn = budgetMin(c.id), mnL = minLabelHTML(c.min, mn - c.min), low = G.budget[c.id] < mn && !tpSectorExempt(c.id);
    return '<div class="sector ma-budrow' + (low ? " warn" : "") + '"><div class="shead">' + medalHTML(c.id, c.icon) + '<b>' + c.name + '</b><span class="sm mut">min ' + mnL + (low ? ' · <span class="down">⚠️ underfunded 👍 −' + B.underfunded + '</span>' : "") + '</span></div>' +
      '<div class="stepper"><span class="grow">' + maTrack(G.budget[c.id], mn) + '<span class="sm mut">= ' + fmt(B.total * G.budget[c.id] / 100, 1) + '/mo · min ' + mnL + '</span></span>' +
      '<button data-tpbud="' + c.id + ':-1" aria-label="Decrease ' + c.name + ' by 1 percent">−</button><span class="val">' + G.budget[c.id] + '%</span>' +
      '<button data-tpbud="' + c.id + ':1" aria-label="Increase ' + c.name + ' by 1 percent">+</button></div>' +
      maFold("tw_" + c.id, '<div class="whyline">' + c.fx + '</div>') + '</div>';
  }).join("");
  h += '<div class="sector"><div class="shead"><b>🏦 Unspent (kept in the treasury)</b></div><div class="stepper"><span class="grow"><b>' + G.budget.reserve + '%</b> <span class="sm mut">+ taps take from here first</span></span></div></div>';
  openSheet("🏛️ Budget", h, "budget");
  wireMaFolds();
  tpWire("[data-tpbud]", function (b) { b.onclick = function () { var p = b.getAttribute("data-tpbud").split(":"); if (budgetShift(p[0], +p[1])) { openTpBudget(); tpRenderHUD(); tpRenderDock(); } }; });
}

// ---------- Diplo ----------
function openTpDiplo() {
  var P = TP(), Dp = P.diplomacy, list = P.partners;
  if (!list.some(function (p) { return p.id === tpDiploCountry; })) tpDiploCountry = list[0].id;
  var p = tpPartner(tpDiploCountry), d = G.dip[p.id], r = G.rel[p.id], need = tpDiploNeed(p.id), cn = p.id === "cn";
  var h = countryPickerHTML(list.map(function (x) { return [x.id, x.flag, x.name]; }), tpDiploCountry, "tw", "data-tpdtab") +
    '<div class="card" style="margin-bottom:9px"><h3>' + p.flag + ' ' + p.name + ' <span class="sm mut">🤝 ' + Math.round(r) + ' (→ ' + p.base + ')</span></h3>' +
    '<div class="sm" style="line-height:1.6">' + (d.deal > 0 ? '📦 deal ' + d.deal + 'd · 📈 +' + (Dp.deal.growth[p.id] || 0) + ' ' : "") + (d.tariff > 0 ? '🧾 our tariffs ' + d.tariff + 'd ' : "") +
      (d.deal <= 0 && d.tariff <= 0 ? '<span class="mut">no deal, no tariffs</span>' : "") + '</div>' +
    '<div class="btnrow"><button data-tpdip="' + p.id + ':summit" ' + (d.cd > 0 || G.influence < Dp.summit.cost ? "disabled" : "") + '>🤝 ' + (cn ? "Talks" : "Summit") + ' ◆' + Dp.summit.cost + (d.cd > 0 ? ' ⏳' + d.cd + 'd' : ' +' + Dp.summit.rel) + '</button>' +
    '<button data-tpdip="' + p.id + ':deal" ' + (d.deal > 0 || r < need || G.influence < Dp.deal.cost ? "disabled" : "") + '>📦 ' + (cn ? "Cross-strait deal" : "Trade deal") + ' ◆' + Dp.deal.cost + '</button>' +
    '<button data-tpdip="' + p.id + ':tariff">' + (d.tariff > 0 ? '🧾 Lift tariffs' : '🧾 Tariffs ' + Dp.tariff.rel) + '</button></div>';
  if (p.id === "us" || cn) {
    var pc = tpCanPact(p.id), Pa = TP().pact[p.id];
    h += '<div class="btnrow"><button data-tppact="' + p.id + '" ' + (pc.ok ? "" : "disabled") + '>' + (cn ? "🕊️ Peace agreement" : "🛡️ Protection pact") + ' ◆' + Pa.cost + (G.pact === p.id ? " ✅" : pc.ok ? "" : " · " + pc.why) + '</button></div>';
  }
  if (p.id === "us") {
    var A = Dp.arms, Pl = Dp.plant;
    h += '<div class="btnrow"><button data-tpdip="us:arms" ' + (myNation().cd.arms > 0 || G.influence < A.cost || G.treasury < A.money ? "disabled" : "") + '>🛡️ Arms ◆' + A.cost + ' + ' + fmt(A.money) + (myNation().cd.arms > 0 ? ' ⏳' + myNation().cd.arms + 'd' : '') + '</button>' +
      '<button data-tpdip="us:plant" ' + (myNation().cd.plant > 0 || G.influence < Pl.cost ? "disabled" : "") + '>🏗️ Chip plant in US ◆' + Pl.cost + (myNation().cd.plant > 0 ? ' ⏳' + myNation().cd.plant + 'd' : '') + '</button></div>' +
      '<p class="sm mut" style="line-height:1.6">🛡️ arms: 🇺🇸🤝 +' + A.rel + ', 🇨🇳🤝 ' + A.cnRel + ' (' + G.arms + ' bought) · 🏗️ plant: 🇺🇸🤝 +' + Pl.rel + ', 💾 ' + Pl.chips + ' · 🛡️ Defence and 💾 chips raise 🇺🇸🤝 each month</p>';
  }
  if (cn) {
    h += '<div class="btnrow"><button data-tpscreen="1" class="' + (G.screen ? "sel" : "") + '">🔍 Screen mainland money</button><button data-tpscreen="0" class="' + (!G.screen ? "sel" : "") + '">🔓 Allow it</button></div>' +
      '<p class="sm mut" style="line-height:1.6">🇨🇳 $ in Taiwan: ' + fmt(tpMainlandBn()) + '. Allowed: ' + fmt(Dp.mainland.amount) + ' every ' + Dp.mainland.every + ' months (🤝 > ' + Dp.mainland.needRel + '), 📈▲ 💭▼, 💰 autonomy▼. Screened: 🇨🇳🤝 ' + Dp.mainland.screenRel + '/mo.<br>' +
      '🤝 talks 💭 ' + Dp.cnWish.summit + ' · 📦 deal 💭 ' + Dp.cnWish.deal + ' (needs 🤝 ≥ ' + need + ', 💰 autonomy▼) · 🧾 tariffs 💭 +' + Dp.cnWish.tariff + ' (💰 autonomy▲)</p>';
  }
  h += '</div><p class="sm mut" style="line-height:1.6">📦 deal ' + Dp.deal.days + 'd (needs 🤝 ≥ ' + Dp.deal.needRel + ') · 🧾 tariffs 📈 ' + Dp.tariff.growth + ' · relations drift back toward base</p>';
  openSheet("🤝 Diplomacy", h, "diplo");
  wireCountryPicker("tw", "data-tpdtab", function (id) { tpDiploCountry = id; openTpDiplo(); });
  tpWire("[data-tpdip]", function (b) { b.onclick = function () { var q = b.getAttribute("data-tpdip").split(":"); if (tpDiplo(q[0], q[1])) { openTpDiplo(); tpRenderHUD(); } }; });
  tpWire("[data-tppact]", function (b) { b.onclick = function () { if (tpPact(b.getAttribute("data-tppact"))) { renderAll(); openTpDiplo(); } }; });
  tpWire("[data-tpscreen]", function (b) { b.onclick = function () { tpSetScreen(b.getAttribute("data-tpscreen") === "1"); openTpDiplo(); }; });
}

// ---------- Politics ----------
// Tabs like the US Politics screen, with the ◆ pill on every tab. 💭 / 🏛️ independence lives only on the
// Independence tab; other screens show at most a button's effect note.
function tpPoliticsTabs() {
  var t = [["election", "🗳️ Election"]];
  if (window.tpLegTabHTML) t.push(["legis", "🏛️ Legislature" + (window.tpLegBill && tpLegBill() ? " •" : "")]);
  t.push(["indep", "🇹🇼 Independence" + (G.invadeAt ? " !" : "")]);
  return t;
}
function openTpPolitics() {
  var tabs = tpPoliticsTabs();
  if (!tabs.some(function (t) { return t[0] === window.tpPolTab; })) window.tpPolTab = "election";
  var top = '<div class="tabs ptabs" role="tablist">' + tabs.map(function (t) {
      return '<button role="tab" data-tpptab="' + t[0] + '" aria-selected="' + (window.tpPolTab === t[0]) + '" class="' + (window.tpPolTab === t[0] ? "sel" : "") + '">' + t[1] + '</button>'; }).join("") + '</div>' +
    '<div class="infpill" title="Political capital: balance and monthly gain">◆ <b>' + Math.floor(G.influence) + '</b> <span class="sm mut">/ 24 · +' + tpInfluenceRate().toFixed(1) + '/mo</span></div>';
  var body = window.tpPolTab === "indep" ? tpIndepHTML() : window.tpPolTab === "legis" ? tpLegTabHTML() : tpElectionHTML();
  openSheet("🗳️ Politics", top + body, "politics");
  tpWire("[data-tpptab]", function (b) { b.onclick = function () {
    window.tpPolTab = b.getAttribute("data-tpptab"); document.getElementById("sheetBody").scrollTop = 0; openTpPolitics(); document.getElementById("sheetBody").scrollTop = 0; }; });
  if (window.tpPolTab === "indep") {
    tpWireSecurity(openTpPolitics);
    if (window.wireTaiwanCard) wireTaiwanCard(openTpPolitics);
  }
  if (window.tpPolTab === "legis" && window.tpWireLeg) tpWireLeg(openTpPolitics);
  tpWire("[data-tpr]", function (b) { b.onclick = function () { selected = tpFind(b.getAttribute("data-tpr")); openTpRegion(selected); }; });
}
function tpElectionHTML() {
  var party = tpParty(), share = tpNationalShare(), left = G.nextElection - G.day, at = tpApprovalTarget();
  var regs = tpReg().slice().sort(function (a, b) { return Math.abs(tpMargin(a).total) - Math.abs(tpMargin(b).total); });
  return '<div class="card goldcard" style="margin-bottom:9px"><h3>🗳️ ' + (G.termsWon >= 2 ? "Both elections won — reach Year 10" : "Presidential election " + (G.termsWon + 1) + "/2 in " + durStr(left)) + '</h3>' +
    meterHTML(party.icon + " " + party.name, share, 30, 70, share >= 50 ? "#2dd4bf" : "#ff6f61", share.toFixed(1) + "% of the vote · need 50%", 50) +
    '<p class="sm mut" style="line-height:1.6">Year 4 and Year 8, popular vote, the same day as the Legislative Yuan. Each region: 🧭 lean · 👍 approval · 📈 economy · 🧭 distance from your Taiwan line · 🚶 visits · 💼 investment · ⏳ terms in office.</p></div>' +
    '<div class="card" style="margin-bottom:9px"><h3>👍 Approval ' + Math.round(G.approval) + '% → ' + Math.round(at.total) + '%</h3>' + tpPartsHTML([["base", TP().approval.base]].concat(at.parts)) + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>🎯 Closest regions</h3>' + regs.slice(0, 6).map(function (s) {
      var sh = tpShare(s);
      return '<button class="row" data-tpr="' + s.a + '" style="width:100%;margin-bottom:4px"><span class="grow"><b>' + s.n + '</b> <span class="sm mut">👥 ' + s.pop + 'M</span></span><b class="' + (sh >= 50 ? "up" : "down") + '">' + sh.toFixed(1) + '%</b></button>';
    }).join("") + '</div>';
}
// Independence tab: the status bars and steps, security, and the wish region by region (the only place it is listed).
function tpIndepHTML() {
  var h = window.taiwanBarsHTML ? taiwanBarsHTML({ noPolicy: true }) : "";
  h += tpSecurityHTML();
  var regs = tpReg().slice().sort(function (a, b) { return taiwanWish(b.a) - taiwanWish(a.a); });
  h += '<div class="card" style="margin-bottom:9px"><h3>💭 Wish by region <span class="sm mut">your line ' + Math.round(tpStance()) + '</span></h3>' + regs.map(function (s) {
    var w = taiwanWish(s.a);
    return '<button class="row" data-tpr="' + s.a + '" style="width:100%;margin-bottom:4px"><span class="grow"><b>' + s.n + '</b> <span class="sm mut">👥 ' + s.pop + 'M</span></span><b class="' + (w >= 50 ? "gold" : "") + '">' + Math.round(w) + '</b></button>';
  }).join("") + '</div>';
  return h;
}

// ---------- Security: pact, army, invasion threat ----------
function tpSecurityHTML() {
  var Pa = TP().pact, Dm = TP().demil, R = TP().rearm, demil = tpDemil(), rc = tpCanRearm();
  var pact = G.pact === "us" ? "🛡️ US protection pact (lapses if 🇺🇸🤝 < " + Pa.us.lapseAt + ")" : G.pact === "cn" ? "🕊️ Peace agreement with Beijing (ends if you take a step or 🇨🇳🤝 < " + Pa.cn.lapseAt + ")" : "none";
  var h = '<div class="card' + (G.invadeAt ? " goldcard" : "") + '" style="margin-bottom:9px" id="tpSecurity"><h3>🛡️ Security</h3>' +
    '<div class="sm" style="line-height:1.7">🪖 Army: <b>' + (demil ? (G.rearmAt ? "rebuilding, ready in " + durStr(G.rearmAt - G.day) : "demilitarised") : "own armed forces") + '</b><br>' +
    '🤝 Protection: <b>' + pact + '</b><br>' + (G.invadeAt ? '<span class="down">⚠️ Unprotected: China could invade in ' + durStr(Math.max(0, G.invadeAt - G.day)) + '. Sign a pact in 🤝 Diplo.</span>' : "") + '</div>';
  if (!demil) h += '<button class="jchoice" data-tpsec="demil">🕊️ Demilitarise<br><span class="sm mut">🛡️ Defence → ' + Dm.defence + '% (the rest saved) · 🇨🇳🤝 +' + Dm.cnRel + ' · 🇺🇸🤝 ' + Dm.usRel +
    ' · 🛡️ military autonomy 0 · 🇨🇳 deal 📈 +' + Dm.dealBonus + '. Without a 🇺🇸 pact or 🇨🇳 peace agreement, China invades after ' + durStr(Dm.warn) + '.</span></button>';
  else if (!G.rearmAt) h += '<button class="jchoice" data-tpsec="rearm" ' + (rc.ok ? "" : "disabled") + '>🛡️ Rebuild the army ' + fmt(R.cost) + ' + ◆' + R.inf + '<br><span class="sm mut">ready in ' + durStr(R.days) + (rc.ok ? "" : " · " + rc.why) + '</span></button>';
  return h + '</div>';
}
function tpWireSecurity(reopen) {
  tpWire("[data-tpsec]", function (b) { b.onclick = function () {
    var ok = b.getAttribute("data-tpsec") === "demil" ? tpDemilitarise() : tpRearm();
    if (ok) { renderAll(); reopen(); } }; });
}

// ---------- Regions ----------
function openTpRegions() {
  var sorts = [["margin", "🗳️"], ["dev", "🏭"], ["pop", "👥"]];
  if (tpRegSort === "wish") tpRegSort = "margin";
  var key = function (s) { return tpRegSort === "margin" ? tpShare(s) : s[tpRegSort]; };
  var list = tpReg().slice().sort(function (a, b) { return tpRegSort === "margin" ? key(a) - key(b) : key(b) - key(a); });
  var h = '<div class="tabs" role="tablist" aria-label="Sort regions">' + sorts.map(function (s) {
    return '<button role="tab" data-tpsort="' + s[0] + '" class="' + (tpRegSort === s[0] ? "sel" : "") + '" aria-selected="' + (tpRegSort === s[0]) + '">' + s[1] + '</button>'; }).join("") + '</div>' +
    '<p class="sm mut">💰 ' + fmt(G.treasury) + ' · ◆' + Math.floor(G.influence) + ' · tap a region to act</p>' +
    list.map(function (s) {
      var sh = tpShare(s);
      return '<button class="row card" data-tpr="' + s.a + '" style="margin-bottom:6px"><span class="grow"><b>' + s.n + '</b> <span class="sm mut">' + s.kind + '</span><br>' +
        '<span class="sm">🗳️ <b class="' + (sh >= 50 ? "up" : "down") + '">' + sh.toFixed(1) + '%</b> · 🏭 ' + Math.round(s.dev) + ' · 👥 ' + s.pop + 'M' +
        (s.inv >= 0.5 ? ' · 💼 ' + fmt(s.inv) : "") + '</span></span><span>›</span></button>';
    }).join("");
  openSheet("🏞️ Regions", h, "invest");
  tpWire("[data-tpsort]", function (b) { b.onclick = function () { tpRegSort = b.getAttribute("data-tpsort"); openTpRegions(); }; });
  tpWire("[data-tpr]", function (b) { b.onclick = function () { selected = tpFind(b.getAttribute("data-tpr")); openTpRegion(selected); }; });
}

function openTpRegion(s) {
  var m = tpMargin(s), R = TP().region, sh = tpShare(s);
  var h = '<div class="kv" style="margin-bottom:9px"><div><small>🗳️ YOUR VOTE</small><b class="' + (sh >= 50 ? "up" : "down") + '">' + sh.toFixed(1) + '%</b></div>' +
    '<div><small>🏭 DEVELOPMENT</small>' + Math.round(s.dev) + ' · 👷 ' + s.unemp.toFixed(1) + '%</div>' +
    '<div><small>🏛️</small>' + s.kind + ' · ' + s.cap + ' · 👥 ' + s.pop + 'M</div>' +
    '<div><small>💼 INVESTED</small>' + fmt(s.inv, 1) + '</div></div>' +
    '<div class="sm mut" style="margin-bottom:9px;line-height:1.6">' + s.ind + '<br>' + s.res + ' · ' + s.geo + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>🗳️ Why ' + sgn(m.total, 1) + '</h3>' + tpPartsHTML(m.parts) + '</div>' +
    '<div class="card"><h3>Actions <span class="sm mut">◆' + Math.floor(G.influence) + ' · 💰 ' + fmt(G.treasury) + '</span></h3><div class="btnrow">' +
    '<button data-tpact="visit" ' + (s.visitCd > 0 || G.influence < R.visit.cost ? "disabled" : "") + '>🚶 Visit ◆' + R.visit.cost + (s.visitCd > 0 ? ' ⏳' + s.visitCd + 'd' : ' · 🗳️ +' + R.visit.margin) + '</button>' +
    '<button data-tpact="invest" ' + (G.treasury < R.invest.amount ? "disabled" : "") + '>💼 Invest ' + fmt(R.invest.amount) + '</button></div>' +
    '<p class="sm mut" style="line-height:1.6">🚶 margin +' + R.visit.margin + ' fading over ' + R.visit.days + 'd · 💼 🏭▲ 👷▼ and up to +' + R.invest.marginMax + ' margin</p></div>';
  openSheet("🇹🇼 " + s.n, artheadHTML(s) + h, "tpreg");
  tpWire("[data-tpact]", function (b) { b.onclick = function () {
    var ok = b.getAttribute("data-tpact") === "visit" ? tpVisit(s) : tpInvest(s);
    if (ok) { renderAll(); openTpRegion(s); } }; });
}

// ---------- Menu / Help / end ----------
function openTpMenu() {
  var items = [["news", "📰", "News", "events · monthly prints"], ["help", "❓", "Help", "🔣 legend · rules · 💾 save"],
    ["economy", "📈", "Economy", "📈" + G.econ.growth.toFixed(1) + "% 🔥" + G.econ.infl.toFixed(1) + "%"],
    ["politics", "🗳️", "Politics", "🗳️ " + tpNationalShare().toFixed(1) + "% · 👍 " + Math.round(G.approval) + "%"],
    ["invest", "🏞️", "Regions", "22 · 💰 " + fmt(G.treasury)],
    ["budget", "🏛️", "Budget", "💰 " + fmt(G.treasury) + " · " + sgn(G.lastNet, 1) + "/mo"],
    ["diplo", "🤝", "Diplo", TP().partners.length + " countries"],
    ["journal", "📔", "Journal", "goals · events" + (window.journalCount && journalCount() ? " · ❗" + journalCount() : "")]];
  var h = '<div class="menugrid">' + items.map(function (m) {
    return '<button class="menubtn" data-menu="' + m[0] + '" aria-label="' + m[2] + '"><span class="ic">' + uiIcon(m[0], m[1]) + '</span><span class="lbl">' + m[2] + '</span><span class="sub">' + m[3] + '</span></button>'; }).join("") + '</div>';
  h += '<button id="saveBtn" style="width:100%;margin-bottom:8px">💾 Save now</button><button id="restartBtn" style="width:100%">🔄 Restart</button>';
  openSheet("☰ Menu", h, "menu");
  tpWire("[data-menu]", function (b) { b.onclick = function () { openScreen(b.getAttribute("data-menu")); }; });
  tpWireSaveRestart();
}
function openTpHelp() {
  var V = TP().vote, R = TP().region;
  var h = '<div class="diagram"><b>🎯 Goal</b><br>Lead Taiwan for 10 years. 🗳️ Presidential elections in <b>Year 4 and Year 8</b>: 50%+ of the popular vote wins. Win both and reach Year 10.</div>' +
    '<div class="diagram"><b>🗳️ Each region</b> votes by 🧭 its lean (' + tpParty().icon + ' ' + tpParty().name + ' is stronger ' + (G.party === "green" ? "in the south" : "in the north and on the islands") + ') · 👍 approval · 📈 growth · 💭 how far its independence wish is from your line (' + Math.round(tpStance()) + ') · 🚶 visits · 💼 investment · ⏳ −' + V.fatigue + ' per term served.</div>' +
    '<div class="diagram"><b>👍 Approval</b> follows 📈 growth (3%+), 👷 jobs, 🔥 prices and 💭 the national wish vs your line. ◆ grows faster with approval.</div>' +
    '<div class="diagram"><b>🏛️ Legislative Yuan</b> 20 seats from the popular vote, elected with the president. A bill comes every 3–5 months and is debated for 30 days: lobby legislators for ◆ (n lobbies = ◆n²), 11 votes pass it, laws last 3 years. Propose your own bill for ◆' + TPL_PROPOSE_COST + ' every 6 months. In 🗳️ Politics → 🏛️ Legislature.</div>' +
    '<div class="diagram"><b>🏞️ Regions</b> 🚶 visit ◆' + R.visit.cost + ' (⏳' + R.visit.cooldown + 'd) · 💼 invest ' + fmt(R.invest.amount) + '.</div>' +
    '<div class="diagram"><b>🏛️ Budget</b> 🛡️ Defence (🇺🇸🤝▲ 🇨🇳🤝▼) · 💾 Industry (chip stock → 📈 and 🇺🇸🤝) · 🧑‍🤝‍🧑 Social (👍) · 🎓 Education (📈) · ⚡ Energy (🔥▼, shortages below the minimum). Below a minimum: 👍 −' + TP().budget.underfunded + '.</div>' +
    '<div class="diagram"><b>🤝 Diplo</b> 🇺🇸 🇨🇳 🇩🇪 🇲🇽: summits, trade deals (📈) and tariffs. 🇺🇸 arms and chip plants. 🇨🇳 cross-strait deal (📈 but 💰 autonomy▼, 💭▼) and 🔍 screening of mainland investment.</div>' +
    '<div class="diagram"><b>🇹🇼 The Taiwan question</b> 💭 independence wish drifts up over time · 🏛️ actual independence = 💰 economic + 🗳️ political + 🛡️ military autonomy + 📜 formal steps. In Politics you take the steps yourself (◆' + TP().question.stepCost + ', at most one a year): China answers with drills, then sanctions and a ⚓ blockade threat as independence grows.</div>' +
    '<div class="diagram"><b>🛡️ Security</b> 🕊️ Demilitarising frees the defence budget and warms China, but without a 🇺🇸 protection pact or a 🇨🇳 peace agreement China invades after ' + durStr(TP().demil.warn) + ' — game over.</div>' +
    '<div class="diagram"><b>🔣 Legend</b><br>👍 approval · 🗳️ vote share · 💭 independence wish · 🏛️ actual independence · ◆ political capital · 💰 treasury · 💳 debt · ⏳ cooldown</div>' +
    '<div class="diagram"><b>💾 Save</b> autosave each month (this browser only) · one slot</div>' +
    '<button id="saveBtn" style="width:100%;margin-bottom:8px">💾 Save now</button><button id="restartBtn" style="width:100%">🔄 Restart</button>';
  openSheet("❓ Help", h, "help");
  tpWireSaveRestart();
}
function tpWireSaveRestart() {
  document.getElementById("saveBtn").onclick = function () { saveGame(false); };
  document.getElementById("restartBtn").onclick = function () {
    closeSheet(); setSpeed(0); refreshLoadBtn(); document.getElementById("start").style.display = "flex"; document.querySelector("#start .wrap").scrollTop = 0; };
}
function openTaiwanEnd(title, detail) {
  var h = '<p style="line-height:1.7">' + detail + '</p><div class="kv" style="margin-bottom:9px"><div><small>🗳️ ELECTIONS</small>' + G.termsWon + '/2</div>' +
    '<div><small>👍 APPROVAL</small>' + Math.round(G.approval) + '%</div><div><small>📈 GROWTH</small>' + G.econ.growth.toFixed(1) + '%</div>' +
    '<div><small>🏛️ INDEPENDENCE</small>' + Math.round(taiwanActual()) + '</div></div><button id="againBtn" style="width:100%">🔄 New game</button>';
  window.showEndCard = function () {
    openSheet(title, (G.endKind === "twwin" ? "" : posterHTML("defeat", "Defeat")) + h, "end");
    document.getElementById("againBtn").onclick = function () { closeSheet(); document.getElementById("start").style.display = "flex"; document.querySelector("#start .wrap").scrollTop = 0; };
  };
  window.showEndCard(); renderAll();
}

Object.assign(window, { tpSecurityHTML, tpWireSecurity, tpRenderHUD, tpRenderMap, tpRenderDock, tpOpenScreen, openTpBudget, openTpDiplo, openTpEconomy, openTpPolitics, openTpRegions, openTpRegion,
  openTpMenu, openTpHelp, openTaiwanEnd });
