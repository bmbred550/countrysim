// The rest of the world, simulated cheaply (restructure step 11). Rough game approximations for play,
// not real statistics: population in millions, gdp in trillions of US dollars, trend growth in % a year.
// tier "major": one entry per country, updated every month. tier "minor": regional blocs, updated every
// 3 months. Playable countries (data/countries/*.js) are simulated in full detail by the game itself.
// A country can move from here into data/countries/ when it becomes playable (e.g. Germany, China).
export default {
  majors: [
    { id: "cn", name: "China", flag: "🇨🇳", government: "one-party", pop: 1410, gdp: 18.7, growth: 4.5 },
    { id: "in", name: "India", flag: "🇮🇳", government: "parliamentary", pop: 1440, gdp: 3.9, growth: 6.5 },
    { id: "de", name: "Germany", flag: "🇩🇪", government: "parliamentary", pop: 84, gdp: 4.6, growth: 0.8 },
    { id: "jp", name: "Japan", flag: "🇯🇵", government: "parliamentary", pop: 124, gdp: 4.1, growth: 0.8 },
    { id: "gb", name: "United Kingdom", flag: "🇬🇧", government: "parliamentary", pop: 68, gdp: 3.6, growth: 1.2 },
    { id: "fr", name: "France", flag: "🇫🇷", government: "presidential", pop: 68, gdp: 3.1, growth: 1.0 },
    { id: "br", name: "Brazil", flag: "🇧🇷", government: "presidential", pop: 216, gdp: 2.2, growth: 2.2 },
    { id: "ca", name: "Canada", flag: "🇨🇦", government: "parliamentary", pop: 41, gdp: 2.2, growth: 1.5 },
    { id: "kr", name: "South Korea", flag: "🇰🇷", government: "presidential", pop: 52, gdp: 1.7, growth: 2.0 },
    { id: "ru", name: "Russia", flag: "🇷🇺", government: "presidential", pop: 144, gdp: 2.0, growth: 1.2 },
  ],
  blocs: [
    { id: "eur", name: "Rest of Europe", flag: "🇪🇺", members: 40, pop: 330, gdp: 9.5, growth: 1.3 },
    { id: "lat", name: "Rest of Latin America", flag: "🌎", members: 30, pop: 320, gdp: 2.6, growth: 2.3 },
    { id: "mena", name: "Middle East & North Africa", flag: "🕌", members: 20, pop: 480, gdp: 4.0, growth: 2.8 },
    { id: "ssa", name: "Sub-Saharan Africa", flag: "🌍", members: 48, pop: 1200, gdp: 2.0, growth: 3.8 },
    { id: "asia", name: "Rest of Asia", flag: "🌏", members: 25, pop: 1250, gdp: 5.2, growth: 4.2 },
    { id: "oce", name: "Oceania", flag: "🇦🇺", members: 14, pop: 45, gdp: 2.0, growth: 2.0 },
  ],
};
