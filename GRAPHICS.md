# GRAPHICS.md — President: America & Mexico

Visual notes for anyone restyling the game. There are no image files: the map, tiles, meters, and icons are all drawn with CSS, emoji/symbols, and inline SVG in `index.html`. To change the look, edit the CSS in that file — there is nothing to swap in or replace.

## Current look

- **Tile map:** the US as 6 large regions above Mexico's 32 state tiles, arranged to roughly follow real geography. Border states carry a dashed outline/marker so the immigration lever is visible at a glance.
- **Colour modes:** tiles recolour by ideology (left–right spectrum), US ownership share, economy size, or sentiment toward the US. Keep the ideology scale fixed across modes so colours stay comparable month to month.
- **Symbol-first UI:** dock and HUD use icons + numbers (🗺 map, 🏛 budget, 💼 invest, 🤝 diplomacy, 📖 dossiers, 📰 news, ❓ help, ◆ influence). Green = up/good, red = down/bad, consistently.
- **Meters:** relation, equity split, and grievance are horizontal bars with a marked danger zone (relation ban at −60); ideology is a spectrum bar with both countries' markers so the gap is visible.
- **Call-out sheets:** state details, budget, diplomacy, and dossiers open as sheets over the map rather than separate pages.

## Rules to keep

- Readability first: state names and the key number on each tile must stay legible at 320px wide; if a style change needs smaller text, drop detail instead.
- Touch targets ≥44px; the map screen itself never scrolls.
- Colour must never be the only signal — pair it with arrows (▲▼), signs, or icons, since ideology/sentiment colours can be hard to distinguish.
- Keep both countries' presentation neutral and symmetric in the dossiers; no caricatures of either country, its people, or migrants.
- No external fonts or images; system font stack and emoji only, so the single file stays self-contained.
