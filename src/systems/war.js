// War with Mexico: war score, US war weariness and posture (war panel design, PR 1).
// Invading starts a war (G.war); further invasions join it. The war ends by itself once no occupied
// (non-integrated) Mexican state is left. Peace talks and advances come in later PRs.
// No randomness here, and nothing runs while G.war is empty, so games without an invasion replay unchanged.
// Classic-script style: reads the game globals (G, MX, …) by name and publishes its functions on window.

var WAR_POSTURES = {
  offensive: { icon: "🗡️", label: "Offensive", cost: 6, score: 6, weary: 6 },
  hold: { icon: "🛡️", label: "Hold", cost: 3, score: 2, weary: 2 },
  defensive: { icon: "🏳️", label: "Defensive", cost: 1.5, score: -2, weary: 1 }
};

function atWar() { return !!(G.war && G.war.active); }

// Called by invade() after a state is occupied. Returns true when this invasion started a new war.
function startWar(s) {
  if (atWar()) {
    G.war.score = clamp(G.war.score + 4, -100, 100);
    news("⚔ " + s.n + " joins the war front. ⚔ score " + Math.round(G.war.score) + ".");
    return false;
  }
  var weary = G.war ? G.war.weariness : 0; // weariness left over from an earlier war
  G.war = { active: true, startDay: G.day, days: 0, score: 10, weariness: weary, posture: "hold", firstState: s.a };
  news("⚔ War with 🇲🇽 begins over " + s.n + ". Open ⚔ War to set posture.");
  return true;
}

// Monthly change in war score, split into labelled parts for the panel.
function warScoreParts() {
  var w = G.war, parts = [];
  if (!w) return { total: 0, parts: parts };
  var p = WAR_POSTURES[w.posture] || WAR_POSTURES.hold;
  parts.push([p.icon + " " + p.label, p.score]);
  var secMin = catById("security").min;
  parts.push(["🛡️ security " + G.budget.security + "%", clamp((G.budget.security - secMin) * 0.5, -4, 4) - 4 * crisisScale("security")]);
  var occ = occupied(), avgUnrest = occ.length ? occ.reduce(function (t, s) { return t + s.occ.unrest; }, 0) / occ.length : 0;
  parts.push(["🔥 resistance " + Math.round(avgUnrest), -avgUnrest / 25]);
  parts.push(["😠 grievance " + Math.round(G.grievance), -G.grievance / 40]);
  parts.push(["😩 weariness " + Math.round(w.weariness), -w.weariness / 30]);
  var total = parts.reduce(function (t, x) { return t + x[1]; }, 0);
  return { total: total, parts: parts };
}

function warWearinessRate() {
  var w = G.war;
  if (!atWar()) return -8;
  var p = WAR_POSTURES[w.posture] || WAR_POSTURES.hold;
  return p.weary + occupied().length * 0.5 - G.war.weariness * 0.05; // levels off: ~50 on Hold, ~100 on Offensive
}

function warMonthlyCost() {
  if (!atWar()) return 0;
  var p = WAR_POSTURES[G.war.posture] || WAR_POSTURES.hold;
  return p.cost * (1 + 0.15 * Math.max(0, occupied().length - 1));
}

// Approval drain per month and impeachment pressure from weariness.
function warApprovalDrain() { return G.war ? G.war.weariness / 40 : 0; }
function warImpeachPts() { return G.war ? G.war.weariness * 0.15 : 0; }

function setWarPosture(id) {
  if (!atWar() || !WAR_POSTURES[id]) return false;
  G.war.posture = id;
  news(WAR_POSTURES[id].icon + " War posture: " + WAR_POSTURES[id].label + ".");
  renderAll();
  if (sheetKind === "war") openWar();
  return true;
}

function endWar(reason) {
  if (!atWar()) return;
  G.war.active = false;
  G.war.endDay = G.day;
  news("🕊️ War with 🇲🇽 over — " + reason + ". 😩 weariness fades.");
}

function tickWar(G) {
  var w = G.war;
  if (!w) {
    // a save from before the war panel can hold an occupation with no war: start one quietly
    if (occupied().length) G.war = { active: true, startDay: G.day, days: 0, score: 10, weariness: 0, posture: "hold", firstState: occupied()[0].a };
    return;
  }
  if (w.active) {
    w.days++;
    if (!occupied().length) { endWar("no state held"); return; }
    var sp = warScoreParts();
    w.score = clamp(w.score + sp.total / 30, -100, 100);
    w.weariness = clamp(w.weariness + warWearinessRate() / 30, 0, 100);
    G.treasury -= warMonthlyCost() / 30;
    if (w.days % 30 === 0 && w.score < WAR_COUNTER_BELOW) {
      warCounterAttack();
      if (!occupied().length) { endWar("Mexico retook every state"); return; }
    }
  } else {
    w.weariness = clamp(w.weariness - 8 / 30, 0, 100);
    if (w.weariness <= 0) { G.war = null; return; }
  }
  G.approval = clamp(G.approval - warApprovalDrain() / 30, 2, 96);
}

// ---- advances (score ≥ 20) and Mexican counter-attacks (score < −40) ----
var WAR_ADVANCE_MIN = 20, WAR_ADVANCE_SCORE = 10, WAR_COUNTER_BELOW = -40;

function warNeighbours(s, t) { return Math.abs(s.x - t.x) <= 1 && Math.abs(s.y - t.y) <= 1 && s !== t; }

// Mexican states next to a held state that are not held yet.
function advanceTargets() {
  if (!atWar()) return [];
  var held = controlled();
  return MX.filter(function (s) { return !s.occ && held.some(function (h) { return warNeighbours(h, s); }); });
}

function advanceCost(s) {
  var c = invasionCost(s);
  return { usd: Math.round(c.usd / 2), inf: 3, score: WAR_ADVANCE_SCORE };
}

function canAdvance(s) {
  if (!atWar()) return { ok: false, why: "No war" };
  if (G.war.score < WAR_ADVANCE_MIN) return { ok: false, why: "⚔ score ≥ +" + WAR_ADVANCE_MIN + " needed" };
  if (advanceTargets().indexOf(s) < 0) return { ok: false, why: "Not next to a held state" };
  var c = advanceCost(s);
  if (G.treasury < c.usd || G.influence < c.inf) return { ok: false, why: "Need " + fmt(c.usd) + " · ◆" + c.inf };
  return { ok: true, why: "" };
}

function warAdvance(s) {
  var ok = canAdvance(s);
  if (!ok.ok) { toast(ok.why); return false; }
  var c = advanceCost(s);
  G.treasury -= c.usd; G.influence -= c.inf;
  G.war.score = clamp(G.war.score - c.score, -100, 100);
  G.approval = clamp(G.approval - 2, 2, 96);
  G.relation = clamp(G.relation - 12, -100, 100);
  G.grievance = clamp(G.grievance + 12, 0, 100);
  s.occ = { unrest: clamp(30 + Math.abs(s.ideo - G.usIdeo) * 0.18 - s.sent * 0.15, 20, 64),
    garrison: 1, civic: 0, extractHeat: 0, days: 0, integrated: false };
  s.sent = clamp(s.sent - 30, -90, 90);
  G.war.weariness = clamp(G.war.weariness + 3, 0, 100);
  news("⚔ Advance into " + s.n + " (" + fmt(c.usd) + " · ◆" + c.inf + " · ⚔−" + c.score + "). 🔥 " + Math.round(s.occ.unrest) + ".");
  G.immigration = immigrationCalc().flow; renderAll();
  if (sheetKind === "war") openWar();
  return true;
}

// Once a month while the score is below −40, Mexico liberates the held state with the highest unrest.
function warCounterAttack() {
  var occ = occupied();
  if (!occ.length) return null;
  var s = occ.slice().sort(function (a, b) { return b.occ.unrest - a.occ.unrest; })[0];
  s.occ = null; s.sent = clamp(s.sent - 10, -90, 90);
  G.war.score = clamp(G.war.score + 8, -100, 100); // the front shortens
  G.approval = clamp(G.approval - 3, 2, 96);
  G.war.weariness = clamp(G.war.weariness + 4, 0, 100);
  news("🇲🇽⚔ Counter-attack: Mexico retakes " + s.n + ". 👍▼ 😩▲.");
  return s;
}

function registerWar(clock) { clock.onDay("war", tickWar); }

Object.assign(window, { WAR_POSTURES, atWar, startWar, warScoreParts, warWearinessRate, warMonthlyCost,
  warApprovalDrain, warImpeachPts, setWarPosture, endWar, tickWar, registerWar,
  WAR_ADVANCE_MIN, warNeighbours, advanceTargets, advanceCost, canAdvance, warAdvance, warCounterAttack });
