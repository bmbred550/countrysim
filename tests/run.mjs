// Runs tests/checks.js against the game in headless Chromium. Used by GitHub Actions
// (.github/workflows/test.yml); you never need to run it by hand.
//   node tests/run.mjs                  run all checks
//   UPDATE_GOLDEN=1 node tests/run.mjs  re-record tests/golden/*.json (only when a
//                                       change is meant to alter game balance)
//   UPDATE_HARDCODE=1 node tests/run.mjs re-record tests/hardcode-baseline.json (see tests/hardcode.mjs)
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { checkHardcoding } from "./hardcode.mjs";

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), ".."));
const goldenPath = (name) => join(ROOT, "tests", "golden", name + ".json");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css" };

const server = createServer(async (req, res) => {
  const path = normalize(join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (!path.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(path.endsWith("/") ? join(path, "index.html") : path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const update = process.env.UPDATE_GOLDEN === "1";
async function loadGolden(name) {
  try { return JSON.parse(await readFile(goldenPath(name), "utf8")); } catch { return null; }
}

async function gamePage(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${base}/index.html?seed=1`);
  await page.addScriptTag({ path: join(ROOT, "tests", "checks.js") });
  return { page, errors };
}

let failed = 0;
function report(ok, name, info) {
  if (!ok) failed++;
  console.log(`${ok ? "✅" : "❌"} ${name}${info ? " — " + info : ""}`);
}

const first = await gamePage(390, 844);
const names = await first.page.evaluate(() => GAME_CHECKS.CHECKS.map((c) => c.name));
const goldens = await first.page.evaluate(() => GAME_CHECKS.CHECKS.map((c) => c.golden || null));
await first.page.close();
for (let i = 0; i < names.length; i++) {
  const { page, errors } = await gamePage(390, 844);
  const golden = goldens[i] ? await loadGolden(goldens[i]) : null;
  try {
    const out = await page.evaluate(([i, golden, update]) => {
      const c = GAME_CHECKS.CHECKS[i];
      return c.run(window, update ? null : golden);
    }, [i, golden, update]);
    if (out && out.rows && update) {
      await mkdir(dirname(goldenPath(goldens[i])), { recursive: true });
      await writeFile(goldenPath(goldens[i]), JSON.stringify(out.rows, null, 1) + "\n");
      report(true, names[i], `recorded ${out.rows.length} snapshots to tests/golden/${goldens[i]}.json`);
    } else if (out && out.rows && !golden) {
      report(false, names[i], `tests/golden/${goldens[i]}.json is missing`);
    } else {
      report(errors.length === 0, names[i], errors.length ? "console errors: " + errors.slice(0, 3).join(" | ") : (out && out.info) || out);
    }
  } catch (e) {
    report(false, names[i], String(e.message || e).split("\n")[0]);
  }
  await page.close();
}

// Cache-busting: every ?v= in index.html and src/ must be the same number, or phones may mix old and new files.
{
  const { readdir } = await import("node:fs/promises");
  const files = ["index.html"];
  const walk = async (dir) => { for (const e of await readdir(join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + e.name;
    if (e.isDirectory()) await walk(rel); else if (/\.(js|html)$/.test(e.name)) files.push(rel);
  } };
  await walk("src");
  const found = {};
  for (const f of files) for (const m of (await readFile(join(ROOT, f), "utf8")).matchAll(/\?v=(\d+)/g)) (found[m[1]] = found[m[1]] || new Set()).add(f);
  const versions = Object.keys(found);
  report(versions.length === 1, "All ?v= cache numbers match", versions.length === 1 ? "v=" + versions[0] : versions.map((v) => "v=" + v + " in " + [...found[v]].join(", ")).join(" · "));
}

// Hard-coding ratchet (tests/hardcode.mjs): code may not name more countries than tests/hardcode-baseline.json.
{
  const out = await checkHardcoding(ROOT, process.env.UPDATE_HARDCODE === "1");
  report(out.ok, "No new hard-coded countries in src/", out.info);
}

// Layout: no sideways scrolling at phone portrait, phone landscape or desktop size.
for (const [w, h] of [[320, 640], [390, 844], [844, 390], [1280, 800]]) {
  const { page, errors } = await gamePage(w, h);
  await page.click("#startBtn");
  const over = await page.evaluate(() => {
    let worst = document.documentElement.scrollWidth - window.innerWidth;
    // the partner panels (China, Germany, Taiwan) hold the widest tile maps outside the main map
    for (const pid of window.partnerIds()) {
      window.diploCountry = pid; window.openScreen("diplo");
      const b = document.getElementById("sheetBody");
      worst = Math.max(worst, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
    }
    window.diploCountry = "MX"; window.closeSheet();
    // the partner maps on the Map tab, with a region sheet open
    for (const pid of window.partnerIds()) {
      window.mapView = pid; window.renderMap();
      document.querySelector('[data-tile^="' + pid.toUpperCase() + ':"]').click();
      const b = document.getElementById("sheetBody");
      worst = Math.max(worst, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
      window.closeSheet();
    }
    window.mapView = "NA"; window.renderMap();
    // invest tab lists and a region sheet with an investment preview open
    for (const pid of window.partnerIds()) {
      window.investTab = pid; window.openScreen("invest");
      let b = document.getElementById("sheetBody");
      worst = Math.max(worst, b.scrollWidth - b.clientWidth);
      const r = window.partnerRegions(pid)[0];
      window.pendingPInvest = { pid, a: r.a, channel: "gov", amt: 5, source: null };
      window.openPartnerRegion(r);
      b = document.getElementById("sheetBody");
      worst = Math.max(worst, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
      window.pendingPInvest = null; window.closeSheet();
    }
    window.investTab = "MX";
    // China mode: the start screen, the map and every China sheet, with a province sheet open
    window.closeSheet();
    document.querySelector('[data-country="cn"]').click();
    worst = Math.max(worst, document.documentElement.scrollWidth - window.innerWidth);
    document.getElementById("startBtn").click();
    for (const k of ["budget", "economy", "politics", "invest", "diplo", "menu", "help"]) {
      window.openScreen(k);
      const b = document.getElementById("sheetBody");
      worst = Math.max(worst, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
    }
    window.closeSheet(); document.querySelector('[data-cntile="HK"]').click();
    const b = document.getElementById("sheetBody");
    worst = Math.max(worst, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
    return worst;
  });
  report(over <= 0 && errors.length === 0, `No sideways overflow at ${w}×${h}`, over > 0 ? `${over}px too wide` : errors.join(" | "));
  await page.close();
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
