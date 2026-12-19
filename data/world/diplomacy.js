// Diplomacy with countries that have no detailed file yet (world plan, stage 3): every country in the world list
// (data/world/countries.js) can be met in Diplo. Read by src/systems/partners.js. Game approximations.
//
// Starting relation (baseline) of such a country with the player's country, before any summit goodwill:
//   base + bloc points for each bloc both belong to + neighbour points if they share a land border
//   + same-system points when both governments are in the same family, or minus them when the families differ
//   (transitional governments count neither way). Clamped to −80 … +85 like the detailed partners.
// Everything is measured from the player's own country, so it works the same whichever country is played.
export default {
  base: 4,
  blocs: { nato: 10, eu: 6, g7: 6, brics: 6, asean: 6, mercosur: 6, au: 4, arab: 4, g20: 2, opec: 2 },
  neighbour: 6,
  sameSystem: 6,
  // Government families: elected governments, single-party rule, ruling monarchs, military rule, clerical rule.
  families: { presidential: "elected", parliamentary: "elected", "one-party": "party", monarchy: "crown", military: "army", theocracy: "clergy" },
  // How much trade deals and tariffs with the country move the player's economy: gdp ÷ tradeScale, between
  // tradeMin and 1 (a $7tn economy counts like China's 1; detailed files set their own tradeWeight).
  tradeScale: 7,
  tradeMin: 0.01,
};
