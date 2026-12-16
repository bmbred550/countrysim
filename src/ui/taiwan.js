// Taiwan's status card: 💭 independence wish and 🏛️ actual independence, with the steps still to come.
// Shown at the top of the Journal 🇹🇼 tab, in the Taiwan Diplo panel and on Taiwan region sheets.
// Rules in src/systems/taiwan.js, numbers in data/taiwan.js.

function taiwanBarsHTML() {
  var t = ensureTaiwan(), D = GameData.taiwan, w = taiwanWish(), a = t.actual;
  var regs = GameData.countries.tw.regions.map(function (r) { return [r, taiwanWish(r.a)]; }).sort(function (x, y) { return y[1] - x[1]; });
  var hi = regs[0], lo = regs[regs.length - 1];
  var h = '<div class="card jcard" id="twStatus"><h3>🇹🇼 Taiwan\'s status</h3>' +
    meterHTML("💭 Independence wish", w, 0, 100, "var(--gold)", "<b>" + Math.round(w) + "</b>/100 · ▲ +" + (D.drift * 12).toFixed(1) + "/yr if nothing is done") +
    '<div class="sm mut" style="margin:2px 0 8px">Highest ' + hi[0].n + ' ' + Math.round(hi[1]) + ' · lowest ' + lo[0].n + ' ' + Math.round(lo[1]) + '</div>' +
    meterHTML("🏛️ Actual independence", a, 0, 100, "var(--up)", "<b>" + Math.round(a) + "</b>/100 · moves only by steps");
  h += '<div class="why" style="margin-top:6px">' + D.steps.map(function (s) {
    var chk = taiwanStepCheck(s), n = t.steps[s.id] || 0, times = s.times || 1;
    var mark = chk.done ? '<b class="up">✓</b>' : n ? '<b class="up">' + n + '/' + times + '</b>' : '<span class="mut">○</span>';
    return mark + ' ' + s.icon + ' ' + s.name + ' <span class="mut">+' + s.add + (times > 1 ? " each" : "") +
      (chk.done ? "" : " · " + (chk.ok ? "ready" : chk.why)) + '</span>';
  }).join("<br>") + '</div>';
  var wait = D.stepGap - (G.day - t.last);
  h += '<p class="sm mut" style="margin:6px 0 0">Taiwan takes at most one step a year' + (wait > 0 && t.last > 0 ? ' (next in ' + durStr(wait) + ')' : '') +
    '. Game approximations.</p></div>';
  return h;
}

function taiwanRegionLine(abbr) {
  return '<div class="sm" style="margin-top:8px">💭 Independence wish here <b>' + Math.round(taiwanWish(abbr)) + '</b>/100 · 🇹🇼 avg ' + Math.round(taiwanWish()) + '</div>';
}

Object.assign(window, { taiwanBarsHTML, taiwanRegionLine });
