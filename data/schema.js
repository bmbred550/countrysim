// Country data schema. validateCountry(country) returns a list of problems (empty = valid).
// Checked when the game starts (src/main.js) and in the automatic tests.

export const GOVERNMENT_TYPES = ["presidential", "parliamentary", "one-party"];
export const STRUCTURES = ["federal", "unitary"];
export const SENS_KEYS = ["green", "fossil", "immigration", "trade", "agriculture", "welfare", "security", "education", "fiscal", "manufacturing"];

const isNum = (v) => typeof v === "number" && isFinite(v);
const isStr = (v) => typeof v === "string" && v.length > 0;
const isInt = (v) => Number.isInteger(v);

export function validateCountry(c) {
  const errors = [];
  const err = (path, msg) => errors.push(`${(c && c.id) || "?"}${path}: ${msg}`);
  if (!c || typeof c !== "object") return ["country: not an object"];

  if (!isStr(c.id) || !/^[a-z]{2,3}$/.test(c.id)) err(".id", "must be 2–3 lowercase letters");
  if (!isStr(c.name)) err(".name", "missing");
  if (typeof c.playable !== "boolean") err(".playable", "must be true or false");

  const g = c.government;
  if (!g || typeof g !== "object") err(".government", "missing");
  else {
    if (!GOVERNMENT_TYPES.includes(g.type)) err(".government.type", `must be one of ${GOVERNMENT_TYPES.join(", ")}`);
    if (!STRUCTURES.includes(g.structure)) err(".government.structure", `must be one of ${STRUCTURES.join(", ")}`);
    if (!g.leader || !isStr(g.leader.selection)) err(".government.leader.selection", "missing");
    else {
      if (!isNum(g.leader.electionEveryYears) || g.leader.electionEveryYears <= 0) err(".government.leader.electionEveryYears", "must be a positive number");
      if (g.leader.electionsToWin !== undefined && (!isInt(g.leader.electionsToWin) || g.leader.electionsToWin < 1)) err(".government.leader.electionsToWin", "must be a whole number ≥ 1");
    }
  }
  if (!c.legislature || !Array.isArray(c.legislature.chambers)) err(".legislature.chambers", "must be a list");
  if (!c.monetary || !isStr(c.monetary.currency) || typeof c.monetary.sovereign !== "boolean") err(".monetary", "needs currency and sovereign");
  if (c.relationBase !== undefined && (!isNum(c.relationBase) || c.relationBase < -100 || c.relationBase > 100)) err(".relationBase", "must be between −100 and 100");
  if (c.values !== undefined) {
    if (!c.values || typeof c.values !== "object") err(".values", "must be an object");
    else for (const k in c.values) if (c.values[k] !== 0 && c.values[k] !== 1) err(".values." + k, "must be 0 or 1");
  }
  if (c.invest !== undefined) {
    const v = c.invest;
    if (!v || !isNum(v.maxShare) || !isNum(v.maxGov) || !isNum(v.govNeedRel) || !isNum(v.banAt) || !isNum(v.ideoPull)) err(".invest", "needs maxShare, maxGov, govNeedRel, banAt and ideoPull");
    else if (v.maxGov > v.maxShare || v.maxShare > 100) err(".invest", "caps must satisfy maxGov ≤ maxShare ≤ 100");
  }
  if (c.national !== undefined) {
    const n = c.national;
    if (!n || !isNum(n.pop) || n.pop <= 0 || !isNum(n.gdp) || n.gdp <= 0 || !isNum(n.growth)) err(".national", "needs pop > 0, gdp > 0 and growth");
  }

  if (!Array.isArray(c.regions) || c.regions.length === 0) { err(".regions", "must be a non-empty list"); return errors; }
  const abbrs = {}, tiles = {};
  let ev = 0, hasEv = false;
  c.regions.forEach((r, i) => {
    const p = `.regions[${i}${r && r.a ? " " + r.a : ""}]`;
    if (!r || typeof r !== "object") { err(p, "not an object"); return; }
    if (!isStr(r.a)) err(p + ".a", "abbreviation missing");
    else if (abbrs[r.a]) err(p + ".a", `duplicate of regions[${abbrs[r.a]}]`);
    else abbrs[r.a] = String(i);
    if (!isStr(r.n)) err(p + ".n", "name missing");
    if (!isInt(r.x) || !isInt(r.y) || r.x < 0 || r.y < 0) err(p + ".x/.y", "tile position must be whole numbers ≥ 0");
    else {
      const k = r.x + "," + r.y;
      if (tiles[k]) err(p + ".x/.y", `same tile as ${tiles[k]}`);
      else tiles[k] = r.a;
    }
    if (!isNum(r.pop) || r.pop <= 0) err(p + ".pop", "must be a positive number");
    if (!isNum(r.ideo) || r.ideo < -100 || r.ideo > 100) err(p + ".ideo", "must be between −100 and 100");
    if (r.kind !== undefined && !isStr(r.kind)) err(p + ".kind", "must be a word such as province or Land");
    if (r.sar !== undefined && typeof r.sar !== "boolean") err(p + ".sar", "must be true or false");
    if (r.currency !== undefined && !isStr(r.currency)) err(p + ".currency", "must be a currency code");
    if (r.ev !== undefined) {
      hasEv = true;
      if (!isInt(r.ev) || r.ev < 1) err(p + ".ev", "must be a whole number ≥ 1");
      else ev += r.ev;
    }
    if (r.lean0 !== undefined && r.lean0 !== null && !isNum(r.lean0)) err(p + ".lean0", "must be a number or null");
    if (r.sens !== undefined) {
      if (typeof r.sens !== "object") err(p + ".sens", "must be an object");
      else for (const k in r.sens) {
        if (!SENS_KEYS.includes(k)) err(p + ".sens." + k, "unknown issue");
        else if (!isInt(r.sens[k]) || r.sens[k] < 0 || r.sens[k] > 3) err(p + ".sens." + k, "must be 0–3");
      }
    }
  });
  const target = g && g.leader && g.leader.winTarget;
  if (target !== undefined) {
    if (!hasEv) err(".government.leader.winTarget", "set, but no region has ev");
    else if (target !== Math.floor(ev / 2) + 1) err(".government.leader.winTarget", `is ${target}, but regions total ${ev} votes (majority ${Math.floor(ev / 2) + 1})`);
  }
  return errors;
}
