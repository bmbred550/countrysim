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
//   Name, flag, GDP and government type come from the world list (data/world/countries.js); a country not in the
//   list here simply uses its government type's defaults.

export default {
  // How the engine weighs things besides goals (points added to a move's score). ideo: × the country's ideology on
  // a tag that matches it (green, trade, protect). bold/boldCost: × (bold − 0.5) on confront / cost. toward: a
  // confront move aimed at a rival (+) or a friend (−); towardSoft: a trade/appease/cooperate move aimed at a friend
  // (+) or a rival (−). sides: standing with a friend (+) or a rival (−). relPlayer: × your relation with it / 100
  // when a move is aimed at you or stands with you. noise: ± a seeded amount, so close calls vary between games.
  engine: { ideo: 2, bold: 6, boldCost: 3, toward: 6, towardSoft: 3, sides: 5, relPlayer: 6, noise: 2 },

  // Moves a computer-run country can make toward you (step 2). It considers them at most once every `every`
  // months (staggered by country), only if it has a relation with you, and each move at most once per `gap` days.
  //   kind "offer": a card in Journal → 🌍 for `days` (default 60): accept → `accept`, decline → `decline`, unanswered
  //     → lapses with no effect. kind "pressure": happens at once → `fx`.
  //   need: relMin / relMax (its relation with you), rival (you are on its rivals list), friend.
  //   Effects on you: rel (your relation with that country), mood, cash, inf, and `monthly` {cash, mood} for `months`.
  //   Each move is weighed against doing nothing, by the country's goals (tags), aimed at you (toward = you).
  // levels: the 🤖 setting in the World tab. offer / pressure = points added to those moves' scores.
  every: 3,
  levels: {
    easy: { name: "Easy", icon: "🕊️", offer: 3, pressure: -4 },
    normal: { name: "Normal", icon: "⚖️", offer: 0, pressure: 0 },
    hard: { name: "Hard", icon: "🔥", offer: -2, pressure: 3 },
  },
  moves: [
    { id: "trade", kind: "offer", icon: "📦", name: "Trade offer", tags: ["trade", "growth", "cooperate"], need: { relMin: 15 }, gap: 540,
      text: "offers you a trade agreement.", accept: { rel: 6, monthly: { cash: 1 }, months: 12 }, decline: { rel: -3 } },
    { id: "tech", kind: "offer", icon: "🔬", name: "Technology partnership", tags: ["tech", "cooperate"], need: { relMin: 30 }, gap: 720,
      text: "proposes a technology partnership.", accept: { rel: 5, inf: 1, monthly: { cash: 0.5 }, months: 12 }, decline: { rel: -2 } },
    { id: "warning", kind: "pressure", icon: "⚠️", name: "Public warning", tags: ["confront", "sovereignty"], need: { relMax: -15, rival: true }, gap: 360,
      text: "warns you publicly.", fx: { rel: -2, mood: -1 } },
    { id: "tariffs", kind: "pressure", icon: "🧾", name: "Tariffs on your goods", tags: ["protect", "confront"], need: { relMax: -30 }, gap: 540,
      text: "puts tariffs on your goods for 6 months.", fx: { rel: -4 }, monthly: { cash: -1 }, months: 6 },
    { id: "sanctions", kind: "pressure", icon: "🚫", name: "Sanctions", tags: ["confront", "security", "sovereignty"], need: { relMax: -55 }, gap: 720,
      text: "imposes sanctions on you for 6 months.", fx: { rel: -6, mood: -1 }, monthly: { cash: -1.5, mood: -0.3 }, months: 6 },
  ],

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
    us: { goals: [["techlead", 4], ["growth", 3], ["power", 2]], bold: 0.6, friends: ["jp", "kr", "gb", "de", "nl", "tw"], rivals: ["cn", "ru"] },
    cn: { goals: [["reunify", 4], ["growth", 3], ["power", 3], ["region", 2]], bold: 0.6, friends: ["ru"], rivals: ["us", "jp"] },
    tw: { goals: [["survival", 4], ["techlead", 3], ["growth", 3]], bold: 0.3, friends: ["us", "jp"], rivals: ["cn"] },
    de: { goals: [["exporter", 4], ["green", 2], ["growth", 2], ["power", 1]], bold: 0.3, friends: ["fr", "nl", "us"] },
    mx: { goals: [["growth", 3], ["power", 2], ["exporter", 2]], bold: 0.35, friends: ["us"] },
    jp: { goals: [["techlead", 2], ["growth", 3], ["power", 2]], bold: 0.35, friends: ["us", "tw"], rivals: ["cn"] },
    kr: { goals: [["exporter", 3], ["techlead", 3], ["growth", 2]], bold: 0.4, friends: ["us"] },
    nl: { goals: [["exporter", 4], ["growth", 2], ["green", 2]], bold: 0.3, friends: ["de", "us", "gb"] },
    in: { goals: [["nonaligned", 4], ["growth", 3], ["region", 2]], bold: 0.45, rivals: ["cn"] },
    ru: { goals: [["sphere", 4], ["resource", 3], ["power", 3]], bold: 0.75, ideo: { trade: -0.3, green: -0.8, liberty: -1 }, friends: ["cn"], rivals: ["us", "gb"] },
    sa: { goals: [["resource", 4], ["power", 3], ["growth", 2]], bold: 0.45, friends: ["us"] },
    gb: { goals: [["growth", 3], ["power", 2], ["green", 1]], bold: 0.5, friends: ["us", "jp", "nl"], rivals: ["ru"] },
    fr: { goals: [["growth", 3], ["green", 2], ["power", 2]], bold: 0.45, friends: ["de"] },
    br: { goals: [["nonaligned", 3], ["growth", 3], ["resource", 1]], bold: 0.4 },
  },
};
