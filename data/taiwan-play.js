// Taiwan mode: numbers for playing as Taiwan (rules in src/systems/taiwan-play.js, screens in src/ui/taiwan-play.js).
// Regions come from data/countries/tw.js; the independence bars from data/taiwan.js. Game approximations.
export default {
  // Ten years, presidential elections every four years (Year 4 and Year 8). Win both and reach Year 10 to win.
  totalDays: 3600,
  electionEvery: 1440,
  // Parties. lean = how a region's data `ideo` (−100 left … +100 right) turns into support: Green does better
  // where ideo is negative (the south), Blue where it is positive (the north, Kinmen, Matsu).
  // stance = the party's line on the Taiwan question (0 = closest ties with China … 100 = full sovereignty).
  parties: [
    { id: "green", icon: "🟢", name: "Green", color: "#22a06b", stance: 65, sign: -1,
      desc: "Taiwan first: sovereignty, ties with the US and Japan, cautious about the mainland.",
      fx: "🗳️ strong in the south · 💭 line 65 · 🇨🇳 cool" },
    { id: "blue", icon: "🔵", name: "Blue", color: "#2f6fdb", stance: 35, sign: 1,
      desc: "Peace through trade: closer cross-strait ties, business first, status quo.",
      fx: "🗳️ strong in the north and islands · 💭 line 35 · 🇨🇳 warmer" },
  ],
  start: { treasury: 60, debt: 200, influence: 10, approval: 52, growth: 3.0, infl: 2.0, unemp: 3.6 },
  // Vote margin for the player's party in a region (points; vote share = 50 + margin / 2):
  //   lean × ideo × party sign + (approval − 50) × approval + (growth − 3) × growth − |region wish − party line| × lineGap
  //   + lineBonus + visits + investment − fatigue × terms already served.
  vote: { lean: 0.6, approval: 0.5, growth: 1.5, lineGap: 0.15, lineBonus: 3.5, fatigue: 3 },
  // Approval drifts toward a target: base + growth + jobs + prices + how close the national wish is to your line.
  approval: { base: 50, growth: 4, unemp: 4, infl: 3, lineGap: 0.2, lineBonus: 3, speed: 0.05 },
  // Region actions.
  region: {
    visit: { cost: 1, cooldown: 180, margin: 4, days: 180 },     // ◆, fades over `days`
    invest: { amount: 5, marginPer5: 0.6, marginMax: 4, devPer5: 0.8 },
  },
  // revenue = $bn/mo at 3% growth (+0.8 per point); spending comes from the budget below.
  economy: { growth: 3.0, slowdown: 0.03, revenue: 20, interest: 0.004 },
  // Budget: % of a $20bn/mo budget. Unspent stays in the treasury. Below a sector's minimum: 👍 −2 each.
  budget: {
    total: 20,
    start: { defence: 16, industry: 18, social: 28, education: 14, energy: 12, reserve: 2 },
    underfunded: 2,
    sectors: [
      { id: "defence", icon: "🛡️", name: "Defence", base: 16, min: 12, fx: "🇺🇸🤝▲ · 🇨🇳🤝▼ (per % above 16)" },
      { id: "industry", icon: "💾", name: "Industry (chips)", base: 18, min: 10, fx: "💾 chip stock▲ → 📈▲ 🇺🇸🤝▲" },
      { id: "social", icon: "🧑‍🤝‍🧑", name: "Social", base: 28, min: 20, fx: "👍▲" },
      { id: "education", icon: "🎓", name: "Education", base: 14, min: 8, fx: "📈 slow▲" },
      { id: "energy", icon: "⚡", name: "Energy", base: 12, min: 8, fx: "🔥▼ · shortages below 8 (📈▼)" },
    ],
    // effects per budget % away from base
    defUs: 0.05, defCn: -0.03,              // 🤝 per month
    chipsPer: 2, chipsSpeed: 0.03,          // 💾 target = start + (industry − base) × chipsPer; monthly approach
    social: 0.4, education: 0.03, energyInfl: 0.05, shortage: 0.15,
  },
  // 💾 chip industry stock (the silicon shield): 📈 +growth per point above start, 🇺🇸🤝 per month per point above start.
  chips: { start: 60, growth: 0.04, us: 0.01 },
  // Diplomacy. Relations drift 5% a month back toward base, plus budget pushes.
  partners: [
    { id: "us", flag: "🇺🇸", name: "United States", base: 35, start: 35 },
    { id: "cn", flag: "🇨🇳", name: "China", base: -25, start: -25 },
    { id: "de", flag: "🇩🇪", name: "Germany", base: 15, start: 15 },
    { id: "mx", flag: "🇲🇽", name: "Mexico", base: 5, start: 5 },
  ],
  diplomacy: {
    drift: 0.05,
    summit: { cost: 2, rel: 6, cooldown: 180 },
    deal: { cost: 3, needRel: 0, needRelCn: -40, days: 720, rel: 4, growth: { us: 0.3, cn: 0.5, de: 0.15, mx: 0.1 } },
    tariff: { days: 360, rel: -12, growth: -0.1 },
    // 🇨🇳 moves the 💭 wish: talks −1, cross-strait deal −2, tariffs +2 (same as the China game).
    cnWish: { summit: -1, deal: -2, tariff: 2 },
    // 🇺🇸 only: arms purchase and a chip plant in the US.
    arms: { cost: 2, money: 5, cooldown: 360, rel: 6, cnRel: -6 },
    plant: { cost: 2, cooldown: 360, rel: 8, chips: -4 },
    // 🇨🇳 investment: unless screened, mainland firms put $2bn into a region every 6 months (rel 🇨🇳 > −50):
    // 💭 −0.75 there, 📈 +0.005 per $bn (up to +0.25), economic autonomy▼. Screening: 🇨🇳🤝 −0.4/mo.
    mainland: { every: 6, amount: 2, needRel: -50, wish: -0.75, growthPerBn: 0.005, growthMax: 0.25, screenRel: -0.4 },
  },
};
