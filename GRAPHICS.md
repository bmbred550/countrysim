# GRAPHICS.md — President: America & Mexico

Visual notes for anyone restyling the game. There are no image files: the tile maps, banners, meters, and icons are all drawn with CSS, emoji/symbols, and inline SVG in `index.html`. To change the look, edit the CSS in that file — there is nothing to swap in or replace.

## Current look

- **Dark navy + gold:** navy panels and cards, gold accents (headings, selected states, swing rings, the +Day button), HUD stat cards across the top, news ticker and hint bar, a dock of icon buttons, and call-out sheets over the map for state details, budget, politics/elections, invest, diplomacy, dossiers, news, and help. Sheets sit above the HUD, stop above the dock, and scroll internally with a pinned header.
- **Election tile map:** all 50 US states + DC as rounded-square tiles in approximate geographic positions, each labelled with abbreviation and electoral votes. Colour is the projected winner (red Republican / blue Democratic) with intensity by margin — pale for toss-ups, deep for safe states. A gold ring marks current swing/potential-swing states and must move as swing status changes; AK/HI sit bottom-left; legend underneath (Safe / Likely / Lean / Toss-up). Mexico's 32 states use the same tile style below a dashed border line; border states are marked, occupied states are striped with a ⚔ overlay, high-unrest states carry a warning marker.
- **Politics screen:** the full election map again with projected EV tally, toss-up EV, tipping-point state, sortable swing-state list, polling factor breakdown, impeachment risk meter, and defection-acceptance preview. Election results reuse the map coloured by actual winner, with closest states and flips.
- **Social values (EU5-style):** a vertical stack of wide banners, one per binary pair. Each pole sits on a purple/violet ribbon tab with a circular medallion icon; the dominant pole is lit, the weaker dimmed. Behind each row is a muted scenic CSS-gradient strip (different subtle hue per row, no external images). A thin track with a centre diamond carries a blue fill toward the dominant side, a strength pill (e.g. 0.43) at the centre, match/clash tags, and a flag marker showing the other country's position. USA/Mexico toggle at the top; tapping a banner expands effects and reform controls.
- **Budget:** sector cards (Debt, Infrastructure, Education, Social/Welfare, National Security, Energy) with allocation steppers, impact lines in symbol-first form, and a colour-coded efficiency pill (e.g. ×1.18) with the aligned/clashing values named. The Energy card carries the Develop Green Industry toggle with efficiency shown for both options.
- **Colour modes:** Political, Ideology, US Share, Economy, Sentiment. Keep each mode's scale fixed so tiles stay comparable over time, and keep abbreviations + EV legible in every mode.
- **Symbol-first UI:** icons + numbers + arrows (🗺 map, 🏛 budget, 🗳 politics/elections, 💼 invest, 🤝 diplomacy, 🛰 surveillance, 🕵 spies, ⚔ military, 📖 dossiers, 📰 news, ❓ help, ◆ influence). Green = up/good, red = down/bad, consistently; party red/blue always paired with labels, rings, or intensity so colour is never the only signal.
- **Meters:** relation, equity split, grievance, unrest, and impeachment risk are horizontal bars with marked danger zones (relation investment ban at −60, unrest revolt at 100, impeachment removal threshold); polling is a red/blue bar with the 270-EV line marked.

## Rules to keep

- Readability first: state abbreviations and EV must stay legible at 320px wide; if a style change needs smaller text, drop detail instead. The swing list exists because tiles are small on phones — keep it.
- Touch targets ≥44px where the grid allows; the map screen itself never scrolls (sheets and modals scroll internally and must never be clipped by HUD or dock).
- Colour must never be the only signal — pair it with arrows (▲▼), signs, rings, stripes, intensity, or icons, since red/blue and ideology colours can be hard to distinguish.
- Keep both parties' and both countries' presentation neutral and symmetric; no caricatures of either country, its people, migrants, or occupied populations. Military presentation stays abstract — flags, stripes, meters — never graphic.
- No external fonts or images; system font stack, emoji, and CSS gradients only, so the single file stays self-contained.
