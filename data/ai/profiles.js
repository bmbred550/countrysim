// Computer-run countries: what each country wants (engine in src/ai/, design doc
// https://claude.ai/artifact/1XBdEUfQdixHAYkHspMNyj). Game approximations, written to stay neutral.
//
// One engine runs every country you don't play. It only chooses: for each move open to a country it adds up how
// much the move serves that country's goals, and takes the best one. Everything that makes countries different
// lives here, so tuning a country or adding a goal never needs code.
//
// tags: what a move is about. Story choices (data/stories/stories.js) carry tags; goals say how much they like each.
//   growth · trade (opens trade) · protect (closes trade) · cost (spends money) · tech · green · oil (raises
//   resource income) · confront (stands up to someone) · appease (gives way) · security · sovereignty (resists
//   outside pressure) · cooperate (joins with others).
//
// goals: shared list. like = {tag: points per weight}. Every country has growth and power by default (from its
//   government type); its own goals and their weights make it itself.
// governments: defaults by government type (the world list's types). Missing types use "default".
//   goals [[id, weight]], bold 0–1 (cautious → bold: how readily it confronts and spends), ideo (−1…+1 on
//   trade = free trade, green = green transition, liberty = civil liberties).
// countries: hand-tuned countries. Any field left out comes from its government type. friends/rivals: country ids.
//   name/flag/gdp ($tn) are used only for countries the game has no other data for yet (the world list, PR 58,
//   will supply them).

export default {
  // How the engine weighs things besides goals (points added to a move's score). ideo: × the country's ideology on
  // a tag that matches it (green, trade, protect). bold/boldCost: × (bold − 0.5) on confront / cost. toward: a
  // confront move aimed at a rival (+) or a friend (−); towardSoft: a trade/appease/cooperate move aimed at a friend
  // (+) or a rival (−). sides: standing with a friend (+) or a rival (−). relPlayer: × your relation with it / 100
  // when a move is aimed at you or stands with you. noise: ± a seeded amount, so close calls vary between games.
  engine: { ideo: 2, bold: 6, boldCost: 3, toward: 6, towardSoft: 3, sides: 5, relPlayer: 6, noise: 2 },

  goals: {
    growth: { name: "a strong economy", like: { growth: 2, trade: 1, cost: -1, protect: -1 } },
    power: { name: "staying in power", like: { growth: 1, cost: -1, sovereignty: 1, appease: -0.5, cooperate: 0.5 } },
    reunify: { name: "reunifying claimed land", like: { confront: 2, sovereignty: 2, appease: -1.5 } },
    techlead: { name: "staying the tech leader", like: { tech: 2, confront: 1, protect: 0.5 } },
    region: { name: "leading its region", like: { tech: 1, sovereignty: 1, cooperate: 0.5, confront: 0.5 } },
    sphere: { name: "keeping its sphere of influence", like: { confront: 2, security: 1, sovereignty: 1 } },
    exporter: { name: "exports", like: { trade: 2, growth: 1, protect: -2, confront: -1 } },
    nonaligned: { name: "staying non-aligned", like: { confront: -2, appease: 0.5, trade: 1, sovereignty: 1 } },
    resource: { name: "resource income", like: { oil: 2, growth: 0.5, green: -1.5 } },
    survival: { name: "its survival", like: { security: 2, cooperate: 1, confront: -0.5 } },
    green: { name: "the green transition", like: { green: 2, cooperate: 1, cost: -0.5 } },
  },

  governments: {
    default: { goals: [["growth", 3], ["power", 2]], bold: 0.4, ideo: { trade: 0.5, green: 0.3, liberty: 0.5 } },
    presidential: { goals: [["growth", 3], ["power", 2]], bold: 0.45, ideo: { trade: 0.5, green: 0.3, liberty: 1 } },
    parliamentary: { goals: [["growth", 3], ["power", 2]], bold: 0.35, ideo: { trade: 0.7, green: 0.6, liberty: 1 } },
    "one-party": { goals: [["growth", 3], ["power", 3]], bold: 0.6, ideo: { trade: 0, green: 0, liberty: -1 } },
    monarchy: { goals: [["power", 3], ["growth", 2]], bold: 0.5, ideo: { trade: 0.3, green: -0.3, liberty: -0.5 } },
    military: { goals: [["power", 3], ["growth", 2]], bold: 0.7, ideo: { trade: 0, green: -0.3, liberty: -1 } },
    theocracy: { goals: [["power", 3], ["growth", 2]], bold: 0.6, ideo: { trade: -0.3, green: -0.3, liberty: -1 } },
  },

  countries: {
    us: { gdp: 27, goals: [["techlead", 4], ["growth", 3], ["power", 2]], bold: 0.6, friends: ["jp", "kr", "gb", "de", "nl", "tw"], rivals: ["cn", "ru"] },
    cn: { goals: [["reunify", 4], ["growth", 3], ["power", 3], ["region", 2]], bold: 0.6, friends: ["ru"], rivals: ["us", "jp"] },
    tw: { goals: [["survival", 4], ["techlead", 3], ["growth", 3]], bold: 0.3, friends: ["us", "jp"], rivals: ["cn"] },
    de: { goals: [["exporter", 4], ["green", 2], ["growth", 2], ["power", 1]], bold: 0.3, friends: ["fr", "nl", "us"] },
    mx: { gdp: 1.8, goals: [["growth", 3], ["power", 2], ["exporter", 2]], bold: 0.35, friends: ["us"] },
    jp: { name: "Japan", flag: "🇯🇵", gdp: 4.1, gov: "parliamentary", goals: [["techlead", 2], ["growth", 3], ["power", 2]], bold: 0.35, friends: ["us", "tw"], rivals: ["cn"] },
    kr: { name: "South Korea", flag: "🇰🇷", gdp: 1.7, gov: "presidential", goals: [["exporter", 3], ["techlead", 3], ["growth", 2]], bold: 0.4, friends: ["us"] },
    nl: { name: "Netherlands", flag: "🇳🇱", gdp: 1.1, gov: "parliamentary", goals: [["exporter", 4], ["growth", 2], ["green", 2]], bold: 0.3, friends: ["de", "us", "gb"] },
    in: { name: "India", flag: "🇮🇳", gdp: 3.9, gov: "parliamentary", goals: [["nonaligned", 4], ["growth", 3], ["region", 2]], bold: 0.45, rivals: ["cn"] },
    ru: { name: "Russia", flag: "🇷🇺", gdp: 2.0, gov: "presidential", goals: [["sphere", 4], ["resource", 3], ["power", 3]], bold: 0.75, ideo: { trade: -0.3, green: -0.8, liberty: -1 }, friends: ["cn"], rivals: ["us", "gb"] },
    sa: { name: "Saudi Arabia", flag: "🇸🇦", gdp: 1.1, gov: "monarchy", goals: [["resource", 4], ["power", 3], ["growth", 2]], bold: 0.45, friends: ["us"] },
    gb: { name: "United Kingdom", flag: "🇬🇧", gdp: 3.6, gov: "parliamentary", goals: [["growth", 3], ["power", 2], ["green", 1]], bold: 0.5, friends: ["us", "jp", "nl"], rivals: ["ru"] },
    fr: { name: "France", flag: "🇫🇷", gdp: 3.1, gov: "presidential", goals: [["growth", 3], ["green", 2], ["power", 2]], bold: 0.45, friends: ["de"] },
    br: { name: "Brazil", flag: "🇧🇷", gdp: 2.2, gov: "presidential", goals: [["nonaligned", 3], ["growth", 3], ["resource", 1]], bold: 0.4 },
  },
};
