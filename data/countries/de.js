// Germany: country data (game approximations, not real statistics).
// A partner country: the US player deals with it (not playable yet). Read by data/schema.js.
// Region fields as in mx.js: a abbr · n name · cap capital · x,y tile position · pop millions ·
// ideo regional political lean −100 left … +100 right · out output $bn/mo · dev development 0–100 ·
// unemp % · ind industries · res resources · geo geography · kind Land or city-state.
// National totals (population, GDP, growth) come from the world list, data/world/countries.js.
export default {
  id: "de",
  name: "Germany",
  flag: "🇩🇪",
  playable: false,
  government: { type: "parliamentary", structure: "federal", leader: { selection: "parliament", electionEveryYears: 4 } },
  legislature: { chambers: ["Bundestag", "Bundesrat"] },
  monetary: { currency: "EUR", sovereign: false, centralBank: "European Central Bank", independent: true },
  // Partner rules (src/systems/partners.js): starting relation before value matches, and the side of each
  // social-values pair (0 = first pole, 1 = second, as in VALUES) the government leans to. Game approximations.
  relationBase: 22,
  // How much its trade deals and tariffs move the US economy (China = 1).
  tradeWeight: 0.6,
  // Investment rules (src/systems/partners.js): caps in % per region, relation thresholds, and how strongly US
  // ownership pulls a region's stance (Mexico = 1). Game approximations.
  invest: { maxShare: 80, maxGov: 50, govNeedRel: -20, banAt: -60, banWhileRetaliating: false, ideoPull: 0.7 },
  // Extra actions this country offers beyond the ones every country can take (src/systems/partners.js PARTNER_ACTIONS `need.offer`).
  offers: ["climate"],
  values: { trade: 0, econ: 0, imm: 0, fed: 0, secular: 0, media: 0, civil: 0, green: 0 },
  ideoAxis: "left-right",
  regionLabel: "Land",
  regionPlural: "Länder",
  mapNote: "16 Länder · 3 city-states",
  regions: [
    {"a":"SH","n":"Schleswig-Holstein","cap":"Kiel","kind":"Land","x":2,"y":0,"pop":3.0,"ideo":-2,"out":10.5,"dev":78,"unemp":5.4,"ind":"🌬️ wind power · ⚓ shipbuilding · 🧀 dairy","res":"🌬️ offshore wind · 🐟 fisheries","geo":"🌊 North & Baltic Sea · 🚢 Kiel Canal"},
    {"a":"MV","n":"Mecklenburg-Vorpommern","cap":"Schwerin","kind":"Land","x":3,"y":0,"pop":1.6,"ideo":14,"out":5.5,"dev":68,"unemp":7.4,"ind":"🏖️ tourism · 🌾 farming · ⚓ ports","res":"🌬️ wind · 🌾 grain","geo":"🌊 Baltic coast · 🏞️ lakes"},
    {"a":"HB","n":"Bremen","cap":"Bremen","kind":"city-state","x":1,"y":1,"pop":0.7,"ideo":-24,"out":3.5,"dev":84,"unemp":10.2,"ind":"⚓ ports · ✈️ aerospace · 🚗 autos","res":"— trade hub","geo":"🏙️ city-state · ⚓ Weser port"},
    {"a":"HH","n":"Hamburg","cap":"Hamburg","kind":"city-state","x":2,"y":1,"pop":1.9,"ideo":-20,"out":14,"dev":95,"unemp":7.2,"ind":"⚓ port & logistics · ✈️ aircraft · 📰 media","res":"— trade hub","geo":"🏙️ city-state · ⚓ Elbe port"},
    {"a":"BB","n":"Brandenburg","cap":"Potsdam","kind":"Land","x":3,"y":1,"pop":2.6,"ideo":12,"out":9,"dev":72,"unemp":5.8,"ind":"🔋 EV & batteries · ⚡ energy · 🌾 farming","res":"🟤 lignite · 🌬️ wind","geo":"🌲 forests · 🏞️ lakes · rings Berlin"},
    {"a":"BE","n":"Berlin","cap":"Berlin","kind":"city-state","x":4,"y":1,"pop":3.8,"ideo":-22,"out":18,"dev":84,"unemp":9.0,"ind":"🏛️ government · 💻 start-ups · 🎭 culture","res":"— services economy","geo":"🏙️ capital · city-state"},
    {"a":"NW","n":"North Rhine-Westphalia","cap":"Düsseldorf","kind":"Land","x":0,"y":2,"pop":18.1,"ideo":0,"out":77,"dev":82,"unemp":7.2,"ind":"🔩 steel · 🧪 chemicals · 🏦 services","res":"🟤 lignite · ⚫ coal (closing)","geo":"🏙️ Rhine-Ruhr metro · 🌊 Rhine"},
    {"a":"NI","n":"Lower Saxony","cap":"Hanover","kind":"Land","x":1,"y":2,"pop":8.1,"ideo":0,"out":33,"dev":80,"unemp":5.8,"ind":"🚗 autos (VW) · 🌾 farming · 🌬️ wind","res":"🔥 natural gas · 🌬️ wind","geo":"🌊 North Sea coast · 🌾 plains"},
    {"a":"ST","n":"Saxony-Anhalt","cap":"Magdeburg","kind":"Land","x":2,"y":2,"pop":2.2,"ideo":22,"out":7,"dev":70,"unemp":7.2,"ind":"🧪 chemicals · 🌾 farming · 🌬️ renewables","res":"🟤 lignite · 🧂 potash","geo":"🌊 Elbe · ⛰️ Harz"},
    {"a":"SN","n":"Saxony","cap":"Dresden","kind":"Land","x":3,"y":2,"pop":4.1,"ideo":28,"out":13.5,"dev":74,"unemp":5.9,"ind":"🔬 microchips · 🚗 autos · ⚙️ engineering","res":"🟤 lignite · ⛏️ lithium","geo":"⛰️ Ore Mountains · 🌊 Elbe"},
    {"a":"RP","n":"Rhineland-Palatinate","cap":"Mainz","kind":"Land","x":0,"y":3,"pop":4.2,"ideo":10,"out":16,"dev":80,"unemp":5.1,"ind":"🧪 chemicals (BASF) · 🍷 wine · 💊 pharma","res":"🍇 vineyards · 🪵 timber","geo":"🌊 Rhine & Moselle · 🌲 forests"},
    {"a":"HE","n":"Hesse","cap":"Wiesbaden","kind":"Land","x":1,"y":3,"pop":6.4,"ideo":6,"out":31,"dev":88,"unemp":5.3,"ind":"🏦 finance (Frankfurt) · ✈️ air hub · 💊 pharma","res":"🪵 timber","geo":"🏙️ Frankfurt · 🌲 hills"},
    {"a":"TH","n":"Thuringia","cap":"Erfurt","kind":"Land","x":2,"y":3,"pop":2.1,"ideo":24,"out":6.6,"dev":70,"unemp":5.8,"ind":"🔭 optics · 🚗 auto parts · 🏭 manufacturing","res":"🪵 timber · 🧂 potash","geo":"🌲 Thuringian Forest · central"},
    {"a":"SL","n":"Saarland","cap":"Saarbrücken","kind":"Land","x":0,"y":4,"pop":1.0,"ideo":-4,"out":3.6,"dev":76,"unemp":6.8,"ind":"🔩 steel · 🚗 autos · 💻 IT","res":"⚫ coal (closed)","geo":"🇫🇷 French border · smallest Land"},
    {"a":"BW","n":"Baden-Württemberg","cap":"Stuttgart","kind":"Land","x":1,"y":4,"pop":11.3,"ideo":16,"out":56,"dev":90,"unemp":4.0,"ind":"🚗 autos (Mercedes, Porsche) · ⚙️ engineering · 💻 software","res":"🌲 Black Forest timber · 💧 hydro","geo":"🌲 Black Forest · 🌊 Rhine & Lake Constance"},
    {"a":"BY","n":"Bavaria","cap":"Munich","kind":"Land","x":2,"y":4,"pop":13.4,"ideo":30,"out":70,"dev":90,"unemp":3.4,"ind":"🚗 autos (BMW, Audi) · ✈️ aerospace · 🍺 brewing","res":"☀️ solar · 💧 hydro · 🌾 farming","geo":"⛰️ Alps · largest Land"}
  ],
};
