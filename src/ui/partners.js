// Partner screens: China and Germany inside the Diplo sheet (country row at the top: 🇲🇽 · 🇨🇳 · 🇩🇪).
// Mexico keeps its own panel (src/ui/diplomacy.js). Classic-script style like the other screens: builds
// HTML from the game globals and publishes its functions on window. Rules live in src/systems/partners.js.

window.diploCountry = "MX";     // which country the Diplo sheet shows: "MX" or a partner id ("cn", "de")
window.partnerRegionSel = null; // selected region abbreviation on the partner tile map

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
      diploCountry = b.getAttribute("data-diplotab"); partnerRegionSel = null;
      document.getElementById("sheetBody").scrollTop = 0; openDiplomacy();
    };
  });
}

function partnerFace(r) { return r >= 50 ? "😍" : r >= 25 ? "😊" : r >= 0 ? "😐" : r >= -30 ? "😟" : r >= -60 ? "😠" : "🚫"; }

var GOV_LABEL = { presidential: "🏛️ presidential", parliamentary: "🏛️ parliamentary", "one-party": "🏛️ one-party" };

// Tile colour: development, light (low) to teal (high). Ideology stays violet/orange elsewhere.
function partnerTileBg(r) {
  var t = clamp((r.dev - 45) / 52, 0, 1);
  return "background:linear-gradient(180deg,hsl(" + (205 - t * 35) + "," + (35 + t * 30) + "%," + (34 + t * 8) + "%),hsl(" +
    (205 - t * 35) + "," + (35 + t * 30) + "%," + (26 + t * 6) + "%))";
}

function partnerMapHTML(pid) {
  var d = partnerData(pid), cols = 1, rows = 1;
  d.regions.forEach(function (r) { cols = Math.max(cols, r.x + 1); rows = Math.max(rows, r.y + 1); });
  var h = '<div class="tilegrid" style="grid-template-columns:repeat(' + cols + ',1fr);max-width:' + Math.min(100, cols * 13) +
    '%;margin:0 auto" aria-label="' + d.name + ' tile map">' + d.regions.map(function (r) {
      var cls = "tile" + (r.a.length >= 3 ? " long" : "") + (partnerRegionSel === r.a ? " selected" : "");
      return '<button class="' + cls + '" data-pregion="' + r.a + '" style="grid-column:' + (r.x + 1) + ';grid-row:' + (r.y + 1) + ';' +
        partnerTileBg(r) + '" aria-label="' + r.n + ' (' + r.kind + ')" title="' + r.n + ' (' + r.kind + ')">' +
        (r.sar ? '<span class="flag">SAR</span>' : "") + '<b>' + r.a + '</b><span>' + (r.pop >= 10 ? Math.round(r.pop) : r.pop.toFixed(1)) + 'm</span></button>';
    }).join("") + '</div>';
  var r = d.regions.filter(function (x) { return x.a === partnerRegionSel; })[0];
  if (r) {
    h += '<div class="card" style="margin-top:10px"><h3>' + r.n + ' <span class="sm mut">' + r.kind +
      (r.currency ? " · " + r.currency : "") + '</span></h3><div class="why">🏛️ ' + r.cap + ' · 👥 ' + r.pop + 'm · 💵 ~$' + r.out +
      'bn/mo · 🏗️ dev ' + r.dev + ' · 👷 ' + r.unemp + '%<br>🏭 ' + r.ind + '<br>⛏️ ' + r.res + '<br>🗺️ ' + r.geo + '</div></div>';
  } else h += '<p class="sm mut" style="text-align:center">Tap a ' + d.regionLabel + ' · colour = development · number = 👥 millions</p>';
  return h;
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
  // regions
  h += '<div class="sect">🗺️ ' + d.regions.length + ' ' + (pid === "de" ? "Länder" : "regions") + '</div>' + partnerMapHTML(pid);
  if (pid === "cn") h += '<p class="sm mut">22 provinces · 5 autonomous regions · 4 municipalities · 2 SARs (Hong Kong, Macau).</p>';
  openSheet("🤝 Diplomacy " + d.flag, h, "diplo");
  wireDiploTabs();
  Array.prototype.forEach.call(document.querySelectorAll("[data-partner]"), function (b) {
    b.onclick = function () { if (doPartnerAction(pid, b.getAttribute("data-partner"))) { renderAll(); openDiplomacy(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pregion]"), function (b) {
    b.onclick = function () { var a = b.getAttribute("data-pregion"); partnerRegionSel = partnerRegionSel === a ? null : a; openDiplomacy(); };
  });
}

Object.assign(window, { diploTabsHTML, wireDiploTabs, partnerFace, partnerTileBg, partnerMapHTML, openPartner });
