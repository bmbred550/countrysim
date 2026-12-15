// Education policies the president can enact (src/systems/education.js). Game approximations.
// lean: "D" or "R" = the party usually associated with it, "both" = neutral. Two each, so neither
//   party gets a better deal.
// cost: ◆ to enact. Repealing is free; a repealed policy can be enacted again after 180 days.
// fx while in force:
//   mul     × funding effect of a level (school / trades / uni); goes through that level's delay
//   boost   points added at once to a level's target (no delay)
//   revenue $bn/mo · growth (points of the growth target) · conf (business-confidence target)
//   flow (immigration index) · appr (approval target points)
// value: the social value the policy fits (pole `side`: 0 = first pole, 1 = second, as in VALUES).
//   Matching the current US value makes Education spending 3% more effective, clashing 3% less.
export default {
  policies: [
    { id: "teachers", icon: "🧑‍🏫", name: "Teacher pay rise", lean: "D", cost: 4,
      fx: { mul: { school: 1.15 }, revenue: -0.6 }, value: { id: "econ", side: 1 } },
    { id: "debtrelief", icon: "🧾", name: "Student debt relief", lean: "D", cost: 5,
      fx: { mul: { uni: 1.12 }, revenue: -0.8, appr: 1.5 }, value: { id: "econ", side: 1 } },
    { id: "vouchers", icon: "🎟️", name: "School choice vouchers", lean: "R", cost: 4,
      fx: { mul: { school: 1.05 }, revenue: 0.3 }, value: { id: "fed", side: 0 } },
    { id: "apprentice", icon: "🧰", name: "Apprenticeship push", lean: "R", cost: 4,
      fx: { mul: { trades: 1.2 }, conf: 4, growth: 0.05 }, value: { id: "econ", side: 0 } },
    { id: "stemvisas", icon: "🔬", name: "STEM visas", lean: "both", cost: 3,
      fx: { boost: { uni: 4 }, flow: 4 }, value: { id: "imm", side: 0 } },
    { id: "standards", icon: "📝", name: "Standards and testing", lean: "both", cost: 2,
      fx: { mul: { school: 1.06 }, appr: -0.5 }, value: { id: "fed", side: 1 } },
  ],
  // 🇲🇽 school aid for one Mexican state: cost per grant, migration-pressure points cut per $bn
  // (reached gradually, about a year), the cap on that cut, and the bonus for the poor south.
  schoolAid: { amount: 5, influence: 1, cooldown: 180, migPerBn: 0.8, migCap: 15, southMul: 1.5, sentOnce: 3, relOnce: 1 },
};
