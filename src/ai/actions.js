// Computer-run countries: the only bridge between the AI engine (src/ai/engine.js) and the game.
// It lists the moves a country can make and carries out the chosen one by calling the game's own functions,
// the same ones the player's buttons call. A new kind of move is added here and nowhere else in src/ai/.
//
// Moves today (Global Journal, src/stories/stories.js):
//   invest — spend on a race this month (storyInvest) or hold back.
//   answer — pick a choice in an open global event where it has a seat (storyPick).
// Called once a month from the Global Journal's month end (tickStories), after new events open.

// Every country the engine may run in this game: hand-tuned countries and all story seats, except yours.
function aiCountries() {
  var me = aiPlayer(), seen = {}, out = [];
  var add = function (c) { if (c && c !== me && !seen[c]) { seen[c] = 1; out.push(c); } };
  Object.keys(aiData().countries || {}).forEach(add);
  if (window.storySeatIds) storySeatIds().forEach(add);
  return out.sort();
}

function aiMoves(cid) {
  var moves = [];
  if (!window.ensureStories) return moves;
  storyRaces().forEach(function (r) {
    if (storyInRace(r.id, cid) && !storyRaceState(r.id).done) moves.push({ kind: "invest", race: r });
  });
  storyOpenEvents().forEach(function (e) {
    if (storyHasSeat(e, cid) && storyPickOf(e.id, cid) == null) moves.push({ kind: "answer", event: e });
  });
  return moves;
}

function aiTakeMove(cid, m) {
  if (m.kind === "invest") {
    var pick = aiChoose(cid, [{ tags: m.race.aiTags }, { tags: [] }], "inv:" + m.race.id);
    if (pick.i === 0) storyInvest(m.race.id, cid);
  } else if (m.kind === "answer") {
    var c = aiChoose(cid, m.event.choices, "ev:" + m.event.id);
    storyPick(m.event.id, cid, c.i, c.why);
  }
}

// Month end: every computer-run country takes its moves, in a fixed order so games replay the same.
function aiMonth() {
  if (!aiOn()) return;
  aiCountries().forEach(function (cid) { aiMoves(cid).forEach(function (m) { aiTakeMove(cid, m); }); });
}

Object.assign(window, { aiCountries, aiMoves, aiTakeMove, aiMonth });
