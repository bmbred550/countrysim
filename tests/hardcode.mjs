// Hard-coding ratchet (world plan, stage 1). Counts the places in src/ that name a country in code instead of
// reading it from data, per file and per kind, and compares them with tests/hardcode-baseline.json.
// The aim is to bring these numbers down to zero as the world plan proceeds, so that a new country is a data
// file and never new code. Run by tests/run.mjs on every PR:
//   - a count above the baseline fails: read the country from data instead (GameData, tags, the government type);
//   - a count below the baseline passes and says so: lower the baseline in the same PR when you can, so the gain
//     cannot be lost later (it does not fail, so PRs running side by side do not break each other).
//   UPDATE_HARDCODE=1 node tests/run.mjs   re-records the baseline (say why in the PR if any number went up).
// Comments are not counted. data/ may name countries freely: that is where country facts belong.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const BASELINE = "tests/hardcode-baseline.json";

// Files left out on purpose. Save upgrades must name the old per-country fields to move them into the new
// shape, so naming them there is the cure, not the disease.
export const SKIP = new Set(["src/engine/save.js"]);

// What counts as hard-coding. Keep the list short and the patterns simple; each is a sign that code knows
// about one particular country.
export const KINDS = {
  // "us", "MX", 'cn'… as a string in code: a tab key, a mode check, a list of who may do something.
  code: /["'](us|mx|cn|tw|de|US|MX|CN|TW|DE)["']/g,
  // The fixed US and Mexico region lists used directly.
  pair: /\b(US|MX)(\[|\.(forEach|filter|map|reduce|some|every|find|indexOf|length|concat|slice)\b)/g,
  // Game state named after one country: G.valuesUS, G.vStrMX, G.usIdeo, G.cnProv, G.twReg, G.mexGovIdeo…
  state: /\bG\.(\w+(US|MX)|(us|mx|cn|tw|de|mex)[A-Z]\w*)\b/g,
};

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
}

async function listJs(root, dir, out) {
  for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
    const rel = dir + "/" + e.name;
    if (e.isDirectory()) await listJs(root, rel, out);
    else if (e.name.endsWith(".js")) out.push(rel);
  }
  return out;
}

export async function countHardcoding(root) {
  const files = (await listJs(root, "src", [])).sort();
  const counts = {};
  for (const f of files) {
    if (SKIP.has(f)) continue;
    const src = stripComments(await readFile(join(root, f), "utf8"));
    const row = {};
    for (const [k, re] of Object.entries(KINDS)) {
      const n = (src.match(re) || []).length;
      if (n) row[k] = n;
    }
    if (Object.keys(row).length) counts[f] = row;
  }
  return counts;
}

export function totals(counts) {
  const t = {};
  for (const k of Object.keys(KINDS)) t[k] = 0;
  for (const row of Object.values(counts)) for (const k in row) t[k] += row[k];
  return t;
}

// Returns { ok, info }. With update = true, writes the baseline and passes.
export async function checkHardcoding(root, update) {
  const now = await countHardcoding(root);
  const t = totals(now);
  const summary = Object.entries(t).map(([k, n]) => `${n} ${k}`).join(" · ");
  if (update) {
    await writeFile(join(root, BASELINE), JSON.stringify(now, null, 1) + "\n");
    return { ok: true, info: `recorded ${BASELINE}: ${summary}` };
  }
  let base;
  try { base = JSON.parse(await readFile(join(root, BASELINE), "utf8")); }
  catch { return { ok: false, info: `${BASELINE} is missing; record it with UPDATE_HARDCODE=1` }; }
  const up = [], down = [];
  for (const f of new Set([...Object.keys(now), ...Object.keys(base)])) {
    for (const k of Object.keys(KINDS)) {
      const a = (base[f] && base[f][k]) || 0, b = (now[f] && now[f][k]) || 0;
      if (b > a) up.push(`${f} ${k} ${a}→${b}`);
      else if (b < a) down.push(`${f} ${k} ${a}→${b}`);
    }
  }
  if (up.length) return { ok: false, info: `more hard-coded countries than before (read them from data instead): ${up.join(", ")}` };
  if (down.length) return { ok: true, info: `${summary} — fewer than the baseline, lower it with UPDATE_HARDCODE=1: ${down.join(", ")}` };
  return { ok: true, info: summary };
}
