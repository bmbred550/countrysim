// Playing as China: the numbers for China mode (game approximations, not real statistics).
// Rules live in src/systems/china.js, screens in src/ui/china.js. The regions come from data/countries/cn.js.
//
// In China mode the player leads the Communist Party of China. There are no elections: the Party Congress
// meets every 5 years (Year 5 and Year 10) and re-confirms the leader when ⭐ Party confidence is at least
// government.leader.confidenceNeeded in cn.js (50). Confidence follows growth, the people's 😊 happiness and stability. Losing it at a
// Congress, or letting it fall to `removeAt` after a warning, ends the game.
export default {
  // Starting lines (pick one before the game starts), like the US stances.
  // ideo: economic orientation −100 state-led … +100 market-led. Provinces whose stance is far from it are
  // a little less happy. conf: starting ⭐ confidence; confBonus: lasting ⭐ from cadres who like the line. growth: change to trend growth (points a year).
  lines: [
    { id: "reform", icon: "📈", name: "Reform & Opening", ideo: 30, conf: 56, confBonus: 0, growth: 0.4, unrestMul: 1.1,
      desc: "🏢 private firms · 🌐 foreign capital · 🏙️ coast first", fx: "📈 growth▲ · 🌐 🤝▲ · 🏞️ inland 😊▼" },
    { id: "prosperity", icon: "⚖️", name: "Common Prosperity", ideo: -10, conf: 60, confBonus: 1, growth: 0, unrestMul: 1.0,
      desc: "🧑‍🤝‍🧑 share gains · 🏞️ inland first · 🏛️ state firms lead", fx: "😊 poor provinces▲ · 🏙️ rich coast 😊▼ · balanced" },
    { id: "security", icon: "🛡️", name: "Security First", ideo: -35, conf: 64, confBonus: 3, growth: -0.3, unrestMul: 0.7,
      desc: "🛡️ stability · 🔬 self-reliance · 🏛️ party control", fx: "⭐ cadres▲ · 🔥 unrest▼ · 🌐 🤝▼ · 🏙️/SAR 😊▼" },
  ],

  // Trend growth slows by this many points a year (ageing, maturing economy): standing still gets harder.
  slowdown: 0.09,

  start: { treasury: 150, debt: 2600, influence: 12, growth: 4.6, infl: 0.8, unemp: 5.2, greenStock: 30, propertyRisk: 35, privCap: 30 },

  // Budget sectors (% of a $60bn/mo central budget) and their soft minimums. Same idea as the US budget.
  budget: {
    total: 60,
    // Trend growth slows by this many points a year (ageing, maturing economy): standing still gets harder.
  slowdown: 0.09,

  start: { debt: 8, infra: 22, education: 14, social: 16, security: 20, energy: 12, reserve: 8 },
    sectors: [
      { id: "debt", icon: "💳", name: "Debt", base: 8, min: 4, fx: "💳 debt▼ · 🏚️ property risk▼" },
      { id: "infra", icon: "🛣️", name: "Infrastructure", base: 22, min: 10, fx: "📈 growth▲ · 🏚️ property risk▲ if high" },
      { id: "education", icon: "🎓", name: "Education", base: 14, min: 8, fx: "📈 slow growth▲ · 😊 young▲" },
      { id: "social", icon: "🧑‍🤝‍🧑", name: "Social / Welfare", base: 16, min: 10, fx: "😊▲▲ · poor provinces most" },
      { id: "security", icon: "🛡️", name: "Security", base: 20, min: 10, fx: "🔥 unrest▼ · ⭐▲ · market/SAR 😊▼ when high" },
      { id: "energy", icon: "⚡", name: "Energy", base: 12, min: 6, fx: "⚡ supply · 🌱 green / ⛏️ coal toggle" },
    ],
  },

  // Happiness (😊 0–100 per province). Each province drifts toward a target built from these weights.
  happiness: {
    base: 52,
    dev: 0.22,          // per point of development above 65
    growth: 2.6,        // per point of national growth above 4%
    unemp: 4,           // per point of local unemployment above 5%
    infl: 2.5,          // per point of inflation above 2%
    welfare: 0.7,       // per effective welfare point above base, ×1.5 in poor provinces (dev < 65)
    education: 0.25,
    pollution: 7,       // coal/steel/heavy-industry provinces on coal power, less with 🌱 green stock
    green: 0.05,        // per green-stock point, every province (cleaner air)
    lineGap: 0.07,      // per point between the province's stance and the line's
    control: 0.45,      // per security point above base: market-led provinces (×1) and SARs (×2)
    invest: 0.6,        // per $bn of investment stock in the province, up to investMax
    investMax: 10,
    tour: 6,            // inspection tour, fades over tourDays
    tourDays: 180,
    crackdown: 12,      // crackdown memory in the province, fades over crackDays
    crackDays: 360,
    propertyCrash: 8,   // every province while the property market has crashed
    speed: 0.18,        // share of the gap closed per month
    unrestBelow: 35,    // unrest builds below this happiness
  },

  // ⭐ Party confidence (0–100) and the Party Congress.
  party: {
    base: 50, growth: 4, happy: 0.55, unrest: 3, debt: 4800, debtHit: 6, treasuryHit: 8, speed: 0.12,
    warnAt: 35, removeAt: 20,
    rally: { cost: 4, gain: 8, cooldown: 120 },                  // 🎖️ rally the cadres (like the whip vote)
    purge: { cost: 3, gain: 6, happy: 3, growth: -0.3, days: 180, cooldown: 360 }, // 🧹 anti-corruption campaign
    congress: { warnDays: 180 }, // cycle (5 years × 2) and the 50 needed come from cn.js government.leader
  },

  // Province actions.
  province: {
    invest: 5,                                  // $bn per investment (same step as every other country)
    soe: { debt: 0.3 },                         // 🏛️ state firm: from the treasury, a little local debt
    priv: { cost: 1, cap: 5 },                  // 🏢 private: ◆1 and private capital, pulls the stance to market
    tour: { cost: 1, cooldown: 180 },           // 🚶 inspection tour
    concede: { cost: 1, money: 5, happy: 10, unrest: -40, conf: -1 },
    crackdown: { unrest: 0, conf: 2, relUs: -8, relDe: -8, spread: 2 },
  },

  // Policies: ◆ to enact, free to repeal (then `repealDays` before enacting again). Effects in src/systems/china.js.
  // min: {sector id: % points} added to that budget sector's minimum while the policy is in force.
  repealDays: 180,
  policies: [
    { id: "hukou", icon: "🏠", name: "Hukou reform", cost: 3, desc: "Migrant workers get city services", fx: "😊 big poor provinces +5 · 👷▼ · 💰 −1/mo · ⭐ −2" },
    { id: "property", icon: "🏚️", name: "Property rescue", cost: 2, desc: "Banks and the state finish unbuilt flats", fx: "🏚️ risk▼▼ · 😊 +2 · 📈 +0.2 · 💰 −1.5/mo" },
    { id: "prosperity", icon: "⚖️", name: "Common prosperity tax", cost: 3, desc: "Higher taxes on the rich coast", fx: "💰 +2/mo · 😊 poor +4 / rich −4 · 📈 −0.2" },
    { id: "tech", icon: "🔬", name: "Tech self-reliance", cost: 3, desc: "Home-grown chips and machines", fx: "📈 +0.3 · ⭐ +2 · 💰 −2/mo · 🇺🇸 🤝 drifts▼" },
    { id: "opendoor", icon: "🌐", name: "Open door to foreign firms", cost: 2, desc: "Easier foreign investment", fx: "📈 +0.3 · 🇺🇸🇩🇪 🤝 drifts▲ · market 😊 +2 · ⭐ −2" },
    { id: "consume", icon: "🛍️", name: "Consumption stimulus", cost: 2, desc: "Vouchers and subsidies for households", fx: "📈 +0.4 · 🔥 +0.6 · 😊 +3 · 💰 −2.5/mo" },
    { id: "stability", icon: "📹", name: "Social stability drive", cost: 2, desc: "More policing and monitoring", fx: "🛡️ min +4% · 🔥 unrest ×0.5 · ⭐ +3 · 😊 −3 (market/SAR −6) · 🌐 🤝 drifts▼", min: { security: 4 } },
  ],

  // Foreign relations in China mode (−100…+100). Relations drift back to `base`.
  partners: [
    { id: "us", flag: "🇺🇸", name: "United States", base: -12, start: -12 },
    { id: "de", flag: "🇩🇪", name: "Germany", base: 22, start: 22 },
    { id: "mx", flag: "🇲🇽", name: "Mexico", base: 14, start: 14 },
    { id: "tw", flag: "🇹🇼", name: "Taiwan", base: -30, start: -30 }, // cross-strait ties; the Taiwan question is in data/taiwan.js
  ],
  diplomacy: {
    summit: { cost: 2, rel: 8, cooldown: 180 },
    deal: { cost: 3, needRel: 0, days: 360, growth: 0.15, rel: 4 },
    tariff: { days: 180, rel: -15, growth: -0.1, conf: 2 },
    theirTariffAt: -40, theirTariffGrowth: -0.3,
  },
};
