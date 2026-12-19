# GRAPHICS.md — President: America & Mexico

Visual notes for anyone restyling the game. There are no image files: the tile maps, banners, meters, and icons are all drawn with CSS, emoji/symbols, and inline SVG in the game's own files. To change the look, edit `styles/game.css` (and the inline SVG and HTML in `src/ui/`) — there is nothing to swap in or replace.

## Current look: "Midnight Atlas"

The art direction is **Midnight Atlas** by Cucu (painter / art director): ink, mineral pigment and gold leaf, about 70% ink, 20% parchment and pigment, 10% gold. `DESIGN.md` is the art bible and acceptance checklist and `ART-AUDIT.md` says which surfaces get paintings and which stay crisp; both win where this file differs. Paintings go on identity and emotional surfaces (start poster, country cards, event postcards, sheet header bands, medallions, election posters). HUD numbers, tile labels, meters, steppers and charts stay crisp type and line icons.

It is brought in one slice per PR (order in `DESIGN.md`/the art pack README): 1 ink shell → 2 start poster + country cards → 3 event postcards → 4 medallions + header bands → 5 icons, values strips, election posters → 6 motion. **All six slices are shipped:** 1 the ink shell (the former "Night Atlas" pilot), 2 the start poster, 3 event postcards, 4 medallions + header bands, 5 line icons + result posters and 6 motion (below the list):

- **Materials and tokens:** a situation-room map table crossed with an old diplomatic atlas: deep ink grounds, parchment headings (`--na-paper`), muted brass (`--gold`, `--na-brass`) for primary actions, selection and the swing dot, quiet borders. All colours are CSS variables in the Night Atlas block at the end of `styles/game.css`; use the tokens, never one-off colours. Display text (map title, sheet titles, section heads) uses the system serif stack `--na-serif`; UI text stays system sans with tabular numbers. No external fonts or images.
- **Country skins:** `<body data-mode="us|cn|tw">` picks the token set — 🇺🇸 ink navy + parchment + brass, 🇨🇳 charcoal + vermilion + jade, 🇹🇼 deep teal + mountain green + plum. `applySkin()` in `src/game-core.js` sets it on every game start and save load (no attribute = US). Layout is the same in every skin. Because `body` now carries `data-mode`, map-mode buttons are wired with `button[data-mode]`, never a bare `[data-mode]`.
- **Map table:** the map is the hero with no panel box around it; behind the tiles sit faint contour rings and a 44px grid drawn in CSS (per-skin tint).
- **Tiles are enamel pins:** 22% radius, dark edge, one top highlight, soft shadow. Each tile's colour comes from **fixed colour bins** in `src/ui/map-palette.js` (`naPolitical`, `naIdeology`, `naShare`, `naEcon`, `naSentiment`), never a continuous gradient, so a tile visibly steps when it crosses a threshold and colours stay comparable over time. `tileBg()` in `src/ui/hud.js` returns the bin's `--tile-a/--tile-b/--tile-ink` fragment.
  - Political (US): toss-up <2 pts **ivory**; lean 2–5, likely 5–10, strong 10–20, safe 20+ in deepening blue (Democratic) or red (Republican). Pale tiles take dark ink. Non-US tiles on the political map show ideology bins.
  - Ideology: violet (statist) / orange (market), bins at 15/35/60. Never party red/blue.
  - Share: dark slate filling with brass, bins at 1/10/25/50%.
  - Economy (development): slate-to-teal sequential, bins at 25/45/65/82 (not good/bad).
  - Sentiment: diverging rust → ivory → jade, bins at 10/30/60. No red/green rainbow.
  - **Swing** = small brass corner dot (scaled to the tile: 7px on big tiles, ~4px at 320px). **Selected** = white ring + brass ring + slight lift (no lift under `prefers-reduced-motion`). **Occupied** = diagonal stripes, **integrated** = green stripes, **Mexican border states** = dashed parchment edge.
- **Chrome:** HUD with a brass rule underneath, brass +Day and primary buttons, parchment ticker, brass-tinted hint bar, matte cards with one top highlight, serif uppercase section heads with a hairline.
- **Start poster (slice 2):** `#start.start-poster` shows Cucu's painted poster (`ART.startPoster`) under an ink veil, then a letter-spaced kicker, the serif **Country*Sim*** title (Sim in gold) and a gold rule. Country choice is three painted cards (`.country-art`, `ART.countries.us/cn/tw`): serif name, one promise line, ink fade from the left, gold border when selected; one column on phones, three from 700px. Each country's rules paragraph is folded under "Rules at a glance"; party, stance, line and Taiwan-party cards are unchanged.
- **Paintings and fallback:** WebP files live in `assets/`; `data/art.js` (`ART`, `artForEventText`, published on `window`) holds every path, relative to `index.html`. Screens set paintings as inline `background-image`/`<img>` from JS (never CSS `url()`, which would resolve from `styles/`), so they never block first paint, and the ink background colour shows if a file fails. `styles/midnight-art.css` is appended after the ink shell with its tokens prefixed `--ma-` (`--ma-ink`, `--ma-gold`, `--ma-parchment`, `--ma-serif` …), because the game's `--ink` is the text colour.
- **Event postcards (slice 3):** every text-only decision card (protests, demands, crashes, blockade…) and every open Journal event is a parchment postcard (`.postcard`, `src/ui/postcard.js`): Cucu's painting on top (`ART.events`, 4:3, capped in height on short screens), title (Journal), text, and a round postmark with country and month/year; the choices stay below on the dark sheet as full-width buttons. Painting choice: `EVENT_ART` (Journal id → key, `null` = none) for entries the keyword fallback gets wrong, otherwise `artForEventText()` on the title/text; no match = postcard without a painting. Cards with their own panels (election paths, bill introductions) keep the plain layout. Dark-shell text colours (`.mut/.gold/.up/.down`) are darkened inside postcards.
- **Medallions (slice 4):** Budget sector cards (US, China, Taiwan) and the Education levels show Cucu's painted medallion (`.medallion--sm`, `ART.medallions`) instead of the emoji, via `medalHTML(id, emoji)` in `src/ui/postcard.js` (`MEDAL_KEY`: social→welfare, infra→infrastructure, defence→security, school→education, uni→university …). Unmapped rows and a failed file show the emoji.
- **Header bands (slice 4):** state, partner-region, China-province and Taiwan-region sheets open with a painted `.arthead` band (148px, 96px on short screens) and the region name overlaid in serif. The landscape (`ART.places`: coast, desert, farmland, mountains, factory city, megacity) is read from the region's `geo` words, then `ind` (`PLACE_RULES`, first match wins); no match = no band.
- **Line icons (slice 5):** the dock (US, China, Taiwan), the ☰ Menu tiles, Save/Restart and the top-bar labels (📅 date, 💰 treasury, ◆ influence, 👍 approval, 🤝 relation) use Cucu's gold line icons from `src/ui/icons.js` (`naIcon`), through `uiIcon(key, emoji)` / `hudIcon(name, emoji)` in `src/ui/postcard.js`. Keys without an icon keep their emoji (📖 Docs, China's ⭐ Party, 🏛️/🗳️/🚧/📈 HUD labels). Emoji stay in news, events and content.
- **Result posters (slice 5):** the US election-won card and the US victory end card open with the painted election-night band; every defeat end card (US, China, Taiwan) opens with the painted defeat band (`posterHTML`). China and Taiwan victories have no poster yet.
- **Not yet Midnight Atlas** (later slices): Journal goal slips, diplomacy headers, war-room header, the China-game and Taiwan-game maps still use their own continuous colour scales; and the few emoji left in the top bar.

### Screens (layout unchanged by the pilot)

- **Layout:** HUD stat cards across the top, news ticker and hint bar, a dock of seven buttons (Map · Budget · 📈 Economy · Politics · Invest · Diplo · ☰ Menu, with Docs/News/Help and live-stat shortcuts in the menu grid), and call-out sheets over the map for state details, budget, politics/elections, invest, diplomacy, dossiers, news, and help. Sheets sit above the HUD, stop above the dock, and scroll internally with a pinned header.
- **Election tile map:** all 50 US states + DC as tiles in approximate geographic positions, each labelled with abbreviation and electoral votes; AK/HI sit bottom-left. The map page carries no legend or stat-pill block — EV projection, swing list and legends live on the Politics screen, economy numbers on Economy, treasury/private cap on Budget/Menu. Mexico's 32 states use the same tile style below a dashed border line; occupied states carry a ⚔ overlay, high-unrest states a warning marker.
- **Politics screen:** the full election map again with projected EV tally, toss-up EV, tipping-point state, sortable swing-state list, polling factor breakdown, impeachment risk meter, and defection-acceptance preview. Election results reuse the map coloured by actual winner, with closest states and flips.
- **Social values (EU5-style):** a vertical stack of wide banners, one per binary pair. Each pole sits on a purple/violet ribbon tab with a circular medallion icon; the dominant pole is lit, the weaker dimmed. Behind each row is a muted scenic CSS-gradient strip (different subtle hue per row, no external images). A thin track with a centre diamond carries a blue fill toward the dominant side, a strength pill (e.g. 0.43) at the centre, match/clash tags, and a flag marker showing the other country's position. USA/Mexico toggle at the top; tapping a banner expands effects and reform controls.
- **Economy:** 📈 headline tiles (growth, 🔥 inflation, 🏦 Fed rate, jobless, 💵 wages, ⛏️ raw index), a 36-month inflation/Fed/growth chart, a qualitative 🔥 pressure arrow and Fed stance — no inflation formula or breakdown bars shown.
- **Budget:** sector cards (Debt, Infrastructure, Education, Social/Welfare, National Security, Energy) with 1%-per-tap steppers, soft-minimum markers, 🛟 sector-reserve meters and 🚨 crisis highlighting, impact lines in symbol-first form, and a colour-coded efficiency pill (e.g. ×1.18) with the aligned/clashing values named. The Energy card carries the Develop Green Industry toggle with efficiency shown for both options.
- **Colour modes:** Political, Ideology, US Share, Economy, Sentiment (bins above). Ideology is 🟣 violet (left/statist) / 🟠 orange (right/market) everywhere; red/blue means Democrat/Republican only. Keep abbreviations + EV legible in every mode.
- **Symbol-first UI:** icons + numbers + arrows (🗺 map, 🏛 budget, 🗳 politics/elections, 💼 invest, 🤝 diplomacy, 🛰 surveillance, 🕵 spies, ⚔ military, 📖 dossiers, 📰 news, ❓ help, ◆ influence). Green = up/good, red = down/bad, consistently; party red/blue always paired with labels, rings, or intensity so colour is never the only signal.
- **Meters:** relation, equity split, grievance, unrest, and impeachment risk are horizontal bars with marked danger zones (relation investment ban at −60, unrest revolt at 100, impeachment removal threshold); polling is a red/blue bar with the 270-EV line marked.

## Rules to keep

- Readability first: state abbreviations and EV must stay legible at 320px wide; if a style change needs smaller text, drop detail instead. The swing list exists because tiles are small on phones — keep it.
- Touch targets ≥44px where the grid allows; the map screen itself never scrolls (sheets and modals scroll internally and must never be clipped by HUD or dock).
- Colour must never be the only signal — pair it with arrows (▲▼), signs, rings, stripes, intensity, or icons, since red/blue and ideology colours can be hard to distinguish.
- Keep both parties' and both countries' presentation neutral and symmetric; no caricatures of either country, its people, migrants, or occupied populations. Military presentation stays abstract — flags, stripes, meters — never graphic.
- No external fonts or images; system font stacks, emoji, CSS and inline SVG only, so the game needs nothing outside this repository.
- Use the ink-shell tokens (the `night-atlas.css` block in `styles/game.css`) and the map-palette bins; no hard-coded one-off colours and no new continuous map gradients.

## Motion (slice 6, `src/ui/motion.js`)

- **Tile flip:** on the US political map, a state whose side changes (Democratic / toss-up / Republican bin) turns over once (`.na-flipped`, 0.55s). The flip keeps its place across the clock's re-renders (negative `animation-delay`).
- **Election-night reveal:** the results map on an election card turns tiles over column by column from the east, as polls close east to west (`.na-reveal`, delay (12 − column)×55 + (row − 1)×10 ms, .45s ease-out, about 1.1s in all). A tap on the map finishes it at once (`.na-done`); the tally and buttons never wait. The Politics election map and the results map use the `naPolitical` bins.
- **HUD counts:** treasury, ◆ influence, approval (US/Taiwan) and ⭐ confidence (China) count to their new value over 0.35s; digits are tabular so the cards keep their width.
- **Reduced motion:** under `prefers-reduced-motion: reduce` all three are off (CSS and JS), as are the selected-tile lift and the sheet slide.
- Motion state is UI-only: nothing is saved and the sim never reads it.
- **Telegram toast** (Cucu's supplement): `toast()` messages are a parchment slip with a perforated edge, gold rule and vermilion ◆ stamp; `toast(msg, "warn")` gives the refusal slip (vermilion rule, ✕ stamp).

## Values strips

Each values banner shows Cucu's painted strip (`ART.values[id]`, `assets/values/`, left half = first pole, right half = second) under an ink gradient for label legibility, over the old hue gradient, which shows if the painting fails to load.

## Map table (follow-up to Cucu's art board)

- **Backdrop:** Cucu's contour SVGs (`ART.backdrops`, `assets/backdrops/`) sit behind the tile grid via `mapBackdrop(key)` on `.mapwrap` (US, China, Taiwan; partner views use their own when one exists).
- **Painted tiles:** each tile carries a colourless pigment texture (`.tile::before`, inline SVG noise, `soft-light`) over its bin colour, so the bins stay exact and text stays crisp.
- **Oceans:** "Pacific Ocean" and "Atlantic Ocean" in italic parchment serif in the empty grid cells of the US map.
- **Mexico:** in a dashed brass frame with ◇ markers and a MEXICO label (the frame is the border; the old "US–MEXICO BORDER" line is gone). On the political map Mexico's ideology tiles recede (lower saturation) so the US election reads first; every other mode shows them at full colour.
- **Top bar on phones (≤640px):** ticker and hint are one line each; president, economy, Mexico relation, immigration and dividends fold behind a ⋯ button (alerts, date, election, treasury, ◆ and approval stay visible). China and Taiwan games fold the leader/president and economy stats the same way (`hudMoreHTML`/`wireHudMore`).

## Event postcard (follow-up to Cucu's art board)

- **Journal events pop up:** when a Journal event opens it is shown once as a postcard sheet ("Event · Country" header, painting, title on the card, text, postmark, choices, "Timed event · N" footer). The clock pauses like any decision card; ✕ leaves it in the 📔 Journal until it lapses. A loaded game doesn't replay events already open.
- **Postcard cards:** text-only pop-up cards put their title on the parchment and use "Event" as the header.
- **Choices:** in every decision card and Journal event the first choice is the vermilion main action and the rest are outlined in gold (`.ma-choices`); costs and effects sit on a smaller sub-line. Cards with their own panels (bill seat arc, election paths) keep their layout but share the choice style.

## Budget sheet (follow-up to Cucu's art board)

- **Header:** "National Budget" title band (year, $40bn/mo, total allocation) in ink and mineral teal; no painting yet (the pack has no budget header art).
- **Sector rows:** a 44px painted medallion, the name, status and efficiency pill, a gold track with a brass knob (fill = share of the 35% scale, pale tick = minimum) beside the −/+ steppers (still 1% per tap), and $/mo · min. Energy's green toggle and the Education button stay on the row.
- **Folded detail:** each sector's alignment, impact, min and 🛟 reserve bars sit under "Details"; the budget-wide figures and rules under "Budget figures & rules". Folds stay open across clock re-renders. The China and Taiwan budgets use the same pieces (`maBudHead`, `maTrack`, `maFold` in `src/ui/budget.js`), with the treasury in the header band.

