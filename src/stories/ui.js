// Global Journal screen: the 🌍 tab of the Journal (src/ui/journal.js opens it). Your open decisions first, then
// the races, then stories you watch from the side, then the record. Builds HTML from the game globals; the rules
// are in src/stories/stories.js. Choices other countries made show with their flag and reason.

function storyPicksHTML(e) {
  var s = storyEventState(e.id), me = storyMe(), waiting = [], rows = [];
  storySeats(e).forEach(function (cid) {
    var p = s.picks[cid], who = cid === me ? "You" : storyFlag(cid) + " " + storyName(cid);
    if (p == null) { waiting.push(cid === me ? "You" : storyFlag(cid)); return; }
    rows.push('<div class="sm">' + who + ': ' + e.choices[p].label + (s.why[cid] ? ' <span class="mut">(' + s.why[cid] + ')</span>' : '') + '</div>');
  });
  if (waiting.length) rows.push('<div class="sm mut">Still deciding: ' + waiting.join(" ") + '</div>');
  return '<div style="margin:4px 0">' + rows.join("") + '</div>';
}

function storyChoiceHTML(e) {
  return '<div class="ma-choices">' + e.choices.map(function (c, i) {
    var chk = storyCanPick(e.id, i), cost = storyCostText(c.cost), fx = storyFxText(c.fx);
    if (c.race) for (var r in c.race) { var rd = storyRace(r); fx += (fx ? " · " : "") + (rd ? rd.icon : "🏁") + "+" + c.race[r]; }
    return '<button class="jchoice" data-spick="' + e.id + '" data-sidx="' + i + '" ' + (chk.ok ? "" : "disabled") + '>' + c.label +
      (cost ? ' <span class="gold">' + cost + '</span>' : "") + (fx ? '<br><span class="sm mut">' + fx + '</span>' : "") + '</button>';
  }).join("") + '</div>';
}

function storyEventCard(e, mine) {
  var s = storyEventState(e.id);
  var h = '<div class="card jcard' + (mine ? " goldcard" : "") + '"><h3>' + e.icon + ' ' + e.name + ' <span class="jpill' + (mine ? " gold" : "") + '">⏳ ' + durStr(s.until - G.day) + '</span></h3>' +
    '<p class="sm" style="margin:0 0 6px">' + e.text + '</p>' + storyPicksHTML(e);
  if (mine) h += storyChoiceHTML(e) + '<div class="sm mut">Unanswered → you sit it out; the others still decide.</div>';
  return h + '</div>';
}

function storyRaceCard(r) {
  var st = storyRaceState(r.id), me = storyMe();
  var order = Object.keys(st.s).sort(function (a, b) { return st.s[b] - st.s[a]; });
  var shown = order.slice(0, 5); if (order.indexOf(me) >= 5) shown.push(me);
  var h = '<div class="card jcard"><h3>' + r.icon + ' ' + r.name + (st.done ? ' <span class="jpill up">🏆 ' + storyFlag(st.winner) + '</span>' : '') + '</h3>' +
    '<p class="sm" style="margin:0 0 6px">' + r.text + ' First to ' + r.finish + ' wins.</p>';
  shown.forEach(function (cid) {
    var v = st.s[cid], you = cid === me, slow = storyGainFactor(r.id, cid) < 1;
    h += '<div class="sm" title="' + (you ? "You" : storyName(cid)) + '">' + storyFlag(cid) + (you ? ' <b>You</b>' : ' ' + storyName(cid)) + (slow ? ' 🚫' : '') +
      ' <b>' + Math.round(v) + '</b></div><div class="jbar"><i style="width:' + Math.round(v) + '%"></i></div>';
  });
  if (storyInRace(r.id, me) && !st.done) {
    var chk = storyCanInvest(r.id);
    h += '<div class="btnrow"><button data-sinv="' + r.id + '" ' + (chk.ok ? "" : "disabled") + '>📈 Invest +' + r.invest.pts + ' <span class="gold">' + storyCostText(r.invest.cost) + '</span></button></div>' +
      (chk.ok ? "" : '<div class="sm down">' + chk.why + '</div>');
  } else if (!st.done) h += '<div class="sm mut">You are not in this race; it still shapes events.</div>';
  return h + '</div>';
}

function storyRecordHTML() {
  var S = ensureStories(), me = storyMe(), rows = [];
  storyEvents().forEach(function (e) {
    var s = S.events[e.id]; if (!s || s.state !== "done") return;
    var mine = s.picks[me] != null ? e.choices[s.picks[me]].label : (storyHasSeat(e, me) ? '<span class="mut">sat out</span>' : '');
    var res = e.resolve && s.result ? (s.result === "yes" ? " ✅" : " ❌") : "";
    rows.push('<div class="sm">' + e.icon + ' ' + e.name + res + (mine ? ' — ' + mine : '') + '</div>');
  });
  return rows.length ? '<div class="diagram"><b>📜 Record</b>' + rows.join("") + '</div>' : "";
}

function storyOffersHTML() {
  if (!window.storyOfferList) return "";
  var list = storyOfferList(); if (!list.length) return "";
  return '<p class="sm gold" style="margin:2px 0 6px"><b>✉️ Offers</b></p>' + list.map(function (o) {
    var m = aiMoveDef(o.id);
    return '<div class="card jcard goldcard"><h3>' + m.icon + ' ' + m.name + ' <span class="jpill gold">⏳ ' + durStr(o.until - G.day) + '</span></h3>' +
      '<p class="sm" style="margin:0 0 6px">' + storyFlag(o.cid) + ' ' + storyName(o.cid) + ' ' + m.text + (o.why ? ' <span class="mut">(' + o.why + ')</span>' : '') + '</p>' +
      '<div class="ma-choices"><button class="jchoice" data-soffer="' + o.cid + '|' + o.id + '|1">✅ Accept<br><span class="sm mut">' + storyMoveFxText(m.accept) + '</span></button>' +
      '<button class="jchoice" data-soffer="' + o.cid + '|' + o.id + '|0">🙅 Decline' + (m.decline ? '<br><span class="sm mut">' + storyMoveFxText(m.decline) + '</span>' : '') + '</button></div>' +
      '<div class="sm mut">Unanswered → lapses, no effect.</div></div>';
  }).join("");
}

function storyFlowsHTML() {
  if (!window.ensureApproaches) return "";
  var fl = ensureApproaches().flows; if (!fl.length) return "";
  return '<div class="diagram"><b>🤝 Running with other countries</b>' + fl.map(function (f) {
    var m = aiMoveDef(f.id) || { icon: "•", name: f.id };
    return '<div class="sm">' + storyFlag(f.cid) + ' ' + m.icon + ' ' + m.name + ' · ' + storyFxText(f.monthly) + '/mo · ⏳ ' + durStr(f.until - G.day) + '</div>';
  }).join("") + '</div>';
}

function storyLevelHTML() {
  var L = ((window.GameData && GameData.ai) || {}).levels; if (!L || !window.storyLevel) return "";
  var cur = storyLevel();
  return '<div class="btnrow" role="group" aria-label="Computer players">' + '<span class="sm mut">🤖</span>' + Object.keys(L).map(function (k) {
    return '<button data-slevel="' + k + '" aria-pressed="' + (k === cur) + '" class="' + (k === cur ? "sel" : "") + '">' + L[k].icon + ' ' + L[k].name + '</button>';
  }).join("") + '</div><div class="sm mut">Easy: more offers, less pressure. Hard: fewer offers, more pressure.</div>';
}

function storyWorldHTML() {
  ensureStories();
  var me = storyMe(), open = storyOpenEvents();
  var mine = open.filter(function (e) { return storyHasSeat(e, me) && storyPickOf(e.id, me) == null; });
  var watch = open.filter(function (e) { return mine.indexOf(e) < 0; });
  var h = storyOffersHTML();
  if (mine.length) h += '<p class="sm gold" style="margin:2px 0 6px"><b>❗ Decisions</b></p>' + mine.map(function (e) { return storyEventCard(e, true); }).join("");
  h += '<p class="sm gold" style="margin:8px 0 6px"><b>🏁 Races</b></p>' + storyRaces().map(storyRaceCard).join("");
  if (watch.length) h += '<p class="sm gold" style="margin:8px 0 6px"><b>👀 Around the world</b></p>' + watch.map(function (e) { return storyEventCard(e, false); }).join("");
  h += storyFlowsHTML() + storyRecordHTML() + storyLevelHTML();
  h += '<p class="sm mut" style="line-height:1.6">🌍 World stories touch many countries. Other countries are run by the computer, each by its own goals; each choice shows its reason. ' +
    (window.aiOn && !aiOn() ? '<b>Computer players are off (?ai=0).</b>' : '') + '</p>';
  return h;
}

function wireStoryWorld(reopen) {
  Array.prototype.forEach.call(document.querySelectorAll("[data-soffer]"), function (b) {
    b.onclick = function () { var p = b.getAttribute("data-soffer").split("|"); if (storyAnswerOffer(p[0], p[1], p[2] === "1")) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-slevel]"), function (b) {
    b.onclick = function () { if (storySetLevel(b.getAttribute("data-slevel"))) reopen(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-sinv]"), function (b) {
    b.onclick = function () { if (storyInvest(b.getAttribute("data-sinv"))) { renderAll(); reopen(); } };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-spick]"), function (b) {
    b.onclick = function () { if (storyPick(b.getAttribute("data-spick"), storyMe(), +b.getAttribute("data-sidx"))) { renderAll(); reopen(); } };
  });
}

Object.assign(window, { storyWorldHTML, wireStoryWorld });
