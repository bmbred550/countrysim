// Mexico: country data (game approximations, not real statistics).
// Read by data/schema.js (checked on load and in tests) and turned into game state by src/legacy-main.js.
// Region fields: a abbr · n name · cap capital · x,y tile position · pop millions · ideo −100 left … +100 right ·
// out output $bn/mo · dev development 0–100 · unemp % · ind industries · res resources · geo geography ·
// border on the US border · mig migration pressure · ret return multiplier · vol volatility.
export default {
  id: "mx",
  name: "Mexico",
  flag: "🇲🇽",
  playable: false,
  government: { type: "presidential", structure: "federal", leader: { selection: "popular-vote", electionEveryYears: 6 } },
  legislature: { chambers: ["Chamber of Deputies", "Senate"] },
  monetary: { currency: "MXN", sovereign: true, centralBank: "Banxico", independent: true },
  regionLabel: "state",
  regions: [
    {"a":"BC","n":"Baja California","cap":"Mexicali","x":1,"y":0,"pop":3.8,"ideo":18,"out":15,"dev":72,"unemp":3.2,"ind":"🏭 factories · 🚗 auto parts · 🍺 drinks","res":"⚡ geothermal · 🐟 fisheries","geo":"🚧 border · 🌵 desert · ⚓ Pacific port","border":true,"mig":72,"ret":1.15,"vol":0.5},
    {"a":"SON","n":"Sonora","cap":"Hermosillo","x":2,"y":0,"pop":3,"ideo":8,"out":13,"dev":68,"unemp":3.6,"ind":"🚗 autos · 🌽 agriculture · ⛏️ mining","res":"🟠 copper · 🥇 gold · 🐄 cattle","geo":"🚧 border · 🌵 Sonoran desert · ⚓ Gulf port","border":true,"mig":58,"ret":1.1,"vol":0.8},
    {"a":"CHIH","n":"Chihuahua","cap":"Chihuahua","x":3,"y":0,"pop":3.7,"ideo":22,"out":16,"dev":70,"unemp":3.4,"ind":"🏭 maquiladoras · ✈️ aerospace · 🐄 ranching","res":"⛏️ silver · 🪵 timber","geo":"🚧 border · 🏜️ largest state · ⛰️ Sierra Madre","border":true,"mig":64,"ret":1.15,"vol":0.5},
    {"a":"COAH","n":"Coahuila","cap":"Saltillo","x":4,"y":0,"pop":3.1,"ideo":26,"out":15,"dev":74,"unemp":3.8,"ind":"🚗 autos · 🔩 steel · 🍇 wine","res":"⚫ coal · ⛏️ minerals","geo":"🚧 border · 🌵 desert · ⛰️ mountains","border":true,"mig":52,"ret":1.15,"vol":0.6},
    {"a":"NL","n":"Nuevo León","cap":"Monterrey","x":5,"y":0,"pop":5.8,"ideo":34,"out":22,"dev":82,"unemp":3.5,"ind":"🏭 industry · 🍺 brewing · 🏦 finance","res":"⛏️ limestone · ⚡ energy","geo":"🚧 border · ⛰️ Sierra Madre · 🏙️ Monterrey hub","border":true,"mig":48,"ret":1.2,"vol":0.35},
    {"a":"TAM","n":"Tamaulipas","cap":"Ciudad Victoria","x":6,"y":0,"pop":3.5,"ideo":2,"out":14,"dev":64,"unemp":4.2,"ind":"🛢️ petrochemicals · 🏭 factories · 🦐 fishing","res":"🛢️ oil & gas · 🌾 sorghum","geo":"🚧 border · 🌊 Gulf coast · ⚓ ports","border":true,"mig":68,"ret":1.1,"vol":0.8},
    {"a":"BCS","n":"Baja California Sur","cap":"La Paz","x":1,"y":1,"pop":0.8,"ideo":6,"out":5,"dev":66,"unemp":3,"ind":"🏖️ tourism · 🐟 fishing · 🧂 salt","res":"🧂 salt · 🐟 tuna","geo":"🏝️ peninsula · 🌵 desert · 🌊 two seas","border":false,"mig":30,"ret":1,"vol":0.9},
    {"a":"SIN","n":"Sinaloa","cap":"Culiacán","x":2,"y":1,"pop":3,"ideo":-6,"out":10,"dev":60,"unemp":4,"ind":"🌽 agriculture · 🦐 shrimp · 🍅 produce","res":"🌾 grains · 🐟 fisheries","geo":"🌊 Pacific coast · 🌾 fertile valleys","border":false,"mig":62,"ret":1,"vol":0.8},
    {"a":"DGO","n":"Durango","cap":"Durango","x":3,"y":1,"pop":1.8,"ideo":-2,"out":6,"dev":54,"unemp":4.4,"ind":"🪵 timber · ⛏️ mining · 🐄 cattle","res":"🥇 gold · 🥈 silver · 🪵 pine","geo":"⛰️ Sierra Madre · 🌲 forests","border":false,"mig":58,"ret":1.05,"vol":0.9},
    {"a":"ZAC","n":"Zacatecas","cap":"Zacatecas","x":4,"y":1,"pop":1.6,"ideo":-10,"out":5,"dev":50,"unemp":4.6,"ind":"⛏️ mining · 🌶️ agriculture · 🍺 brewing","res":"🥈 silver (world-class) · 🟠 copper","geo":"⛰️ high plateau · 🌵 semi-desert","border":false,"mig":66,"ret":1.25,"vol":1.1},
    {"a":"SLP","n":"San Luis Potosí","cap":"San Luis Potosí","x":5,"y":1,"pop":2.8,"ideo":4,"out":11,"dev":62,"unemp":3.9,"ind":"🚗 autos · 🏭 manufacturing · ⛏️ mining","res":"⛏️ zinc · 🥈 silver","geo":"⛰️ plateau · 🚛 central logistics","border":false,"mig":55,"ret":1.1,"vol":0.6},
    {"a":"NAY","n":"Nayarit","cap":"Tepic","x":2,"y":2,"pop":1.2,"ideo":-14,"out":5,"dev":52,"unemp":4.3,"ind":"🏖️ tourism · 🌾 agriculture · 🐟 fishing","res":"🌴 tropical crops","geo":"🌊 Pacific riviera · ⛰️ Sierra","border":false,"mig":54,"ret":1,"vol":0.9},
    {"a":"JAL","n":"Jalisco","cap":"Guadalajara","x":3,"y":2,"pop":8.3,"ideo":16,"out":20,"dev":74,"unemp":3.7,"ind":"💻 tech · 🥃 tequila · 🏭 manufacturing","res":"🌵 agave · ⛏️ minerals","geo":"🌊 Pacific coast · 🏙️ Guadalajara hub","border":false,"mig":50,"ret":1.15,"vol":0.5},
    {"a":"AGS","n":"Aguascalientes","cap":"Aguascalientes","x":4,"y":2,"pop":1.4,"ideo":28,"out":8,"dev":76,"unemp":3.6,"ind":"🚗 autos (Nissan) · 🧵 textiles · 💻 tech","res":"💧 hot springs","geo":"🏙️ small, dense · 🚛 Bajío corridor","border":false,"mig":38,"ret":1.15,"vol":0.4},
    {"a":"GTO","n":"Guanajuato","cap":"Guanajuato","x":5,"y":2,"pop":6.2,"ideo":24,"out":16,"dev":68,"unemp":4.1,"ind":"🚗 autos · 👞 leather/shoes · ⛏️ silver","res":"🥈 silver · 🌾 grains","geo":"🚛 Bajío industrial corridor · ⛰️ hills","border":false,"mig":56,"ret":1.15,"vol":0.5},
    {"a":"QRO","n":"Querétaro","cap":"Querétaro","x":6,"y":2,"pop":2.4,"ideo":30,"out":12,"dev":80,"unemp":3.8,"ind":"✈️ aerospace · 💻 IT · 🏭 manufacturing","res":"⛏️ opals","geo":"🏙️ fast-growing · 🚛 near capital","border":false,"mig":36,"ret":1.2,"vol":0.35},
    {"a":"HGO","n":"Hidalgo","cap":"Pachuca","x":7,"y":2,"pop":3.1,"ideo":-16,"out":8,"dev":56,"unemp":4.5,"ind":"🏭 industry · 🧵 textiles · ⛏️ mining","res":"🥈 silver · 🪨 limestone","geo":"⛰️ mountains · near capital","border":false,"mig":60,"ret":1,"vol":0.7},
    {"a":"VER","n":"Veracruz","cap":"Xalapa","x":8,"y":2,"pop":8.1,"ideo":-16,"out":16,"dev":56,"unemp":4.8,"ind":"⚓ ports · 🛢️ petrochemicals · ☕ coffee","res":"🛢️ oil · ☕ coffee · 🍍 pineapple","geo":"🌊 Gulf coast · ⚓ biggest port","border":false,"mig":66,"ret":1.05,"vol":0.8},
    {"a":"YUC","n":"Yucatán","cap":"Mérida","x":9,"y":2,"pop":2.3,"ideo":10,"out":9,"dev":64,"unemp":3.1,"ind":"🏖️ tourism · 🐷 pork · 🧵 hammocks","res":"🪨 limestone · 🧂 salt","geo":"🏝️ peninsula · 🏛️ Maya ruins · 🌊 Gulf","border":false,"mig":44,"ret":1,"vol":0.8},
    {"a":"COL","n":"Colima","cap":"Colima","x":2,"y":3,"pop":0.7,"ideo":-4,"out":4,"dev":64,"unemp":3.4,"ind":"⚓ port trade · 🍋 agriculture · ⛏️ iron","res":"⛏️ iron ore · 🍌 bananas","geo":"🌋 volcano · ⚓ Manzanillo port","border":false,"mig":40,"ret":1.05,"vol":0.7},
    {"a":"MICH","n":"Michoacán","cap":"Morelia","x":3,"y":3,"pop":4.7,"ideo":-18,"out":11,"dev":52,"unemp":4.8,"ind":"🥑 avocados · ⚓ port · 🔩 steel","res":"🥑 avocado · ⛏️ iron","geo":"🌊 Pacific coast · ⛰️ mountains · 🌲 forests","border":false,"mig":74,"ret":1,"vol":0.9},
    {"a":"MEX","n":"México (Edomex)","cap":"Toluca","x":4,"y":3,"pop":17,"ideo":-12,"out":30,"dev":66,"unemp":5.2,"ind":"🏭 manufacturing · 🚛 logistics · 🧵 textiles","res":"🌲 forests · 💧 water","geo":"🏙️ wraps Mexico City · ⛰️ high valley","border":false,"mig":64,"ret":1.1,"vol":0.5},
    {"a":"CDMX","n":"Mexico City","cap":"Mexico City","x":5,"y":3,"pop":9.2,"ideo":-28,"out":34,"dev":84,"unemp":4.9,"ind":"🏦 finance · 💻 services · 🎭 culture","res":"— services economy","geo":"🏙️ capital · ⛰️ 2,240m altitude","border":false,"mig":58,"ret":1.15,"vol":0.4},
    {"a":"TLAX","n":"Tlaxcala","cap":"Tlaxcala","x":6,"y":3,"pop":1.3,"ideo":-12,"out":4,"dev":54,"unemp":4.7,"ind":"🧵 textiles · 🏭 light industry · 🌽 corn","res":"🌾 grains","geo":"🏙️ smallest state · ⛰️ highland","border":false,"mig":58,"ret":0.95,"vol":0.6},
    {"a":"PUE","n":"Puebla","cap":"Puebla","x":7,"y":3,"pop":6.6,"ideo":-8,"out":15,"dev":60,"unemp":4.6,"ind":"🚗 autos (VW) · 🧵 textiles · 🌽 agriculture","res":"⛏️ minerals · 🌋 volcanoes","geo":"⛰️ highlands · 🚛 corridor to Gulf","border":false,"mig":62,"ret":1.1,"vol":0.55},
    {"a":"TAB","n":"Tabasco","cap":"Villahermosa","x":8,"y":3,"pop":2.4,"ideo":-22,"out":10,"dev":54,"unemp":5,"ind":"🛢️ oil · 🍌 agriculture · 🐄 cattle","res":"🛢️ oil & gas (major)","geo":"🌴 tropical lowland · 🌊 Gulf · 🌧️ flood-prone","border":false,"mig":64,"ret":1.2,"vol":1.1},
    {"a":"CAMP","n":"Campeche","cap":"Campeche","x":9,"y":3,"pop":0.9,"ideo":-18,"out":7,"dev":56,"unemp":3.9,"ind":"🛢️ offshore oil · 🦐 fishing · 🏖️ tourism","res":"🛢️ offshore oil (major)","geo":"🌊 Gulf coast · 🏰 walled city · 🌴 jungle","border":false,"mig":48,"ret":1.2,"vol":1.1},
    {"a":"QR","n":"Quintana Roo","cap":"Chetumal","x":10,"y":3,"pop":1.9,"ideo":-6,"out":11,"dev":66,"unemp":3.3,"ind":"🏖️ Cancún tourism · 🏨 hotels · 🐟 fishing","res":"🌴 jungle · 🪨 limestone","geo":"🏖️ Caribbean coast · 🌀 hurricane zone","border":false,"mig":46,"ret":1.05,"vol":1},
    {"a":"GRO","n":"Guerrero","cap":"Chilpancingo","x":4,"y":4,"pop":3.5,"ideo":-30,"out":7,"dev":38,"unemp":5.6,"ind":"🏖️ Acapulco tourism · ⛏️ mining · 🌽 agriculture","res":"🥇 gold · 🥈 silver","geo":"🌊 Pacific coast · ⛰️ rugged Sierra","border":false,"mig":84,"ret":0.9,"vol":1},
    {"a":"MOR","n":"Morelos","cap":"Cuernavaca","x":5,"y":4,"pop":2,"ideo":-20,"out":6,"dev":58,"unemp":4.4,"ind":"🏭 pharma · 🌸 flowers · 🏖️ weekend tourism","res":"🌾 sugar cane","geo":"🌤️ eternal spring · near capital","border":false,"mig":52,"ret":0.95,"vol":0.6},
    {"a":"OAX","n":"Oaxaca","cap":"Oaxaca","x":6,"y":4,"pop":4.1,"ideo":-32,"out":7,"dev":40,"unemp":4.9,"ind":"☕ coffee · 🏖️ tourism · 🎨 crafts","res":"☕ coffee · 🪵 timber · ⛏️ minerals","geo":"🌊 Pacific · ⛰️ mountains · 🌽 indigenous heartland","border":false,"mig":86,"ret":0.85,"vol":0.9},
    {"a":"CHIS","n":"Chiapas","cap":"Tuxtla Gutiérrez","x":7,"y":4,"pop":5.5,"ideo":-36,"out":8,"dev":36,"unemp":5.4,"ind":"☕ coffee · ⚡ hydro power · 🌽 agriculture","res":"⚡ hydroelectric · 🛢️ oil · ☕ coffee","geo":"🌴 jungle · ⛰️ highlands · 🇬🇹 southern border","border":false,"mig":90,"ret":0.85,"vol":0.9}
  ],
};
