// Presidential system: the leader is chosen in national elections on a fixed cycle; with an electoral
// college (US), a candidate needs a majority of the regions' electoral votes (ev).
// Everything here comes from the country's data file, so another presidential country needs no new code.

export const DAYS_PER_YEAR = 360; // 12 months of 30 days

export function presidential(country) {
  const leader = country.government.leader;
  const seats = country.regions.reduce((t, r) => t + (r.ev || 0), 0);
  const electionEveryDays = leader.electionEveryYears * DAYS_PER_YEAR;
  const electionsToWin = leader.electionsToWin || 1;
  return {
    type: "presidential",
    countryId: country.id,
    selection: leader.selection,
    electionEveryDays,
    electionsToWin,
    totalDays: electionEveryDays * electionsToWin, // the game ends with the last must-win election
    seats, // electoral votes in total (538 for the US)
    winTarget: leader.winTarget || Math.floor(seats / 2) + 1, // 270 for the US
  };
}
