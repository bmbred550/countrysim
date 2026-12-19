// China (People's Republic of China): country data (game approximations, not real statistics).
// A partner country in a US game, and the player's own country in China mode (data/china-play.js). Read by data/schema.js.
// The regions are the 31 province-level divisions the PRC administers plus the two special administrative
// regions, Hong Kong and Macau (sar: true, own currency, separate customs territory). Taiwan is not included.
// Region fields as in mx.js: a abbr · n name · cap capital · x,y tile position · pop millions ·
// ideo economic orientation −100 state-led … +100 market-led · out output $bn/mo · dev development 0–100 ·
// unemp % · ind industries · res resources · geo geography ·
// kind municipality, province, autonomous region or SAR.
// National totals (population, GDP, growth) come from the world list, data/world/countries.js.
export default {
  id: "cn",
  name: "China",
  flag: "🇨🇳",
  play: { engine: "china", goal: "Survive two Party Congresses. Keep 33 provinces content." },
  playable: true,
  government: { type: "one-party", structure: "unitary", leader: { selection: "party-congress", electionEveryYears: 5, electionsToWin: 2, confidenceNeeded: 50 } },
  legislature: { chambers: ["National People's Congress"] },
  monetary: { currency: "CNY", sovereign: true, centralBank: "People's Bank of China", independent: false },
  // Partner rules (src/systems/partners.js): starting relation before value matches, and the side of each
  // social-values pair (0 = first pole, 1 = second, as in VALUES) the government leans to. Game approximations.
  relationBase: 14,
  // How much its trade deals and tariffs move the US economy (China = 1).
  tradeWeight: 1,
  // Investment rules (src/systems/partners.js): caps in % per region (sarMaxGov for Hong Kong and Macau),
  // relation thresholds, and how strongly US ownership pulls a region's stance (Mexico = 1). Game approximations.
  invest: { maxShare: 80, maxGov: 25, sarMaxGov: 50, govNeedRel: 0, banAt: -40, banWhileRetaliating: true, ideoPull: 0.4 },
  // Extra actions this country offers beyond the ones every country can take (src/systems/partners.js PARTNER_ACTIONS `need.offer`).
  offers: ["supply", "controls"],
  values: { trade: 1, econ: 1, imm: 1, fed: 1, secular: 0, media: 1, civil: 1, green: 0 },
  ideoAxis: "state-market",
  regionLabel: "province",
  regionPlural: "regions",
  mapNote: "22 provinces · 5 autonomous regions · 4 municipalities · 2 SARs",
  regions: [
    {"a":"XJ","n":"Xinjiang","cap":"Ürümqi","kind":"autonomous region","x":0,"y":0,"pop":26,"ideo":-34,"out":22,"dev":62,"unemp":5.5,"ind":"🛢️ oil & gas · 🧵 cotton · ☀️ solar materials","res":"🛢️ oil · 🔥 gas · ⚫ coal","geo":"🏜️ deserts · ⛰️ Tian Shan · largest region"},
    {"a":"NM","n":"Inner Mongolia","cap":"Hohhot","kind":"autonomous region","x":4,"y":0,"pop":24,"ideo":-26,"out":30,"dev":72,"unemp":5.4,"ind":"⚫ coal · 🐄 dairy · 🧲 rare earths","res":"🧲 rare earths · ⚫ coal · 🌬️ wind","geo":"🌾 grasslands · 🇲🇳 Mongolia border"},
    {"a":"HL","n":"Heilongjiang","cap":"Harbin","kind":"province","x":7,"y":0,"pop":31,"ideo":-40,"out":19,"dev":54,"unemp":6.0,"ind":"🌾 grain & soybeans · 🛢️ oil · ⚙️ heavy industry","res":"🛢️ Daqing oil · 🪵 timber","geo":"❄️ far north-east · 🇷🇺 Russia border"},
    {"a":"GS","n":"Gansu","cap":"Lanzhou","kind":"province","x":2,"y":1,"pop":25,"ideo":-32,"out":14,"dev":50,"unemp":5.8,"ind":"⛏️ metals · 🛢️ refining · 🌬️ wind","res":"⛏️ nickel · 🌬️ wind · ☀️ sun","geo":"🏜️ Hexi Corridor · ⛰️ Silk Road"},
    {"a":"NX","n":"Ningxia","cap":"Yinchuan","kind":"autonomous region","x":3,"y":1,"pop":7.3,"ideo":-28,"out":6,"dev":62,"unemp":5.4,"ind":"⚫ coal chemicals · 🍷 wine · 🖥️ data centres","res":"⚫ coal · ☀️ sun","geo":"🌊 Yellow River · 🏜️ semi-desert"},
    {"a":"SX","n":"Shanxi","cap":"Taiyuan","kind":"province","x":4,"y":1,"pop":35,"ideo":-30,"out":31,"dev":62,"unemp":5.6,"ind":"⚫ coal · 🔩 steel · ⚡ power","res":"⚫ coal (largest) · 🪨 bauxite","geo":"⛰️ Loess Plateau"},
    {"a":"BJ","n":"Beijing","cap":"Beijing","kind":"municipality","x":5,"y":1,"pop":22,"ideo":-6,"out":52,"dev":92,"unemp":4.5,"ind":"🏛️ government · 💻 tech · 🔬 research","res":"— services economy","geo":"🏙️ capital · ⛰️ Great Wall hills"},
    {"a":"LN","n":"Liaoning","cap":"Shenyang","kind":"province","x":6,"y":1,"pop":42,"ideo":-30,"out":35,"dev":66,"unemp":5.8,"ind":"🔩 steel · ⚓ shipbuilding · ⚙️ machinery","res":"⛏️ iron ore · 🛢️ oil","geo":"🌊 Bohai coast · ⚓ Dalian port"},
    {"a":"JL","n":"Jilin","cap":"Changchun","kind":"province","x":7,"y":1,"pop":23,"ideo":-38,"out":17,"dev":58,"unemp":5.9,"ind":"🚗 autos (FAW) · 🌽 corn · 🧪 chemicals","res":"🌽 corn · 🪵 timber","geo":"⛰️ Changbai Mountains · 🇰🇵 border"},
    {"a":"QH","n":"Qinghai","cap":"Xining","kind":"province","x":1,"y":2,"pop":5.9,"ideo":-36,"out":4.5,"dev":60,"unemp":5.6,"ind":"🧂 salt lakes · 🔋 lithium · ⚡ hydro & solar","res":"🔋 lithium · 🧂 potash","geo":"⛰️ Tibetan Plateau · 🌊 source of great rivers"},
    {"a":"SN","n":"Shaanxi","cap":"Xi'an","kind":"province","x":3,"y":2,"pop":40,"ideo":-20,"out":40,"dev":68,"unemp":5.3,"ind":"✈️ aerospace · 🔬 chips · ⚫ coal","res":"⚫ coal · 🔥 gas","geo":"🏛️ Xi'an · ⛰️ Qinling range"},
    {"a":"HEN","n":"Henan","cap":"Zhengzhou","kind":"province","x":4,"y":2,"pop":98,"ideo":-16,"out":70,"dev":60,"unemp":5.4,"ind":"📱 phone assembly · 🌾 wheat · 🍖 food processing","res":"🌾 grain · ⛏️ aluminium","geo":"🌾 central plain · 🌊 Yellow River"},
    {"a":"HEB","n":"Hebei","cap":"Shijiazhuang","kind":"province","x":5,"y":2,"pop":74,"ideo":-18,"out":52,"dev":58,"unemp":5.5,"ind":"🔩 steel (largest) · 🌾 farming · 🏗️ building materials","res":"⛏️ iron ore · ⚫ coal","geo":"🏙️ rings Beijing · 🌊 Bohai coast"},
    {"a":"TJ","n":"Tianjin","cap":"Tianjin","kind":"municipality","x":6,"y":2,"pop":14,"ideo":-12,"out":20,"dev":80,"unemp":5.2,"ind":"⚓ port · 🛢️ petrochemicals · ✈️ aircraft assembly","res":"🛢️ offshore oil","geo":"🏙️ Beijing's port · 🌊 Bohai Sea"},
    {"a":"XZ","n":"Tibet","cap":"Lhasa","kind":"autonomous region","x":1,"y":3,"pop":3.6,"ideo":-40,"out":3,"dev":54,"unemp":5.0,"ind":"🏔️ tourism · 🐂 herding · ⚡ hydro","res":"💧 hydro · 🟠 copper","geo":"🏔️ Himalaya · highest plateau"},
    {"a":"SC","n":"Sichuan","cap":"Chengdu","kind":"province","x":2,"y":3,"pop":84,"ideo":-10,"out":71,"dev":64,"unemp":5.3,"ind":"💻 electronics · 🌶️ food · 🐼 tourism","res":"💧 hydro · 🔥 gas · 🔋 lithium","geo":"🏞️ Sichuan Basin · ⛰️ mountains"},
    {"a":"CQ","n":"Chongqing","cap":"Chongqing","kind":"municipality","x":3,"y":3,"pop":32,"ideo":-12,"out":35,"dev":72,"unemp":5.2,"ind":"🚗 autos · 💻 laptops · 🚢 river logistics","res":"🔥 natural gas","geo":"🏙️ mountain city · 🌊 Yangtze"},
    {"a":"HUB","n":"Hubei","cap":"Wuhan","kind":"province","x":4,"y":3,"pop":58,"ideo":-10,"out":66,"dev":74,"unemp":5.1,"ind":"🚗 autos · 🔬 optics & chips · 🔩 steel","res":"💧 Three Gorges hydro · 🧂 phosphate","geo":"🌊 Yangtze · 🏞️ lakes"},
    {"a":"AH","n":"Anhui","cap":"Hefei","kind":"province","x":5,"y":3,"pop":61,"ideo":-2,"out":55,"dev":66,"unemp":5.0,"ind":"🔋 EVs · 📺 displays · 🌾 rice","res":"⚫ coal · 🟠 copper","geo":"🌊 Yangtze & Huai rivers · ⛰️ Huangshan"},
    {"a":"SD","n":"Shandong","cap":"Jinan","kind":"province","x":6,"y":3,"pop":101,"ideo":-8,"out":109,"dev":72,"unemp":5.2,"ind":"🧪 chemicals · 🍎 farming · ⚓ ports","res":"🥇 gold · 🛢️ oil","geo":"🌊 peninsula · ⚓ Qingdao port"},
    {"a":"YN","n":"Yunnan","cap":"Kunming","kind":"province","x":2,"y":4,"pop":47,"ideo":-14,"out":35,"dev":58,"unemp":5.4,"ind":"🍵 tea · 🌸 flowers · 🏞️ tourism","res":"💧 hydro · ⛏️ tin & zinc","geo":"⛰️ highlands · 🇻🇳🇱🇦🇲🇲 borders"},
    {"a":"GZ","n":"Guizhou","cap":"Guiyang","kind":"province","x":3,"y":4,"pop":39,"ideo":-18,"out":25,"dev":56,"unemp":5.3,"ind":"🖥️ data centres · 🥃 baijiu · ⚫ coal","res":"⚫ coal · 🪨 bauxite","geo":"⛰️ karst mountains"},
    {"a":"HUN","n":"Hunan","cap":"Changsha","kind":"province","x":4,"y":4,"pop":66,"ideo":-10,"out":59,"dev":64,"unemp":5.2,"ind":"🏗️ construction machinery · 🌾 rice · 📺 media","res":"⛏️ antimony · 🌾 rice","geo":"🌊 Xiang River · ⛰️ hills"},
    {"a":"JX","n":"Jiangxi","cap":"Nanchang","kind":"province","x":5,"y":4,"pop":45,"ideo":-10,"out":38,"dev":62,"unemp":5.1,"ind":"🔋 lithium batteries · 🟠 copper · 🏺 porcelain","res":"🟠 copper · 🧲 rare earths","geo":"🏞️ Poyang Lake · ⛰️ hills"},
    {"a":"JS","n":"Jiangsu","cap":"Nanjing","kind":"province","x":6,"y":4,"pop":85,"ideo":10,"out":151,"dev":84,"unemp":4.6,"ind":"💻 electronics · 🧪 chemicals · ☀️ solar panels","res":"🌾 rice · 🧂 salt","geo":"🌊 Yangtze delta · 🏙️ dense cities"},
    {"a":"SH","n":"Shanghai","cap":"Shanghai","kind":"municipality","x":7,"y":4,"pop":25,"ideo":14,"out":55,"dev":92,"unemp":4.5,"ind":"🏦 finance · ⚓ busiest port · 🚗 autos & EVs","res":"— services economy","geo":"🏙️ megacity · 🌊 Yangtze mouth"},
    {"a":"GX","n":"Guangxi","cap":"Nanning","kind":"autonomous region","x":3,"y":5,"pop":50,"ideo":-12,"out":32,"dev":54,"unemp":5.3,"ind":"🍬 sugar · 🚗 autos · 🪵 timber","res":"🪨 bauxite · 🍬 sugarcane","geo":"⛰️ karst · 🇻🇳 Vietnam border"},
    {"a":"GD","n":"Guangdong","cap":"Guangzhou","kind":"province","x":4,"y":5,"pop":127,"ideo":18,"out":160,"dev":80,"unemp":4.8,"ind":"📱 electronics (Shenzhen) · 🏭 exports · 🚗 EVs","res":"⚓ ports · 🐟 fisheries","geo":"🌊 Pearl River Delta · ⚓ biggest exporter"},
    {"a":"FJ","n":"Fujian","cap":"Fuzhou","kind":"province","x":5,"y":5,"pop":42,"ideo":12,"out":64,"dev":80,"unemp":4.7,"ind":"🔋 batteries · 👟 shoes & textiles · 🍵 tea","res":"🍵 tea · 🪵 timber","geo":"🌊 coast · ⛰️ hills"},
    {"a":"ZJ","n":"Zhejiang","cap":"Hangzhou","kind":"province","x":6,"y":5,"pop":66,"ideo":20,"out":98,"dev":82,"unemp":4.5,"ind":"🛒 e-commerce · 🧵 textiles · 🏭 private firms","res":"🍵 tea · 🐟 fisheries","geo":"🌊 coast · ⚓ Ningbo port"},
    {"a":"HI","n":"Hainan","cap":"Haikou","kind":"province","x":3,"y":6,"pop":10,"ideo":5,"out":9,"dev":62,"unemp":4.9,"ind":"🏖️ tourism · 🌴 tropical farming · 🛍️ free-trade port","res":"🌴 rubber · 🥥 tropical crops","geo":"🏝️ tropical island"},
    {"a":"MO","n":"Macau","cap":"Macau","kind":"SAR","sar":true,"currency":"MOP","x":4,"y":6,"pop":0.7,"ideo":30,"out":4,"dev":94,"unemp":2.0,"ind":"🎰 casinos & tourism · 🏨 hotels","res":"— services economy","geo":"🏙️ peninsula & islands · Pearl River mouth"},
    {"a":"HK","n":"Hong Kong","cap":"Hong Kong","kind":"SAR","sar":true,"currency":"HKD","x":5,"y":6,"pop":7.5,"ideo":60,"out":32,"dev":96,"unemp":3.0,"ind":"🏦 finance · ⚓ port & trade · 🏢 services","res":"— services economy","geo":"🏙️ harbour city · Pearl River mouth"}
  ],
};
