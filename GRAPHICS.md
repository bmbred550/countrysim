# GRAPHICS.md — President: America & Mexico

Visual notes for anyone restyling the game. There are no image files: the tile maps, banners, meters, and icons are all drawn with CSS, emoji/symbols, and inline SVG in the game's own files. To change the look, edit `styles/game.css` (and the inline SVG and HTML in `src/ui/`) — there is nothing to swap in or replace.

## Current look: "Night Atlas"

The art direction is **Night Atlas** by Cucu (painter / art director); `DESIGN.md` is the art bible and acceptance checklist, and wins where this file differs. It is being brought in slice by slice. What has shipped so far (pilot: tokens + map):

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
- **Not yet Night Atlas** (later slices, see `DESIGN.md`): the China-game and Taiwan-game maps and the Politics election map still use their own continuous colour scales; start-screen poster, drawn SVG icon set, Budget allocation bar, Economy/Congress/Journal redesign and motion.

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
- Use the Night Atlas tokens and the map-palette bins; no hard-coded one-off colours and no new continuous map gradients.
