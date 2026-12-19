// Journal screen: a country row, open decisions first, then goals, then the finished record.
// Classic-script style like the other screens: builds HTML from the game globals and publishes its functions
// on window. Rules live in src/systems/journal.js, entries in data/journal.js.

window.journalCountry = null; // which journal tab is shown (null = the home country's)

// Tab order: the countries with detailed files, in the order src/main.js lists them (home, foreign, partners).
function journalTabOrder() { return Object.keys(GameData.countries); }

var JOURNAL_METRIC = {
  net: ["💰", "budget balance", function (v) { return (v >= 0 ? "+" : "−") + "$" + Math.abs(v).toFixed(1) + "bn/mo"; }],
  infl: ["🔥", "inflation", function (v) { return v.toFixed(1) + "%"; }],
  unemp: ["👷", "unemployment", function (v) { return v.toFixed(1) + "%"; }],
  growth: ["📈", "growth", function (v) { return v.toFixed(1) + "%"; }],
  raw: ["⛏️", "raw prices", function (v) { return Math.round(v); }],
  flow: ["🚧", "immigration flow", function (v) { return Math.round(v); }],
  hc: ["🎓", "human capital", function (v) { return v.toFixed(1); }],
  uni: ["🎓", "Universities", function (v) { return v.toFixed(1); }],
  green: ["🌱", "green stock", function (v) { return Math.round(v); }],
  approval: ["👍", "approval", function (v) { return Math.round(v) + "%"; }],
  mxRel: ["🇲🇽🤝", "relation with Mexico", function (v) { return Math.round(v); }],
  south: ["🌴", "avg share Chiapas·Oaxaca·Guerrero", function (v) { return v.toFixed(1) + "%"; }],
  mxMatch: ["⚖️", "values shared with Mexico", function (v) { return v + "/8"; }],
  sec: ["🛡️", "Security budget", function (v) { return v + "%"; }],
  infra: ["🛣️", "Infrastructure budget", function (v) { return v + "%"; }],
  confidence: ["⭐", "Party confidence", function (v) { return Math.round(v); }],
  happy: ["😊", "happiness", function (v) { return Math.round(v); }],
  chips: ["💾", "chip industry", function (v) { return Math.round(v); }],
  tw_wish: ["🇹🇼💭", "Taiwan's independence wish", function (v) { return Math.round(v); }],
  tw_actual: ["🇹🇼🏛️", "Taiwan's actual independence", function (v) { return Math.round(v); }],
  tw_claim: ["🇨🇳", "policy: Claim it", function (v) { return v ? "yes" : "no"; }],
};

var JOURNAL_WORLD = "world"; // the 🌍 Global tab (src/stories/ui.js)
function journalFlag(c) { if (c === JOURNAL_WORLD) return "🌍"; var d = GameData.countries && GameData.countries[c]; return d ? d.flag : c.toUpperCase(); }
function journalCName(c) { if (c === JOURNAL_WORLD) return "World"; var d = GameData.countries && GameData.countries[c]; return d ? d.name : c.toUpperCase(); }

function journalMetricInfo(m) {
  if (m.indexOf("rel_") === 0) { var p = m.slice(4); return [journalFlag(p) + "🤝", "relation with " + journalCName(p), function (v) { return Math.round(v); }]; }
  if (m.indexOf("deal_") === 0) {
    var s = m.split("_"), a = typeof partnerAction === "function" && partnerAction(s[2]);
    return [journalFlag(s[1]) + (a ? a.icon : "📜"), (a ? a.name : s[2]) + " with " + journalCName(s[1]), function (v) { return v ? "running" : "not running"; }];
  }
  if (m.indexOf("tw_step_") === 0) return ["🇹🇼", "Taiwan step taken", function (v) { return v ? "taken" : "not yet"; }];
  return JOURNAL_METRIC[m] || ["•", m, function (v) { return v; }];
}

function journalLineHTML(l) {
  var info = journalMetricInfo(l.m), f = info[2], target;
  if (l.m.indexOf("deal_") === 0) target = "needed";
  else if (l.min != null && l.max != null) target = f(l.min) + "–" + f(l.max);
  else if (l.min != null) target = "≥ " + f(l.min);
  else target = "≤ " + f(l.max);
  return '<div class="jline" title="' + info[1] + '"><span class="' + (l.ok ? "up" : "down") + '">' + (l.ok ? "✓" : "✗") + '</span> ' +
    info[0] + ' <b>' + f(l.v) + '</b> <span class="mut">' + target + '</span></div>';
}

function journalTabs() {
  var have = {};
  journalEntries().forEach(function (e) { if (journalVisible(e)) have[e.c] = true; });
  var home = (G && G.mode) || GameData.home; // home country's tab first
  var tabs = [home].concat(journalTabOrder().filter(function (c) { return c !== home; })).filter(function (c) { return have[c]; });
  if (window.storyWorldHTML) tabs.splice(have[home] ? 1 : 0, 0, JOURNAL_WORLD); // 🌍 right after your own country
  return tabs;
}

function journalCount(c) {
  var world = window.storyCount ? storyCount() : 0;
  if (c === JOURNAL_WORLD) return world;
  return journalOpenEvents().filter(function (e) { return !c || e.c === c; }).length + (c ? 0 : world);
}

function journalGoalCard(e) {
  var g = journalGoal(e.id), lines = journalLines(e, g && g.base), h = '<div class="card jcard">';
  var pill = !g ? '<span class="jpill">📌 not pursued</span>' : g.state === "active" ? '<span class="jpill gold">⏳ ' + durStr(g.until - G.day) + '</span>' :
    g.state === "done" ? '<span class="jpill up">✅ done</span>' : '<span class="jpill down">❌ missed</span>';
  h += '<h3>' + e.icon + ' ' + e.name + ' ' + pill + '</h3><p class="sm" style="margin:0 0 6px">' + e.text + '</p>';
  if (!g || g.state === "active") {
    h += lines.map(journalLineHTML).join("");
    var need = e.months || 1;
    if (need > 1) {
      var st = g ? g.streak : 0;
      h += '<div class="jbar" title="' + st + ' of ' + need + ' months in a row"><i style="width:' + Math.round(st / need * 100) + '%"></i></div>' +
        '<div class="sm mut">🗓️ ' + st + '/' + need + ' months in a row' + (g ? "" : " (counts once pursued)") + '</div>';
    }
  }
  h += '<div class="sm" style="margin-top:6px">✅ ' + journalFxText(e.reward) + (e.fail ? ' <span class="mut">· ❌ ' + journalFxText(e.fail) + '</span>' : "") +
    ' <span class="mut">· ⏳ ' + durStr(e.days) + '</span></div>';
  if (!g) {
    var chk = canPursueGoal(e.id);
    h += '<div class="btnrow"><button data-jgoal="' + e.id + '" ' + (chk.ok ? "" : "disabled") + '>📌 Pursue ◆' + (e.cost || 0) + '</button></div>' +
      (chk.ok ? "" : '<div class="sm down">' + chk.why + '</div>');
  }
  return h + '</div>';
}

function journalEventCard(e) {
  var s = journalEvent(e.id), h = '<div class="card jcard goldcard">';
  // Midnight Atlas: the event is a parchment postcard with Cucu's painting; choices below (src/ui/postcard.js).
  h += '<div class="jpillrow"><span class="jpill gold">❗ ' + durStr(s.until - G.day) + '</span></div>' +
    postcardHTML({ art: eventArt(e.id, e.name + " " + e.text), title: e.icon + ' ' + e.name, body: e.text, c: e.c });
  h += journalChoicesHTML(e);
  return h + '<div class="sm mut">Unanswered → lapses, no effect.</div></div>';
}

// Choice buttons for a Journal event (board style: first = vermilion main choice, the rest outlined; cost/effects on a sub-line).
function journalChoicesHTML(e) {
  return '<div class="ma-choices">' + e.choices.map(function (c, i) {
    var chk = canChooseJournal(e.id, i), cost = journalCostText(c.cost), fx = journalFxText(c.fx);
    return '<button class="jchoice" data-jevent="' + e.id + '" data-jpick="' + i + '" ' + (chk.ok ? "" : "disabled") + '>' + c.label +
      (cost ? ' <span class="gold">' + cost + '</span>' : "") + (fx ? '<br><span class="sm mut">' + fx + '</span>' : "") +
      (chk.ok ? "" : '<br><span class="sm down">' + chk.why + '</span>') + '</button>';
  }).join("") + '</div>';
}

// Midnight Atlas board, "03 Event postcard": when a Journal event opens, it pops up once as a postcard
// (kicker, painting, title, text, choices, "Timed event · N days"). The clock pauses while it is shown,
// like other decision cards; closing it leaves the event in the Journal. UI-only: nothing is saved.
var _jPop = { g: null, seen: {} };
function journalPopup() {
  if (!G || G.over || pendingEvent || !window.journalOpenEvents) return;
  if (_jPop.g !== G) { _jPop = { g: G, seen: {} }; journalOpenEvents().forEach(function (e) { _jPop.seen[e.id] = 1; }); return; } // a loaded game: no burst of old events
  if (document.getElementById("overlay").classList.contains("open")) return; // never cover a screen the player has open
  var e = journalOpenEvents().filter(function (x) { return !_jPop.seen[x.id]; })[0];
  if (!e) return;
  _jPop.seen[e.id] = 1;
  showJournalPopup(e);
}
function showJournalPopup(e) {
  var s = journalEvent(e.id); if (!s) return;
  setSpeed(0);
  var h = postcardHTML({ art: eventArt(e.id, e.name + " " + e.text), title: e.icon + " " + e.name, body: e.text, c: e.c }) +
    journalChoicesHTML(e) +
    '<div class="ma-timed">Timed event · ' + durStr(s.until - G.day) + ' · ✕ = decide later in 📔 Journal</div>';
  openSheet("Event · " + journalCName(e.c), h, "jpop");
  Array.prototype.forEach.call(document.querySelectorAll("[data-jevent]"), function (b) {
    b.onclick = function () { if (chooseJournal(b.getAttribute("data-jevent"), +b.getAttribute("data-jpick"))) { closeSheet(); renderAll(); } };
  });
}

function journalRecordHTML(c) {
  var j = ensureJournal(), rows = [];
  journalEntries().forEach(function (e) {
    if (e.c !== c || !journalVisible(e) || e.kind !== "event") return;
    var s = j.events[e.id]; if (!s || s.state === "open") return;
    rows.push('<div class="sm">' + e.icon + ' ' + e.name + ' — ' + (s.state === "done" ? e.choices[s.pick].label : '<span class="mut">lapsed</span>') + '</div>');
  });
  return rows.length ? '<div class="diagram"><b>📜 Record</b>' + rows.join("") + '</div>' : "";
}

function journalWireTabs() {
  Array.prototype.forEach.call(document.querySelectorAll("[data-jtab]"), function (b) {
    b.onclick = function () { journalCountry = b.getAttribute("data-jtab"); document.getElementById("sheetBody").scrollTop = 0; openJournal(); };
  });
}

function openJournal() {
  ensureJournal();
  var tabs = journalTabs();
  var home = (G && G.mode) || GameData.home; // a China game opens on 🇨🇳, a US game on 🇺🇸
  if (window.journalHome !== home) { window.journalHome = home; journalCountry = home; }
  if (tabs.indexOf(journalCountry) < 0) journalCountry = tabs[0] || GameData.home;
  var c = journalCountry;
  var h = '<div class="tabs" role="tablist" aria-label="Country">' + tabs.map(function (t) {
    var sel = t === c, n = journalCount(t);
    return '<button role="tab" aria-selected="' + sel + '" data-jtab="' + t + '" class="' + (sel ? "sel" : "") + '" aria-label="' + journalCName(t) +
      (n ? ", " + n + " decisions" : "") + '">' + journalFlag(t) + (n ? ' <span class="jdot">' + n + '</span>' : "") + '</button>';
  }).join("") + '</div>';
  if (c === JOURNAL_WORLD) {
    openSheet("📔 Journal · 🌍 World", h + storyWorldHTML(), "journal");
    journalWireTabs();
    wireStoryWorld(openJournal);
    return;
  }
  var mine = journalEntries().filter(function (e) { return e.c === c && journalVisible(e); });
  var open = mine.filter(function (e) { var s = journalEvent(e.id); return e.kind === "event" && s && s.state === "open"; });
  var goals = mine.filter(function (e) { return e.kind === "goal"; });
  var upcoming = mine.filter(function (e) { return e.kind === "event" && !journalEvent(e.id); }).length;
  if (open.length) h += '<p class="sm gold" style="margin:2px 0 6px"><b>❗ Decisions</b></p>' + open.map(journalEventCard).join("");
  if (goals.length) h += '<p class="sm gold" style="margin:8px 0 6px"><b>🎯 Goals</b></p>' + goals.map(journalGoalCard).join("");
  h += journalRecordHTML(c);
  h += '<p class="sm mut" style="line-height:1.6">📌 Pursue a goal → ✅ reward if met in time, ❌ penalty if not. ' +
    '❗ Special events appear here as the years pass' + (upcoming ? ' (' + upcoming + ' still to come for ' + journalFlag(c) + ')' : "") + '.</p>';
  openSheet("📔 Journal · " + journalFlag(c) + " " + journalCName(c), h, "journal");
  journalWireTabs();
  if (window.wireTaiwanCard) wireTaiwanCard(openJournal);
  Array.prototype.forEach.call(document.querySelectorAll("[data-jgoal]"), function (b) {
    b.onclick = function () { if (pursueGoal(b.getAttribute("data-jgoal"))) { renderAll(); openJournal(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-jevent]"), function (b) {
    b.onclick = function () { if (chooseJournal(b.getAttribute("data-jevent"), +b.getAttribute("data-jpick"))) { renderAll(); openJournal(); } };
  });
}

Object.assign(window, { openJournal, journalCount, journalPopup, showJournalPopup });
