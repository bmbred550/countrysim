# CountrySim — where painted art belongs

Painter’s audit by Cucu, 18 Dec 2026. Companion to the Night Atlas package
and the three sample style boards (A Watercolour Atlas, B Night Atlas
Watercolour, C Travel Poster Gouache).

## Principle

Paint the **identity and emotional** surfaces; keep the **dense data**
surfaces crisp. Watercolour is for places, moments and choices. Numbers,
meters, tile labels and steppers stay clean type and line icons, or the
game stops being readable on a phone.

## Replace emoji / flat colour with painting here

| Surface | Today | Painted replacement |
|---|---|---|
| Start screen | emoji text wall | Full painted poster + country cards with landscape art |
| Country cards (US/CN/TW/DE) | flag emoji | Painted miniature map / landscape per country |
| Map background | flat navy + grid | Watercolour wash, contours, ocean/landmass silhouette behind tiles |
| Event cards (Journal) | emoji + text | Postcard header painting per event (hurricane, chip plant, strait, tournament…) |
| Journal goals | emoji pills | Mission-slip cards with small painted motif + stamp |
| Values banners | CSS gradient strips | Painted landscape strip per value pair, enamel medallions |
| Budget sectors | emoji + cards | Six sector illustrations (ledger, bridge, schoolhouse, hands, shield, turbine) |
| Education levels/policies | emoji | Painted school / workshop / university vignettes |
| State/region sheet | text traits | Header landscape by geography/industry (desert, coast, farm, factory, mountains) |
| Diplomacy partner panel | flag emoji | Painted capital/landscape header per partner |
| China policies / Taiwan steps | emoji | Seal-stamp / plum-blossom painted cards |
| Election night, victory, defeat | text/modal | Painted results poster, confetti/stamp treatment |
| Dock icons | emoji | Painted medallion background + crisp line icon on top |
| Help / legend | emoji list | Illustrated field-guide page |

## Keep crisp (do not paint over)

HUD numbers, tile abbreviations/EV, meters and bars, budget steppers,
Congress seat tally, economy chart lines, warning badges, +Day button.
Small functional symbols become the drawn SVG icon set, not paintings.

## UI changes this implies

1. Sheets gain a painted header band (~120–160px) with title overlaid;
   content scrolls below it. One shared `.arthead` component.
2. Event modal becomes a postcard: painting, postmark/stamp, choices below.
3. Start screen becomes a poster; party/stance choices become cards with art.
4. Map stays the clean centre; painting lives *behind* tiles at low
   contrast so colour bins still read.
5. Art manifest (`data/art.js`): event/sector/value/country → image file,
   with gradient fallback. Claude engineers the manifest; Cucu supplies art.
6. Asset budget: WebP, cropped headers ~1200×600, country cards ~800×600,
   total art pack target < 3 MB, lazy-loaded per mode, all in-repo.

## Styles to choose from

- **A — Watercolour Atlas** (light parchment journal). Closest to the
  Ushuaia bird postcard. Most distinctive, biggest UI change, best in daylight.
- **B — Night Atlas Watercolour** (dark ink + gold foil). Keeps current
  dark readability, adds painting to backgrounds/headers. Safest evolution.
- **C — Travel Poster Gouache** (bold flat poster). Most playful and
  readable at small sizes; sector cards shine; less “grand strategy” gravitas.
- **Hybrid B+A** (painter’s recommendation): dark Night Atlas shell for
  map/HUD, watercolour postcard art for start, events, journal and headers.

## Painter’s choice (Cucu, 18 Dec 2026)

**Midnight Atlas — ink, mineral pigment and gold leaf.**
Dark ink-navy shell for map/HUD/dock; watercolour washes and gold contour
lines behind tiles; light parchment postcard art inset for events, journal
and sheet headers; painted medallions with crisp gold line icons.
Palette: ink navy #0B132B, mineral teal #1B4F5E, vermilion #C7503A,
plum #4A2E4F, parchment #E8DCC3, gold leaf #C9A44A.
Master board: media-generation-create-one-polished-master-art-0-697c6530-e019-44e7-8bbb-00593e4142b0.webp
