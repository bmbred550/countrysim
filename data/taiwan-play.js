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
  vote: { lean: 0.6, approval: 0.5, growth: 1.5, lineGap: 0.15, lineBonus: 4, fatigue: 3 },
  // Approval drifts toward a target: base + growth + jobs + prices + how close the national wish is to your line.
  approval: { base: 50, growth: 4, unemp: 4, infl: 3, lineGap: 0.2, lineBonus: 3, speed: 0.05 },
  // Region actions.
  region: {
    visit: { cost: 1, cooldown: 180, margin: 4, days: 180 },     // ◆, fades over `days`
    invest: { amount: 5, marginPer5: 0.6, marginMax: 4, devPer5: 0.8 },
  },
  economy: { growth: 3.0, slowdown: 0.03, revenue: 20, spend: 19.5, interest: 0.004 },
};
