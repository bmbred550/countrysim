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

  // Start a China-mode game the same way the start screen does (🇨🇳 country, then a line).
  function startChina(w, line) {
    w.document.querySelector('[data-country="cn"]').click();
    w.pendingLine = line || "prosperity";
    w.document.getElementById("startBtn").click();
    w.pendingCountry = "us"; w.renderStances();
    return w.__game;
  }

  // Start a Taiwan-mode game the same way the start screen does (🇹🇼 country, then a party).
  function startTaiwan(w, party) {
    w.document.querySelector('[data-country="tw"]').click();
    w.pendingTwParty = party || "green";
    w.document.getElementById("startBtn").click();
    w.pendingCountry = "us"; w.renderStances();
    return w.__game;
  }

  function snapshot(w) {
    var g = w.__game;
    return JSON.stringify({ G: g.G, US: g.US, MX: g.MX, PR: g.PR, rng: g.RNG.s });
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
  function cnHasPart(w, s, word) { return w.cnHappyTarget(s).parts.some(function (p) { return p[0].indexOf(word) >= 0; }); }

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
        relation: r(G.relations[w.HF_PAIR]), debt: r(G.debt), immigration: r(G.immigration), grievance: r(G.grievance),
        impeach: r(g.impeachmentRisk().risk), growth: r(e.growth), infl: r(e.infl), fed: r(e.fed),
        mxShare: r(g.MX.reduce(function (t, s) { return t + s.share; }, 0)),
        usLean: r(g.US.reduce(function (t, s) { return t + s.structLean; }, 0)),
        over: G.over ? G.endKind : ""
      });
      if (G.over || day >= g.TOTAL_DAYS) break;
    }
    return rows;
  }

  // A scripted game that uses most player actions, so moved code paths get exercised:
  // investment (private, government, local), divest, green toggle, every diplomacy option, a value
  // reform, surveillance, spies, covert op, show of force, invasion and occupation orders, campaigning,
  // whip votes. Key numbers are recorded every 120 days, like the golden run.
  function actionsRun(w) {
    var g = start(w, "R", "market"), rows = [], log = [];
    var mx = function (a) { return g.MX.filter(function (s) { return s.a === a; })[0]; };
    var us = function (a) { return g.US.filter(function (s) { return s.a === a; })[0]; };
    var act = function (label, fn) {
      if (g.pending) play(w, g.G.day, 0);
      try { var r = fn(); log.push(label + (r === false ? ":no" : "")); }
      catch (e) { throw new Error("Action '" + label + "' on day " + g.G.day + " threw: " + e.message); }
    };
    var snap = function () {
      var G = g.G, e = G.econ || {};
      rows.push({ day: G.day, treasury: r(G.treasury), influence: r(G.influence), approval: r(G.approval),
        relation: r(G.relations[w.HF_PAIR]), debt: r(G.debt), grievance: r(G.grievance), immigration: r(G.immigration),
        growth: r(e.growth), infl: r(e.infl), spy: G.spyLvl,
        mxShare: r(g.MX.reduce(function (t, s) { return t + s.share; }, 0)),
        occupied: g.MX.filter(function (s) { return s.occ; }).map(function (s) { return s.a; }).join(","),
        over: G.over ? G.endKind : "" });
    };
    play(w, 10, 0);
    act("invest priv BC", function () { return g.invest(mx("BC"), 2, "priv"); });
    act("invest gov SON reserve", function () { return g.invest(mx("SON"), 3, "gov", "reserve"); });
    act("invest gov CHIH debt", function () { return g.invest(mx("CHIH"), 2, "gov", "debt"); });
    act("invest local TX", function () { return g.investLocal(us("TX"), 2, "gov", "budget"); });
    act("green on", function () { return g.setGreenDev(true); });
    ["trade", "aid", "summit", "joint", "tariff"].forEach(function (id) { act("diplomacy " + id, function () { return g.diplomacy(id); }); });
    act("reform imm", function () { return g.doReform("imm"); });
    act("surveillance", function () { return g.doSurveillance(); });
    play(w, 60, 0);
    g.G.influence = 24; g.G.treasury += 200; // enough to afford the intelligence actions below
    act("spy up", function () { return g.upgradeSpy(); });
    act("spy up again", function () { return g.upgradeSpy(); });
    play(w, 120, 0); snap();
    act("covert", function () { return g.covertOp(mx("SIN")); });
    act("divest BC", function () { return g.divest(mx("BC"), 1); });
    act("force", function () { return w.doForce("force"); });
    act("campaign rally", function () { return g.campaignAction("rally"); });
    act("whip", function () { return g.whipVotes(); });
    play(w, 240, 0); snap();
    act("invade TAM", function () { return g.invade(mx("TAM")); });
    act("garrison", function () { return g.occAction(mx("TAM"), "gar+"); });
    act("civic", function () { return g.occAction(mx("TAM"), "civ+"); });
    play(w, 360, 0); snap();
    act("extract", function () { return g.occAction(mx("TAM"), "extract"); });
    act("green off", function () { return g.setGreenDev(false); });
    for (var d = 480; !g.G.over && d <= 1440; d += 120) { play(w, d, 0); snap(); }
    return { rows: rows, log: log };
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
    { name: "China and Germany: every region, Hong Kong and Macau in, Taiwan out", run: function (w) {
      var D = w.GameData, cn = D.countries.cn, de = D.countries.de;
      assert(cn && de, "China or Germany data missing");
      assert(JSON.stringify(D.partners) === '["cn","de","tw"]', "Partners should be China, Germany and Taiwan, got " + JSON.stringify(D.partners));
      assert(cn.playable === true && de.playable === false, "China is playable (China mode), Germany not yet");
      assert(de.regions.length === 16, "Germany should have 16 Länder, has " + de.regions.length);
      assert(cn.regions.length === 33, "China should have 33 regions, has " + cn.regions.length);
      var count = function (k) { return cn.regions.filter(function (r) { return r.kind === k; }).length; };
      assert(count("province") === 22 && count("autonomous region") === 5 && count("municipality") === 4 && count("SAR") === 2,
        "China kinds: " + ["province", "autonomous region", "municipality", "SAR"].map(count).join("/"));
      var by = {}; cn.regions.forEach(function (r) { by[r.a] = r; });
      assert(by.HK && by.HK.sar && by.HK.currency === "HKD", "Hong Kong missing or not a SAR");
      assert(by.MO && by.MO.sar && by.MO.currency === "MOP", "Macau missing or not a SAR");
      cn.regions.forEach(function (r) { assert(!/taiwan|^tw$/i.test(r.n + " " + r.a) && !/taiwan|taipei/i.test(r.cap), "China data includes " + r.n); });
      assert(de.regions.filter(function (r) { return r.kind === "city-state"; }).length === 3, "Germany should have 3 city-states");
      assert(cn.government.type === "one-party" && de.government.type === "parliamentary", "Wrong government types");
      ["cn", "de"].forEach(function (id) {
        var m = D.world.majors.filter(function (x) { return x.id === id; });
        assert(m.length === 1 && m[0].gdp === D.countries[id].national.gdp, id + " should be in the world tier once, from its country file");
      });
      return "🇨🇳 " + cn.regions.length + " (22 prov · 5 AR · 4 mun · 2 SAR) · 🇩🇪 " + de.regions.length + " Länder · world majors " + D.world.majors.length;
    } },
    { name: "Taiwan: 22 counties and cities, own partner panel, modest China link", run: function (w) {
      var D = w.GameData, tw = D.countries.tw;
      assert(tw && tw.playable === false && tw.regions.length === 22, "Taiwan should be a partner with 22 regions");
      var count = function (k) { return tw.regions.filter(function (r) { return r.kind === k; }).length; };
      assert(count("special municipality") === 6 && count("provincial city") === 3 && count("county") === 13,
        "Taiwan kinds: " + ["special municipality", "provincial city", "county"].map(count).join("/"));
      assert(D.world.majors.filter(function (x) { return x.id === "tw"; }).length === 1, "Taiwan should be in the world tier once");
      var g = start(w, "D", "balanced"), d = w.document;
      w.ensurePartners();
      var P = g.G.partners;
      assert(P.tw && Math.round(w.relOf("tw")) === w.partnerBaseline("tw"), "Taiwan relation should start at its baseline");
      play(w, 30, 0); g.G.influence = 24; g.G.treasury = 200;
      assert(JSON.stringify(w.rivalDriftParts("cn")) === "[]", "China drift moved with no US–Taiwan deal");
      var cn0 = w.relOf("cn"), tw0 = w.relOf("tw");
      assert(!w.canPartnerAction("de", "chips").ok && !w.canPartnerAction("tw", "supply").ok && !w.canPartnerAction("tw", "controls").ok, "Wrong actions offered to Taiwan");
      assert(w.doPartnerAction("tw", "chips") && P.tw.deals.chips === 360 && w.relOf("tw") > tw0, "Chip deal did not apply");
      assert(Math.abs(w.relOf("cn") - (cn0 - 3)) < 1e-9, "Chip deal should cost 3 China relation, got " + (w.relOf("cn") - cn0));
      assert(w.partnerFx().raw < 0 && w.partnerFx().lean.education > 0, "Chip deal has no US effect");
      var rd = w.rivalDriftParts("cn");
      assert(rd.length === 1 && rd[0][1] === -0.3, "China drift should show one Taiwan deal at −0.3, got " + JSON.stringify(rd));
      assert(w.doPartnerAction("tw", "defence") && Math.abs(w.rivalDriftParts("cn")[0][1] + 0.6) < 1e-9, "Two deals should drift −0.6");
      assert(w.rivalDriftParts("tw").length === 0, "China deals should not move Taiwan");
      g.G.influence = 24; var tw1 = w.relOf("tw"), cn1 = w.relOf("cn");
      assert(w.doPartnerAction("cn", "trade") && w.relOf("tw") === tw1 && w.relOf("cn") > cn1, "China trade deal should not touch Taiwan");
      // screens: Diplo tab, actions, map with 22 tiles, region sheet, invest tab
      w.diploCountry = "tw"; g.openScreen("diplo");
      assert(d.getElementById("sheetTitle").textContent.indexOf("🇹🇼") >= 0 && d.querySelector('[data-partner="chips"]'), "Taiwan panel missing");
      assert(/watches US ties/.test(d.getElementById("sheetBody").textContent), "Taiwan panel does not explain the China link");
      d.getElementById("partnerMapBtn").click();
      assert(w.mapView === "tw" && d.querySelectorAll('[data-tile^="TW:"]').length === 22, "Taiwan map did not open with 22 tiles");
      d.querySelector('[data-tile="TW:HC"]').click();
      assert(/Hsinchu City/.test(d.getElementById("sheetTitle").textContent) && d.querySelector("[data-pinv]"), "Hsinchu sheet missing or no invest buttons");
      w.closeSheet(); w.mapView = "NA"; w.renderMap(); w.diploCountry = "MX";
      w.investTab = "tw"; g.openScreen("invest");
      assert(d.querySelectorAll('[data-pstate^="tw:"]').length === 22, "Taiwan invest tab should list 22 rows");
      w.investTab = "MX"; w.closeSheet();
      // a save from before Taiwan still loads and gains Taiwan
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var raw = JSON.parse(JSON.stringify({ saveVersion: w.Engine.save.SAVE_VERSION, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX, PR: g.PR }));
        delete raw.G.partners.tw; delete raw.PR.tw; ls.setItem(key, JSON.stringify(raw));
        assert(g.loadGame(), "Save without Taiwan did not load");
        play(w, g.G.day + 1, 0);
        assert(g.G.partners.tw && g.G.partners.tw.init && w.partnerRegions("tw")[0].share === 0, "Taiwan missing after loading an older save");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "🇹🇼 22 (6 mun · 3 city · 13 cty) · 💾 chips −3 🇨🇳 · drift −0.3/deal · 🗺️ 22 tiles · invest tab · old save ok";
    } },
    { name: "Partners: relations, deals, tariffs, retaliation, old saves", run: function (w) {
      var g = start(w, "D", "balanced");
      w.ensurePartners();
      var P = g.G.partners, fx0 = JSON.stringify(w.partnerFx());
      assert(P.de && P.cn, "G.partners missing China or Germany");
      assert(Math.round(w.relOf("de")) === w.partnerBaseline("de") && Math.round(w.relOf("cn")) === w.partnerBaseline("cn"), "Relations should start at their baselines");
      assert(w.partnerFx().growth === 0 && w.partnerFx().raw === 0 && w.partnerLeanEffect(g.US[0].sens) === 0, "Partners change the US with no action taken: " + fx0);
      play(w, 30);
      var de0 = w.relOf("de"), cn0 = w.relOf("cn");
      g.G.influence = 24; g.G.treasury = 200;
      assert(!w.canPartnerAction("cn", "climate").ok && !w.canPartnerAction("de", "supply").ok, "Country-specific actions offered to the wrong partner");
      assert(w.doPartnerAction("de", "trade") && P.de.deals.trade === 360 && w.relOf("de") > de0, "Germany trade deal did not apply");
      assert(!w.doPartnerAction("de", "trade"), "Trade deal ignored its cooldown");
      assert(w.partnerFx().growth > 0 && w.partnerFx().raw < 0, "Trade deal has no economic effect");
      var t0 = g.G.treasury;
      assert(w.doPartnerAction("cn", "tariff") && Math.abs(w.relOf("cn") - (cn0 - 12)) < 1e-9 && g.G.treasury === t0 + 4, "China tariffs did not apply");
      w.relSet("cn", -60); P.cn.goodwill = -100;
      var next = (Math.floor(g.G.day / 30) + 1) * 30;
      play(w, next);
      assert(P.cn.retaliation > 0, "No retaliation at relation " + Math.round(w.relOf("cn")) + " with tariffs active");
      assert(w.partnerFx().lean.agriculture < 0, "Retaliation does not hit farm states");
      play(w, next + 400);
      assert(P.de.deals.trade === 0 && P.cn.deals.tariff === 0 && P.cn.retaliation === 0, "Deals or retaliation never ended");
      // a version 2 save (before partners) still loads, and gets partners the next day
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var d = JSON.parse(JSON.stringify({ saveVersion: 2, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX }));
        delete d.G.partners; ls.setItem(key, JSON.stringify(d));
        assert(g.loadGame(), "Version 2 save did not load");
        play(w, g.G.day + 1, 0);
        assert(g.G.partners && g.G.partners.cn && g.G.partners.de, "Partners were not created after loading a version 2 save");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "🇩🇪 start " + w.partnerBaseline("de") + " · 🇨🇳 start " + w.partnerBaseline("cn") + " · deal, tariff, retaliation, expiry ok · v2 save upgraded";
    } },
    { name: "Government rules come from the country data", run: function (w) {
      var gov = w.Engine.gov, us = w.GameData.countries.us;
      assert(gov && gov.type === us.government.type, "Engine.gov missing or wrong type");
      assert(gov.seats === 538 && gov.winTarget === 270, "US needs 270 of 538, got " + gov.winTarget + " of " + gov.seats);
      assert(gov.electionEveryDays === 720 && gov.electionsToWin === 5 && gov.totalDays === 3600, "US cycle should be 5 elections every 720 days");
      assert(w.__game.TOTAL_DAYS === gov.totalDays, "Game length does not use the government rules");
      var threw = "";
      try { w.Engine.createGovernment && w.Engine.createGovernment({ government: { type: "parliamentary" } }); } catch (e) { threw = e.message; }
      return gov.type + " · " + gov.winTarget + "/" + gov.seats + " EV · " + gov.electionsToWin + " elections × " + gov.electionEveryDays + " days" + (threw ? " · parliamentary: not yet" : "");
    } },
    { name: "World tiers: big economies monthly, the rest quarterly, old saves upgrade", run: function (w) {
      var data = w.GameData.world, g = start(w, "D", "balanced");
      assert(g.G.world && g.G.world.majors.cn && g.G.world.minors.bt, "New game has no G.world with majors and minors");
      assert(!g.G.world.majors.us && !g.G.world.majors.mx, "The US and Mexico are simulated in full, not in the world tier");
      assert(data.majors.length + data.minors.length === data.countries.length - 2, "Every other country should be in a tier");
      var t0 = Date.now();
      play(w, 360, 0);
      var ms = Date.now() - t0, W = g.G.world, cn = data.byId.cn, bt = data.byId.bt;
      assert(W.month === 12, "World ran " + W.month + " months in a year");
      var want = cn.gdp * (1 + cn.growth / 100);
      assert(Math.abs(W.majors.cn.gdp - want) < 1e-9, "China gdp " + W.majors.cn.gdp + ", expected " + want);
      var wantB = bt.gdp * (1 + bt.growth / 100);
      assert(Math.abs(W.minors.bt.gdp - wantB) < 1e-12, "Bhutan gdp " + W.minors.bt.gdp + ", expected " + wantB);
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        // a version 1 save (before step 11) still loads, and gets a world at the next month end
        var d = JSON.parse(JSON.stringify({ saveVersion: 1, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX }));
        delete d.G.world; ls.setItem(key, JSON.stringify(d));
        assert(g.loadGame(), "Version 1 save did not load");
        assert(!g.G.world, "World should be empty right after loading a version 1 save");
        play(w, g.G.day + 30, 0);
        assert(g.G.world && g.G.world.month === 1, "World was not created after loading a version 1 save");
        // a save from before the world list (11 majors and 6 blocs) keeps its countries and gains the rest
        d = JSON.parse(JSON.stringify({ saveVersion: 6, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX, PR: g.PR }));
        d.G.world = { majors: { cn: { gdp: 20, pop: 1410 }, in: { gdp: 4, pop: 1440 } }, blocs: { eur: { gdp: 9.5, pop: 330 } }, month: 5 };
        ls.setItem(key, JSON.stringify(d));
        assert(g.loadGame(), "Old-world save did not load");
        play(w, g.G.day + 30, 0);
        W = g.G.world;
        assert(!W.blocs && W.month === 6 && Math.abs(W.majors.cn.gdp - 20 * Math.pow(1 + cn.growth / 100, 1 / 12)) < 1e-9 && W.minors.bt && W.majors.jp,
          "Old-world save did not catch up: " + JSON.stringify({ blocs: !!W.blocs, month: W.month, cn: W.majors.cn }));
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return data.majors.length + " monthly, " + data.minors.length + " quarterly · 1 game year in " + ms + " ms · v1 and old-world saves upgraded";
    } },
    { name: "World list: every country, symmetric borders, blocs, and the schema catches mistakes", run: function (w) {
      var D = w.GameData, W = D.world;
      assert(W.countries.length === 197, "Expected 197 countries (193 UN members + Taiwan, Palestine, Kosovo, Vatican City), found " + W.countries.length);
      Object.keys(D.countries).forEach(function (id) {
        var c = W.byId[id], n = D.countries[id].national;
        assert(c && n && n.gdp === c.gdp && n.pop === c.pop && n.growth === c.growth, id + ": national totals should come from the world list");
      });
      var pop = 0, gdp = 0; W.countries.forEach(function (c) { pop += c.pop; gdp += c.gdp; });
      assert(pop > 7500 && pop < 8500 && gdp > 95 && gdp < 120, "World totals look wrong: " + Math.round(pop) + "m people, $" + gdp.toFixed(1) + "tn");
      var eu = W.blocs.filter(function (b) { return b.id === "eu"; })[0], au = W.blocs.filter(function (b) { return b.id === "au"; })[0];
      assert(eu && eu.members.length === 27 && au && au.members.length === 54, "EU should have 27 members and the African Union 54");
      var bad = JSON.parse(JSON.stringify({ countries: W.countries, blocs: W.blocs }));
      bad.countries[0].borders.push("zz"); bad.countries[1].gov = "empire"; bad.countries.push(JSON.parse(JSON.stringify(bad.countries[2])));
      bad.countries.filter(function (c) { return c.id === "de"; })[0].borders = ["pl"];
      var found = D.validateWorld(bad, D.countries);
      assert(found.length >= 4, "World schema missed planted mistakes: " + found.join(" | "));
      return W.countries.length + " countries · " + Math.round(pop) + "m people · $" + gdp.toFixed(0) + "tn · " + W.blocs.length + " blocs · planted mistakes caught: " + found.length;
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
    { name: "Player actions run without errors and match the recorded run", golden: "actions1", run: function (w, golden) {
      var out = actionsRun(w), rows = out.rows;
      if (!golden) return { rows: rows, info: "no recorded actions run to compare" };
      assert(rows.length === golden.length, "Actions run length differs: " + rows.length + " vs recorded " + golden.length);
      for (var i = 0; i < rows.length; i++) for (var k in golden[i])
        assert(rows[i][k] === golden[i][k], "Day " + golden[i].day + ": " + k + " is " + rows[i][k] + ", recorded " + golden[i][k]);
      return { rows: rows, info: out.log.length + " actions, " + rows.length + " snapshots match" };
    } },
    { name: "Every election path and an impeachment vote work", run: function (w) {
      var out = [];
      ["selfOwn", "succOwn", "selfOpp", "succOpp"].forEach(function (path, i) {
        var g = start(w, i % 2 ? "R" : "D", "balanced");
        g.G.approval = 70; g.G.influence = 24;
        var r = g.choosePath(path);
        play(w, 760, 0);
        out.push(path + (r === false ? " (refused)" : "") + "→" + (g.G.over ? g.G.endKind : "d" + g.G.day));
      });
      var g = start(w, "D", "market"), whips = 0, maxRisk = 0;
      play(w, 30, 0);
      for (var d = 31; d <= 700 && !g.G.over; d++) {
        g.G.approval = 3; g.G.influence = 24; g.G.scandalHeat = 40; g.G.debt = 1100;
        play(w, d, 0);
        var risk = g.impeachmentRisk().risk; maxRisk = Math.max(maxRisk, risk);
        if (!g.G.over && risk > 70 && whips < 2) { g.whipVotes(); whips++; }
      }
      assert(maxRisk >= 85, "Impeachment risk never reached the vote threshold (max " + maxRisk + ")");
      out.push("approval 3%, scandal, debt: risk " + Math.round(maxRisk) + ", " + whips + " whip votes → " + (g.G.endKind || "survived d" + g.G.day));
      return out.join(" · ");
    } },
    { name: "Rare Mexico events run without errors", run: function (w) {
      var g = start(w, "R", "market"), done = [];
      var mx = function (a) { return g.MX.filter(function (s) { return s.a === a; })[0]; };
      var step = function (label, fn) {
        if (g.pending) play(w, g.G.day, 0);
        try { fn(); done.push(label); } catch (e) { throw new Error(label + " threw: " + e.message); }
        play(w, g.G.day + 3, 0);
      };
      play(w, 20, 0);
      g.G.influence = 24; g.G.treasury += 400;
      ["cap", "tax", "south", "border"].forEach(function (k) { step("demand " + k, function () { g.invest(mx("NL"), 3, "gov", "reserve"); w.acceptDemand(k); }); });
      step("spy exposed", function () { g.upgradeSpy(); w.spyExposed(); });
      step("invade", function () { g.invade(mx("COAH")); });
      step("integration odds", function () { w.integrationOdds(mx("COAH")); });
      step("integrate", function () { g.occAction(mx("COAH"), "integrate"); });
      step("revolt", function () { if (mx("COAH").occ) w.revolt(mx("COAH")); });
      step("invade again", function () { g.G.treasury += 400; g.invade(mx("SON")); });
      step("withdraw", function () { g.occAction(mx("SON"), "withdraw"); });
      step("ceasefire", function () { w.doCeasefire(); });
      step("border militarisation", function () { w.doForce("border"); });
      ["negotiate", "mobilise"].forEach(function (k) { step("incursion " + k, function () {
        g.G.incursion = { a: "TX", stage: "contested", days: 0, deadline: g.G.day + 30, severity: 50 };
        g.incursionAction(k); }); });
      play(w, g.G.day + 90, 0);
      return done.length + " events · ended " + (g.G.endKind || "running d" + g.G.day);
    } },
    { name: "Invading starts a war: panel, posture, score, weariness, end", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      var mx = function (a) { return g.MX.filter(function (s) { return s.a === a; })[0]; };
      play(w, 30, 0);
      assert(!g.G.war, "War exists before any invasion");
      g.G.treasury += 400; g.G.influence = 24;
      g.invade(mx("SON"));
      assert(w.atWar() && g.G.war.score === 10 && g.G.war.posture === "hold", "Invasion did not start a war");
      assert(w.sheetKind === "war" && d.getElementById("sheetTitle").textContent.indexOf("War") >= 0, "War panel did not open");
      d.querySelector('[data-posture="offensive"]').click();
      assert(g.G.war.posture === "offensive", "Posture button did nothing");
      var t0 = g.G.treasury; play(w, 60, 0);
      assert(g.G.war.weariness > 5 && g.G.war.days >= 29, "Weariness did not grow: " + g.G.war.weariness);
      assert(w.impeachmentRisk().parts.some(function (p) { return /weariness/.test(p[0]); }), "Weariness missing from impeachment risk");
      g.G.influence = 24; g.invade(mx("BC"));
      assert(g.G.war.firstState === "SON" && w.sheetKind === "state", "Second invasion should join the same war");
      g.openScreen("war");
      assert(!d.getElementById("warCeaseBtn") && d.getElementById("peaceBtn"), "War panel should offer peace talks, not a ceasefire");
      g.openScreen("diplo");
      assert(d.getElementById("warPanelBtn"), "Diplo has no war panel button during the war");
      g.openScreen("menu"); assert(d.querySelector('[data-menu="war"]'), "Menu has no War entry");
      // advance: blocked under +20, works at +30 into a neighbour only
      g.G.war.score = 5; g.G.treasury += 400; g.G.influence = 24;
      assert(!w.canAdvance(mx("CHIH")).ok, "Advance allowed at score 5");
      g.G.war.score = 30;
      assert(!w.canAdvance(mx("YUC")).ok, "Advance allowed into a far state");
      assert(w.advanceTargets().indexOf(mx("CHIH")) >= 0, "Chihuahua should border Sonora");
      assert(w.warAdvance(mx("CHIH")) && mx("CHIH").occ && g.G.war.score === 20, "Advance into Chihuahua failed");
      // counter-attack: below −40 Mexico retakes the state with the most unrest each month
      g.G.war.score = -60; mx("CHIH").occ.unrest = 90;
      play(w, (Math.floor(g.G.day / 30) + 1) * 30 + 30, 0);
      assert(!mx("CHIH").occ, "Counter-attack did not retake Chihuahua");
      g.occAction(mx("SON"), "withdraw"); g.occAction(mx("BC"), "withdraw");
      play(w, g.G.day + 1, 0);
      assert(g.G.war && !g.G.war.active, "War did not end when no state was held");
      play(w, g.G.day + 600, 0);
      assert(g.G.war.weariness === 0, "Weariness never faded after the war");
      w.closeSheet();
      return "war started, posture, weariness, joined, advance, counter-attack, ended, faded";
    } },
    { name: "Peace talks: price, refusal, treaty with extra territory, truce, forced peace", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      var mx = function (a) { return g.MX.filter(function (s) { return s.a === a; })[0]; };
      play(w, 30, 0);
      g.G.treasury += 600; g.G.influence = 24;
      g.invade(mx("COAH"));
      assert(w.atWar(), "New invasion did not start a second war");
      var t = { keep: ["COAH"], cede: ["NL"], rep: 0 };
      assert(!w.peaceCheck(t).ok, "Talks allowed before 30 days");
      play(w, g.G.day + 31, 0);
      g.G.war.score = 5; g.G.relations[w.HF_PAIR] = -60;
      var c = w.peaceCheck(t);
      assert(c.ok && !c.accept && c.price === 10 + 20 + Math.round(mx("NL").pop), "Price/answer wrong: " + JSON.stringify(c));
      g.G.influence = 24;
      assert(!w.proposePeace(t) && g.G.influence === 22 && w.atWar(), "Refusal should cost ◆2 and keep the war");
      assert(!w.peaceCheck(t).ok, "Talks reopened at once after a refusal");
      g.G.war.talksCd = 0; g.G.war.score = 60;
      g.openScreen("war"); d.getElementById("peaceBtn").click();
      assert(w.sheetKind === "peace" && d.getElementById("tSend"), "Peace talks screen did not open");
      assert(w.proposePeace(t), "Treaty within the score was refused");
      assert(!w.atWar() && mx("COAH").occ.recognised && mx("NL").occ && mx("NL").occ.recognised, "Treaty terms not applied");
      play(w, g.G.day + 2, 0);
      assert(!w.atWar(), "A kept state restarted the war");
      g.G.influence = 24; g.invade(mx("TAM"));
      assert(!mx("TAM").occ, "Invasion allowed during the truce");
      // forced peace at −100
      g.G.warTruce = 0; g.G.influence = 24; g.invade(mx("TAM"));
      g.G.war.score = -99.99; g.G.war.posture = "defensive";
      play(w, g.G.day + 3, 0);
      assert(!w.atWar() && g.G.war.treaty.forced && !mx("TAM").occ, "No forced peace at −100");
      w.closeSheet();
      return "refused (◆2, 60d), signed: keep COAH + ceded NL, truce, forced peace at −100";
    } },
    { name: "Every screen opens without errors", run: function (w) {
      var g = start(w, "D", "balanced"), opened = [];
      play(w, 200, 0);
      g.invade && g.G.treasury > 0 && (g.G.treasury += 300, g.G.influence = 24, g.invade(g.MX[5]));
      var screens = ["budget", "economy", "politics", "invest", "diplo", "dossier", "news", "help", "menu", "education", "journal", "map"];
      screens.forEach(function (k) { g.openScreen(k); opened.push(k); });
      [g.US[0], g.US[43], g.MX[0], g.MX[5]].forEach(function (s) { g.openState(s); opened.push(s.a); });
      w.closeSheet();
      var body = w.document.getElementById("sheetBody");
      assert(body, "sheet body missing");
      return opened.length + " screens: " + opened.join(", ");
    } },
    { name: "Diplo shows China and Germany panels, region maps and actions", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 30, 0); g.G.influence = 24; g.G.treasury = 200;
      w.diploCountry = "MX"; g.openScreen("diplo");
      var tabs = d.querySelectorAll("[data-diplotab]");
      var first4 = Array.prototype.slice.call(tabs, 0, 4).map(function (b) { return b.getAttribute("data-diplotab"); }).join(",");
      assert(tabs.length === w.GameData.world.countries.length - 1 && first4 === "MX,cn,de,tw", "Expected Mexico, China, Germany, Taiwan, then every other country; got " + tabs.length + " starting " + first4);
      d.querySelector('[data-diplotab="cn"]').click();
      assert(d.getElementById("sheetTitle").textContent.indexOf("🇨🇳") >= 0, "China tab did not open");
      var cnBody = d.getElementById("sheetBody").cloneNode(true), tl = cnBody.querySelector('[role="tablist"]'); if (tl) tl.remove();
      assert(!/Taiwan/.test(cnBody.textContent), "China panel mentions Taiwan with no US–Taiwan deal running");
      d.querySelector('[data-partner="supply"]').click();
      assert(g.G.partners.cn.deals.supply === 360, "Supply-chain button did nothing");
      d.querySelector('[data-diplotab="de"]').click();
      assert(!d.querySelector('[data-partner="supply"]') && d.querySelector('[data-partner="climate"]'), "Wrong actions on the Germany panel");
      d.getElementById("partnerMapBtn").click();
      assert(w.mapView === "de" && d.querySelectorAll('[data-tile^="DE:"]').length === 16, "Germany map button did not open its map");
      w.mapView = "NA"; w.renderMap();
      w.diploCountry = "MX"; g.openScreen("diplo");
      d.querySelector('[data-diplotab="MX"]').click();
      assert(d.querySelector("[data-diplo]"), "Mexico panel did not come back");
      w.closeSheet();
      return "🇲🇽 · 🇨🇳 supply deal · 🇩🇪 map button · back to 🇲🇽";
    } },
    { name: "Map tab shows China and Germany, with region stances and sentiment", run: function (w) {
      var g = start(w, "D", "market"), d = w.document;
      w.renderMap();
      assert(d.querySelectorAll("[data-mapview]").length === 4, "Map should offer 4 views");
      d.querySelector('[data-mapview="cn"]').click();
      var cnTiles = d.querySelectorAll('[data-tile^="CN:"]');
      assert(cnTiles.length === 33 && !d.querySelector('[data-tile^="US:"]'), "China view should show 33 Chinese tiles only, got " + cnTiles.length);
      assert(!d.querySelector('[data-tile="CN:TW"]'), "Taiwan tile present");
      ["ideo", "share", "econ", "sent", "political"].forEach(function (m) { d.querySelector('[data-mode="' + m + '"]').click(); });
      d.querySelector('[data-tile="CN:HK"]').click();
      var body = d.getElementById("sheetBody").textContent;
      assert(/Hong Kong/.test(d.getElementById("sheetTitle").textContent) && /SAR/.test(body) && /HKD/.test(body), "Hong Kong sheet missing");
      w.closeSheet();
      d.querySelector('[data-mapview="de"]').click();
      assert(d.querySelectorAll('[data-tile^="DE:"]').length === 16, "Germany view should show 16 tiles");
      d.querySelector('[data-tile="DE:BY"]').click();
      assert(/Bavaria/.test(d.getElementById("sheetTitle").textContent), "Bavaria sheet missing");
      w.closeSheet();
      d.querySelector('[data-mapview="NA"]').click();
      assert(d.querySelectorAll('[data-tile^="US:"]').length === 51 && d.querySelectorAll('[data-tile^="MX:"]').length === 32, "US+Mexico view broken");
      // politics: sentiment follows the relation, a moved stance drifts home
      w.ensurePartners();
      var hk = g.PR.cn.filter(function (s) { return s.a === "HK"; })[0];
      assert(hk.sent === Math.round(w.relOf("cn") * 0.5 + w.partnerSentBase(hk)), "Sentiment should start at half the relation plus the region's own lean");
      var xj = g.PR.cn.filter(function (s) { return s.a === "XJ"; })[0];
      assert(hk.sent > xj.sent + 10, "Regions should not all feel the same (HK " + hk.sent + ", XJ " + xj.sent + ")");
      var sent0 = hk.sent; hk.ideo = hk.ideo0 - 40; w.relSet("cn", 60);
      play(w, 360);
      assert(hk.ideo > hk.ideo0 - 40 && hk.sent > sent0 + 3, "Stance did not drift home or sentiment did not follow the relation (" + Math.round(hk.ideo) + ", " + Math.round(hk.sent) + ")");
      assert(g.G.partners.cn.parts.some(function (p) { return /gap/.test(p[0]); }), "Relation drift has no ideology-gap term");
      // a version 3 save (before partner regions) loads with regions at their data values
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        ls.setItem(key, JSON.stringify({ saveVersion: 3, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX }));
        assert(g.loadGame(), "Version 3 save did not load");
        assert(hk.ideo === hk.ideo0 && hk.sent === 0, "Regions not reset when loading a version 3 save");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "🇨🇳 33 · 🇩🇪 16 · 🇺🇸🇲🇽 51+32 tiles · 5 colour modes · HK and Bavaria sheets · drift ok · v3 save upgraded";
    } },
    { name: "Investing in China and Germany: caps, screening, returns, pushback, selling", run: function (w) {
      var g = start(w, "D", "balanced");
      w.ensurePartners(); play(w, 30);
      var G = g.G, by = function (pid, a) { return g.PR[pid].filter(function (s) { return s.a === a; })[0]; };
      G.treasury = 2000; G.influence = 24; G.reserveFund = 150; G.privCap = 100;
      var by_ = by("de", "BY"), gd = by("cn", "GD"), hk = by("cn", "HK"), nx = by("cn", "NX");
      // Germany: government channel up to 50%
      w.relSet("de", 40);
      var t0 = G.treasury;
      assert(w.partnerInvest(by_, 40, "gov", "debt") && by_.shareGov > 0, "Germany government investment failed");
      for (var i = 0; i < 40 && w.partnerInvestPreview(by_, "gov", 60, "debt").ok; i++) w.partnerInvest(by_, 60, "gov", "debt");
      assert(Math.abs(by_.shareGov - 50) < 0.06, "Germany government cap should be 50%, got " + by_.shareGov.toFixed(2));
      var nw = by("de", "NW");
      for (i = 0; i < 40 && w.partnerInvestPreview(nw, "gov", 60, "debt").ok; i++) { w.partnerInvest(nw, 60, "gov", "debt"); w.relSet("de", 40); }
      // China: screening below relation 0, 25% government cap, SARs 50%
      w.relSet("cn", -5);
      assert(!w.partnerInvestPreview(gd, "gov", 10, "debt").ok, "China government investment should need relation > 0");
      w.relSet("cn", 30);
      for (i = 0; i < 40 && w.partnerInvestPreview(nx, "gov", 30, "debt").ok; i++) w.partnerInvest(nx, 30, "gov", "debt");
      assert(Math.abs(nx.shareGov - 25) < 0.06, "China government cap should be 25%, got " + nx.shareGov.toFixed(2));
      w.relSet("cn", 30);
      for (i = 0; i < 40 && w.partnerInvestPreview(hk, "gov", 30, "debt").ok; i++) { w.partnerInvest(hk, 30, "gov", "debt"); w.relSet("cn", 30); }
      assert(Math.abs(hk.shareGov - 50) < 0.06, "Hong Kong government cap should be 50%, got " + hk.shareGov.toFixed(2));
      // blocks: China at −40, or while retaliating
      w.relSet("cn", -45);
      assert(!w.partnerInvestPreview(gd, "priv", 5).ok, "China should block new investment at relation ≤ −40");
      w.relSet("cn", 30); G.partners.cn.retaliation = 30;
      assert(/Frozen/.test(w.partnerInvestPreview(gd, "priv", 5).reason), "China should freeze investment while retaliating");
      G.partners.cn.retaliation = 0;
      // private channel and the 80% total cap
      G.influence = 24; G.privCap = 100;
      assert(w.partnerInvest(gd, 5, "priv") && gd.sharePriv > 0, "Private investment failed");
      // returns, development and pushback over a year
      var div0 = G.partners.de.cumDiv, dev0 = by_.dev;
      play(w, G.day + 360);
      assert(G.partners.de.cumDiv > div0 && by_.dev > dev0, "No dividends or development from Bavaria");
      assert(G.partners.de.pushback > 0, "A 50% US government stake in Bavaria and North Rhine-Westphalia built no pushback");
      assert(w.partnerFx().supply > 0, "Resource shares added no raw-material supply");
      // selling
      var sh = by_.share;
      assert(w.partnerDivest(by_, 10) && Math.abs(by_.share - (sh - 10)) < 1e-9, "Selling 10 points failed");
      return "🇩🇪 BY gov 50% cap · 🇨🇳 screen at 0, gov 25%, HK 50%, block −40, freeze when retaliating · returns, dev, pushback, supply, sell ok";
    } },
    { name: "Invest screen and region sheets for China and Germany", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 30); w.ensurePartners();
      g.G.treasury = 500; g.G.influence = 24; g.G.reserveFund = 100; g.G.privCap = 60; w.relSet("cn", 30);
      w.investTab = "MX"; g.openScreen("invest");
      d.querySelector('[data-invtab="cn"]').click();
      assert(d.querySelectorAll("[data-pstate]").length === 33, "China invest list should have 33 rows");
      d.querySelector('[data-sort="price"]').click();
      d.querySelector('[data-pstate="cn:JS"]').click();
      assert(/Jiangsu/.test(d.getElementById("sheetTitle").textContent), "Jiangsu sheet did not open from the list");
      d.querySelector('[data-pinv="priv:5"]').click();
      assert(d.getElementById("pInvConfirm"), "No preview after picking an amount");
      d.getElementById("pInvConfirm").click();
      var js = g.PR.cn.filter(function (s) { return s.a === "JS"; })[0];
      assert(js.sharePriv > 0, "Private investment via the sheet did nothing");
      assert(d.querySelectorAll("[data-pinv]").length === 2, "Partner sheet should offer one $5bn button per channel");
      d.querySelector('[data-pinv="gov:5"]').click();
      d.querySelector('[data-pinvsrc="reserve"]').click();
      d.getElementById("pInvConfirm").click();
      assert(js.shareGov > 0 && g.G.reserveFund < 100, "Government investment from the reserve did nothing");
      var sh = js.share; d.getElementById("pDivestBtn") ? 0 : 0;
      if (js.share > 0.5) { d.getElementById("pDivestBtn").click(); assert(js.share < sh, "Sell button did nothing"); }
      g.openState(g.MX[0]);
      var mxBtns = Array.prototype.map.call(d.querySelectorAll("[data-invchan]"), function (b) { return b.getAttribute("data-invchan"); });
      assert(mxBtns.join(",") === "priv:5,gov:5", "Mexico sheet should offer only $5bn, got " + mxBtns.join(","));
      g.openState(g.US[0]);
      mxBtns = Array.prototype.map.call(d.querySelectorAll("[data-invchan]"), function (b) { return b.getAttribute("data-invchan"); });
      assert(mxBtns.join(",") === "priv:5,gov:5", "US sheet should offer only $5bn, got " + mxBtns.join(","));
      w.closeSheet(); g.openScreen("invest");
      d.querySelector('[data-invtab="de"]').click();
      assert(d.querySelectorAll("[data-pstate]").length === 16, "Germany invest list should have 16 rows");
      d.querySelector('[data-invtab="MX"]').click();
      assert(d.querySelectorAll("[data-state]").length === 32, "Mexico invest list broken");
      w.closeSheet();
      return "🇨🇳 33 rows · JS 🏢 + 🏛️ (🏦) + sell · 🇩🇪 16 rows · 🇲🇽 32 rows";
    } },
    { name: "Congress debates bills for 30 days, then votes; lobbying costs n² and can slip", run: function (w) {
      var g = start(w, "D", "balanced"), G = g.G, d = w.document;
      play(w, 1);
      var c = w.ensureCongress();
      assert(c.seats.length === 20, "Congress should have 20 seats");
      assert(w.congressCount("D") >= 6 && w.congressCount("D") <= 14, "Seat split out of range");
      assert(w.lawFx().revenue === 0 && w.lawFx().infMul === 1, "Law effects should be zero with no laws");
      // a 10–10 Congress: the Health bill starts 10–10
      c.seats = w.makeSeats(10); G.approval = 45; G.influence = 20;
      var appr = G.approval;
      var p = w.proposePreview("health");
      assert(p.ok && p.tally.yes === 10, "Proposal preview wrong: " + JSON.stringify(p));
      assert(w.congressPropose("health") && c.bill && c.bill.lean, "Proposing did not start a debate");
      // your own bill skips the intro card and opens the debate straight away
      assert(!g.pending, "Your own bill should not open the intro card");
      assert(c.bill.voteDay === G.day + 30, "Vote should be 30 days after introduction");
      // lobby two Republican loyalists: ◆1 + ◆3 = ◆4 (n² = 4)
      assert(d.querySelectorAll("[data-lobby]").length === 20, "Debate seats not shown in Politics");
      var loyalR = c.seats.map(function (s, i) { return s.p === "R" && !s.mod ? i : -1; }).filter(function (i) { return i >= 0; });
      var inf0 = G.influence;
      d.querySelector('[data-lobby="' + loyalR[0] + '"]').click();
      d.querySelector('[data-lobby="' + loyalR[1] + '"]').click();
      assert(Math.abs(inf0 - G.influence - 4) < 1e-9 && w.lobbyCost(c.bill) === 5, "Two lobbies should cost ◆4 in total, next ◆5");
      assert(c.bill.lean[loyalR[0]] === 2 && w.debateTally(c.bill).yes === 12, "Lobbied members should be firm yes, 12–8");
      // drift is seeded: lobbied loyalists against their party can slip back
      var slipped = 0, trials = 0;
      for (var k = 0; k < 200; k++) { c.bill.lean[loyalR[0]] = 2; w.driftBill(c.bill); trials++; if (c.bill.lean[loyalR[0]] < 2) slipped++; }
      assert(slipped > 20 && slipped < 90, "A lobbied loyalist should slip back about 1 in 4 times, got " + slipped + "/" + trials);
      // the vote comes on day 30 by itself, with no pause
      c.bill.lean = c.bill.lean.map(function (l, i) { return c.seats[i].p === "D" || i === loyalR[0] ? 2 : -2; });
      w.closeSheet(); play(w, c.bill.voteDay);
      assert(!c.bill && !g.pending && w.lawInForce("health") && w.lawFx().eff.social === 0.10, "Health Care law did not pass on day 30");
      assert(G.approval > appr, "Passing an own-party law with +3 approval should raise approval");
      assert(!w.proposePreview("taxcut").ok, "Proposal cooldown not applied");
      assert(!w.proposePreview("oversight").ok, "The player must not propose the Oversight Act");
      // laws expire; Congress writes and debates bills on its own until the first election
      c.laws.filter(function (l) { return l.id === "health"; })[0].until = G.day + 1;
      play(w, G.day + 2);
      assert(!w.lawInForce("health") && w.lawFx().eff.social === 0, "Health Care law did not expire");
      play(w, 700);
      assert(c.passed + c.failed >= 3, "Congress voted on too few bills by day 700: " + (c.passed + c.failed));
      return "20 seats · own bill → debate · 30-day debate · 2 lobbies = ◆4 · slip " + slipped + "/" + trials + " · " + c.passed + " passed / " + c.failed + " failed by day 700";
    } },
    { name: "Spending laws raise budget minimums while in force (US, Taiwan, China)", run: function (w) {
      // 🇺🇸 Infrastructure Act: Infrastructure min 8 → 12, no one-off charge; States' Rights lowers Education's
      var g = start(w, "D", "balanced"), G = g.G, d = w.document;
      play(w, 1);
      assert(w.sectorMin("infra") === 8 && w.sectorMin("education") === 8, "US minimums should start at the data floor");
      var t0 = G.treasury, note = w.enactLaw(w.lawById("infra"));
      assert(G.treasury === t0, "Infrastructure Act should not charge a one-off sum");
      assert(w.sectorMin("infra") === 12 && /min now 12%/.test(note), "Infrastructure Act should raise the minimum to 12%: " + note);
      G.budget.infra = 10;
      assert(w.sectorStatus("infra").under && w.sectorDrainPerMo("infra") > 0, "10% should be below the raised minimum and drain 🛟");
      w.openScreen("budget");
      assert(/12%\s*\(8 \+ 🏛️4\)/.test(d.getElementById("sheetBody").textContent), "Budget screen should show min 12% (8 + 🏛️4)");
      w.closeSheet();
      w.enactLaw(w.lawById("statesrights"));
      assert(w.sectorMin("education") === 5, "States' Rights Act should lower the Education minimum to 5%");
      w.ensureCongress().laws.forEach(function (l) { l.until = G.day + 1; });
      play(w, G.day + 2);
      assert(w.sectorMin("infra") === 8 && w.sectorMin("education") === 8 && !Object.keys(w.lawFx().min).length, "Minimums should return when the laws expire");
      // 🇹🇼 Special Defence Budget: Defence min 12 → 16, no −$10bn; not drafted once demilitarised
      g = startTaiwan(w, "green"); G = g.G; play(w, 1);
      w.tpLeg();
      t0 = G.treasury; note = w.tpEnactLaw(w.tpLawById("defence"));
      assert(G.treasury === t0 && w.budgetMin("defence") === 16 && /min now 16%/.test(note), "Special Defence Budget should raise Defence's minimum to 16% with no charge");
      G.budget.defence = 14;
      assert(w.budgetUnderfunded().some(function (c) { return c.id === "defence"; }), "14% Defence should be underfunded under the law");
      G.taiwan.demil = true;
      assert(!w.budgetUnderfunded().some(function (c) { return c.id === "defence"; }), "A demilitarised Taiwan has no Defence minimum");
      assert(!w.tpLawUsable(w.tpLawById("defence")) && w.tpLawUsable(w.tpLawById("semis")), "Defence bills must not be drafted without an army");
      G.taiwan.demil = false;
      // 🇨🇳 Social stability drive: Security min 10 → 14 while enacted
      g = startChina(w); G = g.G; play(w, 1);
      assert(w.budgetMin("security") === 10, "China Security minimum should start at 10%");
      G.influence = 10; g.cnTogglePolicy("stability");
      assert(w.budgetMin("security") === 14, "Stability drive should raise Security's minimum to 14%");
      g.cnTogglePolicy("stability");
      assert(w.budgetMin("security") === 10, "Repealing should restore the minimum");
      return "🇺🇸 🛣️ 8→12, 🎓 8→5, back on expiry · 🇹🇼 🛡️ 12→16, exempt when demilitarised · 🇨🇳 🛡️ 10→14";
    } },
    { name: "Education: three levels, budget split, delays, old saves", run: function (w) {
      var g = start(w, "D", "balanced");
      play(w, 1);
      var e = w.ensureEdu(), s = e.split;
      assert(s.school === 50 && s.trades === 30 && s.uni === 20, "Default split should be 50/30/20");
      var hc = w.EDU_LEVELS.reduce(function (t, l) { return t + l.w * e[l.id]; }, 0);
      assert(Math.abs(g.G.humanCap - hc) < 1e-9, "Human capital is not the weighted sum of the three levels");
      assert(e.pipe.school.length === 48 && e.pipe.trades.length === 6 && e.pipe.uni.length === 24, "Pipeline lengths wrong");
      // shifting: +5 takes from the largest other level, −5 gives to the smallest; 10–80% each
      assert(w.eduShift("uni", 1) && s.uni === 25 && s.school === 45, "+5 to universities should come from schools");
      assert(w.eduShift("uni", -1) && s.uni === 20 && s.trades === 35, "−5 from universities should go to the smallest level");
      while (w.eduShift("trades", 1)) {}
      assert(s.trades === 80 && s.school === 10 && s.uni === 10 && s.school + s.trades + s.uni === 100, "Split limits not kept: " + JSON.stringify(s));
      assert(!w.eduShift("school", -1), "A level went below 10%");
      // delays: trades (6 months) responds within a year; schools (4 years) have not started to fall
      var tr0 = e.trades, sc0 = e.school, uniRoot = w.eduRoot("uni"), trRoot = w.eduRoot("trades");
      assert(trRoot > uniRoot, "Trades funding root should exceed universities after the shift");
      play(w, 400);
      assert(e.trades > tr0 + 1, "Trades did not rise within a year (" + tr0.toFixed(1) + " → " + e.trades.toFixed(1) + ")");
      assert(e.pipe.school[e.pipe.school.length - 1] < e.pipe.school[0], "Cutting schools did not lower what enters the school pipeline");
      assert(e.pipe.school[0] > e.pipe.school[e.pipe.school.length - 1] && Math.abs(w.eduTarget("school") - Math.min(95, Math.max(12, e.pipe.school[0] + w.eduBoost("school")))) < 1e-9, "Schools should still be heading for what was funded 4 years ago");
      // a version 5 save (before education) still loads, and gets the three levels from its human capital
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var d = JSON.parse(JSON.stringify({ saveVersion: 5, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX, PR: g.PR }));
        delete d.G.edu; d.G.humanCap = 61; ls.setItem(key, JSON.stringify(d));
        assert(g.loadGame(), "Version 5 save did not load");
        play(w, g.G.day + 1, 0);
        assert(g.G.edu && Math.abs(g.G.edu.school - 61) < 1 && Math.abs(g.G.humanCap - 61) < 1, "Old save did not start the levels from its human capital");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "50/30/20 · shift limits ok · 🛠️ " + tr0.toFixed(1) + "→" + e.trades.toFixed(1) + " in a year · 🏫 waits · v5 save upgraded";
      } },
    { name: "Journal: goals, special events, Taiwan question chain, old saves", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 1);
      var j = w.ensureJournal();
      assert(w.journalEntries().length >= 30, "Journal has too few entries");
      // nothing happens on its own: a passive year opens events but applies no effect and pursues no goal
      var inf0 = g.G.influence;
      play(w, 30 * 16);
      assert(Object.keys(j.goals).length === 0, "A goal started without the player");
      assert(j.events.us_jubilee && j.events.us_jubilee.state !== "done", "Jubilee should have opened and not been answered");
      assert(j.events.us_jubilee.state === "lapsed", "Unanswered event did not lapse after 90 days");
      assert(j.events.cn_taiwan && j.events.cn_taiwan.state === "open", "The Taiwan question did not open in month 14");
      assert(!j.events.cn_strait, "Strait crisis opened without its flag");
      // answer the Taiwan question: reassure Taipei → flag → strait crisis at the next month end after month 18
      var cn0 = w.relOf("cn");
      assert(w.chooseJournal("cn_taiwan", 1), "Could not answer the Taiwan question");
      assert(Math.abs(w.relOf("cn") - (cn0 - 10)) < 1e-9 && j.flags.strait, "Reassure Taipei: China −10 and the strait flag");
      play(w, 30 * 19);
      assert(j.events.cn_strait && j.events.cn_strait.state === "open", "Strait crisis did not follow");
      j.events.cn_strait.until = g.G.day + 900; // keep it open for the screen check below
      g.G.influence = 2;
      assert(!w.canChooseJournal("cn_strait", 1).ok, "A ◆3 choice was allowed with ◆2");
      // goals: pursue, succeed after N months in a row; pursue another and miss it
      g.G.influence = 10;
      assert(w.pursueGoal("us_skills") && g.G.influence === 9 && j.goals.us_skills.state === "active", "Pursue did not start the goal");
      assert(!w.pursueGoal("us_skills"), "Pursued the same goal twice");
      j.goals.us_skills.base.hc = g.G.humanCap - 10; // already met → done at the next month end
      var infB = g.G.influence;
      play(w, (Math.floor(g.G.day / 30) + 1) * 30);
      assert(j.goals.us_skills.state === "done" && g.G.influence >= Math.min(24, infB + 3) - 0.01, "Met goal did not pay its reward");
      assert(w.pursueGoal("mx_south"), "Could not pursue Lift the south");
      j.goals.mx_south.until = g.G.day + 1;
      var rel0 = g.G.relations[w.HF_PAIR];
      play(w, (Math.floor(g.G.day / 30) + 1) * 30);
      assert(j.goals.mx_south.state === "failed", "Missed goal did not fail");
      // screen: tabs, cards and buttons
      w.openScreen("journal"); w.journalCountry = "cn"; w.openScreen("journal");
      var body = d.getElementById("sheetBody");
      assert(body.querySelectorAll("[data-jtab]").length >= 4 && body.querySelector('[data-jevent="cn_strait"]'), "Journal screen is missing tabs or the strait card");
      w.journalCountry = "us"; w.openScreen("journal");
      assert(body.querySelector('[data-jgoal="us_books"]'), "Journal screen has no Pursue button");
      body.querySelector('[data-jgoal="us_books"]').click();
      assert(j.goals.us_books && j.goals.us_books.state === "active", "Pursue button did not work");
      w.openScreen("menu");
      assert(d.querySelector('[data-menu="journal"]'), "Menu has no Journal entry");
      // a save without G.journal (made before the Journal) still loads and gets one
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        w.closeSheet();
        var raw = JSON.parse(g.Engine.save.encode({ rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX, PR: g.PR }));
        delete raw.G.journal; ls.setItem(key, JSON.stringify(raw));
        assert(g.loadGame(), "Save without a journal did not load");
        play(w, (Math.floor(g.G.day / 30) + 1) * 30);
        assert(g.G.journal && g.G.journal.events, "Old save did not get a journal");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return w.journalEntries().length + " entries · passive: lapse, no effects · Taiwan → strait chain · goal ✅/❌ · screen + menu · old save ok";
    } },
    { name: "Computer players approach you: offers, pressure, Easy/Hard, all game modes", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 1);
      var S = w.ensureApproaches(), P = g.G.partners;
      assert(w.storyKnows("de") && !w.storyKnows(w.storyMe()), "Germany should have a relation with you, you not with yourself");
      // an offer: accept → relation up and a monthly payment for 12 months
      w.relSet("de", 50);
      assert(w.storyApproach("de", "trade", "exports") && S.offers.length === 1 && w.storyCount() >= 1, "Germany's trade offer did not arrive");
      assert(!w.storyApproach("de", "tech"), "A second offer from the same country while one waits");
      assert(w.storyAnswerOffer("de", "trade", true) && Math.abs(w.relOf("de") - 56) < 1e-9 && S.flows.length === 1, "Accepting: 🤝 +6 and a running deal");
      var t0 = g.G.treasury; w.storyApproachesMonth();
      assert(Math.abs(g.G.treasury - (t0 + 1)) < 1e-9, "The accepted deal did not pay $1bn a month");
      // decline: relation down; unanswered: lapses
      w.relSet("tw", 40); w.storyApproach("tw", "trade");
      assert(w.storyAnswerOffer("tw", "trade", false) && Math.abs(w.relOf("tw") - 37) < 1e-9, "Declining: 🤝 −3");
      // pressure needs a bad relation; sanctions hit at once and monthly, then wait out their gap
      w.relSet("cn", 0);
      assert(!w.storyMoveReady("cn", w.aiMoveDef("sanctions")), "Sanctions allowed at 🤝 0");
      w.relSet("cn", -60); var a0 = g.G.approval;
      assert(w.storyApproach("cn", "sanctions") && Math.abs(w.relOf("cn") + 66) < 1e-9 && g.G.approval < a0, "Sanctions: 🤝 −6 and 👍 −1");
      assert(!w.storyApproach("cn", "sanctions"), "Sanctions twice within their gap");
      // the 🤖 setting shifts the scores by its data
      var base = w.aiScore("cn", { tags: ["confront"], toward: w.storyMe() }, "k").score, hard = w.aiScore("cn", { tags: ["confront"], toward: w.storyMe(), bias: 3 }, "k").score;
      assert(Math.abs(hard - base - 3) < 1e-9 && w.storySetLevel("hard") && w.storyLevel() === "hard" && !w.storySetLevel("nope"), "Level setting does not work");
      // screen: offer card and level buttons
      w.relSet("de", 50); S.moveDay.de = {}; S.flows = []; w.storyApproach("de", "trade");
      w.openScreen("journal"); d.querySelector('[data-jtab="world"]').click();
      var body = d.getElementById("sheetBody");
      assert(body.querySelector('[data-soffer="de|trade|1"]') && body.querySelectorAll("[data-slevel]").length === 3, "Offer card or 🤖 buttons missing");
      body.querySelector('[data-soffer="de|trade|1"]').click();
      assert(S.offers.length === 0 && S.flows.length === 1, "Accept button did not accept");
      w.closeSheet();
      // a passive game: computer players make moves on their own; China and Taiwan games too
      var out = [];
      [["us", null], ["cn", startChina], ["tw", startTaiwan]].forEach(function (m) {
        w.localStorage.removeItem("countrysim.save");
        var gg = m[1] ? m[1](w) : start(w, "D", "balanced"); play(w, 30 * 40);
        var md = gg.G.stories.moveDay || {}, n = 0; for (var c in md) n += Object.keys(md[c]).length;
        assert(n > 0, m[0] + " game: no country approached you in 40 months");
        out.push(m[0] + " " + n);
      });
      return { ok: true, info: "offer → accept 🤝+6, $1bn/mo · decline 🤝−3 · sanctions at −60 · gap · 🤖 levels · card · moves: " + out.join(" · ") };
    } },
    { name: "Global Journal: races, computer-run countries, your seat, ?ai=0 and old saves", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 1);
      var S = w.ensureStories(), me = w.storyMe();
      assert(me === w.GameData.home && S.races.chips && S.races.chips.s[me] === 50, "US seat in the chip race should start at 50");
      // profiles: hand-tuned, filled in from the government type, defaults for unknown countries
      assert(w.aiProfile("de").gov === "parliamentary" && w.aiProfile("de").goals[0][0] === "exporter", "Germany's profile is wrong");
      assert(w.aiProfile("zz").gov === "default" && w.aiProfile("zz").goals.length === 2, "Unknown country did not get default goals");
      assert(w.aiProfile("sa").gov === "monarchy" && w.aiProfile("sa").flag === "🇸🇦", "Saudi Arabia should take its government and flag from the world list");
      var ids = Object.keys(w.GameData.ai.countries).concat(w.storySeatIds()), byId = w.GameData.world.byId;
      ids.forEach(function (c) { c.split(",").forEach(function (x) { assert(byId[x], "AI or story country '" + x + "' is not in the world list"); }); });
      Object.keys(w.GameData.ai.countries).forEach(function (c) {
        var p = w.GameData.ai.countries[c];
        (p.goals || []).forEach(function (g) { assert(w.GameData.ai.goals[g[0]], c + ": unknown goal " + g[0]); });
        (p.friends || []).concat(p.rivals || []).forEach(function (x) { assert(byId[x], c + ": unknown friend or rival " + x); });
      });
      // different goals → different answers
      var ans = w.storyEventDef("gl_answer"), ctl = w.storyEventDef("gl_controls");
      assert(w.aiChoose("cn", ans.choices, "t").i === 0, "China should answer controls with a rare-earth ban");
      assert(w.aiChoose("nl", ctl.choices, "t").i === 1, "The Netherlands (exports first) should keep selling");
      var a1 = JSON.stringify(w.aiChoose("jp", ctl.choices, "t")), a2 = JSON.stringify(w.aiChoose("jp", ctl.choices, "t"));
      assert(a1 === a2, "The same decision gave a different answer");
      // invest: costs ◆1 + $10bn, +4, then waits 90 days
      g.G.influence = 10; var t0 = g.G.treasury;
      assert(w.storyInvest("chips") && g.G.influence === 9 && Math.abs(g.G.treasury - (t0 - 10)) < 1e-9 && S.races.chips.s[me] === 54, "Invest did not cost ◆1 + $10bn for +4");
      assert(!w.storyCanInvest("chips").ok, "Invested twice in 90 days");
      // your seat: join the controls, the computer seats answer, two of three → controls; China answers next month
      w.storyOpen(ctl); var cn0 = w.relOf("cn");
      assert(w.storyCount() === 1 && w.journalCount() >= 1, "Open global decision not counted for the ❗ badge");
      assert(w.storyPick("gl_controls", me, 0) && Math.abs(w.relOf("cn") - (cn0 - 8)) < 1e-9, "Joining the controls: China −8");
      w.aiMonth();
      var ev = S.events.gl_controls;
      assert(ev.picks.nl === 1 && ev.picks.jp != null && ev.why.nl, "Computer seats did not answer with a reason");
      ev.picks.jp = 0; ev.until = g.G.day; w.storyResolve(ctl);
      assert(ev.result === "yes" && S.flags.chip_controls && S.races.chips.slow.cn.f === 0.5, "Two of three should start the controls and slow China");
      var c0 = S.races.chips.s.cn; w.storyInvest("chips", "cn");
      assert(Math.abs(S.races.chips.s.cn - (c0 + 0.3)) < 1e-9, "Controls did not halve China's gains");
      var t1 = g.G.treasury; w.storyOpen(ans); w.aiMonth();
      assert(S.events.gl_answer.picks.cn === 0 && g.G.treasury < t1 - 9, "China's rare-earth ban should hit you for joining");
      // screen: the 🌍 tab with races, the record and an Invest button
      w.openScreen("journal"); d.querySelector('[data-jtab="world"]').click();
      var body = d.getElementById("sheetBody");
      assert(body.querySelector('[data-sinv="chips"]') && /Semiconductor race/.test(body.textContent) && /Record|Around the world/.test(body.textContent), "Global tab is missing the race or the record");
      w.closeSheet();
      // ?ai=0 switches computer players off
      var url = w.location.href;
      w.history.replaceState(null, "", "?seed=1&ai=0");
      w.storyOpen(w.storyEventDef("gl_oil")); w.aiMonth();
      var off = Object.keys(S.events.gl_oil.picks).length === 0 && !w.aiOn();
      w.history.replaceState(null, "", url);
      assert(off, "?ai=0 did not stop computer players");
      // old saves: no G.stories → created at the next month end
      delete g.G.stories; play(w, (Math.floor(g.G.day / 30) + 1) * 30);
      assert(g.G.stories && g.G.stories.races.chips, "Old save did not get the Global Journal");
      // China and Taiwan games: same stories, different seat
      var out = [];
      [["cn", startChina], ["tw", startTaiwan]].forEach(function (m) {
        w.localStorage.removeItem("countrysim.save");
        var gg = m[1](w); play(w, 30 * 10);
        var fab = gg.G.stories && gg.G.stories.events.gl_fabs;
        assert(w.storyMe() === m[0] && fab && fab.picks[m[0]] == null && Object.keys(fab.picks).length === 4, m[0] + " game: the fab race should seat the other 4 chip makers");
        out.push(m[0] + " ✓");
      });
      return { ok: true, info: "profiles · cn bans, nl sells · invest ◆1 $10bn +4 · controls 2/3 → 🇨🇳 ×0.5 · ban hits you · 🌍 tab · ?ai=0 · old save · " + out.join(" ") };
    } },
    { name: "A card that waits for an answer cannot be closed into a frozen game", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document, G = g.G;
      play(w, 1);
      var c = w.ensureCongress(); c.nextBill = G.day + 1;
      d.getElementById("btnDay").click(); d.getElementById("btnDay").click();
      assert(g.pending && /introduced/.test(g.pending.title), "Bill card did not open");
      d.getElementById("sheetClose").click();
      assert(d.getElementById("overlay").classList.contains("open") && g.pending, "✕ closed the bill card");
      w.openScreen("budget");
      d.getElementById("btnDay").click();
      assert(/introduced/.test(d.getElementById("sheetTitle").textContent), "+Day did not bring the card back over another screen");
      var day = G.day;
      d.querySelector("[data-choice]").click();
      d.getElementById("btnDay").click();
      assert(!g.pending && G.day === day + 1, "The game did not move on after the card");
      assert(d.getElementById("hudBill"), "No 🏛️ vote chip in the top bar during the debate");
      // game over: the end card can be closed to see the map; +Day brings it back instead of doing nothing
      w.gameOver("election", "test");
      d.getElementById("sheetClose").click();
      assert(!d.getElementById("overlay").classList.contains("open"), "✕ should close the end card");
      d.getElementById("btnDay").click();
      assert(d.getElementById("againBtn") && d.getElementById("overlay").classList.contains("open"), "+Day after game over did not bring the end card back");
      return "✕ blocked · card back on +Day · day moves on · HUD vote chip · end card back on +Day";
    } },
    { name: "Education policies and Mexico school aid", run: function (w) {
      var g = start(w, "D", "balanced"), G = g.G;
      play(w, 1);
      var fx0 = w.eduPolicyFx();
      assert(fx0.revenue === 0 && fx0.appr === 0 && fx0.flow === 0 && fx0.eff === 0 && fx0.mul.school === 1, "Policies change the game with none in force");
      var pols = w.eduPolicies();
      assert(pols.length === 6, "There should be 6 policies");
      assert(pols.filter(function (p) { return p.lean === "D"; }).length === 2 && pols.filter(function (p) { return p.lean === "R"; }).length === 2, "Policies should be 2 D, 2 R, 2 neutral");
      G.influence = 24;
      var f0 = w.eduFunded("school");
      assert(w.toggleEduPolicy("teachers") && G.influence === 20 && w.eduPolicyOn("teachers"), "Enacting Teacher pay did not apply or cost ◆4");
      assert(w.eduFunded("school") > f0, "Teacher pay did not raise school funding effect");
      assert(w.eduPolicyFx().revenue < 0, "Teacher pay has no cost");
      var u0 = w.eduTarget("uni");
      assert(w.toggleEduPolicy("stemvisas") && w.eduTarget("uni") > u0 + 3, "STEM visas did not boost universities at once");
      assert(w.immigrationCalc().parts.some(function (p) { return /STEM/.test(p[0]); }), "STEM visas missing from the immigration breakdown");
      assert(w.toggleEduPolicy("teachers") && !w.eduPolicyOn("teachers"), "Repeal failed");
      assert(!w.canEduPolicy("teachers").ok, "Re-enacting right after repeal should wait 180 days");
      G.influence = 0;
      assert(!w.canEduPolicy("apprentice").ok, "Enacting without ◆ should be refused");
      play(w, 200);
      G.influence = 24;
      assert(w.canEduPolicy("teachers").ok, "Cooldown did not end");
      // school aid: cost, gradual migration cut, cooldown, bigger in the poor south
      var chis = g.MX.filter(function (s) { return s.n === "Chiapas"; })[0], son = g.MX.filter(function (s) { return s.a === "SON"; })[0];
      G.treasury = 100;
      var mig0 = chis.mig, t0 = G.treasury, so0 = son.mig;
      assert(w.schoolAid(chis) && G.treasury === t0 - 5, "School aid did not cost $5bn");
      assert(!w.schoolAid(chis), "School aid ignored its cooldown");
      assert(w.schoolAid(son), "School aid to Sonora refused");
      assert(w.schoolAidTarget(chis) > w.schoolAidTarget(son), "The south should get a bigger effect");
      assert(chis.mig === mig0, "School aid should not act at once");
      play(w, 600);
      assert(chis.mig < mig0 - 3 && son.mig < so0, "School aid did not lower migration pressure within a year (" + mig0 + " → " + chis.mig.toFixed(1) + ")");
      return "6 policies · ◆ cost, repeal cooldown, effects · aid: Chiapas 🚧 " + mig0.toFixed(0) + "→" + chis.mig.toFixed(1);
    } },
    { name: "Education screen: split taps, policies, school aid, Budget and Menu links", run: function (w) {
      var g = start(w, "D", "balanced"), G = g.G, d = w.document;
      play(w, 2);
      g.openScreen("budget");
      assert(d.getElementById("goEdu"), "Budget has no link to the Education screen");
      d.getElementById("goEdu").click();
      assert(d.querySelectorAll("[data-edushift]").length === 6, "Education screen should have 6 split buttons");
      d.querySelector('[data-edushift="uni:1"]').click();
      assert(G.edu.split.uni === 25, "Tapping + on Universities did not move 5%");
      G.influence = 24;
      d.querySelector('[data-edupol="apprentice"]').click();
      assert(w.eduPolicyOn("apprentice") && G.influence === 20, "Enacting from the screen failed");
      G.treasury = 100;
      var btn = d.querySelector("[data-eduaid]:not([disabled])");
      assert(btn, "No school-aid button");
      btn.click();
      assert(g.MX.some(function (s) { return s.schoolAid === 5; }), "School aid from the screen failed");
      g.openScreen("menu");
      assert(d.querySelector('[data-menu="education"]'), "Menu has no Education entry");
      assert(!d.querySelector('[data-menu="map"]') && !d.querySelector('[data-menu="budget"]') && !d.querySelector('[data-menu="diplo"]') &&
        d.getElementById("saveBtn") && d.getElementById("restartBtn"), "Menu should hold Save/Restart and no dock duplicates");
      // Restart asks first: one tap only arms it
      d.getElementById("restartBtn").click();
      assert(d.getElementById("start").style.display !== "flex" && /again/.test(d.getElementById("restartBtn").textContent), "One tap on Restart should only ask");
      // +Day in the sheet header moves the day on without closing the screen
      var day0 = G.day; d.getElementById("sheetDay").click();
      assert(G.day === day0 + 1 && d.getElementById("overlay").classList.contains("open"), "+Day on an open screen did not advance the day");
      d.querySelector('[data-menu="education"]').click();
      assert(/Education/.test(d.getElementById("sheetTitle") ? d.getElementById("sheetTitle").textContent : d.body.textContent), "Menu did not open Education");
      w.closeSheet();
      return "taps, enact, aid, Budget › and ☰ links ok";
    } },
    { name: "Politics has Election, Congress and Impeach tabs with the ◆ balance on each", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      play(w, 5); g.G.influence = 13.6;
      g.openScreen("politics");
      var tabs = d.querySelectorAll("[data-ptab]");
      assert(tabs.length === 3, "Politics should have 3 tabs, has " + tabs.length);
      assert(d.querySelectorAll("[data-path]").length > 0 && !d.querySelector("[data-propose]"), "Election tab should show paths only");
      assert(/◆ 13/.test(d.querySelector(".infpill").textContent), "◆ balance missing on the Election tab");
      d.querySelector('[data-ptab="congress"]').click();
      assert(d.querySelectorAll("[data-propose]").length > 0 && !d.querySelector("[data-path]"), "Congress tab broken");
      assert(/◆ 13/.test(d.querySelector(".infpill").textContent), "◆ balance missing on the Congress tab");
      d.querySelector('[data-ptab="impeach"]').click();
      assert(d.getElementById("whipBtn") && !d.querySelector("[data-propose]"), "Impeach tab broken");
      w.closeSheet(); g.openScreen("politics");
      assert(d.getElementById("whipBtn"), "Politics should reopen on the last tab");
      // the top-bar ⚠️ chip is a shortcut to the Impeach tab
      w.closeSheet(); w.politicsTab = "election"; g.G.approval = 3; g.G.scandalHeat = 60;
      w.renderHUD();
      var chip = d.getElementById("hudImp");
      assert(chip, "No impeachment chip at high risk (" + Math.round(w.impeachmentRisk().risk) + ")");
      chip.click();
      assert(d.getElementById("whipBtn"), "Impeachment chip did not open the Impeach tab");
      return "3 tabs · ◆ pill · remembers last tab · ⚠️ chip → Impeach";
    } },
    { name: "China mode: start screen, own politics, Party Congress win and loss, Politburo removal", run: function (w) {
      var gov = w.Engine.createGovernment(w.GameData.countries.cn);
      assert(gov.type === "one-party" && gov.electionEveryDays === 1800 && gov.electionsToWin === 2 && gov.totalDays === 3600 && gov.winTarget === 50, "China government rules wrong: " + JSON.stringify(gov));
      assert(w.Engine.gov.type === "presidential", "The US game must keep presidential rules");
      var d = w.document;
      d.querySelector('[data-country="cn"]').click();
      assert(d.getElementById("cnIntro").style.display !== "none" && d.getElementById("usIntro").style.display === "none", "Start screen did not switch to China");
      assert(d.querySelectorAll("[data-cnline]").length === 3, "Three China lines expected");
      d.querySelector('[data-country="us"]').click();
      assert(d.getElementById("usIntro").style.display !== "none", "Start screen did not switch back to the US");
      var g = startChina(w, "security");
      assert(g.G.mode === "cn" && g.myNation().regions.length === 33, "China game did not start with 33 provinces");
      assert(!g.myNation().regions.some(function (s) { return s.a === "TW"; }), "Taiwan should not be a province");
      assert(d.querySelectorAll("[data-cntile]").length === 33 && !d.querySelector('[data-tile^="US:"]'), "China map not shown");
      assert(/Politics/.test(d.getElementById("dock").textContent) && !/Party/.test(d.getElementById("dock").textContent), "China dock should have a Politics tab");
      var hk = g.myNation().regions.filter(function (s) { return s.a === "HK"; })[0], gs = g.myNation().regions.filter(function (s) { return s.a === "GS"; })[0];
      assert(hk.happy !== gs.happy, "Provinces should not all be equally happy");
      // passive Security First loses the first Congress
      play(w, 1800, 0);
      assert(g.G.over && g.G.endKind === "cncongress" && g.G.day === 1800, "Passive game should lose the Year 5 Congress, got " + g.G.endKind + " d" + g.G.day);
      // a leader the Party trusts wins both
      g = startChina(w, "prosperity"); var guard = 0;
      while (!g.G.over && guard++ < 5000) { if (g.pending) { g.chooseEvent(0); continue; } g.G.confidence = 70; g.tickDay(); }
      assert(g.G.endKind === "cnwin" && g.G.day === 3600 && g.G.congressesWon === 2, "High confidence should win at Year 10, got " + g.G.endKind + " d" + g.G.day);
      // Politburo: warning, then a vote that ◆6 can delay, then removal
      g = startChina(w, "reform"); play(w, 59, 0);
      g.G.confidence = 10; g.G.influence = 6; g.G.lastParts = []; w.chinaMonthEnd();
      assert(g.G.warned && g.pending && /Politburo/.test(g.pending.title), "No Politburo vote after the warning");
      g.chooseEvent(0); assert(!g.G.over && g.G.confidence === 22 && g.G.influence === 0, "Calling in favours should cost ◆6 and add ⭐12");
      g.G.confidence = 10; w.chinaMonthEnd(); g.chooseEvent(0); assert(g.pending, "◆0 must not buy time");
      g.chooseEvent(1); assert(g.G.over && g.G.endKind === "cnremoved", "Stepping down should end the game");
      return "one-party 2 × 1800d · 3 lines · 33 provinces, no TW · passive Security loses Y5 · trusted leader wins Y10 · Politburo vote ok";
    } },
    { name: "Journal in a China game: Beijing's goals and the Taiwan question", run: function (w) {
      var g = startChina(w, "prosperity"), d = w.document;
      play(w, 30 * 13, 0);
      var j = w.ensureJournal();
      assert(!j.events.us_jubilee && !j.events.cn_taiwan, "US-game entries opened in a China game");
      assert(j.events.cnm_flood && j.events.cnm_flood.state === "lapsed", "Yangtze floods did not open and lapse");
      assert(j.events.cnm_tw_vote && j.events.cnm_tw_vote.state === "open", "Taiwan election did not open in month 12");
      var us0 = w.relOf("us"), c0 = g.G.confidence;
      assert(w.chooseJournal("cnm_tw_vote", 1), "Could not answer the Taiwan election");
      assert(Math.abs(w.relOf("us") - (us0 - 10)) < 1e-9 && Math.abs(g.G.confidence - Math.min(100, c0 + 4)) < 1e-9 && j.flags.drills, "Drills: 🇺🇸 −10, ⭐ +4, flag");
      play(w, 30 * 17, 0);
      assert(j.events.cnm_tw_arms && j.events.cnm_tw_arms.state === "open", "US arms sale did not follow the drills");
      g.G.influence = 5;
      assert(w.pursueGoal("cnm_plan") && j.goals.cnm_plan.state === "active", "Could not pursue the five-year plan");
      w.openScreen("menu");
      assert(d.querySelector('[data-menu="journal"]'), "China Menu has no Journal entry");
      d.querySelector('[data-menu="journal"]').click();
      var body = d.getElementById("sheetBody");
      assert(body.querySelectorAll("[data-jtab]").length === 5 && body.querySelector("[data-jtab=world]") && body.querySelector('[data-jgoal="cnm_happy"]'), "China Journal screen wrong");
      body.querySelector('[data-jtab="tw"]').click();
      assert(body.querySelector('[data-jevent="cnm_tw_arms"]'), "Taiwan tab has no arms-sale card");
      return w.journalEntries().filter(function (e) { return e.mode === "cn"; }).length + " China-game entries · US entries hidden · Taiwan vote → drills → arms sale · goal · Menu + screen";
    } },
    { name: "China mode: screens, province actions, policies, protests, save and load", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var g = startChina(w, "reform"), d = w.document;
        ["budget", "economy", "politics", "invest", "diplo", "menu", "help", "news", "map"].forEach(function (k) {
          w.openScreen(k); assert(k === "map" || d.getElementById("overlay").classList.contains("open"), k + " did not open"); });
        assert(/Party Congress/.test((w.openScreen("politics"), d.getElementById("sheetBody").textContent)), "Party screen has no Congress card");
        // province sheet and actions
        w.closeSheet(); d.querySelector('[data-cntile="GS"]').click();
        var gs = g.myNation().regions.filter(function (s) { return s.a === "GS"; })[0], t0 = g.G.treasury, i0 = g.G.influence;
        d.querySelector('[data-cnact="soe"]').click(); assert(gs.inv === 5 && g.G.treasury === t0 - 5, "State investment failed");
        d.querySelector('[data-cnact="tour"]').click(); assert(gs.tour > 0 && g.G.influence === i0 - 1, "Tour failed");
        assert(cnHasPart(w, gs, "investment") && cnHasPart(w, gs, "tour"), "Happiness reasons missing investment or tour");
        // budget taps and green toggle
        var s0 = g.G.budget.social; assert(g.budgetShift("social", 1) && g.G.budget.social === s0 + 1, "Budget tap failed");
        var tot = 0; for (var k in g.G.budget) tot += g.G.budget[k]; assert(tot === 100, "Budget should total 100, is " + tot);
        // policy: ◆ to enact, free repeal, cooldown
        g.G.influence = 10; assert(g.cnTogglePolicy("consume") && g.G.pol.consume && g.G.influence === 8, "Policy did not enact for ◆2");
        assert(g.cnTogglePolicy("consume") && !g.G.pol.consume && g.G.polCd.consume === 180, "Repeal should be free and start a cooldown");
        assert(!g.cnTogglePolicy("consume"), "Re-enacting during the cooldown should be refused");
        // diplomacy
        var r0 = w.relOf("de"); assert(g.cnDiplo("de", "summit") && w.relOf("de") === r0 + 8, "Summit failed");
        // protest card: crack down
        gs.unrest = 80; gs.happy = 20; w.chinaProtest(gs); assert(g.pending && /Protests/.test(g.pending.title), "No protest card");
        g.chooseEvent(1); assert(gs.unrest === 0 && gs.crack > 0, "Crackdown did not clear unrest");
        // save and load continue exactly
        play(w, 120); assert(g.saveGame(true), "China save refused");
        var saved = ls.getItem(key); play(w, 400); var a = snapshot(w);
        ls.setItem(key, saved); assert(g.loadGame() && g.G.mode === "cn", "China save did not load");
        play(w, 400); assert(snapshot(w) === a, "Loaded China game drifted");
        // a US game afterwards is a normal US game
        start(w, "D", "balanced"); assert(!g.G.mode && w.document.querySelectorAll('[data-tile^="US:"]').length === 51, "US game broken after China mode");
        return "9 screens · invest, tour, budget, policy cooldown, summit, crackdown · save/load identical · US game after ok";
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
    } },
    { name: "Taiwan status: independence wish drifts, actual independence moves by steps", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document, t = w.ensureTaiwan();
      var au = w.taiwanAutonomy(t), a0 = t.actual;
      assert(Math.abs(w.taiwanWish() - 50) < 1e-9 && Math.abs(au.econ - 15.5) < 1e-9 && au.mil === 20 && a0 > 45 && a0 < 55 && t.stepPts === 0,
        "Taiwan should start at wish 50, actual ~50 from autonomies (got " + a0 + ")");
      assert(w.taiwanWish("TN") > w.taiwanWish() && w.taiwanWish("KM") < w.taiwanWish(), "Tainan should want independence more, Kinmen less");
      var w0 = w.taiwanWish(); play(w, 360);
      assert(Math.abs(w.taiwanWish() - w0 - 1.5) < 1e-6 && t.actual === a0, "Wish should drift +1.5 in a year with no step, got " + (w.taiwanWish() - w0));
      // referendum at wish 60, then nothing for a year, then recognitions (constitution needs 70)
      w.taiwanShift(60 - w.taiwanWish()); var cn0 = w.relOf("cn");
      w.tickTaiwan(g.G);
      assert(t.steps.referendum === 1 && Math.abs(t.actual - a0 - 5) < 1e-9 && Math.abs(w.relOf("cn") - (cn0 - 4)) < 1e-9, "Referendum: actual +5, China −4");
      w.tickTaiwan(g.G); assert(t.stepPts === 5, "Two steps in one year");
      t.last -= 360; w.tickTaiwan(g.G); assert(t.steps.recognition === 1 && t.stepPts === 8, "Recognition should come next at wish 60");
      w.taiwanShift(40); for (var i = 0; i < 8; i++) { t.last -= 360; w.tickTaiwan(g.G); }
      assert(!t.steps.usrecog && !t.steps.unseat && t.steps.constitution && t.steps.recognition === 3 && t.steps.unobserver,
        "US game: no US recognition without the US, no UN seat under China's veto");
      w.taiwanShift(-30, "KM"); assert(w.taiwanWish("KM") < w.taiwanWish("TN") - 30, "Region shift should move only that region");
      // screens
      g.openScreen("journal"); d.querySelector('[data-jtab="tw"]').click(); assert(!d.getElementById("twStatus"), "Journal Taiwan tab should not repeat the status card");
      w.diploCountry = "tw"; g.openScreen("diplo"); assert(d.getElementById("twStatus"), "Taiwan Diplo panel has no status card");
      // China game: same drift at China's month end
      g = startChina(w, "prosperity"); t = w.ensureTaiwan(); w0 = w.taiwanWish(); play(w, 60);
      assert(Math.abs(w.taiwanWish() - w0 - 0.25) < 1e-6, "China game: wish should drift at month end");
      w.taiwanShift(20); var c0 = g.G.confidence; g.G.lastParts = []; w.tickTaiwan(g.G);
      assert(t.steps.referendum === 1 && g.G.confidence <= c0 - 3 + 1e-9, "China game: a step should cost ⭐3");
      return "wish 50 → +1.5/yr · TN > avg > KM · referendum → recognitions · no UN seat under veto · Journal + Diplo card · China month end";
    } },
    { name: "Taiwan policies: Washington's line, Beijing's choice, actions, talks and full independence", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document, t = w.ensureTaiwan(), P = w.ensurePartners();
      assert(w.taiwanPolicyId() === "ambiguity" && w.taiwanUsDriftParts("cn").length === 0, "US game should start on strategic ambiguity, no drift");
      g.G.influence = 20; var cn0 = w.relOf("cn"), tw0 = w.relOf("tw");
      assert(!w.canUsRecognise().ok, "Recognition should need Back Taipei");
      assert(w.setTaiwanPolicy("taipei") && w.relOf("cn") === cn0 - 6 && w.relOf("tw") === tw0 + 5 && g.G.influence === 19, "Back Taipei: ◆1, 🇨🇳 −6, 🇹🇼 +5");
      assert(!w.canSetTaiwanPolicy("beijing").ok, "Policy should be locked for a year");
      var w0 = w.taiwanWish(); w.tickTaiwan(g.G); assert(Math.abs(w.taiwanWish() - w0 - 0.225) < 1e-9, "Back Taipei should add 0.1 wish a month");
      w.tickPartners(g.G); P = g.G.partners; assert(P.cn.parts.some(function (x) { return /Taiwan|🇹🇼/.test(x[0]) && x[1] < 0; }), "China drift should list the Taiwan policy");
      var rc = w.canUsRecognise(); assert(w.usRecogniseTaiwan() && t.usRecognised && !w.canUsRecognise().ok, "US recognition failed: " + rc.why + " ◆" + g.G.influence);
      w.journalApply({ wish: 3 }); assert(Math.abs(w.taiwanWish() - w0 - 3.225) < 1e-9, "Journal wish effect failed");
      w.taiwanShift(80 - w.taiwanWish()); for (var i = 0; i < 8; i++) { t.last -= 360; w.tickTaiwan(g.G); }
      assert(t.steps.usrecog && !t.steps.unseat && t.stepPts === 32 && !t.full, "US game: US recognition should happen, UN seat never (steps " + t.stepPts + ")");
      g.openScreen("journal"); d.querySelector('[data-jtab="cn"]').click();
      assert(!d.getElementById("twStatus"), "US Journal China tab should not repeat the Taiwan card");
      w.closeSheet(); w.diploCountry = "tw"; g.openScreen("diplo");
      assert(d.querySelector('[data-twpol="ambiguity"]') && d.getElementById("twStatus"), "US Diplo Taiwan panel should show the Taiwan policy");
      // China game
      g = startChina(w, "prosperity"); t = w.ensureTaiwan(); g.G.influence = 20;
      assert(w.taiwanPolicyId() === "none" && !w.canTaiwanAction("drills").ok, "China starts on Do nothing, no actions");
      var us0 = w.relOf("us"); assert(w.setTaiwanPolicy("claim") && w.relOf("us") === us0 - 6, "Claim it: 🇺🇸 −6");
      assert(w.cnConfidenceTarget().parts.some(function (x) { return /🇹🇼/.test(x[0]) && x[1] === 3; }), "Claim it should add ⭐+3 to the target");
      w0 = w.taiwanWish(); assert(w.doTaiwanAction("incentives") && Math.abs(w.taiwanWish() - w0 + 2.5) < 1e-9, "Incentives: wish −2.5");
      assert(!w.canTaiwanAction("incentives").ok, "Incentives cooldown missing");
      w.taiwanShift(70 - w.taiwanWish()); assert(w.doTaiwanAction("blockade"), "Blockade failed");
      w.tickTaiwan(g.G); assert(!t.steps.referendum, "Blockade should delay Taiwan's next step a year");
      // reunification talks
      w.taiwanShift(20 - w.taiwanWish()); g.G.month = Math.max(g.G.month, 12); w.tickJournal(g.G);
      var j = w.ensureJournal(); assert(j.events.cnm_tw_talks && j.events.cnm_tw_talks.state === "open", "Reunification talks did not open");
      t.stepPts = 5; t.steps = { referendum: 1 }; var c0 = g.G.confidence; g.G.influence = 5;
      assert(w.chooseJournal("cnm_tw_talks", 0) && t.stepPts === 0 && t.demil && w.taiwanAutonomy(t).mil === 0 && !t.steps.referendum && g.G.confidence === Math.min(100, c0 + 15),
        "Talks should undo the steps, end Taiwan's own army, ⭐+15");
      // support independence → steps every 6 months, no veto, full independence
      t.polDay -= 360; assert(w.setTaiwanPolicy("support") && w.taiwanNeed("noVeto"), "Support should lift the veto");
      w.relSet("us", -50); w.taiwanShift(90 - w.taiwanWish()); c0 = g.G.confidence;
      for (i = 0; i < 9; i++) { t.last -= 180; w.tickTaiwan(g.G); }
      assert(t.stepPts === 40 && t.full && t.steps.unseat && g.G.confidence === c0, "Supported Taiwan should reach a UN seat with no ⭐ cost (" + t.stepPts + ")");
      g.openScreen("menu"); d.querySelector('[data-menu="journal"]').click(); d.querySelector('[data-jtab="tw"]').click();
      assert(!d.getElementById("twStatus"), "China Journal Taiwan tab should not repeat the Taiwan card");
      w.closeSheet(); w.cnPolTab = "congress"; g.openScreen("politics"); assert(!d.getElementById("twStatus"), "Party Congress tab has no Taiwan card");
      d.querySelector('[data-cnptab2="taiwan"]').click();
      assert(d.querySelector('[data-twpol="claim"]') && d.querySelector('[data-twact="sponsor"]') && d.getElementById("twStatus"), "Politics → Taiwan tab should show status, policy and actions");
      return "US: Back Taipei, drift part, recognition, no UN seat · China: claim, incentives, blockade delay, talks reset, support → UN seat";
    } },
    { name: "Taiwan in a China game: Diplo, map, investment, old saves", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var g = startChina(w, "prosperity"), d = w.document, t = w.ensureTaiwan();
        assert(w.relOf("tw") === -30 && g.G.dip.tw, "Taiwan should be a China-game partner at 🤝 −30");
        g.G.influence = 20; var w0 = w.taiwanWish();
        assert(w.cnDiplo("tw", "summit") && Math.abs(w.taiwanWish() - w0 + 1) < 1e-9, "Summit with Taiwan: wish −1");
        w.openScreen("diplo"); assert(!d.getElementById("twStatus") && d.querySelector('[data-cndip="us:deal"]'), "China Diplo should open on one country");
        d.querySelector('[data-cndtab="tw"]').click();
        assert(d.querySelector('[data-cndip="tw:deal"]') && !d.querySelector('[data-cndip="us:deal"]') && !d.getElementById("twStatus"), "China Diplo should show Taiwan without repeating its status");
        // map view and region sheet
        w.closeSheet(); d.querySelector('[data-cnview="tw"]').click();
        assert(d.querySelectorAll("[data-twtile]").length === 22, "Taiwan map should have 22 tiles");
        d.querySelector('[data-twtile="TN"]').click(); var tn = w.taiwanWish("TN"), r0 = w.relOf("tw"), cash = g.G.treasury;
        d.querySelector('[data-twinv="TN"]').click();
        assert(Math.abs(w.taiwanWish("TN") - tn + 1.5) < 1e-9 && w.relOf("tw") === r0 + 1 && g.G.treasury === cash - 5, "Investment: wish −1.5 there, 🤝 +1, $5bn");
        assert(Math.abs(w.cnInvestTaiwanNext("TN")[0] + 1.2) < 1e-9, "Second investment should do less");
        w.tickDay(); assert(d.getElementById("sheetBody").querySelector('[data-twinv="TN"]'), "Region sheet should survive a day");
        w.openScreen("invest"); d.querySelector('[data-cnptab="tw"]').click();
        assert(d.querySelectorAll("[data-twrow]").length === 22, "Provinces 🇹🇼 tab should list 22 regions");
        w.relSet("tw", -70); assert(!w.canCnInvestTaiwan("TN").ok, "Investment should stop at 🤝 −60");
        // a China save from before Taiwan joined loads
        play(w, 60); assert(g.saveGame(true), "save refused");
        var raw = JSON.parse(ls.getItem(key)); delete raw.G.relations["cn|tw"]; delete raw.G.dip.tw; delete raw.G.taiwan; ls.setItem(key, JSON.stringify(raw));
        assert(g.loadGame() && w.relOf("tw") === -30 && g.G.dip.tw, "Old China save should gain Taiwan");
        play(w, 120); assert(g.G.taiwan && !g.G.over, "Old China save should keep running");
        return "🤝 −30 · summit 💭 −1 · Diplo card · 22 tiles · invest −1.5 then −1.2 · 🇹🇼 Provinces tab · old save ok";
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
    } },
    { name: "Diplo country search: filter, pick, recent row, no relations chip in the China top bar", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document;
      w.diploCountry = "MX"; g.openScreen("diplo");
      var box = d.getElementById("pickerBox"), vis = function (attr) { return Array.prototype.filter.call(d.querySelectorAll("[" + attr + "]"), function (b) { return !b.hidden; }).map(function (b) { return b.getAttribute(attr); }); };
      assert(box && vis("data-diplotab").length === 4, "Picker should show the first 4 countries with an empty box");
      box.value = "tai"; box.dispatchEvent(new w.Event("input"));
      assert(vis("data-diplotab").join() === "tw", "Typing 'tai' should leave only Taiwan, got " + vis("data-diplotab").join());
      box.value = "zzz"; box.dispatchEvent(new w.Event("input")); assert(!d.getElementById("pickerNone").hidden, "No-match note missing");
      box.value = "ger"; box.dispatchEvent(new w.Event("input")); d.querySelector('[data-diplotab="de"]').click();
      assert(w.diploCountry === "de" && /🇩🇪/.test(d.getElementById("sheetTitle").textContent) && d.getElementById("pickerBox").value === "", "Picking Germany failed");
      assert(w.pickerRecent.us[0] === "de", "Germany should lead the recent row");
      // the box keeps its text while the clock runs
      box = d.getElementById("pickerBox"); box.focus(); box.value = "me"; box.dispatchEvent(new w.Event("input")); g.tickDay();
      assert(d.getElementById("pickerBox") === box && box.value === "me", "A day tick wiped the search box");
      box.blur(); w.pickerQuery = "";
      // China game: one country at a time, no relations chip on top
      g = startChina(w, "prosperity"); assert(!/🇩🇪\s*-?\d/.test(d.getElementById("hud").textContent), "China top bar still lists relations");
      w.openScreen("diplo"); assert(d.querySelectorAll("[data-cndip]").length === 3, "China Diplo should show one country's 3 buttons");
      d.querySelector('[data-cndtab="de"]').click(); assert(d.querySelector('[data-cndip="de:summit"]') && !d.querySelector('[data-cndip="us:summit"]'), "China picker failed");
      return "empty → 4 · 'tai' → 🇹🇼 · no match note · pick 🇩🇪 → recent · survives a day · China: one card, no top-bar relations";
    } },
    { name: "Taiwan autonomies: trade, investment, values, influence network, army, old saves", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var g = startChina(w, "prosperity"), t = w.ensureTaiwan(), au = w.taiwanAutonomy(t), a0 = t.actual;
        assert(Math.abs(a0 - (au.econ + au.pol + au.mil)) < 1e-9 && au.net === 1, "Actual should be the sum of the autonomies, network lv1");
        g.G.influence = 20; w.relSet("tw", 10);
        assert(w.cnDiplo("tw", "deal") && Math.abs(w.taiwanAutonomy(t).trade - 0.5) < 1e-9 && w.ensureTaiwan().actual < a0, "Trade deal should raise trade dependence to 50%");
        assert(w.cnDiplo("tw", "tariff") && Math.abs(w.taiwanAutonomy(t).trade - 0.2) < 1e-9, "Tariffs should cut trade dependence to 20%");
        var e0 = w.taiwanAutonomy(t).econ; w.cnInvestTaiwan("TN"); assert(Math.abs(w.taiwanAutonomy(t).econ - (e0 - 20 * 0.05 / 2)) < 1e-9, "$5bn should cost 0.5 economic autonomy");
        var p0 = w.taiwanAutonomy(t).pol; assert(w.taiwanNet(1) && t.net === 2 && w.taiwanAutonomy(t).pol < p0, "Expanding the network should lower political autonomy");
        assert(!w.canTaiwanNet(1).ok, "Network cooldown missing");
        t.values = Object.assign({}, w.GameData.countries.cn.values); var gapPol = w.taiwanAutonomy(t).pol;
        assert(w.twValueGap() === 0 && Math.abs(gapPol - 20 * 0.5 * 0.8) < 1e-9, "Same values as China: political autonomy at its floor");
        delete t.values; t.demil = true; assert(w.ensureTaiwan().actual < a0 - 15, "Demilitarising should drop the 20 military points");
        t.demil = false;
        // a US game: China's network sits at lv1, no exposure rolls
        g = start(w, "D", "balanced"); t = w.ensureTaiwan(); assert(t.net === 1 && !w.canTaiwanNet(1).ok, "US game: network fixed at lv1");
        // an old save (before the autonomies) re-counts its steps
        play(w, 60); t.steps = { referendum: 1, recognition: 2 }; delete t.stepPts; delete t.net; g.saveGame(true);
        assert(g.loadGame() && w.ensureTaiwan().stepPts === 11 && g.G.taiwan.net === 1, "Old save steps should re-count to 11");
        return "sum of autonomies · deal 50% / tariffs 20% trade · $5bn −0.5 · network lv2 · same values → floor · demil −20 · old save 11";
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
    } },
    { name: "Taiwan game: budget, chips, Diplo with the US, China, Germany and Mexico", run: function (w) {
      var g = startTaiwan(w, "blue"), d = w.document, G = g.G;
      assert(d.querySelectorAll("#dock [data-dock]").length === 7, "Taiwan dock should have 7 buttons");
      // budget
      w.openScreen("budget"); assert(d.querySelectorAll("[data-tpbud]").length === 10, "Budget should show 5 sectors");
      var net0 = G.budget.reserve; d.querySelector('[data-tpbud="industry:1"]').click();
      assert(G.budget.industry === 19 && G.budget.reserve === net0 - 1, "Budget +1 should take from unspent");
      for (var i = 0; i < 9; i++) d.querySelector('[data-tpbud="social:-1"]').click();
      assert(w.budgetUnderfunded().length === 1 && w.tpApprovalTarget().parts.some(function (p) { return /underfunded/.test(p[0]); }), "Social below minimum should cost approval");
      for (i = 0; i < 9; i++) d.querySelector('[data-tpbud="social:1"]').click();
      // chips follow industry; growth parts list them
      for (i = 0; i < 8; i++) d.querySelector('[data-tpbud="industry:1"]').click();
      var c0 = G.chips; play(w, 360); assert(G.chips > c0 + 5, "💾 chips should rise with Industry: " + c0 + " → " + G.chips);
      assert(w.tpGrowthTarget().parts.some(function (p) { return /chips/.test(p[0]) && p[1] > 0; }), "Chips should add growth");
      assert(w.relOf("us") > 35, "Chips should warm the US: " + w.relOf("us"));
      // mainland investment: 2 rounds by month 12, none when screened
      var bn = w.tpMainlandBn(); assert(bn === 4, "Mainland firms should invest $2bn every 6 months: " + bn);
      // Diplo picker and China actions
      w.openScreen("diplo"); assert(d.getElementById("pickerBox") && d.querySelectorAll("[data-tpdtab]").length === 4, "Diplo should have the picker with 4 countries");
      d.querySelector('[data-tpdtab="cn"]').click();
      var t = w.ensureTaiwan(), econ0 = w.taiwanAutonomy(t).econ, wish0 = w.taiwanWish();
      g.G.influence = 20; d.querySelector('[data-tpdip="cn:deal"]').click();
      assert(G.dip.cn.deal > 0 && w.taiwanAutonomy(t).econ < econ0 - 1 && w.taiwanWish() < wish0 - 1.9, "Cross-strait deal: econ autonomy and wish down");
      assert(w.tpGrowthTarget().parts.some(function (p) { return /🇨🇳 trade deal/.test(p[0]); }), "Deal should add growth");
      d.querySelector('[data-tpscreen="1"]').click(); assert(G.screen, "Screening on");
      play(w, 720); assert(w.tpMainlandBn() === bn, "No mainland money while screened");
      // US actions
      d.querySelector ? w.openScreen("diplo") : 0; tpd(); function tpd() { var b = d.querySelector('[data-tpdtab="us"]'); if (b) b.click(); }
      g.G.influence = 20; g.G.treasury = 50; var us0 = w.relOf("us"), cn0 = w.relOf("cn"), ch0 = G.chips;
      d.querySelector('[data-tpdip="us:arms"]').click(); assert(G.arms === 1 && w.relOf("us") > us0 && w.relOf("cn") < cn0 && G.treasury === 45, "Arms purchase");
      d.querySelector('[data-tpdip="us:plant"]').click(); assert(G.chips === ch0 - 4 && w.myNation().cd.plant > 0, "Chip plant in the US");
      ["de", "mx"].forEach(function (id) { w.openScreen("diplo"); d.querySelector('[data-tpdtab="' + id + '"]').click(); d.querySelector('[data-tpdip="' + id + ':summit"]').click(); assert(G.dip[id].cd > 0, id + " summit"); });
      ["budget", "economy", "diplo", "menu", "help"].forEach(function (k) { w.openScreen(k); assert(d.getElementById("overlay").classList.contains("open"), k + " did not open"); });
      assert(!/NaN|undefined/.test(d.getElementById("hud").textContent + d.getElementById("sheetBody").textContent), "No NaN/undefined");
      w.closeSheet(); start(w, "D", "balanced"); assert(!g.G.mode, "US game after Taiwan");
      return "7-button dock · budget +/− · underfunded 👍 · 💾 " + Math.round(ch0) + " · 🇨🇳 $" + bn + "bn · deal/screen · arms/plant · DE/MX summits";
    } },
    { name: "Taiwan game: your steps, China's answers, pacts, demilitarising, invasion, Journal", run: function (w) {
      var g = startTaiwan(w, "green"), d = w.document, G = g.G, t = w.ensureTaiwan();
      // steps: locked until the wish is high enough, then yours for ◆3, one a year
      w.tpPolTab = "indep"; w.openScreen("politics"); assert(d.getElementById("tpSecurity") && d.querySelectorAll("[data-twtake]").length === 6 && !d.querySelector("[data-twpol]"), "Politics: security card and 6 step buttons, no policy");
      assert(d.querySelector('[data-twtake="referendum"]').disabled, "Referendum locked at 💭 50");
      w.taiwanShift(15); G.influence = 20; w.openScreen("politics");
      var cn0 = w.relOf("cn"), a0 = t.actual; d.querySelector('[data-twtake="referendum"]').click();
      assert(t.steps.referendum === 1 && G.influence === 17 && w.relOf("cn") === cn0 - 10 && t.actual > a0 + 4.9 && G.press.drills > 0, "Referendum: ◆3, 🇨🇳 −10, +5, drills");
      assert(w.tpGrowthTarget().parts.some(function (p) { return /drills/.test(p[0]); }), "Drills hit growth");
      var tn = w.tpMargin(w.tpFind("TN")).parts.filter(function (p) { return /step/.test(p[0]); })[0], km = w.tpMargin(w.tpFind("KM")).parts.filter(function (p) { return /step/.test(p[0]); })[0];
      assert(tn && tn[1] > 0 && km && km[1] < 0, "A step helps in the south, hurts on Kinmen");
      assert(!w.tpCanStep("recognition").ok && /⏳/.test(w.tpCanStep("recognition").why), "One step a year");
      assert(!w.taiwanNeed("usRecognises") && /🇺🇸🤝/.test(w.taiwanNeedText("usRecognises")), "US recognition needs US relations in a Taiwan game");
      // China's answers: sanctions and the blockade threat (a decision card)
      w.relSet("cn", -70); t.stepPts = 30; t.actual = w.twActualNow(t); assert(w.taiwanActual() >= 70, "actual ≥ 70 for the test");
      w.relSet("us", 60); w.tpQuestionMonth(); assert(G.press.sanc > 0 && g.pending && /Blockade/.test(g.pending.title), "Sanctions and blockade threat");
      var ap0 = G.approval; g.chooseEvent(0); assert(G.approval > ap0 + 3 && !g.pending, "Standing firm with US backing works");
      // pacts
      w.relSet("us", 65); G.influence = 20; w.openScreen("diplo"); d.querySelector('[data-tpdtab="us"]').click();
      assert(!d.querySelector('[data-tppact="us"]').disabled, "US pact available at 🇺🇸🤝 65");
      // demilitarise without a pact → countdown → invasion
      G.pact = null; w.relSet("us", 35); var def = G.budget.defence, res = G.budget.reserve;
      w.openScreen("politics"); d.querySelector('[data-tpsec="demil"]').click();
      assert(t.demil && w.taiwanAutonomy(t).mil === 0 && G.budget.defence === 2 && G.budget.reserve === res + def - 2 && G.invadeAt === G.day + 360, "Demilitarise: defence 2%, autonomy 0, countdown 360d");
      assert(!w.budgetUnderfunded().some(function (c) { return c.id === "defence"; }) && d.getElementById("tpThreat"), "No underfunded defence; HUD warning");
      // a pact clears the threat, a lapse brings it back sooner
      w.relSet("us", 65); G.influence = 20; assert(w.tpPact("us") && !G.invadeAt, "US pact clears the threat");
      w.relSet("us", 30); w.tpQuestionMonth(); assert(!G.pact && G.invadeAt === G.day + 180, "Pact lapses → 180d");
      play(w, G.day + 181);
      assert(G.over && G.endKind === "twinvaded", "No protection → invaded: " + G.endKind);
      // Journal in a Taiwan game
      g = startTaiwan(w, "blue"); G = g.G; w.openScreen("journal");
      assert(d.querySelectorAll("[data-jgoal]").length >= 3 && /Taiwan/.test(d.getElementById("sheetTitle") ? d.getElementById("sheetTitle").textContent : "Taiwan"), "Journal shows Taiwan goals");
      // rearm
      w.tpDemilitarise(); G.treasury = 100; G.influence = 20; assert(w.tpRearm() && G.rearmAt > G.day, "Rearm starts");
      w.tpPact; w.relSet("cn", 40); G.influence = 20; assert(w.tpPact("cn") && G.pact === "cn" && !G.invadeAt, "Peace agreement protects");
      play(w, G.rearmAt + 1); assert(!w.ensureTaiwan().demil, "Army rebuilt after 720d");
      assert(!/NaN|undefined/.test(d.getElementById("hud").textContent), "No NaN");
      w.closeSheet(); start(w, "D", "balanced"); assert(!g.G.mode, "US game after Taiwan");
      return "steps ◆3 · drills · south+/Kinmen− · sanctions + blockade card · demil → 360d · pact lapse → 180d → invaded · Journal · rearm · peace";
    } },
    { name: "Taiwan game: start, screens, region actions, elections, save and load", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        var g = startTaiwan(w, "green"), d = w.document;
        assert(g.G.mode === "tw" && g.myNation().regions.length === 22 && d.querySelectorAll("[data-tptile]").length === 22, "Taiwan game should start with 22 region tiles");
        assert(/Green/.test(d.getElementById("hud").textContent) && !/🇩🇪\s*-?\d/.test(d.getElementById("hud").textContent), "Top bar should show the party, no relations");
        var tn = w.tpFind("TN"), km = w.tpFind("KM");
        assert(w.tpShare(tn) > 50 && w.tpShare(km) < w.tpShare(tn), "Green should lead in Tainan, trail on Kinmen");
        ["economy", "politics", "invest", "menu", "help", "news"].forEach(function (k) {
          w.openScreen(k); assert(d.getElementById("overlay").classList.contains("open"), k + " did not open"); });
        w.tpPolTab = "election"; w.openScreen("politics"); assert(!d.getElementById("twStatus") && d.querySelector('[data-tpptab="indep"]'), "Election tab should not show Taiwan's status");
        d.querySelector('[data-tpptab="indep"]').click(); assert(d.getElementById("twStatus") && !d.querySelector("[data-twpol]"), "Independence tab should show Taiwan's status without a policy");
        assert(!/💭/.test(d.getElementById("hud").textContent), "Top bar should not show the independence wish");
        w.closeSheet(); w.openScreen("diplo"); d.querySelector('[data-tpdtab="cn"]').click(); assert(!d.getElementById("twStatus"), "Diplo should not repeat Taiwan's status");
        // region actions
        w.closeSheet(); d.querySelector('[data-tptile="TC"]').click();
        var tc = w.tpFind("TC"), m0 = w.tpMargin(tc).total, i0 = g.G.influence, t0 = g.G.treasury;
        d.querySelector('[data-tpact="visit"]').click(); assert(g.G.influence === i0 - 1 && w.tpMargin(tc).total > m0 + 3.9, "Visit: ◆1, margin +4");
        d.querySelector('[data-tpact="invest"]').click(); assert(g.G.treasury === t0 - 5 && tc.inv === 5, "Invest: $5bn");
        assert(!w.canTaiwanAction || !w.ensureTaiwan().steps.referendum, "No automatic steps in a Taiwan game");
        // elections: a win, then a loss
        play(w, 1439); g.G.approval = 80; play(w, 1441);
        assert(g.G.termsWon === 1 && !g.G.over && g.G.lastVote && g.G.lastVote.share >= 50, "Year 4 election should be won at 👍 80");
        play(w, 2879); g.G.approval = 10; play(w, 2881);
        assert(g.G.over && g.G.endKind === "twelection", "Year 8 election should be lost at 👍 10");
        // save and load continue exactly
        g = startTaiwan(w, "blue"); play(w, 120); assert(g.saveGame(true), "Taiwan save refused");
        var saved = ls.getItem(key); play(w, 400); var a = snapshot(w);
        ls.setItem(key, saved); assert(g.loadGame() && g.G.mode === "tw" && g.G.party === "blue", "Taiwan save did not load");
        play(w, 400); assert(snapshot(w) === a, "Loaded Taiwan game drifted");
        start(w, "D", "balanced"); assert(!g.G.mode && d.querySelectorAll('[data-tile^="US:"]').length === 51, "US game broken after Taiwan mode");
        return "22 tiles · TN green, KM less · 6 screens · visit/invest · Y4 win at 👍80 · Y8 loss at 👍10 · save/load identical · US after ok";
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
    } },
    { name: "Taiwan game: Legislative Yuan seats, proposing, lobbying, laws and re-seating", run: function (w) {
      var g = startTaiwan(w, "green"), d = w.document, G = g.G;
      var c = w.tpLeg();
      assert(c.seats.length === 20 && w.tpLegCount("green") + w.tpLegCount("blue") === 20 && w.tpLegCount("green") >= 6 && w.tpLegCount("green") <= 14, "20 seats, 6–14 a party");
      var fx0 = w.tpLawFx(); assert(fx0.growth === 0 && fx0.revenue === 0 && fx0.infMul === 1 && fx0.mainland === 1, "No laws → no effects");
      // the tab
      w.tpPolTab = "legis"; w.openScreen("politics");
      assert(d.querySelector(".hemi") && d.querySelectorAll("[data-tppropose]").length === 12, "Legislature tab: seats and 12 bills to propose");
      // propose → 30-day debate → lobby to pass
      G.influence = 24; d.querySelector('[data-tppropose="semis"]').click();
      assert(c.bill && c.bill.by === "you" && G.influence === 21 && c.propCd === 180 && !g.pending, "Propose: ◆3, debate starts, no intro card for your own bill");
      assert(d.getElementById("tpDebateCard") && d.getElementById("tpHudBill"), "Debate card and top-bar chip");
      var no = []; c.bill.lean.forEach(function (l, i) { if (l <= 0) no.push(i); });
      var inf = G.influence; w.tpLobby(no[0]); w.tpLobby(no[1]);
      assert(G.influence === inf - 4 && c.bill.lean[no[0]] === 2, "Two lobbies cost ◆1 + ◆3");
      c.bill.lean = c.bill.lean.map(function () { return 2; }); c.bill.voteDay = G.day; var chips = G.chips;
      w.tpTickLeg(); assert(!c.bill && w.tpLawInForce("semis") && G.chips === chips + 3 && w.budgetMin("industry") === 14 && c.passed === 1, "Vote day: passed, 💾 +3, 💾 Industry min 14%");
      assert(w.tpLawFx().min.industry === 4, "Law in force adds its effect");
      // an introduced bill pauses with the intro card
      c.nextBill = G.day; c.propCd = 0; w.tpTickLeg(); assert(c.bill && g.pending && /Bill introduced/.test(g.pending.title), "A new bill pauses on the intro card");
      g.chooseEvent(0); assert(!g.pending, "Let the debate run closes the card");
      // the law expires; autonomy laws move Taiwan's autonomy
      var t = w.ensureTaiwan(), pol0 = w.taiwanAutonomy(t).pol; c.laws.push({ id: "infiltration", until: G.day + 5 });
      assert(Math.abs(w.taiwanAutonomy(t).pol - Math.min(20, pol0 + 3)) < 1e-9, "Anti-Infiltration Act: political autonomy +3");
      G.day += 6; w.tpTickLeg(); assert(!w.tpLawInForce("infiltration"), "Laws expire");
      // re-seated on election day
      w.tpLegReseat(65); assert(w.tpLegCount("green") === 13, "65% of the vote → 13 seats");
      w.tpLegReseat(20); assert(w.tpLegCount("green") === 6, "At least 6 seats");
      assert(!/NaN|undefined/.test(d.getElementById("hud").textContent), "No NaN");
      w.closeSheet(); start(w, "D", "balanced"); assert(!(g.G.nations[w.GameData.home] || {}).legislature && !g.G.mode, "US game has no Legislative Yuan");
      return "20 seats · propose ◆3 · lobby ◆n² · pass → 💾 +3, min 14% · intro card · autonomy +3 · expiry · re-seat 65% → 13";
    } },
    // World plan, stage 1: every country offered on the start screen must play a whole game. New playable
    // countries are picked up from the start screen buttons, so this check needs no edit when one is added.
    { name: "Every playable country on the start screen plays a full game", run: function (w) {
      var d = w.document, ids = Array.prototype.map.call(d.querySelectorAll("[data-country]"), function (b) { return b.getAttribute("data-country"); });
      assert(ids.length >= 3, "Expected at least 3 playable countries on the start screen, found " + ids.join(","));
      var ends = ids.map(function (id, i) {
        d.querySelector('[data-country="' + id + '"]').click();
        d.getElementById("startBtn").click();
        var g = w.__game;
        assert(g.G && g.G.day === 0 && !g.G.over, id + ": game did not start");
        for (var day = 90; !g.G.over && day <= 3600; day += 90) {
          play(w, day, i);
          var bad = badNumbers(g.G, "G", [], 0);
          assert(!bad.length, id + " day " + g.G.day + ": not a number in " + bad.slice(0, 5).join(", "));
        }
        assert(g.G.over, id + ": still running after day " + g.G.day + " (games last 10 years)");
        return id + " " + g.G.endKind + " d" + g.G.day;
      });
      w.pendingCountry = "us"; w.renderStances();
      return ends.join(" · ");
    } },
    // World plan, stage 3: every country in the world list can be met in Diplo; actions come from data, not code lists.
    { name: "Every country in Diplo: contacts, actions from data, state saved only once you act", run: function (w) {
      var g = start(w, "D", "balanced"), d = w.document, W = w.GameData.world;
      var offered = function (pid) { return w.PARTNER_ACTIONS.filter(function (a) { return w.partnerOffers(pid, a); }).map(function (a) { return a.id; }).join(","); };
      assert(offered("cn") === "trade,summit,research,supply,tariff,controls", "China actions changed: " + offered("cn"));
      assert(offered("de") === "trade,summit,research,climate,defence,tariff", "Germany actions changed: " + offered("de"));
      assert(offered("tw") === "trade,summit,research,defence,chips,tariff", "Taiwan actions changed: " + offered("tw"));
      assert(offered("gb") === "trade,summit,research,defence,tariff" && offered("bt") === "trade,summit,tariff", "Contact actions: gb " + offered("gb") + " · bt " + offered("bt"));
      assert(w.contactIds().length === W.countries.length - 5, "Every country without a file should be a contact");
      w.diploCountry = "jp"; w.openScreen("diplo");
      var body = d.getElementById("sheetBody");
      assert(d.querySelectorAll("[data-diplotab]").length === W.countries.length - 1, "Diplo search should list every country but your own");
      assert(/G7/.test(body.textContent) && d.querySelectorAll("[data-partner]").length === 4, "Japan panel should show its blocs and 4 actions");
      assert(body.scrollWidth <= body.clientWidth + 1, "Contact panel overflows sideways");
      assert(Object.keys(g.G.partners).join(",") === w.partnerIds().join(","), "Opening a contact must not add it to the save");
      var fx0 = w.partnerFx().growth, base = w.partnerBaseline("jp");
      assert(base === 18, "Japan baseline should be 4 + G7 6 + G20 2 + similar system 6 = 18, got " + base);
      assert(w.partnerBaseline("ca") > base && w.partnerBaseline("cu") < base, "Canada (NATO, neighbour) should start warmer than Japan, Cuba cooler");
      g.G.influence = 20; g.G.treasury += 50;
      assert(w.doPartnerAction("jp", "trade") && g.G.partners.jp && g.G.partners.jp.contact, "Trade deal with Japan should create its state");
      assert(w.partnerFx().growth > fx0, "A contact trade deal should lift growth");
      play(w, g.G.day + 60, 0);
      assert(g.G.partners.jp.deals.trade === 300 && g.G.partners.jp.parts.length === 2, "Contact deal should count down and drift be itemised");
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        w.saveGame(true); var rel = w.relOf("jp");
        assert(g.loadGame() && Math.abs(w.relOf("jp") - rel) < 1e-9, "Contact state should survive save and load");
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      assert(w.doPartnerAction("bt", "tariff") && !w.canPartnerAction("bt", "research").ok, "Bhutan: tariffs yes, research not offered");
      var bad = JSON.parse(JSON.stringify(w.GameData.countries.de)); bad.offers = "climate";
      assert(w.GameData.validateCountry(bad).some(function (e) { return /offers/.test(e); }), "Schema should reject offers that are not a list");
      return w.contactIds().length + " contacts · 🇯🇵 baseline 18, 4 actions · trade → 📈 +" + (w.partnerFx().growth - fx0).toFixed(3) + " · saved only after acting · save/load ok";
    } },
    { name: "Golden run matches the recorded one", golden: "seed1", run: function (w, golden) {
      var rows = goldenRun(w);
      if (!golden) return { rows: rows, info: "no recorded golden run to compare" };
      var n = Math.max(rows.length, golden.length);
      for (var i = 0; i < n; i++) {
        var a = rows[i], b = golden[i];
        assert(a && b, "Golden run length differs: " + rows.length + " vs recorded " + golden.length);
        for (var k in b) assert(a[k] === b[k], "Day " + b.day + ": " + k + " is " + a[k] + ", recorded " + b[k]);
      }
      return { rows: rows, info: rows.length + " snapshots match" };
    } },
    { name: "One record per country: values, ideology and relations in G.nations and G.relations, v6 saves upgrade", run: function (w) {
      var g = start(w, "D", "balanced"), G = g.G, h = w.GameData.home, f = w.GameData.foreign, key2 = g.HF_PAIR;
      assert(G.nations && G.nations[h] && G.nations[f] && G.relations && typeof G.relations[key2] === "number", "New game has no G.nations / G.relations");
      assert(key2 === g.pairKey(f, h), "Pair key depends on order: " + key2);
      ["valuesUS", "valuesMX", "vStrUS", "vStrMX", "usIdeo", "mexGovIdeo", "mexShiftCount", "relation"].forEach(function (k) {
        assert(!(k in G), "Old field G." + k + " is still in a new game");
      });
      play(w, 90, 0);
      var want = JSON.parse(JSON.stringify({ n: g.G.nations, r: g.G.relations[key2] }));
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key);
      try {
        // build the same game as a version 6 save, with the old per-country fields
        var d = JSON.parse(JSON.stringify({ saveVersion: 6, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: g.G, US: g.US, MX: g.MX, PR: g.PR }));
        var o = d.G, H = o.nations[h], F = o.nations[f];
        o.usIdeo = H.ideo; o.valuesUS = H.values; o.vStrUS = H.vStr;
        o.mexGovIdeo = F.ideo; o.valuesMX = F.values; o.vStrMX = F.vStr; o.mexShiftCount = F.shifts;
        o.relation = o.relations[key2];
        for (var pid in (o.partners || {})) o.partners[pid].rel = o.relations[g.pairKey(h, pid)] || 0; // before stage 5d
        delete o.nations; delete o.relations;
        ls.setItem(key, JSON.stringify(d));
        assert(g.loadGame(), "Version 6 save did not load");
        var got = JSON.parse(JSON.stringify({ n: g.G.nations, r: g.G.relations[key2] }));
        assert(JSON.stringify(got) === JSON.stringify(want), "v6 save upgraded differently: " + JSON.stringify(got).slice(0, 200));
        assert(!("valuesUS" in g.G) && !("relation" in g.G), "v6 save kept its old fields");
        play(w, g.G.day + 30, 0);
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "🇺🇸 " + h + " + 🇲🇽 " + f + " records · relation " + key2 + " " + want.r.toFixed(1) + " · v6 save upgraded identically";
    } },
    { name: "Game engines come from data: start cards, engine per country, a new playable country needs no code", run: function (w) {
      var C = w.GameData.countries, M = w.Engine.modes;
      assert(M.ids().join(",") === "china,taiwan,classic", "Engines: " + M.ids().join(","));
      var cards = w.countryCards().map(function (c) { return c[0]; }).join(",");
      assert(cards === "us,cn,tw", "Start cards: " + cards);
      assert(M.forCountry(C.us).id === "classic" && M.forCountry(C.cn).id === "china" && M.forCountry(C.tw).id === "taiwan" && !M.forCountry(C.de), "Engine per country wrong");
      // give Germany a play block in data: it gets a card at once, run by the classic engine
      C.de.play = { engine: "classic", goal: "test" };
      try {
        var cards2 = w.countryCards().map(function (c) { return c[0]; }).join(",");
        assert(cards2 === "us,cn,de,tw", "Germany with play data has no card: " + cards2);
        C.de.play.engine = "nope";
        assert(w.countryCards().length === 3, "A country with an unknown engine should not be offered");
      } finally { delete C.de.play; }
      assert(w.GameData.validateCountry(Object.assign({}, C.us, { play: { engine: "classic" } })).some(function (e) { return /play/.test(e); }), "Schema should ask for play.goal");
      return "3 engines · cards " + cards + " · Germany gets a card from data alone · unknown engine hidden · schema ok";
    } },
    { name: "Budget sectors are shared: one minimum rule, underfunding and shifting for every engine", run: function (w) {
      var M = w.Engine.modes, ids = function (e) { return w.budgetSectors(M.get(e)).map(function (c) { return c.id; }).join(","); };
      assert(ids("classic") === "debt,infra,education,social,security,energy", "Classic sectors: " + ids("classic"));
      assert(ids("china") === "debt,infra,education,social,security,energy" && ids("taiwan") === "defence,industry,social,education,energy", "China/Taiwan sectors: " + ids("china") + " · " + ids("taiwan"));
      // an engine that only gives budget data and a bonus gets minimums and underfunding with no code of its own
      var fake = { budget: function () { return { sectors: [{ id: "a", min: 10 }, { id: "b", min: 5 }] }; }, minBonus: function (id) { return id === "a" ? 4 : -9; }, minExempt: function (id) { return id === "b"; } };
      assert(w.budgetMin("a", fake) === 14 && w.budgetMin("b", fake) === 0, "Minimum rule: " + w.budgetMin("a", fake) + " · " + w.budgetMin("b", fake));
      var keep = w.G; w.G = { budget: { a: 12, b: 0, reserve: 0 } };
      try {
        assert(w.budgetUnderfunded(fake).map(function (c) { return c.id; }).join(",") === "a", "Underfunded should be a only (b exempt)");
        assert(w.budgetShift("b", 1) && w.G.budget.a === 11 && w.G.budget.b === 1, "Shift takes from the largest line when the reserve is empty");
        assert(w.budgetShift("a", -1) && w.G.budget.reserve === 1, "−1 goes to the reserve");
      } finally { w.G = keep; }
      return "classic 6 · China 6 · Taiwan 5 sectors · data-only engine gets min, underfunding, shift";
    } },
    { name: "China and Taiwan games keep their state in the played country's record; v7 saves upgrade", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key), out = [];
      try {
        [["cn", startChina], ["tw", startTaiwan]].forEach(function (m) {
          var g = m[1](w); play(w, 60);
          var me = g.myNation(), G = g.G;
          assert(G.nations && me === G.nations[m[0]] && me.regions.length > 20, m[0] + ": no regions in G.nations." + m[0]);
          ["cnProv", "twReg", "twLeg", "usCd", "cnBaseAdj"].forEach(function (k) { assert(!(k in G), m[0] + ": old field G." + k + " still there"); });
          if (m[0] === "tw") { w.tpLeg(); me.relAdj.cn = -7; }
          var canon = function (n) { return JSON.stringify(Object.keys(n).sort().map(function (k) { return [k, n[k]]; })); };
          var want = canon(G.nations[m[0]]);
          // the same game as a version 7 save, with the old fields
          var d = JSON.parse(JSON.stringify({ saveVersion: 7, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: G, US: g.US, MX: g.MX, PR: g.PR }));
          var o = d.G, n = o.nations[m[0]];
          o[m[0] === "cn" ? "cnProv" : "twReg"] = n.regions;
          if (n.legislature) o.twLeg = n.legislature;
          if (n.cd) o.usCd = n.cd;
          if (n.relAdj) o.cnBaseAdj = n.relAdj.cn || 0;
          delete o.nations;
          ls.setItem(key, JSON.stringify(d));
          assert(g.loadGame(), m[0] + ": v7 save did not load");
          var got = canon(g.G.nations[m[0]]);
          assert(got === want, m[0] + ": v7 save upgraded differently: " + got.slice(0, 160) + " vs " + want.slice(0, 160));
          play(w, g.G.day + 30);
          out.push(m[0] + " " + me.regions.length + " regions");
        });
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return out.join(" · ") + " · v7 saves upgraded identically";
    } },
    { name: "One relation table for every pair of countries; v8 saves upgrade (US partners, China and Taiwan games)", run: function (w) {
      var ls = w.localStorage, key = "countrysim.save", backup = ls.getItem(key), out = [];
      try {
        [["us", start], ["cn", startChina], ["tw", startTaiwan]].forEach(function (m) {
          var g = m[0] === "us" ? m[1](w, "D", "balanced") : m[1](w); play(w, 90);
          if (m[0] === "us") { w.doPartnerAction("jp", "summit"); play(w, g.G.day + 30); }
          var G = g.G, me = g.playedId(), want = {}, n = 0;
          assert(!("rel" in G), m[0] + ": G.rel should be gone");
          for (var pid in (G.partners || {})) assert(!("rel" in G.partners[pid]), m[0] + ": G.partners." + pid + ".rel should be gone");
          for (var k in G.relations) { if (k.split("|").indexOf(me) >= 0) { want[k] = G.relations[k]; n++; } }
          assert(n >= 3, m[0] + ": too few relations: " + JSON.stringify(G.relations));
          if (m[0] === "us") assert(w.relHas("jp") && w.relOf("cn") === G.relations[g.pairKey("us", "cn")], "US partners and met contacts should be in the table");
          // the same game as a version 8 save: relations in G.partners[pid].rel (US) or G.rel (China, Taiwan)
          var d = JSON.parse(JSON.stringify({ saveVersion: 8, savedAt: 0, rng: { seed: g.RNG.seed, s: g.RNG.s }, G: G, US: g.US, MX: g.MX, PR: g.PR }));
          var o = d.G, hf = w.HF_PAIR;
          if (m[0] === "us") { for (var p in o.partners) { o.partners[p].rel = o.relations[g.pairKey(me, p)] || 0; } o.relations = {}; o.relations[hf] = want[hf]; }
          else { o.rel = {}; for (var k2 in o.relations) { var ab = k2.split("|"); o.rel[ab[0] === me ? ab[1] : ab[0]] = o.relations[k2]; } delete o.relations; }
          ls.setItem(key, JSON.stringify(d));
          assert(g.loadGame(), m[0] + ": v8 save did not load");
          for (var k3 in want) assert(g.G.relations[k3] === want[k3], m[0] + ": " + k3 + " upgraded to " + g.G.relations[k3] + ", expected " + want[k3]);
          play(w, g.G.day + 30);
          out.push(m[0] + " " + n);
        });
      } finally { if (backup === null) ls.removeItem(key); else ls.setItem(key, backup); }
      return "relations per game: " + out.join(" · ") + " · v8 saves upgraded identically";
    } },
    { name: "One legislature: Congress and the Legislative Yuan run on the same rules; a new chamber needs only a description", run: function (w) {
      start(w, "D", "balanced");
      assert(w.CONGRESS && w.TW_YUAN && w.CONGRESS.parties.join() === "D,R" && w.TW_YUAN.parties.join() === "green,blue", "Chamber descriptions missing");
      // a made-up country's chamber: two parties, two bills, no code of its own
      var st = { seats: [], nextBill: 0, bill: null, laws: [], propCd: 0, passed: 0, failed: 0 }, i;
      for (i = 0; i < 20; i++) st.seats.push({ p: i < 12 ? "D" : "R", mod: i === 10 || i === 11 || i === 12 });
      var did = [], C = { state: function () { return st; }, parties: ["D", "R"], other: function (p) { return p === "D" ? "R" : "D"; },
        laws: function () { return [{ id: "x", icon: "📜", name: "Test Act", side: "D", years: 2, fx: { growth: 0.5, min: { debt: 2 } } },
                                    { id: "y", icon: "📜", name: "Other Act", side: "R", years: 2, fx: { growth: 1 } }]; },
        approval: [5, 95], tieHalf: true, once: function (l) { did.push(l.id); }, after: function () { return ""; },
        minNote: function () { return ""; }, intro: " introduced", member: "member" };
      var keepG = w.G.influence; w.G.influence = 20;
      assert(w.legProposePreview(C, "x").ok && w.legPropose(C, "x") && st.bill && st.bill.lean.length === 20, "Proposing in a new chamber failed");
      assert(w.legLobby(C, 15) && w.G.influence === 20 - 3 - 1, "Lobbying should cost ◆1 after proposing for ◆3");
      var t = w.legDebateTally(st.bill);
      st.bill.voteDay = w.G.day; w.legTick(C);
      assert(!st.bill && st.passed + st.failed === 1, "Vote day did not resolve the bill");
      if (st.passed) {
        var fx = w.legLawFx(C, function () { return { growth: 0, min: {} }; }, []);
        assert(did.join() === "x" && fx.growth === 0.5 && fx.min.debt === 2, "Law in force effects: " + JSON.stringify(fx));
      }
      w.G.influence = keepG;
      return "Congress + Legislative Yuan share one rule set · made-up chamber: propose, lobby, " + t.yes + "–" + t.no + " debate, " + (st.passed ? "passed, fx in force" : "failed");
    } }
  ];

  root.GAME_CHECKS = { CHECKS: CHECKS, start: start, startTaiwan: startTaiwan, play: play, snapshot: snapshot, goldenRun: goldenRun, actionsRun: actionsRun };
})(typeof window !== "undefined" ? window : globalThis);
