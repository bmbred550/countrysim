// Global Journal: world stories that touch many countries at once (rules in src/stories/stories.js, screen in
// src/stories/ui.js, design doc https://claude.ai/artifact/1XBdEUfQdixHAYkHspMNyj). Game approximations and
// invented scenarios, written to stay neutral between countries.
//
// The same stories run in every game. Whoever you play takes that country's seat; every other seat is a
// computer-run country (src/ai/), choosing from the tags on each choice and its goals in data/ai/profiles.js.
//
// races: a score 0–100 per seat. Each month every score falls by `decay` (the field moves on); a computer-run seat
//   that decides to invest gains `aiPts`. You invest with the 📈 button (`invest`: cost, pts, once per `gap` days).
//   link: {country: metric} — when you play that country, its score also moves toward that metric (Taiwan's
//   chip industry). First to `finish` wins `reward` (applied if it is you).
// events: open at a month end once the game month is ≥ `from`, the `after` flag is set and `gap` holds (a race
//   score within `within` points of another's). Seats: a list of countries, or {race: id} for that race's seats.
//   Computer seats choose when it opens; you have `days` (default 90). Unanswered = you sit it out.
//   choice: label · tags (for computer players) · toward (the country it is aimed at) · sides (the country it
//     stands with) · cost {cash, inf} (yours) · fx (yours when you pick it) · race {id: pts} (the chooser's score).
//   hit (crises): applied to you when the event opens, by your score in hit.race: low (below lowAt) / high (≥ highAt).
//   resolve (at close, using everyone's picks):
//     count: {pick, min} — at least `min` seats picked choice `pick` → `yes`, else `no`.
//     gdp: {pick, share} — the seats that picked `pick` hold at least `share` of the seats' GDP → `yes`, else `no`.
//     outcome: news · flag (opens follow-ups) · slow {race, who, months, f} (that seat's gains × f) ·
//       all (fx for you whatever you chose) · picked (fx for you if you picked resolve's `pick`).
//   after-pick effects on you from another country's choice: onPicked {event, pick, fx} (you, if you picked that
//   in that event) and onAll (fx for you).
// Your fx keys: cash ($bn) · inf ◆ · mood (👍 approval, or ⭐ Party confidence in a China game) · rel {country: pts} ·
//   relChooser (your relation with the country that chose) · relFriends / relRivals (with your country's friends /
//   rivals in data/ai/profiles.js).

export default {
  races: [
    { id: "chips", icon: "💾", name: "Semiconductor race",
      text: "Who makes the most advanced chips? The leader gains a lasting edge in growth and influence.",
      seats: { tw: 70, kr: 55, us: 50, cn: 35, jp: 30 },
      finish: 100, decay: 0.2, aiPts: 0.6, aiTags: ["tech", "cost", "sovereignty"],
      invest: { cost: { inf: 1, cash: 10 }, pts: 4, gap: 90 },
      link: { tw: "chips" },
      reward: { inf: 3, mood: 4 } },
  ],

  events: [
    { id: "gl_fabs", icon: "🏭", name: "Fab subsidy race", from: 6, seats: { race: "chips" },
      text: "Chip makers compete to pay for new factories. Stay out and others pull ahead.",
      choices: [
        { label: "🏭 Subsidise new plants", tags: ["tech", "cost", "sovereignty"], cost: { cash: 15 }, race: { chips: 6 } },
        { label: "🙅 Stay out", tags: [] }] },

    { id: "gl_controls", icon: "🚫", name: "Export controls on chip machines", from: 18,
      gap: { race: "chips", who: "cn", of: "us", within: 15 },
      seats: ["us", "nl", "jp"],
      text: "China is catching up. The US asks the countries that build chip-making machines to stop selling them to China. Controls bite only if at least two of the three join.",
      choices: [
        { label: "🚫 Join the controls", tags: ["confront", "security", "tech", "protect"], toward: "cn", sides: "us", fx: { rel: { cn: -8 } } },
        { label: "🤝 Keep selling", tags: ["trade", "growth", "appease"], toward: "cn", fx: { rel: { cn: 3 } } }],
      resolve: { count: { pick: 0, min: 2 },
        yes: { news: "Chip-machine controls take hold — China's chip gains are halved for 3 years.", flag: "chip_controls",
          slow: { race: "chips", who: "cn", months: 36, f: 0.5 } },
        no: { news: "Too few countries joined — the chip-machine controls fizzle." } } },

    { id: "gl_answer", icon: "⛏️", name: "China answers the controls", after: "chip_controls", seats: ["cn"],
      text: "Beijing weighs its answer to the chip-machine controls.",
      choices: [
        { label: "⛏️ Ban rare-earth exports", tags: ["confront", "sovereignty", "protect"], toward: "us",
          onPicked: { event: "gl_controls", pick: 0, fx: { cash: -8, mood: -1 } }, onAll: { cash: -2 } },
        { label: "🔬 Home-grown chip push", tags: ["tech", "cost", "sovereignty"], cost: { cash: 20 }, race: { chips: 10 } },
        { label: "🕊️ Quiet talks", tags: ["appease", "trade", "cooperate"], toward: "us", fx: { rel: { us: 5 } } }] },

    { id: "gl_climate", icon: "🌍", name: "Climate accord", from: 24,
      seats: ["us", "cn", "de", "jp", "in", "gb", "fr", "br", "ru", "sa", "kr", "mx"],
      text: "A summit drafts a climate accord. It works only if countries holding at least 40% of the summit's economy sign.",
      choices: [
        { label: "✍️ Sign", tags: ["green", "cooperate", "cost"], cost: { cash: 10 } },
        { label: "🙅 Stay out", tags: ["oil"] }],
      resolve: { gdp: { pick: 0, share: 0.4 },
        yes: { news: "The climate accord enters into force.", flag: "climate_accord", picked: { mood: 2, inf: 1 } },
        no: { news: "Too few big economies signed — the climate accord fails." } } },

    { id: "gl_shortage", icon: "💾", name: "World chip shortage", from: 30, seats: { race: "chips" },
      text: "Carmakers and phone makers everywhere run short of chips. Countries with weak chip industries feel it most.",
      hit: { race: "chips", lowAt: 50, low: { mood: -2 }, highAt: 80, high: { inf: 2 } },
      choices: [
        { label: "🤝 Allies first", tags: ["cooperate", "security"], fx: { relFriends: 5, relRivals: -3 } },
        { label: "💰 Highest bidder", tags: ["growth", "trade"], fx: { cash: 5, relFriends: -4 } },
        { label: "🏭 Build home plants", tags: ["tech", "cost", "sovereignty"], cost: { cash: 10 }, race: { chips: 4 } }] },

    { id: "gl_oil", icon: "🛢️", name: "Oil shock", from: 42, seats: ["sa", "ru", "us", "br"],
      text: "A supply scare sends oil prices soaring. If at least two big producers hold back, prices stay high for everyone.",
      choices: [
        { label: "🛢️ Pump more", tags: ["trade", "cooperate", "appease"], fx: { mood: 1 } },
        { label: "✋ Hold back", tags: ["oil", "sovereignty"], fx: { cash: 8 } }],
      resolve: { count: { pick: 1, min: 2 },
        yes: { news: "Producers hold back — oil stays expensive worldwide.", all: { mood: -2, cash: -3 } },
        no: { news: "Producers pump more — the oil shock fades.", all: { mood: -1 } } } },
  ],
};
