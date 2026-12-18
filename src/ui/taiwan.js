// Taiwan's status card: 💭 independence wish and 🏛️ actual independence, with the steps still to come.
// Shown at the top of the Journal 🇹🇼 tab, in the Taiwan Diplo panel and on Taiwan region sheets.
// Rules in src/systems/taiwan.js, numbers in data/taiwan.js.

function taiwanBarsHTML(opt) {
  var t = ensureTaiwan(), D = GameData.taiwan, w = taiwanWish(), a = t.actual;
  var regs = GameData.countries.tw.regions.map(function (r) { return [r, taiwanWish(r.a)]; }).sort(function (x, y) { return y[1] - x[1]; });
  var hi = regs[0], lo = regs[regs.length - 1];
  var h = '<div class="card jcard" id="twStatus"><h3>🇹🇼 Taiwan\'s status</h3>' +
    meterHTML("💭 Independence wish", w, 0, 100, "var(--gold)", "<b>" + Math.round(w) + "</b>/100 · ▲ +" + (D.drift * 12).toFixed(1) + "/yr if nothing is done") +
    '<div class="sm mut" style="margin:2px 0 8px">Highest ' + hi[0].n + ' ' + Math.round(hi[1]) + ' · lowest ' + lo[0].n + ' ' + Math.round(lo[1]) + '</div>' +
    meterHTML("🏛️ Actual independence", a, 0, 100, "var(--up)", "<b>" + Math.round(a) + "</b>/100");
  var au = taiwanAutonomy(t), E = D.autonomy.each, stepMax = 0;
  D.steps.forEach(function (s) { stepMax += s.add * (s.times || 1); });
  var part = function (icon, name, v, max, why) {
    return '<div class="sm" style="display:flex;justify-content:space-between;gap:8px"><span>' + icon + ' ' + name + ' <span class="mut">' + why + '</span></span><b>' +
      (Math.round(v * 10) / 10) + '/' + max + '</b></div>';
  };
  h += '<div class="why" style="margin:6px 0">' +
    part("💰", "Economic", au.econ, E, "🔗 trade " + Math.round(au.trade * 100) + "% · 🏭 investment " + Math.round(au.inv * 100) + "% tied to 🇨🇳") +
    part("🗳️", "Political", au.pol, E, "⚖️ values " + Math.round(au.gap * 100) + "% apart · 🕵️ network lv" + au.net) +
    part("🛡️", "Military", au.mil, E, t.demil ? "no own army" : "own army") +
    part("📜", "Formal steps", t.stepPts, stepMax, "below") + '</div>';
  var tw = G.mode === "tw";
  h += '<div class="why" style="margin-top:6px">' + D.steps.map(function (s) {
    var chk = tw ? tpCanStep(s.id) : taiwanStepCheck(s), n = t.steps[s.id] || 0, times = s.times || 1;
    if (tw && !chk.done) { // Taiwan game: you take the step
      return '<button class="jchoice" data-twtake="' + s.id + '" ' + (chk.ok ? "" : "disabled") + '>' + (n ? '<b class="up">' + n + '/' + times + '</b> ' : "") + s.icon + ' ' + s.name +
        ' <span class="gold">◆' + GameData.taiwanPlay.question.stepCost + '</span><br><span class="sm mut">+' + s.add + (times > 1 ? " each" : "") + ' · ' + (chk.ok ? "ready" : chk.why) + '</span></button>';
    }
    var mark = chk.done ? '<b class="up">✓</b>' : n ? '<b class="up">' + n + '/' + times + '</b>' : '<span class="mut">○</span>';
    return mark + ' ' + s.icon + ' ' + s.name + ' <span class="mut">+' + s.add + (times > 1 ? " each" : "") +
      (chk.done ? "" : " · " + (chk.ok ? "ready" : chk.why)) + '</span>';
  }).join(tw ? "" : "<br>") + '</div>';
  if (tw) {
    var Q = GameData.taiwanPlay.question;
    h += '<p class="sm mut" style="margin:6px 0 0;line-height:1.6">You decide: at most one step a year. Each step: 🇨🇳🤝 ' + Q.stepFx.rel.cn + ', 🚢 drills (📈 ' + Q.drills.growth + '), 💭 +' + Q.stepWish +
      ', and votes rise where the wish is above ' + Q.stepMid + ' and fall where it is below. Game approximations.</p>';
    if (t.full) h += '<p class="sm gold" style="margin:6px 0 0">🎉 Taiwan is fully independent, with a UN seat.</p>';
    return h + '</div>';
  }
  var gap = (G.mode === "cn" && taiwanPolicy("cn").stepGap) || D.stepGap, wait = gap - (G.day - t.last);
  h += '<p class="sm mut" style="margin:6px 0 0">Taiwan takes at most one step ' + (gap < 360 ? "every " + durStr(gap) : "a year") +
    (wait > 0 && t.last > 0 ? ' (next in ' + durStr(wait) + ')' : '') + '. Game approximations.</p>';
  if (t.full) h += '<p class="sm gold" style="margin:6px 0 0">🎉 Taiwan is fully independent, with a UN seat.</p>';
  return h + (opt && opt.noPolicy ? "" : taiwanPolicyHTML()) + '</div>';
}

// The home side's standing policy, plus its Taiwan actions.
function taiwanPolicyHTML() {
  var side = taiwanSide(), P = taiwanPolicyData(side), cur = taiwanPolicyId(side), t = ensureTaiwan();
  var h = '<div class="sect" style="margin-top:10px">' + (side === "cn" ? "🇨🇳 Beijing's" : "🇺🇸 Washington's") + ' Taiwan policy</div>';
  h += P.options.map(function (o) {
    var chk = canSetTaiwanPolicy(o.id), on = o.id === cur;
    return '<button class="jchoice' + (on ? ' sel' : '') + '" data-twpol="' + o.id + '" ' + (on || !chk.ok ? "disabled" : "") + ' aria-pressed="' + on + '">' +
      (on ? "✅ " : "") + o.icon + ' ' + o.name + (on ? "" : ' <span class="gold">◆' + P.cost + '</span>') +
      '<br><span class="sm mut">' + o.text + (o.once ? ' · now: ' + journalFxText(o.once) : "") + '</span>' +
      (!on && !chk.ok ? '<br><span class="sm down">' + chk.why + '</span>' : "") + '</button>';
  }).join("");
  h += '<div class="sm mut">Change at most once a year.</div>';
  if (side === "cn") {
    var nu = canTaiwanNet(1), nd = canTaiwanNet(-1), N = GameData.taiwan.network;
    h += '<div class="sm" style="margin-top:6px">🕵️ Influence network in Taiwan <b>lv' + t.net + '</b>/' + GameData.taiwan.autonomy.netMax +
      ' <span class="mut">· each level −10% 🗳️ · above lv' + N.safeLevel + ' it can be exposed</span></div><div class="btnrow">' +
      '<button data-twnet="1" ' + (nu.ok ? "" : "disabled") + '>🕵️ Expand <span class="gold">◆' + N.cost + '</span>' + (nu.ok ? "" : '<br><span class="sm mut">' + nu.why + '</span>') + '</button>' +
      '<button data-twnet="-1" ' + (nd.ok ? "" : "disabled") + '>↩️ Pull back</button></div>';
    var acts = GameData.taiwan.cnActions.filter(function (a) { return a.policy === cur; });
    if (acts.length) h += '<div class="btnrow" style="flex-wrap:wrap">' + acts.map(function (a) {
      var chk = canTaiwanAction(a.id);
      return '<button data-twact="' + a.id + '" ' + (chk.ok ? "" : "disabled") + ' title="' + a.name + '">' + a.icon + ' ' + a.name +
        ' <span class="gold">◆' + a.inf + (a.cash ? ' $' + a.cash + 'bn' : "") + '</span><br><span class="sm mut">' +
        (journalFxText(a.fx) + (a.delay ? " · next step waits a year" : "") + (a.now ? " · next step can come now" : "")) +
        (chk.ok ? "" : ' · ' + chk.why) + '</span></button>';
    }).join("") + '</div>';
  } else {
    var r = GameData.taiwan.usRecognise, rc = canUsRecognise();
    if (t.usRecognised) h += '<p class="sm up">🇺🇸 Ready to recognise Taiwan — it takes the step at 💭 70+.</p>';
    else if (cur === "taipei") h += '<div class="btnrow"><button data-twrecog="1" ' + (rc.ok ? "" : "disabled") + '>🇺🇸 Recognise Taiwan <span class="gold">◆' + r.inf +
      '</span><br><span class="sm mut">' + journalFxText(r.fx) + (rc.ok ? "" : " · " + rc.why) + '</span></button></div>';
  }
  return h;
}

function wireTaiwanCard(reopen) {
  Array.prototype.forEach.call(document.querySelectorAll("[data-twpol]"), function (b) {
    b.onclick = function () { if (setTaiwanPolicy(b.getAttribute("data-twpol"))) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-twact]"), function (b) {
    b.onclick = function () { if (doTaiwanAction(b.getAttribute("data-twact"))) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-twtake]"), function (b) {
    b.onclick = function () { if (window.tpTakeStep && tpTakeStep(b.getAttribute("data-twtake"))) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-twnet]"), function (b) {
    b.onclick = function () { if (taiwanNet(+b.getAttribute("data-twnet"))) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-twrecog]"), function (b) {
    b.onclick = function () { if (usRecogniseTaiwan()) { renderAll(); reopen(); } };
  });
}

function taiwanRegionLine(abbr) {
  return '<div class="sm" style="margin-top:8px">💭 Independence wish here <b>' + Math.round(taiwanWish(abbr)) + '</b>/100 · 🇹🇼 avg ' + Math.round(taiwanWish()) + '</div>';
}

// ---------- China game: Taiwan on the Map, in Provinces, and a region sheet ----------
function twTileBg(v) { // 💭 wish: below 50 blue, 50 grey, above 50 gold (deeper further from 50)
  var hue = v < 50 ? 215 : 42, sat = Math.round(clamp(12 + Math.abs(v - 50) * 3.2, 12, 90));
  return "background:linear-gradient(180deg,hsl(" + hue + "," + sat + "%,52%),hsl(" + hue + "," + sat + "%,36%))";
}
function twCnMapHTML() {
  var regs = GameData.countries.tw.regions;
  return '<div class="tilegrid" style="grid-template-columns:repeat(8,1fr)" aria-label="Taiwan tile map">' + regs.map(function (r) {
    var w = taiwanWish(r.a), sel = selected && selected.twa === r.a;
    return '<button class="tile' + (r.a.length >= 3 ? " long" : "") + (sel ? " selected" : "") + '" data-twtile="' + r.a + '" style="grid-column:' + (r.x + 2) + ';grid-row:' + (r.y + 1) + ';' + twTileBg(w) +
      '" aria-label="' + r.n + ', independence wish ' + Math.round(w) + '" title="' + r.n + '"><b>' + r.a + '</b><span>' + Math.round(w) + '</span></button>';
  }).join("") + '</div><div class="sm mut" style="text-align:center;margin-top:6px">🇹🇼 22 counties & cities · 💭 independence wish (🔵 below 50 · 🟡 above) · avg ' +
    Math.round(taiwanWish()) + ' · 🏛️ ' + Math.round(taiwanActual()) + ' · tap = details</div>';
}
function wireTwTiles() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-twtile]"), function (b) {
    b.onclick = function () { openCnTwRegion(b.getAttribute("data-twtile")); };
  });
}
function twCnListHTML() {
  var t = ensureTaiwan(), regs = GameData.countries.tw.regions.slice().sort(function (a, b) { return taiwanWish(b.a) - taiwanWish(a.a); });
  return '<p class="sm mut">🇹🇼 🤝 ' + Math.round(G.rel.tw) + ' · 💭 ' + Math.round(taiwanWish()) + ' · 🏛️ ' + Math.round(taiwanActual()) + ' · 💰 ' + fmt(G.treasury) + ' · tap a region to invest</p>' +
    regs.map(function (r) {
      var inv = (t.cnInv && t.cnInv[r.a]) || 0;
      return '<button class="row card" data-twrow="' + r.a + '" style="margin-bottom:6px"><span class="grow"><b>' + r.n + '</b> <span class="sm mut">' + r.kind + '</span><br>' +
        '<span class="sm">💭 ' + Math.round(taiwanWish(r.a)) + ' · 👥 ' + r.pop + 'M · 🏭 ' + r.dev + (inv ? ' · 💼 ' + fmt(inv) : "") + '</span></span><span>›</span></button>';
    }).join("");
}
function wireTwRows() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-twrow]"), function (b) {
    b.onclick = function () { openCnTwRegion(b.getAttribute("data-twrow")); };
  });
}
function openCnTwRegion(abbr) {
  var r = GameData.countries.tw.regions.filter(function (x) { return x.a === abbr; })[0], t = ensureTaiwan(), I = GameData.taiwan.cnInvest;
  selected = { twa: abbr };
  var nx = cnInvestTaiwanNext(abbr), chk = canCnInvestTaiwan(abbr);
  var h = '<div class="kv" style="margin-bottom:9px"><div><small>💭 WISH</small><b>' + Math.round(taiwanWish(abbr)) + '</b>/100 · avg ' + Math.round(taiwanWish()) + '</div>' +
    '<div><small>🏛️</small>' + r.kind + ' · ' + r.cap + '</div><div><small>👥</small>' + r.pop + 'M · 🏭 ' + r.dev + '</div>' +
    '<div><small>💼 MAINLAND</small>' + fmt(nx[1]) + '</div></div>' +
    '<div class="sm mut" style="margin-bottom:9px;line-height:1.6">' + r.ind + '<br>' + r.res + ' · ' + r.geo + '</div>' +
    '<div class="card"><h3>🏭 Mainland investment</h3><div class="btnrow"><button data-twinv="' + abbr + '" ' + (chk.ok ? "" : "disabled") + '>🏭 Invest ' + fmt(I.amount) +
    '<br><span class="sm mut">💭 ' + sgn(nx[0], 1) + ' here · 🇹🇼🤝 +' + I.rel + (chk.ok ? "" : " · " + chk.why) + '</span></button></div>' +
    '<p class="sm mut" style="line-height:1.6">Jobs from mainland firms soften the wish for independence here; each further ' + fmt(I.amount) + ' does a little less. Game approximations.</p></div>';
  openSheet("🇹🇼 " + r.n, h, "twregion");
  Array.prototype.forEach.call(document.querySelectorAll("[data-twinv]"), function (b) {
    b.onclick = function () { if (cnInvestTaiwan(abbr)) { renderAll(); openCnTwRegion(abbr); } };
  });
}

Object.assign(window, { taiwanBarsHTML, taiwanRegionLine, taiwanPolicyHTML, wireTaiwanCard, twCnMapHTML, wireTwTiles, twCnListHTML, wireTwRows, openCnTwRegion });
