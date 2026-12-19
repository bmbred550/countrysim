// Journal: goals and special events for each country (entries in data/journal.js, screen src/ui/journal.js).
// Classic-script style like the other systems: reads G by name and publishes its functions on window.
//
// Rules (game approximations):
// - Goals do nothing until the player pursues one (◆ cost). Then, at each month end, all its lines must hold
//   for `months` month ends in a row before its `days` run out: reward, else the fail effects.
// - Special events open at a month end when their month, conditions and flags are met (each once a game).
//   They wait in the Journal, without pausing the clock, for `days` (default 90). Unanswered, they lapse with
//   no effect. Choices can set flags that open follow-up events.
// - Nothing is applied unless the player acts, and no random numbers are used, so seeded games replay as
//   before (golden runs).
// - State lives in G.journal, created on first use, so saves made before the Journal load unchanged.

var JOURNAL_EVENT_DAYS = 90;

function journalEntries() { return (window.GameData && GameData.journal) || []; }
function journalEntry(id) { return journalEntries().filter(function (e) { return e.id === id; })[0]; }
function journalMode() { return (G && G.mode) || GameData.home; }

function ensureJournal() {
  if (!G.journal) G.journal = { goals: {}, events: {}, flags: {} };
  return G.journal;
}

function journalHasPartner(pid) {
  if (journalMode() !== GameData.home) return !!(GameData.countries && GameData.countries[pid]);
  return typeof partnerIds === "function" && partnerIds().indexOf(pid) >= 0;
}

// Entries shown in this game: right mode, and the partner they need is in the game.
function journalVisible(e) {
  return (e.mode || GameData.home) === journalMode() && (!e.req || journalHasPartner(e.req));
}

function journalMetric(m) {
  var e = G.econ || {};
  if (m.indexOf("rel_") === 0) {
    var pid = m.slice(4);
    if (journalMode() !== GameData.home) return G.rel && G.rel[pid] != null ? G.rel[pid] : 0;
    return G.partners && G.partners[pid] ? G.partners[pid].rel : 0;
  }
  if (m.indexOf("deal_") === 0) {
    var p = m.split("_"); return typeof partnerActive === "function" && partnerActive(p[1], p[2]) ? 1 : 0;
  }
  if (m.indexOf("tw_") === 0 && window.ensureTaiwan && GameData.taiwan) {
    if (m === "tw_wish") return taiwanWish();
    if (m === "tw_actual") return taiwanActual();
    if (m === "tw_claim") return taiwanPolicyId("cn") === "claim" ? 1 : 0;
    if (m.indexOf("tw_step_") === 0) return ensureTaiwan().steps[m.slice(8)] || 0;
  }
  switch (m) {
    case "net": return G.lastNet || 0;
    case "infl": return e.infl || 0;
    case "unemp": return e.unemp || 0;
    case "growth": return e.growth || 0;
    case "raw": return e.raw || 100;
    case "flow": return G.immigration || 0;
    case "hc": return G.humanCap || 0;
    case "uni": return G.edu ? G.edu.uni : 0;
    case "green": return G.greenStock || 0;
    case "approval": return G.approval || 0;
    case "mxRel": return (G.relations && G.relations[HF_PAIR]) || 0;
    case "sec": return G.budget ? G.budget.security : 0;
    case "infra": return G.budget ? G.budget.infra : 0;
    case "confidence": return G.confidence || 0;
    case "happy": return G.happy || 0;
    case "chips": return G.chips || 0;
    case "south": {
      var t = 0, n = 0; (window.MX || []).forEach(function (s) { if (["CHIS", "OAX", "GRO"].indexOf(s.a) >= 0) { t += s.share; n++; } });
      return n ? t / n : 0;
    }
    case "mxMatch": {
      if (!G.nations) return 0;
      var k = 0; (window.VALUES || []).forEach(function (v) { if (HN().values[v.id] === FN().values[v.id]) k++; });
      return k;
    }
  }
  return 0;
}

// One condition line: its current value, the target, and whether it holds now.
function journalLine(line, base) {
  var v = journalMetric(line.m), min = line.min, max = line.max;
  if (line.up != null) min = (base && base[line.m] != null ? base[line.m] : v) + line.up;
  var ok = (min == null || v >= min) && (max == null || v <= max);
  return { m: line.m, v: v, min: min, max: max, ok: ok };
}
function journalLines(e, base) { return (e.need || []).map(function (l) { return journalLine(l, base); }); }
function journalAllOk(e, base) { return journalLines(e, base).every(function (l) { return l.ok; }); }

// ---- effects ----
function journalApply(fx) {
  if (!fx) return;
  var sign = G.party === "R" ? -1 : 1; // structural lean is a Democratic margin
  if (fx.inf) G.influence = clamp(G.influence + fx.inf, 0, 24);
  if (fx.cash) G.treasury += fx.cash;
  if (fx.approval) G.approval = clamp(G.approval + fx.approval, 2, 96);
  if (fx.conf && G.privConf != null) G.privConf = clamp(G.privConf + fx.conf, 0, 100);
  if (fx.heat && G.scandalHeat != null) G.scandalHeat = clamp(G.scandalHeat + fx.heat, 0, 60);
  if (fx.griev && G.grievance != null) G.grievance = clamp(G.grievance + fx.griev, 0, 100);
  if (fx.mxRel) G.relations[HF_PAIR] = clamp(G.relations[HF_PAIR] + fx.mxRel, -100, 100);
  if (fx.green && G.greenStock != null) G.greenStock = clamp(G.greenStock + fx.green, 0, 100);
  if (fx.confidence && G.confidence != null) G.confidence = clamp(G.confidence + fx.confidence, 0, 100);
  if (fx.happy && G.happy != null) G.happy = clamp(G.happy + fx.happy, 0, 100);
  if (fx.rel) for (var pid in fx.rel) {
    if (journalMode() !== GameData.home) { if (G.rel && G.rel[pid] != null) G.rel[pid] = clamp(G.rel[pid] + fx.rel[pid], -100, 100); }
    else if (G.partners && G.partners[pid]) G.partners[pid].rel = clamp(G.partners[pid].rel + fx.rel[pid], -100, 100);
  }
  if (fx.goodwill && G.partners) for (var gid in fx.goodwill)
    if (G.partners[gid]) G.partners[gid].goodwill = clamp((G.partners[gid].goodwill || 0) + fx.goodwill[gid], -15, 15);
  if (fx.wish && window.taiwanShift) taiwanShift(fx.wish);
  if (fx.twTalks && window.taiwanReunify) taiwanReunify();
  if (fx.twTrade && window.ensureTaiwan) { var tt = ensureTaiwan(); tt.tradeAdj = clamp((tt.tradeAdj || 0) + fx.twTrade, -0.35, 0.65); ensureTaiwan(); }
  if (fx.lean && window.US) US.forEach(function (s) {
    if (fx.lean[s.a]) s.structLean = clamp(s.structLean + sign * fx.lean[s.a], -55, 60);
  });
}

// Short symbol summary of an effect block, for buttons and cards.
function journalFxText(fx) {
  if (!fx) return "";
  var out = [], n = function (x) { return (x > 0 ? "+" : "") + x; };
  if (fx.inf) out.push("◆" + n(fx.inf));
  if (fx.cash) out.push((fx.cash > 0 ? "💰+$" : "💸 $") + Math.abs(fx.cash) + "bn");
  if (fx.approval) out.push("👍" + n(fx.approval));
  if (fx.conf) out.push("🏢😊" + n(fx.conf));
  if (fx.heat) out.push("📰" + n(fx.heat));
  if (fx.griev) out.push("😠" + n(fx.griev));
  if (fx.mxRel) out.push("🇲🇽🤝" + n(fx.mxRel));
  if (fx.green) out.push("🌱" + n(fx.green));
  if (fx.confidence) out.push("⭐" + n(fx.confidence));
  if (fx.happy) out.push("😊" + n(fx.happy));
  var flag = function (pid) { var c = GameData.countries && GameData.countries[pid]; return c ? c.flag : pid.toUpperCase(); };
  if (fx.rel) for (var p in fx.rel) out.push(flag(p) + "🤝" + n(fx.rel[p]));
  if (fx.goodwill) for (var g in fx.goodwill) out.push(flag(g) + "🧭" + n(fx.goodwill[g]));
  if (fx.wish) out.push("🇹🇼💭" + n(fx.wish));
  if (fx.twTalks) out.push("🇹🇼🏛️ steps undone, no own army");
  if (fx.twTrade) out.push("🇹🇼🔗 trade with 🇨🇳 " + n(Math.round(fx.twTrade * 100)) + "%");
  if (fx.lean) out.push("🗺️ " + Object.keys(fx.lean).map(function (a) { return a + n(fx.lean[a]); }).join(" "));
  return out.join(" · ");
}

function journalCostText(c) {
  if (!c) return "";
  var out = []; if (c.inf) out.push("◆" + c.inf); if (c.cash) out.push("$" + c.cash + "bn");
  return out.join(" ");
}

// ---- goals ----
function journalGoal(id) { return ensureJournal().goals[id] || null; }

function canPursueGoal(id) {
  var e = journalEntry(id), g = journalGoal(id);
  if (!e || e.kind !== "goal" || !journalVisible(e)) return { ok: false, why: "not available" };
  if (g) return { ok: false, why: g.state === "active" ? "already pursued" : "finished" };
  if (G.influence < (e.cost || 0)) return { ok: false, why: "need ◆" + e.cost };
  return { ok: true };
}

function pursueGoal(id) {
  var chk = canPursueGoal(id);
  if (!chk.ok) { toast("📔 " + chk.why); return false; }
  var e = journalEntry(id), base = {};
  (e.need || []).forEach(function (l) { if (l.up != null) base[l.m] = journalMetric(l.m); });
  G.influence -= e.cost || 0;
  ensureJournal().goals[id] = { state: "active", until: G.day + e.days, streak: 0, base: base, start: G.day };
  news("📔 " + e.icon + " Goal: " + e.name + " · ⏳" + Math.round(e.days / 360 * 10) / 10 + "y.");
  return true;
}

// ---- events ----
function journalEvent(id) { return ensureJournal().events[id] || null; }
function journalOpenEvents() {
  var j = ensureJournal(), out = [];
  journalEntries().forEach(function (e) { var s = j.events[e.id]; if (s && s.state === "open" && journalVisible(e)) out.push(e); });
  return out;
}

function canChooseJournal(id, i) {
  var e = journalEntry(id), s = journalEvent(id);
  if (!e || !s || s.state !== "open") return { ok: false, why: "closed" };
  var c = e.choices[i]; if (!c) return { ok: false, why: "no such choice" };
  if (c.cost && c.cost.inf && G.influence < c.cost.inf) return { ok: false, why: "need ◆" + c.cost.inf };
  if (c.cost && c.cost.cash && G.treasury < c.cost.cash) return { ok: false, why: "need $" + c.cost.cash + "bn" };
  return { ok: true };
}

function chooseJournal(id, i) {
  var chk = canChooseJournal(id, i);
  if (!chk.ok) { toast("📔 " + chk.why); return false; }
  var e = journalEntry(id), s = journalEvent(id), c = e.choices[i];
  if (c.cost) { if (c.cost.inf) G.influence -= c.cost.inf; if (c.cost.cash) G.treasury -= c.cost.cash; }
  journalApply(c.fx);
  if (c.flag) ensureJournal().flags[c.flag] = G.day;
  s.state = "done"; s.pick = i; s.day = G.day;
  news("📔 " + e.icon + " " + e.name + ": " + c.label + ".");
  return true;
}

// ---- month end ----
function tickJournal(G) {
  if (!G || G.over || !GameData.journal) return;
  var j = ensureJournal();
  journalEntries().forEach(function (e) {
    if (!journalVisible(e)) return;
    if (e.kind === "goal") {
      var g = j.goals[e.id]; if (!g || g.state !== "active") return;
      g.streak = journalAllOk(e, g.base) ? g.streak + 1 : 0;
      if (g.streak >= (e.months || 1)) {
        g.state = "done"; g.day = G.day; journalApply(e.reward);
        news("📔✅ " + e.icon + " " + e.name + " — " + journalFxText(e.reward) + "."); toast("📔✅ " + e.name);
      } else if (G.day >= g.until) {
        g.state = "failed"; g.day = G.day; journalApply(e.fail);
        news("📔❌ " + e.icon + " " + e.name + " missed — " + journalFxText(e.fail) + ".");
      }
      return;
    }
    // events
    var s = j.events[e.id];
    if (s) { if (s.state === "open" && G.day >= s.until) { s.state = "lapsed"; news("📔 " + e.icon + " " + e.name + " lapsed."); } return; }
    if (G.month < (e.from || 0)) return;
    if (e.after && !j.flags[e.after]) return;
    if (!journalAllOk(e)) return;
    j.events[e.id] = { state: "open", opened: G.day, until: G.day + (e.days || JOURNAL_EVENT_DAYS) };
    news("📔❗ " + e.icon + " " + e.name + " — decide in ☰ → 📔 Journal.");
  });
  if (window.tickStories) tickStories(G); // 🌍 Global Journal + computer-run countries (src/stories/, src/ai/)
}

function registerJournal(clock) { clock.onMonth("journal", tickJournal); }

Object.assign(window, {
  ensureJournal, journalEntries, journalEntry, journalVisible, journalMetric, journalLines, journalAllOk,
  journalApply, journalFxText, journalCostText, journalGoal, canPursueGoal, pursueGoal,
  journalEvent, journalOpenEvents, canChooseJournal, chooseJournal, tickJournal, registerJournal,
});
