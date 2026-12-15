// Partner screens: China and Germany panels in the Diplo sheet (country row 🇲🇽 · 🇨🇳 · 🇩🇪) and the region sheet
// opened from their maps on the Map tab (switcher 🇺🇸🇲🇽 · 🇨🇳 · 🇩🇪 in src/ui/hud.js).
// Mexico keeps its own panel (src/ui/diplomacy.js). Classic-script style like the other screens: builds
// HTML from the game globals and publishes its functions on window. Rules live in src/systems/partners.js.

window.diploCountry = "MX";     // which country the Diplo sheet shows: "MX" or a partner id ("cn", "de")

function diploTabsHTML() {
  var tabs = [["MX", MX_DATA.flag + " " + MX_DATA.name]].concat(partnerIds().map(function (pid) {
    var d = partnerData(pid); return [pid, d.flag + " " + d.name];
  }));
  return '<div class="tabs" role="tablist" aria-label="Country">' + tabs.map(function (t) {
    var sel = diploCountry === t[0];
    return '<button role="tab" aria-selected="' + sel + '" data-diplotab="' + t[0] + '" class="' + (sel ? "sel" : "") + '">' + t[1] + '</button>';
  }).join("") + '</div>';
}

function wireDiploTabs() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-diplotab]"), function (b) {
    b.onclick = function () {
      diploCountry = b.getAttribute("data-diplotab");
      document.getElementById("sheetBody").scrollTop = 0; openDiplomacy();
    };
  });
}

function partnerFace(r) { return r >= 50 ? "😍" : r >= 25 ? "😊" : r >= 0 ? "😐" : r >= -30 ? "😟" : r >= -60 ? "😠" : "🚫"; }

var GOV_LABEL = { presidential: "🏛️ presidential", parliamentary: "🏛️ parliamentary", "one-party": "🏛️ one-party" };

// Map tab: partner tile maps sit in a grid a little wider than the country, centred.
function partnerMapSize(pid) {
  var cols = 1; partnerRegions(pid).forEach(function (r) { cols = Math.max(cols, r.x + 1); });
  return cols;
}
function partnerMapCols(pid) { return Math.max(8, partnerMapSize(pid) + 2); }
function partnerMapOffset(pid) { return Math.floor((partnerMapCols(pid) - partnerMapSize(pid)) / 2); }

function stanceLabel(s) {
  if (s.pid === "de") return s.ideo > 20 ? "🟠 right-leaning" : s.ideo < -15 ? "🟣 left-leaning" : "⚪ centre";
  return s.ideo > 20 ? "🟠 market-led" : s.ideo < -20 ? "🟣 state-led" : "⚪ mixed";
}

// Region sheet for a Chinese or German region (Mexico's is openState in src/ui/state.js).
function openPartnerRegion(s) {
  selected = s;
  var d = partnerData(s.pid), p = ensurePartners()[s.pid];
  var h = '<div class="kv">' +
    '<div><small>🏛️</small>' + s.kind + (s.currency ? " · " + s.currency : "") + '</div>' +
    '<div><small>🏙️</small>' + s.cap + '</div><div><small>👥 ≈</small>' + s.pop.toFixed(1) + 'M</div>' +
    '<div><small>🧭</small>' + stanceLabel(s) + ' (' + sgn(Math.round(s.ideo)) + ')</div>' +
    '<div><small>🏭</small>' + fmt(s.out) + '/mo · dev ' + Math.round(s.dev) + '</div>' +
    '<div><small>🛠️</small>' + s.ind + '</div><div><small>⛏️</small>' + s.res + '</div>' +
    '<div><small>🗺️</small>' + s.geo + '</div>' +
    '<div><small>💼</small>jobless ' + s.unemp.toFixed(1) + '%</div>' +
    '<div><small>🇺🇸 OWN</small><b class="gold">' + s.share.toFixed(1) + '%</b> · 🏢 ' + s.sharePriv.toFixed(1) + '% · 🏛️ ' +
      s.shareGov.toFixed(1) + '% · ' + (s.sent >= 0 ? "😊 " : "😟 ") + Math.round(s.sent) + '</div></div>';
  h += '<h3 style="margin:14px 0 2px">🧭</h3>' + spectrumHTML([["📍", s.ideo], ["🇺🇸", G.usIdeo], [d.flag, partnerIdeo(s.pid)]]) +
    '<div class="sm mut">📍 here · 🇺🇸 ' + sgn(G.usIdeo) + ' · ' + d.flag + ' avg ' + Math.round(partnerIdeo(s.pid)) +
    (s.pid === "cn" ? ' · 🟣 state-led … 🟠 market-led' : ' · 🟣 left … 🟠 right') + '</div>' +
    '<p class="sm mut">😊 follows 🤝 ' + Math.round(p.rel) + ' with ' + d.flag + '. Game approximations.</p>';
  openSheet(d.flag + " " + s.n, h, "pregion");
}

function openPartner(pid) {
  ensurePartners();
  var d = partnerData(pid), p = G.partners[pid], base = partnerBaseline(pid);
  var w = G.world && G.world.majors && G.world.majors[pid];
  var h = diploTabsHTML();
  h += '<div class="kv" style="margin-bottom:10px">' +
    '<div><small>🏛️ GOV</small>' + (GOV_LABEL[d.government.type] || d.government.type) + ' · ' + d.government.structure +
      ' · ' + d.legislature.chambers.join(" + ") + '</div>' +
    '<div><small>💵 ECONOMY</small>~$' + (w ? w.gdp : d.national.gdp).toFixed(1) + 'tn · 📈 ' + d.national.growth.toFixed(1) +
      '%/yr · 👥 ' + Math.round(w ? w.pop : d.national.pop) + 'm · ' + d.monetary.currency + '</div></div>';
  h += '<div class="sect">🤝</div>' +
    meterHTML("🤝", p.rel, -100, 100, p.rel >= 0 ? "var(--up)" : "var(--down)",
      partnerFace(p.rel) + " <b>" + Math.round(p.rel) + "</b> · baseline " + Math.round(base) +
      (p.rel < -40 ? ' · <b class="down">↩️ retaliation risk</b>' : ""), -40);
  if (p.parts && p.parts.length) h += '<div class="card" style="margin-top:10px"><h3>🤝 drift/mo</h3><div class="why">' +
    p.parts.map(function (x) { return x[0] + ' <b class="' + (x[1] >= 0 ? "up" : "down") + '">' + sgn(x[1], 2) + '</b>'; }).join("<br>") + '</div></div>';
  // values: US vs partner, each match lifts the baseline
  var pv = d.values || {};
  h += '<div class="sect">⚖️ ' + partnerValueMatches(pid) + '✓ / ' + (VALUES.length - partnerValueMatches(pid)) + '✗</div><div class="why">' +
    VALUES.map(function (v) {
      var us = G.valuesUS[v.id], them = pv[v.id], m = us === them;
      return v.icon + ' 🇺🇸 ' + (us === 0 ? v.a : v.b) + ' · ' + d.flag + ' ' + (them === 0 ? v.a : v.b) +
        ' <b class="' + (m ? "up" : "down") + '" aria-label="' + (m ? "match" : "clash") + '">' + (m ? "✓" : "✗") + '</b>';
    }).join("<br>") + '</div><p class="sm mut">Each ✓ = baseline +6 · 🤝 Summit adds up to +15. Game approximations.</p>';
  // actions
  h += '<div class="sect">🎬 Actions</div><div class="cards">' + PARTNER_ACTIONS.filter(function (a) { return a.who.indexOf(pid) >= 0; }).map(function (a) {
    var chk = canPartnerAction(pid, a.id);
    return '<div class="card"><h3>' + a.icon + ' ' + a.name + '</h3><div class="sm mut" style="line-height:1.6">' + a.fx +
      '<br>◆' + a.inf + (a.cash ? ' · $' + a.cash + 'bn' : "") + (a.needRel !== undefined ? ' · needs 🤝>' + a.needRel : "") +
      (p.cd[a.id] > 0 ? ' · ⏳ ' + durStr(p.cd[a.id]) : "") + '</div>' +
      '<button data-partner="' + a.id + '" ' + (chk.ok ? "" : "disabled") + ' style="width:100%;margin-top:8px" aria-label="' + a.name + '">' +
      a.icon + ' ▶</button></div>';
  }).join("") + '</div>';
  var active = [];
  for (var k in p.deals) if (p.deals[k] > 0) active.push(partnerAction(k).icon + " " + partnerAction(k).name + " " + durStr(p.deals[k]));
  if (p.retaliation > 0) active.push("↩️ their tariffs " + durStr(p.retaliation));
  if (active.length) h += '<p class="sm mut">⏳ ' + active.join(" · ") + '</p>';
  // regions live on the Map tab
  h += '<div class="btnrow" style="margin-top:12px"><button id="partnerMapBtn" class="primary">🗺️ ' + d.regions.length + ' ' +
    (pid === "de" ? "Länder" : "regions") + ' on the map</button></div>';
  openSheet("🤝 Diplomacy " + d.flag, h, "diplo");
  wireDiploTabs();
  Array.prototype.forEach.call(document.querySelectorAll("[data-partner]"), function (b) {
    b.onclick = function () { if (doPartnerAction(pid, b.getAttribute("data-partner"))) { renderAll(); openDiplomacy(); } };
  });
  var mb = document.getElementById("partnerMapBtn");
  if (mb) mb.onclick = function () { mapView = pid; selected = null; closeSheet(); renderMap(); };
}

Object.assign(window, { diploTabsHTML, wireDiploTabs, partnerFace, partnerMapSize, partnerMapCols, partnerMapOffset, stanceLabel,
  openPartnerRegion, openPartner });
