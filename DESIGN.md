# DESIGN.md — CountrySim “Night Atlas”

Art direction by Cucu (painter). Implementation by Claude (engineer).
Bee is creative director and final judge.

## The idea

A situation-room map table mixed with an old diplomatic atlas: deep ink,
parchment labels, muted brass, contour lines, seals and stamps. Dark and
phone-readable, but tactile — not a navy admin dashboard with emoji.

Keep: tile maps, symbol-first UI, EU5-style values banners, call-out sheets,
green-up/red-down, ideology violet/orange, party red/blue.
Change: materials, hierarchy, map colour system, country identity, icon style.

## Rules

1. **Gold means one thing at a time.** Brass is for primary actions, selection
   and the swing dot. Headings are parchment; borders are quiet.
2. **Fixed colour bins, never continuous gradients** on maps. A tile steps
   visibly when it crosses a threshold; colours stay comparable over time.
3. **Toss-ups are ivory**, not pale red/blue. Undecided must read instantly.
4. **Colour is never the only signal.** Swing dot, selected ring, stripes,
   arrows and labels stay.
5. **Each playable country has a skin**, same layout:
   - 🇺🇸 US — ink navy, parchment, muted brass, contour rings, faint stars
   - 🇨🇳 China — charcoal, vermilion seal accent, jade secondary, rice-paper labels
   - 🇹🇼 Taiwan — deep teal, mountain green, plum-blossom pink, circuit traces
   Motifs are abstract. No caricatures of any country or its people.
6. **Emoji are content, not chrome.** Dock/HUD/menu use the drawn SVG icon
   set (`src/ui/icons.js`); emoji stay in news, events and labels.
7. **No external fonts or images.** System serif for display
   (`"Iowan Old Style", Palatino, Georgia, serif`), system sans for UI,
   tabular numbers, inline SVG/CSS art only.
8. **Readability first.** Tile abbreviations legible at 320px; touch targets
   ≥44px where the grid allows; map screen never scrolls; sheets scroll
   internally and are never clipped; respect `prefers-reduced-motion`.

## Tokens

Defined in `styles/night-atlas.css` as CSS variables, selected by
`<body data-mode="us|cn|tw">`. Claude must use tokens, never hard-coded
one-off colours. Key values:

| Token | US | China | Taiwan |
|---|---|---|---|
| `--bg` | `#07101e` | `#100d10` | `#06151a` |
| `--panel` | `#101d31` | `#1d1618` | `#0d242b` |
| `--ink` | `#eef2f8` | `#f4ece2` | `#edf6f4` |
| `--gold` (brass) | `#c9a45c` | `#d8b36a` | `#d9b36c` |
| `--na-accent` | `#7fb0e0` | `#c8452c` | `#35b6a5` |
| `--na-accent-2` | `#b8452f` | `#4fae94` | `#e58aa5` |
| `--na-paper` | `#f2e6c9` (all modes) | | |

Radius 12px cards / 22% tiles. Shadows soft and low. Matte surfaces:
one top highlight, no glossy candy gradients.

## Map palette (bins)

Implemented in `src/ui/map-palette.js`; `tileBg()` returns its style fragment.

- **Political** (margin pts): toss-up <2 ivory `#e8dcc0`; lean 2–5, likely
  5–10, strong 10–20, safe 20+ in deepening blue `#b9d2ea → #1d4478` or
  red `#eec0b4 → #6f241d`. Pale tiles take dark ink text.
- **Ideology**: violet `#cfc4e4 → #452470` (statist) / orange
  `#eed9b8 → #733c0a` (market), bins at 15/35/60.
- **Share**: slate `#2a3c58` filling with brass to `#d9b36c`, bins 1/10/25/50%.
- **Development**: parchment-teal sequential `#3a4658 → #7cc79a`.
- **Sentiment**: diverging rust `#9c4a2c` → ivory → jade `#3f8a5c`.
  No red/green rainbow.

Tiles are enamel pins: 22% radius, dark edge, top highlight, soft shadow.
Swing = small brass corner dot. Selected = white ring + brass ring + lift.
Occupied = diagonal stripes. Border states = dashed parchment edge.

## Screens

- **Start** is an atlas poster: big serif CountrySim title, brass rule,
  three country cards each with a miniature tile map generated from region
  coordinates, one line of promise per country, no emoji paragraph.
- **Map** fills the screen, no panel box. Contour/grid backdrop behind
  tiles (`assets/backdrop-*.svg` at low opacity, or the CSS equivalent
  already in `night-atlas.css`).
- **Budget** gains a stacked 100% allocation bar (`.na-allocbar`) above the
  sector cards; sector colours: debt slate, infrastructure ochre, education
  blue, social rose, security moss, energy brass, reserve dark slate.
- **Economy** chart: area fill, election/Fed markers, sparklines in tiles.
- **Congress**: hemicycle of seat dots (firm/leaning/undecided by fill/ring)
  with the tappable seat list below for phone accuracy.
- **Journal/events**: dossier slips, date stamp, red decision stamp, simple
  SVG header motif per event type (waves, circuit, strait).
- **Values banners**: keep the EU5 structure; ribbons in serif, medallions
  enamel, scenic strips become abstract landscape silhouettes.

## Motion

Tile flip on winner change (`.na-flipped`), election-night state-by-state
reveal, HUD number count transitions, toast as telegram slip. All optional
under `prefers-reduced-motion`.

## Acceptance checklist (every visual PR)

- [ ] No mechanics, balance, data or golden-run changes
- [ ] Before/after screenshots, same seed/state: 390×844, 320px, landscape, desktop
- [ ] Tile abbreviations + EV legible at 320px; no horizontal overflow
- [ ] Every screen opens; sheets scroll to last control; nothing clipped
- [ ] Tests pass; every `?v=` bumped together
- [ ] `DESIGN.md` / `GRAPHICS.md` updated with what shipped
