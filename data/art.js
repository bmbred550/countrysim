// Midnight Atlas art manifest — painter: Cucu. Engineer: map UI to these
// paths; do not rename files. All paths are relative to the repo root.
export const ART = {
  startPoster: 'assets/countries/start-poster.webp',
  countries: {
    us: 'assets/countries/country-us.webp',
    cn: 'assets/countries/country-cn.webp',
    tw: 'assets/countries/country-tw.webp',
    de: 'assets/countries/country-de.webp',
    mx: 'assets/countries/country-mx.webp',
  },
  values: {
    trade: 'assets/values/trade.webp',
    econ: 'assets/values/econ.webp',
    imm: 'assets/values/imm.webp',
    fed: 'assets/values/fed.webp',
    secular: 'assets/values/secular.webp',
    media: 'assets/values/media.webp',
    civil: 'assets/values/civil.webp',
    green: 'assets/values/green.webp',
  },
  events: {
    hurricane: 'assets/events/hurricane.webp',
    chipFactory: 'assets/events/chip-factory.webp',
    strait: 'assets/events/strait.webp',
    marketCrash: 'assets/events/market-crash.webp',
    wildfireDrought: 'assets/events/wildfire-drought.webp',
    tournament: 'assets/events/tournament.webp',
    protest: 'assets/events/protest.webp',
    breakthrough: 'assets/events/breakthrough.webp',
    migration: 'assets/events/migration.webp',
  },
  medallions: {
    debt: 'assets/medallions/debt.webp',
    infrastructure: 'assets/medallions/infrastructure.webp',
    education: 'assets/medallions/education.webp',
    welfare: 'assets/medallions/welfare.webp',
    security: 'assets/medallions/security.webp',
    energy: 'assets/medallions/energy.webp',
    agriculture: 'assets/medallions/agriculture.webp',
    industry: 'assets/medallions/industry.webp',
    university: 'assets/medallions/university.webp',
    trades: 'assets/medallions/trades.webp',
    health: 'assets/medallions/health.webp',
    diplomacy: 'assets/medallions/diplomacy.webp',
  },
  places: {
    coast: 'assets/places/coast.webp',
    desert: 'assets/places/desert.webp',
    farmland: 'assets/places/farmland.webp',
    mountains: 'assets/places/mountains.webp',
    factoryCity: 'assets/places/factory-city.webp',
    megacity: 'assets/places/megacity.webp',
    electionNight: 'assets/places/election-night.webp',
    defeat: 'assets/places/defeat.webp',
    warRoom: 'assets/places/war-room.webp',
  },
  backdrops: {
    us: 'assets/backdrops/backdrop-us.svg',
    cn: 'assets/backdrops/backdrop-cn.svg',
    tw: 'assets/backdrops/backdrop-tw.svg',
  },
};

// Keyword fallback for Journal events that have no explicit art key yet.
// Returns an ART.events path or null (caller keeps the gradient fallback).
const EVENT_KEYWORDS = [
  [/hurricane|storm|flood|landfall/i, ART.events.hurricane],
  [/chip|semiconductor|fab|wafer/i, ART.events.chipFactory],
  [/strait|blockade|naval|invasion|sanction/i, ART.events.strait],
  [/crash|recession|market|bubble|debt crisis/i, ART.events.marketCrash],
  [/fire|drought|heat|climate|water/i, ART.events.wildfireDrought],
  [/football|soccer|tournament|cup|olympic/i, ART.events.tournament],
  [/protest|unrest|strike|march/i, ART.events.protest],
  [/breakthrough|research|discovery|innovation/i, ART.events.breakthrough],
  [/migration|border|refugee|caravan/i, ART.events.migration],
];
export function artForEventText(text) {
  const t = String(text || '');
  for (const [re, path] of EVENT_KEYWORDS) if (re.test(t)) return path;
  return null;
}
