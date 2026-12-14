# GRAPHICS.md — President: America & Mexico

Visual notes for anyone restyling the game. There are no image files: the tile map, meters, and icons are all drawn with CSS, emoji/symbols, and inline SVG in `index.html`. To change the look, edit the CSS in that file — there is nothing to swap in or replace.

## Current look

- **Investment-game style:** dark navy panels and cards, gold accents (headings, selected states, the +Day button), HUD stat cards across the top, a news ticker and hint bar, a dock of icon buttons, and call-out sheets over the map for state details, budget, diplomacy, dossiers, news, and help.
- **Tile map:** all 50 US states + DC as rounded-square abbreviation tiles in approximate geographic positions — red Republican / blue Democratic by the 2024 statewide winner in Political mode, gold ring on swing states (NV, WI, MI, PA, AZ, NC, GA) and on the selected tile, AK/HI bottom-left, serif display heading, legend underneath. Mexico's 32 states use the same tile style below a dashed border line so the border reads at a glance; border states are marked, occupied states are striped with a ⚔ overlay, high-unrest states carry a warning marker.
- **Colour modes:** Political, Ideology, US Share, Economy, Sentiment. Keep each mode's colour scale fixed so tiles stay comparable over time, and keep abbreviations legible in every mode.
- **Symbol-first UI:** dock and HUD use icons + numbers (🗺 map, 🏛 budget, 💼 invest, 🤝 diplomacy, 🛰 surveillance, 🕵 spies, ⚔ military, 📖 dossiers, 📰 news, ❓ help, ◆ influence). Green = up/good, red = down/bad, consistently. Values rows use ✓ match (green) / ✗ clash (red) with ★ for salience once revealed.
- **Meters:** relation, equity split, grievance, and unrest are horizontal bars with marked danger zones (relation investment ban at −60, unrest revolt at 100); ideology and values are spectrum/row displays with both countries' markers so gaps are visible.

## Rules to keep

- Readability first: state abbreviations and the key number on each tile must stay legible at 320px wide; if a style change needs smaller text, drop detail instead.
- Touch targets ≥44px where the grid allows; the map screen itself never scrolls (sheets may scroll internally).
- Colour must never be the only signal — pair it with arrows (▲▼), signs, rings, stripes, or icons, since red/blue and ideology colours can be hard to distinguish.
- Keep both countries' presentation neutral and symmetric in the dossiers and values rows; no caricatures of either country, its people, migrants, or occupied populations. Military presentation stays abstract — flags, stripes, meters — never graphic.
- No external fonts or images; system font stack and emoji only, so the single file stays self-contained.
