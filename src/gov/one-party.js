// One-party system (China): no elections. The Party Congress meets on a fixed cycle and re-confirms the
// leader when Party confidence (0–100) is at least winTarget. The game ends with the last Congress.
// Everything here comes from the country's data file (government.leader).

export const DAYS_PER_YEAR = 360; // 12 months of 30 days

export function oneParty(country) {
  const leader = country.government.leader;
  const electionEveryDays = leader.electionEveryYears * DAYS_PER_YEAR;
  const electionsToWin = leader.electionsToWin || 1;
  return {
    type: "one-party",
    countryId: country.id,
    selection: leader.selection,
    electionEveryDays, // days between Party Congresses
    electionsToWin, // Congresses to survive
    totalDays: electionEveryDays * electionsToWin,
    seats: 100, // confidence is a 0–100 score
    winTarget: leader.confidenceNeeded || 50,
  };
}
