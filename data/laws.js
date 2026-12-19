// Bills Congress can pass (src/systems/congress.js). Game approximations, not real legislation.
// side: "D" or "R" = the party that writes it; "both" = bipartisan; "opp" = written by the party that is
//   not in the White House (whichever it is), aimed at the president.
// years: how long the law stays in force before it expires.
// once: applied when the law passes — approval (points), treasury ($bn), relation (US–Mexico points),
//   green (green-industry stock points).
// fx: while in force — revenue ($bn/mo), growth (points of the growth target), raw (raw-material index
//   points), supply (raw-supply stock points), flow (immigration index), conf (business-confidence target),
//   hc (human-capital target), eff (sector efficiency: +0.10 = 10% more effect per dollar),
//   infMul (× influence regeneration), impeach (impeachment-risk points),
//   min ({sector id: % points} added to that budget sector's minimum while in force; negative lowers it).
// A spending law raises a minimum (the government must keep paying) instead of charging a one-off sum.
// value: the social value it pushes, toward pole `side` (0 = first pole, 1 = second, as in VALUES).
export default [
  { id: "clean", icon: "🌱", name: "Clean Energy Act", side: "D", years: 3,
    once: { green: 8 }, fx: { supply: -1 }, value: { id: "green", side: 0 } },
  { id: "health", icon: "🩺", name: "Health Care Expansion", side: "D", years: 3,
    once: { approval: 3 }, fx: { eff: { social: 0.10 }, min: { social: 4 } }, value: { id: "econ", side: 1 } },
  { id: "immreform", icon: "🚪", name: "Immigration Reform", side: "D", years: 3,
    once: { relation: 5 }, fx: { flow: 10 }, value: { id: "imm", side: 0 } },
  { id: "education", icon: "🎓", name: "Education Investment Act", side: "D", years: 3,
    fx: { hc: 2, min: { education: 4 } }, value: { id: "fed", side: 1 } },
  { id: "corptax", icon: "🧾", name: "Corporate Tax Act", side: "D", years: 3,
    fx: { revenue: 1.0, conf: -6 }, value: { id: "econ", side: 1 } },
  { id: "taxcut", icon: "✂️", name: "Tax Cut Act", side: "R", years: 3,
    fx: { conf: 8, growth: 0.3, revenue: -1.2 }, value: { id: "econ", side: 0 } },
  { id: "border", icon: "🛡️", name: "Border Security Act", side: "R", years: 3,
    once: { relation: -6 }, fx: { flow: -12, min: { security: 3 } }, value: { id: "imm", side: 1 } },
  { id: "energyprod", icon: "⛽", name: "Energy Production Act", side: "R", years: 3,
    once: { green: -4 }, fx: { supply: 2 }, value: { id: "green", side: 1 } },
  { id: "tariffact", icon: "🏷️", name: "Tariff Act", side: "R", years: 3,
    once: { relation: -8 }, fx: { revenue: 0.8, raw: 4 }, value: { id: "trade", side: 1 } },
  { id: "statesrights", icon: "🗺️", name: "States' Rights Act", side: "R", years: 3,
    fx: { revenue: 0.4, min: { education: -3 } }, value: { id: "fed", side: 0 } },
  { id: "infra", icon: "🛣️", name: "Infrastructure Act", side: "both", years: 3,
    fx: { eff: { infra: 0.10 }, min: { infra: 4 } } },
  { id: "oversight", icon: "🔍", name: "Oversight Act", side: "opp", years: 2,
    fx: { infMul: 0.85, impeach: 4 }, value: { id: "media", side: 0 } },
];
