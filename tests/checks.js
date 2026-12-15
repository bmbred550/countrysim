/* Game checks shared by tests/index.html (runs in your browser) and tests/run.mjs (GitHub Actions).
   Each check gets `w`, the game page's window, loaded with ?seed=1, and returns
   {ok:true, info} or throws an Error explaining what broke. */
(function (root) {
  "use strict";

  // Start a new game the same way the Start button does.
  function start(w, party, stance) {
    w.pendingParty = party || "D";
    w.pendingStance = stance || "balanced";
    w.document.getElementById("startBtn").click();
    return w.__game;
  }

  // Advance day by day until `toDay` or game over. Event pop-ups are answered by trying
  // choice `pick` first, then the others, so the run is fully scripted.
  function play(w, toDay, pick) {
    var g = w.__game, guard = 0;
    pick = pick || 0;
    while (!g.G.over && g.G.day < toDay) {
      if (++guard > 50000) throw new Error("play() did not finish by day " + toDay);
      var pe = g.pending;
      if (pe) {
        var n = pe.choices.length;
        for (var t = 0; t < n && g.pending === pe; t++) g.chooseEvent((pick + t) % n);
        if (g.pending === pe) throw new Error("Stuck on event '" + pe.title + "' on day " + g.G.day);
        continue;
      }
      g.tickDay();
    }
    return g.G.day;
  }

  function snapshot(w) {
    var g = w.__game;
    return JSON.stringify({ G: g.G, US: g.US, MX: g.MX, rng: g.RNG.s });
  }

  function badNumbers(obj, path, out, depth) {
    if (!obj || depth > 5) return out;
    for (var k in obj) {
      var v = obj[k];
      if (typeof v === "number" && !isFinite(v)) out.push(path + "." + k);
      else if (v && typeof v === "object") badNumbers(v, path + "." + k, out, depth + 1);
    }
    return out;
  }

  function assert(cond, msg) { if (!cond) throw new Error(msg); }

  // Key numbers recorded every 6 months: the "golden run". Rounded so that tiny
  // floating-point differences between browsers do not matter.
  function r(x) { return typeof x === "number" ? Number(x.toPrecision(8)) : x; }
  function goldenRun(w) {
    var g = start(w, "D", "balanced"), rows = [];
    for (var day = 180; ; day += 180) {
      play(w, day, 0);
      var G = g.G, e = G.econ || {};
      rows.push({
        day: G.day, treasury: r(G.treasury), influence: r(G.influence), approval: r(G.approval),
        relation: r(G.relation), debt: r(G.debt), immigration: r(G.immigration), grievance: r(G.grievance),
        impeach: r(g.impeachmentRisk().risk), growth: r(e.growth), infl: r(e.infl), fed: r(e.fed),
        mxShare: r(g.MX.reduce(function (t, s) { return t + s.share; }, 0)),
        usLean: r(g.US.reduce(function (t, s) { return t + s.structLean; }, 0)),
        over: G.over ? G.endKind : ""
      });
      if (G.over || day >= g.TOTAL_DAYS) break;
    }
    return rows;
  }

  var CHECKS = [
    { name: "Map has 51 US tiles, 32 Mexico tiles, 538 EV, no overlapping tiles", run: function (w) {
      var g = w.__game;
      assert(g.US.length === 51, "US tiles: " + g.US.length);
      assert(g.MX.length === 32, "Mexico tiles: " + g.MX.length);
      var ev = g.US.reduce(function (t, s) { return t + s.ev; }, 0);
      assert(ev === 538, "EV total: " + ev);
      [g.US, g.MX].forEach(function (list) {
        var seen = {};
        list.forEach(function (s) { var k = s.x + "," + s.y; assert(!seen[k], "Two tiles at " + k + ": " + seen[k] + ", " + s.a); seen[k] = s.a; });
      });
      return "ok";
    } },
    { name: "Engine modules are loaded and wired in", run: function (w) {
      var E = w.Engine;
      assert(E && E.rng && E.save && E.bus && E.clock, "window.Engine is missing parts");
      assert(w.__game.RNG === E.rng.state, "Game RNG is not the engine RNG");
      var days = 0, months = 0;
      E.bus.on("day", function () { days++; });
      E.bus.on("month", function () { months++; });
      start(w, "D", "balanced"); play(w, 60);
      assert(days === 60 && months === 2, "Expected 60 day and 2 month events, got " + days + " and " + months);
      return "save v" + E.save.SAVE_VERSION + " · systems " + JSON.stringify(E.clock.systems());
    } },
    { name: "Country data passes the schema, and the schema catches mistakes", run: function (w) {
      var D = w.GameData;
      assert(D && D.countries && D.validateCountry, "window.GameData is missing");
      assert(D.problems.length === 0, D.problems.slice(0, 5).join(" | "));
      var bad = JSON.parse(JSON.stringify(D.countries.us));
      bad.regions[1].x = bad.regions[0].x; bad.regions[1].y = bad.regions[0].y;
      bad.regions[2].ev = 0; bad.regions[3].sens = { nonsense: 2 }; bad.government.type = "monarchy";
      var found = D.validateCountry(bad);
      assert(found.length >= 4, "Schema missed planted mistakes: " + found.join(" | "));
      var ids = Object.keys(D.countries).map(function (k) { return D.countries[k].id + ":" + D.countries[k].regions.length; });
      return ids.join(" · ") + " · planted mistakes caught: " + found.length;
    } },
    { name: "Same seed gives the same game", run: function (w) {
      start(w, "R", "market"); play(w, 400); var a = snapshot(w);
      start(w, "R", "market"); play(w, 400); var b = snapshot(w);
      assert(a === b, "Two runs with the same seed differ by day 400");
      return "identical after day 400";
    } },
    { name: "Save, then load, continues exactly", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        start(w, "D", "interv"); play(w, 300);
        assert(w.__game.saveGame(true), "saveGame() refused at day " + w.__game.G.day);
        var saved = ls.getItem(key);
        play(w, 900); var a = snapshot(w);
        ls.setItem(key, saved);
        assert(w.__game.loadGame(), "loadGame() failed");
        play(w, 900); var b = snapshot(w);
        assert(a === b, "Loaded game drifted from the original by day 900");
        ls.setItem(key, "{broken");
        assert(w.__game.readSave() === null, "A corrupt save was not ignored");
        return "identical after reload";
      } finally {
        if (backup === null) ls.removeItem(key); else ls.setItem(key, backup);
      }
    } },
    { name: "Full games run without errors or broken numbers", run: function (w) {
      var combos = [["D", "market"], ["R", "market"], ["D", "balanced"], ["R", "balanced"], ["D", "interv"], ["R", "interv"]];
      var ends = [];
      combos.forEach(function (c, i) {
        var g = start(w, c[0], c[1]);
        for (var d = 90; !g.G.over && d <= g.TOTAL_DAYS; d += 90) {
          play(w, d, i);
          var bad = badNumbers(g.G, "G", [], 0).concat(badNumbers(g.US, "US", [], 0), badNumbers(g.MX, "MX", [], 0));
          assert(!bad.length, c.join("/") + " day " + g.G.day + ": not a number in " + bad.slice(0, 5).join(", "));
        }
        ends.push(c.join("/") + " " + (g.G.endKind || "running") + " d" + g.G.day);
      });
      return ends.join(" · ");
    } },
    { name: "Golden run matches the recorded one", golden: true, run: function (w, golden) {
      var rows = goldenRun(w);
      if (!golden) return { rows: rows, info: "no recorded golden run to compare" };
      var n = Math.max(rows.length, golden.length);
      for (var i = 0; i < n; i++) {
        var a = rows[i], b = golden[i];
        assert(a && b, "Golden run length differs: " + rows.length + " vs recorded " + golden.length);
        for (var k in b) assert(a[k] === b[k], "Day " + b.day + ": " + k + " is " + a[k] + ", recorded " + b[k]);
      }
      return { rows: rows, info: rows.length + " snapshots match" };
    } }
  ];

  root.GAME_CHECKS = { CHECKS: CHECKS, start: start, play: play, snapshot: snapshot, goldenRun: goldenRun };
})(typeof window !== "undefined" ? window : globalThis);
