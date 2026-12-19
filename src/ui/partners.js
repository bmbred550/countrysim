// Partner screens: China, Germany and Taiwan panels in the Diplo sheet (country row 🇲🇽 · 🇨🇳 · 🇩🇪 · 🇹🇼) and the region sheet
// opened from their maps on the Map tab (switcher 🇺🇸🇲🇽 · 🇨🇳 · 🇩🇪 · 🇹🇼 in src/ui/hud.js).
// Mexico keeps its own panel (src/ui/diplomacy.js). Classic-script style like the other screens: builds
// HTML from the game globals and publishes its functions on window. Rules live in src/systems/partners.js.

window.diploCountry = null;     // which country the Diplo sheet shows: FOREIGN (Mexico), a partner id or a contact id (null = FOREIGN)

function diploTabsHTML() {
  // Mexico, the detailed partners, then every other country in the world list by name (contacts, below).
  var contacts = contactIds().map(function (id) { var e = worldEntry(id); return [id, e.flag, e.name]; })
    .sort(function (a, b) { return a[2].localeCompare(b[2]); });
  var items = [[FOREIGN, MX_DATA.flag, MX_DATA.name]].concat(partnerIds().map(function (pid) {
    var d = partnerData(pid); return [pid, d.flag, d.name];
  }), contacts);
  return countryPickerHTML(items, diploCountry || FOREIGN, GameData.home, "data-diplotab"); // search box + short row (src/ui/picker.js)
}

function wireDiploTabs() {
  wireCountryPicker(GameData.home, "data-diplotab", function (id) { diploCountry = id; openDiplomacy(); });
}

function partnerFace(r) { return r >= 50 ? "😍" : r >= 25 ? "😊" : r >= 0 ? "😐" : r >= -30 ? "😟" : r >= -60 ? "😠" : "🚫"; }

var GOV_LABEL = { presidential: "🏛️ presidential", parliamentary: "🏛️ parliamentary", "one-party": "🏛️ one-party",
  monarchy: "👑 monarchy", military: "🎖️ military rule", theocracy: "🕌 clerical rule", transitional: "⏳ transitional" };

// Map tab: partner tile maps sit in a grid a little wider than the country, centred.
function partnerMapSize(pid) {
  var cols = 1; partnerRegions(pid).forEach(function (r) { cols = Math.max(cols, r.x + 1); });
  return cols;
}
function partnerMapCols(pid) { return Math.max(8, partnerMapSize(pid) + 2); }
function partnerMapOffset(pid) { return Math.floor((partnerMapCols(pid) - partnerMapSize(pid)) / 2); }

function stanceLabel(s) {
  if (partnerData(s.pid).ideoAxis === "left-right") return s.ideo > 20 ? "🟠 right-leaning" : s.ideo < -15 ? "🟣 left-leaning" : "⚪ centre";
  return s.ideo > 20 ? "🟠 market-led" : s.ideo < -20 ? "🟣 state-led" : "⚪ mixed";
}

// ---- Investment on the region sheet (same flow as Mexico: pick an amount, preview, choose source, confirm) ----
window.pendingPInvest = null; // { pid, a, channel, amt, source }

function partnerChannelCardsHTML(s) {
  var tiers = [INVEST_STEP]; // one $5bn step (src/systems/investment.js)
  function btns(channel) {
    return '<div class="amt">' + tiers.map(function (a) {
      var pv = partnerInvestPreview(s, channel, a);
      var cost = channel === "priv" ? "◆" + pv.costInf + " · cap " + fmt(a, 0) : "🧾/🏦/💳";
      return '<button data-pinv="' + channel + ':' + a + '" ' + (pv.ok ? "" : "disabled") + '>' + fmt(a) +
        '<br><span class="sm">+' + pv.gain.toFixed(1) + 'pts · ' + cost + '</span></button>';
    }).join("") + '</div>';
  }
  var r = partnerRules(s.pid), pp = partnerInvestPreview(s, "priv", 1), gp = partnerInvestPreview(s, "gov", 1);
  return '<div class="chan priv"><h4>🏢 Private</h4><div class="why">◆ + 🏢 cap ' + fmt(G.privCap, 1) + '/' + fmt(privCapMax(), 0) +
      ' · ×' + privEff().toFixed(2) + ' · returns → private economy, 💰 keeps 25% · pull ×0.55</div>' + btns("priv") +
      (!pp.ok ? '<div class="sm down">' + pp.reason + '</div>' : "") + '</div>' +
    '<div class="chan gov"><h4>🏛️ Government</h4><div class="why">💰 revenue · pull ×1.15 · 😠 pushback▲ · cap <b>' + partnerMaxGov(s) +
      '%</b> · needs 🤝 &gt; ' + r.govNeedRel + '<br>🧾 room ' + fmt(budgetRoom(), 1) + ' · 🏦 ' + fmt(G.reserveFund, 1) + ' · 💳 fee ' +
      debtFeePct().toFixed(1) + '%</div>' + btns("gov") + (!gp.ok ? '<div class="sm down">' + gp.reason + '</div>' : "") + '</div>';
}

function partnerInvestPreviewHTML(s) {
  var q = pendingPInvest;
  if (!q || q.pid !== s.pid || q.a !== s.a) return "";
  var pv = partnerInvestPreview(s, q.channel, q.amt, q.source), priv = pv.channel === "priv", d = partnerData(s.pid);
  var h = '<div class="card goldcard" style="margin-top:10px"><h3>' + (priv ? "🏢" : "🏛️") + ' ' + fmt(pv.amt, 1) + ' → ' + d.flag + ' ' + s.n +
    '</h3><div class="why">';
  if (priv) h += 'Cost: <b>◆' + pv.costInf + ' + ' + fmt(pv.amt, 1) + ' 🏢 cap</b> (' + fmt(G.privCap, 1) + ' → ' +
    fmt(Math.max(0, G.privCap - pv.amt), 1) + ') · ×' + pv.eff.toFixed(2);
  else h += '<b>Source:</b>' + ["budget", "reserve", "debt"].map(function (src) {
    var so = pv.sources[src];
    return '<button class="srcbtn' + (pv.source === src ? " sel" : "") + '" data-pinvsrc="' + src + '" ' + (so.ok ? "" : "disabled") + '>' +
      so.line + (so.ok ? "" : '<br><span class="down">✗ ' + so.reason + '</span>') + '</button>';
  }).join("");
  h += '<br>Gain: <b class="gold">+' + pv.gain.toFixed(1) + 'pts</b> → ' + s.share.toFixed(1) + '% → <b>' + (s.share + pv.gain).toFixed(1) +
    '%</b><br>💵 ≈ <b class="up">' + fmt(pv.divMo, 2) + '/mo</b> — ' + (priv ? "💰 tax " + fmt(pv.divMo * 0.25, 2) + "/mo" : "→ 💰") +
    '<br>🧭 pull ' + (priv ? "×0.55" : "×1.15") + ' × ' + d.flag + ' ×' + partnerRules(s.pid).ideoPull +
    (priv ? "" : '<br>😠 +' + (pv.gain * 0.18).toFixed(1) + ', 🤝 −' + clamp(pv.gain * 0.06, 0.2, 1.6).toFixed(1) + ', 😊▼');
  if (!pv.ok) h += '<br><b class="down">✗ ' + pv.reason + '</b>';
  h += '</div><div class="btnrow"><button id="pInvConfirm" class="primary" ' + (pv.ok ? "" : "disabled") + '>✅ ' + (priv ? "🏢" : "🏛️") + ' ' +
    fmt(pv.amt, 1) + (!priv && pv.source ? " (" + { budget: "🧾", reserve: "🏦", debt: "💳" }[pv.source] + ")" : "") +
    '</button><button id="pInvCancel">Cancel</button></div></div>';
  return h;
}

function partnerInvestCardHTML(s) {
  var pp = partnerPriceParts(s), p = G.partners[s.pid], d = partnerData(s.pid);
  var h = '<div class="card" style="margin-top:12px"><h3>💼 Invest 🏢/🏛️</h3>';
  if (pp.banned) h += '<p class="down"><b>🚫 ' + (p.retaliation > 0 && partnerRules(s.pid).banWhileRetaliating ? "FROZEN while " + d.flag + " retaliates" :
    "BLOCKED — 🤝 " + Math.round(partnerRel(s.pid)) + " ≤ " + partnerRules(s.pid).banAt) + '</b>. Improve 🤝 in Diplo first.</p>';
  else {
    var ret = partnerRet(s), now = s.share / 100 * s.out * 0.10 * ret;
    h += '<div class="why">🏷️/1%: <b class="gold">' + fmt(pp.per1, 2) + '</b><br>🏭 ' + fmt(pp.base, 2) + ' × 🤝×' + pp.relM.toFixed(2) +
      ' × 🧭×' + pp.gapM.toFixed(2) + ' × ' + G.stance.icon + '×' + pp.stanceM.toFixed(2) +
      '<br>💵 ×' + ret.toFixed(2) + (partnerVol(s) >= 0.7 ? " · 🎢 bumpy" : partnerVol(s) <= 0.4 ? " · 🛡️ stable" : "") +
      ' · now ≈ <b class="up">' + fmt(now, 2) + '/mo</b></div>' + partnerInvestPreviewHTML(s) + partnerChannelCardsHTML(s);
  }
  if (s.share > 0.5) {
    var dv = partnerDivestPreview(s, 5);
    h += '<button id="pDivestBtn" style="width:100%;margin-top:9px">↩️ Sell ' + dv.pts.toFixed(0) + 'pts (🏛️ first: ' + fmt(dv.toReserve, 1) +
      ' →🏦' + (dv.privCut > 0.05 ? ', 🏢 tax ' + fmt(dv.toTreasury, 1) : "") + ') 😠▼ 🤝▲</button>';
  }
  h += '<p class="sm mut">😠 pushback ' + Math.round(p.pushback || 0) + '/100 · builds when US control &gt; 8–12% of ' + d.name +
    ' · above 55 pulls 🤝 down</p></div>';
  return h;
}

function wirePartnerInvest(s) {
  Array.prototype.forEach.call(document.querySelectorAll("[data-pinv]"), function (b) {
    b.onclick = function () { var q = b.getAttribute("data-pinv").split(":");
      pendingPInvest = { pid: s.pid, a: s.a, channel: q[0], amt: +q[1], source: null }; openPartnerRegion(s); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pinvsrc]"), function (b) {
    b.onclick = function () { if (pendingPInvest) pendingPInvest.source = b.getAttribute("data-pinvsrc"); openPartnerRegion(s); };
  });
  var c = document.getElementById("pInvConfirm");
  if (c) c.onclick = function () { var q = pendingPInvest;
    if (q && partnerInvest(s, q.amt, q.channel, q.source)) { pendingPInvest = null; renderAll(); } openPartnerRegion(s); };
  var x = document.getElementById("pInvCancel"); if (x) x.onclick = function () { pendingPInvest = null; openPartnerRegion(s); };
  var dv = document.getElementById("pDivestBtn"); if (dv) dv.onclick = function () { if (partnerDivest(s, 5)) renderAll(); openPartnerRegion(s); };
}

// Invest screen: China / Germany tab, one row per region (sortable like Mexico's).
function partnerInvestListHTML(pid) {
  var d = partnerData(pid), p = ensurePartners()[pid], list = partnerRegions(pid).slice();
  if (sortMode === "share") list.sort(function (a, b) { return b.share - a.share || b.out - a.out; });
  if (sortMode === "ret") list.sort(function (a, b) { return partnerRet(b) - partnerRet(a); });
  if (sortMode === "price") list.sort(function (a, b) { return partnerPriceParts(a).per1 - partnerPriceParts(b).per1; });
  if (sortMode === "name") list.sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  var sorts = [["share", "🇺🇸 share"], ["ret", "💵 return"], ["price", "🏷️ price"], ["name", "🔤 name"]];
  var h = '<p class="sm mut">Avg own <b>' + partnerWeightedShare(pid).toFixed(1) + '%</b> (🏢' + partnerShareW(pid, "sharePriv").toFixed(1) +
    '/🏛️' + partnerShareW(pid, "shareGov").toFixed(1) + ') · 🧭 gap <b>' + Math.round(partnerGap(pid)) + '</b> · 😠 <b>' +
    Math.round(p.pushback || 0) + '</b>/100 · 🤝 <b>' + Math.round(partnerRel(pid)) + '</b> · 💵→💰 <b class="up">' + fmt(p.lastDiv || 0, 1) + '/mo</b></p>' +
    '<div class="tabs">' + sorts.map(function (x) {
      return '<button data-sort="' + x[0] + '" class="' + (sortMode === x[0] ? "sel" : "") + '">' + x[1] + '</button>'; }).join("") + '</div>';
  return h + list.map(function (st) {
    return '<button class="row" data-pstate="' + pid + ':' + st.a + '"><span style="font-size:18px">' + d.flag + '</span>' +
      '<span class="grow"><b>' + st.n + '</b> <span class="sm mut">' + st.kind + ' · ' + st.ind.split("·")[0] + '</span><br>' +
      '<span class="sm mut">dev ' + Math.round(st.dev) + ' · 🧭 ' + sgn(Math.round(st.ideo)) + ' · 😊 ' + Math.round(st.sent) + '</span></span>' +
      '<span class="sm" style="text-align:right">🇺🇸 <b class="gold">' + st.share.toFixed(0) + '%</b>' +
      (st.share > 0.05 ? ' <span class="mut">🏢' + st.sharePriv.toFixed(0) + '/🏛️' + st.shareGov.toFixed(0) + '</span>' : "") +
      '<br>💵 ×' + partnerRet(st).toFixed(2) + ' · 🏷️ ' + fmt(partnerPriceParts(st).per1, 2) + '/1%</span></button>';
  }).join("");
}

function wirePartnerInvestList() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-pstate]"), function (b) {
    b.onclick = function () { var q = b.getAttribute("data-pstate").split(":");
      openPartnerRegion(partnerRegions(q[0]).filter(function (x) { return x.a === q[1]; })[0]); };
  });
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
  h += '<h3 style="margin:14px 0 2px">🧭</h3>' + spectrumHTML([["📍", s.ideo], ["🇺🇸", HN().ideo], [d.flag, partnerIdeo(s.pid)]]) +
    '<div class="sm mut">📍 here · 🇺🇸 ' + sgn(HN().ideo) + ' · ' + d.flag + ' avg ' + Math.round(partnerIdeo(s.pid)) +
    (d.ideoAxis === "state-market" ? ' · 🟣 state-led … 🟠 market-led' : ' · 🟣 left … 🟠 right') + '</div>' +
    '<p class="sm mut">😊 follows 🤝 ' + Math.round(partnerRel(s.pid)) + ' with ' + d.flag + ', minus 🏛️ US ownership. Game approximations.</p>';
  if (pendingPInvest && (pendingPInvest.pid !== s.pid || pendingPInvest.a !== s.a)) pendingPInvest = null;
  h += partnerInvestCardHTML(s);
  openSheet(d.flag + " " + s.n, artheadHTML(s) + h, "pregion");
  wirePartnerInvest(s);
}

// Diplo panel for a contact: a country from the world list with no detailed file yet (no regions or investment).
function openContact(pid) {
  var d = partnerData(pid), p = partnerState(pid), base = partnerBaseline(pid), e = worldEntry(pid);
  var w = G.world && ((G.world.majors && G.world.majors[pid]) || (G.world.minors && G.world.minors[pid]));
  var gdp = w ? w.gdp : e.gdp, pop = w ? w.pop : e.pop;
  var money = gdp >= 0.1 ? "~$" + gdp.toFixed(gdp >= 1 ? 1 : 2) + "tn" : "~$" + Math.max(1, Math.round(gdp * 1000)) + "bn";
  var blocs = blocsOf(pid).map(function (b) { return b.flag + " " + b.name; });
  var nb = e.borders.map(function (id) { var x = worldEntry(id); return x ? x.flag : id; });
  var h = diploTabsHTML();
  h += '<div class="kv" style="margin-bottom:10px">' +
    '<div><small>🏛️ GOV</small>' + (GOV_LABEL[d.government.type] || d.government.type) + ' · ' + e.continent + '</div>' +
    '<div><small>💵 ECONOMY</small>' + money + ' · 📈 ' + e.growth.toFixed(1) + '%/yr · 👥 ' +
      (pop >= 1 ? Math.round(pop) + 'm' : Math.round(pop * 1000) + 'k') + '</div>' +
    (blocs.length ? '<div><small>🤝 BLOCS</small>' + blocs.join(" · ") + '</div>' : "") +
    '<div><small>🧭 NEIGHBOURS</small>' + (nb.length ? nb.join(" ") : "none by land") + '</div></div>';
  h += '<div class="sect">🤝</div>' +
    meterHTML("🤝", partnerRel(pid), -100, 100, partnerRel(pid) >= 0 ? "var(--up)" : "var(--down)",
      partnerFace(partnerRel(pid)) + " <b>" + Math.round(partnerRel(pid)) + "</b> · baseline " + Math.round(base) +
      (partnerRel(pid) < -40 ? ' · <b class="down">↩️ retaliation risk</b>' : ""), -40);
  h += '<div class="card" style="margin-top:10px"><h3>🧭 baseline</h3><div class="why">' +
    contactBaseParts(pid).map(function (x) { return x[0] + ' <b class="' + (x[1] >= 0 ? "up" : "down") + '">' + sgn(x[1], 0) + '</b>'; }).join("<br>") +
    (p.goodwill ? '<br>🤝 summit goodwill <b class="up">' + sgn(p.goodwill, 0) + '</b>' : "") + '</div></div>';
  if (p.parts && p.parts.length) h += '<div class="card" style="margin-top:10px"><h3>🤝 drift/mo</h3><div class="why">' +
    p.parts.map(function (x) { return x[0] + ' <b class="' + (x[1] >= 0 ? "up" : "down") + '">' + sgn(x[1], 2) + '</b>'; }).join("<br>") + '</div></div>';
  h += partnerActionsHTML(pid, p);
  h += '<p class="sm mut">Economic effects scale with the size of ' + d.name + "'s economy. No regional map yet: more detail comes as the world fills in. Game approximations.</p>";
  openSheet("🤝 Diplomacy " + d.flag, h, "diplo");
  wireDiploTabs();
  wirePartnerActions(pid);
}

// Action cards shared by partner and contact panels.
function partnerActionsHTML(pid, p) {
  var h = '<div class="sect">🎬 Actions</div><div class="cards">' + PARTNER_ACTIONS.filter(function (a) { return partnerOffers(pid, a); }).map(function (a) {
    var chk = canPartnerAction(pid, a.id);
    return '<div class="card"><h3>' + a.icon + ' ' + a.name + '</h3><div class="sm mut" style="line-height:1.6">' + a.fx +
      (rivalHit(pid, a.id) ? '<br>' + partnerData(partnerRival(pid).id).flag + ' 🤝 ' + rivalHit(pid, a.id) : "") +
      '<br>◆' + a.inf + (a.cash ? ' · $' + a.cash + 'bn' : "") + (a.needRel !== undefined ? ' · needs 🤝>' + a.needRel : "") +
      (p.cd[a.id] > 0 ? ' · ⏳ ' + durStr(p.cd[a.id]) : "") + '</div>' +
      '<button data-partner="' + a.id + '" ' + (chk.ok ? "" : "disabled") + ' style="width:100%;margin-top:8px" aria-label="' + a.name + '">' +
      a.icon + ' ▶</button></div>';
  }).join("") + '</div>';
  var active = [];
  for (var k in p.deals) if (p.deals[k] > 0) active.push(partnerAction(k).icon + " " + partnerAction(k).name + " " + durStr(p.deals[k]));
  if (p.retaliation > 0) active.push("↩️ their tariffs " + durStr(p.retaliation));
  if (active.length) h += '<p class="sm mut">⏳ ' + active.join(" · ") + '</p>';
  return h;
}
function wirePartnerActions(pid) {
  Array.prototype.forEach.call(document.querySelectorAll("[data-partner]"), function (b) {
    b.onclick = function () { if (doPartnerAction(pid, b.getAttribute("data-partner"))) { renderAll(); openDiplomacy(); } };
  });
}

function openPartner(pid) {
  if (isContact(pid)) return openContact(pid);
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
    meterHTML("🤝", partnerRel(pid), -100, 100, partnerRel(pid) >= 0 ? "var(--up)" : "var(--down)",
      partnerFace(partnerRel(pid)) + " <b>" + Math.round(partnerRel(pid)) + "</b> · baseline " + Math.round(base) +
      (partnerRel(pid) < -40 ? ' · <b class="down">↩️ retaliation risk</b>' : ""), -40);
  if (pid === "tw" && window.taiwanBarsHTML) h += '<div class="sect">🇹🇼</div>' + taiwanBarsHTML();
  if (p.parts && p.parts.length) h += '<div class="card" style="margin-top:10px"><h3>🤝 drift/mo</h3><div class="why">' +
    p.parts.map(function (x) { return x[0] + ' <b class="' + (x[1] >= 0 ? "up" : "down") + '">' + sgn(x[1], 2) + '</b>'; }).join("<br>") + '</div></div>';
  // values: US vs partner, each match lifts the baseline
  var pv = d.values || {};
  h += '<div class="sect">⚖️ ' + partnerValueMatches(pid) + '✓ / ' + (VALUES.length - partnerValueMatches(pid)) + '✗</div><div class="why">' +
    VALUES.map(function (v) {
      var us = HN().values[v.id], them = pv[v.id], m = us === them;
      return v.icon + ' 🇺🇸 ' + (us === 0 ? v.a : v.b) + ' · ' + d.flag + ' ' + (them === 0 ? v.a : v.b) +
        ' <b class="' + (m ? "up" : "down") + '" aria-label="' + (m ? "match" : "clash") + '">' + (m ? "✓" : "✗") + '</b>';
    }).join("<br>") + '</div><p class="sm mut">Each ✓ = baseline +6 · 🤝 Summit adds up to +15. Game approximations.</p>';
  // actions
  h += partnerActionsHTML(pid, p);
  var rv = partnerRival(pid);
  if (rv) h += '<p class="sm mut">' + partnerData(rv.id).flag + ' ' + partnerData(rv.id).name + ' watches US ties with ' + d.name +
    ': friendly moves cool 🤝 with ' + partnerData(rv.id).flag + ' a little, and each running deal adds ' + rv.perDeal +
    '/mo to its drift (max ' + rv.maxDrift + '). Game approximations.</p>';
  // regions live on the Map tab
  h += '<div class="btnrow" style="margin-top:12px"><button id="partnerMapBtn" class="primary">🗺️ ' + d.regions.length + ' ' +
    (d.regionPlural || "regions") + ' on the map</button></div>';
  openSheet("🤝 Diplomacy " + d.flag, h, "diplo");
  wireDiploTabs();
  if (pid === "tw" && window.wireTaiwanCard) wireTaiwanCard(openDiplomacy);
  wirePartnerActions(pid);
  var mb = document.getElementById("partnerMapBtn");
  if (mb) mb.onclick = function () { mapView = pid; selected = null; closeSheet(); renderMap(); };
}

Object.assign(window, { diploTabsHTML, wireDiploTabs, partnerFace, partnerMapSize, partnerMapCols, partnerMapOffset, stanceLabel,
  partnerChannelCardsHTML, partnerInvestPreviewHTML, partnerInvestCardHTML, wirePartnerInvest, partnerInvestListHTML,
  wirePartnerInvestList, openPartnerRegion, openPartner, openContact, partnerActionsHTML, wirePartnerActions });
