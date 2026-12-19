// China mode screens: HUD, province map, dock and every sheet (Budget, Economy, Politics, Provinces, Diplo,
// Menu, Help, province sheet, game over). Classic-script style like the other screens: builds HTML from G
// and publishes its functions on window. Rules live in src/systems/china.js; this file only shows them.
// The shared renderers in src/ui/hud.js and openScreen() in src/ui/sheet.js hand over to these when
// G.mode === "cn".

var cnMapMode = "happy", cnProvSort = "happy", cnMapView = "cn", cnProvTab = "cn", cnDiploCountry = "us"; // map / Provinces: 🇨🇳 China or 🇹🇼 Taiwan

function cnIsOn() { return !!(window.G && G.mode === "cn"); }
function cnFace(h) { return h >= 70 ? "😄" : h >= 55 ? "🙂" : h >= 40 ? "😐" : h >= 25 ? "😟" : "😠"; }
function cnPartsHTML(parts) {
  return parts.map(function (p) {
    return '<div class="sm" style="display:flex;justify-content:space-between;gap:8px"><span>' + p[0] + '</span><b class="' +
      (p[1] > 0 ? "up" : p[1] < 0 ? "down" : "") + '">' + sgn(p[1], 1) + '</b></div>';
  }).join("");
}
function wire(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

// ---------- HUD ----------
function cnRenderHUD() {
  cnEnsurePartners();
  var e = G.econ, left = Math.max(0, G.nextCongress - G.day), line = cnLine(), un = cnUnrestList(50).length;
  document.getElementById("hud").innerHTML =
    '<div class="stat" id="clockbox"><span class="date">' + hudIcon("clock", "📅") + ' ' + dateStr() + '</span>' +
    '<span class="sm mut">Y' + (1 + Math.floor(G.month / 12)) + '/10 · M' + (G.month + 1) + '/120</span>' +
    '<div id="termbar"><div id="termfill" style="width:' + Math.min(100, G.day / cnTotalDays() * 100) + '%"></div></div></div>' +
    '<span class="stat hud2" title="General Secretary and your line"><small>🇨🇳 LEADER</small>' + line.icon + ' You · ' + line.name + '</span>' +
    '<span class="stat" title="Party Congress: Year 5 and Year 10. ⭐ 50+ re-confirms you"><small>🏟️ ' + Math.min(cnGov().electionsToWin, G.congressesWon + 1) + '/' + cnGov().electionsToWin + '</small>' + (G.over ? "—" : left + "d") + '</span>' +
    '<span class="stat" title="⭐ Party confidence — 50 needed at each Congress"><small>⭐ PARTY</small>' + naCount("confidence", G.confidence, "int", G.confidence < 50 ? "down" : "up") + '</span>' +
    '<span class="stat" title="😊 Happiness of the people (population-weighted)"><small>😊</small><span class="' + (G.happy < 45 ? "down" : "") + '">' + cnFace(G.happy) + ' ' + Math.round(G.happy) + '</span></span>' +
    (un ? '<button class="stat" id="hudUnrest" title="Provinces with high unrest — open Provinces"><small>🔥 UNREST</small><span class="down">' + un + '</span></button>' : "") +
    (G.crash > 0 ? '<span class="stat" title="Property crash"><small>🏚️ CRASH</small><span class="down">' + G.crash + 'd</span></span>' : "") +
    '<span class="stat goldstat" title="Treasury"><small>' + hudIcon("treasury", "💰") + '</small>' + naCount("treasury", G.treasury, "money", "v " + (G.treasury < 0 ? "down" : "")) +
    ' <span class="sm ' + (G.lastNet >= 0 ? "up" : "down") + '">' + sgn(G.lastNet, 1) + '/mo</span></span>' +
    '<span class="stat" title="◆ political capital — grows faster with ⭐ confidence (cap ◆24)"><small>' + hudIcon("influence", "◆") + '</small>' + naCount("influence", G.influence, "floor") + ' <span class="sm mut">+' + cnInfluenceRate().toFixed(1) + '/mo</span></span>' +
    '<span class="stat hud2" title="Economy: growth / inflation / jobless"><small>📈 ECON</small>' + e.growth.toFixed(1) + '% · 🔥' + e.infl.toFixed(1) + '% · 👷' + e.unemp.toFixed(1) + '%</span>' +
    hudMoreHTML("leader, economy") +
    '<span class="speed"><button id="btnDay" title="Advance one day">+Day ▸</button>' +
    '<button id="btnPause" aria-label="Pause" class="' + (speed === 0 ? "sel" : "") + '">⏸</button>' +
    '<button data-speed="1" class="' + (speed === 1 ? "sel" : "") + '" title="Play: days tick by">▶</button>' +
    '<button data-speed="2" class="' + (speed === 2 ? "sel" : "") + '" title="Faster">▶▶</button>' +
    '<button data-speed="3" class="' + (speed === 3 ? "sel" : "") + '" title="Fastest">⏩</button></span>';
  var hu = document.getElementById("hudUnrest"); if (hu) hu.onclick = function () { cnProvSort = "unrest"; openScreen("invest"); };
  naAnimateCounts();
  wireHudMore();
  document.getElementById("btnDay").onclick = function () { setSpeed(0); if (reshowEvent()) return; tickDay(); };
  document.getElementById("btnPause").onclick = function () { setSpeed(0); };
  wire("[data-speed]", function (b) { b.onclick = function () { setSpeed(+b.getAttribute("data-speed")); reshowEvent(); }; });
}
function CP_partners() { return window.GameData.chinaPlay.partners; }

// ---------- map ----------
function cnTileBg(s) {
  var v;
  if (cnMapMode === "ideo") {
    var a = Math.abs(s.ideo), hue = s.ideo < 0 ? 272 : 30;
    return "background:linear-gradient(180deg,hsl(" + hue + "," + Math.round(42 + a * 0.45) + "%," + Math.round(56 - a * 0.24) + "%),hsl(" + hue + "," + Math.round(52 + a * 0.45) + "%," + Math.round(42 - a * 0.2) + "%))";
  }
  if (cnMapMode === "econ") return "background:linear-gradient(180deg,hsl(140,50%," + Math.round(58 - s.dev * 0.26) + "%),hsl(150,55%," + Math.round(42 - s.dev * 0.2) + "%))";
  if (cnMapMode === "invest") { v = Math.min(100, (s.inv + s.priv) * 4);
    return "background:linear-gradient(180deg,hsl(45,85%," + Math.round(62 - v * 0.3) + "%),hsl(38,80%," + Math.round(46 - v * 0.24) + "%));color:" + (v > 55 ? "#2c1e04" : "#fff"); }
  v = cnMapMode === "unrest" ? 100 - s.unrest : s.happy;
  var hue2 = Math.round(clamp((v - 30) * 3, 0, 130)); // 30 red · 55 yellow · 73+ green
  return "background:linear-gradient(180deg,hsl(" + hue2 + ",55%,52%),hsl(" + hue2 + ",60%,38%))";
}
function cnTileVal(s) {
  if (cnMapMode === "ideo") return Math.round(s.ideo);
  if (cnMapMode === "econ") return Math.round(s.dev);
  if (cnMapMode === "invest") return (s.inv + s.priv) >= 0.5 ? fmt(s.inv + s.priv) : "";
  if (cnMapMode === "unrest") return s.unrest >= 1 ? "🔥" + Math.round(s.unrest) : "";
  return Math.round(s.happy);
}
function cnTileHTML(s) {
  var cls = "tile" + (s.a.length >= 4 ? " long" : "") + (selected === s ? " selected" : "");
  var flag = s.sar ? "SAR" : s.unrest >= 60 ? "🔥" : "";
  return '<button class="' + cls + '" data-cntile="' + s.a + '" style="grid-column:' + (s.x + 2) + ';grid-row:' + (s.y + 1) + ';' + cnTileBg(s) +
    '" aria-label="' + s.n + ' (' + s.kind + ')" title="' + s.n + '">' + (flag ? '<span class="flag">' + flag + '</span>' : "") +
    '<b>' + s.a + '</b><span>' + cnTileVal(s) + '</span></button>';
}
function cnRenderMap() {
  var modes = [["happy", "😊", "Happiness"], ["unrest", "🔥", "Unrest"], ["econ", "🏭", "Development"], ["ideo", "🧭", "Stance"], ["invest", "💼", "Investment"]];
  var tw = cnMapView === "tw" && window.twCnMapHTML;
  var views = '<span class="modes">' + [["cn", "🇨🇳", "China"], ["tw", "🇹🇼", "Taiwan"]].map(function (v) {
    return '<button data-cnview="' + v[0] + '" class="' + (cnMapView === v[0] ? "sel" : "") + '" title="' + v[2] + '" aria-label="' + v[2] + ' map">' + v[1] + '</button>'; }).join("") + '</span>';
  var h = '<div class="mapwrap"' + mapBackdrop(tw ? "tw" : "cn") + '><div class="panel"><div class="maphead">' + views + (tw ? '<h2>🏭 Mainland investment</h2>' : '<span class="modes">' + modes.map(function (m) {
    return '<button data-cnmode="' + m[0] + '" class="' + (cnMapMode === m[0] ? "sel" : "") + '" title="' + m[2] + '" aria-label="' + m[2] + '">' + m[1] + '</button>';
  }).join("") + '</span>') + '</div>' + (tw ? twCnMapHTML() :
    '<div class="tilegrid" style="grid-template-columns:repeat(10,1fr)" aria-label="China tile map">' + cnProv().map(cnTileHTML).join("") + '</div>' +
    '<div class="sm mut" style="text-align:center;margin-top:6px">22 provinces · 5 autonomous regions · 4 municipalities · 2 SARs · tap = details</div>') + '</div></div>';
  var m = document.getElementById("main"), st = m.scrollTop; m.innerHTML = h; m.scrollTop = st;
  wire("[data-cnview]", function (b) { b.onclick = function () { cnMapView = b.getAttribute("data-cnview"); selected = null; cnRenderMap(); }; });
  if (tw) wireTwTiles();
  wire("[data-cnmode]", function (b) { b.onclick = function () { cnMapMode = b.getAttribute("data-cnmode"); cnRenderMap(); }; });
  wire("[data-cntile]", function (b) { b.onclick = function () { var s = cnFind(b.getAttribute("data-cntile")); selected = s; cnRenderMap(); openCnProvince(s); }; });
}
function cnFind(a) { return cnProv().filter(function (x) { return x.a === a; })[0]; }

// ---------- dock ----------
var CN_DOCK = [["map", "🗺️", "Map"], ["budget", "🏛️", "Budget"], ["economy", "📈", "Economy"], ["politics", "🗳️", "Politics"],
  ["invest", "🏞️", "Provinces"], ["diplo", "🤝", "Diplo"], ["menu", "☰", "Menu"]];
function cnRenderDock() {
  document.getElementById("dock").innerHTML = CN_DOCK.map(function (d) {
    var badge = (d[0] === "budget" && cnUnderfunded().length) || (d[0] === "politics" && (G.confidence < 50 || G.nextCongress - G.day <= 180)) ||
      (d[0] === "invest" && cnUnrestList(50).length) || (d[0] === "economy" && (G.crash > 0 || G.econ.infl >= 4)) ? '<span class="badge">!</span>'
      : (d[0] === "menu" && window.journalCount && journalCount()) ? '<span class="badge">❗</span>' : ""; // 📔 open Journal decisions
    var sel = sheetKind === d[0] || (d[0] === "invest" && sheetKind === "cnprov") || (d[0] === "menu" && ["news", "help", "journal"].indexOf(sheetKind) >= 0);
    return '<button data-dock="' + d[0] + '" class="' + (sel ? "sel" : "") + '" aria-label="' + d[2] + '"><span class="ic">' + uiIcon(d[0], d[1]) + '</span><span class="lbl">' + d[2] + '</span>' + badge + '</button>';
  }).join("");
  wire("[data-dock]", function (b) { b.onclick = function () { openScreen(b.getAttribute("data-dock")); }; });
  fitViewport();
}

// openScreen() in src/ui/sheet.js calls this first in China mode; true = handled here.
function cnOpenScreen(k) {
  if (k === "budget") openCnBudget(); else if (k === "economy") openCnEconomy(); else if (k === "politics") openCnParty();
  else if (k === "invest") openCnProvinces(); else if (k === "diplo") openCnDiplo(); else if (k === "menu") openCnMenu();
  else if (k === "help") openCnHelp(); else if (k === "cnprov") { if (selected && selected.country === "CN") openCnProvince(selected); }
  else if (k === "twregion") { if (selected && selected.twa && window.openCnTwRegion) openCnTwRegion(selected.twa); }
  else if (k === "end") { /* game-over card stays */ }
  else return false;
  return true;
}

// ---------- Budget ----------
function openCnBudget() {
  var B = window.GameData.chinaPlay.budget;
  // Midnight Atlas: same budget look as the US sheet (header band, medallion rows with a gold track, detail folded)
  var h = maBudHead('Year ' + (1 + Math.floor(G.month / 12)) + ' · ' + fmt(B.total) + '/mo · 💳 ' + fmt(G.debt), fmt(G.treasury), 'Treasury · ' + sgn(G.lastNet, 1) + '/mo', G.treasury < 0);
  h += B.sectors.map(function (c) {
    var mn = cnSectorMin(c.id), mnL = minLabelHTML(c.min, mn - c.min, '📜'), low = G.budget[c.id] < mn;
    return '<div class="sector ma-budrow' + (low ? " warn" : "") + '"><div class="shead">' + medalHTML(c.id, c.icon) + '<b>' + c.name + '</b><span class="sm mut">min ' + mnL + (low ? ' · <span class="down">⚠️ underfunded</span>' : "") + '</span></div>' +
      (c.id === "energy" ? '<div class="btnrow"><button data-cngreen="1" class="' + (G.greenDev ? "sel" : "") + '">🌱 Green ' + Math.round(G.greenStock) + '</button><button data-cngreen="0" class="' + (!G.greenDev ? "sel" : "") + '">⛏️ Coal</button></div>' : "") +
      '<div class="stepper"><span class="grow">' + maTrack(G.budget[c.id], mn) + '<span class="sm mut">= ' + fmt(B.total * G.budget[c.id] / 100, 1) + '/mo · min ' + mnL + '</span></span>' +
      '<button data-cnbud="' + c.id + ':-1" aria-label="Decrease ' + c.name + ' by 1 percent">−</button><span class="val">' + G.budget[c.id] + '%</span>' +
      '<button data-cnbud="' + c.id + ':1" aria-label="Increase ' + c.name + ' by 1 percent">+</button></div>' +
      maFold("cn_" + c.id, '<div class="whyline">' + c.fx + '</div>') + '</div>';
  }).join("");
  h += '<div class="sector"><div class="shead"><b>🏦 Unspent (kept in the treasury)</b></div><div class="stepper"><span class="grow"><b>' + G.budget.reserve + '%</b> <span class="sm mut">+ taps take from here first</span></span></div></div>';
  openSheet("🏛️ Budget", h, "budget");
  wireMaFolds();
  wire("[data-cnbud]", function (b) { b.onclick = function () { var p = b.getAttribute("data-cnbud").split(":"); if (cnBudgetShift(p[0], +p[1])) { openCnBudget(); cnRenderHUD(); } }; });
  wire("[data-cngreen]", function (b) { b.onclick = function () { cnSetGreen(b.getAttribute("data-cngreen") === "1"); openCnBudget(); }; });
}

// ---------- Economy ----------
function openCnEconomy() {
  var e = G.econ, risk = G.propertyRisk;
  var tiles = [["📈 GROWTH", e.growth.toFixed(1) + "%", e.growth >= 4 ? "up" : e.growth < 2.5 ? "down" : "gold", "🎯 4%+"],
    ["🔥 INFLATION", e.infl.toFixed(1) + "%", e.infl > 3.5 ? "down" : e.infl < -0.5 ? "down" : "up", "🎯 0–3%"],
    ["👷 JOBLESS", e.unemp.toFixed(1) + "%", e.unemp > 6 ? "down" : "up", "🎯 ≤5.5%"],
    ["💳 DEBT", fmt(G.debt), G.debt > 4800 ? "down" : "gold", "⚠️ 4,800+"],
    ["🏚️ PROPERTY", G.crash > 0 ? "CRASH" : risk >= 70 ? "HIGH" : risk >= 45 ? "WARM" : "CALM", G.crash > 0 || risk >= 70 ? "down" : risk >= 45 ? "gold" : "up", G.crash > 0 ? G.crash + "d left" : "risk"],
    ["🌱 GREEN", Math.round(G.greenStock), G.greenDev ? "up" : "gold", G.greenDev ? "🌱 on" : "⛏️ coal"]];
  var hist = e.hist, W = 340, Hh = 110, lo = -1, hi = 8;
  function X(i) { return 26 + (W - 34) * (hist.length < 2 ? 0 : i / (hist.length - 1)); }
  function Y(v) { return 8 + (Hh - 26) * (1 - (clamp(v, lo, hi) - lo) / (hi - lo)); }
  function line(k, c) { return '<polyline fill="none" stroke="' + c + '" stroke-width="2.4" points="' + hist.map(function (p, i) { return X(i).toFixed(1) + "," + Y(p[k]).toFixed(1); }).join(" ") + '"/>'; }
  var chart = '<svg class="ecochart" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Growth, inflation and jobless history">' +
    [0, 4, 8].map(function (v) { return '<line x1="26" x2="' + (W - 8) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#2b3f61"/><text x="2" y="' + (Y(v) + 4) + '" fill="#9db1c9" font-size="10">' + v + '%</text>'; }).join("") +
    line("g", "#2dd4bf") + line("i", "#ff6f61") + line("f", "#e8b64c") + '</svg><div class="sm mut">🩵 📈 growth · 🔴 🔥 inflation · 🟡 👷 jobless</div>';
  var h = '<div class="ecotiles">' + tiles.map(function (t) { return '<div class="ecotile"><small>' + t[0] + '</small><span class="v ' + t[2] + '">' + t[1] + '</span><div class="z">' + t[3] + '</div></div>'; }).join("") + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>📊 ' + (hist.length - 1) + 'mo</h3>' + chart + '</div>' +
    '<div class="diagram">Levers: 🛣️ infrastructure (📈▲ but 🏚️▲) · 🎓 education (slow 📈) · ⚡ energy · 💼 province investment · 📜 policies · 📦 trade deals<br>' +
    '<span class="sm mut">🏚️ property risk rises with heavy 🛣️ spending and fast growth; 💳 debt repayment and 🏚️ Property rescue calm it. At 85+ a crash can hit.</span></div>';
  openSheet("📈 Economy", h, "economy");
}

// ---------- Politics ----------
// 🗳️ Politics screen, in tabs like the US and Taiwan Politics screens: 🏟️ Party Congress (staying in power) · 📜 Policies (the
// laws) · 🇹🇼 Taiwan (the country question — the only place the independence bars show in a China game).
window.cnPolTab = "congress";
function openCnParty() {
  var tabs = [["congress", "🏟️ Congress"], ["policies", "📜 Policies"], ["taiwan", "🇹🇼 Taiwan"]];
  if (!tabs.some(function (t) { return t[0] === window.cnPolTab; })) window.cnPolTab = "congress";
  var top = '<div class="tabs ptabs" role="tablist">' + tabs.map(function (t) {
      return '<button role="tab" data-cnptab2="' + t[0] + '" aria-selected="' + (window.cnPolTab === t[0]) + '" class="' + (window.cnPolTab === t[0] ? "sel" : "") + '">' + t[1] + '</button>'; }).join("") + '</div>' +
    '<div class="infpill" title="Influence: balance">◆ <b>' + Math.floor(G.influence) + '</b> <span class="sm mut">/ 24</span></div>';
  var tab = window.cnPolTab;
  var body = tab === "policies" ? cnPoliciesHTML() : tab === "taiwan" ? (window.taiwanBarsHTML ? taiwanBarsHTML() : "") : cnCongressHTML();
  openSheet("🗳️ Politics", top + body, "politics");
  wire("[data-cnptab2]", function (b) { b.onclick = function () {
    window.cnPolTab = b.getAttribute("data-cnptab2"); document.getElementById("sheetBody").scrollTop = 0; openCnParty(); document.getElementById("sheetBody").scrollTop = 0; }; });
  if (tab === "congress") {
    document.getElementById("cnRally").onclick = function () { if (cnRally()) { openCnParty(); cnRenderHUD(); } };
    document.getElementById("cnPurge").onclick = function () { if (cnPurge()) { openCnParty(); cnRenderHUD(); } };
  }
  if (tab === "policies") wire("[data-cnpol]", function (b) { b.onclick = function () { if (cnTogglePolicy(b.getAttribute("data-cnpol"))) { openCnParty(); cnRenderHUD(); } }; });
  if (tab === "taiwan" && window.wireTaiwanCard) wireTaiwanCard(openCnParty);
}
function cnCongressHTML() {
  var ct = cnConfidenceTarget(), P = window.GameData.chinaPlay.party, need = cnGov().winTarget, left = G.nextCongress - G.day;
  return '<div class="card goldcard" style="margin-bottom:9px"><h3>🏟️ Party Congress ' + Math.min(cnGov().electionsToWin, G.congressesWon + 1) + '/' + cnGov().electionsToWin + ' in ' + left + 'd</h3>' +
    meterHTML("⭐ Confidence", G.confidence, 0, 100, G.confidence >= need ? "#2dd4bf" : "#ff6f61", Math.round(G.confidence) + " → " + Math.round(ct.total) + " · need " + need, need) +
    '<p class="sm mut" style="line-height:1.6">Year 5 and Year 10. ⭐ ' + need + '+ re-confirms you; the second one wins. ⭐ ≤' + P.removeAt + ' after a warning = the Politburo votes.</p></div>' +
    '<div class="card" style="margin-bottom:9px"><h3>⭐ Why ' + Math.round(ct.total) + '</h3>' + cnPartsHTML([["base", P.base]].concat(ct.parts)) + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>🎖️ Party actions <span class="sm mut">◆' + Math.floor(G.influence) + '</span></h3>' +
    '<div class="btnrow"><button id="cnRally" ' + (G.rallyCd > 0 || G.influence < P.rally.cost ? "disabled" : "") + '>🎖️ Rally cadres ◆' + P.rally.cost + ' · ⭐ +' + (P.rally.gain * Math.pow(0.75, G.rallyUses)).toFixed(1) + (G.rallyCd > 0 ? " · ⏳" + G.rallyCd + "d" : "") + '</button>' +
    '<button id="cnPurge" ' + (G.purgeCd > 0 || G.influence < P.purge.cost ? "disabled" : "") + '>🧹 Anti-corruption ◆' + P.purge.cost + ' · ⭐ +' + P.purge.gain + ' 😊▲ 📈▼' + (G.purgeCd > 0 ? " · ⏳" + G.purgeCd + "d" : "") + '</button></div></div>';
}
function cnPoliciesHTML() {
  return '<div class="card"><h3>📜 Policies</h3>' + window.GameData.chinaPlay.policies.map(function (p) {
      var on = cnHas(p.id), cd = G.polCd[p.id] || 0;
      return '<div class="row"><span class="grow"><b>' + p.icon + ' ' + p.name + '</b>' + (on ? ' <span class="up">✓ in force</span>' : "") + '<br><span class="sm mut">' + p.desc + ' · ' + p.fx + '</span></span>' +
        '<button data-cnpol="' + p.id + '" ' + (!on && (cd > 0 || G.influence < p.cost) ? "disabled" : "") + '>' + (on ? "Repeal" : cd > 0 ? "⏳" + cd + "d" : "◆" + p.cost) + '</button></div>';
    }).join("") + '</div>';
}

// ---------- Provinces list ----------
function openCnProvinces() {
  var tabs = '<div class="tabs" role="tablist" aria-label="Country">' + [["cn", "🇨🇳 Provinces"], ["tw", "🇹🇼 Taiwan"]].map(function (t) {
    return '<button role="tab" data-cnptab="' + t[0] + '" class="' + (cnProvTab === t[0] ? "sel" : "") + '" aria-selected="' + (cnProvTab === t[0]) + '">' + t[1] + '</button>'; }).join("") + '</div>';
  if (cnProvTab === "tw" && window.twCnListHTML) {
    openSheet("🏞️ Provinces · 🇹🇼", tabs + twCnListHTML(), "invest");
    wire("[data-cnptab]", function (b) { b.onclick = function () { cnProvTab = b.getAttribute("data-cnptab"); openCnProvinces(); }; });
    wireTwRows(); return;
  }
  var sorts = [["happy", "😊"], ["unrest", "🔥"], ["dev", "🏭"], ["pop", "👥"]];
  var list = cnProv().slice().sort(function (a, b) { return cnProvSort === "happy" ? a.happy - b.happy : b[cnProvSort] - a[cnProvSort]; });
  var h = '<div class="tabs" role="tablist" aria-label="Sort provinces">' + sorts.map(function (s) {
    return '<button role="tab" data-cnsort="' + s[0] + '" class="' + (cnProvSort === s[0] ? "sel" : "") + '" aria-selected="' + (cnProvSort === s[0]) + '">' + s[1] + '</button>'; }).join("") + '</div>' +
    '<p class="sm mut">💰 ' + fmt(G.treasury) + ' · 🏢 private ' + fmt(G.privCap, 1) + ' · ◆' + Math.floor(G.influence) + ' · tap a province to act</p>' +
    list.map(function (s) {
      return '<button class="row card" data-cnp="' + s.a + '" style="margin-bottom:6px"><span class="grow"><b>' + s.n + '</b> <span class="sm mut">' + s.kind + '</span><br>' +
        '<span class="sm">' + cnFace(s.happy) + ' ' + Math.round(s.happy) + (s.unrest >= 1 ? ' · 🔥 ' + Math.round(s.unrest) : "") + ' · 🏭 ' + Math.round(s.dev) + ' · 👥 ' + s.pop + 'M' +
        ((s.inv + s.priv) >= 0.5 ? ' · 💼 ' + fmt(s.inv + s.priv) : "") + '</span></span><span>›</span></button>';
    }).join("");
  openSheet("🏞️ Provinces", tabs + h, "invest");
  wire("[data-cnptab]", function (b) { b.onclick = function () { cnProvTab = b.getAttribute("data-cnptab"); openCnProvinces(); }; });
  wire("[data-cnsort]", function (b) { b.onclick = function () { cnProvSort = b.getAttribute("data-cnsort"); openCnProvinces(); }; });
  wire("[data-cnp]", function (b) { b.onclick = function () { selected = cnFind(b.getAttribute("data-cnp")); openCnProvince(selected); }; });
}

// ---------- one province ----------
function openCnProvince(s) {
  var t = cnHappyTarget(s), P = window.GameData.chinaPlay.province, H = window.GameData.chinaPlay.happiness;
  var h = '<div class="kv" style="margin-bottom:9px"><div><small>😊 HAPPINESS</small><b>' + cnFace(s.happy) + ' ' + Math.round(s.happy) + '</b> → ' + Math.round(t.total) + '</div>' +
    '<div><small>🔥 UNREST</small><b class="' + (s.unrest >= 50 ? "down" : "") + '">' + Math.round(s.unrest) + '</b>' + (s.happy < H.unrestBelow ? ' ▲' : "") + '</div>' +
    '<div><small>🏭 DEVELOPMENT</small>' + Math.round(s.dev) + ' · 👷 ' + s.unemp.toFixed(1) + '%</div>' +
    '<div><small>🧭 STANCE</small>' + sgn(Math.round(s.ideo)) + ' · 👥 ' + s.pop + 'M</div>' +
    '<div><small>💼 INVESTED</small>🏛️ ' + fmt(s.inv, 1) + ' · 🏢 ' + fmt(s.priv, 1) + '</div>' +
    '<div><small>🏙️ CAPITAL</small>' + s.cap + (s.sar ? ' · SAR' : "") + '</div></div>' +
    '<div class="sm mut" style="margin-bottom:9px;line-height:1.6">' + s.ind + '<br>' + s.res + ' · ' + s.geo + '</div>' +
    '<div class="card" style="margin-bottom:9px"><h3>😊 Why ' + Math.round(t.total) + '</h3>' + cnPartsHTML([["base", H.base]].concat(t.parts)) + '</div>' +
    '<div class="card"><h3>Actions <span class="sm mut">◆' + Math.floor(G.influence) + ' · 💰 ' + fmt(G.treasury) + '</span></h3>' +
    '<div class="btnrow"><button data-cnact="soe" ' + (G.treasury < P.invest ? "disabled" : "") + '>🏛️ State firm ' + fmt(P.invest) + '</button>' +
    '<button data-cnact="priv" ' + (G.influence < P.priv.cost || G.privCap < P.priv.cap ? "disabled" : "") + '>🏢 Private ' + fmt(P.invest) + ' ◆' + P.priv.cost + '</button>' +
    '<button data-cnact="tour" ' + (s.tourCd > 0 || G.influence < P.tour.cost ? "disabled" : "") + '>🚶 Tour ◆' + P.tour.cost + (s.tourCd > 0 ? ' ⏳' + s.tourCd + 'd' : "") + '</button></div>' +
    (s.unrest >= 30 ? '<div class="btnrow"><button data-cnact="concede">🤝 Concede ◆' + P.concede.cost + ' + ' + fmt(P.concede.money) + '</button><button data-cnact="crack">🛡️ Crack down</button></div>' : "") +
    '<p class="sm mut" style="line-height:1.6">🏛️ from the treasury, adds a little debt · 🏢 uses private capital, pulls the stance to market · 🚶 😊 +' + H.tour + ' fading over ' + H.tourDays + 'd</p></div>';
  openSheet(s.n, artheadHTML(s) + h, "cnprov");
  wire("[data-cnact]", function (b) { b.onclick = function () {
    var a = b.getAttribute("data-cnact"), ok = a === "soe" ? cnInvest(s, "soe") : a === "priv" ? cnInvest(s, "priv") : a === "tour" ? cnTour(s) : a === "concede" ? cnConcede(s) : cnCrackdown(s);
    if (ok) { openCnProvince(s); cnRenderHUD(); cnRenderMap(); } }; });
}

// ---------- Diplo ----------
function openCnDiplo() {
  var Dp = window.GameData.chinaPlay.diplomacy;
  var list = CP_partners();
  if (!list.some(function (p) { return p.id === cnDiploCountry; })) cnDiploCountry = list[0].id;
  var h = countryPickerHTML(list.map(function (p) { return [p.id, p.flag, p.name]; }), cnDiploCountry, "cn", "data-cndtab") +
    list.filter(function (p) { return p.id === cnDiploCountry; }).map(function (p) {
    var d = G.dip[p.id], r = G.rel[p.id];
    return '<div class="card" style="margin-bottom:9px"><h3>' + p.flag + ' ' + p.name + ' <span class="sm mut">🤝 ' + Math.round(r) + ' (→ ' + p.base + ')</span></h3>' +
      '<div class="sm" style="line-height:1.6">' + (d.deal > 0 ? '📦 deal ' + d.deal + 'd · ' : "") + (d.tariff > 0 ? '🧾 our tariffs ' + d.tariff + 'd · ' : "") +
      (d.their ? '<span class="down">↩️ their tariffs (🤝 ≤ ' + Dp.theirTariffAt + ') 📈 ' + Dp.theirTariffGrowth + '</span>' : '<span class="mut">no tariffs on us</span>') + '</div>' +
      '<div class="btnrow"><button data-cndip="' + p.id + ':summit" ' + (d.cd > 0 || G.influence < Dp.summit.cost ? "disabled" : "") + '>🤝 Summit ◆' + Dp.summit.cost + (d.cd > 0 ? ' ⏳' + d.cd + 'd' : ' +' + Dp.summit.rel) + '</button>' +
      '<button data-cndip="' + p.id + ':deal" ' + (d.deal > 0 || r < Dp.deal.needRel || G.influence < Dp.deal.cost ? "disabled" : "") + '>📦 Trade deal ◆' + Dp.deal.cost + '</button>' +
      '<button data-cndip="' + p.id + ':tariff">' + (d.tariff > 0 ? '🧾 Lift tariffs' : '🧾 Tariffs ' + Dp.tariff.rel) + '</button></div></div>';
  }).join("") + '<p class="sm mut" style="line-height:1.6">📦 deal: 📈 +' + Dp.deal.growth + ' for ' + Dp.deal.days + 'd (needs 🤝 ≥ ' + Dp.deal.needRel + ') · 🧾 tariffs: 🤝 ' + Dp.tariff.rel + ', ⭐ +' + Dp.tariff.conf + ', 📈 ' + Dp.tariff.growth + ' · 🛡️ crackdowns and 📹/🔬 policies cool 🇺🇸🇩🇪</p>';
  if (cnDiploCountry === "tw" && G.rel.tw != null) h += '<p class="sm mut">🇹🇼 summit 💭 −1 · trade deal 💭 −2 · tariffs 💭 +2 · Taiwan\'s status and Beijing\'s policy: 🗳️ Politics → 🇹🇼 Taiwan</p>';
  openSheet("🤝 Diplomacy", h, "diplo");
  wireCountryPicker("cn", "data-cndtab", function (id) { cnDiploCountry = id; openCnDiplo(); });
  wire("[data-cndip]", function (b) { b.onclick = function () { var p = b.getAttribute("data-cndip").split(":"); if (cnDiplo(p[0], p[1])) { openCnDiplo(); cnRenderHUD(); } }; });
}

// ---------- Menu / Help / end ----------
function openCnMenu() {
  var items = [["news", "📰", "News", "events · monthly prints"], ["help", "❓", "Help", "🔣 legend · rules · 💾 save"],
    ["budget", "🏛️", "Budget", "💰 " + fmt(G.treasury) + " · " + sgn(G.lastNet, 1) + "/mo"],
    ["economy", "📈", "Economy", "📈" + G.econ.growth.toFixed(1) + "% 🔥" + G.econ.infl.toFixed(1) + "%"],
    ["politics", "🗳️", "Politics", "⭐ " + Math.round(G.confidence) + " · 🏟️ " + (G.nextCongress - G.day) + "d"],
    ["invest", "🏞️", "Provinces", "😊 " + Math.round(G.happy) + " · 🔥 " + cnUnrestList(50).length],
    ["diplo", "🤝", "Diplo", CP_partners().length + " countries"],
    ["journal", "📔", "Journal", journalCount() ? "❗ " + journalCount() + " · 🎯 goals" : "🎯 goals · ❗ events"]];
  var h = '<div class="menugrid">' + items.map(function (m) {
    return '<button class="menubtn" data-menu="' + m[0] + '" aria-label="' + m[2] + '"><span class="ic">' + uiIcon(m[0], m[1]) + '</span><span class="lbl">' + m[2] + '</span><span class="sub">' + m[3] + '</span></button>'; }).join("") + '</div>';
  h += '<button id="saveBtn" style="width:100%;margin-bottom:8px">💾 Save now</button><button id="restartBtn" style="width:100%">🔄 Restart</button>';
  openSheet("☰ Menu", h, "menu");
  wire("[data-menu]", function (b) { b.onclick = function () { openScreen(b.getAttribute("data-menu")); }; });
  cnWireSaveRestart();
}

function openCnHelp() {
  var P = window.GameData.chinaPlay;
  var h = '<div class="diagram"><b>🎯 Goal</b><br>Lead China for 10 years. 🏟️ The Party Congress meets in <b>Year 5 and Year 10</b>: ⭐ confidence ' + cnGov().winTarget + '+ re-confirms you; the second one wins.<br>' +
    '⭐ ≤' + P.party.warnAt + ' = warning · ⭐ ≤' + P.party.removeAt + ' after it = Politburo vote (◆6 buys time).</div>' +
    '<div class="diagram"><b>⭐ Confidence</b> follows 📈 growth (4%+), 😊 happiness (55+), 🔥 calm provinces, 💳 debt, 💰 treasury, 📜 policies. 🎖️ rally ◆' + P.party.rally.cost + ' (smaller each time) · 🧹 anti-corruption ◆' + P.party.purge.cost + '.</div>' +
    '<div class="diagram"><b>😊 Happiness</b> per province: 🏭 development · 📈 growth · 👷 jobs · 🔥 prices · 🧑‍🤝‍🧑 welfare (poor provinces ×1.5) · 🎓 schools · 🏭 smog (coal/steel provinces on ⛏️) · 🌱 clean air · 🧭 gap to your line · 🛡️ heavy policing (market provinces, SARs ×2) · 💼 investment · 🚶 tours · 🛡️ crackdowns · 🏚️ property crash · 📜 policies.<br>' +
    'Below ' + P.happiness.unrestBelow + ' 🔥 unrest builds; at 60 protests: 🤝 concede · 🛡️ crack down · 👀 wait.</div>' +
    '<div class="diagram"><b>💼 Provinces</b> 🏛️ state firm ' + fmt(P.province.invest) + ' (treasury) · 🏢 private ' + fmt(P.province.invest) + ' (◆1 + private capital) · 🚶 tour ◆1.</div>' +
    '<div class="diagram"><b>📔 Journal</b> (☰) 🎯 goals: 📌 pursue ◆1 → ✅ ⭐ reward in time · ❌ penalty if missed · ❗ events (🇹🇼 the Taiwan question) wait ~3mo, unanswered = lapse, no effect.</div>' +
    '<div class="diagram"><b>🔣 Legend</b><br>⭐ Party confidence · 😊 happiness · 🔥 unrest · ◆ political capital · 💰 treasury · 💳 debt · 🏚️ property risk · 🌱 green stock · 🏟️ Congress · 🤝 relation · 📦 trade deal · 🧾 tariffs · ⏳ cooldown</div>' +
    '<div class="diagram"><b>💾 Save</b> autosave each month (this browser only) · one slot</div>' +
    '<button id="saveBtn" style="width:100%;margin-bottom:8px">💾 Save now</button><button id="restartBtn" style="width:100%">🔄 Restart</button>';
  openSheet("❓ Help", h, "help");
  cnWireSaveRestart();
}
function cnWireSaveRestart() {
  document.getElementById("saveBtn").onclick = function () { saveGame(false); };
  document.getElementById("restartBtn").onclick = function () {
    closeSheet(); setSpeed(0); refreshLoadBtn(); document.getElementById("start").style.display = "flex"; document.querySelector("#start .wrap").scrollTop = 0; };
}

function openChinaEnd(title, detail) {
  var h = '<p style="line-height:1.7">' + detail + '</p><div class="kv" style="margin-bottom:9px"><div><small>🏟️ CONGRESSES</small>' + G.congressesWon + '/' + cnGov().electionsToWin + '</div>' +
    '<div><small>😊 HAPPINESS</small>' + Math.round(G.happy) + '</div><div><small>📈 GROWTH</small>' + G.econ.growth.toFixed(1) + '%</div><div><small>💳 DEBT</small>' + fmt(G.debt) + '</div></div>' +
    '<button id="againBtn" style="width:100%">🔄 New game</button>';
  // Like the US end card: it can be closed to look at the map, and +Day / ▶ bring it back (reshowEvent).
  window.showEndCard = function () {
    openSheet(title, (G.endKind === "cnwin" ? "" : posterHTML("defeat", "Defeat")) + h, "end");
    document.getElementById("againBtn").onclick = function () { closeSheet(); document.getElementById("start").style.display = "flex"; document.querySelector("#start .wrap").scrollTop = 0; };
  };
  window.showEndCard();
  renderAll();
}

Object.assign(window, { cnIsOn, cnFace, cnRenderHUD, cnRenderMap, cnRenderDock, cnOpenScreen, cnTileHTML, cnFind, openCnBudget, openCnEconomy,
  openCnParty, openCnProvinces, openCnProvince, openCnDiplo, openCnMenu, openCnHelp, openChinaEnd });
