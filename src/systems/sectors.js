// Budget sectors, shared by every engine (world plan, stage 5b). An engine describes its budget with hooks
// (src/engine/modes.js): budget() → its data block {sectors, …}, minBonus(id) → points that laws or policies
// add to a sector's minimum today, minExempt(id) → true when a sector has no minimum right now. The rules
// here are then the same for every country: a sector's minimum, which sectors are underfunded, and moving
// 1% between a sector and the reserve. A new effect such as "a law raises the Defence minimum" therefore
// works for any country whose engine reports it in minBonus.
// Classic-script style like the other systems: published on window.

// The engine whose budget is meant: the one given, else the played country's, else the classic game's.
function budgetEngine(eng) {
  if (eng) return eng;
  var cur = window.currentEngine && window.G ? currentEngine() : null;
  return cur && cur.budget ? cur : Engine.modes.get("classic");
}
function budgetSectors(eng) { return budgetEngine(eng).budget().sectors; }
function budgetSector(id, eng) { return budgetSectors(eng).filter(function (c) { return c.id === id; })[0]; }
// A sector's minimum % today: its data floor plus whatever laws or policies in force add (never below 0).
function budgetMin(id, eng) {
  eng = budgetEngine(eng);
  return Math.max(0, budgetSector(id, eng).min + (eng.minBonus ? eng.minBonus(id) || 0 : 0));
}
function budgetExempt(id, eng) { eng = budgetEngine(eng); return !!(eng.minExempt && eng.minExempt(id)); }
// Sectors below their minimum today (exempt ones left out).
function budgetUnderfunded(eng) {
  eng = budgetEngine(eng);
  return budgetSectors(eng).filter(function (c) { return G.budget[c.id] < budgetMin(c.id, eng) && !budgetExempt(c.id, eng); });
}
// Move 1% into (d > 0) or out of (d < 0) a sector, for budgets that always add up to 100 with a reserve line:
// +1 takes from the reserve first, else from the largest other line; −1 puts it in the reserve.
function budgetShift(id, d) {
  var b = G.budget;
  if (d > 0) {
    var from = b.reserve > 0 ? "reserve" : null;
    if (!from) { var best = null; Object.keys(b).forEach(function (k) { if (k !== id && k !== "reserve" && (!best || b[k] > b[best])) best = k; }); from = best; }
    if (!from || b[from] <= 0) return false;
    b[from]--; b[id]++;
  } else {
    if (b[id] <= 0) return false;
    b[id]--; b.reserve++;
  }
  return true;
}

Object.assign(window, { budgetEngine, budgetSectors, budgetSector, budgetMin, budgetExempt, budgetUnderfunded, budgetShift });
