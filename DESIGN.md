# Midnight Atlas — design bible

Painter/art director: Cucu. Engineer: Claude. Creative director: Bee.
Supersedes the Night Atlas pilot bible; the pilot tokens/map work is the
ink shell of this style.

## Idea

Ink, mineral pigment and gold leaf. A grand-strategy atlas at night:
deep ink for governing, hand-painted pigment for places and moments,
parchment postcards when the world speaks, gold only where it is precious.

Composition: **70% ink / 20% parchment+pigment / 10% gold leaf.**

Palette: ink navy `#0B132B`, mineral teal `#1B4F5E`, vermilion `#C7503A`,
plum `#4A2E4F`, parchment `#E8DCC3`, gold leaf `#C9A44A`.
Country skins shift pigment only: US navy/brass, CN vermilion/jade,
TW teal/plum, DE slate/brass, MX rust/turquoise.

Type: system serif stack for display, system sans for UI. No external
fonts, images, libraries or network calls. All art is in-repo WebP/SVG.

## Painted vs crisp

Paint identity and emotion: start poster, country cards, map backdrop,
event postcards, journal slips, values strips, budget medallions, state
header landscapes, diplomacy headers, election-night/defeat posters.
Keep crisp: HUD numbers, tile labels/EV, meters, steppers, Congress
tally, economy lines, warning badges. Emoji leave the chrome; small
symbols are gold line icons (`src/ui/icons.js`) or painted medallions.

## Assets (36 paintings + 3 SVG backdrops, ~1.9 MB total)

- `assets/countries/` start poster + US/CN/TW/DE/MX country paintings
- `assets/events/` hurricane, chip factory, strait, market crash,
  wildfire/drought, tournament, protest, breakthrough, migration
- `assets/medallions/` debt, infrastructure, education, welfare,
  security, energy, agriculture, industry, university, trades, health,
  diplomacy
- `assets/places/` coast, desert, farmland, mountains, factory city,
  megacity, election night, defeat, war room
- `assets/backdrops/` contour SVG per mode (map background layer)
- `data/art.js` manifest + keyword fallback for unmapped events
- `styles/night-atlas.css` ink shell, tokens, map bins, skins
- `styles/midnight-art.css` arthead, postcard, medallion, country-art
- `src/ui/map-palette.js` fixed colour bins; `src/ui/icons.js` line icons
- `mockups/master-board.webp` visual target (do not ship in game UI)
- `ART-AUDIT.md` where painting belongs and why

Lazy-load art per mode/screen; never block first paint on paintings.
Every painted surface needs a gradient/ink fallback if the file fails.

## Acceptance checklist

- Map bins exact: ivory toss-ups, brass swing dot, selected ring.
- Tile text legible at 320px; no horizontal scroll; sheets scroll fully.
- Gold is rare: compass, swing, selection, primary action only.
- Postcards read as light insets on dark; choices stay large touch targets.
- No mechanics, balance, data, save-format or golden-run changes.
- `prefers-reduced-motion` respected; art has empty alt (decorative).
