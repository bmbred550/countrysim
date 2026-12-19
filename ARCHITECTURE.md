# Architecture

How the game is put together after the modular restructure (steps 1–12), and how to extend it.
Rules for editing are in `AGENTS.md`; this file explains the shape.

## Boot order

1. `index.html` loads `styles/game.css` and the module `src/main.js`.
2. `src/main.js`:
   - builds `window.Engine` = `{ rng, seedFromUrl, save, bus, clock }` from `src/engine/`;
   - loads the world list `data/world/countries.js` and `data/countries/*.js`, checks them with `data/schema.js`
     (`validateWorld`, `validateCountry`), copies each country file's national totals from the world list, and publishes
     `window.GameData` (`countries`, `home`, `foreign`, `partners`, `world`). Any problem shows a red error page and stops;
   - builds the player's government rules (`Engine.gov = createGovernment(countries.us)`);
   - registers the world tiers on the clock (`registerTiers`);
   - imports every file in `src/systems/` and `src/ui/` (they publish their functions on `window`);
   - injects the classic script `src/game-core.js`, which builds `US`/`MX` from the data, defines `G`,
     `freshGame()` and `tickDay()`, and wires the start screen.
3. The player presses Start (or Continue, which loads `countrysim.save`).

## One game day

`tickDay()` in `src/game-core.js` runs the original daily logic, which calls the systems in
`src/systems/` in their original order. At the end it calls `Engine.clock.endOfDay(G)`:

- every `clock.onDay(name, fn)` system runs;
- on each 30th day every `clock.onMonth(name, fn)` system runs (today: `world`), then the bus emits `month`;
- the bus emits `day`.

Then, at month end with no event pending, the game autosaves.

A year is 360 days (12 × 30). Game length, election cycle and votes needed come from `Engine.gov`.

## File map

| Place | What it holds | Style |
|---|---|---|
| `src/engine/` | RNG, save format, event bus, clock | ES modules, no DOM |
| `data/countries/` | Countries with every region: playable (US) and partners (Mexico, China, Germany, Taiwan) | Plain data objects |
| `data/journal.js` | Journal goals and special events per country (rules in `src/systems/journal.js`) | Plain data objects |
| `data/world/diplomacy.js` | Starting relations and trade weight for contacts (countries without a detailed file) | Plain data objects |
| `data/world/countries.js` | The world list: all 197 countries (national numbers, government type, land borders) and blocs | Plain data objects |
| `data/ai/profiles.js` | What each computer-run country wants: shared goals, defaults by government type, hand-tuned countries | Plain data objects |
| `src/ai/` | Computer-run countries: `engine.js` scores and chooses, `actions.js` is the only bridge to the game (calls the player's own functions) | Classic style, deterministic, `?ai=0` switches it off |
| `data/stories/stories.js` | Global Journal: races and world events seen by every country | Plain data objects |
| `src/stories/` | Global Journal rules (`stories.js`, month end from `tickJournal`), other countries' offers and pressure toward you (`approaches.js`) and the 🌍 Journal tab (`ui.js`) | Classic style, no random numbers |
| `data/schema.js` | `validateCountry` | ES module |
| `src/gov/` | Government types → rules | ES modules |
| `src/sim/tiers.js` | World update (big economies and partners monthly, the rest quarterly) | ES module, deterministic |
| `src/systems/` | Game rules, one file per system (`war.js` runs on the clock as `onDay("war")`) | Classic style, globals on `window` |
| `src/ui/` | HUD, map, sheets, one file per screen | Classic style, globals on `window` |
| `src/game-core.js` | State, data adapter, daily turn, save wiring, start-up | Classic script |
| `tests/` | Checks, runner, golden runs | Node + Playwright, or any browser at `/tests/` |
| `legacy/index.html` | Frozen single-file original | Never edit |

"Classic style" means the file reads and writes shared globals (`G`, `US`, `MX`, `rnd`…) by name and
ends with `Object.assign(window, { ... })`. That kept every move a verbatim copy. New code may use
ES-module style when it does not need those globals.

## How to add things

**A game system** (a new rule, e.g. education):
1. Create `src/systems/education.js`. Put its state in `G` (add the default in `freshGame()`).
2. Either call it from `tickDay()` or, better for new systems, register it on the clock:
   `Engine.clock.onDay("education", (G) => ...)` or `onMonth(...)`.
3. Import it in `src/main.js` with the current `?v=N`, and bump every `?v=` by one.
4. If old saves lack the new state, bump `SAVE_VERSION` and add `UPGRADES[old]` in `src/engine/save.js`. Per-country state goes in `G.nations[id]`; anything between two countries goes in `G.relations[pairKey(a,b)]` (the key sorts the two ids, so `us|mx` and `mx|us` are the same).
5. Add a check to `tests/checks.js`. If the system changes balance on purpose, re-record the golden runs
   (`UPDATE_GOLDEN=1 node tests/run.mjs`) and say so in the PR.

**A screen**: create `src/ui/<name>.js` that builds HTML from state, import it in `src/main.js`,
add its dock or menu entry, and make sure the "every screen opens" and overflow checks still pass.

**A country**: every country is already in the world list `data/world/countries.js` (national numbers, borders, blocs). For more detail add `data/countries/<id>.js` in the same shape as `us.js`/`mx.js`, list it in
`countries` in `src/main.js`, and let `validateCountry` tell you what is missing. Its
`government.type` must be implemented in `src/gov/` (only `presidential` is today). The core still
assumes the pair US (home) and Mexico (foreign); a third playable country needs the adapter in
`src/game-core.js` generalised first.

## Known limits

The world plan (https://claude.ai/artifact/TiEBaoF63Geza5kjgrcC1d) removes these step by step so that any of ~195
countries can be played from data. `tests/hardcode.mjs` tracks the remaining hard-coded countries in `src/` and
stops the number from growing; the check "Every playable country on the start screen plays a full game" plays each
start-screen country for a whole game.

- `parliamentary` governments throw "not implemented yet". `one-party` drives China mode (`src/systems/china.js`, `G.mode === "cn"`), which runs its own day and screens beside the US game rather than through the US adapter.
- The world tier runs and is saved but is not shown on screen.
- China, Germany and Taiwan (`data/countries/cn.js`, `de.js`, `tw.js`) are partners, listed in `GameData.partners`; their
  national totals feed the world tier. `src/systems/partners.js` keeps `G.partners` (relation, deals, tariffs,
  retaliation) and feeds `partnerFx()` into the economy, state lean, human capital, green stock and security.
  Every effect is zero when the player has not acted, so seeded games replay unchanged. The Diplo sheet has a country row (Mexico, China, Germany, Taiwan);
  `src/ui/partners.js` draws the partner panels and region sheets. The Map tab has a switcher
  (`mapView`: "NA" for US+Mexico, or a partner id). Partner regions are live objects in `PR.cn` / `PR.de`
  (like `MX`), saved as `PR` beside `US`/`MX`; each has a stance (`ideo`) and sentiment (`sent`).
- Congress (`src/systems/congress.js`, bills in `data/laws.js`, state in `G.congress`) runs on `clock.onDay("congress")`; laws reach other systems only through `lawFx()`, read in economy, budget (`effShare`), immigration, influence, impeachment, investment (`privConfTarget`) and the core revenue/human-capital lines.
- The module version needs GitHub Pages or a local web server; `legacy/index.html` opens from disk.

## Roadmap

Next features, in order: education → innovation → research centres → legislative powers → unrest →
Germany prototype (parliamentary) → China prototype (one-party) → world data.
