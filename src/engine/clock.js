// The daily turn pipeline. Systems moved out of src/legacy-main.js register here and
// run in the order they were added, after the legacy day logic, every day or at month end.
// The game runs 360 days a year (12 months of 30 days).

export const DAYS_PER_MONTH = 30;

export function createClock(bus) {
  const daily = [];
  const monthly = [];
  return {
    onDay(name, fn) { daily.push({ name, fn }); },
    onMonth(name, fn) { monthly.push({ name, fn }); },
    systems() { return { daily: daily.map((s) => s.name), monthly: monthly.map((s) => s.name) }; },
    // Called once at the end of every game day.
    endOfDay(state) {
      for (const s of daily) s.fn(state);
      if (state.day % DAYS_PER_MONTH === 0) {
        for (const s of monthly) s.fn(state);
        bus.emit("month", state);
      }
      bus.emit("day", state);
    },
  };
}
