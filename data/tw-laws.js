// Bills Taiwan's Legislative Yuan can pass in a Taiwan game (src/systems/tw-legislature.js). Game
// approximations, not real legislation.
// side: "green" / "blue" = the party that writes it; "both" = bipartisan; "opp" = written by the party that
//   is not in the Presidential Office (whichever it is), aimed at the president.
// years: how long the law stays in force before it expires.
// once: applied when the law passes — approval (points), treasury ($bn), us / cn (relation points),
//   wish (💭 independence wish points, all regions), chips (💾 chip stock points).
// fx: while in force — growth (points of trend growth), infl (points of the inflation target), revenue
//   ($bn/mo), usMo / cnMo (relation points a month), polAut / econAut (autonomy points, of 20 each),
//   mainland (× mainland investment amount), infMul (× ◆ gain).
export default [
  { id: "defence", icon: "🛡️", name: "Special Defence Budget", side: "green", years: 3,
    once: { treasury: -10, us: 6, cn: -6 }, fx: { usMo: 0.3 } },
  { id: "infiltration", icon: "🔍", name: "Anti-Infiltration Act", side: "green", years: 3,
    once: { cn: -8 }, fx: { polAut: 3, mainland: 0.5 } },
  { id: "referendum", icon: "🗳️", name: "Referendum Act", side: "green", years: 3,
    once: { wish: 1.5 }, fx: { cnMo: -0.2 } },
  { id: "wage", icon: "👷", name: "Minimum Wage Act", side: "green", years: 3,
    once: { approval: 2 }, fx: { growth: -0.15 } },
  { id: "renewable", icon: "☀️", name: "Renewable Energy Act", side: "green", years: 3,
    fx: { infl: -0.15, revenue: -0.5 } },
  { id: "services", icon: "📦", name: "Cross-Strait Services Agreement", side: "blue", years: 3,
    once: { cn: 8, wish: -1.5 }, fx: { growth: 0.3, econAut: -3 } },
  { id: "tourism", icon: "✈️", name: "Cross-Strait Tourism Act", side: "blue", years: 3,
    once: { cn: 4 }, fx: { growth: 0.15 } },
  { id: "nuclear", icon: "⚛️", name: "Nuclear Restart Act", side: "blue", years: 3,
    fx: { infl: -0.3 } },
  { id: "taxcut", icon: "✂️", name: "Tax Cut Act", side: "blue", years: 3,
    fx: { growth: 0.2, revenue: -0.8 } },
  { id: "pension", icon: "🧓", name: "Pension Restoration Act", side: "blue", years: 3,
    once: { approval: 2 }, fx: { revenue: -0.6 } },
  { id: "semis", icon: "💾", name: "Semiconductor Industry Act", side: "both", years: 3,
    once: { chips: 5 }, fx: { revenue: -0.3 } },
  { id: "infra", icon: "🛣️", name: "Infrastructure Act", side: "both", years: 3,
    once: { treasury: -10 }, fx: { growth: 0.2 } },
  { id: "oversight", icon: "🔎", name: "Legislative Oversight Act", side: "opp", years: 2,
    once: { approval: -2 }, fx: { infMul: 0.85 } },
];
