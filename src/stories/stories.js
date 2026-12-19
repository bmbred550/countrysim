// Global Journal: world stories that touch many countries at once — races, crises and deals (data in
// data/stories/stories.js, screen in src/stories/ui.js). The same stories run in US, China and Taiwan games:
// you take your country's seat, computer-run countries (src/ai/) take the others.
//
// Classic-script style like the systems: reads G and GameData by name and publishes its functions on window.
// State lives in G.stories, created on first use, so older saves load unchanged (no save-version bump).
// No random numbers. Runs at each month end from tickJournal (src/systems/journal.js), which every game mode
// already calls.

function storyData() { return (window.GameData && GameData.stories) || { races: [], events: [] }; }
function storyRaces() { return storyData().races || []; }
function storyEvents() { return storyData().events || []; }
function storyRace(id) { return storyRaces().filter(function (r) { return r.id === id; })[0]; }
function storyEventDef(id) { return storyEvents().filter(function (e) { return e.id === id; })[0]; }
function storyMe() { return (G && G.mode) || (window.GameData && GameData.home); }

function ensureStories() {
  if (!G.stories) G.stories = { races: {}, events: {}, flags: {}, cd: {} };
  var S = G.stories;
  storyRaces().forEach(function (r) {
    if (!S.races[r.id]) S.races[r.id] = { s: Object.assign({}, r.seats), slow: {}, done: false, winner: null };
  });
  return S;
}
function storyRaceState(id) { return ensureStories().races[id]; }
function storyInRace(id, cid) { var r = storyRace(id); return !!(r && r.seats[cid] != null); }
function storyScore(id, cid) { var st = storyRaceState(id); return st && st.s[cid] != null ? st.s[cid] : 0; }

function storySeats(e) {
  if (Array.isArray(e.seats)) return e.seats;
  if (e.seats && e.seats.race) { var r = storyRace(e.seats.race); return r ? Object.keys(r.seats) : []; }
  return [];
}
function storyHasSeat(e, cid) { return storySeats(e).indexOf(cid) >= 0; }
function storySeatIds() {
  var out = [];
  storyRaces().forEach(function (r) { out = out.concat(Object.keys(r.seats)); });
  storyEvents().forEach(function (e) { out = out.concat(storySeats(e)); });
  return out;
}

function storyEventState(id) { return ensureStories().events[id] || null; }
function storyOpenEvents() {
  var S = ensureStories();
  return storyEvents().filter(function (e) { var s = S.events[e.id]; return s && s.state === "open"; });
}
function storyPickOf(id, cid) { var s = storyEventState(id); return s && s.picks[cid] != null ? s.picks[cid] : null; }
// Open events where you have a seat and have not chosen yet.
function storyOpenForMe() {
  var me = storyMe();
  return storyOpenEvents().filter(function (e) { return storyHasSeat(e, me) && storyPickOf(e.id, me) == null; });
}
function storyCount() { return G ? storyOpenForMe().length + (window.storyOfferCount ? storyOfferCount() : 0) : 0; }

function storyName(cid) { return window.aiProfile ? aiProfile(cid).name : cid; }
function storyFlag(cid) { return window.aiProfile ? aiProfile(cid).flag : ""; }

// ---- effects on you ----
function storyFx(fx, chooser) {
  if (!fx) return;
  var me = storyMe(), plain = {};
  if (fx.cash) plain.cash = fx.cash;
  if (fx.inf) plain.inf = fx.inf;
  var rel = Object.assign({}, fx.rel || {});
  var prof = window.aiProfile ? aiProfile(me) : { friends: [], rivals: [] };
  if (fx.relChooser && chooser && chooser !== me) rel[chooser] = (rel[chooser] || 0) + fx.relChooser;
  if (fx.relFriends) prof.friends.forEach(function (c) { rel[c] = (rel[c] || 0) + fx.relFriends; });
  if (fx.relRivals) prof.rivals.forEach(function (c) { rel[c] = (rel[c] || 0) + fx.relRivals; });
  delete rel[me];
  if (Object.keys(rel).length) plain.rel = rel;
  if (fx.mood) { if (G.approval != null) plain.approval = fx.mood; else if (G.confidence != null) plain.confidence = fx.mood; }
  if (window.journalApply) journalApply(plain);
}

// Short symbol summary of a story effect block.
function storyFxText(fx) {
  if (!fx) return "";
  var out = [], n = function (x) { return (x > 0 ? "+" : "") + x; };
  if (fx.cash) out.push((fx.cash > 0 ? "💰+$" : "💸 $") + Math.abs(fx.cash) + "bn");
  if (fx.inf) out.push("◆" + n(fx.inf));
  if (fx.mood) out.push((G && G.approval == null && G.confidence != null ? "⭐" : "👍") + n(fx.mood));
  if (fx.rel) for (var c in fx.rel) out.push(storyFlag(c) + "🤝" + n(fx.rel[c]));
  if (fx.relFriends) out.push("friends 🤝" + n(fx.relFriends));
  if (fx.relRivals) out.push("rivals 🤝" + n(fx.relRivals));
  if (fx.relChooser) out.push("🤝" + n(fx.relChooser));
  return out.join(" · ");
}
function storyCostText(c) {
  if (!c) return "";
  var out = []; if (c.inf) out.push("◆" + c.inf); if (c.cash) out.push("$" + c.cash + "bn");
  return out.join(" ");
}

// ---- races ----
function storyGainFactor(id, cid) {
  var sl = storyRaceState(id).slow[cid];
  return sl && G.day < sl.until ? sl.f : 1;
}
function storyAddPts(id, cid, pts) {
  var st = storyRaceState(id); if (!st || st.done || st.s[cid] == null) return;
  st.s[cid] = clamp(st.s[cid] + (pts > 0 ? pts * storyGainFactor(id, cid) : pts), 0, 100);
}
function storyCanInvest(id) {
  var r = storyRace(id), me = storyMe(), st = storyRaceState(id);
  if (!r || !storyInRace(id, me)) return { ok: false, why: "not in this race" };
  if (st.done) return { ok: false, why: "race over" };
  var S = ensureStories(), wait = (S.cd[id] || 0) - G.day;
  if (wait > 0) return { ok: false, why: "⏳ " + durStr(wait) };
  var c = r.invest.cost || {};
  if (c.inf && G.influence < c.inf) return { ok: false, why: "need ◆" + c.inf };
  if (c.cash && G.treasury < c.cash) return { ok: false, why: "need $" + c.cash + "bn" };
  return { ok: true };
}
// The invest move: you (from the 📈 button) or a computer-run country (from src/ai/actions.js).
function storyInvest(id, cid) {
  var r = storyRace(id), me = storyMe();
  if (!r) return false;
  if (cid == null || cid === me) {
    var chk = storyCanInvest(id); if (!chk.ok) { toast("🌍 " + chk.why); return false; }
    var c = r.invest.cost || {};
    if (c.inf) G.influence -= c.inf; if (c.cash) G.treasury -= c.cash;
    ensureStories().cd[id] = G.day + r.invest.gap;
    storyAddPts(id, me, r.invest.pts);
    news("🌍 " + r.icon + " You invest in the " + r.name.toLowerCase() + " — score " + Math.round(storyScore(id, me)) + ".");
    return true;
  }
  storyAddPts(id, cid, r.aiPts);
  return true;
}

function storyRacesMonth() {
  var me = storyMe();
  storyRaces().forEach(function (r) {
    var st = storyRaceState(r.id); if (st.done) return;
    Object.keys(st.s).forEach(function (cid) {
      st.s[cid] = clamp(st.s[cid] - r.decay, 0, 100);
      var m = r.link && r.link[cid];
      if (m && cid === me && window.journalMetric) st.s[cid] = clamp(st.s[cid] + (journalMetric(m) - st.s[cid]) * 0.1, 0, 100);
    });
  });
}
function storyRacesFinish() {
  var me = storyMe();
  storyRaces().forEach(function (r) {
    var st = storyRaceState(r.id); if (st.done) return;
    var lead = Object.keys(st.s).sort(function (a, b) { return st.s[b] - st.s[a]; })[0];
    if (!lead || st.s[lead] < r.finish) return;
    st.done = true; st.winner = lead; st.day = G.day;
    if (lead === me) { storyFx(r.reward); news("🌍🏆 " + r.icon + " You win the " + r.name.toLowerCase() + " — " + storyFxText(r.reward) + "."); toast("🏆 " + r.name); }
    else news("🌍🏆 " + r.icon + " " + storyFlag(lead) + " " + storyName(lead) + " wins the " + r.name.toLowerCase() + ".");
  });
}

// ---- events ----
function storyCanOpen(e) {
  var S = ensureStories();
  if (S.events[e.id]) return false;
  if (G.month < (e.from || 0)) return false;
  if (e.after && !S.flags[e.after]) return false;
  if (e.gap) {
    var st = storyRaceState(e.gap.race); if (!st || st.done) return false;
    if (storyScore(e.gap.race, e.gap.of) - storyScore(e.gap.race, e.gap.who) > e.gap.within) return false;
  }
  return true;
}
function storyOpen(e) {
  var me = storyMe(), seated = storyHasSeat(e, me);
  ensureStories().events[e.id] = { state: "open", opened: G.day, until: G.day + (e.days || 90), picks: {}, why: {} };
  news("🌍❗ " + e.icon + " " + e.name + (seated ? " — decide in ☰ → 📔 Journal → 🌍." : "."));
  if (e.hit) {
    var sc = storyScore(e.hit.race, me), inRace = storyInRace(e.hit.race, me);
    if (!inRace || sc < e.hit.lowAt) { storyFx(e.hit.low); if (e.hit.low) news("🌍 " + e.icon + " " + e.name + " hits you — " + storyFxText(e.hit.low) + "."); }
    else if (sc >= e.hit.highAt) { storyFx(e.hit.high); if (e.hit.high) news("🌍 " + e.icon + " Your strong position pays off — " + storyFxText(e.hit.high) + "."); }
  }
}

function storyCanPick(id, i) {
  var e = storyEventDef(id), s = storyEventState(id), me = storyMe();
  if (!e || !s || s.state !== "open") return { ok: false, why: "closed" };
  if (!storyHasSeat(e, me)) return { ok: false, why: "no seat" };
  if (s.picks[me] != null) return { ok: false, why: "already chosen" };
  var c = e.choices[i]; if (!c) return { ok: false, why: "no such choice" };
  if (c.cost && c.cost.inf && G.influence < c.cost.inf) return { ok: false, why: "need ◆" + c.cost.inf };
  if (c.cost && c.cost.cash && G.treasury < c.cost.cash) return { ok: false, why: "need $" + c.cost.cash + "bn" };
  return { ok: true };
}

// The answer move: you (from the Global tab) or a computer-run country (src/ai/actions.js, with its reason).
function storyPick(id, cid, i, why) {
  var e = storyEventDef(id), s = storyEventState(id), me = storyMe();
  if (!e || !s || s.state !== "open") return false;
  var c = e.choices[i]; if (!c) return false;
  if (cid === me) {
    var chk = storyCanPick(id, i); if (!chk.ok) { toast("🌍 " + chk.why); return false; }
    if (c.cost) { if (c.cost.inf) G.influence -= c.cost.inf; if (c.cost.cash) G.treasury -= c.cost.cash; }
    storyFx(c.fx);
  } else {
    if (!storyHasSeat(e, cid) || s.picks[cid] != null) return false;
    if (c.onPicked) { var pe = storyEventState(c.onPicked.event); if (pe && pe.picks[me] === c.onPicked.pick) storyFx(c.onPicked.fx, cid); }
    if (c.onAll) storyFx(c.onAll, cid);
  }
  if (c.race) for (var rid in c.race) storyAddPts(rid, cid, c.race[rid]);
  s.picks[cid] = i; if (why) s.why[cid] = why;
  news("🌍 " + e.icon + " " + (cid === me ? "You" : storyFlag(cid) + " " + storyName(cid)) + ": " + c.label + (why ? " (" + why + ")" : "") + ".");
  return true;
}

function storyResolve(e) {
  var s = storyEventState(e.id), me = storyMe(), R = e.resolve;
  s.state = "done"; s.day = G.day;
  if (!R) return;
  var pick = R.count ? R.count.pick : R.gdp.pick, yes;
  var seats = storySeats(e), chose = seats.filter(function (c) { return s.picks[c] === pick; });
  if (R.count) yes = chose.length >= R.count.min;
  else {
    var gdp = function (list) { return list.reduce(function (t, c) { return t + aiProfile(c).gdp; }, 0); };
    yes = gdp(chose) >= R.gdp.share * gdp(seats);
  }
  var o = yes ? R.yes : R.no; s.result = yes ? "yes" : "no";
  if (!o) return;
  if (o.news) news("🌍 " + e.icon + " " + o.news);
  if (o.flag) ensureStories().flags[o.flag] = G.day;
  if (o.slow) { var st = storyRaceState(o.slow.race); if (st) st.slow[o.slow.who] = { until: G.day + o.slow.months * 30, f: o.slow.f }; }
  if (o.all) storyFx(o.all);
  if (o.picked && s.picks[me] === pick) storyFx(o.picked);
}

// ---- month end ----
function tickStories(G) {
  if (!G || G.over || !window.GameData || !GameData.stories) return;
  var S = ensureStories();
  storyRacesMonth();
  if (window.storyApproachesMonth) storyApproachesMonth(); // offers and pressure from other countries (approaches.js)
  storyEvents().forEach(function (e) { if (storyCanOpen(e)) storyOpen(e); });
  if (window.aiMonth) aiMonth();
  storyEvents().forEach(function (e) { var s = S.events[e.id]; if (s && s.state === "open" && G.day >= s.until) storyResolve(e); });
  storyRacesFinish();
}

Object.assign(window, {
  ensureStories, storyRaces, storyEvents, storyRace, storyEventDef, storyRaceState, storyInRace, storyScore,
  storySeats, storyHasSeat, storySeatIds, storyEventState, storyOpenEvents, storyPickOf, storyOpenForMe, storyCount,
  storyFx, storyFxText, storyCostText, storyGainFactor, storyCanInvest, storyOpen, storyInvest, storyCanPick, storyPick, storyResolve, tickStories,
  storyMe, storyName, storyFlag,
});
