// Midnight Atlas slice 6: motion (DESIGN.md "Motion"). UI-only state: nothing here is saved or read by the sim.
// - Tile flip: a US tile whose projected winner changes plays .na-flipped (CSS in night-atlas.css).
// - Election reveal: results-map tiles appear column by column, east to west (CSS .na-reveal).
// - HUD count: treasury / influence / approval / confidence count to their new value.
// Everything is skipped under prefers-reduced-motion, and the CSS turns the animations off there too.

var NA_FLIP_MS = 550, NA_COUNT_MS = 350;
var _naFlip = { g: null, win: {}, at: {} };
var _naCount = { g: null, shown: {}, raf: {} };

function naReduced() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// Returns " na-flipped" (plus a negative delay so a re-render mid-flip keeps the animation's place), or "".
function naFlipFor(key, winner) {
  if (_naFlip.g !== G) { _naFlip = { g: G, win: {}, at: {} }; }
  var prev = _naFlip.win[key], now = Date.now();
  _naFlip.win[key] = winner;
  if (prev !== undefined && prev !== winner && !naReduced()) _naFlip.at[key] = now;
  var t = _naFlip.at[key];
  if (t === undefined || now - t >= NA_FLIP_MS) return { cls: "", style: "" };
  return { cls: " na-flipped", style: "animation-delay:-" + (now - t) + "ms;" };
}

var NA_FMT = {
  money: function (n) { return fmt(n); },
  pct: function (n) { return Math.round(n) + "%"; },
  int: function (n) { return String(Math.round(n)); },
  floor: function (n) { return String(Math.floor(n)); }
};

// A HUD number that counts to its new value. `kind` picks the formatter above.
function naCount(key, n, kind, cls) {
  return '<span data-count="' + key + '" data-n="' + n + '" data-fmt="' + kind + '"' + (cls ? ' class="' + cls + '"' : "") + ">" +
    NA_FMT[kind](n) + "</span>";
}

// Call after the HUD's innerHTML is set.
function naAnimateCounts() {
  if (_naCount.g !== G) {
    for (var k in _naCount.raf) cancelAnimationFrame(_naCount.raf[k]);
    _naCount = { g: G, shown: {}, raf: {} };
  }
  Array.prototype.forEach.call(document.querySelectorAll("#hud [data-count]"), function (el) {
    var key = el.getAttribute("data-count"), to = +el.getAttribute("data-n"), f = NA_FMT[el.getAttribute("data-fmt")];
    var from = _naCount.shown[key];
    if (_naCount.raf[key]) { cancelAnimationFrame(_naCount.raf[key]); delete _naCount.raf[key]; }
    if (from === undefined || from === to || naReduced() || f(from) === f(to)) { _naCount.shown[key] = to; return; }
    el.textContent = f(from);
    var t0 = performance.now();
    function step(t) {
      var p = Math.min(1, (t - t0) / NA_COUNT_MS), e = 1 - (1 - p) * (1 - p), v = from + (to - from) * e;
      _naCount.shown[key] = v;
      var cur = document.querySelector('#hud [data-count="' + key + '"]');
      if (cur) cur.textContent = f(p < 1 ? v : to);
      if (p < 1) _naCount.raf[key] = requestAnimationFrame(step);
      else { delete _naCount.raf[key]; _naCount.shown[key] = to; }
    }
    _naCount.raf[key] = requestAnimationFrame(step);
  });
}

// Tapping a revealing results map finishes the reveal at once (the tally and buttons never wait for it).
document.addEventListener("pointerdown", function (e) {
  var g = e.target && e.target.closest && e.target.closest(".na-reveal-grid");
  if (g) g.classList.add("na-done");
}, true);

Object.assign(window, { naReduced, naFlipFor, naCount, naAnimateCounts });
