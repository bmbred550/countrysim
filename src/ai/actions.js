// Computer-run countries: the only bridge between the AI engine (src/ai/engine.js) and the game.
// It lists the moves a country can make and carries out the chosen one by calling the game's own functions,
// the same ones the player's buttons call. A new kind of move is added here and nowhere else in src/ai/.
//
// Moves today (Global Journal, src/stories/):
//   invest — spend on a race this month (storyInvest) or hold back.
//   answer — pick a choice in an open global event where it has a seat (storyPick).
//   approach — an offer or pressure toward you (data/ai/profiles.js `moves`, storyApproach), weighed against doing
//     nothing; only countries that have a relation with you, at most once every `every` months (staggered).
// Called once a month from the Global Journal's month end (tickStories), after new events open.

// Every country the engine may run in this game: hand-tuned countries, story seats and everyone you deal with, except yours.
function aiCountries() {
  var me = aiPlayer(), seen = {}, out = [];
  var add = function (c) { if (c && c !== me && !seen[c]) { seen[c] = 1; out.push(c); } };
  Object.keys(aiData().countries || {}).forEach(add);
  if (window.storySeatIds) storySeatIds().forEach(add);
  Object.keys((G && G.partners) || {}).forEach(add); // countries you deal with (US game: partners and contacts met)
  Object.keys((G && G.relations) || {}).forEach(function (k) { // everyone you have a relation with (pair table)
    var ab = k.split("|"); if (ab.indexOf(me) >= 0) add(ab[0] === me ? ab[1] : ab[0]);
  });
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
  if (window.storyKnows && storyKnows(cid) && aiTurnMonth(cid)) {
    var ready = aiMovesData().filter(function (m) { return storyMoveReady(cid, m); });
    if (ready.length) moves.push({ kind: "approach", options: ready });
  }
  return moves;
}

// A country weighs approaching you only every few months, each in its own month (from its id), so they don't all act at once.
function aiTurnMonth(cid) {
  var every = aiData().every || 3, h = 0;
  for (var i = 0; i < cid.length; i++) h += cid.charCodeAt(i);
  return ((G.month || 0) + h) % every === 0;
}

function aiTakeMove(cid, m) {
  if (m.kind === "invest") {
    var pick = aiChoose(cid, [{ tags: m.race.aiTags }, { tags: [] }], "inv:" + m.race.id);
    if (pick.i === 0) storyInvest(m.race.id, cid);
  } else if (m.kind === "answer") {
    var c = aiChoose(cid, m.event.choices, "ev:" + m.event.id);
    storyPick(m.event.id, cid, c.i, c.why);
  } else if (m.kind === "approach") {
    var me = aiPlayer(), lv = (aiData().levels || {})[storyLevel()] || {};
    var opts = m.options.map(function (mv) { return { tags: mv.tags, toward: me, bias: mv.kind === "offer" ? (lv.offer || 0) : (lv.pressure || 0) }; });
    opts.push({ tags: [] }); // do nothing
    var a = aiChoose(cid, opts, "ap");
    if (a.i < m.options.length) storyApproach(cid, m.options[a.i].id, a.why);
  }
}

// Month end: every computer-run country takes its moves, in a fixed order so games replay the same.
function aiMonth() {
  if (!aiOn()) return;
  aiCountries().forEach(function (cid) { aiMoves(cid).forEach(function (m) { aiTakeMove(cid, m); }); });
}

Object.assign(window, { aiCountries, aiMoves, aiTakeMove, aiMonth });
