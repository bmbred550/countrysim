// Taiwan: country data (game approximations, not real statistics).
// A partner country: the US player deals with it (not playable yet). Read by data/schema.js.
// The regions are the 22 local divisions Taiwan administers: 6 special municipalities, 3 provincial cities
// and 13 counties, including the outlying islands (Penghu, Kinmen, Matsu / Lienchiang).
// Region fields as in mx.js: a abbr · n name · cap seat · x,y tile position · pop millions ·
// ideo regional political lean −100 left … +100 right · out output $bn/mo · dev development 0–100 ·
// unemp % · ind industries · res resources · geo geography · kind special municipality, provincial city or county.
// National totals (population, GDP, growth) come from the world list, data/world/countries.js.
export default {
  id: "tw",
  name: "Taiwan",
  flag: "🇹🇼",
  play: { engine: "taiwan", goal: "Win two elections. Decide the independence question." },
  playable: false,
  government: { type: "presidential", structure: "unitary", leader: { selection: "direct", electionEveryYears: 4 } },
  legislature: { chambers: ["Legislative Yuan"] },
  monetary: { currency: "TWD", sovereign: true, centralBank: "Central Bank (Taiwan)", independent: true },
  // Partner rules (src/systems/partners.js): starting relation before value matches, and the side of each
  // social-values pair (0 = first pole, 1 = second, as in VALUES) the government leans to. Game approximations.
  relationBase: 24,
  // How much its trade deals and tariffs move the US economy (China = 1).
  tradeWeight: 0.4,
  // Investment rules (src/systems/partners.js): caps in % per region, relation thresholds, and how strongly US
  // ownership pulls a region's stance (Mexico = 1). Game approximations.
  invest: { maxShare: 80, maxGov: 30, govNeedRel: -10, banAt: -50, banWhileRetaliating: false, ideoPull: 0.6 },
  // Cross-strait tension (src/systems/partners.js): US moves with Taiwan cool relations with China a little.
  // onAction: instant change to China's relation per action · perDeal: China drift per month for each active
  // Taiwan deal, at most maxDrift in total. Game approximations, kept modest on purpose.
  rival: { id: "cn", onAction: { trade: -2, summit: -2, research: -1, chips: -3, defence: -5 }, perDeal: -0.3, maxDrift: -0.9 },
  // Extra actions this country offers beyond the ones every country can take (src/systems/partners.js PARTNER_ACTIONS `need.offer`).
  offers: ["chips", "defence"],
  values: { trade: 0, econ: 0, imm: 1, fed: 1, secular: 0, media: 0, civil: 0, green: 0 },
  ideoAxis: "left-right",
  regionLabel: "county",
  regionPlural: "counties & cities",
  mapNote: "6 special municipalities · 3 cities · 13 counties",
  regions: [
    {"a":"MZ","n":"Lienchiang (Matsu)","cap":"Nangan","kind":"county","x":0,"y":0,"pop":0.014,"ideo":36,"out":0.03,"dev":58,"unemp":2.0,"ind":"🏖️ tourism · 🍶 distilling · 🐟 fishing","res":"🐟 fisheries","geo":"🏝️ outlying islands · off Fujian coast"},
    {"a":"TP","n":"Taipei","cap":"Taipei","kind":"special municipality","x":4,"y":0,"pop":2.5,"ideo":10,"out":15,"dev":95,"unemp":3.5,"ind":"🏦 finance · 🏛️ government · 💻 tech services","res":"— services economy","geo":"🏙️ capital · ⛰️ Taipei Basin"},
    {"a":"KL","n":"Keelung","cap":"Keelung","kind":"provincial city","x":5,"y":0,"pop":0.36,"ideo":14,"out":0.6,"dev":74,"unemp":4.0,"ind":"⚓ port & logistics · 🐟 fishing","res":"🐟 fisheries","geo":"⚓ northern harbour · 🌧️ rainy"},
    {"a":"TY","n":"Taoyuan","cap":"Taoyuan","kind":"special municipality","x":3,"y":1,"pop":2.3,"ideo":8,"out":7,"dev":84,"unemp":3.6,"ind":"✈️ main airport · 🏭 electronics · 🚗 auto parts","res":"🌾 farmland","geo":"✈️ air gateway · 🌊 north-west coast"},
    {"a":"NT","n":"New Taipei","cap":"Banqiao","kind":"special municipality","x":4,"y":1,"pop":4.0,"ideo":6,"out":8,"dev":82,"unemp":3.7,"ind":"🏭 manufacturing · 🛍️ services · 💻 electronics","res":"⚫ coal (closed) · 🍵 tea","geo":"🏙️ rings Taipei · 🌊 north coast"},
    {"a":"YL","n":"Yilan","cap":"Yilan","kind":"county","x":5,"y":1,"pop":0.45,"ideo":-8,"out":0.7,"dev":68,"unemp":3.6,"ind":"🏖️ tourism · 🌾 farming · ♨️ hot springs","res":"🌾 rice · 🐟 fisheries","geo":"🌊 north-east coast · 🏔️ mountains"},
    {"a":"HC","n":"Hsinchu City","cap":"Hsinchu","kind":"provincial city","x":2,"y":2,"pop":0.45,"ideo":6,"out":3,"dev":92,"unemp":3.3,"ind":"💾 semiconductors · 🔬 science park · 💻 IT","res":"— tech hub","geo":"🏙️ science-park city · 🌬️ windy coast"},
    {"a":"HCC","n":"Hsinchu County","cap":"Zhubei","kind":"county","x":3,"y":2,"pop":0.59,"ideo":16,"out":3,"dev":86,"unemp":3.3,"ind":"💾 chip fabs · 🔬 R&D · 🍵 tea","res":"🍵 tea · 🪵 timber","geo":"⛰️ hills · 🔬 science-park belt"},
    {"a":"KM","n":"Kinmen","cap":"Jincheng","kind":"county","x":0,"y":3,"pop":0.14,"ideo":34,"out":0.2,"dev":62,"unemp":2.5,"ind":"🍶 sorghum liquor · 🏖️ tourism","res":"🌾 sorghum","geo":"🏝️ outlying islands · off Xiamen"},
    {"a":"ML","n":"Miaoli","cap":"Miaoli","kind":"county","x":2,"y":3,"pop":0.53,"ideo":18,"out":1.2,"dev":70,"unemp":3.7,"ind":"🧱 ceramics · 🍓 farming · 🏭 light industry","res":"🔥 natural gas · 🍓 strawberries","geo":"⛰️ hills · 🌊 west coast"},
    {"a":"TC","n":"Taichung","cap":"Taichung","kind":"special municipality","x":3,"y":3,"pop":2.85,"ideo":4,"out":7,"dev":82,"unemp":3.7,"ind":"⚙️ machine tools · 🚲 bicycles · 💾 chips","res":"⚡ coal power · 🌾 farmland","geo":"🏙️ central city · 🌊 west coast"},
    {"a":"HL","n":"Hualien","cap":"Hualien","kind":"county","x":4,"y":3,"pop":0.32,"ideo":26,"out":0.5,"dev":62,"unemp":3.9,"ind":"🏖️ tourism · 🪨 marble & cement · 🌾 farming","res":"🪨 marble · ⛏️ limestone","geo":"🏞️ Taroko Gorge · 🌊 east coast"},
    {"a":"CH","n":"Changhua","cap":"Changhua","kind":"county","x":2,"y":4,"pop":1.24,"ideo":-2,"out":2.2,"dev":72,"unemp":3.6,"ind":"🔩 metal parts · 🌾 farming · 🌬️ offshore wind","res":"🌬️ offshore wind · 🌾 rice","geo":"🌾 plains · 🌊 west coast"},
    {"a":"NU","n":"Nantou","cap":"Nantou","kind":"county","x":3,"y":4,"pop":0.48,"ideo":8,"out":0.7,"dev":64,"unemp":3.6,"ind":"🍵 tea · 🏖️ tourism · 🌾 farming","res":"🍵 tea · 💧 hydro","geo":"🏞️ Sun Moon Lake · ⛰️ landlocked"},
    {"a":"PH","n":"Penghu","cap":"Magong","kind":"county","x":0,"y":5,"pop":0.11,"ideo":6,"out":0.15,"dev":60,"unemp":3.0,"ind":"🐟 fishing · 🏖️ tourism","res":"🐟 fisheries · 🌬️ wind","geo":"🏝️ Taiwan Strait islands"},
    {"a":"YU","n":"Yunlin","cap":"Douliu","kind":"county","x":2,"y":5,"pop":0.66,"ideo":-8,"out":1.3,"dev":62,"unemp":3.8,"ind":"🛢️ petrochemicals · 🌾 farming · 🥜 peanuts","res":"🌾 farmland · 🌬️ wind","geo":"🌾 plains · 🌊 west coast"},
    {"a":"CYC","n":"Chiayi County","cap":"Taibao","kind":"county","x":3,"y":5,"pop":0.48,"ideo":-12,"out":0.6,"dev":58,"unemp":3.7,"ind":"🌾 farming · 🍵 tea · 🏖️ Alishan tourism","res":"🌾 farmland · 🪵 timber","geo":"⛰️ Alishan · 🌾 plains"},
    {"a":"TT","n":"Taitung","cap":"Taitung","kind":"county","x":4,"y":5,"pop":0.21,"ideo":22,"out":0.3,"dev":56,"unemp":3.9,"ind":"🏖️ tourism · 🍍 farming · 🐟 fishing","res":"🍍 fruit · 🐟 fisheries","geo":"🌊 south-east coast · 🏔️ rift valley"},
    {"a":"CY","n":"Chiayi City","cap":"Chiayi","kind":"provincial city","x":2,"y":6,"pop":0.26,"ideo":-6,"out":0.4,"dev":72,"unemp":3.6,"ind":"🛍️ services · 🍱 food processing","res":"— market town","geo":"🏙️ inland city · 🌾 plains"},
    {"a":"TN","n":"Tainan","cap":"Tainan","kind":"special municipality","x":3,"y":6,"pop":1.86,"ideo":-14,"out":5,"dev":76,"unemp":3.6,"ind":"💾 chip fabs · 🌾 farming · 🏯 heritage tourism","res":"🌾 farmland · ☀️ solar","geo":"🏯 old capital · 🌊 south-west coast"},
    {"a":"KH","n":"Kaohsiung","cap":"Kaohsiung","kind":"special municipality","x":3,"y":7,"pop":2.73,"ideo":-12,"out":7,"dev":80,"unemp":3.8,"ind":"⚓ port · 🔩 steel · 🛢️ petrochemicals","res":"🛢️ refining · 🐟 fisheries","geo":"⚓ main southern port · 🌊 south coast"},
    {"a":"PT","n":"Pingtung","cap":"Pingtung","kind":"county","x":4,"y":7,"pop":0.8,"ideo":-10,"out":1.0,"dev":62,"unemp":3.7,"ind":"🌾 farming · 🐟 aquaculture · 🏖️ Kenting tourism","res":"🌾 farmland · 🐟 fisheries","geo":"🌴 southern tip · 🌊 coasts"}
  ],
};
