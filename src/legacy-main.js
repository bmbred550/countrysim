/* President: America & Mexico: game script (moved unchanged from index.html in restructure step 5).
   A classic script on purpose: its var globals behave exactly as before. Later steps move pieces into src/ modules. */
"use strict";
/* Size the app shell to the *visible* viewport. 100dvh alone can run under
   iOS Safari / in-app browser chrome, leaving page bottoms unreachable. */
function fitViewport(){
  var h=window.visualViewport?window.visualViewport.height:window.innerHeight;
  if(h>0)document.documentElement.style.setProperty("--app-h",Math.round(h)+"px");
  var dock=document.getElementById("dock");
  if(dock&&dock.offsetHeight>30)
    document.documentElement.style.setProperty("--dock-h",dock.offsetHeight+"px");
}
fitViewport();
window.addEventListener("resize",fitViewport);
window.addEventListener("orientationchange",function(){setTimeout(fitViewport,60);});
if(window.visualViewport)window.visualViewport.addEventListener("resize",fitViewport);
/* ================= DATA (game approximations) ================= */
// MX: n name,a abbr,cap,pop M,ideo,out $bn/mo,dev,unemp,ind,res,geo,border,mig,ret,vol,x,y tile pos
function M(n,a,cap,pop,ideo,out,dev,unemp,ind,res,geo,border,mig,ret,vol,x,y){
  return{country:"MX",n:n,a:a,cap:cap,pop:pop,ideo:ideo,out:out,dev:dev,unemp:unemp,ind:ind,res:res,geo:geo,
  border:!!border,mig:mig,ret:ret,vol:vol,x:x,y:y,share:0,sharePriv:0,shareGov:0,sent:8,occ:null};}
var MX=[
M("Baja California","BC","Mexicali",3.8,18,15,72,3.2,"🏭 factories · 🚗 auto parts · 🍺 drinks","⚡ geothermal · 🐟 fisheries","🚧 border · 🌵 desert · ⚓ Pacific port",1,72,1.15,.5,1,0),
M("Sonora","SON","Hermosillo",3.0,8,13,68,3.6,"🚗 autos · 🌽 agriculture · ⛏️ mining","🟠 copper · 🥇 gold · 🐄 cattle","🚧 border · 🌵 Sonoran desert · ⚓ Gulf port",1,58,1.1,.8,2,0),
M("Chihuahua","CHIH","Chihuahua",3.7,22,16,70,3.4,"🏭 maquiladoras · ✈️ aerospace · 🐄 ranching","⛏️ silver · 🪵 timber","🚧 border · 🏜️ largest state · ⛰️ Sierra Madre",1,64,1.15,.5,3,0),
M("Coahuila","COAH","Saltillo",3.1,26,15,74,3.8,"🚗 autos · 🔩 steel · 🍇 wine","⚫ coal · ⛏️ minerals","🚧 border · 🌵 desert · ⛰️ mountains",1,52,1.15,.6,4,0),
M("Nuevo León","NL","Monterrey",5.8,34,22,82,3.5,"🏭 industry · 🍺 brewing · 🏦 finance","⛏️ limestone · ⚡ energy","🚧 border · ⛰️ Sierra Madre · 🏙️ Monterrey hub",1,48,1.2,.35,5,0),
M("Tamaulipas","TAM","Ciudad Victoria",3.5,2,14,64,4.2,"🛢️ petrochemicals · 🏭 factories · 🦐 fishing","🛢️ oil & gas · 🌾 sorghum","🚧 border · 🌊 Gulf coast · ⚓ ports",1,68,1.1,.8,6,0),
M("Baja California Sur","BCS","La Paz",0.8,6,5,66,3.0,"🏖️ tourism · 🐟 fishing · 🧂 salt","🧂 salt · 🐟 tuna","🏝️ peninsula · 🌵 desert · 🌊 two seas",0,30,1.0,.9,1,1),
M("Sinaloa","SIN","Culiacán",3.0,-6,10,60,4.0,"🌽 agriculture · 🦐 shrimp · 🍅 produce","🌾 grains · 🐟 fisheries","🌊 Pacific coast · 🌾 fertile valleys",0,62,1.0,.8,2,1),
M("Durango","DGO","Durango",1.8,-2,6,54,4.4,"🪵 timber · ⛏️ mining · 🐄 cattle","🥇 gold · 🥈 silver · 🪵 pine","⛰️ Sierra Madre · 🌲 forests",0,58,1.05,.9,3,1),
M("Zacatecas","ZAC","Zacatecas",1.6,-10,5,50,4.6,"⛏️ mining · 🌶️ agriculture · 🍺 brewing","🥈 silver (world-class) · 🟠 copper","⛰️ high plateau · 🌵 semi-desert",0,66,1.25,1.1,4,1),
M("San Luis Potosí","SLP","San Luis Potosí",2.8,4,11,62,3.9,"🚗 autos · 🏭 manufacturing · ⛏️ mining","⛏️ zinc · 🥈 silver","⛰️ plateau · 🚛 central logistics",0,55,1.1,.6,5,1),
M("Nayarit","NAY","Tepic",1.2,-14,5,52,4.3,"🏖️ tourism · 🌾 agriculture · 🐟 fishing","🌴 tropical crops","🌊 Pacific riviera · ⛰️ Sierra",0,54,1.0,.9,2,2),
M("Jalisco","JAL","Guadalajara",8.3,16,20,74,3.7,"💻 tech · 🥃 tequila · 🏭 manufacturing","🌵 agave · ⛏️ minerals","🌊 Pacific coast · 🏙️ Guadalajara hub",0,50,1.15,.5,3,2),
M("Aguascalientes","AGS","Aguascalientes",1.4,28,8,76,3.6,"🚗 autos (Nissan) · 🧵 textiles · 💻 tech","💧 hot springs","🏙️ small, dense · 🚛 Bajío corridor",0,38,1.15,.4,4,2),
M("Guanajuato","GTO","Guanajuato",6.2,24,16,68,4.1,"🚗 autos · 👞 leather/shoes · ⛏️ silver","🥈 silver · 🌾 grains","🚛 Bajío industrial corridor · ⛰️ hills",0,56,1.15,.5,5,2),
M("Querétaro","QRO","Querétaro",2.4,30,12,80,3.8,"✈️ aerospace · 💻 IT · 🏭 manufacturing","⛏️ opals","🏙️ fast-growing · 🚛 near capital",0,36,1.2,.35,6,2),
M("Hidalgo","HGO","Pachuca",3.1,-16,8,56,4.5,"🏭 industry · 🧵 textiles · ⛏️ mining","🥈 silver · 🪨 limestone","⛰️ mountains · near capital",0,60,1.0,.7,7,2),
M("Veracruz","VER","Xalapa",8.1,-16,16,56,4.8,"⚓ ports · 🛢️ petrochemicals · ☕ coffee","🛢️ oil · ☕ coffee · 🍍 pineapple","🌊 Gulf coast · ⚓ biggest port",0,66,1.05,.8,8,2),
M("Yucatán","YUC","Mérida",2.3,10,9,64,3.1,"🏖️ tourism · 🐷 pork · 🧵 hammocks","🪨 limestone · 🧂 salt","🏝️ peninsula · 🏛️ Maya ruins · 🌊 Gulf",0,44,1.0,.8,9,2),
M("Colima","COL","Colima",0.7,-4,4,64,3.4,"⚓ port trade · 🍋 agriculture · ⛏️ iron","⛏️ iron ore · 🍌 bananas","🌋 volcano · ⚓ Manzanillo port",0,40,1.05,.7,2,3),
M("Michoacán","MICH","Morelia",4.7,-18,11,52,4.8,"🥑 avocados · ⚓ port · 🔩 steel","🥑 avocado · ⛏️ iron","🌊 Pacific coast · ⛰️ mountains · 🌲 forests",0,74,1.0,.9,3,3),
M("México (Edomex)","MEX","Toluca",17.0,-12,30,66,5.2,"🏭 manufacturing · 🚛 logistics · 🧵 textiles","🌲 forests · 💧 water","🏙️ wraps Mexico City · ⛰️ high valley",0,64,1.1,.5,4,3),
M("Mexico City","CDMX","Mexico City",9.2,-28,34,84,4.9,"🏦 finance · 💻 services · 🎭 culture","— services economy","🏙️ capital · ⛰️ 2,240m altitude",0,58,1.15,.4,5,3),
M("Tlaxcala","TLAX","Tlaxcala",1.3,-12,4,54,4.7,"🧵 textiles · 🏭 light industry · 🌽 corn","🌾 grains","🏙️ smallest state · ⛰️ highland",0,58,.95,.6,6,3),
M("Puebla","PUE","Puebla",6.6,-8,15,60,4.6,"🚗 autos (VW) · 🧵 textiles · 🌽 agriculture","⛏️ minerals · 🌋 volcanoes","⛰️ highlands · 🚛 corridor to Gulf",0,62,1.1,.55,7,3),
M("Tabasco","TAB","Villahermosa",2.4,-22,10,54,5.0,"🛢️ oil · 🍌 agriculture · 🐄 cattle","🛢️ oil & gas (major)","🌴 tropical lowland · 🌊 Gulf · 🌧️ flood-prone",0,64,1.2,1.1,8,3),
M("Campeche","CAMP","Campeche",0.9,-18,7,56,3.9,"🛢️ offshore oil · 🦐 fishing · 🏖️ tourism","🛢️ offshore oil (major)","🌊 Gulf coast · 🏰 walled city · 🌴 jungle",0,48,1.2,1.1,9,3),
M("Quintana Roo","QR","Chetumal",1.9,-6,11,66,3.3,"🏖️ Cancún tourism · 🏨 hotels · 🐟 fishing","🌴 jungle · 🪨 limestone","🏖️ Caribbean coast · 🌀 hurricane zone",0,46,1.05,1.0,10,3),
M("Guerrero","GRO","Chilpancingo",3.5,-30,7,38,5.6,"🏖️ Acapulco tourism · ⛏️ mining · 🌽 agriculture","🥇 gold · 🥈 silver","🌊 Pacific coast · ⛰️ rugged Sierra",0,84,.9,1.0,4,4),
M("Morelos","MOR","Cuernavaca",2.0,-20,6,58,4.4,"🏭 pharma · 🌸 flowers · 🏖️ weekend tourism","🌾 sugar cane","🌤️ eternal spring · near capital",0,52,.95,.6,5,4),
M("Oaxaca","OAX","Oaxaca",4.1,-32,7,40,4.9,"☕ coffee · 🏖️ tourism · 🎨 crafts","☕ coffee · 🪵 timber · ⛏️ minerals","🌊 Pacific · ⛰️ mountains · 🌽 indigenous heartland",0,86,.85,.9,6,4),
M("Chiapas","CHIS","Tuxtla Gutiérrez",5.5,-36,8,36,5.4,"☕ coffee · ⚡ hydro power · 🌽 agriculture","⚡ hydroelectric · 🛢️ oil · ☕ coffee","🌴 jungle · ⛰️ highlands · 🇬🇹 southern border",0,90,.85,.9,7,4)
];
/* US tiles: [abbr,x,y,2024 winner R/D,swing,name,capital,industry,geo/resource,pop M,ideo]
   Tile positions + 2024 statewide winner + swing ring follow the investment game's tile map. */
var US_RAW=[
["WA",1,0,"D",0,"Washington","Olympia","💻 tech · ✈️ aerospace","🌲 timber · ⚓ Puget Sound ports",7.8,-18],
["ID",2,0,"R",0,"Idaho","Boise","💻 chips · 🥔 agriculture","⛰️ Rockies · 🥔 potatoes",2.0,42],
["MT",3,0,"R",0,"Montana","Helena","🐄 ranching · ⛏️ mining","⛰️ Rockies · 🌾 plains",1.1,38],
["ND",4,0,"R",0,"North Dakota","Bismarck","🛢️ shale oil · 🌾 wheat","🌾 Great Plains · 🛢️ Bakken",0.8,48],
["MN",5,0,"D",0,"Minnesota","Saint Paul","🏥 medtech · 🌽 agriculture","🚢 Great Lakes · 🌲 lakes",5.7,-16],
["WI",6,0,"R",1,"Wisconsin","Madison","🏭 manufacturing · 🧀 dairy","🚢 Great Lakes · 🐄 dairy farms",5.9,10],
["MI",7,0,"R",1,"Michigan","Lansing","🚗 autos · 🏭 manufacturing","🚢 Great Lakes · 🌲 forests",10.0,8],
["NY",9,0,"D",0,"New York","Albany","🏦 finance · 🎭 media","🏙️ NYC · 🌊 Atlantic port",19.6,-30],
["VT",10,0,"D",0,"Vermont","Montpelier","🏖️ tourism · 🧀 dairy","⛰️ Green Mountains · 🍁 maple",0.6,-42],
["ME",11,0,"D",0,"Maine","Augusta","🦞 fishing · 🏖️ tourism","🌊 Atlantic coast · 🌲 forests",1.4,-14],
["OR",1,1,"D",0,"Oregon","Salem","💻 chips · 🌲 timber","🌊 Pacific · 🌲 forests",4.3,-26],
["NV",2,1,"R",1,"Nevada","Carson City","🎰 casinos · ⛏️ lithium","🌵 desert · ⛏️ lithium/gold",3.2,12],
["WY",3,1,"R",0,"Wyoming","Cheyenne","⛏️ coal · 🐄 ranching","⛰️ Rockies · 🏞️ Yellowstone",0.6,55],
["SD",4,1,"R",0,"South Dakota","Pierre","🌽 agriculture · 🏦 finance","🌾 plains · ⛰️ Black Hills",0.9,48],
["IA",5,1,"R",0,"Iowa","Des Moines","🌽 corn · 🏦 insurance","🌾 corn belt",3.2,28],
["IL",6,1,"D",0,"Illinois","Springfield","🚛 logistics · 🌽 agriculture","🏙️ Chicago · 🚢 Lake Michigan",12.5,-24],
["IN",7,1,"R",0,"Indiana","Indianapolis","🏭 manufacturing · 🚗 autos","🌾 farmland · 🏁 racing",6.9,34],
["OH",8,1,"R",0,"Ohio","Columbus","🏭 manufacturing · 💻 chips","🚢 Lake Erie · 🌾 farmland",11.8,26],
["PA",9,1,"R",1,"Pennsylvania","Harrisburg","🏭 steel · ⚡ gas","⛰️ Appalachians · 🛢️ shale gas",13.0,10],
["NH",10,1,"D",0,"New Hampshire","Concord","💻 tech · 🏖️ tourism","⛰️ White Mountains",1.4,-6],
["MA",11,1,"D",0,"Massachusetts","Boston","🎓 universities · 💊 biotech","🌊 Atlantic · 🏙️ Boston hub",7.0,-38],
["CA",1,2,"D",0,"California","Sacramento","💻 tech · 🎬 film · 🌾 agriculture","🌊 Pacific · 🚧 Mexico border",39.0,-32],
["UT",2,2,"R",0,"Utah","Salt Lake City","💻 tech · ⛏️ mining","🏜️ red rock · ⛰️ Wasatch",3.4,40],
["CO",3,2,"D",0,"Colorado","Denver","💻 tech · 🏔️ tourism","⛰️ Rockies · 🌾 plains",5.9,-12],
["NE",4,2,"R",0,"Nebraska","Lincoln","🐄 cattle · 🌽 corn","🌾 Great Plains",2.0,40],
["MO",5,2,"R",0,"Missouri","Jefferson City","🚛 logistics · 🌽 agriculture","🌊 Mississippi/Missouri rivers",6.2,32],
["KY",6,2,"R",0,"Kentucky","Frankfort","🚗 autos · 🥃 bourbon","⛰️ Appalachians · 🐎 horse country",4.5,38],
["WV",7,2,"R",0,"West Virginia","Charleston","⚫ coal · ⚡ gas","⛰️ Appalachians · 🌲 forests",1.8,45],
["VA",8,2,"D",0,"Virginia","Richmond","💻 data centres · ⚓ defence","🌊 Chesapeake · ⛰️ Blue Ridge",8.7,-12],
["NJ",9,2,"D",0,"New Jersey","Trenton","💊 pharma · ⚓ ports","🌊 Atlantic · 🏙️ NYC metro",9.3,-26],
["CT",10,2,"D",0,"Connecticut","Hartford","🏦 insurance · ✈️ aerospace","🌊 Long Island Sound",3.6,-28],
["RI",11,2,"D",0,"Rhode Island","Providence","⚓ ports · 🏖️ tourism","🌊 Atlantic coast",1.1,-30],
["AZ",2,3,"R",1,"Arizona","Phoenix","💻 chips · 🌵 tourism","🌵 desert · 🚧 Mexico border · 🟠 copper",7.4,14],
["NM",3,3,"D",0,"New Mexico","Santa Fe","🛢️ oil & gas · 🔬 labs","🏜️ desert · 🚧 Mexico border",2.1,-18],
["KS",4,3,"R",0,"Kansas","Topeka","🌾 wheat · ✈️ aviation","🌾 Great Plains",2.9,34],
["AR",5,3,"R",0,"Arkansas","Little Rock","🚛 retail HQ · 🌾 agriculture","🌊 Mississippi river · 🌲 Ozarks",3.0,42],
["TN",6,3,"R",0,"Tennessee","Nashville","🚗 autos · 🎸 music","⛰️ Smokies · 🌊 Mississippi",7.1,38],
["NC",8,3,"R",1,"North Carolina","Raleigh","🏦 banking · 💻 tech","🌊 Atlantic · ⛰️ Appalachians",10.8,12],
["MD",9,3,"D",0,"Maryland","Annapolis","🔬 biotech · ⚓ ports","🌊 Chesapeake Bay",6.2,-30],
["DE",10,3,"D",0,"Delaware","Dover","🏦 finance · 🧪 chemicals","🌊 Atlantic coast",1.0,-20],
["OK",4,4,"R",0,"Oklahoma","Oklahoma City","🛢️ oil & gas · 🐄 cattle","🌾 plains · 🌪️ tornado alley",4.0,48],
["LA",5,4,"R",0,"Louisiana","Baton Rouge","🛢️ petrochemicals · ⚓ ports","🌊 Gulf coast · 🌀 hurricanes",4.6,36],
["MS",6,4,"R",0,"Mississippi","Jackson","🏭 manufacturing · 🌾 agriculture","🌊 Gulf coast · 🌊 Mississippi river",2.9,44],
["AL",7,4,"R",0,"Alabama","Montgomery","🚗 autos · 🚀 space","🌊 Gulf coast · 🌲 forests",5.1,46],
["SC",8,4,"R",0,"South Carolina","Columbia","🏭 manufacturing · ⚓ ports","🌊 Atlantic coast",5.4,34],
["DC",9,4,"D",0,"Washington, DC","— capital","🏛️ federal government","🏙️ capital district",0.7,-55],
["TX",4,5,"R",0,"Texas","Austin","🛢️ energy · 💻 tech · 🚀 space","🚧 Mexico border (Rio Grande) · 🌊 Gulf",30.0,30],
["GA",8,5,"R",1,"Georgia","Atlanta","🚛 logistics · 🎬 film","🌲 forests · ⚓ Savannah port",11.0,14],
["FL",8,6,"R",0,"Florida","Tallahassee","🏖️ tourism · 🚀 space","🌴 peninsula · 🌀 hurricanes",22.6,22],
["AK",0,6,"R",0,"Alaska","Juneau","🛢️ oil · 🐟 fishing","❄️ arctic · ⛰️ Denali",0.7,32],
["HI",1,7,"D",0,"Hawaii","Honolulu","🏖️ tourism · ⚓ defence","🏝️ Pacific islands · 🌋 volcanoes",1.4,-34]
];
var US=US_RAW.map(function(r){return{country:"US",a:r[0],x:r[1],y:r[2],winner:r[3],swing:!!r[4],n:r[5],cap:r[6],
  ind:r[7],geo:r[8],pop:r[9],ideo:r[10],border:["CA","AZ","NM","TX"].indexOf(r[0])>=0,
  res:r[8],dev:r[3]==="D"?82:74,unemp:4.2,out:Math.round(r[9]*3.2),mig:0,ret:1,vol:.4,share:0,sharePriv:0,shareGov:0,invPriv:0,invGov:0,sent:60,occ:null};});

/* ===== US ELECTION MAP DATA =====
   ev = electoral votes (2024 allocation, total 538, 270 to win).
   lean0 = baseline Dem margin in points (+ = Dem, − = Rep), approx. 2024.
   sens = issue sensitivities 0–3: how strongly policies move this state. */
var US_EV={AL:9,AK:3,AZ:11,AR:6,CA:54,CO:10,CT:7,DE:3,DC:3,FL:30,GA:16,HI:4,ID:4,IL:19,IN:11,IA:6,
 KS:6,KY:8,LA:8,ME:4,MD:10,MA:11,MI:15,MN:10,MS:6,MO:10,MT:4,NE:5,NV:6,NH:4,NJ:14,NM:5,NY:28,
 NC:16,ND:3,OH:17,OK:7,OR:8,PA:19,RI:4,SC:9,SD:3,TN:11,TX:40,UT:6,VT:3,VA:13,WA:12,WV:4,WI:10,WY:3};
var US_LEAN={NV:-3,WI:-0.9,MI:-1.4,PA:-1.7,AZ:-5.5,NC:-3.2,GA:-2.2,TX:-13.7,FL:-13.1,OH:-11.2,IA:-13.2,
 VA:5.7,MN:4.5,NH:2.8,ME:6.9,CO:11,NM:6,NE:-20.5,KS:-16.1,MO:-10.2,IN:-18.9,SC:-17.9,AK:-13.1,
 CA:20.1,NY:12.6,IL:11,NJ:5.9,WA:18.8,OR:14.4,MA:25.2,MD:28.5,CT:14.5,DE:14.6,RI:13.9,VT:31.6,
 HI:23.2,DC:84,UT:-21.6,ID:-36.2,WY:-45.8,MT:-20.1,ND:-36.6,SD:-29.2,OK:-34.3,AR:-30.6,LA:-22,
 MS:-23.6,AL:-30.5,TN:-29.7,KY:-30.5,WV:-41.9};
var US_REGION={WA:"Pacific",OR:"Pacific",CA:"Pacific",AK:"Pacific",HI:"Pacific",NV:"West",ID:"Mountain",
 MT:"Mountain",WY:"Mountain",UT:"Mountain",CO:"Mountain",AZ:"Mountain",NM:"Mountain",
 ND:"Midwest",SD:"Midwest",NE:"Midwest",KS:"Midwest",MN:"Midwest",IA:"Midwest",MO:"Midwest",
 WI:"Midwest",IL:"Midwest",MI:"Midwest",IN:"Midwest",OH:"Midwest",
 TX:"South",OK:"South",AR:"South",LA:"South",MS:"South",AL:"South",GA:"South",FL:"South",
 SC:"South",NC:"South",TN:"South",KY:"South",VA:"South",WV:"South",MD:"South",DE:"South",DC:"South",
 PA:"Northeast",NY:"Northeast",NJ:"Northeast",CT:"Northeast",RI:"Northeast",MA:"Northeast",
 VT:"Northeast",NH:"Northeast",ME:"Northeast"};
var US_COASTAL="WA OR CA AK HI TX LA MS AL FL GA SC NC VA MD DE NJ NY CT RI MA NH ME".split(" ");
var SENS_KEYS=["green","fossil","immigration","trade","agriculture","welfare","security","education","fiscal","manufacturing"];
var SENS_LABEL={green:"🌱 green",fossil:"⛏️ fossil",immigration:"🚧 border",
 trade:"📦 trade",agriculture:"🌾 farm",welfare:"🧑‍🤝‍🧑 welfare",
 security:"🛡️ security",education:"🎓 edu/tech",fiscal:"💳 fiscal",
 manufacturing:"🏭 manuf."};
var SENS_OVERRIDE={
 CA:{green:3,education:3,immigration:2,agriculture:2},NV:{green:3,welfare:2,immigration:1},
 AZ:{green:2,welfare:3,immigration:3},CO:{green:2,education:2},TX:{fossil:3,immigration:3,security:2,trade:2},
 PA:{fossil:2,manufacturing:3,trade:2},WV:{fossil:3,welfare:3},ND:{fossil:3,agriculture:3},
 WY:{fossil:3,agriculture:1},OK:{fossil:3},LA:{fossil:3,trade:2},AK:{fossil:3},
 MI:{manufacturing:3,trade:3,education:1},OH:{manufacturing:3,trade:2},WI:{agriculture:2,manufacturing:2},
 IA:{agriculture:3,trade:2},FL:{welfare:3,immigration:2},VA:{security:3,education:2},
 NC:{security:2,manufacturing:2,education:1},NM:{green:2,immigration:2,security:2},
 WA:{green:2,education:3,trade:2},OR:{green:2,education:1},MA:{education:3,green:1},
 NY:{education:2,fiscal:2,immigration:1},IL:{manufacturing:2,agriculture:2,trade:2},
 GA:{manufacturing:2,education:1,immigration:1},MN:{agriculture:2,education:2,welfare:1},
 KS:{agriculture:3,fiscal:2},NE:{agriculture:3,fiscal:2},MS:{welfare:3,agriculture:1},
 AL:{manufacturing:2,security:1},SC:{manufacturing:2,security:1},UT:{green:1,education:1,fiscal:2},
 NH:{fiscal:3,education:1},ME:{welfare:2,green:1},VT:{green:2,welfare:2},HI:{green:2,welfare:1},
 DC:{education:2,security:1},MD:{education:2,security:2},NJ:{education:2,fiscal:2,trade:1}};
US.forEach(function(st){
  st.ev=US_EV[st.a]||3;
  st.lean0=US_LEAN[st.a]!=null?US_LEAN[st.a]:clamp(-st.ideo*0.62,-38,38);
  st.structLean=st.lean0;
  st.region=US_REGION[st.a]||"—";
  st.coastal=US_COASTAL.indexOf(st.a)>=0;
  st.urban=st.pop>=8?"🏙️ urban":st.pop<2?"🌾 rural":"🏘️ mixed";
  var txt=(st.ind+" "+st.geo).toLowerCase(),sens={};
  SENS_KEYS.forEach(function(k){sens[k]=0;});
  if(/energy|oil|coal|gas|shale/.test(txt))sens.fossil=2;
  if(/tech|chips|biotech|universities|labs|data/.test(txt))sens.education=2;
  if(/autos|manufacturing|steel/.test(txt))sens.manufacturing=2;
  if(/agriculture|corn|wheat|dairy|cattle|farmland|potatoes/.test(txt))sens.agriculture=2;
  if(/defence|defense|space/.test(txt))sens.security=2;
  if(/tourism/.test(txt))sens.welfare=Math.max(sens.welfare,1);
  if(/finance|insurance/.test(txt))sens.fiscal=1;
  if(st.border)sens.immigration=3;
  if(st.lean0<-18)sens.fiscal=Math.max(sens.fiscal,2);
  if(st.lean0>15)sens.green=Math.max(sens.green,1);
  var ov=SENS_OVERRIDE[st.a]||{};
  Object.keys(ov).forEach(function(k){sens[k]=Math.max(sens[k],ov[k]);});
  st.sens=sens;
  st.dev0=st.dev;st.unemp0=st.unemp;st.out0=st.out;st.ideo0=st.ideo;
});
var swingSort="ev";
var STANCES=[
{id:"market",icon:"📈",name:"Market",ideo:58,desc:"💸 low tax · 💼 invest · 🚧 tough",fx:"◆ deals cheaper · 🚧 hurts 👍▲ · 🤝 starts low",appr:50,rel:-6,immSens:1.5,invDisc:.9},
{id:"balanced",icon:"⚖️",name:"Balanced",ideo:12,desc:"⚖️ centre · 🤝 deals+aid · 🚧 steady",fx:"— no big ± · 🤝 easiest",appr:54,rel:10,immSens:1.0,invDisc:1.0},
{id:"interv",icon:"🏛️",name:"Interventionist",ideo:-34,desc:"🏛️ state-led · 🎁 aid · 🚧 softer",fx:"🧭 close 🇲🇽 → 🤝 easier · 💸 spend → 👍▲",appr:52,rel:22,immSens:.6,invDisc:1.05}
];
/* Budget sectors. ties: value poles this sector works best under —
   spending efficiency scales with how strongly US values lean that way.
   base = neutral allocation % the impact formulas are calibrated around. */
/* min = soft floor %: below it the sector 🛟 reserve drains and effect
   falls nonlinearly; 0% + 🛟0 = 🚨 crisis (crisisFx) until restored ≥ min.
   🏦 idle Investment Reserve fund is separate (min 0, exempt). */
var BUDGET_CATS=[
{id:"debt",icon:"💳",name:"Debt",base:14,min:5,fx:"💳 interest▼ · room▲ · 👍—",
 crisisFx:"🚨 💳 default scare · interest▲▲ · 🏢😊▼▼ · 👍▼",
 ties:[{v:"econ",side:0},{v:"trade",side:0}]},
{id:"infra",icon:"🛣️",name:"Infrastructure",base:18,min:8,fx:"📈 growth▲ · 👍▲ · 🇲🇽 dev▲",
 crisisFx:"🚨 🛣️ decay · 📈▼ · 🏙️ dev▼ · 💥 failures · 👍▼",
 ties:[{v:"fed",side:1},{v:"trade",side:0}]},
{id:"education",icon:"🎓",name:"Education",base:16,min:8,fx:"🎓 human cap▲ slow · 💰▲ · 🕵▲",
 crisisFx:"🚨 🎓 cap.▼▼ · 📈▼ slow · 👍▼",
 ties:[{v:"secular",side:0},{v:"media",side:0}]},
{id:"social",icon:"🧑‍🤝‍🧑",name:"Social / Welfare",base:24,min:12,fx:"👍▲▲ · stability▲ · 🔥▼",
 crisisFx:"🚨 🧑‍🤝‍🧑 poverty/unrest · 👍▼▼ · 🏛️⚠️▲",
 ties:[{v:"econ",side:1},{v:"imm",side:0}]},
{id:"security",icon:"🛡️",name:"National Security",base:18,min:8,fx:"🚧▲ · 🪖/🕵▲ · 🔥▼",
 crisisFx:"🚨 🚧 border loose · 🚧 flow▲▲ · 🪖/🕵▼ · 🇲🇽⚔ incursion risk",
 ties:[{v:"civil",side:1},{v:"imm",side:1}]},
{id:"energy",icon:"⚡",name:"Energy",base:10,min:6,fx:"⚡ supply/price · 📈 jobs · 🔌 independence · 🌱 toggle ↓",
 crisisFx:"🚨 ⚡ blackouts · ⛏️▲ · 🔥▲ · 📈▼ · 👍▼",
 ties:[{v:"green",side:0},{v:"green",side:1},{v:"econ",side:0},{v:"econ",side:1},{v:"trade",side:0},{v:"secular",side:0}]}
];
function catById(id){return BUDGET_CATS.filter(function(c){return c.id===id;})[0];}
/* ===== SOCIAL VALUES (Victoria 3-style binary pairs) =====
   side 0 = left label, side 1 = right label. sal = salience to Mexico (1-3, hidden until intel).
   usStart per stance, mxStart = game setup. fx[side] = US mechanical effect text. */
var VALUES=[
{id:"trade",icon:"📦",a:"Free Trade",b:"Protectionism",sal:3,
 us:{market:0,balanced:0,interv:1},mx:0,
 fx:["💼 price−5% · 💵+5%","🧾 +$1.2bn/mo · 💼 price+5%"]},
{id:"econ",icon:"🏭",a:"Market Economy",b:"State-led Economy",sal:2,
 us:{market:0,balanced:0,interv:1},mx:1,
 fx:["💰 +$0.8bn/mo","👍 target+2 · 💰−$0.4bn/mo"]},
{id:"imm",icon:"🚧",a:"Open Immigration",b:"Restrictive Immigration",sal:3,
 us:{market:1,balanced:0,interv:0},mx:0,
 fx:["🚧 flow+8 · 💰+$0.6bn/mo","🚧 flow−8"]},
{id:"fed",icon:"🏛️",a:"Federalism",b:"Centralism",sal:1,
 us:{market:0,balanced:0,interv:1},mx:1,
 fx:["🧭 drift+25%","😠 demands+15% · 👍+1"]},
{id:"secular",icon:"🕊️",a:"Secular State",b:"Religious Authority",sal:1,
 us:{market:1,balanced:0,interv:0},mx:0,
 fx:["🇲🇽 😊 drift▲","👍 target+1.5"]},
{id:"media",icon:"📰",a:"Media Pluralism",b:"State-directed Media",sal:2,
 us:{market:0,balanced:0,interv:0},mx:1,
 fx:["🕵 exposure+2 · 👍+1","🧭 pull+20% · 👍−1"]},
{id:"civil",icon:"⚖️",a:"Civil Liberties",b:"Security-first Order",sal:2,
 us:{market:1,balanced:0,interv:0},mx:1,
 fx:["🔥 growth−20% · 🕵 exposure+2","🔥 growth−25% · 🇲🇽 😊▼"]},
{id:"green",icon:"🌱",a:"Green Transition",b:"Resource-led Growth",sal:2,
 us:{market:1,balanced:0,interv:0},mx:1,
 fx:["⛏️ 💵−8% · 🇲🇽 😊▲","⛏️ 💵+8% · 😠 drift▲"]}
];
function valById(id){return VALUES.filter(function(v){return v.id===id;})[0];}
/* pole medallion icons [left,right], starting lean strength [US,MX] 0..1,
   scenic banner hues (CSS gradients only — no copied artwork) */
var VAL_POLE_ICON={trade:["📦","🧾"],econ:["🏪","🏛️"],imm:["🚪","🧱"],fed:["🏘️","🏛️"],
  secular:["🔬","⛪"],media:["📰","📺"],civil:["🕊️","🛡️"],green:["🌱","⛏️"]};
var VAL_STR0={trade:[.55,.58],econ:[.48,.46],imm:[.62,.40],fed:[.38,.50],
  secular:[.30,.34],media:[.44,.42],civil:[.52,.48],green:[.36,.52]};
var VAL_SCENE={trade:[188,32],econ:[222,262],imm:[24,210],fed:[150,262],
  secular:[262,42],media:[210,330],civil:[160,8],green:[130,36]};
/* ================= POLITICS: parties, elections, impeachment =================
   10-year game (120 months of 30 days). Five must-win presidential elections
   at the end of Years 2/4/6/8/10; winning the 5th wins the game. */
var TOTAL_DAYS=3600, ELECTION_EVERY=720;
var PARTIES={
 D:{id:"D",icon:"🔵",name:"Democrat",short:"Dem",color:"#4a90d9",
    platform:{trade:0,econ:1,imm:0,fed:1,secular:0,media:0,civil:0,green:0}},
 R:{id:"R",icon:"🔴",name:"Republican",short:"Rep",color:"#e0554d",
    platform:{trade:1,econ:0,imm:1,fed:0,secular:1,media:1,civil:1,green:1}}};
function otherParty(p){return p==="D"?"R":"D";}
var CAND_NAMES=["Alex Morgan","Jordan Reyes","Sam Whitaker","Casey Nolan","Robin Alvarez","Jamie Thornton",
 "Taylor Brooks","Morgan Ellis","Riley Chen","Avery Dawson","Quinn Harper","Dana Whitfield",
 "Chris Delgado","Pat Sandoval","Lee Harrington","Noel Fitzgerald","Skyler Boone","Frankie Delgado",
 "Marion Cole","Victor Hale","Elena Vasquez","Marcus Webb","Priya Nair","Tom Beckett"];
var CAND_TRAITS=["charismatic","policy wonk","populist streak","steady manager","media-savvy","base favourite",
 "moderate bridge-builder","fiery debater","quietly competent","outsider energy"];
function makeCandidate(party,avoid){
  var pool=CAND_NAMES.filter(function(n){return avoid.indexOf(n)<0;});
  var name=pool[Math.floor(rnd()*pool.length)];
  var platform={},base=PARTIES[party].platform;
  VALUES.forEach(function(v){platform[v.id]=base[v.id];});
  // each candidate deviates from the party line on 1-2 values
  var flips=1+Math.floor(rnd()*2);
  for(var i=0;i<flips;i++){var v=VALUES[Math.floor(rnd()*VALUES.length)];
    platform[v.id]=1-platform[v.id];}
  return{name:name,party:party,popularity:Math.round(43+rnd()*15),
    quality:Math.round(40+rnd()*35),trait:CAND_TRAITS[Math.floor(rnd()*CAND_TRAITS.length)],
    homeRegion:["West","Midwest","South","Northeast","Mountain","Pacific"][Math.floor(rnd()*6)],
    platform:platform};
}
function platformLabel(cand){
  return VALUES.map(function(v){return v.icon+" "+(cand.platform[v.id]===0?v.a:v.b);}).join(" · ");
}
/* ================= SEEDED RNG ================= */
// All game randomness goes through rnd(). Same seed + same actions = same game.
// Add ?seed=123 to the URL to replay a game; otherwise each new game gets a fresh seed.
var RNG={seed:0,s:0};
function rngSeed(n){RNG.seed=n>>>0;RNG.s=RNG.seed;}
function nextSeed(){
  var m=/[?&]seed=(\d+)/.exec(location.search);
  if(m)return Number(m[1])>>>0;
  return ((Date.now()%4294967296)^Math.floor(Math.random()*4294967296))>>>0;}
function rnd(){ // mulberry32
  var t=RNG.s=(RNG.s+0x6D2B79F5)|0;
  t=Math.imul(t^(t>>>15),1|t);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return((t^(t>>>14))>>>0)/4294967296;}
rngSeed(nextSeed());

/* ================= STATE ================= */
var G=null,speed=0,timer=null,mapMode="political",sortMode="share",
  dossierCountry="US",dossierTab="overview",pendingStance="balanced",pendingEvent=null,
  sheetKind="",selected=null,pendingReform=null,valuesCountry="US",selectedValue=null,pendingParty="D",
  pendingInvest=null,investTab="MX";
function freshGame(stance,party){ party=party||"D";rngSeed(nextSeed());
  US.forEach(function(s){s.structLean=s.lean0;s.invPriv=0;s.invGov=0;
    s.dev=s.dev0;s.unemp=s.unemp0;s.out=s.out0;s.ideo=s.ideo0;});
  MX.forEach(function(s){s.share=0;s.sharePriv=0;s.shareGov=0;s.sent=8;s.occ=null;s.extractCd=0;
    if(s.ideo0==null){s.ideo0=s.ideo;s.dev0=s.dev;s.unemp0=s.unemp;s.out0=s.out;s.mig0=s.mig;}
    s.ideo=s.ideo0;s.dev=s.dev0;s.unemp=s.unemp0;s.out=s.out0;s.mig=s.mig0;});
  var vUS={},vMX={},sUS={},sMX={};
  VALUES.forEach(function(v){vUS[v.id]=v.us[stance.id];vMX[v.id]=v.mx;
    sUS[v.id]=clamp(VAL_STR0[v.id][0]+(stance.id==="balanced"?-0.12:0.08),0.08,0.9);
    sMX[v.id]=VAL_STR0[v.id][1];});
  return{day:0,month:0,stance:stance,usIdeo:stance.ideo,treasury:120,influence:12,approval:stance.appr,
    relation:stance.rel,debt:820,humanCap:52,budget:{debt:14,infra:17,education:16,social:21,security:17,energy:10,reserve:5},
    reserveFund:15,privCap:34,privConf:stance.id==="market"?62:stance.id==="interv"?46:55,
    budgetStrain:0,invDebt:0,cumPrivInv:0,cumGovInv:0,lastPrivDiv:0,lastGovDiv:0,lastReserveIn:2,
    // 🛟 per-sector capacity reserve (≠ 🏦 idle fund) + 🚨 crisis latch/damage
    sectorReserve:{debt:50,infra:50,education:50,social:50,security:50,energy:50},
    sectorCrisis:{},sectorDamage:{},sectorCrisisDays:{},sectorWarned:{},
    incursion:null,incursionCd:0,
    cumDiv:0,cumMexGain:0,cumAid:0,grievance:0,immigration:100,lastDiv:0,lastNet:0,lastExtract:0,
    windfallTax:0,tradeDeal:0,jointBorder:0,tariff:0,cooldowns:{},demandCooldown:0,log:[],over:false,
    continued:false,lastRelParts:[],mexGovIdeo:-30,valuesUS:vUS,valuesMX:vMX,vStrUS:sUS,vStrMX:sMX,reformCd:0,
    surveillance:0,survCd:0,spyLvl:0,spyHeat:0,covertCd:0,militarise:0,borderMil:0,disruption:0,ceasefire:0,
    mexShiftCount:0,
    // ⚡ Energy: green development is a policy toggle; greenStock builds/decays slowly
    greenDev:stance.id==="interv",greenStock:stance.id==="interv"?28:12,energyMomentum:0,
    // 🗳️ politics
    party:party,presidentName:"You",presidentIsPlayer:true,presidentTerms:1,partySinceDay:0,
    electionsWon:0,electionsHeld:0,nextElectionDay:ELECTION_EVERY,seasonWarnedFor:0,
    chosenPath:null,decisionFor:0,defectRejectedFor:0,campaignBoost:0,
    campaignCounts:{rally:0,ads:0,debate:0},campaignCds:{rally:0,ads:0,debate:0},
    candidates:null,defectorDebuff:0,defections:0,
    history:[{name:"You",party:party,fromDay:0,how:"elected"}],
    scandalHeat:0,whipShield:0,whipCd:0,whipUses:0,impeachWarned:false,impeachDue:false,impeachImmunity:0,
    endKind:null,stateCampaign:{},swingSet:{},projWinners:{},marginYearAgo:{},
    lastElectionWinners:{},lastResults:null,
    // 📈 economy: growth/inflation/Fed (🏦 independent — player cannot set the rate)
    econ:{growth:2.2,infl:2.6,fed:3.75,unemp:4.2,wage:3.4,raw:100,expect:2.4,
      rawSupply:14,nextFed:45,lastFed:"—",parts:null,
      hist:[{g:2.2,i:2.6,f:3.75}]}};
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
/* ◆/mo vs 👍 approval: NON-LINEAR, asymmetric logistic 1.6/(1+exp(-(👍-45)/10)).
   Unpopular = almost no influence (25%→+0.2 · 35%→+0.4 · 50%→+1.0 baseline),
   popular hits a low legal ceiling (60%→+1.3 · 75%→+1.5 · max ≈+1.6 ⚖️).
   Defector debuff then cuts the gain by up to 45%. Start ◆12, cap ◆24, prorated daily. */
function influenceBaseRate(){return G?1.6/(1+Math.exp(-(G.approval-45)/10)):1;}
function influenceRate(){return influenceBaseRate()*(1-Math.min(0.45,(G?G.defectorDebuff:0)*0.025));}
function fmt(n,d){return (n<0?"−":"")+"$"+Math.abs(n).toFixed(d==null?0:d)+"bn";}
function sgn(n,d){return (n>0?"+":"")+n.toFixed(d==null?0:d);}
var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dateStr(){var m=Math.floor(G.day/30);return (G.day%30+1)+" "+MONTHS[m%12]+" Y"+(1+Math.floor(m/12));}
function durStr(days){if(days<=0)return"—";if(days<30)return days+"d";var mo=Math.ceil(days/30);return mo+"mo";}
function toast(t){var e=document.getElementById("toast");e.textContent=t;e.style.display="block";clearTimeout(e._t);e._t=setTimeout(function(){e.style.display="none";},2800);}
function news(t){G.log.unshift({d:G.day,t:t});if(G.log.length>160)G.log.pop();document.getElementById("ticker").textContent="📰 "+t;}
function hint(t){document.getElementById("hint").textContent="💡 "+t;}
/* ================= DERIVED ================= */
function mexIdeo(){var p=0,s=0;MX.forEach(function(x){p+=x.pop;s+=x.pop*x.ideo;});return s/p;}
function gap(){return Math.abs(G.usIdeo-mexIdeo());}
function weightedShare(){var p=0,s=0;MX.forEach(function(x){p+=x.pop;s+=x.pop*x.share;});return s/p;}
function borderShare(){var p=0,s=0;MX.forEach(function(x){if(x.border){p+=x.pop;s+=x.pop*x.share;}});return p?s/p:0;}
function southShare(){var names=["Chiapas","Oaxaca","Guerrero","Veracruz","Puebla"];var p=0,s=0;
  MX.forEach(function(x){if(names.indexOf(x.n)>=0){p+=x.pop;s+=x.pop*x.share;}});return s/p;}
function equityUS(){var t=G.cumDiv+G.cumMexGain;return t>0.5?100*G.cumDiv/t:0;}
/* ===== INVESTMENT CHANNELS =====
   🏢 Direct private investment: government steers private capital with ◆ influence.
      Limited by private-capital capacity (regenerates) + confidence; returns flow
      mainly to the private economy (treasury keeps a 25% tax slice), control /
      ideology pull is weaker (×0.55), diplomatic friction abroad is lower.
   🏛️ Government investment: state ownership — stronger control (×1.15), revenue
      to the treasury, but paid from one of THREE funding sources chosen per deal:
      (1) current budget — squeezes sector spending (fiscal strain, settles ~3mo),
      (2) accumulated Investment Reserve — idle budget % saved up, no new strain,
      (3) raise extra funds — new debt + issuance fee + future interest. */
function syncShare(s){s.share=(s.sharePriv||0)+(s.shareGov||0);return s.share;}
function setShareTotal(s,total){total=clamp(total,0,80);var cur=s.share||0;
  if(cur>0.0001){var f=total/cur;s.sharePriv*=f;s.shareGov*=f;}
  else{s.sharePriv=0;s.shareGov=0;}return syncShare(s);}
function reduceShare(s,pts){pts=Math.min(pts,s.share||0);
  if(pts<=0||!s.share)return{gov:0,priv:0};
  var f=(s.share-pts)/s.share,cut={gov:s.shareGov*(1-f),priv:s.sharePriv*(1-f)};
  s.shareGov*=f;s.sharePriv*=f;syncShare(s);return cut;}
function shareW(key,filter){var p=0,t=0;MX.forEach(function(x){
  if(filter&&!filter(x))return;p+=x.pop;t+=x.pop*(x[key]||0);});return p?t/p:0;}
function govShareW(){return shareW("shareGov");}
function privShareW(){return shareW("sharePriv");}
function controlShareW(){return govShareW()*1.15+privShareW()*0.55;}
function borderJobsShare(){return shareW("shareGov",function(x){return x.border;})+
  0.9*shareW("sharePriv",function(x){return x.border;});}
function southJobsShare(){var names=["Chiapas","Oaxaca","Guerrero","Veracruz","Puebla"];
  var f=function(x){return names.indexOf(x.n)>=0;};
  return shareW("shareGov",f)+0.9*shareW("sharePriv",f);}
function reserveInflow(){return 40*(G.budget.reserve||0)/100;} // $bn/mo from idle %
function budgetRoom(){return Math.max(0,14-(G.budgetStrain||0));} // current-budget room $bn
function strainMul(){return 1-Math.min(0.15,(G.budgetStrain||0)*0.006);}
function debtFeePct(){ // issuance fee % — fiscal health, confidence, overuse, 💳🚨
  return clamp(0.8+G.debt/650+(G.invDebt||0)/110+(G.treasury<0?1.6:0)-G.privConf/70
    +2.5*crisisScale("debt"),0.4,9);}
function fedInterestMul(){return G&&G.econ?clamp(0.55+G.econ.fed*0.12,0.55,1.75):1;} // 🏦 3.75%→×1
function invDebtInterest(){return (G.invDebt||0)*0.0022*budgetEffects().interestMul*fedInterestMul();}
function privConfTarget(){
  var econ=G.valuesUS.econ===0?8*G.vStrUS.econ:-7*G.vStrUS.econ;
  var trade=G.valuesUS.trade===0?6*G.vStrUS.trade:-5*G.vStrUS.trade;
  var rr=G.econ?G.econ.fed-G.econ.infl:1.15;
  return clamp(42+(G.approval-50)*0.35+G.relation*0.08+econ+trade
    -18*crisisScale("debt")-5*crisisScale("social")-4*crisisScale("energy")
    -Math.max(0,rr-1)*3+Math.max(0,0.5-rr)*2
    +(G.treasury<0?-10:G.treasury>80?4:0)-G.grievance*0.08
    +(G.stance.id==="market"?5:G.stance.id==="interv"?-4:0),5,95);}
function privCapMax(){var rr=G&&G.econ?G.econ.fed-G.econ.infl:1.15;
  return (38+G.privConf*0.45)*(1-clamp((rr-1)*0.04,-0.08,0.22));} // 🏦 real rate → 🏢 capacity
function privEff(){ // how much share/stock $1 of steered private capital buys
  var econ=G.valuesUS.econ===0?0.10*G.vStrUS.econ:-0.09*G.vStrUS.econ;
  var trade=G.valuesUS.trade===0?0.06*G.vStrUS.trade:-0.05*G.vStrUS.trade;
  return clamp(0.80+G.privConf/240+econ+trade
    +(G.stance.id==="market"?0.05:G.stance.id==="interv"?-0.04:0),0.65,1.35);}
function privCostInf(amt){return Math.max(1,Math.round(amt*0.16));}
function usInvTotals(){var pr=0,gv=0;US.forEach(function(x){pr+=x.invPriv||0;gv+=x.invGov||0;});
  return{priv:pr,gov:gv,total:pr+gv};}
function splitBarHTML(priv,gov,totalLabel){
  var tot=priv+gov;
  return '<div class="splitbar" aria-label="'+totalLabel+'"><i class="sp-priv" style="width:'+
    (tot>0?priv/tot*100:0).toFixed(1)+'%"></i><i class="sp-gov" style="width:'+
    (tot>0?gov/tot*100:0).toFixed(1)+'%"></i></div>';}
function occupied(){return MX.filter(function(s){return s.occ&&!s.occ.integrated;});}
function controlled(){return MX.filter(function(s){return s.occ;});}
function intelOn(){return G.surveillance>0||G.spyLvl>=2;}
function relGain(x){return x*(1+0.15*G.spyLvl);} // spy network makes diplomacy land better
/* values alignment */
function valuesNet(){var net=0,matches=0,clashes=0;
  VALUES.forEach(function(v){if(G.valuesUS[v.id]===G.valuesMX[v.id]){net+=0.20*v.sal;matches++;}
    else{net-=0.24*v.sal;clashes++;}});
  return{net:net,matches:matches,clashes:clashes};}
function relationCap(){var vn=valuesNet();return clamp(52+vn.net*9,8,95);}
function usVal(id){return G.valuesUS[id];}
/* ===== value-alignment efficiency =====
   A sector tied to poles the country leans toward (side matches, strength
   high) gets more effect per $; leaning away wastes money. ×0.75–×1.35. */
/* ⚡ Energy efficiency depends on the green-development toggle:
   conventional energy aligns with Resource-led Growth + Market Economy + Free Trade;
   developing green industry aligns with Green Transition + Secular State (innovation)
   + State-led Economy (communal investment). */
function energyTies(green){
  return green?[{v:"green",side:0},{v:"secular",side:0},{v:"econ",side:1}]
              :[{v:"green",side:1},{v:"econ",side:0},{v:"trade",side:0}];
}
function catTies(cat,greenOverride){
  if(cat.id==="energy"){
    var green=greenOverride!=null?greenOverride:(G?G.greenDev:false);
    return energyTies(green);
  }
  return cat.ties;
}
function sectorEff(cat,sideOverride,strOverride,greenOverride){
  var lean=0,aligned=[],clashing=[];
  catTies(cat,greenOverride).forEach(function(t){
    var v=valById(t.v);
    var side=sideOverride&&sideOverride[t.v]!=null?sideOverride[t.v]:G.valuesUS[t.v];
    var str=strOverride&&strOverride[t.v]!=null?strOverride[t.v]:G.vStrUS[t.v];
    if(side===t.side){lean+=str;aligned.push(t.side===0?v.a:v.b);}
    else{lean-=str;clashing.push(side===0?v.a:v.b);}
  });
  lean/=cat.ties.length;
  return{mult:clamp(1+0.45*lean,0.75,1.35),lean:lean,aligned:aligned,clashing:clashing};
}
/* ===== 🛟 SECTOR RESERVE + 🚨 CRISIS =====
   🛟 (0–100, start 50) builds at/above min%, drains below it (0% fastest).
   While 🛟 lasts it fills part of the shortfall, so a brief dip is absorbed;
   0% + 🛟0 latches a 🚨 crisis until spending is restored ≥ min, after
   which damage (and a fading debuff) decays slowly as 🛟 rebuilds. */
function sectorReserve(id){return G&&G.sectorReserve?(G.sectorReserve[id]||0):50;}
function sectorDrainPerMo(id){var c=catById(id),pct=G?G.budget[id]:c.base;
  return pct>=c.min?0:2.5+(c.min-pct)*1.35+(pct===0?3:0);}
function sectorBuildPerMo(id){var c=catById(id),pct=G?G.budget[id]:c.base;
  return pct<c.min?0:Math.min(8,1.8+(pct-c.min)*0.32);}
function crisisScale(id){ // 0 none · ~0.5–1.35 in crisis · fading tail after
  if(!G||!G.sectorDamage)return 0;
  var d=G.sectorDamage[id]||0;
  if(G.sectorCrisis&&G.sectorCrisis[id])return clamp(Math.max(d,35)/70,0.5,1.35);
  return clamp(d/160,0,0.6);}
function sectorStatus(id){
  var c=catById(id),pct=G.budget[id],res=sectorReserve(id);
  var drain=sectorDrainPerMo(id),crisis=!!(G.sectorCrisis&&G.sectorCrisis[id]);
  return{cat:c,pct:pct,min:c.min,reserve:res,under:pct<c.min,crisis:crisis,
    damage:(G.sectorDamage&&G.sectorDamage[id])||0,scale:crisisScale(id),
    drainPerMo:drain,buildPerMo:sectorBuildPerMo(id),
    monthsToEmpty:drain>0?res/drain:Infinity};}
function crisisSectors(){return BUDGET_CATS.filter(function(c){
  return G&&G.sectorCrisis&&G.sectorCrisis[c.id];});}
function warnSectors(){return BUDGET_CATS.filter(function(c){var st=sectorStatus(c.id);
  return st.crisis||(st.under&&st.monthsToEmpty<4);});}
function effShare(id){var c=catById(id),m=sectorEff(c).mult,pct=G.budget[id];
  var fill=Math.max(0,c.min-pct)*m*(sectorReserve(id)/100)*0.85; // 🛟 fills shortfall
  return pct*m+fill;}
function rootEff(id){var c=catById(id);
  var root=Math.sqrt(Math.max(0,effShare(id))/c.base)*strainMul();
  if(G.budget[id]<c.min) // nonlinear fall below the floor
    root*=0.62+0.38*Math.pow(Math.max(0,G.budget[id])/c.min,1.4);
  return root;}
/* All sector impacts in one place — tick and Budget UI read the same numbers.
   sqrt() = diminishing returns: doubling a sector never doubles its effect,
   and cutting below base hurts (underfunding penalties). */
function budgetEffects(){
  var r={};
  BUDGET_CATS.forEach(function(c){r[c.id]={eff:sectorEff(c),root:rootEff(c.id)};});
  // ⚡ Energy: conventional = cheap energy + fossil/industrial jobs now, pollution pressure;
  // 🌱 green development = transition cost early, then green jobs / innovation / independence
  // as greenStock builds. Flipping the toggle reverses the stock target — momentum is wasted.
  var gs=G.greenStock, er=r.energy.root;
  var cr={debt:crisisScale("debt"),infra:crisisScale("infra"),
    education:crisisScale("education"),social:crisisScale("social"),
    security:crisisScale("security"),energy:crisisScale("energy")};
  var pollution=G.greenDev?clamp(2.2-gs*0.03,0,2.2):clamp(0.6+effShare("energy")*0.16,0,3.4);
  var independence=clamp(30+effShare("energy")*2.2+gs*0.38-26*cr.energy,0,98);
  var revEnergy=(er-1)*3.6+(G.greenDev?(gs-45)*0.018:0.9*er)-2.5*cr.energy;
  var apprEnergy=(er-1)*6+(G.greenDev?(gs-40)*0.045:1.8-pollution*0.55)-7*cr.energy;
  return{
    roots:r,crisis:cr,
    revInfra:(r.infra.root-1)*3.4-2.0*cr.infra, revEnergy:revEnergy,
    revEdu:(r.education.root-1)*0.8+(G.humanCap-52)*0.035-0.8*cr.education,
    apprSocial:(r.social.root-1)*20-12*cr.social,
    apprInfra:(r.infra.root-1)*9-5*cr.infra,
    apprEdu:(r.education.root-1)*5+(G.humanCap-52)*0.05-4*cr.education,
    apprEnergy:apprEnergy, apprSecurity:(r.security.root-1)*4-6*cr.security,
    apprCrisis:-6*cr.debt, // 💳 default scare (others ride their sector line)
    pollution:pollution, independence:independence,
    immSecurity:-26*(r.security.root-1)+34*cr.security,
    interestMul:1-clamp((r.debt.root-1)*0.30,-0.25,0.35)+0.9*cr.debt,
    debtPayMul:r.debt.eff.mult*(1-0.45*cr.debt),
    unrestAdj:-(r.security.root-1)*0.9-(r.social.root-1)*0.7
      +(G.greenDev?-gs*0.004:pollution*0.14)+0.8*cr.social+0.5*cr.security,
    exposureAdj:-(r.security.root-1)*4-(G.humanCap-52)*0.04+6*cr.security,
    invasionMul:1-clamp((r.security.root-1)*0.20,-0.18,0.28)+0.35*cr.security,
    hcTarget:clamp(28+effShare("education")*1.7+(G.greenDev?gs*0.09:0)-18*cr.education,12,92),
    devMul:(0.75+0.25*r.infra.root)*(1-0.3*cr.infra)
  };
}
/* Mexico's values matter too: US investment develops Mexican states faster
   when Mexico leans market/open (Free Trade + Market Economy). */
function mxInvestEff(){
  var lean=0;
  [{v:"trade",side:0},{v:"econ",side:0}].forEach(function(t){
    lean+=G.valuesMX[t.v]===t.side?G.vStrMX[t.v]:-G.vStrMX[t.v];});
  return clamp(1+0.30*(lean/2),0.8,1.25);
}
function priceParts(s){
  var base=s.out*0.055*(0.7+s.dev/200);
  var relM=clamp(1-G.relation/220,0.55,1.45);
  var gapM=1+gap()/350;
  var stanceM=G.stance.invDisc;
  var valM=usVal("trade")===0?0.95:1.05;
  var spyM=1-0.03*G.spyLvl;
  var milM=G.militarise>0?1.06:1;
  return{base:base,relM:relM,gapM:gapM,stanceM:stanceM,valM:valM,spyM:spyM,milM:milM,
    per1:base*relM*gapM*stanceM*valM*spyM*milM,banned:G.relation<=-60||!!s.occ};
}
function immigrationCalc(){
  var parts=[],flow=92;
  var press=0,p=0;MX.forEach(function(x){press+=x.pop*x.mig;p+=x.pop;});var avgMig=press/p;
  var baseAdd=(avgMig-58)*0.55;flow+=baseAdd;parts.push(["🇲🇽 push",baseAdd]);
  var b=-borderJobsShare()*1.15;flow+=b;parts.push(["🚧 border jobs ("+borderShare().toFixed(0)+"% owned 🏢"+shareW("sharePriv",function(x){return x.border;}).toFixed(0)+"/🏛️"+shareW("shareGov",function(x){return x.border;}).toFixed(0)+")",b]);
  var so=-southJobsShare()*0.55;flow+=so;parts.push(["🌴 south invest ("+southShare().toFixed(0)+"%)",so]);
  var be=budgetEffects(),bs=be.immSecurity;flow+=bs;
  parts.push(["🛡️ security "+G.budget.security+"% ×"+be.roots.security.eff.mult.toFixed(2)+
    (be.crisis.security>0.05?" 🚨 border loose":""),bs]);
  var secWeak=1-0.5*be.crisis.security; // 🪖/🚧 programmes understaffed in crisis
  if(G.jointBorder>0){flow-=12*secWeak;parts.push(["🤝 joint 🚧",-12*secWeak]);}
  if(G.borderMil>0){flow-=10*secWeak;parts.push(["🧱 border mil.",-10*secWeak]);}
  if(G.incursion&&G.incursion.stage==="contested"){
    flow+=18;parts.push(["🇲🇽⚔ "+G.incursion.a+" contested",18]);}
  var immV=usVal("imm")===0?8:-8;flow+=immV;
  parts.push([(usVal("imm")===0?"🚪 Open Imm.":"🧱 Restrictive Imm."),immV]);
  if(G.relation<-40){flow+=16;parts.push(["😠 🇲🇽 no coop. ("+Math.round(G.relation)+")",16]);}
  else if(G.relation>40){flow-=6;parts.push(["😊 🇲🇽 coop. ("+Math.round(G.relation)+")",-6]);}
  if(G.tariff>0){flow+=9;parts.push(["🧾 tariffs",9]);}
  occupied().forEach(function(s){var u=s.occ.unrest*0.09;flow+=u;
    parts.push(["⚔ 🔥 "+s.n+" ("+Math.round(s.occ.unrest)+")",u]);});
  return{flow:clamp(flow,12,195),parts:parts};
}

/* ===== 📈 ECONOMY: inflation + independent Fed =====
   🔥 inflation = 2.2 baseline + 🛒 demand-pull (📈 growth vs 1.5–2.5 neutral band,
   square beyond) + ⛏️ raw cost-push (price index vs 100; supply stock from ⚡ Energy
   budget + resource-state investment 🇺🇸/🇲🇽, lagged, √ returns; tariffs/🤝▼/⚔ push ▲)
   + 👷 labour cost-push (wages − productivity; 🚧 immigration loosens labour → wages ▼,
   crackdowns tighten → wages ▲) + 🎯 expectations (de-anchor if 🔥>4 sustained).
   🏦 Fed 🔒 independent: Taylor rule desired ≈ 2.5+1.5(🔥−2)+0.5(📈−2), meets ~45d,
   moves ≤0.50 in 0.25 steps. Real rate (🏦−🔥) feeds 📈/🏢/💳; 🔥/👷/📈 feed 👍. */
function isResourceState(st){
  if(st._res==null){
    var txt=(st.ind+" "+(st.res||"")+" "+(st.geo||""));
    st._res=/⛏️|🛢️|🌽|🌾|⚡|🥇|🥈|🟠|⚫|🪵|🥑|☕|oil|coal|gas|shale|energy|mining|agriculture|corn|wheat|dairy|cattle|farmland|potatoes|timber|lithium|copper|petrochemical/i.test(txt)?1:0;
  }
  return st._res;
}
function econCalc(){
  var e=G.econ,be=budgetEffects(),r=be.roots;
  // ⛏️ raw-material supply stock target (lagged in tickEcon)
  var usRes=0;US.forEach(function(st){if(isResourceState(st))usRes+=(st.invPriv||0)+(st.invGov||0);});
  var mxRes=0;MX.forEach(function(st){if(isResourceState(st)&&!st.occ)mxRes+=st.share||0;});
  var energySupply=G.greenDev?G.greenStock*0.35:effShare("energy")*1.3;
  var supplyTarget=clamp(energySupply+Math.sqrt(usRes)*1.5+Math.sqrt(mxRes)*2.0,0,100);
  var transCost=G.greenDev?clamp((45-G.greenStock)*0.16,0,7):0; // 🌱 transition cost first
  var rawTarget=clamp(100+transCost-e.rawSupply*0.42+(G.tariff>0?11:0)
    +38*crisisScale("energy") // ⚡🚨 blackouts → supply shock
    +Math.max(0,-G.relation)*0.16+occupied().length*6+(G.borderMil>0?4:0)
    +(G.militarise>0?3:0)+(G.disruption>0?5:0)-(G.tradeDeal>0?5:0),52,185);
  var rawPush=clamp((e.raw-100)*0.035,-1.2,2.3);
  // 👷 labour: tightness (unemp) + immigration supply vs welfare reservation wage
  var wageTarget=clamp(3.1+Math.max(0,4.6-e.unemp)*0.95-Math.max(0,e.unemp-5)*0.55
    +(95-G.immigration)*0.025+(r.social.root-1)*0.55,0,8.5);
  var productivity=clamp(1.1+(G.humanCap-52)*0.02+(r.infra.root-1)*0.4+(r.education.root-1)*0.3
    -0.45*crisisScale("education")-0.3*crisisScale("infra"),0.2,2.3);
  var labourPush=clamp((e.wage-productivity-2.0)*0.45,-0.8,1.9);
  // 🛒 demand-pull: neutral 1.5–2.5, square beyond, drag below
  var demand=e.growth>2.5?Math.min(2.6,0.6*Math.pow(e.growth-2.5,2))
    :e.growth<1.5?-Math.min(1.9,0.35*(1.5-e.growth)+0.15*Math.pow(Math.max(0,-e.growth),2)):0;
  var expectPush=clamp((e.expect-2.3)*0.5,-0.2,1.6);
  var inflTarget=clamp(2.2+demand+rawPush+labourPush+expectPush,-1.2,13);
  // 📈 growth target
  var rr=e.fed-e.infl;
  var rrFx=rr>1?-Math.min(3.0,0.35*(rr-1)+0.12*Math.pow(rr-1,2))
    :rr<0.5?Math.min(0.95,0.32*(0.5-rr)):0;
  var inflFx=e.infl>5?-Math.min(1.9,0.18*(e.infl-5)+0.05*Math.pow(e.infl-5,2))
    :e.infl<0?Math.max(-1.3,0.38*e.infl):0;
  var totalAlloc=BUDGET_CATS.reduce(function(t,c){return t+G.budget[c.id];},0)+(G.budget.reserve||0);
  var fiscalImpulse=clamp((totalAlloc-100)*0.02,-0.5,0.85); // deficit spending = demand
  var usInv=usInvTotals().total;
  var growthTarget=clamp(1.9+(r.infra.root-1)*1.1+(r.education.root-1)*0.5
    +(r.energy.root-1)*0.6+(r.social.root-1)*0.35+(r.security.root-1)*0.15
    +(G.humanCap-52)*0.015+Math.min(0.5,Math.sqrt(usInv)*0.06)
    +Math.min(0.4,weightedShare()*0.02)+(G.privConf-55)*0.012
    +rrFx+inflFx+fiscalImpulse-0.9*crisisScale("infra")-0.5*crisisScale("education")
    -0.8*crisisScale("energy")-0.4*crisisScale("social")-0.3*crisisScale("debt")
    +(G.tradeDeal>0?0.25:0)-(G.tariff>0?0.35:0)
    +clamp(G.relation,-60,60)*0.004+clamp((G.immigration-95)*0.006,-0.35,0.4)
    -occupied().length*0.15-(G.disruption>0?0.3:0)-(G.treasury<0?0.25:0),-4.2,6.2);
  var unempTarget=clamp(4.4-(e.growth-2)*0.55,2.6,11);
  // 🇲🇽 proxy strip only (no second sim)
  var mxGrowth=clamp(1.7+weightedShare()*0.05+G.relation*0.008-G.grievance*0.012
    -(G.tariff>0?0.7:0)-occupied().length*0.5,-3,5.5);
  var mxInfl=clamp(3.5-weightedShare()*0.03+Math.max(0,-G.relation)*0.012
    +(G.tariff>0?0.6:0)+occupied().length*0.5,0.5,11);
  return{demand:demand,rawPush:rawPush,labourPush:labourPush,expectPush:expectPush,
    inflTarget:inflTarget,growthTarget:growthTarget,unempTarget:unempTarget,
    wageTarget:wageTarget,productivity:productivity,rawTarget:rawTarget,
    supplyTarget:supplyTarget,usRes:usRes,mxRes:mxRes,transCost:transCost,
    rr:rr,rrFx:rrFx,inflFx:inflFx,fiscalImpulse:fiscalImpulse,
    mxGrowth:mxGrowth,mxInfl:mxInfl};
}
function fedDesired(){var e=G.econ;
  return clamp(2.5+1.5*(e.infl-2)+0.5*(e.growth-2),0,10);}
function fedNextMove(){var gap=fedDesired()-G.econ.fed;
  if(Math.abs(gap)<0.13)return 0;
  return clamp(Math.round(gap/0.25)*0.25,-0.5,0.5);}
function fedStance(){var gap=fedDesired()-G.econ.fed;
  return gap>0.25?"🦅 hawkish":gap<-0.25?"🕊️ dovish":"⚖️ neutral";}
function econApprovalAdj(){var e=G.econ,adj=clamp((e.growth-2)*1.6,-5,4);
  if(e.infl>3)adj-=Math.min(14,0.9*(e.infl-3)+0.35*Math.pow(e.infl-3,2)); // cost of living, square
  if(e.infl<0)adj-=Math.min(6,-3*e.infl);
  if(e.unemp>5)adj-=Math.min(12,(e.unemp-5)*2.2);
  else if(e.unemp<4)adj+=1.5;
  return adj;}
function tickEcon(){
  var e=G.econ,c=econCalc();e.parts=c;
  e.rawSupply=clamp(e.rawSupply+(c.supplyTarget-e.rawSupply)*0.006,0,100); // lagged stock
  e.raw=clamp(e.raw+(c.rawTarget-e.raw)*0.01,45,180);
  e.wage=clamp(e.wage+(c.wageTarget-e.wage)*0.01,0,9);
  e.growth=clamp(e.growth+(c.growthTarget-e.growth)*0.01,-5,7);
  e.unemp=clamp(e.unemp+(c.unempTarget-e.unemp)*0.008,2.4,12);
  // 🎯 expectations: de-anchor fast above 4, re-anchor slowly near 2
  var expTarget=e.infl>4?e.infl:e.infl<3?2.2:e.expect+(e.infl-e.expect)*0.3;
  e.expect=clamp(e.expect+(expTarget-e.expect)*(e.infl>4?0.006:0.0025),0.5,10);
  e.infl=clamp(e.infl+(c.inflTarget-e.infl)*0.012,-1.5,14);
  // 🏦 Fed meeting ~every 45d — independent, player has no button
  if(--e.nextFed<=0){
    var move=fedNextMove();e.fed=Math.round(clamp(e.fed+move,0,10)*100)/100;e.nextFed=45;
    e.lastFed=(move>0?"🦅 +":move<0?"🕊️ −":"⏸ ±")+Math.abs(move).toFixed(2)+" → "+e.fed.toFixed(2)+"%";
    news("🏦 Fed "+e.lastFed+" · 🔥 "+e.infl.toFixed(1)+"% · 📈 "+e.growth.toFixed(1)+"% (🔒 independent).");
  }
}
function relFace(){return G.relation>=50?"😍":G.relation>=25?"😊":G.relation>=0?"😐":G.relation>=-30?"😟":G.relation>=-60?"😠":"🚫";}
function scoreParts(){
  var imm=clamp(100-(G.immigration-40)*0.9,0,100);
  var fisc=clamp(70-G.debt/40+(G.treasury+G.reserveFund)/4,0,100);
  var ctrl=0,tp=0;controlled().forEach(function(s){ctrl+=s.pop;});MX.forEach(function(s){tp+=s.pop;});
  return[["👍 Approval",G.approval],["🤝 Relation",clamp(G.relation+50,0,100)],["🚧 Border",imm],
    ["💼 🇲🇽 control",clamp(weightedShare()*6+ctrl/tp*160,0,100)],["💳 Fiscal",fisc]];
}
function totalScore(){var s=scoreParts(),t=0;s.forEach(function(x){t+=x[1];});return Math.round(t/s.length);}
/* unrest monthly growth rate for an occupied state */
function unrestRate(s){
  var o=s.occ;if(!o)return 0;
  var r=2.4;                                            // nationalism baseline
  r+=clamp(-s.sent,0,80)*0.045;                         // hostile sentiment
  r+=Math.abs(s.ideo-G.usIdeo)*0.022;                   // ideology gap
  r+=G.grievance*0.028;                                 // national grievance
  r+=o.extractHeat;                                     // recent extraction
  r-=o.garrison*1.7;                                    // garrison suppresses
  r-=o.civic*2.3;                                       // civic admin repairs
  if(o.days>180)r-=0.9;                                 // adaptation over time
  if(G.ceasefire>0)r-=1.6;
  if(usVal("civil")===0)r*=0.8; else r*=0.75;           // liberties / security-first
  r+=budgetEffects().unrestAdj;                         // 🛡️ security + 🧑‍🤝‍🧑 welfare funding
  if(o.integrated)r-=3.2;
  return r;
}
function exposureRisk(){ // % per month
  if(G.spyLvl===0)return 0;
  var r=1+G.spyLvl*2+G.spyHeat;
  if(usVal("media")===0)r+=1;
  if(usVal("civil")===0)r+=1;
  if(G.relation>30)r-=2; else if(G.relation<-30)r+=3;
  r+=budgetEffects().exposureAdj;
  return clamp(r,1,38);
}
function likelyDemand(){
  if(borderShare()>18)return"border";
  if(equityUS()>70&&G.cumDiv>8)return"tax";
  if(southShare()<3&&weightedShare()>8)return"south";
  return"cap";
}
var DEMAND_LABEL={cap:"🇺🇸 cap 30%/state",tax:"🧾 dividend tax",
  south:"🌴 invest south",border:"🚧 loosen border"};
/* ===== 🛟 daily sector reserve / 🚨 crisis / 🇲🇽 incursion ===== */
function tickSectors(){
  var D=1/30;
  if(G.incursionCd>0)G.incursionCd--;
  BUDGET_CATS.forEach(function(c){
    var pct=G.budget[c.id],res=sectorReserve(c.id);
    if(pct>=c.min)res=clamp(res+sectorBuildPerMo(c.id)*D,0,100);
    else res=clamp(res-sectorDrainPerMo(c.id)*D,0,100);
    G.sectorReserve[c.id]=res;
    if(res>42)G.sectorWarned[c.id]=0;
    var warned=G.sectorWarned[c.id]||0;
    if(pct<c.min&&res<=25&&warned<1&&!G.sectorCrisis[c.id]){
      G.sectorWarned[c.id]=1;
      news("⚠️ "+c.icon+" "+c.name+" "+pct+"% < min "+c.min+"% · 🛟 "+Math.round(res)+
        " ▼ (~"+Math.max(1,Math.round(res/Math.max(1,sectorDrainPerMo(c.id))))+
        "mo) — restore ≥"+c.min+"% or 🚨.");
    }else if(pct<c.min&&res<=10&&warned<2&&!G.sectorCrisis[c.id]){
      G.sectorWarned[c.id]=2;
      news("🚨⚠️ "+c.icon+" "+c.name+" 🛟 "+Math.round(res)+" — crisis imminent at 0% + 🛟0!");
    }
    // latch crisis at 0% + empty reserve; clear only at/above min
    if(pct===0&&res<=0.01&&!G.sectorCrisis[c.id]){
      G.sectorCrisis[c.id]=true;G.sectorCrisisDays[c.id]=0;
      G.sectorDamage[c.id]=Math.max(G.sectorDamage[c.id]||0,35);
      news("🚨 "+c.icon+" "+c.name+" CRISIS — 0% + 🛟0. "+c.crisisFx+
        " · restore ≥"+c.min+"%.");
      hint("🚨 "+c.icon+" crisis: 🏛️ Budget → "+c.name+" ≥"+c.min+"%.");
    }
    if(G.sectorCrisis[c.id]){
      G.sectorCrisisDays[c.id]=(G.sectorCrisisDays[c.id]||0)+1;
      G.sectorDamage[c.id]=clamp((G.sectorDamage[c.id]||35)+18*D,0,100);
      if(pct>=c.min){
        G.sectorCrisis[c.id]=false;
        news("🛟 "+c.icon+" "+c.name+" ≥min — crisis over, damage "+
          Math.round(G.sectorDamage[c.id])+" decays as 🛟 rebuilds.");
      }
    }else if(pct>=c.min&&(G.sectorDamage[c.id]||0)>0){
      G.sectorDamage[c.id]=Math.max(0,G.sectorDamage[c.id]
        -(5+(pct-c.min)*0.35)*D); // recovery lag
      if(G.sectorDamage[c.id]===0)news("✅ "+c.icon+" "+c.name+" fully recovered.");
    }
  });
  // ongoing crisis costs (monthly rates prorated)
  var crD=crisisScale("debt"),crS=crisisScale("security");
  if(crD>0.05)G.treasury-=2.2*crD*D;          // default-scare premium
  if(crS>0.05){G.treasury-=1.0*crS*D;          // smuggling / lost control
    G.grievance=clamp(G.grievance+0.7*crS*D,0,100);}
  if(crisisScale("infra")>0.05)US.forEach(function(st){
    st.dev=clamp(st.dev-0.16*crisisScale("infra")*D,5,97);}); // decay
  tickIncursion();
}
function incursionState(){return G.incursion?
  US.filter(function(x){return x.a===G.incursion.a;})[0]:null;}
function pickIncursionState(){
  var pool=US.filter(function(x){return x.border;}); // TX AZ NM CA
  var tot=pool.reduce(function(t,x){return t+x.pop;},0),roll=rnd()*tot;
  for(var i=0;i<pool.length;i++){roll-=pool[i].pop;if(roll<=0)return pool[i];}
  return pool[0];
}
function tickIncursion(){
  var inc=G.incursion,secOk=G.budget.security>=catById("security").min;
  if(!inc){
    // 🇲🇽 opportunism: security crisis persists + poor relation / high grievance
    var days=G.sectorCrisisDays.security||0;
    var hostile=G.relation<=-15||G.grievance>=45;
    var ripe=G.sectorCrisis.security&&hostile&&G.incursionCd<=0&&
      (days>=45||(days>=20&&G.relation<=-40));
    if(ripe&&!pendingEvent){
      var st=pickIncursionState();
      G.incursion={a:st.a,stage:"warn",days:0,deadline:G.day+30,severity:0};
      setSpeed(0);
      pendingEvent={title:"🇲🇽⚠️ Border warning — "+st.n,
        body:"🛡️🚨 border defence loose (0% + 🛟0, "+days+"d) · 🤝 "+
          Math.round(G.relation)+" · 😠 "+Math.round(G.grievance)+
          ".<br>🇲🇽 forces massing opposite <b>"+st.n+"</b>. ~30d to act.",
        choices:[
          {label:"🛡️ Restore ≥8% + mobilise $12bn · ◆3 — avert",fn:function(){
            if(G.treasury<12||G.influence<3){toast("Need $12bn · ◆3");return false;}
            G.treasury-=12;G.influence-=3;
            G.budget.security=Math.max(G.budget.security,catById("security").min);
            G.relation=clamp(G.relation-4,-100,100);G.incursion=null;G.incursionCd=180;
            news("🛡️ Mobilised "+st.n+" — 🇲🇽 backs down. Rebalance 🏛️ total.");}},
          {label:"🤝 Negotiate ◆4 · $8bn concessions — avert",fn:function(){
            if(G.treasury<8||G.influence<4){toast("Need $8bn · ◆4");return false;}
            G.treasury-=8;G.influence-=4;G.cumAid+=8;G.cumMexGain+=8;
            G.relation=clamp(G.relation+relGain(6),-100,100);
            G.grievance=clamp(G.grievance-12,0,100);
            G.incursion=null;G.incursionCd=180;
            news("🤝 Concessions accepted — 🇲🇽 stands down. 🤝 "+Math.round(G.relation)+".");}},
          {label:"👀 Ignore — risk ⚔ incursion",fn:function(){
            news("👀 Warning ignored — 🇲🇽 watching "+st.n+". 🛡️ restore ≥8% to avert.");}}]};
      showEvent();
    }
    return;
  }
  inc.days++;
  var st=incursionState();
  if(inc.stage==="warn"){
    if(secOk&&sectorReserve("security")>8){
      news("🛡️ Border re-manned — 🇲🇽 stands down from "+st.n+".");
      G.incursion=null;G.incursionCd=180;return;
    }
    if(G.day>=inc.deadline&&!pendingEvent){
      inc.stage="contested";inc.severity=45+rnd()*20;inc.days=0;
      st.dev=clamp(st.dev-6,5,97);
      G.approval=clamp(G.approval-6,2,96);
      G.relation=clamp(G.relation-10,-100,100);
      G.scandalHeat=clamp(G.scandalHeat+8,0,60);
      setSpeed(0);
      pendingEvent={title:"🇲🇽⚔ Incursion — "+st.n+" contested!",
        body:"🇲🇽 forces cross into <b>"+st.n+"</b> (severity "+
          Math.round(inc.severity)+"). 🏙️ dev▼ 👍−6 🚧 chaos▲.<br>"+
          "🛡️ ≥8% first, then mobilise — or negotiate withdrawal.",
        choices:[
          {label:"🛡️ Mobilise $14bn · ◆3 (needs 🛡️ ≥8%)",fn:function(){
            return incursionAction("mobilise");}},
          {label:"🤝 Negotiate ◆4 · $10bn — withdrawal",fn:function(){
            return incursionAction("negotiate");}},
          {label:"👀 Ignore — worsens",fn:function(){
            if(G.incursion){G.incursion.severity=clamp(G.incursion.severity+15,0,100);
              G.approval=clamp(G.approval-3,2,96);}
            news("👀 "+st.n+" left contested — severity ▲.");}}]};
      showEvent();
    }
    return;
  }
  // contested: retake progress when funded, worsen when not
  if(secOk)inc.severity-=(11+sectorReserve("security")*0.12)/30;
  else inc.severity+=7/30;
  if(inc.severity>=100){
    inc.severity=70;st.dev=clamp(st.dev-8,5,97);
    G.approval=clamp(G.approval-6,2,96);
    G.relation=clamp(G.relation-8,-100,100);
    G.grievance=clamp(G.grievance+8,0,100);
    news("🇲🇽⚔ "+st.n+" chaos — dev▼▼ 👍▼. 🛡️ fund + mobilise / 🤝 negotiate.");
  }else if(inc.severity<=0){
    news("🛡️ "+st.n+" retaken — 🇲🇽 out. 👍▲");
    G.approval=clamp(G.approval+3,2,96);
    G.incursion=null;G.incursionCd=180;
  }
}
function incursionAction(kind){
  var inc=G.incursion;if(!inc)return false;
  var st=incursionState(),min=catById("security").min;
  if(kind==="mobilise"){
    if(G.budget.security<min){toast("🛡️ Restore ≥"+min+"% first (🏛️ Budget)");return false;}
    if(G.treasury<14||G.influence<3){toast("Need $14bn · ◆3");return false;}
    G.treasury-=14;G.influence-=3;
    G.relation=clamp(G.relation-6,-100,100);
    inc.severity-=48;
    if(inc.severity<=0){G.incursion=null;G.incursionCd=180;
      G.approval=clamp(G.approval+3,2,96);
      news("🛡️ Mobilised — "+st.n+" retaken, 🇲🇽 out.");}
    else news("🛡️ Mobilised "+st.n+" — severity "+Math.round(inc.severity)+". Keep 🛡️ ≥"+min+"%.");
  }else if(kind==="negotiate"){
    if(G.treasury<10||G.influence<4){toast("Need $10bn · ◆4");return false;}
    G.treasury-=10;G.influence-=4;G.cumAid+=10;G.cumMexGain+=10;
    G.relation=clamp(G.relation+relGain(8),-100,100);
    G.grievance=clamp(G.grievance-15,0,100);
    G.approval=clamp(G.approval-2,2,96);
    G.incursion=null;G.incursionCd=180;
    news("🤝 Negotiated withdrawal from "+st.n+". 🤝 "+Math.round(G.relation)+".");
  }
  G.immigration=immigrationCalc().flow;renderAll();
  return true;
}
function incursionCardHTML(){
  var inc=G.incursion;if(!inc)return"";
  var st=incursionState(),min=catById("security").min;
  if(inc.stage==="warn")return '<div class="card danger" style="margin-top:10px"><h3>🇲🇽⚠️ '+
    st.n+' — ~'+Math.max(0,inc.deadline-G.day)+'d</h3><div class="why">'+
    '🛡️ restore ≥'+min+'% + 🛟&gt;8 → avert · or 🤝 negotiate in event/Diplo</div></div>';
  return '<div class="card danger" style="margin-top:10px"><h3>🇲🇽⚔ '+st.n+' contested</h3>'+
    meterHTML("⚔ severity",inc.severity,0,100,"var(--down)",
      "<b>"+Math.round(inc.severity)+"</b> · 🛡️ "+G.budget.security+"% (min "+min+"%)"+
      (G.budget.security>=min?" · retaking ▼":" · worsening ▲"),80)+
    '<div class="btnrow"><button data-incursion="mobilise" '+
    (G.budget.security<min||G.treasury<14||G.influence<3?"disabled":"")+
    '>🛡️ Mobilise $14bn · ◆3'+(G.budget.security<min?" (🛡️ ≥"+min+"% first)":"")+'</button>'+
    '<button data-incursion="negotiate" '+(G.treasury<10||G.influence<4?"disabled":"")+
    '>🤝 Negotiate ◆4 · $10bn</button></div></div>';
}
function wireIncursionButtons(after){
  Array.prototype.forEach.call(document.querySelectorAll("[data-incursion]"),function(b){
    b.onclick=function(){if(incursionAction(b.getAttribute("data-incursion"))&&after)after();};});
}

/* ================= DAILY TICK =================
   Continuous flows prorated /30 per day; lump items (demands, elections,
   exposure, sabotage, random events) settle at month boundaries.
   30 × +Day ≈ one old monthly tick. */
function tickDay(){
  if(!G||G.over||pendingEvent)return;
  G.day++;G.month=Math.floor(G.day/30);
  var D=1/30;
  // --- Mexican states: dividends, drift, occupation ---
  var div=0,privDiv=0,govDiv=0,mexGain=0,extract=0,season=[0.9,0.92,1,1.02,1.05,1.18,1.25,1.22,1.05,1,0.95,1.1][G.month%12];
  var driftMul=(usVal("fed")===0?1.25:1)*(usVal("media")===1?1.2:1)*(1+0.08*G.spyLvl);
  MX.forEach(function(s){
    if(s.extractCd>0)s.extractCd--;
    var resource=s.vol>=1||s.res.indexOf("🛢️")>=0||s.res.indexOf("⛏️")>=0;
    var valDiv=resource?(usVal("green")===0?0.92:1.08):1;
    if(s.occ){
      var o=s.occ;o.days++;
      o.extractHeat=Math.max(0,o.extractHeat-0.06);
      o.unrest=clamp(o.unrest+unrestRate(s)*D,0,100);
      var gross=s.out*0.062*(1-o.unrest/160)*(o.integrated?0.8:1);
      var upkeep=(o.garrison*0.85+o.civic*0.75)*(1+0.25*Math.max(0,occupied().length-1));
      extract+=(gross-upkeep)*D;
      s.sent=clamp(s.sent+((o.integrated?-5:-38)+o.civic*11-s.sent)*0.004,-90,90);
      s.ideo=clamp(s.ideo+(G.usIdeo-s.ideo)*(0.0006+o.civic*0.0016+(o.integrated?0.002:0)),-95,95);
      s.dev=clamp(s.dev+(o.civic*0.9-o.unrest*0.012)*D,5,97);
      if(o.unrest>=100&&!o.integrated){revolt(s);return;}
    }
    if(s.share>0&&!s.occ){
      var tour=s.geo.indexOf("🏖️")>=0||s.ind.indexOf("🏖️")>=0;
      var noise=1+(rnd()-0.5)*0.16*s.vol*Math.sqrt(D)*3;
      var dBase=s.out*0.10*s.ret*noise*(tour?season:1)*(G.tradeDeal>0?1.1:1)*
        (G.windfallTax>0?0.75:1)*(G.disruption>0?0.8:1)*(usVal("trade")===0?1.05:1)*valDiv*D;
      var dGov=s.shareGov/100*dBase, dPriv=s.sharePriv/100*dBase;
      govDiv+=dGov;privDiv+=dPriv;
      div+=dGov+0.25*dPriv; // 🏛️ revenue to treasury; 🏢 mostly private, 25% tax slice
      var local=(1-s.share/100)*s.out*0.10*s.ret*D;
      var jobs=s.share/100*s.out*0.035*(1.3-s.dev/130)*D;
      mexGain+=local*0.22+jobs;
      s.dev=clamp(s.dev+(s.shareGov+0.8*s.sharePriv)*0.012*budgetEffects().devMul*mxInvestEff()*D,5,97);
      s.unemp=clamp(s.unemp-s.share*0.004*D,1.8,9);
      var ctrl=s.shareGov*1.15+s.sharePriv*0.55; // 🏛️ control pulls ideology harder
      var rate=(ctrl<10?0.004:ctrl<30?0.028:0.045)*driftMul;
      var resist=s.sent<0?0.45:1;
      s.ideo=clamp(s.ideo+(G.usIdeo-s.ideo)*rate*(ctrl/30)*resist*D,-95,95);
      s.sent=clamp(s.sent+(G.relation*0.5-(s.shareGov*0.75+s.sharePriv*0.35)-s.sent)*0.06*D,-90,90);
    }else if(!s.occ){
      s.ideo=clamp(s.ideo+(s.ideo0-s.ideo)*0.01*D,-95,95);
      var sentTarget=G.relation*0.5+(usVal("secular")===0?4:0)+(usVal("green")===0?3:0)+(usVal("civil")===1?-5:0);
      s.sent=clamp(s.sent+(sentTarget-s.sent)*0.04*D,-90,90);
    }
  });
  if(pendingEvent)return; // revolt paused the clock
  G.lastDiv=div*30;G.lastGovDiv=govDiv*30;G.lastPrivDiv=privDiv*30;G.lastExtract=extract*30;
  G.cumDiv+=div+0.5*privDiv+Math.max(0,extract);G.cumMexGain+=mexGain;
  // 🎓 human capital builds/decays slowly toward what education funding sustains;
  // ⚖️ value leans consolidate over time (a fresh reform starts weak, then beds in)
  G.humanCap=clamp(G.humanCap+(budgetEffects().hcTarget-G.humanCap)*0.0015,15,95);
  // 🌱 green-industry stock: builds toward what Energy funding sustains (toggle on),
  // decays toward a rump when off. Momentum rewards staying the course.
  G.energyMomentum=clamp(G.energyMomentum+0.004,0,1);
  var greenTarget=G.greenDev?clamp(effShare("energy")*4.6,0,96):6;
  G.greenStock=clamp(G.greenStock+(greenTarget-G.greenStock)*(0.0012+0.0022*G.energyMomentum),0,100);
  // 🏛️ scandal heat cools, whip shield fades, defector debuff decays slowly (~3pts/yr)
  G.scandalHeat=Math.max(0,G.scandalHeat-0.035);
  G.whipShield=Math.max(0,G.whipShield-0.05);
  if(G.whipCd>0)G.whipCd--;
  if(G.impeachImmunity>0)G.impeachImmunity--;
  if(G.defectorDebuff>0)G.defectorDebuff=Math.max(0,G.defectorDebuff-0.008);
  ["rally","ads","debate"].forEach(function(k){if(G.campaignCds[k]>0)G.campaignCds[k]--;});
  VALUES.forEach(function(v){
    G.vStrUS[v.id]=clamp(G.vStrUS[v.id]+(0.58-G.vStrUS[v.id])*0.0006,0.05,0.92);
    G.vStrMX[v.id]=clamp(G.vStrMX[v.id]+(0.55-G.vStrMX[v.id])*0.0006,0.05,0.92);});
  // --- 🇺🇸 local investment stock: depreciates, returns revenue/tax, nudges states ---
  var usGovRet=0,usPrivTax=0;
  US.forEach(function(st){
    if(st.invPriv>0||st.invGov>0){
      usGovRet+=st.invGov*0.0055;usPrivTax+=st.invPriv*0.0035; // $bn/mo
      var tot=st.invPriv+st.invGov;
      st.dev=clamp(st.dev+((st.dev0+Math.min(10,tot*0.12))-st.dev)*0.01*D*30/30,5,97);
      st.unemp=clamp(st.unemp+(Math.max(2.2,st.unemp0-tot*0.012)-st.unemp)*0.01,1.8,9);
      st.ideo=clamp(st.ideo+(G.usIdeo-st.ideo)*Math.min(0.02,(st.invGov*1.15+st.invPriv*0.55)*0.00004),-95,95);
      var dep=Math.pow(0.996,D);st.invPriv*=dep;st.invGov*=dep; // ~0.4%/mo depreciation
    }});
  // --- 🏦 idle reserve accrual · 🏢 private capacity/confidence · fiscal strain settles ---
  G.lastReserveIn=reserveInflow();
  G.reserveFund=clamp(G.reserveFund+G.lastReserveIn*D,0,150);
  G.privConf=clamp(G.privConf+(privConfTarget()-G.privConf)*0.012,0,100);
  G.privCap=clamp(G.privCap+(2.2+G.privConf/22)*D,0,privCapMax());
  if(G.budgetStrain>0)G.budgetStrain=Math.max(0,G.budgetStrain-G.budgetStrain*D/2.5-0.015);
  // --- US budget / treasury (monthly rates prorated) ---
  var be2=budgetEffects();
  var revenue=42+be2.revInfra+be2.revEnergy+be2.revEdu+usGovRet+usPrivTax
    +(usVal("trade")===1?1.2:0)+(usVal("econ")===0?0.8:-0.4)+(usVal("imm")===0?0.6:0);
  revenue*=1+clamp(((G.econ.growth+G.econ.infl)-4.5)*0.008,-0.05,0.07); // nominal 📈+🔥 → 💰
  var spend=40,interest=G.debt*0.0022*be2.interestMul*fedInterestMul(); // 💳 cost scales with 🏦
  var spyUpkeep=[0,0.4,0.9,1.6][G.spyLvl];
  var debtPay=spend*G.budget.debt/100*be2.debtPayMul; // 💳 aligned values = more repayment per $
  G.debt=clamp(G.debt+(-debtPay+Math.max(0,spend+interest-revenue-div*30)*0.6)*D,200,1600);
  if(G.invDebt>0)G.invDebt=Math.max(0,G.invDebt-debtPay*D*G.invDebt/Math.max(1,G.debt));
  var net=(revenue-spend-interest-spyUpkeep)*D+div+extract;
  G.lastNet=net*30;G.treasury+=net;
  G.influence=clamp(G.influence+D*influenceRate(),0,24); // 👍 approval → ◆/mo; defector debuff cuts gain
  // --- durations & cooldowns (days) ---
  ["trade","aid","aidSouth","summit","joint","tariff","force","borderMil","ceasefire"].forEach(function(k){
    if(G.cooldowns[k]>0)G.cooldowns[k]--;});
  ["windfallTax","tradeDeal","jointBorder","tariff","militarise","borderMil","disruption","ceasefire",
   "surveillance","survCd","covertCd","reformCd","demandCooldown"].forEach(function(k){if(G[k]>0)G[k]--;});
  G.spyHeat=Math.max(0,G.spyHeat-0.12);
  // --- immigration / grievance ---
  G.immigration=immigrationCalc().flow;
  var ws=weightedShare(),wsEff=govShareW()+0.55*privShareW(),eq=equityUS(),gDelta=0;
  if(wsEff>12)gDelta+=(wsEff-12)*0.9; else if(wsEff>8)gDelta+=(wsEff-8)*0.4; else gDelta-=1.6;
  if(eq>65&&G.cumDiv>8)gDelta+=(eq-65)*0.18;
  var extractMo=G.lastGovDiv+0.4*G.lastPrivDiv;
  if(extractMo>1.4)gDelta+=(extractMo-1.4)*1.1;
  gDelta+=occupied().length*1.5;                       // occupation grievance
  if(usVal("green")===1&&ws>4)gDelta+=0.35;
  if(usVal("fed")===1)gDelta*=1.15;
  G.grievance=clamp(G.grievance+gDelta*D,0,100);
  // --- relation drift (monthly rates, itemised) ---
  var parts=[],rd=0;
  var gPart=clamp((34-gap())/20,-2.2,0.8);rd+=gPart;parts.push(["🧭 gap "+Math.round(gap()),gPart]);
  var vn=valuesNet();rd+=vn.net;
  parts.push(["⚖️ values "+vn.matches+"✓/"+vn.clashes+"✗ (cap "+Math.round(relationCap())+")",vn.net]);
  var ePart=G.grievance>55?-(G.grievance-55)*0.18:G.grievance<25?0.5:0;rd+=ePart;
  parts.push(["💸 equity/😠 "+Math.round(G.grievance),ePart]);
  if(G.tradeDeal>0){rd+=0.5;parts.push(["📦 trade deal",0.5]);}
  if(G.tariff>0){rd-=1.2;parts.push(["🧾 tariffs",-1.2]);}
  if(G.immigration>125){rd-=0.6;parts.push(["🚧 friction",-0.6]);}
  if(ws>0&&ws<=8){rd+=0.25;parts.push(["💼 fair share",0.25]);}
  var occN=occupied().length;
  if(occN>0){var op=-1.1*occN;rd+=op;parts.push(["⚔ occupation ×"+occN,op]);}
  if(G.ceasefire>0){rd+=0.7;parts.push(["🕊️ ceasefire",0.7]);}
  var cap=relationCap();
  if(G.relation>cap){var cp=-(G.relation-cap)*0.06;rd+=cp;parts.push(["🧢 values cap "+Math.round(cap),cp]);}
  var mr=(20-G.relation)*0.012;rd+=mr;parts.push(["🌡️ → normal",mr]);
  G.relation=clamp(G.relation+rd*D,-100,100);G.lastRelParts=parts;
  tickEcon(); // 📈/🔥/🏦 daily (🚧 flow fresh above)
  // --- approval ---
  var target=50+be2.apprSocial+be2.apprInfra+be2.apprEdu+be2.apprEnergy+be2.apprSecurity
    -(G.immigration-85)*0.09*G.stance.immSens+(G.treasury<0?-9:0)
    -(G.debt>1050?5:0)+(div*30>1.5?2:0)+(usVal("econ")===1?2:0)+(usVal("secular")===1?1.5:0)
    +(usVal("media")===0?1:-1)+(usVal("fed")===1?1:0)
    +clamp(G.lastPrivDiv*0.7,0,2.5)+clamp(usInvTotals().priv*0.012,0,2)
    -Math.min(3,G.budgetStrain*0.12)-clamp((G.invDebt-120)*0.01,0,3)
    +be2.apprCrisis+(G.incursion&&G.incursion.stage==="contested"?-5:0)
    +econApprovalAdj(); // 🔥>3 / 👷 jobless▼👍 · 📈▲👍
  G.approval=clamp(G.approval+(clamp(target,8,92-G.defectorDebuff*0.5)-G.approval)*0.14*D,2,96); // defector debuff lowers approval ceiling
  occupied().forEach(function(s){G.approval=clamp(G.approval-s.occ.unrest/900*D*30/30,2,96);});
  tickSectors(); // 🛟 reserves / 🚨 crises / 🇲🇽 incursion
  // --- month boundary settlement ---
  if(G.day%30===0)monthEnd();
  checkPoliticalMilestones();
  if(G.day%30===0&&!pendingEvent&&!G.over)saveGame(true); // 💾 monthly autosave
  renderAll();
  if(sheetKind&&!pendingEvent)refreshSheet();
}
function monthEnd(){
  var _e=G.econ;_e.hist.push({g:_e.growth,i:_e.infl,f:_e.fed});
  if(_e.hist.length>37)_e.hist.shift();
  news("🔥 "+_e.infl.toFixed(1)+"% · 📈 "+_e.growth.toFixed(1)+"% · 🏦 "+_e.fed.toFixed(2)+"% · 👷 "+_e.unemp.toFixed(1)+"% jobless.");
  if(G.relation<=-60)news("🚫 🤝 "+Math.round(G.relation)+" — 🇲🇽 BANS new 🇺🇸 investment!");
  else if(G.relation<=-45)news("😠 🤝 "+Math.round(G.relation)+" — 🏷️ premium ▲▲.");
  if(G.approval<25)news("📉 👍 "+Math.round(G.approval)+"% — 🏛️ restless.");
  if(G.reserveFund>=145)news("🏦 reserve ≈ cap $150bn ("+fmt(G.reserveFund)+") — invest / cut idle %.");
  var imp=impeachmentRisk();
  if(imp.risk>=65&&!G.impeachWarned){G.impeachWarned=true;
    news("🏛️⚠️ IMPEACH "+Math.round(imp.risk)+"/100 — 🗳️ Politics: 👍▲ · 📰/🔥▼ · whip ◆4.");}
  else if(imp.risk<45)G.impeachWarned=false;
  if(imp.risk>=85&&G.impeachWarned&&G.impeachImmunity<=0)G.impeachDue=true;
  electionMapMonthEnd();
  // 🚨 crisis flavour (monthly, not modal)
  if(G.sectorCrisis.infra&&rnd()<0.4){
    var fst=US[Math.floor(rnd()*US.length)];
    var fcost=3+rnd()*3;G.treasury-=fcost;
    fst.dev=clamp(fst.dev-3,5,97);G.approval=clamp(G.approval-2,2,96);
    news("💥 Infrastructure failure "+fst.n+" — "+fmt(fcost,1)+", dev▼ 👍▼. 🛣️ ≥8%.");}
  else if(G.sectorCrisis.energy&&rnd()<0.45){
    G.approval=clamp(G.approval-2,2,96);
    news("⚡🚨 Blackouts spread — 🔥▲ 📈▼ 👍▼. ⚡ ≥6%.");}
  else if(G.sectorCrisis.social&&rnd()<0.4){
    G.scandalHeat=clamp(G.scandalHeat+4,0,60);G.approval=clamp(G.approval-2,2,96);
    news("🧑‍🤝‍🧑🚨 Poverty protests — 👍▼ 🏛️⚠️▲. 🧑‍🤝‍🧑 ≥12%.");}
  else if(G.sectorCrisis.debt&&rnd()<0.4){
    G.privConf=clamp(G.privConf-4,0,100);
    news("💳🚨 Default scare — 🏢😊▼ interest▲▲. 💳 ≥5%.");}
  else if(G.sectorCrisis.education&&rnd()<0.35){
    news("🎓🚨 Schools crumbling — cap.▼ 📈▼ slow. 🎓 ≥8%.");}
  else if(G.sectorCrisis.security&&rnd()<0.4&&!G.incursion){
    news("🛡️🚨 Smuggling surge — 🚧 loose, 🇲🇽 watching. 🛡️ ≥8%.");}
  // spy exposure check (monthly)
  if(G.spyLvl>0&&rnd()*100<exposureRisk()){spyExposed();return;}
  // sabotage in occupied states
  var occ=occupied();
  for(var i=0;i<occ.length;i++){var s=occ[i];
    if(rnd()<s.occ.unrest/320){
      var cost=2+s.occ.unrest/18;G.treasury-=cost;s.occ.unrest=clamp(s.occ.unrest+4,0,100);
      news("💥 Sabotage "+s.n+" — "+fmt(cost,1)+", 🔥▲.");break;}}
  // Mexico value convergence under heavy ownership / ideology closeness
  if(weightedShare()>14&&gap()<35&&rnd()<0.07){
    var clash=VALUES.filter(function(v){return G.valuesUS[v.id]!==G.valuesMX[v.id];});
    if(clash.length){var v=clash[Math.floor(rnd()*clash.length)];
      G.valuesMX[v.id]=G.valuesUS[v.id];G.vStrMX[v.id]=0.20;
      news("⚖️ 🇲🇽 → "+v.icon+" "+(G.valuesMX[v.id]===0?v.a:v.b)+" — ✓▲ 🤝 drift▲.");}}
  maybeEvent();
}
function revolt(s){
  s.occ=null;s.sent=-70;setShareTotal(s,Math.max(0,s.share-10));G.scandalHeat=clamp(G.scandalHeat+10,0,60);
  G.relation=clamp(G.relation-10,-100,100);G.approval=clamp(G.approval-5,2,96);
  G.grievance=clamp(G.grievance+10,0,100);
  setSpeed(0);
  pendingEvent={title:"🔥 Revolt in "+s.n,
    body:"🔥 100 — <b>"+s.n+"</b> occupation collapses, 🇺🇸 withdraws. 🤝▼ 👍▼. Hold = 🪖+🏛️ civic; ⛏️ alone → revolt.",
    choices:[{label:"↩️ Withdraw",fn:function(){news("🔥 Revolt: 🇺🇸 out of "+s.n+".");}}]};
  showEvent();
}
function spyExposed(){
  G.scandalHeat=clamp(G.scandalHeat+18,0,60);setSpeed(0);
  pendingEvent={title:"🕵️ Spy exposed!",
    body:"🇲🇽 counter-intel rolls up lv"+G.spyLvl+" network. 📸 Response?",
    choices:[
      {label:"🙊 Deny — 🤝−8 · 👍−2 · 🔥 stays",fn:function(){
        G.relation=clamp(G.relation-8,-100,100);G.approval=clamp(G.approval-2,2,96);G.spyHeat+=4;
        news("🙊 Denied. 🇲🇽 unconvinced. 🤝 "+Math.round(G.relation)+".");}},
      {label:"💸 Pay $12bn — 🤝−4 · 🔥→0",fn:function(){
        if(G.treasury<12){toast("Need $12bn");return false;}
        G.treasury-=12;G.relation=clamp(G.relation-4,-100,100);G.spyHeat=0;
        news("💸 Paid quietly. 🤝 "+Math.round(G.relation)+".");}},
      {label:"↩️ Withdraw — lv→0 · 🤝−2 · 👍−3",fn:function(){
        G.spyLvl=0;G.spyHeat=0;G.relation=clamp(G.relation-2,-100,100);G.approval=clamp(G.approval-3,2,96);
        news("↩️ Network out. 🕵 dark.");}}
    ]};
  showEvent();
}
function maybeEvent(){
  if(pendingEvent||G.month<2)return;
  if(G.grievance>=70&&G.demandCooldown===0&&weightedShare()>5){
    var kind=rnd()<0.7?likelyDemand():["cap","tax","south","border"][Math.floor(rnd()*4)];
    var demands={
      cap:{t:"📜 🇲🇽 demand: 🇺🇸 cap 30%",b:"“You earn, we watch.” Cap 30%/state, fairer split."},
      tax:{t:"📜 🇲🇽 demand: 🧾 windfall tax",b:"Tax 🇺🇸 dividends 12mo (−25%)."},
      south:{t:"📜 🇲🇽 demand: 🌴 invest south",b:"“Share gains.” Fund Chiapas/Oaxaca/Guerrero."},
      border:{t:"📜 🇲🇽 demand: 🚧 loosen grip",b:"🚧 states feel 🇺🇸-controlled. Divest some."}};
    var d=demands[kind];
    pendingEvent={title:d.t,body:d.b+"<br><br>💸 🇺🇸 take <b>"+Math.round(equityUS())+"%</b> · avg own <b>"+
      weightedShare().toFixed(0)+"%</b> · 😠 <b>"+Math.round(G.grievance)+"</b>",
      choices:[
        {label:"✅ Accept — 🤝▲▲ · 😠 reset",fn:function(){acceptDemand(kind);}},
        {label:"🤝 Negotiate ◆4 — half",fn:function(){if(G.influence<4){toast("Need ◆4");return false;}
          G.influence-=4;G.grievance=clamp(G.grievance-38,0,100);
          G.relation=clamp(G.relation+relGain(7),-100,100);G.demandCooldown=180;
          news("🤝 Negotiated. 🤝 "+Math.round(G.relation)+".");}},
        {label:"❌ Refuse — 🤝▼▼ · 🏷️▲",fn:function(){
          G.relation=clamp(G.relation-20,-100,100);G.grievance=clamp(G.grievance+12,0,100);G.demandCooldown=90;
          news("❌ Refused! 🤝 "+Math.round(G.relation)+".");
          if(G.grievance>=95){var big=MX.slice().sort(function(a,b){return b.share-a.share;})[0];
            if(big&&big.share>10&&!big.occ){var cut=Math.min(15,big.share*0.4);reduceShare(big,cut);
              news("🏴 Nationalised: "+big.n+" 🇺🇸 −"+cut.toFixed(0)+"pts!");G.grievance=55;}}}}]
    };
    setSpeed(0);showEvent();return;
  }
  if(G.month>=18&&(G.month-18)%24===0&&G.mexShiftCount<Math.floor((G.month-18)/24)+1){G.mexShiftCount++;
    G.mexGovIdeo+=(rnd()<0.5?-14:16);
    MX.forEach(function(s){s.ideo=clamp(s.ideo+(G.mexGovIdeo-mexIdeo())*0.25,-95,95);s.ideo0=s.ideo;});
    var flipped=[];
    for(var i=0;i<2;i++){var v=VALUES[Math.floor(rnd()*VALUES.length)];
      if(flipped.indexOf(v.id)<0){flipped.push(v.id);G.valuesMX[v.id]=1-G.valuesMX[v.id];G.vStrMX[v.id]=0.20;}}
    pendingEvent={title:"🗳️ 🇲🇽 election — shift",
      body:"🇲🇽 gov 🧭 → <b>"+Math.round(G.mexGovIdeo)+"</b> (gap <b>"+Math.round(gap())+"</b>)<br>"+
        "⚖️ "+flipped.map(function(id){var v=valById(id);
          return v.icon+" "+(G.valuesMX[id]===0?v.a:v.b);}).join(" · ")+
        "<br>📖 Docs → ⚖️: ✓/✗ → 🤝 drift.",
      choices:[{label:"OK",fn:function(){news("🗳️ 🇲🇽 🧭/⚖️ shifted. Gap "+Math.round(gap())+".");}}]};
    setSpeed(0);showEvent();return;}
  if(rnd()<0.30){
    var evs=[
      function(){var pool=MX.filter(function(x){return x.vol>=1;});var s=pool[Math.floor(rnd()*pool.length)];
        var up=rnd()<0.5;s.out=clamp(s.out*(up?1.12:0.88),2,45);
        news((up?"📈 Boom":"📉 Bust")+" "+s.n+" — output "+(up?"▲":"▼")+".");},
      function(){news("🚶 Caravan north — 🚧 pressure ▲.");
        G.immigration=clamp(G.immigration+8,12,195);},
      function(){var s=MX[Math.floor(rnd()*32)];s.dev=clamp(s.dev+2,5,97);
        news("🏭 Factory "+s.n+" — dev ▲.");},
      function(){if(G.debt>950){G.approval=clamp(G.approval-3,2,96);
          news("🏛️ Debt pushback "+fmt(G.debt)+" — 👍▼.");}
        else news("🏛️ Congress quiet.");},
      function(){var s=["Veracruz","Quintana Roo","Yucatán","Tabasco"][Math.floor(rnd()*4)];
        var st=MX.filter(function(x){return x.n===s;})[0];st.out=clamp(st.out*0.93,2,45);
        news("🌀 Hurricane "+s+" — output ▼.");},
      function(){news("📦 Trade steady — Laredo/Tijuana 🚛.");}
    ];
    evs[Math.floor(rnd()*evs.length)]();
  }
}
function acceptDemand(kind){
  G.grievance=18;G.relation=clamp(G.relation+relGain(14),-100,100);G.demandCooldown=300;
  if(kind==="cap"){MX.forEach(function(s){if(s.share>30&&!s.occ){var cut=reduceShare(s,s.share-30);
    G.reserveFund=clamp(G.reserveFund+cut.gov*priceParts(s).per1*0.6,0,150);
    G.treasury+=cut.priv*priceParts(s).per1*0.6*0.25;}});
    news("✅ Cap 30%/state. 🏛️ excess → 🏦. 🤝▲▲");}
  if(kind==="tax"){G.windfallTax=360;news("✅ 🧾 windfall: 💵−25% 12mo. 🤝▲▲");}
  if(kind==="south"){G.treasury-=8;G.cumAid+=8;G.cumMexGain+=8;
    MX.forEach(function(s){if(["Chiapas","Oaxaca","Guerrero"].indexOf(s.n)>=0){
      s.dev=clamp(s.dev+4,5,97);s.unemp=clamp(s.unemp-0.5,1.8,9);s.sent=clamp(s.sent+14,-90,90);}});
    news("✅ $8bn 🌴 south fund. 🤝▲▲");}
  if(kind==="border"){MX.forEach(function(s){if(s.border&&s.share>15&&!s.occ){var cut=reduceShare(s,s.share-15);
    G.reserveFund=clamp(G.reserveFund+cut.gov*priceParts(s).per1*0.7,0,150);
    G.treasury+=cut.priv*priceParts(s).per1*0.7*0.25;}});
    news("✅ 🚧 share → 15%. 🤝▲▲");}
}
/* ⚡ toggle green-industry development inside the Energy sector */
function setGreenDev(on){
  if(!G||G.greenDev===on)return;
  G.greenDev=on;G.energyMomentum=0; // flipping wastes momentum; stock must rebuild/decay
  var eff=sectorEff(catById("energy")).mult;
  if(on){news("🌱 Green ON — transition cost first; jobs/innovation/🔌 build with stock "+Math.round(G.greenStock)+"/100. ⚡ ×"+eff.toFixed(2)+".");
    hint("🌱 Fund ⚡ + stay ON → stock compounds.");}
  else{news("⛏️ Conventional — cheap ⚡/jobs now; pollution/🔥▲, 🌱 stock "+Math.round(G.greenStock)+"/100 decays. ⚡ ×"+eff.toFixed(2)+".");
    hint("⛏️ Short-term 📈, long-term pollution. Watch ⚖️ ×.");}
  G.immigration=immigrationCalc().flow;renderAll();
  if(sheetKind==="budget")openBudget();
}
/* ================= ACTIONS ================= */
/* Preview one investment: channel 🏢priv/🏛️gov × (gov) funding source
   budget/reserve/debt. Returns costs, gain, effects, ok/reason per source. */
function investPreview(s,channel,amt,source){
  var isMX=s.country==="MX",pp=isMX?priceParts(s):null;
  var eff=channel==="priv"?privEff():(isMX?1:0.95);
  var gain,divMo=0;
  if(isMX){gain=Math.min(amt*eff/pp.per1,Math.max(0,80-s.share));divMo=gain/100*s.out*0.10*s.ret;}
  else gain=amt*eff; // $bn of investment stock at home
  var sources=null;
  if(channel==="gov"){
    var fee=amt*debtFeePct()/100;
    sources={
      budget:{ok:amt<=budgetRoom()+0.001,
        reason:amt<=budgetRoom()+0.001?"":"🧾 room "+fmt(budgetRoom(),1)+" only (strain "+fmt(G.budgetStrain,1)+")",
        line:"🧾 Budget — "+fmt(amt,1)+". Strain +"+fmt(amt,1)+
          " → sectors ×"+(1-Math.min(0.15,(G.budgetStrain+amt)*0.006)).toFixed(2)+
          " ~3mo, 👍 pressure. No debt."},
      reserve:{ok:amt<=G.reserveFund+0.001,
        reason:amt<=G.reserveFund+0.001?"":"🏦 "+fmt(G.reserveFund,1)+" only — idle %▲ in 🏛️ / other source",
        line:"🏦 Reserve — "+fmt(amt,1)+" ("+fmt(G.reserveFund,1)+
          " saved, +"+fmt(reserveInflow(),1)+"/mo). No strain; → "+fmt(Math.max(0,G.reserveFund-amt),1)+"."},
      debt:{ok:true,reason:"",
        line:"💳 Raise debt — "+fmt(amt,1)+" (fee "+debtFeePct().toFixed(1)+"% = "+fmt(fee,2)+
          " from treasury). Debt "+fmt(G.debt)+" → "+fmt(G.debt+amt)+", interest +"+fmt(amt*0.0022*budgetEffects().interestMul,2)+
          "/mo until 💳 sector repays. Fees ▲ if inv. debt piles up."}};
    if(!source)source=sources.reserve.ok?"reserve":sources.budget.ok?"budget":"debt";
  }
  var ok=true,reason="";
  if(isMX&&s.occ){ok=false;reason="⚔ Occupied — manage, don't buy";}
  else if(isMX&&pp.banned){ok=false;reason="🚫 Banned — 🤝 "+Math.round(G.relation)+" ≤ −60";}
  else if(isMX&&gain<=0.05){ok=false;reason="Cap 80%";}
  else if(channel==="priv"&&amt>G.privCap+0.001){ok=false;
    reason="🏢 cap "+fmt(G.privCap,1)+" (max "+fmt(privCapMax(),0)+", +~"+
      fmt(2.2+G.privConf/22,1)+"/mo, 😊"+Math.round(G.privConf)+")";}
  else if(channel==="priv"&&G.influence<privCostInf(amt)){ok=false;
    reason="Need ◆"+privCostInf(amt)+" (have "+Math.floor(G.influence)+")";}
  else if(channel==="gov"&&!sources[source].ok){ok=false;reason=sources[source].reason;}
  return{s:s,channel:channel,amt:amt,source:source,eff:eff,gain:gain,divMo:divMo,
    costInf:channel==="priv"?privCostInf(amt):0,sources:sources,ok:ok,reason:reason,pp:pp};
}
function payGovSource(amt,source){
  if(source==="reserve"){G.reserveFund=Math.max(0,G.reserveFund-amt);return "🏦 "+fmt(G.reserveFund,1)+" left";}
  if(source==="budget"){G.budgetStrain+=amt;
    return "🧾 strain "+fmt(G.budgetStrain,1)+" (×"+strainMul().toFixed(2)+")";}
  var fee=amt*debtFeePct()/100;G.treasury-=fee;G.debt+=amt;G.invDebt+=amt;
  return "💳 raised, fee "+fmt(fee,2)+", inv. debt "+fmt(G.invDebt,1);
}
function invest(s,amt,channel,source){
  channel=channel||"gov";
  if(s.country==="US")return investLocal(s,amt,channel,source);
  var pv=investPreview(s,channel,amt,source);
  if(!pv.ok){toast(pv.reason);return false;}
  var gain=pv.gain,paid="";
  if(channel==="priv"){
    G.influence-=pv.costInf;G.privCap=Math.max(0,G.privCap-amt);s.sharePriv+=gain;
    s.sent=clamp(s.sent-(gain>18?4:1),-90,90);
    G.approval=clamp(G.approval+clamp(amt*0.03,0,0.8),2,96);G.cumPrivInv+=amt;
    paid="◆"+pv.costInf+" · 🏢 cap "+fmt(G.privCap,1)+" left";
  }else{
    paid=payGovSource(amt,pv.source);s.shareGov+=gain;
    s.sent=clamp(s.sent-(gain>18?8:3),-90,90);
    G.grievance=clamp(G.grievance+gain*0.18,0,100);
    G.relation=clamp(G.relation-clamp(gain*0.06,0.2,1.6),-100,100);
    G.approval=clamp(G.approval+(usVal("econ")===1?0.4:-0.4)*Math.min(1,amt/10),2,96);
    G.cumGovInv+=amt;
  }
  syncShare(s);pendingInvest=null;
  news((channel==="priv"?"🏢":"🏛️")+" "+fmt(amt,1)+" → "+s.n+": +"+gain.toFixed(1)+
    "pts (🏢"+s.sharePriv.toFixed(1)+"%/🏛️"+s.shareGov.toFixed(1)+"%, total "+s.share.toFixed(1)+"%) · "+paid+
    (s.border?" · 🚧 jobs▲ 🚧▼":""));
  hint(channel==="priv"?"🏢 Returns → economy + 25% tax; pull ×0.55 < 🏛️.":
    "🏛️ Pull ×1.15 + 💰 revenue, 😠▲ abroad. Watch 💸 equity.");
  G.immigration=immigrationCalc().flow;renderAll();openState(s);return true;
}
function investLocal(s,amt,channel,source){
  channel=channel||"gov";
  var pv=investPreview(s,channel,amt,source);
  if(!pv.ok){toast(pv.reason);return false;}
  var stock=pv.gain,paid="";
  if(channel==="priv"){
    G.influence-=pv.costInf;G.privCap=Math.max(0,G.privCap-amt);s.invPriv+=stock;
    G.approval=clamp(G.approval+clamp(amt*0.04,0,1),2,96);G.cumPrivInv+=amt;
    paid="◆"+pv.costInf+" · 🏢 cap "+fmt(G.privCap,1)+" left";
  }else{
    paid=payGovSource(amt,pv.source);s.invGov+=stock;
    G.approval=clamp(G.approval+(usVal("econ")===1?0.5:-0.3)*Math.min(1,amt/10),2,96);
    G.cumGovInv+=amt;
  }
  s.dev=clamp(s.dev+stock*0.05,5,97);s.unemp=clamp(s.unemp-stock*0.008,1.8,9);
  s.out=clamp(s.out+stock*0.015,2,220);
  var pull=(channel==="gov"?0.9:0.35)*Math.min(1,amt/15);
  s.ideo=clamp(s.ideo+Math.sign(G.usIdeo-s.ideo)*Math.min(pull,Math.abs(G.usIdeo-s.ideo)),-95,95);
  pendingInvest=null;
  news((channel==="priv"?"🏢":"🏛️")+" "+fmt(amt,1)+" → 🇺🇸 "+s.n+": stock 🏢"+
    fmt(s.invPriv,1)+"/🏛️"+fmt(s.invGov,1)+" · jobs/dev▲ · "+paid);
  hint("🇺🇸 "+s.n+": jobs/dev/margin ▲ · stock −0.4%/mo, top up.");
  renderAll();openState(s);return true;
}
function divestPreview(s,pts){
  pts=Math.min(pts||5,s.share);var per1=priceParts(s).per1;
  var govCut=Math.min(pts,s.shareGov),privCut=pts-govCut;
  return{pts:pts,govCut:govCut,privCut:privCut,
    toReserve:govCut*per1*0.7,toTreasury:privCut*per1*0.7*0.25};}
function divest(s,pts){
  var pv=divestPreview(s,pts);if(pv.pts<=0)return;
  s.shareGov-=pv.govCut;s.sharePriv-=pv.privCut;syncShare(s);
  G.reserveFund=clamp(G.reserveFund+pv.toReserve,0,150);G.treasury+=pv.toTreasury;
  G.privCap=clamp(G.privCap+pv.privCut*priceParts(s).per1*0.56,0,privCapMax());
  G.grievance=clamp(G.grievance-pv.pts*0.5,0,100);
  G.relation=clamp(G.relation+pv.pts*0.15,-100,100);
  news("↩️ Sold "+pv.pts.toFixed(0)+"pts "+s.n+" (🏛️"+pv.govCut.toFixed(1)+" first): "+
    fmt(pv.toReserve,1)+" → 🏦"+(pv.privCut>0.05?", "+fmt(pv.toTreasury,1)+" 🏢 exit tax":"")+
    ". 💸▲ 🤝▲");
  G.immigration=immigrationCalc().flow;renderAll();openState(s);
}
var DIPLOMACY=[
{id:"trade",icon:"📦",name:"Trade",cost:"◆4 · $5bn",cd:420,fx:"🤝+6 · 💵+10% 12mo · ⏳14mo",
 can:function(){return G.influence>=4&&G.treasury>=5&&G.relation>-50;},
 fn:function(){G.influence-=4;G.treasury-=5;G.tradeDeal=360;G.relation=clamp(G.relation+relGain(6),-100,100);
   news("📦 Trade signed! 🤝 "+Math.round(G.relation)+", 💵▲.");}},
{id:"aid",icon:"🎁",name:"Aid",cost:"◆2 · $10bn",cd:180,fx:"🤝+5 · 😠−16 · 💸▲ · ⏳6mo",
 can:function(){return G.influence>=2&&G.treasury>=10;},
 fn:function(){G.influence-=2;G.treasury-=10;G.cumAid+=10;G.cumMexGain+=10;
   G.grievance=clamp(G.grievance-16,0,100);G.relation=clamp(G.relation+relGain(5),-100,100);
   news("🎁 $10bn aid. 😠▼ 🤝▲.");}},
{id:"aidSouth",icon:"🌴",name:"Aid 🌴 South",cost:"◆2 · $6bn",cd:180,fx:"🌴 dev▲ · 🚧▼ · 🤝+5 · ⏳6mo",
 can:function(){return G.influence>=2&&G.treasury>=6;},
 fn:function(){G.influence-=2;G.treasury-=6;G.cumAid+=6;G.cumMexGain+=6;
   G.grievance=clamp(G.grievance-10,0,100);G.relation=clamp(G.relation+relGain(5),-100,100);
   MX.forEach(function(s){if(["Chiapas","Oaxaca","Guerrero","Michoacán"].indexOf(s.n)>=0){
     s.dev=clamp(s.dev+3,5,97);s.unemp=clamp(s.unemp-0.4,1.8,9);s.mig=clamp(s.mig-4,10,98);
     s.sent=clamp(s.sent+10,-90,90);}});
   news("🌴 Aid: jobs▲ 🚧 push▼.");}},
{id:"summit",icon:"🤝",name:"Summit",cost:"◆3",cd:240,fx:"🤝+5 · 🧭 converge · ⏳8mo",
 can:function(){return G.influence>=3;},
 fn:function(){G.influence-=3;G.relation=clamp(G.relation+relGain(5),-100,100);
   MX.forEach(function(s){s.ideo=clamp(s.ideo+(G.usIdeo-s.ideo)*0.03,-95,95);});
   news("🤝 Summit. 🤝 "+Math.round(G.relation)+", 🧭 closer.");}},
{id:"joint",icon:"🚧",name:"Joint 🚧",cost:"◆4 · $8bn",cd:360,fx:"🚧−12 12mo · needs 🤝>−20 · ⏳12mo",
 can:function(){return G.influence>=4&&G.treasury>=8&&G.relation>-20;},
 fn:function(){G.influence-=4;G.treasury-=8;G.jointBorder=360;G.relation=clamp(G.relation+relGain(3),-100,100);
   news("🚧 Joint programme — 🚧▼▼.");}},
{id:"tariff",icon:"🧾",name:"Tariffs",cost:"◆2",cd:300,fx:"💰+$6bn · 👍+3 · 🤝−12 · 🚧▲ · ⏳10mo",
 can:function(){return G.influence>=2;},
 fn:function(){G.influence-=2;G.treasury+=6;G.approval=clamp(G.approval+3,2,96);
   G.relation=clamp(G.relation-12,-100,100);G.tariff=240;
   news("🧾 Tariffs! 💰▲ 🤝▼▼ 🏷️▲.");}}
];
function doDiplomacy(id){
  var d=DIPLOMACY.filter(function(x){return x.id===id;})[0];
  if(G.cooldowns[id]>0||!d.can()){toast("⏳ Not now");return;}
  d.fn();G.cooldowns[id]=d.cd;G.immigration=immigrationCalc().flow;renderAll();openDiplomacy();
}
/* ---- values reform ---- */
function reformPreview(v){
  var cur=G.valuesUS[v.id],next=1-cur;
  var matchNow=cur===G.valuesMX[v.id],matchNext=next===G.valuesMX[v.id];
  var driftDelta=((matchNext?0.20:-0.24)-(matchNow?0.20:-0.24))*v.sal;
  var preferred=v.us[G.stance.id];
  var appr=next===preferred?2:(G.stance.id==="balanced"?-2:-4);
  var so={},to={};so[v.id]=next;to[v.id]=0.18; // new lean starts weak
  var budDelta=BUDGET_CATS.filter(function(c){
      return catTies(c).some(function(t){return t.v===v.id;});})
    .map(function(c){return{cat:c,from:sectorEff(c).mult,to:sectorEff(c,so,to).mult};});
  return{v:v,cur:cur,next:next,driftDelta:driftDelta,capDelta:driftDelta*9,appr:appr,cost:5,budDelta:budDelta};
}
function doReform(id){
  var v=valById(id),p=reformPreview(v);
  if(G.influence<p.cost||G.reformCd>0){toast("Need ◆"+p.cost+" · ⏳ reform");return;}
  G.influence-=p.cost;G.reformCd=180;G.valuesUS[id]=p.next;G.vStrUS[id]=0.18;
  G.approval=clamp(G.approval+p.appr,2,96);pendingReform=null;
  news("⚖️ 🇺🇸 → "+(p.next===0?v.a:v.b)+". 🤝 drift "+sgn(p.driftDelta,2)+"/mo, 👍 "+sgn(p.appr)+".");
  hint("⚖️ "+valuesNet().matches+"✓/"+valuesNet().clashes+"✗ — 🤝 cap "+Math.round(relationCap())+".");
  renderAll();
  if(sheetKind==="dossier")openDossier();else if(sheetKind==="diplo")openDiplomacy();
}
/* ---- intelligence ---- */
function doSurveillance(){
  if(G.surveillance>0||G.survCd>0||G.treasury<4||G.influence<2){toast("🛰 ⏳ Not now");return;}
  G.treasury-=4;G.influence-=2;G.surveillance=90;G.survCd=150;
  news("🛰 Surveillance 90d — exact intel in 🤝 Diplo.");
  hint("🛰 ★ salience · 📜 demand · ranked tips in 🤝.");
  renderAll();openDiplomacy();
}
function upgradeSpy(){
  var costs=[null,{inf:3,usd:6},{inf:4,usd:10},{inf:5,usd:16}];
  if(G.spyLvl>=3){toast("🕵 lv3 max");return;}
  var c=costs[G.spyLvl+1];
  if(G.influence<c.inf||G.treasury<c.usd){toast("Need ◆"+c.inf+" · "+fmt(c.usd));return;}
  G.influence-=c.inf;G.treasury-=c.usd;G.spyLvl++;G.spyHeat+=2;
  news("🕵 lv"+G.spyLvl+". 🤝 harder; ⚠️ exposure "+exposureRisk().toFixed(0)+"%/mo.");
  renderAll();openDiplomacy();
}
function covertOp(s){
  if(G.spyLvl<1){toast("🕵 Build network first (🤝)");return;}
  if(G.covertCd>0){toast("🕵 ⏳ "+durStr(G.covertCd));return;}
  if(G.influence<3){toast("Need ◆3");return;}
  if(s.occ){toast("⚔ Occupied");return;}
  G.influence-=3;G.covertCd=60;G.spyHeat+=5;
  var push=(4+G.spyLvl*1.5)*(1-0.45*crisisScale("security")); // 🛡️🚨 understaffed
  s.ideo=clamp(s.ideo+Math.sign(G.usIdeo-s.ideo)*Math.min(push,Math.abs(G.usIdeo-s.ideo)),-95,95);
  s.sent=clamp(s.sent+3+G.spyLvl,-90,90);
  news("🕵 Covert "+s.n+": 🧭/😊 → 🇺🇸. ⚠️▲.");
  renderAll();
  if(sheetKind==="state")openState(s);else openDiplomacy();
}
function intelRecs(){
  var recs=[];
  // best value reform: relation drift per approval cost
  var best=null;
  VALUES.forEach(function(v){if(G.valuesUS[v.id]!==G.valuesMX[v.id]){
    var p=reformPreview(v);var score=p.driftDelta/Math.max(1,-p.appr);
    if(!best||score>best.score)best={v:v,p:p,score:score};}});
  if(best)recs.push("⚖️ Align on <b>"+best.v.icon+" "+(best.p.next===0?best.v.a:best.v.b)+"</b> — relation drift <b class='up'>"+
    sgn(best.p.driftDelta,2)+"/mo</b>, cap "+sgn(best.p.capDelta,0)+", approval "+sgn(best.p.appr)+
    " (salience "+"★".repeat(best.v.sal)+"). Best 🤝/👍.");
  else recs.push("⚖️ ✓✓ aligned — 🤝 cap maxed; ◆ → summit/trade.");
  // best border investment for immigration per $
  var bb=null;
  MX.filter(function(s){return s.border&&!s.occ;}).forEach(function(s){
    var pp=priceParts(s);var ptsPer10=10/pp.per1;
    var immCut=ptsPer10*(s.pop/22.3)*1.15; // borderShare weight approx
    if(!bb||immCut>bb.immCut)bb={s:s,immCut:immCut,pts:ptsPer10};});
  if(bb&&!priceParts(bb.s).banned)recs.push("🚧 Invest $10bn in <b>"+bb.s.n+"</b> (+"+bb.pts.toFixed(1)+"pts) — immigration ≈ <b class='up'>−"+
    bb.immCut.toFixed(1)+"</b>, best 🚧/$. 🏷️ "+fmt(priceParts(bb.s).per1,2)+
    "/1%. 🏢 ◆+cap, friction▼; 🏛️ 🧾/🏦/💳, control▲.");
  // cheapest ideology pull (pop-weighted)
  var bi=null;
  MX.filter(function(s){return !s.occ;}).forEach(function(s){
    var pp=priceParts(s);var pull=s.pop*Math.abs(G.usIdeo-s.ideo)/Math.max(0.05,pp.per1);
    if(!bi||pull>bi.pull)bi={s:s,pull:pull};});
  if(bi)recs.push("🧭 Cheapest pull: <b>"+bi.s.n+"</b> — "+fmt(priceParts(bi.s).per1,2)+"/1%, 👥 "+bi.s.pop.toFixed(1)+
    "M, gap "+Math.round(Math.abs(G.usIdeo-bi.s.ideo))+". ≥10% drift starts; ≥30% strong.");
  // southern aid efficiency
  var south=MX.filter(function(s){return["Chiapas","Oaxaca","Guerrero"].indexOf(s.n)>=0;});
  var avgMig=south.reduce(function(t,s){return t+s.mig;},0)/3;
  recs.push("🌴 Aid south ◆2·$6bn: 🚧 push avg <b>"+Math.round(avgMig)+
    "</b> — best 🚧▼/$ , no 😠.");
  if(G.grievance>=45)recs.push("😠 <b>"+Math.round(G.grievance)+"</b> — 📜 ("+DEMAND_LABEL[likelyDemand()]+
    ") at 70. 🎁 Aid (−16) / sell first.");
  occupied().forEach(function(s){if(s.occ.unrest>=45)recs.push("🔥 <b>"+s.n+"</b> unrest "+Math.round(s.occ.unrest)+
    " "+sgn(unrestRate(s),1)+"/mo — 🏛️ civic/🪖▲ or out before 100.");});
  if(G.relation<=-45)recs.push("🚫 🤝 "+Math.round(G.relation)+" — ban at −60. Summit+aid+⚖️ before buying.");
  return recs;
}
/* ---- military ---- */
function doForce(kind){
  if(kind==="force"){
    if(G.cooldowns.force>0||G.influence<2||G.treasury<5){toast("⏳ Not now");return;}
    G.influence-=2;G.treasury-=5;G.cooldowns.force=120;G.militarise=90;
    G.approval=clamp(G.approval+3*(1-0.6*crisisScale("security")),2,96);
    G.relation=clamp(G.relation-6,-100,100);
    news("🪖 Show of force. 👍 base▲, 🇲🇽 alarmed. 🏷️+6% 90d.");
  }else{
    if(G.cooldowns.borderMil>0||G.influence<3||G.treasury<8){toast("⏳ Not now");return;}
    G.influence-=3;G.treasury-=8;G.cooldowns.borderMil=180;G.borderMil=90;
    G.approval=clamp(G.approval+2,2,96);G.relation=clamp(G.relation-8,-100,100);
    news("🧱 Border mil.: 🚧−10 90d. 🤝▼.");
  }
  G.immigration=immigrationCalc().flow;renderAll();openDiplomacy();
}
function invasionCost(s){
  var coastal=/🌊|🏖️|⚓|🏝️/.test(s.geo);
  var dist=s.border?1:coastal?1.15:1.35;
  var secMul=budgetEffects().invasionMul;
  return{usd:Math.round((16+s.pop*2.1+s.dev*0.22)*dist*secMul),inf:6,dist:dist,secMul:secMul};
}
function invade(s){
  if(s.occ){toast("⚔ Already 🇺🇸");return;}
  var c=invasionCost(s);
  if(G.treasury<c.usd||G.influence<c.inf){toast("Need "+fmt(c.usd)+" · ◆"+c.inf);return;}
  G.treasury-=c.usd;G.influence-=c.inf;
  var shock=G.stance.id==="market"?-5:G.stance.id==="balanced"?-9:-14;
  G.approval=clamp(G.approval+shock,2,96);
  G.relation=clamp(G.relation-42,-100,100);
  G.grievance=clamp(G.grievance+35,0,100);
  G.tradeDeal=0;G.disruption=60;G.scandalHeat=clamp(G.scandalHeat+12,0,60);
  s.occ={unrest:clamp(34+Math.abs(s.ideo-G.usIdeo)*0.18-s.sent*0.15,22,68),
    garrison:1,civic:0,extractHeat:0,days:0,integrated:false};
  s.sent=clamp(s.sent-34,-90,90);
  news("⚔ Occupy "+s.n+" ("+fmt(c.usd)+" · ◆"+c.inf+"). 🤝 → "+Math.round(G.relation)+
    (G.relation<=-60?" — 🚫 BANNED":"")+". 🔥 "+Math.round(s.occ.unrest)+".");
  hint("⚔ "+s.n+": 🪖+🏛️ civic hold 🔥▼; ⛏️ → revolt.");
  G.immigration=immigrationCalc().flow;renderAll();openState(s);
}
function occAction(s,kind){
  var o=s.occ;if(!o)return;
  if(kind==="gar+"||kind==="gar-"){o.garrison=clamp(o.garrison+(kind==="gar+"?1:-1),0,3);}
  else if(kind==="civ+"||kind==="civ-"){o.civic=clamp(o.civic+(kind==="civ+"?1:-1),0,3);}
  else if(kind==="extract"){
    if(s.extractCd>0){toast("⛏️ ⏳ "+durStr(s.extractCd));return;}
    var gain=s.out*0.35;G.treasury+=gain;s.extractCd=90;o.extractHeat+=2.6;
    o.unrest=clamp(o.unrest+11,0,100);G.grievance=clamp(G.grievance+8,0,100);G.scandalHeat=clamp(G.scandalHeat+3,0,60);
    news("⛏️ Extract "+s.n+": +"+fmt(gain,1)+". 🔥/😠▲▲.");
  }
  else if(kind==="withdraw"){
    s.occ=null;s.sent=clamp(s.sent+16,-90,90);
    G.relation=clamp(G.relation+relGain(9),-100,100);G.grievance=clamp(G.grievance-12,0,100);
    news("🕊️ "+s.n+" handed back. 🤝▲ ("+Math.round(G.relation)+").");
  }
  else if(kind==="integrate"){
    var odds=integrationOdds(s);
    if(G.influence<6){toast("Need ◆6");return;}
    G.influence-=6;
    if(rnd()*100<odds){o.integrated=true;o.unrest=Math.round(o.unrest*0.45);
      G.relation=clamp(G.relation-5,-100,100);
      news("🗳️ Integration "+s.n+" PASSES ("+odds+"%). 🇺🇸 territory, 🔥▼▼.");}
    else{o.unrest=clamp(o.unrest+24,0,100);
      news("🗳️ Integration "+s.n+" FAILS ("+odds+"%). 🔥 → "+Math.round(o.unrest)+"!");}
  }
  G.immigration=immigrationCalc().flow;renderAll();openState(s);
}
function integrationOdds(s){
  var o=s.occ;if(!o)return 0;
  return Math.round(clamp(72-o.unrest*0.9-Math.abs(s.ideo-G.usIdeo)*0.45+s.sent*0.25+o.civic*6,5,92));
}
function doCeasefire(){
  if(G.cooldowns.ceasefire>0||G.influence<4||G.treasury<10){toast("⏳ Not now");return;}
  G.influence-=4;G.treasury-=10;G.cooldowns.ceasefire=240;G.ceasefire=90;
  G.relation=clamp(G.relation+relGain(12),-100,100);G.grievance=clamp(G.grievance-15,0,100);
  news("🕊️ Ceasefire: 🤝▲ "+Math.round(G.relation)+", 🔥 growth▼ 90d."+
    (occupied().length?" 🇲🇽 wants withdrawal.":""));
  renderAll();openDiplomacy();
}
/* ================= ELECTIONS / DEFECTION / IMPEACHMENT =================
   Five must-win presidential elections: end of Years 2, 4, 6, 8 and 10.
   Winning the 5th (Year 10) wins the game; losing any election — or being
   impeached — loses it. The final term is no lame-duck free ride: polling,
   campaign, impeachment and term fatigue all apply in full. */
function ensureCandidates(){
  if(G.candidates)return G.candidates;
  var avoid=[G.presidentName];
  var d=makeCandidate("D",avoid);avoid.push(d.name);
  var r=makeCandidate("R",avoid);
  G.candidates={D:d,R:r};
  return G.candidates;
}
function electionNumber(){return Math.min(5,Math.round(G.nextElectionDay/ELECTION_EVERY));}
function daysToElection(){return Math.max(0,G.nextElectionDay-G.day);}
function pathInfo(path){
  ensureCandidates();
  var own=G.party,opp=otherParty(own);
  if(path==="selfOwn")return{path:path,label:"🏃 Run · "+PARTIES[own].icon+" "+PARTIES[own].short,
    candidateName:G.presidentName,party:own,self:true,defect:0};
  if(path==="succOwn")return{path:path,label:"👑 Successor · "+PARTIES[own].icon+" "+G.candidates[own].name,
    candidateName:G.candidates[own].name,party:own,self:false,defect:0,cand:G.candidates[own]};
  if(path==="selfOpp")return{path:path,label:"🔀 Defect+run · "+PARTIES[opp].icon+" "+PARTIES[opp].short,
    candidateName:G.presidentName,party:opp,self:true,defect:12};
  return{path:path,label:"🤝 Endorse · "+PARTIES[opp].icon+" "+G.candidates[opp].name,
    candidateName:G.candidates[opp].name,party:opp,self:false,defect:5,cand:G.candidates[opp]};
}
var PATHS=["selfOwn","succOwn","selfOpp","succOpp"];
function valueAlignmentWith(platform){
  var score=0,matches=0;
  VALUES.forEach(function(v){
    if(G.valuesUS[v.id]===platform[v.id]){score+=G.vStrUS[v.id];matches++;}
    else score-=G.vStrUS[v.id];});
  return{score:score,matches:matches};
}
function partyBaseLean(party){ // population-weighted 2024 tile winners
  var d=0,r=0;US.forEach(function(s){if(s.winner==="D")d+=s.pop;else r+=s.pop;});
  var lean=(d-r)/(d+r)*6;return party==="D"?lean:-lean;
}
/* Transparent polling forecast for a path: estimated vote share + factors. */
function pollFor(path){
  var info=pathInfo(path),parts=[],share=50;
  function add(label,pts){parts.push([label,pts]);share+=pts;}
  add("👍 "+Math.round(G.approval)+"%",(G.approval-50)*0.32);
  add("💰 econ. ("+sgn(G.lastNet,1)+"/mo, 💳 "+fmt(G.debt)+")",
    clamp(G.lastNet,-6,6)*0.35+(G.treasury<0?-2:G.treasury>60?0.8:0)-(G.debt>1050?1.6:G.debt>950?0.7:0));
  add("🚧 border ("+Math.round(G.immigration)+")",-Math.max(0,G.immigration-95)*0.035+Math.max(0,80-G.immigration)*0.02);
  add("🤝 🇲🇽 "+Math.round(G.relation),clamp(G.relation,-80,80)*0.018);
  var occ=occupied(),maxUnrest=occ.length?Math.max.apply(null,occ.map(function(s){return s.occ.unrest;})):0;
  add("🔥 unrest"+(occ.length?" (⚔×"+occ.length+", max "+Math.round(maxUnrest)+")":""),
    -occ.length*0.9-maxUnrest*0.035-Math.max(0,G.grievance-55)*0.03);
  var align=valueAlignmentWith(PARTIES[info.party].platform);
  add("⚖️ vs "+PARTIES[info.party].short+" base ("+align.matches+"/8 ✓)",align.score*0.85);
  add(PARTIES[info.party].icon+" base",partyBaseLean(info.party));
  if(info.self){
    add("🏛️ incumbency",2.5);
    add("😩 fatigue ("+G.presidentTerms+" term"+(G.presidentTerms>1?"s":"")+")",
      -(G.presidentTerms-1)*2.4-Math.max(0,G.day/360-6)*0.5);
    add("🎤 record",(G.approval-50)*0.06);
  }else{
    var c=info.cand;
    add("🎤 "+c.name+" ("+c.trait+", 😊"+c.popularity+")",
      (c.popularity-50)*0.28+(c.quality-55)*0.05);
    add("✨ fresh / inexp.",1.0-1.3);
    if(path==="succOwn")add("👑 endorsement",1.2+(G.approval-50)*0.12);
    else add("🤝 cross-party endorse",0.3+(G.approval-50)*0.05);
  }
  if(info.defect>0)add("🔀 debuff −"+info.defect+" (base ▼▼)",-info.defect*0.55);
  if(G.defectorDebuff>0.5&&info.defect===0)
    add("🔀 lingering −"+G.defectorDebuff.toFixed(0),-G.defectorDebuff*0.35);
  if(G.chosenPath===path&&G.campaignBoost>0)add("📣 campaign",G.campaignBoost);
  share=clamp(share,4,96);
  var ev=evProjection(path);
  return{share:share,ev:ev,
    winChance:Math.round(clamp(50+(share-50)*3.6+(ev.candEV+ev.tossEV/2-270)*0.32,2,98)),
    parts:parts,info:info};
}
/* ===== DYNAMIC STATE LEAN / SWING MODEL =====
   Margin (Dem points, + blue / − red) = structural lean (slow realignment)
   + national swing + state policy effects + value alignment + campaign
   targeting + defection/candidate effects. Policies move states differently
   via their sensitivities; sustained policies drift the structural lean, so
   over 10 years safe states can become swing states and vice versa. */
function classifyMargin(m){
  var a=Math.abs(m);
  return a<2?"Toss-up":a<=5?"Lean":a<=10?"Likely":"Safe";
}
function isSwingMargin(m){return Math.abs(m)<=5;}
function policyEffectRaw(st){ // + helps the governing/candidate side in this state
  var be=budgetEffects(),r=be.roots,s=st.sens,eff=0;
  // ⚡ Energy: green ON rewards green states, punishes fossil states; conventional reverses
  if(G.greenDev)eff+=(s.green*0.85-s.fossil*0.95)*(0.45+G.greenStock/70)*r.energy.root;
  else eff+=(s.fossil*0.9-s.green*0.75)*r.energy.root;
  eff+=(r.infra.root-1)*(s.manufacturing*0.9+s.trade*0.4);       // 🛣️ rust-belt/transport
  eff+=(r.education.root-1)*s.education*1.1;                     // 🎓 tech/university
  eff+=(r.social.root-1)*s.welfare*1.15;                         // 🧑‍🤝‍🧑 poorer/retiree
  eff+=(r.security.root-1)*(s.security*1.0+s.immigration*0.55);  // 🛡️ military/border
  eff+=(r.debt.root-1)*s.fiscal*0.9-(G.debt>1050?s.fiscal*0.5:0);// 💳 fiscally conservative
  eff+=s.trade*(G.relation/55+(G.tradeDeal>0?0.45:0)+(G.tariff>0?-0.5:0)); // 📦 Mexico trade
  eff+=s.manufacturing*(weightedShare()/22);                      // 💼 Mexico investment jobs
  eff+=Math.min(2.4,(st.invPriv||0)*0.055+(st.invGov||0)*0.04)*
    (0.65+0.18*s.manufacturing+0.12*s.education);                  // 🇺🇸 local investment jobs
  var hawk=clamp(-st.lean0/16,-1,1);                              // 🚧 border outcomes
  eff+=s.immigration*hawk*(88-G.immigration)/55;
  eff+=s.agriculture*(G.tariff>0?-0.4:0.12);                      // 🌾 farm trade
  return eff;
}
function valueAlignState(st){ // + state's preferred poles match current US values
  var pref=st.lean0>=0?PARTIES.D.platform:PARTIES.R.platform,score=0;
  VALUES.forEach(function(v){
    score+=(G.valuesUS[v.id]===pref[v.id]?1:-1)*G.vStrUS[v.id];});
  return score/VALUES.length;
}
function demMargin(st,path){
  path=path||G.chosenPath||"selfOwn";
  var info=pathInfo(path),parts=[];
  function add(label,pts){if(Math.abs(pts)>0.005)parts.push([label,pts]);return pts;}
  var m=st.structLean;
  add("🧭 structural",st.structLean);
  var candSign=info.party==="D"?1:-1;
  var transfer=path==="selfOpp"?0.55:path==="succOpp"?0.3:1;
  // national swing: record (approval/economy/border/Mexico) transfers partly to a defector/successor
  var record=(G.approval-50)*0.21+clamp(G.lastNet,-6,6)*0.22+clamp(G.relation,-80,80)*0.006
    -Math.max(0,G.immigration-110)*0.02;
  m+=add("🌎 national swing",candSign*record*transfer);
  m+=add("🏛️ incumbency",candSign*1.1*transfer);
  if(info.self){
    m+=add("😩 term fatigue",-candSign*(G.presidentTerms-1)*0.6);
    if(info.defect>0)m+=add("🔀 debuff",-candSign*info.defect*0.16);
  }else{
    var c=info.cand;
    m+=add("🎤 candidate "+c.name,candSign*((c.popularity-50)*0.07+(c.quality-55)*0.02));
    if(c.homeRegion===st.region)m+=add("🏠 home ("+st.region+")",candSign*1.1);
    if(c.platform.green===0)m+=add("🌱 platform",candSign*st.sens.green*0.28);
    else m+=add("⛏️ platform",candSign*st.sens.fossil*0.28);
    m+=add(path==="succOwn"?"👑 endorsement":"🤝 cross-party",
      candSign*(path==="succOwn"?0.7:0.25));
  }
  if(G.defectorDebuff>0.5&&info.defect===0)
    m+=add("🔀 lingering distrust",-candSign*G.defectorDebuff*0.08);
  // state-specific policy effects (record follows the player, partly to a successor)
  var pol=policyEffectRaw(st);
  m+=add((G.greenDev?"🌱":"⛏️")+" policy fit",candSign*pol*(path==="succOpp"?0.35:0.75));
  m+=add("⚖️ state alignment",candSign*valueAlignState(st)*1.5*transfer);
  // war / scandal, weighted by security sensitivity
  var occ=occupied(),maxUnrest=occ.length?Math.max.apply(null,occ.map(function(x){return x.occ.unrest;})):0;
  m+=add("📰 scandal/war",-candSign*(G.scandalHeat*0.03+occ.length*0.35+maxUnrest*0.008)*(0.5+st.sens.security*0.35));
  // defection is state-specific: old base punishes, moderates may reward
  if(info.defect>0){
    var oldBase=clamp((info.party==="D"?-st.lean0:st.lean0)/18,0,1); // strength for candidate's new party
    var oldPartyBase=clamp((G.party==="D"?st.lean0:-st.lean0)/18,0,1);
    if(oldPartyBase>0.25)m+=add("🔀 old base punishes",-candSign*oldPartyBase*2.6);
    if(Math.abs(st.lean0)<=6)m+=add("🔀 moderates reward",candSign*0.8);
  }
  if(G.incursion&&G.incursion.stage==="contested"&&G.incursion.a===st.a)
    m+=add("🇲🇽⚔ contested",-candSign*4.5);
  var camp=G.stateCampaign[st.a];
  if(camp&&camp.boost)m+=add("📣 campaign",candSign*camp.boost);
  return{margin:m,parts:parts};
}
var _evCache={key:"",byPath:{}};
function evProjection(path){
  path=path||G.chosenPath||"selfOwn";
  var key=[G.day,G.approval.toFixed(1),G.lastNet.toFixed(2),Math.round(G.relation),Math.round(G.immigration),
    Math.round(G.grievance),G.greenDev,Math.round(G.greenStock),
    BUDGET_CATS.map(function(c){return G.budget[c.id];}).join(","),
    VALUES.map(function(v){return G.valuesUS[v.id]+G.vStrUS[v.id].toFixed(2);}).join(","),
    Math.round(G.scandalHeat),G.defectorDebuff.toFixed(1),G.party,G.presidentTerms,G.chosenPath,
    G.campaignBoost.toFixed(2),JSON.stringify(G.stateCampaign),Math.round(G.treasury),Math.round(G.debt),
    G.tradeDeal>0,G.tariff>0,occupied().length,weightedShare().toFixed(1),
    Math.round(usInvTotals().total),G.budget.reserve,Math.round(G.budgetStrain)].join("|");
  if(_evCache.key!==key)_evCache={key:key,byPath:{}};
  if(_evCache.byPath[path])return _evCache.byPath[path];
  var info=pathInfo(path),candEV=0,oppEV=0,tossEV=0,rows=[];
  US.forEach(function(st){
    var dm=demMargin(st,path).margin;
    var cm=info.party==="D"?dm:-dm;
    var cls=classifyMargin(cm);
    if(cls==="Toss-up")tossEV+=st.ev;
    else if(cm>0)candEV+=st.ev;else oppEV+=st.ev;
    rows.push({st:st,demMargin:dm,candMargin:cm,cls:cls,swing:isSwingMargin(cm)});
  });
  // tipping-point state: closest candidate-won state that takes them to 270
  var won=rows.filter(function(r){return r.candMargin>=2;})
    .sort(function(a,b){return a.candMargin-b.candMargin;});
  var cum=0,tip=null;
  for(var i=0;i<won.length;i++){cum+=won[i].st.ev;if(cum>=270){tip=won[i];break;}}
  var out={candEV:candEV,oppEV:oppEV,tossEV:tossEV,rows:rows,tipping:tip,info:info};
  _evCache.byPath[path]=out;return out;
}
function swingStates(path){
  return evProjection(path).rows.filter(function(r){return Math.abs(r.candMargin)<=7;});
}
function initElectionMapTracking(){
  var proj=evProjection("selfOwn");
  G.swingSet={};G.projWinners={};G.marginYearAgo={};G.lastElectionWinners={};
  proj.rows.forEach(function(r){
    G.swingSet[r.st.a]=r.swing;
    G.projWinners[r.st.a]=r.demMargin>=0?"D":"R";
    G.marginYearAgo[r.st.a]=r.demMargin;
    G.lastElectionWinners[r.st.a]=r.st.winner;
  });
}
/* monthly: structural realignment + swing/flip notifications for big states */
function electionMapMonthEnd(){
  var govSign=G.party==="D"?1:-1;
  US.forEach(function(st){
    var target=st.lean0+govSign*policyEffectRaw(st)*1.15+govSign*valueAlignState(st)*0.9;
    st.structLean=clamp(st.structLean+(target-st.structLean)*0.010,-55,60);
  });
  if(G.month>0&&G.month%12===0){
    US.forEach(function(st){G.marginYearAgo[st.a]=demMargin(st).margin;});
  }
  var proj=evProjection();
  proj.rows.forEach(function(r){
    var wasSwing=G.swingSet[r.st.a],winner=r.demMargin>=0?"D":"R",wasWinner=G.projWinners[r.st.a];
    if(r.st.ev>=10&&wasSwing!=null&&wasSwing!==r.swing){
      news("🗳️ "+r.st.n+" ("+r.st.ev+" EV) "+(r.swing?"enters":"leaves")+
        " swing — "+PARTIES[winner].icon+" by "+Math.abs(r.demMargin).toFixed(1)+" ("+r.cls+").");
    }else if(r.st.ev>=16&&wasWinner&&wasWinner!==winner){
      news("🗳️ "+r.st.n+" ("+r.st.ev+" EV) flips → "+PARTIES[winner].icon+" "+PARTIES[winner].short+".");
    }
    G.swingSet[r.st.a]=r.swing;G.projWinners[r.st.a]=winner;
  });
}
function campaignInState(st){
  if(daysToElection()>180){toast("📣 Season: −180d");return;}
  if(!G.chosenPath){toast("🗳️ Pick path first (Politics)");return;}
  if(G.influence<2){toast("Need ◆2");return;}
  var cur=G.stateCampaign[st.a]||{boost:0,count:0};
  var margin=Math.abs(demMargin(st).margin);
  var eff=clamp(1.2-margin/16,0.22,1.1)*(1-Math.min(0.5,G.defectorDebuff*0.02));
  var gain=1.5/(1+cur.count*0.6)*eff;
  G.influence-=2;cur.boost+=gain;cur.count++;
  G.stateCampaign[st.a]=cur;
  news("📣 "+st.n+" ("+st.ev+" EV): margin +"+gain.toFixed(1)+
    (margin>12?" — safe, ◆ wasted":"")+". "+classifyMargin(demMargin(st).margin)+".");
  renderAll();openState(st);
}
function electionMapHTML(path){
  var proj=evProjection(path),byAbbr={};
  proj.rows.forEach(function(r){byAbbr[r.st.a]=r;});
  var tiles=US.map(function(st){
    var r=byAbbr[st.a],m=r.demMargin,a=Math.min(Math.abs(m),30);
    var hue=m>=0?212:4,light=72-a*1.15,sat=45+a*1.1;
    return '<button class="tile'+(r.swing?" swing":"")+'" data-estate="'+st.a+'" style="grid-column:'+(st.x+1)+
      ';grid-row:'+(st.y+1)+';background:linear-gradient(180deg,hsl('+hue+','+sat+'%,'+(light+7)+'%),hsl('+hue+','+sat+'%,'+light+'%));color:'+(a<7?"#16233c":"#fff")+
      '" aria-label="'+st.n+', '+st.ev+' electoral votes, projected '+(m>=0?"Democrat":"Republican")+" by "+Math.abs(m).toFixed(1)+
      '" title="'+st.n+" · "+st.ev+" EV · "+r.cls+" "+(m>=0?"D+":"R+")+Math.abs(m).toFixed(1)+'"><b>'+st.a+'</b><span>'+st.ev+' EV</span></button>';
  }).join("");
  var total=proj.candEV+proj.oppEV+proj.tossEV;
  var bar='<div class="meter" style="height:20px" aria-label="Projected electoral votes">'+
    '<i style="width:'+(proj.candEV/538*100)+'%;background:'+PARTIES[proj.info.party].color+'"></i>'+
    '<span class="zone" style="left:'+((proj.candEV+proj.tossEV)/538*100)+'%;right:0;background:'+
    PARTIES[otherParty(proj.info.party)].color+'55;border-left:1px dashed #fff"></span></div>';
  return '<div class="tilegrid" aria-label="US election map, electoral votes by state">'+tiles+'</div>'+
    '<div class="legend">🔵/🔴 proj. · pale=close, deep=safe · 🟨 swing ≤5 · EV (538, 270 wins)<br>'+
    'Safe &gt;10 · Likely 5–10 · Lean 2–5 · Toss-up &lt;2</div>'+bar+
    '<p class="sm" style="line-height:1.7">'+PARTIES[proj.info.party].icon+' <b>'+proj.info.candidateName+'</b> <b>'+
    proj.candEV+' EV</b> · '+PARTIES[otherParty(proj.info.party)].icon+' opp. <b>'+proj.oppEV+
    ' EV</b> · toss-up <b>'+proj.tossEV+' EV</b> · 270: '+(proj.candEV>=270?'<b class="up">✓ lean+ states</b>':
      'need <b>'+(270-proj.candEV)+'</b>/'+proj.tossEV+' toss-up')+
    (proj.tipping?'<br>🎯 Tipping: <b>'+proj.tipping.st.n+'</b> ('+proj.tipping.st.ev+' EV, '+
      proj.tipping.cls+' '+proj.tipping.candMargin.toFixed(1)+')':"")+'</p>';
}
function wireElectionMap(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-estate]"),function(b){
    b.onclick=function(){var st=US.filter(function(x){return x.a===b.getAttribute("data-estate");})[0];
      openState(st);};});
}
/* Will the opposite party accept you? The defector debuff counts against you:
   a bigger debuff makes you a worse bet. Fully shown before you commit. */
function acceptanceFor(path){
  var info=pathInfo(path),parts=[],score=path==="succOpp"?72:40;
  function add(label,pts){parts.push([label,pts]);score+=pts;}
  if(path==="selfOpp"){
    add("👍 popularity "+Math.round(G.approval)+"%",(G.approval-50)*0.55);
    var mp=pollFor("selfOpp"),tp=pollFor("succOpp");
    add("🗳️ electability ("+mp.share.toFixed(0)+"%/"+mp.ev.candEV+" EV vs "+
      tp.share.toFixed(0)+"% / "+tp.ev.candEV+" EV)",(mp.share-tp.share)*0.8+(mp.ev.candEV-tp.ev.candEV)*0.08);
    var align=valueAlignmentWith(PARTIES[info.party].platform);
    add("⚖️ distance ("+align.matches+"/8 ✓)",align.score*2.2);
    add("🕰️ years other party ("+((G.day-G.partySinceDay)/360).toFixed(1)+"y)",
      -((G.day-G.partySinceDay)/360)*1.6);
    add("🔀 debuff −"+info.defect,-info.defect*1.15);
    add("◆ backing",Math.min(6,G.influence*0.35));
  }else if(path==="succOpp"){
    add("🤝 their candidate — easy",10);
    add("👍 endorsement "+Math.round(G.approval)+"%",(G.approval-50)*0.25);
    add("🔀 trust −"+info.defect,-info.defect*0.8);
  }
  return{score:Math.round(clamp(score,2,96)),parts:parts};
}
function applyDefectorDebuff(magnitude){
  G.defectorDebuff=Math.max(G.defectorDebuff,magnitude);G.defections++;
}
function choosePath(path,fromModal){
  if(G.over)return false;
  if(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay){
    toast("🚪 Rejected this cycle");return false;}
  var info=pathInfo(path);
  if(info.defect>0){
    var acc=acceptanceFor(path);
    if(rnd()*100>=acc.score){
      // rejected — fall back to remaining paths, small embarrassment cost, no soft-lock
      if(path==="selfOpp")G.defectRejectedFor=G.nextElectionDay;
      G.approval=clamp(G.approval-3,2,96);G.scandalHeat=clamp(G.scandalHeat+3,0,60);
      G.chosenPath=null;
      setSpeed(0);
      pendingEvent={title:"🚪 "+PARTIES[info.party].short+"s reject you",
        body:"Acceptance <b>"+acc.score+"%</b> — 🔀 debuff (−"+info.defect+
          "), record/⚖️ distance = too risky. Leak: 👍−3.<br><br>"+
          "Pick another: 🏃 run · 👑 successor · 🤝 endorse theirs.",
        choices:[{label:"🗳️ Other path",fn:function(){setTimeout(openPolitics,0);}}]};
      showEvent();renderAll();return false;
    }
    applyDefectorDebuff(info.defect);
    news("🔀 "+PARTIES[info.party].short+"s ACCEPT ("+acc.score+"%). Debuff −"+info.defect+
      ": base▼ campaign▼ ◆ gain▼ 👍 cap▼ — decays ~3/yr.");
  }
  G.chosenPath=path;G.decisionFor=G.nextElectionDay;
  var poll=pollFor(path);
  news("🗳️ "+electionNumber()+"/5: "+info.label+". Poll ≈ "+poll.share.toFixed(0)+
    "% ("+poll.winChance+"% win). 📣 Politics.");
  hint("📣 Rally/ads/debate in Politics · 🗳️ "+daysToElection()+"d.");
  renderAll();
  if(!fromModal&&sheetKind==="politics")openPolitics();
  return true;
}
var CAMPAIGN_ACTIONS=[
 {id:"rally",icon:"📣",name:"Rally",cost:"◆3",can:function(){return G.influence>=3;},
  pay:function(){G.influence-=3;}},
 {id:"ads",icon:"📺",name:"Ads",cost:"$8bn",can:function(){return G.treasury>=8;},
  pay:function(){G.treasury-=8;}},
 {id:"debate",icon:"🎤",name:"Debate",cost:"◆2",can:function(){return G.influence>=2;},
  pay:function(){G.influence-=2;}}];
function campaignAction(id){
  var a=CAMPAIGN_ACTIONS.filter(function(x){return x.id===id;})[0];
  if(!G.chosenPath){toast("🗳️ Pick path first");return;}
  if(daysToElection()>180){toast("📣 Season: −180d");return;}
  if(G.campaignCds[id]>0){toast("⏳ "+a.name+" "+durStr(G.campaignCds[id]));return;}
  if(!a.can()){toast("Need "+a.cost);return;}
  a.pay();G.campaignCds[id]=30;
  var n=G.campaignCounts[id]++; // diminishing returns
  var eff=1-Math.min(0.5,G.defectorDebuff*0.02); // defector debuff: campaign effectiveness ▼
  var gain=1.1/(1+n*0.55)*eff;
  G.campaignBoost+=gain;
  news(a.icon+" "+a.name+": poll +"+gain.toFixed(1)+(eff<0.98?" (🔀 blunted)":"")+
    ". Now ≈ "+pollFor(G.chosenPath).share.toFixed(0)+"%.");
  renderAll();if(sheetKind==="politics")openPolitics();
}
function impeachmentRisk(){
  var parts=[],risk=4;
  function add(label,pts){parts.push([label,pts]);risk+=pts;}
  add("👍 "+Math.round(G.approval)+"%",Math.max(0,40-G.approval)*1.5-Math.max(0,G.approval-55)*0.25);
  add("📰 scandal "+Math.round(G.scandalHeat),G.scandalHeat*0.75);
  var occ=occupied(),maxUnrest=occ.length?Math.max.apply(null,occ.map(function(s){return s.occ.unrest;})):0;
  add("⚔/🔥"+(occ.length?" (×"+occ.length+", max "+Math.round(maxUnrest)+")":""),
    occ.length*4+maxUnrest*0.22);
  add("💳 fiscal ("+fmt(G.debt)+", 💰 "+fmt(G.treasury)+")",
    (G.debt>1050?14:G.debt>950?7:0)+(G.treasury<0?10:0));
  add("🚧 "+Math.round(G.immigration),Math.max(0,G.immigration-130)*0.18);
  add("🧑‍🤝‍🧑🚨 welfare crisis",14*crisisScale("social"));
  add("💳🚨 default scare",6*crisisScale("debt"));
  add("🇲🇽⚔ contested state",G.incursion&&G.incursion.stage==="contested"?8:0);
  add("🔀 distrust −"+G.defectorDebuff.toFixed(0),G.defectorDebuff*0.35);
  add("🛡️ whip shield",-G.whipShield);
  if(G.impeachImmunity>0)add("🕊️ immunity ("+durStr(G.impeachImmunity)+")",-40);
  return{risk:clamp(risk,0,100),parts:parts};
}
function whipVotes(){
  if(G.whipCd>0){toast("⏳ Whip "+durStr(G.whipCd));return;}
  if(G.influence<4){toast("Need ◆4");return;}
  G.influence-=4;G.whipCd=60;G.whipUses++;
  var gain=13/(1+(G.whipUses-1)*0.35); // diminishing returns
  G.whipShield=clamp(G.whipShield+gain,0,34);
  G.approval=clamp(G.approval-0.5,2,96);
  news("🏛️ Whipped: risk "+Math.round(impeachmentRisk().risk)+
    "/100 (🛡️+"+gain.toFixed(0)+", fades).");
  renderAll();if(sheetKind==="politics")openPolitics();
}
function resolveImpeachment(){
  G.impeachDue=false;setSpeed(0);
  var imp=impeachmentRisk();
  var survival=Math.round(clamp(30+G.approval*0.75+G.influence*1.1+(G.defectorDebuff>2?-8:6)-imp.risk*0.42,3,96));
  pendingEvent={title:"🏛️ Impeachment vote!",
    body:"Risk <b>"+Math.round(imp.risk)+"/100</b> — removal vote.<br>"+
      imp.parts.map(function(p){return p[0]+" <b class='"+(p[1]<=0?"up":"down")+"'>"+sgn(p[1],0)+"</b>";}).join("<br>")+
      "<br><br>Survive ≈ <b>"+survival+"%</b> (👍·◆·loyalty vs risk).",
    choices:[
      {label:"◆6 whip (+12% survive)",fn:function(){
        if(G.influence<6){toast("Need ◆6");return false;}
        G.influence-=6;finishImpeachment(Math.min(97,survival+12));}},
      {label:"🏛️ Vote ("+survival+"%)",fn:function(){finishImpeachment(survival);}}]};
  showEvent();
}
function finishImpeachment(survival){
  if(rnd()*100<survival){
    G.scandalHeat*=0.4;G.approval=clamp(G.approval-4,2,96);
    G.impeachImmunity=360;G.impeachWarned=false;G.whipShield=0;
    news("🏛️ Impeachment FAILS ("+survival+"%). 👍−4, 📰 cools, 12mo immunity.");
    hint("🏛️ Survived. 👍▲ 📰/🔥▼ before immunity ends.");
  }else{
    gameOver("impeached","Removed ("+survival+"% survive odds). Administration ends mid-term.");
  }
}
function driftValuesToward(platform,strength){
  var changed=[];
  VALUES.forEach(function(v){
    if(G.valuesUS[v.id]!==platform[v.id]){
      G.vStrUS[v.id]-=strength;
      if(G.vStrUS[v.id]<0.12){G.valuesUS[v.id]=platform[v.id];G.vStrUS[v.id]=0.18;
        changed.push(v.icon+" "+(platform[v.id]===0?v.a:v.b));}
    }else G.vStrUS[v.id]=clamp(G.vStrUS[v.id]+0.05,0.05,0.92);
  });
  return changed;
}
function resultsMapHTML(results){
  var tiles=US.map(function(st){
    var r=results[st.a],m=r.demMargin,a=Math.min(Math.abs(m),30);
    var hue=m>=0?212:4,light=70-a*1.15,sat=48+a*1.1;
    return '<span class="tile" style="grid-column:'+(st.x+1)+';grid-row:'+(st.y+1)+
      ';background:linear-gradient(180deg,hsl('+hue+','+sat+'%,'+(light+7)+'%),hsl('+hue+','+sat+'%,'+light+'%));color:'+
      (a<7?"#16233c":"#fff")+'" title="'+st.n+" · "+st.ev+" EV · "+(m>=0?"D+":"R+")+Math.abs(m).toFixed(1)+
      '"><b>'+st.a+'</b><span>'+st.ev+'</span></span>';
  }).join("");
  return '<div class="tilegrid" aria-label="Election results map by state">'+tiles+'</div>'+
    '<div class="legend">🔵/🔴 winner · pale=close · EV</div>';
}
function resolveElection(){
  var path=G.chosenPath||"selfOwn";
  var poll=pollFor(path),info=poll.info,num=electionNumber();
  // state-by-state resolution to 270 EV: common national swing + state noise
  var natSwing=(rnd()+rnd()-1)*2.6;
  var results={},candEV=0,oppEV=0,demEV=0,repEV=0,flips=[],closest=[];
  US.forEach(function(st){
    var dm=demMargin(st,path).margin+natSwing+(rnd()+rnd()+rnd()-1.5)*3.2;
    var winner=dm>=0?"D":"R";
    results[st.a]={demMargin:dm,winner:winner,ev:st.ev};
    if(winner==="D")demEV+=st.ev;else repEV+=st.ev;
    if(winner===info.party)candEV+=st.ev;else oppEV+=st.ev;
    if(G.lastElectionWinners[st.a]&&G.lastElectionWinners[st.a]!==winner)
      flips.push(st.n+" ("+st.ev+" EV) → "+PARTIES[winner].icon);
    closest.push({st:st,margin:dm});
    // slow structural realignment from the actual result
    st.structLean=clamp(st.structLean+clamp(dm-st.structLean,-3,3)*0.07,-55,60);
  });
  closest.sort(function(a,b){return Math.abs(a.margin)-Math.abs(b.margin);});
  G.lastResults={results:results,candEV:candEV,oppEV:oppEV,demEV:demEV,repEV:repEV,num:num};
  G.electionsHeld++;
  var breakdown=poll.parts.map(function(p){
    return p[0]+" <b class='"+(p[1]>=0?"up":"down")+"'>"+sgn(p[1],1)+"</b>";}).join("<br>")+
    "<br>🎲 night swing <b class='"+(natSwing>=0?"up":"down")+"'>"+sgn(natSwing,1)+"</b> (Dem)";
  var resultHTML=resultsMapHTML(results)+
    "<p><b>"+PARTIES[info.party].icon+" "+info.candidateName+": "+candEV+" EV</b> · opponent: <b>"+oppEV+
    " EV</b> (270 wins) · 🔵 "+demEV+" · 🔴 "+repEV+"<br>"+
    "📍 Closest: "+closest.slice(0,6).map(function(c){
      return c.st.n+" ("+c.st.ev+" EV, "+(c.margin>=0?"D+":"R+")+Math.abs(c.margin).toFixed(1)+")";}).join(" · ")+
    "<br>🔀 Flips: "+(flips.length?flips.join(" · "):"—")+"</p>";
  US.forEach(function(st){G.lastElectionWinners[st.a]=results[st.a].winner;});
  setSpeed(0);
  if(candEV<270){
    gameOver("election","🗳️ "+num+"/5 lost: "+info.label+" <b>"+candEV+
      " EV</b> (270 needed; proj. "+poll.ev.candEV+"+"+poll.ev.tossEV+" toss-up, "+
      poll.winChance+"% win).<br><br>"+resultHTML+"<br>"+breakdown);
    return;
  }
  G.electionsWon++;
  if(num>=5){ // winning the 5th election at Year 10 wins the game
    gameOver("win","🏆 <b>5/5 WON</b> — "+info.label+" <b>"+candEV+
      " EV</b> Y10. Decade survived.<br><br>"+resultHTML+"<br>"+breakdown);
    return;
  }
  // inauguration: update president / party / platform drift
  var oldParty=G.party,changed=[];
  if(info.self){
    G.presidentTerms++;
    if(info.party!==oldParty){G.party=info.party;G.partySinceDay=G.day;
      changed=driftValuesToward(PARTIES[info.party].platform,0.14);}
    G.approval=clamp(G.approval+2,2,96-G.defectorDebuff*0.5);
  }else{
    var c=info.cand;
    G.presidentName=c.name;G.presidentIsPlayer=false;G.presidentTerms=1;
    if(info.party!==oldParty)G.partySinceDay=G.day;
    G.party=info.party;
    changed=driftValuesToward(c.platform,path==="succOpp"?0.26:0.18);
    G.approval=clamp(G.approval*0.6+c.popularity*0.4+(path==="succOwn"?2:-1),2,96);
    G.history.push({name:c.name,party:c.party,fromDay:G.day,how:path==="succOpp"?"endorsed":"anointed"});
  }
  if(info.self&&info.party!==oldParty)
    G.history.push({name:"You",party:info.party,fromDay:G.day,how:"defected"});
  G.nextElectionDay+=ELECTION_EVERY;G.chosenPath=null;G.decisionFor=0;
  G.campaignBoost=0;G.campaignCounts={rally:0,ads:0,debate:0};G.stateCampaign={};
  G.candidates=null;ensureCandidates();G.whipUses=0;
  initElectionMapTracking();
  US.forEach(function(st){G.lastElectionWinners[st.a]=results[st.a].winner;});
  var relNote=changed.length?" ⚖️ "+changed.join(" · ")+
    " — 🇲🇽 drift "+sgn(valuesNet().net,2)+"/mo, cap "+Math.round(relationCap())+".":"";
  news("🗳️🏆 "+num+"/5 WON ("+candEV+" EV): "+PARTIES[G.party].icon+" "+
    G.presidentName+" Y"+(num*2+1)+"–"+(num*2+2)+"."+relNote);
  pendingEvent={title:"🏆 Election "+num+"/5 won — "+candEV+" EV",
    body:"<b>"+info.label+"</b> <b>"+candEV+"–"+oppEV+" EV</b> (proj. "+poll.ev.candEV+"+"+
      poll.ev.tossEV+").<br><br>"+resultHTML+"<br>"+breakdown+
      "<br><br>🏛️ <b>"+G.presidentName+"</b> ("+PARTIES[G.party].icon+" "+
      PARTIES[G.party].short+") 2y."+(changed.length?"<br>⚖️ drift: "+changed.join(" · "):"")+
      (G.defectorDebuff>0.5?"<br>🔀 debuff −"+G.defectorDebuff.toFixed(0)+" (~3/yr decay).":"")+
      "<br>Next 🗳️ "+(num+1)+"/5 in 2y"+(num===4?" — FINAL Y10, no lame duck!":"")+".",
    choices:[{label:"▶ Govern on",fn:function(){
      hint("🏛️ New term. 🗳️ "+(num+1)+"/5 in 2y — swing map in Politics.");}}]};
  showEvent();renderAll();
}
function showElectionDecision(){
  setSpeed(0);
  var num=electionNumber();
  var body="🗳️ <b>"+num+"/5</b> in <b>"+daysToElection()+"d</b> (end Y"+(num*2)+
    "). No midterms. Pick path; "+
    "📣 then opens in Politics. Poll = live."+
    (num===5?"<br><b>FINAL:</b> win = 🏆, lose = 💀. 😩 fatigue max if 🏃 again.":"")+
    PATHS.map(function(path){
      var poll=pollFor(path),info=poll.info,extra="";
      if(info.defect>0){var acc=acceptanceFor(path);
        extra="<br>🔀 debuff <b>−"+info.defect+"</b> · accept ≈ <b>"+acc.score+"%</b> ("+
          acc.parts.map(function(p){return p[0]+" "+sgn(p[1],0);}).join(" · ")+")";}
      if(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay)
        extra+="<br><span class='down'>🚪 Rejected this cycle.</span>";
      return "<br><br><b>"+info.label+"</b> — poll <b>"+poll.share.toFixed(0)+"%</b> · proj. <b>"+
        poll.ev.candEV+" EV</b>+"+poll.ev.tossEV+" ("+poll.winChance+"% win)"+extra;
    }).join("");
  pendingEvent={title:"🗳️ "+num+"/5 — pick path",body:body,
    choices:PATHS.filter(function(path){
        return !(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay);})
      .map(function(path){
        var poll=pollFor(path);
        return{label:poll.info.label+" — "+poll.share.toFixed(0)+"% · "+poll.ev.candEV+" EV",
          fn:function(){return choosePath(path,true);}};})};
  showEvent();
}
function checkPoliticalMilestones(){
  if(!G||G.over||pendingEvent)return;
  ensureCandidates();
  if(G.impeachDue){resolveImpeachment();return;}
  if(G.day>=G.nextElectionDay){resolveElection();return;}
  var dte=daysToElection();
  if(dte<=180&&G.seasonWarnedFor!==G.nextElectionDay){
    G.seasonWarnedFor=G.nextElectionDay;
    news("🗳️ Season: "+electionNumber()+"/5 in "+dte+
      "d. Pick path + 📣 in Politics.");
    hint("🗳️ "+electionNumber()+"/5 in "+dte+"d — Politics: path + 📣.");
  }
  if(dte<=150&&!G.chosenPath){showElectionDecision();return;}
}
function legacyHTML(){
  var parts=scoreParts(),total=totalScore();
  var grade=total>=75?"🏆 Statesman":total>=60?"🥈 Solid":total>=45?"😐 Mixed":"📉 Rough";
  return '<div class="big">'+grade+' — '+total+'/100</div><div style="margin:12px 0">'+
    parts.map(function(p){return meterHTML(p[0],p[1],0,100,
      p[1]>=60?"var(--up)":p[1]>=40?"var(--gold)":"var(--down)","<b>"+Math.round(p[1])+"</b>");}).join("")+'</div>'+
    '<p class="sm mut" style="line-height:1.8">🗳️ <b>'+G.electionsWon+'/5</b> · survived '+
    (G.day/360).toFixed(1)+'y · 🔀×'+G.defections+
    '<br>🏛️ '+G.history.map(function(h){
      return PARTIES[h.party].icon+" "+h.name+" ("+h.how+", Y"+(1+Math.floor(h.fromDay/360))+")";}).join(" → ")+
    '<br>🇲🇽 own '+weightedShare().toFixed(1)+'% · 🚧 '+borderShare().toFixed(1)+
    '% · ⚔ '+occupied().length+' · ⚖️ '+valuesNet().matches+'✓/'+valuesNet().clashes+
    '✗ · 🤝 '+Math.round(G.relation)+' · 🚧 '+Math.round(G.immigration)+
    ' · ⚡ '+(G.greenDev?"🌱 "+Math.round(G.greenStock):"⛏️ conventional")+
    ' · 💵 '+fmt(G.cumDiv,1)+' · 🎁 '+fmt(G.cumAid,1)+' · 💰 '+fmt(G.treasury)+'</p>';
}
function gameOver(kind,detail){
  G.over=true;clearSave();G.endKind=kind;setSpeed(0);pendingEvent=null;
  var titles={win:"🏆 Victory — 5/5",
    election:"🗳️ Defeat",
    impeached:"🏛️ Removed"};
  var h='<p style="line-height:1.7">'+detail+'</p>'+legacyHTML()+
    '<button id="againBtn" style="width:100%">🔄 New game</button>';
  openSheet(titles[kind]||"🏁 Game over",h,"end");
  news(titles[kind]+" — "+totalScore()+"/100 · 🗳️ "+G.electionsWon+"/5.");
  document.getElementById("againBtn").onclick=function(){
    closeSheet();document.getElementById("start").style.display="flex";
    document.querySelector("#start .wrap").scrollTop=0;};
  renderAll();
}
/* ================= RENDER ================= */
function projRow(s){
  var rows=evProjection().rows;
  for(var i=0;i<rows.length;i++)if(rows[i].st===s)return rows[i];
  return null;
}
function tileStyle(s){
  if(mapMode==="political"){
    if(s.country==="US"){var r=projRow(s);return r&&r.demMargin<0?"red":"blue";}
    return s.ideo>=0?"ideoR":"ideoL";
  }
  return"";
}
function tileBg(s){
  if(mapMode==="political"){
    if(s.country!=="US")return"";
    var r=projRow(s),m=r?r.demMargin:s.lean0,a=Math.min(Math.abs(m),30);
    var hue=m>=0?212:4,light=72-a*1.15,sat=45+a*1.1;
    return "background:linear-gradient(180deg,hsl("+hue+","+sat+"%,"+(light+7)+"%),hsl("+hue+","+sat+"%,"+light+"%));color:"+(a<7?"#16233c":"#fff");
  }
  if(mapMode==="ideo"){var a=Math.abs(s.ideo),hue=s.ideo<0?272:30,dk=s.ideo<0?0:6;
    return "background:linear-gradient(180deg,hsl("+hue+","+Math.round(42+a*0.45)+"%,"+
      Math.round(56-a*0.24-dk)+"%),hsl("+hue+","+Math.round(52+a*0.45)+"%,"+Math.round(42-a*0.2-dk)+"%))";}
  if(mapMode==="share"){var v=s.country==="MX"?(s.occ?100:s.share):Math.min(100,((s.invPriv||0)+(s.invGov||0))*2);
    return "background:linear-gradient(180deg,hsl(45,85%,"+Math.round(62-clamp(v,0,100)*0.3)+
      "%),hsl(38,80%,"+Math.round(46-clamp(v,0,100)*0.24)+"%));color:"+(v>55?"#2c1e04":"#fff");}
  if(mapMode==="econ")return "background:linear-gradient(180deg,hsl(140,50%,"+Math.round(58-s.dev*0.26)+
    "%),hsl(150,55%,"+Math.round(42-s.dev*0.2)+"%))";
  var st=s.country==="MX"?(s.occ?-s.occ.unrest:s.sent):G.approval-50;
  return "background:linear-gradient(180deg,hsl("+Math.round(clamp((st+60)/1.6,0,130))+",55%,52%),hsl("+
    Math.round(clamp((st+60)/1.6,0,130))+",60%,38%))";
}
function tileVal(s){
  if(mapMode==="political")return s.country==="US"?s.ev+" EV":"";
  if(mapMode==="ideo")return Math.round(s.ideo);
  if(mapMode==="share")return s.country==="MX"?(s.occ?(s.occ.integrated?"🇺🇸✓":"⚔100%"):s.share.toFixed(0)+"%"):
    (((s.invPriv||0)+(s.invGov||0))>0.5?fmt((s.invPriv||0)+(s.invGov||0)):"");
  if(mapMode==="econ")return Math.round(s.dev);
  return s.country==="MX"?(s.occ?"🔥"+Math.round(s.occ.unrest):Math.round(s.sent)):Math.round(G.approval)+"%";
}
function tileHTML(s){
  var cls="tile "+tileStyle(s)+(s.a.length>=4?" long":"")+
    (s.country==="US"&&mapMode==="political"&&projRow(s)&&projRow(s).swing?" swing":"")+
    (s.country==="MX"&&s.border?" bordertile":"")+
    (s.occ?(s.occ.integrated?" integrated":" occupied"):"")+
    (selected===s?" selected":"");
  var flag=s.occ?(s.occ.unrest>=65&&!s.occ.integrated?"🔥":"⚔")
    :(G.incursion&&G.incursion.a===s.a?(G.incursion.stage==="contested"?"🇲🇽⚔":"🇲🇽⚠️"):"");
  return '<button class="'+cls+'" data-tile="'+s.country+":"+s.a+'" style="grid-column:'+(s.x+1)+
    ';grid-row:'+(s.y+1)+';'+tileBg(s)+'" aria-label="'+s.n+'" title="'+s.n+'">'+
    (flag?'<span class="flag">'+flag+'</span>':"")+'<b>'+s.a+'</b><span>'+tileVal(s)+'</span></button>';
}
function renderHUD(){
  var imm=G.immigration;
  document.getElementById("hud").innerHTML=
   '<div class="stat" id="clockbox"><span class="date">📅 '+dateStr()+'</span>'+
   '<span class="sm mut">Y'+(1+Math.floor(G.month/12))+'/10 · M'+(G.month+1)+'/120</span>'+
   '<div id="termbar"><div id="termfill" style="width:'+Math.min(100,G.day/TOTAL_DAYS*100)+'%"></div></div></div>'+
   '<span class="stat" title="President and party"><small>🏛️ PRES.</small>'+PARTIES[G.party].icon+' '+
     G.presidentName+' · '+PARTIES[G.party].short+'</span>'+
   '<span class="stat" title="Five must-win elections: end of Years 2, 4, 6, 8, 10"><small>🗳️ '+
     Math.min(5,G.electionsWon+1)+'/5</small>'+(G.over?"—":daysToElection()+"d")+'</span>'+
   (impeachmentRisk().risk>=50?'<span class="stat" title="Impeachment risk — open Politics"><small>🏛️⚠️ IMPEACH</small><span class="down">'+
     Math.round(impeachmentRisk().risk)+'/100</span></span>':"")+
   (crisisSectors().length?'<span class="stat" title="Sector crisis — open Budget, restore at/above minimum"><small>🚨 CRISIS</small><span class="down">'+
     crisisSectors().map(function(c){return c.icon;}).join(" ")+'</span></span>':"")+
   (G.incursion?'<span class="stat" title="Mexico incursion — open Diplomacy"><small>🇲🇽⚔</small><span class="down">'+
     G.incursion.a+(G.incursion.stage==="contested"?" "+Math.round(G.incursion.severity):" ⚠️")+'</span></span>':"")+
   '<span class="stat goldstat" title="Treasury"><small>💰</small><span class="v '+(G.treasury<0?"down":"")+'">'+fmt(G.treasury)+
     '</span> <span class="sm '+(G.lastNet>=0?"up":"down")+'">'+sgn(G.lastNet,1)+'/mo</span></span>'+
   '<span class="stat" title="◆ influence — 👍25%→+0.2/mo · 50%→+1.0 · 75%→+1.5 · max ~1.6 ⚖️ (cap ◆24)'+(G.defectorDebuff>0.5?' · 🔀 debuff cuts gain':"")+'"><small>◆</small>'+Math.floor(G.influence)+' <span class="sm mut">+'+influenceRate().toFixed(1)+'/mo</span></span>'+
   '<span class="stat" title="Approval — higher 👍 = faster ◆ growth"><small>👍</small><span class="'+(G.approval<35?"down":"")+'">'+Math.round(G.approval)+'%</span></span>'+
   '<span class="stat" title="Economy: GDP growth / inflation / Fed rate — tap 📈 Economy"><small>📈 ECON</small>'+
     G.econ.growth.toFixed(1)+'% · 🔥<span class="'+(G.econ.infl>4?"down":"")+'">'+G.econ.infl.toFixed(1)+
     '%</span> · 🏦'+G.econ.fed.toFixed(2)+'%</span>'+
   '<span class="stat" title="Relation with Mexico"><small>🤝</small>'+relFace()+' '+Math.round(G.relation)+
     (G.relation<=-60?' <span class="down">🚫</span>':"")+'</span>'+
   '<span class="stat" title="Illegal immigration flow index (100 = start)"><small>🚧</small><span class="'+
     (imm>110?"down":imm<75?"up":"")+'">'+Math.round(imm)+'</span></span>'+
   '<span class="stat" title="Dividends"><small>💵</small>'+fmt(G.lastDiv,1)+'/mo</span>'+
   '<span class="stat" title="Investment Reserve: idle budget % saved up for 🏛️ government investment"><small>🏦</small>'+
     fmt(G.reserveFund)+' <span class="sm mut">+'+fmt(reserveInflow(),1)+'/mo</span></span>'+
   '<span class="stat" title="Private capital you can steer with ◆ influence; regenerates with confidence"><small>🏢 CAP</small>'+
     fmt(G.privCap)+' <span class="sm mut">😊'+Math.round(G.privConf)+'</span></span>'+
   '<span class="speed"><button id="btnDay" title="Advance one day">+Day ▸</button>'+
   '<button id="btnPause" aria-label="Pause" class="'+(speed===0?"sel":"")+'">⏸</button>'+
   '<button data-speed="1" class="'+(speed===1?"sel":"")+'" title="Play: days tick by">▶</button>'+
   '<button data-speed="2" class="'+(speed===2?"sel":"")+'" title="Faster">▶▶</button>'+
   '<button data-speed="3" class="'+(speed===3?"sel":"")+'" title="Fastest">⏩</button></span>';
  document.getElementById("btnDay").onclick=function(){setSpeed(0);tickDay();};
  document.getElementById("btnPause").onclick=function(){setSpeed(0);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-speed]"),function(b){
    b.onclick=function(){setSpeed(+b.getAttribute("data-speed"));};});
}
function renderMap(){
  var modes=[["political","🗳️","Political / election map"],["ideo","🧭","Ideology"],
    ["share","🇺🇸 %","Share / control"],["econ","🏭","Development"],["sent","😊","Sentiment / unrest"]];
  var h='<div class="mapwrap"><div class="panel">'+
   '<div class="maphead"><h2>🇺🇸 America <span class="amp">&amp;</span> 🇲🇽 Mexico</h2>'+
   '<span class="modes">'+modes.map(function(m){
     return '<button data-mode="'+m[0]+'" class="'+(mapMode===m[0]?"sel":"")+'" title="'+m[2]+'" aria-label="'+m[2]+'">'+m[1]+'</button>';}).join("")+'</span></div>'+
   '<div class="tilegrid" aria-label="United States tile map">'+US.map(tileHTML).join("")+'</div>'+
   '<div class="borderline">🚧 US–MEXICO BORDER 🚧</div>'+
   '<div class="tilegrid" aria-label="Mexico tile map">'+MX.map(tileHTML).join("")+'</div>'+
   '</div></div>';
  var _main=document.getElementById("main"),_st=_main.scrollTop;
  _main.innerHTML=h;_main.scrollTop=_st;
  Array.prototype.forEach.call(document.querySelectorAll("[data-mode]"),function(b){
    b.onclick=function(){mapMode=b.getAttribute("data-mode");renderMap();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-tile]"),function(b){
    b.onclick=function(){var p=b.getAttribute("data-tile").split(":");
      var s=(p[0]==="MX"?MX:US).filter(function(x){return x.a===p[1];})[0];
      selected=s;renderMap();openState(s);};});
}
var DOCK=[["map","🗺️","Map"],["budget","🏛️","Budget"],["economy","📈","Economy"],["politics","🗳️","Politics"],
  ["invest","💼","Invest"],["diplo","🤝","Diplo"],["menu","☰","Menu"]];
function renderDock(){
  document.getElementById("dock").innerHTML=DOCK.map(function(d){
    var badge=(d[0]==="budget"&&warnSectors().length)?
        '<span class="badge">'+(crisisSectors().length?"🚨":"!")+'</span>'
      :(d[0]==="diplo"&&(G.grievance>=55||occupied().length>0||G.incursion))||
      (d[0]==="politics"&&(daysToElection()<=180||impeachmentRisk().risk>=50))||
      (d[0]==="economy"&&(G.econ.infl>=5||G.econ.infl<0))?'<span class="badge">!</span>':"";
    var sel=sheetKind===d[0]||(d[0]==="menu"&&["dossier","news","help"].indexOf(sheetKind)>=0);
    return '<button data-dock="'+d[0]+'" class="'+(sel?"sel":"")+'" aria-label="'+d[2]+'"><span class="ic">'+d[1]+'</span><span class="lbl">'+d[2]+'</span>'+badge+'</button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-dock]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-dock"));};});
  fitViewport();
}
function renderAll(){renderHUD();renderMap();renderDock();}
/* ================= SHEETS ================= */
function openSheet(title,html,kind){
  var body=document.getElementById("sheetBody");
  var keep=sheetKind===(kind||"")&&document.getElementById("overlay").classList.contains("open");
  var st=keep?body.scrollTop:0;
  sheetKind=kind||"";
  document.getElementById("sheetTitle").textContent=title;
  body.innerHTML=html;body.scrollTop=st;
  document.getElementById("overlay").classList.add("open");
  renderDock();
}
function closeSheet(){document.getElementById("overlay").classList.remove("open");sheetKind="";renderDock();}
document.getElementById("sheetClose").onclick=closeSheet;
document.getElementById("overlay").addEventListener("click",function(e){
  if(e.target===this&&!pendingEvent)closeSheet();});
function openScreen(k){
  if(k==="map"){closeSheet();return;}
  if(k==="budget")openBudget(); else if(k==="economy")openEconomy();
  else if(k==="politics")openPolitics(); else if(k==="invest")openInvest();
  else if(k==="diplo")openDiplomacy(); else if(k==="dossier")openDossier();
  else if(k==="news")openNews(); else if(k==="help")openHelp(); else if(k==="menu")openMenu();
}
function refreshSheet(){if(sheetKind&&sheetKind!=="state")openScreen(sheetKind);}
function meterHTML(label,val,min,max,color,note,zoneFrom){
  var pct=clamp((val-min)/(max-min)*100,0,100);
  var zone=zoneFrom!=null?'<span class="zone" style="left:'+clamp((zoneFrom-min)/(max-min)*100,0,100)+'%;right:0"></span>':"";
  return '<div class="sm"><b>'+label+'</b> '+note+'</div><div class="meter">'+zone+
    '<i style="width:'+pct+'%;background:'+color+'"></i></div>';
}
function spectrumHTML(markers){
  return '<div class="spectrum">'+markers.map(function(m){
    return '<span class="mk" style="left:calc('+clamp((m[1]+100)/2,0,100)+'% - 1px)"><em>'+m[0]+'</em></span>';}).join("")+'</div>'+
    '<div class="sm mut" style="display:flex;justify-content:space-between"><span>🟣 −100 statist</span><span>0</span><span>🟠 +100 market</span></div>';
}
function valuesHTML(editable){
  var showSal=intelOn(),view=valuesCountry;
  var h='<div class="tabs" role="tablist" aria-label="Whose values">'+
    '<button data-vcountry="US" class="'+(view==="US"?"sel":"")+'">🇺🇸 USA</button>'+
    '<button data-vcountry="MX" class="'+(view==="MX"?"sel":"")+'">🇲🇽 Mexico</button>'+
    '<span class="sm mut" style="align-self:center">tap = effects · flag = other 🇺🇸/🇲🇽</span></div>'+
    '<div class="eu5stack">';
  h+=VALUES.map(function(v){
    var us=G.valuesUS[v.id],mx=G.valuesMX[v.id],match=us===mx;
    var side=view==="US"?us:mx, str=view==="US"?G.vStrUS[v.id]:G.vStrMX[v.id];
    var oSide=view==="US"?mx:us, oStr=view==="US"?G.vStrMX[v.id]:G.vStrUS[v.id];
    var oFlag=view==="US"?"🇲🇽":"🇺🇸";
    var hues=VAL_SCENE[v.id], icons=VAL_POLE_ICON[v.id];
    var scene="background:linear-gradient(100deg,hsl("+hues[0]+",38%,30%),hsl("+hues[1]+",34%,22%) 62%,hsl("+hues[0]+",30%,16%)),"+
      "radial-gradient(220px 60px at 22% 88%,hsla("+hues[0]+",55%,55%,.5),transparent 70%),"+
      "radial-gradient(260px 70px at 82% 15%,hsla("+hues[1]+",55%,50%,.45),transparent 70%)";
    var fill=side===0
      ?'<span class="fill" style="right:50%;width:'+(str*50).toFixed(1)+'%"></span>'
      :'<span class="fill" style="left:50%;width:'+(str*50).toFixed(1)+'%"></span>';
    var oPos=50+(oSide===0?-1:1)*oStr*50;
    var banner='<button class="vbanner" data-vbanner="'+v.id+'" aria-expanded="'+(selectedValue===v.id)+
      '" aria-label="'+v.a+" versus "+v.b+": "+(view==="US"?"USA":"Mexico")+" leans "+
      (side===0?v.a:v.b)+" strength "+str.toFixed(2)+'">'+
      '<span class="scene" style="'+scene+'"></span>'+
      '<span class="vribbon left '+(side===0?"lit":"dim")+'"><span class="medal">'+icons[0]+'</span><span>'+v.a+'</span></span>'+
      '<span class="vribbon right '+(side===1?"lit":"dim")+'"><span class="medal">'+icons[1]+'</span><span>'+v.b+'</span></span>'+
      '<span class="vtrack">'+fill+'<span class="diamond"></span>'+
      '<span class="othermk" style="left:'+oPos.toFixed(1)+'%">'+oFlag+'</span></span>'+
      '<span class="vstrength">'+str.toFixed(2)+'</span>'+
      '<span class="vmatch '+(match?"up":"down")+'" title="'+(match?"USA and Mexico match":"USA and Mexico clash")+'">'+
      (match?"✓":"✗")+'</span></button>';
    if(selectedValue!==v.id)return banner;
    var drift=(match?0.20:-0.24)*v.sal;
    var tied=BUDGET_CATS.filter(function(c){return catTies(c).some(function(t){return t.v===v.id;});});
    var detail='<div class="vdetail">'+v.icon+' <b>'+(side===0?v.a:v.b)+'</b> '+
      (view==="US"?"🇺🇸":"🇲🇽")+' lean <b>'+str.toFixed(2)+'</b> · '+oFlag+' '+
      (oSide===0?v.a:v.b)+' '+oStr.toFixed(2)+' · '+(match?'<span class="up">✓ match</span>':'<span class="down">✗ clash</span>')+
      '<br>🤝 drift <b class="'+(drift>=0?"up":"down")+'">'+sgn(drift,2)+'/mo</b>'+
      (showSal?' · '+'★'.repeat(v.sal):' · ★? (🛰/🕵)')+
      '<br>🇺🇸 now: '+v.fx[us]+
      (tied.length?'<br>🏛️ ×: '+tied.map(function(c){
        return c.icon+' '+c.name+' <b>×'+sectorEff(c).mult.toFixed(2)+'</b>';}).join(" · "):"")+
      (editable?'<div class="btnrow"><button data-reform="'+v.id+'" '+
        (G.reformCd>0||G.influence<5?"disabled":"")+'>⚖️ Reform → '+(us===0?v.b:v.a)+
        ' ◆5 · lean 0.18</button></div>':
        '<br><span class="sm mut">Reform in 🤝/📖 → ⚖️.</span>')+
      '</div>';
    return banner+detail;
  }).join("");
  return h+'</div>';
}
function wireReformButtons(root){
  Array.prototype.forEach.call(document.querySelectorAll("[data-vcountry]"),function(b){
    b.onclick=function(){valuesCountry=b.getAttribute("data-vcountry");
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-vbanner]"),function(b){
    b.onclick=function(){var id=b.getAttribute("data-vbanner");
      selectedValue=selectedValue===id?null:id;
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-reform]"),function(b){
    b.onclick=function(){pendingReform=b.getAttribute("data-reform");
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  var cf=document.getElementById("reformConfirm");
  if(cf)cf.onclick=function(){doReform(pendingReform);};
  var cc=document.getElementById("reformCancel");
  if(cc)cc.onclick=function(){pendingReform=null;
    if(sheetKind==="dossier")openDossier();else openDiplomacy();};
}
function reformCardHTML(){
  if(!pendingReform)return"";
  var p=reformPreview(valById(pendingReform)),v=p.v;
  return '<div class="card goldcard" style="margin-bottom:10px"><h3>⚖️ Reform — '+v.icon+' '+
    (p.cur===0?v.a:v.b)+' → '+(p.next===0?v.a:v.b)+'</h3>'+
    '<div class="why">◆'+p.cost+' · ⏳6mo<br>'+
    '🤝 drift <b class="'+(p.driftDelta>=0?"up":"down")+'">'+sgn(p.driftDelta,2)+'/mo</b> · cap '+
    Math.round(relationCap())+' → <b>'+Math.round(clamp(relationCap()+p.capDelta,8,95))+'</b><br>'+
    '👍 <b class="'+(p.appr>=0?"up":"down")+'">'+sgn(p.appr)+'</b><br>'+
    '⚙️ '+v.fx[p.cur]+' → <b>'+v.fx[p.next]+'</b><br>'+
    (p.budDelta.length?'🏛️ ×: '+p.budDelta.map(function(d){
      return d.cat.icon+' '+d.cat.name+' ×'+d.from.toFixed(2)+' → <b class="'+
        (d.to>=d.from?"up":"down")+'">×'+d.to.toFixed(2)+'</b>';}).join(" · ")+
      ' <span class="sm mut">(lean 0.18 → consolidates)</span><br>':"")+
    (p.next===G.valuesMX[v.id]?'✓ = 🇲🇽 ('+(G.valuesMX[v.id]===0?v.a:v.b)+') ▲':
      '✗ ≠ 🇲🇽 ('+(G.valuesMX[v.id]===0?v.a:v.b)+') ▼')+'</div>'+
    '<div class="btnrow"><button id="reformConfirm" class="primary">✅ Reform ◆'+p.cost+'</button>'+
    '<button id="reformCancel">Cancel</button></div></div>';
}
/* ===== investment channel UI (🏢 private vs 🏛️ government, preview first) ===== */
function channelCardsHTML(s){
  var isMX=s.country==="MX",tiers=isMX?[1,5,10,25]:[5,10,25];
  function btns(channel){
    return '<div class="amt">'+tiers.map(function(a){
      var pv=investPreview(s,channel,a);
      var gain=isMX?"+"+pv.gain.toFixed(1)+"pts":"+"+fmt(pv.gain,0);
      var cost=channel==="priv"?"◆"+pv.costInf+" · cap "+fmt(a,0):"🧾/🏦/💳";
      return '<button data-invchan="'+channel+':'+a+'" '+(pv.ok?"":"disabled")+'>'+fmt(a)+
        '<br><span class="sm">'+gain+' · '+cost+'</span></button>';}).join("")+'</div>';
  }
  var privPv=investPreview(s,"priv",tiers[0]);
  var h='<div class="chan priv"><h4>🏢 Private</h4>'+
    '<div class="why">Steer private capital — <b>no 🧾/🏦/💳</b>. Cost ◆ + 🏢 cap.'+
    '<br>Cap <b>'+fmt(G.privCap,1)+'</b>/'+fmt(privCapMax(),0)+' · 😊<b>'+Math.round(G.privConf)+
    '</b> → <b>×'+privEff().toFixed(2)+'</b> · +~'+
    fmt(2.2+G.privConf/22,1)+'/mo'+
    '<br>Returns → private econ. (jobs/tax/👍); 💰 keeps 25%. '+
    'Pull ×0.55'+(isMX?', friction▼.':'.')+'</div>'+
    btns("priv")+(!privPv.ok?'<div class="sm down">'+privPv.reason+'</div>':"")+'</div>';
  h+='<div class="chan gov"><h4>🏛️ Government</h4>'+
    '<div class="why">State own — pull ×1.15, 💰 revenue'+
    (isMX?', 😠/friction▲':'')+'. '+
    'Source in preview: <b>🧾 budget</b> (room '+fmt(budgetRoom(),1)+
    ', squeeze), <b>🏦 reserve</b> ('+fmt(G.reserveFund,1)+', +'+
    fmt(reserveInflow(),1)+'/mo, '+G.budget.reserve+'% idle), <b>💳 debt</b> (fee '+
    debtFeePct().toFixed(1)+'%).</div>'+btns("gov")+'</div>';
  return h;
}
function investPreviewHTML(s){
  if(!pendingInvest||pendingInvest.a!==s.a||pendingInvest.country!==s.country)return"";
  var pv=investPreview(s,pendingInvest.channel,pendingInvest.amt,pendingInvest.source);
  var isMX=s.country==="MX",priv=pv.channel==="priv";
  var h='<div class="card goldcard" style="margin-top:10px"><h3>'+(priv?"🏢":"🏛️")+
    ' '+fmt(pv.amt,1)+' → '+(isMX?"🇲🇽 ":"🇺🇸 ")+s.n+'</h3><div class="why">';
  if(priv)h+='Cost: <b>◆'+pv.costInf+' + '+fmt(pv.amt,1)+' 🏢 cap</b> ('+
    fmt(G.privCap,1)+' → '+fmt(Math.max(0,G.privCap-pv.amt),1)+') · ×'+pv.eff.toFixed(2)+
    '<br>🧾/🏦/💳 untouched.';
  else{
    h+='<b>Source:</b>'+["budget","reserve","debt"].map(function(src){
      var so=pv.sources[src];
      return '<button class="srcbtn'+(pv.source===src?" sel":"")+'" data-invsrc="'+src+'" '+
        (so.ok?"":"disabled")+'>'+so.line+(so.ok?"":'<br><span class="down">✗ '+so.reason+'</span>')+'</button>';
    }).join("");
  }
  if(isMX){
    h+='<br>Gain: <b class="gold">+'+pv.gain.toFixed(1)+'pts</b> '+(priv?"🏢":"🏛️")+
      ' → '+s.share.toFixed(1)+'% → <b>'+(s.share+pv.gain).toFixed(1)+'%</b> (🏢'+
      (s.sharePriv+(priv?pv.gain:0)).toFixed(1)+'/🏛️'+(s.shareGov+(priv?0:pv.gain)).toFixed(1)+')'+
      '<br>💵 ≈ <b class="up">'+fmt(pv.divMo,2)+'/mo</b> — '+
      (priv?"💰 tax "+fmt(pv.divMo*0.25,2)+"/mo, rest private (👍/tax▲)":
            "→ 💰")+
      '<br>🧭 pull '+(priv?"×0.55":"×1.15")+
      (s.border?' · 🚧 jobs → 🚧▼':"")+
      (priv?'<br>😠 friction▼: 😊/😠 ~—':
            '<br>😠 +'+(pv.gain*0.18).toFixed(1)+', 🤝 −'+
            clamp(pv.gain*0.06,0.2,1.6).toFixed(1)+', 😊▼');
  }else{
    h+='<br>Gain: <b class="gold">+'+fmt(pv.gain,1)+' stock</b> → 🏢'+
      fmt(s.invPriv+(priv?pv.gain:0),1)+'/🏛️'+fmt(s.invGov+(priv?0:pv.gain),1)+
      '<br>🏭 dev +'+(pv.gain*0.05).toFixed(1)+' · jobless −'+(pv.gain*0.008).toFixed(2)+
      ' · output▲ margin▲ (√)'+
      '<br>'+(priv?"💵 tax ≈ +"+fmt(pv.gain*0.0035,2)+"/mo + 👍▲":
                   "💵 returns ≈ +"+fmt(pv.gain*0.0055,2)+"/mo")+
      ' · −0.4%/mo'+
      '<br>🧭 pull '+(priv?"×0.55":"×1.15");
  }
  if(!pv.ok)h+='<br><b class="down">✗ '+pv.reason+'</b>';
  h+='</div><div class="btnrow"><button id="invConfirm" class="primary" '+(pv.ok?"":"disabled")+'>✅ '+
    (priv?"🏢":"🏛️")+' '+fmt(pv.amt,1)+
    (!priv&&pv.source?" ("+{budget:"🧾",reserve:"🏦",debt:"💳"}[pv.source]+")":"")+
    '</button><button id="invCancel">Cancel</button></div></div>';
  return h;
}
function openState(s){
  selected=s;
  if(pendingInvest&&(pendingInvest.a!==s.a||pendingInvest.country!==s.country))pendingInvest=null;
  var isMX=s.country==="MX",pp=isMX?priceParts(s):null;
  var lean=isMX?(s.ideo>25?"🟠 market":s.ideo<-25?"🟣 statist":"⚪ centre")
    :(s.winner==="R"?"🔴 Rep 2024":"🔵 Dem 2024")+(s.swing?" · 🟨 swing":"");
  var h='<div class="kv">'+
   '<div><small>🏙️</small>'+s.cap+'</div><div><small>👥 ≈</small>'+s.pop.toFixed(1)+'M</div>'+
   '<div><small>🧭</small>'+lean+' ('+sgn(Math.round(s.ideo))+')</div>'+
   '<div><small>🏭</small>'+fmt(s.out)+'/mo · dev '+Math.round(s.dev)+'</div>'+
   '<div><small>🛠️</small>'+s.ind+'</div><div><small>⛏️</small>'+s.res+'</div>'+
   '<div><small>🗺️</small>'+s.geo+'</div>'+
   '<div><small>💼</small>jobless '+s.unemp.toFixed(1)+'%'+
     (isMX?' · 🚧 push '+Math.round(s.mig):"")+'</div>'+
   (isMX?'<div><small>🇺🇸 OWN</small><b class="gold">'+s.share.toFixed(1)+'%</b> · 🏢 '+
          s.sharePriv.toFixed(1)+'% · 🏛️ '+s.shareGov.toFixed(1)+'% · 😊 '+
          (s.sent>=0?"😊 ":"😟 ")+Math.round(s.sent)+
          splitBarHTML(s.sharePriv,s.shareGov,"Private vs government ownership split")+'</div>'+
         '<div><small>💵</small>×'+s.ret.toFixed(2)+(s.vol>=1?" · 🎢 volatile":s.vol<=0.45?" · 🛡️ stable":"")+
          (s.ind.indexOf("🏖️")>=0||s.geo.indexOf("🏖️")>=0?" · 🏖️ seasonal":"")+'</div>'
        :'<div><small>🏛️ %</small>🛣️ '+G.budget.infra+'% · 🎓 '+G.budget.education+
          '% · 🧑‍🤝‍🧑 '+G.budget.social+'% · 🛡️ '+G.budget.security+'%</div>'+
         '<div><small>👍</small>'+Math.round(G.approval)+'% · 🚧 '+(s.border?"✓":"—")+'</div>'+
         '<div><small>💼 STOCK</small>🏢 '+fmt(s.invPriv,1)+' · 🏛️ '+fmt(s.invGov,1)+
          splitBarHTML(s.invPriv,s.invGov,"Private vs government investment stock")+'</div>')+
   '</div>';
  h+='<h3 style="margin:14px 0 2px">🧭</h3>'+spectrumHTML([["📍",s.ideo],["🇺🇸",G.usIdeo],["🇲🇽",mexIdeo()]])+
     '<div class="sm mut">📍 here · 🇺🇸 '+sgn(G.usIdeo)+' · 🇲🇽 avg '+Math.round(mexIdeo())+'</div>';
  if(isMX&&intelOn()){
    var resist=s.sent<0?"high (😊▼ drift½)":"normal";
    var drift=s.share<10?"weak (<10%)":s.share<30?"med.":"strong (≥30%)";
    h+='<div class="card goldcard" style="margin-top:10px"><h3>🛰 Intel — '+s.n+'</h3><div class="why">'+
      'Resist: <b>'+resist+'</b> · 🧭 drift: <b>'+drift+'</b><br>'+
      '⚔ start 🔥: <b>'+(s.occ?Math.round(s.occ.unrest):Math.round(clamp(34+Math.abs(s.ideo-G.usIdeo)*0.18-s.sent*0.15,22,68)))+
      '</b> · 😊 '+Math.round(s.sent)+'</div></div>';
  }
  if(isMX&&s.occ){
    var o=s.occ,rate=unrestRate(s);
    h+='<div class="card danger" style="margin-top:12px"><h3>'+(o.integrated?"🇺🇸 Integrated":"⚔ Occupied 100%")+
      '</h3>'+
      meterHTML("🔥",o.unrest,0,100,o.unrest>=65?"var(--down)":o.unrest>=40?"var(--gold)":"var(--up)",
        "<b>"+Math.round(o.unrest)+"</b>/100 · "+sgn(rate,1)+"/mo · revolt 100",80)+
      '<div class="why">'+o.days+'d · ⛏️ ≈ <b>'+fmt(s.out*0.062*(1-o.unrest/160),1)+
      '/mo</b> − upkeep '+fmt(o.garrison*0.85+o.civic*0.75,1)+'<br>'+
      '🔥: nationalism+😊+gap+😠'+
      (o.extractHeat>0.2?"+⛏️":"")+' −🪖 −🏛️'+(G.ceasefire>0?" −🕊️":"")+'</div>'+
      '<div class="stepper" style="margin-top:8px"><span class="grow"><b>🪖 Garrison</b><br><span class="sm mut">$0.85bn/mo · 🔥 −1.7/mo</span></span>'+
      '<button data-occ="gar-">−</button><span class="val">'+o.garrison+'</span><button data-occ="gar+">+</button></div>'+
      '<div class="stepper"><span class="grow"><b>🏛️ Civic / aid</b><br><span class="sm mut">$0.75bn/mo · 🔥 −2.3/mo · 🧭/😊 repair</span></span>'+
      '<button data-occ="civ-">−</button><span class="val">'+o.civic+'</span><button data-occ="civ+">+</button></div>'+
      '<div class="btnrow">'+
      (o.integrated?"":'<button data-occ="extract" '+(s.extractCd>0?"disabled":"")+'>⛏️ Extract (+'+
        fmt(s.out*0.35,1)+', 🔥+11'+(s.extractCd>0?" · ⏳ "+durStr(s.extractCd):"")+')</button>')+
      '<button data-occ="withdraw">🕊️ Hand back (🤝+9)</button></div>'+
      (!o.integrated?
        (o.unrest<30&&Math.abs(s.ideo-G.usIdeo)<35?
          '<div class="btnrow"><button data-occ="integrate" class="primary">🗳️ Integrate ◆6 — '+
          integrationOdds(s)+'%</button></div><p class="sm mut">✓ 🇺🇸 territory, 🔥½ · ✗ 🔥+24</p>'
           :'<p class="sm mut">🗳️ Integrate 🔒: 🔥&lt;30 (now '+Math.round(o.unrest)+
           ') · gap&lt;35 (now '+Math.round(Math.abs(s.ideo-G.usIdeo))+'). 🏛️ civic → there.</p>')
        :"")+
      '</div>';
  }
  if(isMX&&!s.occ){
    var divGovNow=s.shareGov/100*s.out*0.10*s.ret, divPrivNow=s.sharePriv/100*s.out*0.10*s.ret;
    h+='<div class="card" style="margin-top:12px"><h3>💼 Invest 🏢/🏛️</h3>';
    if(pp.banned)h+='<p class="down"><b>🚫 BANNED</b> — 🤝 '+Math.round(G.relation)+
      ' ≤ −60. Fix 🤝 first (aid/summit/🕊️/⚖️/sell).</p>';
    else{
      h+='<div class="why">🏷️/1%: <b class="gold">'+fmt(pp.per1,2)+'</b><br>'+
       '🏭 '+fmt(pp.base,2)+' × 🤝×'+pp.relM.toFixed(2)+' × 🧭×'+pp.gapM.toFixed(2)+
       ' × '+G.stance.icon+'×'+pp.stanceM.toFixed(2)+' × 📦×'+pp.valM.toFixed(2)+
       (G.spyLvl>0?' × 🕵×'+pp.spyM.toFixed(2):"")+(G.militarise>0?' × 🪖×'+pp.milM.toFixed(2):"")+'<br>'+
       '💵 now: 🏛️ <b class="up">'+fmt(divGovNow,2)+'/mo</b> →💰 · 🏢 <b class="up">'+
       fmt(divPrivNow,2)+'/mo</b> (tax '+fmt(divPrivNow*0.25,2)+') · 🇲🇽 keeps '+
       (100-s.share).toFixed(0)+'%+jobs</div>'+investPreviewHTML(s)+channelCardsHTML(s);
    }
    if(s.share>0.5){var dvp=divestPreview(s,5);
      h+='<button id="divestBtn" style="width:100%;margin-top:9px">↩️ Sell '+dvp.pts.toFixed(0)+
      'pts (🏛️ first: '+fmt(dvp.toReserve,1)+' →🏦'+
      (dvp.privCut>0.05?', 🏢 tax '+fmt(dvp.toTreasury,1):"")+') 💸▲ 🤝▲</button>';}
    h+='<p class="sm mut" style="line-height:1.6">Control (🏛️×1.15+🏢×0.55) ≥10% → 🧭→🇺🇸'+
       (s.border?' · 🚧 jobs→🚧▼':'')+
       (s.mig>70?' · 🌴 push▲: jobs cut it':'')+
       ' · 🏛️ avg&gt;12% → 😠▲ (🏢×0.55)</p></div>';
    var ic=invasionCost(s);
    h+='<div class="card danger" style="margin-top:10px"><h3>⚔/🕵</h3>'+
      '<div class="why">🕵 Covert ◆3 (lv1+): 🧭/😊→🇺🇸, ⚠️▲ · ⏳2mo'+
      (G.covertCd>0?' · ⏳ '+durStr(G.covertCd):"")+'<br>'+
      '⚔ Invade: <b>'+fmt(ic.usd)+' · ◆'+ic.inf+'</b> (×'+ic.dist.toFixed(2)+
      ') · 👍 shock · 🤝−42 · 📦 disrupted · 🔥 manage</div>'+
      '<div class="btnrow"><button id="covertBtn" '+(G.spyLvl<1||G.covertCd>0||G.influence<3?"disabled":"")+
      '>🕵 Covert ◆3</button>'+
      '<button id="invadeBtn" class="dangerbtn" '+(G.treasury<ic.usd||G.influence<ic.inf?"disabled":"")+
      '>⚔ Invade '+s.n+'</button></div></div>';
  }
  if(!isMX&&G.incursion&&G.incursion.a===s.a)h+=incursionCardHTML();
  if(!isMX){
    var dm=demMargin(s),cls=classifyMargin(dm.margin);
    var trend=dm.margin-(G.marginYearAgo[s.a]!=null?G.marginYearAgo[s.a]:dm.margin);
    var sensList=SENS_KEYS.filter(function(k){return s.sens[k]>0;})
      .sort(function(a,b){return s.sens[b]-s.sens[a];})
      .map(function(k){return SENS_LABEL[k]+" "+"★".repeat(s.sens[k]);}).join(" · ");
    var topFactors=dm.parts.slice().sort(function(a,b){return Math.abs(b[1])-Math.abs(a[1]);}).slice(0,6);
    var camp=G.stateCampaign[s.a];
    h+='<div class="card" style="margin-top:12px"><h3>🗳️ '+s.ev+' EV</h3>'+
      '<div class="why">📍 '+s.region+' · '+(s.coastal?"🌊 coastal":"⛰️ inland")+' · '+s.urban+
      (s.border?" · 🚧 border":"")+' · 👥 '+s.pop.toFixed(1)+'M<br>'+
      '🧭 2024: <b>'+(s.lean0>=0?"D+":"R+")+Math.abs(s.lean0).toFixed(1)+
      '</b> · structural: <b>'+(s.structLean>=0?"D+":"R+")+Math.abs(s.structLean).toFixed(1)+'</b><br>'+
      '🗳️ Proj.: <b class="'+(dm.margin>=0?"":"down")+'">'+(dm.margin>=0?"🔵 D+":"🔴 R+")+
      Math.abs(dm.margin).toFixed(1)+'</b> · <b>'+cls+'</b>'+(isSwingMargin(dm.margin)?' · 🟨 swing state':"")+
      ' · 1y: '+(trend>0.4?"↗ D +"+trend.toFixed(1):trend<-0.4?"↘ R "+trend.toFixed(1):"→")+
      '<br>🎯 '+sensList+
      '<br><b>Top factors:</b><br>'+topFactors.map(function(f){
        return f[0]+' <b class="'+(f[1]>=0?"up":"down")+'">'+sgn(f[1],1)+'</b>';}).join("<br>")+
      (camp?'<br>📣 here: +'+camp.boost.toFixed(1)+' (×'+camp.count+')':"")+
      '</div><div class="btnrow"><button id="stateCampBtn" '+
      (daysToElection()>180||!G.chosenPath||G.influence<2?"disabled":"")+'>📣 '+s.n+
      ' ◆2'+(daysToElection()>180?" (⏳ −180d)":!G.chosenPath?" (🗳️ pick path)":"")+
      '</button></div><p class="sm mut">🟨 swing = ◆ pays · safe = waste (√)</p></div>';
    h+='<div class="card" style="margin-top:12px"><h3>💼 Invest 🏢/🏛️</h3>'+
      '<div class="why">Stock: 🏢 <b>'+fmt(s.invPriv,1)+'</b> · 🏛️ <b>'+fmt(s.invGov,1)+
      '</b> — jobs/dev/tax/margin ▲ · −0.4%/mo</div>'+
      investPreviewHTML(s)+channelCardsHTML(s)+'</div>';
    h+='<div class="card" style="margin-top:12px"><h3>🏛️ Federal</h3>'+
      '<p class="sm mut" style="line-height:1.6">'+(s.winner==="R"?"🔴 Rep":"🔵 Dem")+
      (s.swing?" · 2024 🟨 swing — 👍 swings matter":"")+
      '. Steer: 🏛️ budget + ⚖️ values.</p>'+
      '<div class="btnrow"><button id="goBudget">🏛️ Budget</button>'+
      '<button id="goValues">⚖️ Values</button></div></div>';
  }
  openSheet((isMX?"🇲🇽 ":"🇺🇸 ")+s.n+(s.border?" 🚧":""),h,"state");
  Array.prototype.forEach.call(document.querySelectorAll("[data-invchan]"),function(b){
    b.onclick=function(){var q=b.getAttribute("data-invchan").split(":");
      pendingInvest={a:s.a,country:s.country,channel:q[0],amt:+q[1],source:null};openState(s);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-invsrc]"),function(b){
    b.onclick=function(){if(pendingInvest)pendingInvest.source=b.getAttribute("data-invsrc");openState(s);};});
  var icf=document.getElementById("invConfirm");
  if(icf)icf.onclick=function(){if(pendingInvest)
    invest(s,pendingInvest.amt,pendingInvest.channel,pendingInvest.source);};
  var icc=document.getElementById("invCancel");
  if(icc)icc.onclick=function(){pendingInvest=null;openState(s);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-occ]"),function(b){
    b.onclick=function(){occAction(s,b.getAttribute("data-occ"));};});
  var dv=document.getElementById("divestBtn");if(dv)dv.onclick=function(){divest(s,5);};
  var gb=document.getElementById("goBudget");if(gb)gb.onclick=openBudget;
  var gv=document.getElementById("goValues");
  if(gv)gv.onclick=function(){dossierCountry="US";dossierTab="values";openDossier();};
  var cb=document.getElementById("covertBtn");if(cb)cb.onclick=function(){covertOp(s);};
  var scb=document.getElementById("stateCampBtn");if(scb)scb.onclick=function(){campaignInState(s);};
  var ib=document.getElementById("invadeBtn");if(ib)ib.onclick=function(){invade(s);};
  wireIncursionButtons(function(){openState(s);});
}
function sectorImpactLine(c,be){
  var r=be.roots[c.id];
  if(c.id==="debt")return "💳 int. <b>"+fmt(G.debt*0.0022*be.interestMul*fedInterestMul(),1)+"/mo</b> (🏦 "+G.econ.fed.toFixed(2)+"% · "+
    sgn((be.interestMul-1)*100,0)+"%) · repay <b>"+fmt(40*G.budget.debt/100*be.debtPayMul,1)+
    "/mo</b> · 💳 "+fmt(G.debt)+" · 👍—";
  if(c.id==="infra")return "📈 <b class=\""+(be.revInfra>=0?"up":"down")+"\">"+sgn(be.revInfra,1)+
    " $bn/mo</b> · 👍 target <b>"+sgn(be.apprInfra,1)+"</b> · 🇲🇽 dev ×"+be.devMul.toFixed(2);
  if(c.id==="education")return "🎓 cap. <b>"+Math.round(G.humanCap)+"</b> → <b>"+
    Math.round(be.hcTarget)+"</b> slow · 📈 <b>"+sgn(be.revEdu,1)+"</b> · 🕵 ⚠️ "+
    sgn(be.exposureAdj,1)+"pts · 👍 "+sgn(be.apprEdu,1);
  if(c.id==="social")return "👍 target <b class=\""+(be.apprSocial>=0?"up":"down")+"\">"+
    sgn(be.apprSocial,1)+"</b> · 🔥 "+sgn(-(r.root-1)*0.7,2)+"/mo ⚔";
  if(c.id==="security")return "🚧 immigration <b class=\""+(be.immSecurity<=0?"up":"down")+"\">"+
    sgn(be.immSecurity,0)+"</b> · ⚔ cost ×"+be.invasionMul.toFixed(2)+
    " · 🕵 ⚠️ "+sgn(-(r.root-1)*4,1)+" · 🔥 "+sgn(-(r.root-1)*0.9,2)+"/mo";
  return (G.greenDev?"🌱 green":"⛏️ conventional")+
    " · stock <b>"+Math.round(G.greenStock)+"/100</b> · 🔌 <b>"+Math.round(be.independence)+
    "%</b> · pollution <b>"+be.pollution.toFixed(1)+"</b><br>📈 <b class=\""+(be.revEnergy>=0?"up":"down")+
    "\">"+sgn(be.revEnergy,1)+" $bn/mo</b> · 👍 target <b>"+sgn(be.apprEnergy,1)+"</b> · 🔥 "+
    sgn(G.greenDev?-G.greenStock*0.004:be.pollution*0.14,2)+"/mo"+
    (G.greenDev&&G.greenStock<45?" · ⏳ transition cost":"");
}
function energyToggleHTML(){
  var c=catById("energy");
  var effOn=sectorEff(c,null,null,true),effOff=sectorEff(c,null,null,false);
  function reason(e){return (e.aligned.length?"✓ "+e.aligned.join(" + "):"")+
    (e.aligned.length&&e.clashing.length?" · ":"")+(e.clashing.length?"✗ "+e.clashing.join(" + "):"");}
  return '<div class="toggleRow" role="group" aria-label="Develop green industry?">'+
    '<button data-green="on" class="'+(G.greenDev?"on":"")+'" aria-pressed="'+G.greenDev+'">🌱 Green: '+
      (G.greenDev?"ON":"OFF")+'<br><span class="sm">×'+effOn.mult.toFixed(2)+' · '+reason(effOn)+'</span></button>'+
    '<button data-green="off" class="'+(!G.greenDev?"offsel":"")+'" aria-pressed="'+(!G.greenDev)+'">⛏️ Conventional: '+
      (!G.greenDev?"ON":"OFF")+'<br><span class="sm">×'+effOff.mult.toFixed(2)+' · '+reason(effOff)+'</span></button></div>'+
    '<div class="whyline">⚡ % = scale · toggle = direction. 🌱 ON: cost + fossil jobs▼ first, '+
    'then jobs/innovation/🔌▲, pollution/🔥▼ as stock ('+Math.round(G.greenStock)+
    '/100) builds. ⛏️ OFF: cheap ⚡/jobs, 📈 fast, pollution/🔥▲. '+
    'Flip = momentum lost; stock moves slowly.</div>';
}
function openBudget(){
  var total=BUDGET_CATS.reduce(function(t,c){return t+G.budget[c.id];},0)+(G.budget.reserve||0);
  var be=budgetEffects();
  var crises=crisisSectors(),warns=warnSectors();
  var h='<p class="sm mut" style="line-height:1.65">$40bn/mo by sector % + <b>🏦 idle %</b> '+
    '→ fund for 🏛️ deals (or 🧾/💳 in preview). '+
    'Impact × <b>⚖️ alignment</b> (×0.75–1.35) · √ diminishing.<br>'+
    'Each sector: <b>min%</b> floor + <b>🛟 reserve</b> (≠ 🏦 fund). '+
    'Below min → ⚠️ 🛟 drains, effect ▼▼ · <b>0% + 🛟0 = 🚨 crisis</b> '+
    'until ≥min, then damage decays.</p>'+
    (crises.length?'<div class="diagram" style="border-color:#c9554a">🚨 <b>'+
      crises.map(function(c){return c.icon+" "+c.name;}).join(" · ")+
      '</b><br>'+crises.map(function(c){return c.crisisFx+" · restore ≥"+c.min+"%";}).join("<br>")+'</div>'
     :warns.length?'<div class="diagram">⚠️ <b>'+
      warns.map(function(c){var st=sectorStatus(c.id);
        return c.icon+" "+st.pct+"% &lt; min "+c.min+"% · 🛟 "+Math.round(st.reserve)+
        " (~"+Math.max(1,Math.round(st.monthsToEmpty))+"mo)";}).join(" · ")+'</b></div>':"")+
    '<div class="kv" style="margin-bottom:10px">'+
    '<div><small>💰 NET/MO</small><b class="'+(G.lastNet>=0?"up":"down")+'">'+sgn(G.lastNet,1)+
      ' $bn</b> · 💵 '+fmt(G.lastDiv,1)+' · ⚔ '+fmt(G.lastExtract,1)+'</div>'+
    '<div><small>💳/INT.</small>'+fmt(G.debt)+' · '+fmt(G.debt*0.0022*be.interestMul*fedInterestMul(),1)+'/mo · 🏦 '+G.econ.fed.toFixed(2)+'%</div>'+
    '<div><small>🎓 CAP.</small>'+Math.round(G.humanCap)+' → '+Math.round(be.hcTarget)+'</div>'+
    '<div><small>🏦 RESERVE</small><b class="gold">'+fmt(G.reserveFund,1)+'</b> · +'+
      fmt(reserveInflow(),1)+'/mo · '+G.budget.reserve+'% idle · cap $150bn</div>'+
    '<div><small>🏢 CAP.</small>'+fmt(G.privCap,1)+' · 😊'+Math.round(G.privConf)+
      ' · ×'+privEff().toFixed(2)+' · ◆, no 🧾</div>'+
    '<div><small>🧾 STRAIN/ROOM</small>'+(G.budgetStrain>0.05?
      '<b class="down">'+fmt(G.budgetStrain,1)+'</b> · sectors ×'+strainMul().toFixed(2):
      '—')+' · room '+fmt(budgetRoom(),1)+'</div>'+
    '<div><small>💳 INV. DEBT</small>'+(G.invDebt>0.05?
      '<b>'+fmt(G.invDebt,1)+'</b> · int. '+fmt(invDebtInterest(),2)+
      '/mo · fee '+debtFeePct().toFixed(1)+'%':'— · fee '+debtFeePct().toFixed(1)+'%')+'</div>'+
    '<div><small>🇲🇽 INV. ×</small>×'+mxInvestEff().toFixed(2)+
      ' <span class="sm mut">🇲🇽 '+(G.valuesMX.trade===0?"📦 Free Trade":"🧾 Protectionism")+
      ' + '+(G.valuesMX.econ===0?"🏪 Market":"🏛️ State-led")+' → dev speed</span></div></div>';
  h+=BUDGET_CATS.map(function(c){
    var e=be.roots[c.id].eff, m=e.mult, st=sectorStatus(c.id);
    var cls=m>=1.08?"good":m<=0.92?"bad":"mid";
    var reason=(e.aligned.length?'✓ '+e.aligned.join(" + "):"")+
      (e.aligned.length&&e.clashing.length?" · ":"")+
      (e.clashing.length?'✗ '+e.clashing.join(" + "):"");
    var barPct=clamp((m-0.7)/(1.4-0.7)*100,0,100), tickPct=(1-0.7)/(1.4-0.7)*100;
    var status=st.crisis?'<span class="down"><b>🚨 CRISIS</b></span>'
      :st.under?'<span class="gold"><b>⚠️ below min</b></span>'
      :st.damage>1?'<span class="gold"><b>🛟 recovering</b></span>'
      :'<span class="up"><b>✅</b></span>';
    var scaleMax=35, pctW=clamp(st.pct/scaleMax*100,0,100), minW=c.min/scaleMax*100;
    var resColor=st.reserve<=10?"var(--down)":st.reserve<=30?"var(--gold)":"var(--up)";
    var resLine=st.crisis?'🚨 🛟 empty — restore ≥'+c.min+'%'
      :st.under?'⚠️ 🛟 draining ▼ ~'+Math.max(1,Math.round(st.monthsToEmpty))+'mo to empty'
      :'🛟 building ▲ +'+st.buildPerMo.toFixed(1)+'/mo';
    return '<div class="sector'+(st.crisis?" crisis":st.under?" warn":"")+
     '"><div class="shead"><b>'+c.icon+' '+c.name+'</b> '+status+
     '<span class="effpill '+cls+'" title="Value-alignment efficiency">×'+m.toFixed(2)+'</span></div>'+
     '<div class="whyline">'+reason+' · ○ base '+c.base+'% · <b>min '+c.min+'%</b></div>'+
     '<div class="effbar"><i style="width:'+barPct.toFixed(0)+'%;background:'+
       (cls==="good"?"var(--up)":cls==="bad"?"var(--down)":"var(--gold)")+'"></i>'+
       '<span class="tick1" style="left:'+tickPct.toFixed(0)+'%"></span></div>'+
     '<div class="impact">'+c.fx+'<br>'+sectorImpactLine(c,be)+'</div>'+
     (st.crisis||st.damage>1?'<div class="impact"><b class="'+(st.crisis?"down":"gold")+'">'+
       c.crisisFx+'</b>'+(st.damage>1?' · damage '+Math.round(st.damage)+
       (st.crisis?" ▲":" ▼ recovering"):"")+'</div>':"")+
     (c.id==="energy"?energyToggleHTML():"")+
     '<div class="minbar" aria-label="'+c.name+' '+st.pct+' percent, minimum '+c.min+' percent">'+
       '<i style="width:'+pctW.toFixed(1)+'%;background:'+
       (st.crisis?"var(--down)":st.under?"var(--gold)":"var(--teal)")+'"></i>'+
       '<span class="mintick" style="left:'+minW.toFixed(1)+'%"></span></div>'+
     '<div class="barlbl"><span><b>'+st.pct+'%</b> vs min <b>'+c.min+'%</b> ┃</span><span>'+
       (st.under?'<b class="gold">⚠️ '+(c.min-st.pct)+'% short</b>':'✅ ≥min')+'</span></div>'+
     '<div class="resbar" aria-label="'+c.name+' sector reserve '+Math.round(st.reserve)+' of 100">'+
       '<i style="width:'+clamp(st.reserve,0,100).toFixed(1)+'%;background:'+resColor+'"></i></div>'+
     '<div class="barlbl"><span>🛟 <b>'+Math.round(st.reserve)+'</b>/100</span><span>'+resLine+'</span></div>'+
     '<div class="stepper"><span class="grow"><b>'+G.budget[c.id]+'%</b> '+
     '<span class="sm mut">= '+fmt(40*G.budget[c.id]/100,1)+'/mo · eff. '+
     effShare(c.id).toFixed(1)+'</span></span>'+
     '<button data-bud="'+c.id+':-1" aria-label="Decrease '+c.name+' by 1 percent">−</button>'+
     '<span class="val">'+G.budget[c.id]+'%</span>'+
     '<button data-bud="'+c.id+':1" aria-label="Increase '+c.name+' by 1 percent">+</button></div></div>';}).join("");
  h+='<div class="sector" style="border-color:var(--gold-deep)"><div class="shead"><b>🏦 Investment Reserve (idle fund)</b>'+
   '<span class="effpill mid">'+fmt(G.reserveFund,1)+'</span></div>'+
   '<div class="whyline">Idle % → fund daily; min 0% (exempt). ≠ 🛟 sector reserve. '+
   '🏛️ draws it, no strain. Alt: 🧾 strain / 💳 debt+int.</div>'+
   '<div class="impact">+<b class="up">'+fmt(reserveInflow(),1)+'/mo</b> at '+G.budget.reserve+
   '% · <b>'+fmt(G.reserveFund,1)+'</b>/$150bn · 🏛️ total '+fmt(G.cumGovInv,1)+
   ' · 🏢 total '+fmt(G.cumPrivInv,1)+'</div>'+
   '<div class="stepper"><span class="grow"><b>'+G.budget.reserve+'%</b> '+
   '<span class="sm mut">= '+fmt(40*G.budget.reserve/100,1)+'/mo → fund</span></span>'+
   '<button data-bud="reserve:-1" aria-label="Decrease Investment Reserve by 1 percent">−</button>'+
   '<span class="val">'+G.budget.reserve+'%</span>'+
   '<button data-bud="reserve:1" aria-label="Increase Investment Reserve by 1 percent">+</button></div></div>';
  h+='<p>Total <b class="'+(total===100?"up":"down")+'">'+total+'%</b> '+
     (total!==100?"— aim 100% (±1%/tap)":"✅")+'</p>'+
     '<div class="diagram">⚖️ → 💰: '+
     (usVal("trade")===1?"🧾 +$1.2bn/mo":"📦 💵+5%")+
     ' · '+(usVal("imm")===0?"🚪 +$0.6bn/mo, 🚧+8":"🧱 🚧−8")+
     '<br>💡 % → ✓ sectors, or reform ⚖️ first.</div>'+
     '<div class="btnrow"><button id="goValues2">⚖️ Values</button></div>';
  openSheet("🏛️ Budget",h,"budget");
  Array.prototype.forEach.call(document.querySelectorAll("[data-bud]"),function(b){
    b.onclick=function(){var q=b.getAttribute("data-bud").split(":");
      var before=G.budget[q[0]];
      G.budget[q[0]]=clamp(G.budget[q[0]]+(+q[1]),0,q[0]==="reserve"?40:70);
      if(q[0]!=="reserve"){var c=catById(q[0]);
        if(G.budget[q[0]]===0&&before>0)toast("🚨 "+c.icon+" 0% — 🛟 "+Math.round(sectorReserve(c.id))+" draining to crisis!");
        else if(before>=c.min&&G.budget[q[0]]<c.min)toast("⚠️ "+c.icon+" below min "+c.min+"% — 🛟 draining");
        else if(before<c.min&&G.budget[q[0]]>=c.min)toast("✅ "+c.icon+" ≥min "+c.min+"% — 🛟 rebuilding");}
      G.immigration=immigrationCalc().flow;renderAll();openBudget();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-green]"),function(b){
    b.onclick=function(){setGreenDev(b.getAttribute("data-green")==="on");};});
  var gv=document.getElementById("goValues2");
  if(gv)gv.onclick=function(){dossierCountry="US";dossierTab="values";valuesCountry="US";openDossier();};
}

function econChartHTML(){
  var h=G.econ.hist,W=340,H=128,padL=30,padR=8,padT=10,padB=18;
  var vals=[];h.forEach(function(p){vals.push(p.g,p.i,p.f);});
  var lo=Math.min.apply(null,vals.concat([0])),hi=Math.max.apply(null,vals.concat([4]));
  lo=Math.floor(lo-0.5);hi=Math.ceil(hi+0.5);if(hi-lo<4)hi=lo+4;
  function X(i){return padL+(W-padL-padR)*(h.length<2?0:i/(h.length-1));}
  function Y(v){return padT+(H-padT-padB)*(1-(v-lo)/(hi-lo));}
  function line(key,color){return '<polyline fill="none" stroke="'+color+'" stroke-width="2.4" '+
    'stroke-linejoin="round" points="'+h.map(function(p,i){
      return X(i).toFixed(1)+","+Y(p[key]).toFixed(1);}).join(" ")+'"/>';}
  var grid=[lo,Math.round((lo+hi)/2),hi].map(function(v){
    return '<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+Y(v)+'" y2="'+Y(v)+
      '" stroke="#2b3f61" stroke-width="1"/><text x="2" y="'+(Y(v)+4)+
      '" fill="#9db1c9" font-size="10">'+v+'%</text>';}).join("");
  var target=(lo<2&&hi>2)?'<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+Y(2)+'" y2="'+Y(2)+
    '" stroke="#e8b64c" stroke-width="1" stroke-dasharray="4 3" opacity=".65"/>':"";
  return '<svg class="ecochart" viewBox="0 0 '+W+' '+H+'" role="img" '+
    'aria-label="History chart: inflation, Fed rate and GDP growth">'+grid+target+
    line("g","#2dd4bf")+line("f","#e8b64c")+line("i","#ff6f61")+
    '<text x="'+padL+'" y="'+(H-4)+'" fill="#9db1c9" font-size="10">−'+(h.length-1)+'mo</text>'+
    '<text x="'+(W-padR-28)+'" y="'+(H-4)+'" fill="#9db1c9" font-size="10">now</text></svg>'+
    '<div class="sm mut">🔴 🔥 inflation · 🟡 🏦 Fed · 🩵 📈 growth · ┄ 🎯 2%</div>';
}
function openEconomy(){
  var e=G.econ,c=econCalc(),hist=e.hist,prev=hist[Math.max(0,hist.length-2)]||hist[0];
  function arrow(now,was,goodUp){var d=now-was;
    if(Math.abs(d)<0.05)return '<span class="mut">→</span>';
    var good=goodUp?d>0:d<0;
    return '<span class="'+(good?"up":"down")+'">'+(d>0?"▲":"▼")+'</span>';}
  function zone(v,a,b){return v>=a&&v<=b?"up":(v<a-1.5||v>b+1.5)?"down":"gold";}
  var tiles=[
    ["📈 GDP GROWTH",e.growth.toFixed(1)+"%",arrow(e.growth,prev.g,true),zone(e.growth,1.5,3.5),"🎯 1.5–3.5%"],
    ["🔥 INFLATION",e.infl.toFixed(1)+"%",arrow(e.infl,prev.i,false),zone(e.infl,1.5,3),"🎯 ~2%"],
    ["🏦 FED RATE 🔒",e.fed.toFixed(2)+"%",arrow(e.fed,prev.f,false),"gold","🔒 independent"],
    ["👷 JOBLESS",e.unemp.toFixed(1)+"%","",""+zone(e.unemp,3.5,5),"🎯 3.5–5%"],
    ["💵 WAGE GROWTH",e.wage.toFixed(1)+"%","",""+zone(e.wage,2.5,4.5),""],
    ["⛏️ RAW INDEX",Math.round(e.raw),"",zone(e.raw,85,112),"100 = start"]];
  var h='<div class="ecotiles">'+tiles.map(function(t){
    return '<div class="ecotile"><small>'+t[0]+'</small><span class="v '+t[3]+'">'+t[1]+
      '</span> '+t[2]+'<div class="z">'+t[4]+'</div></div>';}).join("")+'</div>';
  h+='<div class="card" style="margin-bottom:9px"><h3>📊 '+(hist.length-1)+'mo</h3>'+econChartHTML()+'</div>';
  var press=c.inflTarget-e.infl;
  h+='<div class="diagram">🔥 pressure <b class="'+(press>0.3?"down":press<-0.3?"up":"")+'">'+
    (press>0.3?"▲ rising":press<-0.3?"▼ easing":"→ steady")+'</b>'+
    (G.sectorCrisis.energy?' · ⚡🚨 blackouts → 🔥▲ 📈▼':"")+
    (G.tariff>0?' · 🧾 tariffs → 🔥▲':"")+
    (G.tradeDeal>0?' · 📦 trade → 🔥▼':"")+
    '<br><span class="sm mut">Levers: 🏛️ Budget · ⚡ Energy · 💼 invest · 🚧 immigration · 🤝 🇲🇽</span></div>';
  var mv=fedNextMove();
  h+='<div class="card goldcard" style="margin-bottom:9px"><h3>🏦 Fed 🔒 independent</h3>'+
    '<div class="kv"><div><small>RATE</small><b class="big">'+e.fed.toFixed(2)+'%</b> '+fedStance()+'</div>'+
    '<div><small>⏳ NEXT MEETING</small><b>'+e.nextFed+'d</b> · expect <b>'+
      (mv>0?"🦅 +":mv<0?"🕊️ −":"⏸ ±")+Math.abs(mv).toFixed(2)+'</b></div>'+
    '<div><small>LAST</small>'+e.lastFed+'</div>'+
    '<div><small>🔒</small>👉🚫 you cannot set it · ~45d · ≤0.50</div></div></div>';
  h+='<div class="diagram">🇲🇽 ~ 📈 <b>'+c.mxGrowth.toFixed(1)+'%</b> · 🔥 <b>'+c.mxInfl.toFixed(1)+
    '%</b></div>'+
    '<div class="btnrow"><button data-eco-go="budget">🏛️ Budget</button>'+
    '<button data-eco-go="invest">💼 Invest</button>'+
    '<button data-eco-go="diplo">🤝 Diplo</button></div>';
  openSheet("📈 Economy 🇺🇸",h,"economy");
  Array.prototype.forEach.call(document.querySelectorAll("[data-eco-go]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-eco-go"));};});
}
function openMenu(){
  var items=[
    ["dossier","📖","Docs","⚖️ values · 🇺🇸/🇲🇽 dossiers",""],
    ["news","📰","News","🔥 prints · 🏦 Fed · events",""],
    ["help","❓","Help","🔣 legend · rules",""],
    ["budget","🏛️","Budget","💰 "+fmt(G.treasury)+" · "+sgn(G.lastNet,1)+"/mo · 🏦 "+fmt(G.reserveFund)+
      (crisisSectors().length?" · 🚨 "+crisisSectors().map(function(c){return c.icon;}).join(""):""),
      warnSectors().length?(crisisSectors().length?"🚨":"!"):""],
    ["economy","📈","Economy","📈"+G.econ.growth.toFixed(1)+"% 🔥"+G.econ.infl.toFixed(1)+"% 🏦"+G.econ.fed.toFixed(2)+"%",
      (G.econ.infl>=5||G.econ.infl<0)?"!":""],
    ["politics","🗳️","Politics","🗳️ "+daysToElection()+"d · 🏛️⚠️ "+Math.round(impeachmentRisk().risk),
      (daysToElection()<=180||impeachmentRisk().risk>=50)?"!":""],
    ["invest","💼","Invest","🇲🇽 "+weightedShare().toFixed(1)+"% · 🚧 "+borderShare().toFixed(1)+
      "% · 🏢 cap "+fmt(G.privCap)+" 😊"+Math.round(G.privConf),""],
    ["diplo","🤝","Diplo","🤝 "+Math.round(G.relation)+" · 🚧 "+Math.round(G.immigration)+
      " · 🧭 gap "+Math.round(gap())+" · 😠 "+Math.round(G.grievance),
      (G.grievance>=55||occupied().length>0||G.incursion)?"!":""],
    ["map","🗺️","Map","🇺🇸+🇲🇽 tiles",""]];
  var h='<div class="menugrid">'+items.map(function(m){
    return '<button class="menubtn" data-menu="'+m[0]+'" aria-label="'+m[2]+'">'+
      (m[4]?'<span class="badge">'+m[4]+'</span>':"")+
      '<span class="ic">'+m[1]+'</span><span class="lbl">'+m[2]+'</span>'+
      '<span class="sub">'+m[3]+'</span></button>';}).join("")+'</div>'+
    '<p class="sm mut" style="line-height:1.65">Dock = daily drivers · ☰ = docs/news/help + shortcuts. '+
    '⚠️ badges stay on 🏛️/🗳️/🤝/📈 + here.</p>';
  openSheet("☰ Menu",h,"menu");
  Array.prototype.forEach.call(document.querySelectorAll("[data-menu]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-menu"));};});
}
function openInvest(){
  var h='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>🏢 PRIVATE</small>cap <b>'+fmt(G.privCap,1)+'</b> · 😊'+Math.round(G.privConf)+
      ' · ×'+privEff().toFixed(2)+' · ◆, no 🧾/🏦/💳</div>'+
    '<div><small>🏛️ GOV</small>🏦 <b class="gold">'+fmt(G.reserveFund,1)+'</b> (+'+fmt(reserveInflow(),1)+
      '/mo) · 🧾 room '+fmt(budgetRoom(),1)+' · 💳 fee '+debtFeePct().toFixed(1)+'%</div></div>'+
    '<div class="tabs" role="tablist" aria-label="Invest where">'+
    '<button data-invtab="MX" class="'+(investTab==="MX"?"sel":"")+'">🇲🇽 Share</button>'+
    '<button data-invtab="US" class="'+(investTab==="US"?"sel":"")+'">🇺🇸 Home</button></div>';
  if(investTab==="MX"){
    var sorts=[["share","🇺🇸 share"],["ret","💵 return"],["price","🏷️ price"],["name","🔤 name"]];
    var list=MX.slice();
    if(sortMode==="share")list.sort(function(a,b){return b.share-a.share;});
    if(sortMode==="ret")list.sort(function(a,b){return b.ret-a.ret;});
    if(sortMode==="price")list.sort(function(a,b){return priceParts(a).per1-priceParts(b).per1;});
    if(sortMode==="name")list.sort(function(a,b){return a.n<b.n?-1:1;});
    h+='<p class="sm mut">Avg own <b>'+weightedShare().toFixed(1)+'%</b> (🏢'+privShareW().toFixed(1)+
      '/🏛️'+govShareW().toFixed(1)+') · 🚧 border <b>'+borderShare().toFixed(1)+'%</b> · 🧭 gap <b>'+
      Math.round(gap())+'</b> · 😠 <b>'+Math.round(G.grievance)+'</b>/100 · 💵→💰 <b class="up">'+
      fmt(G.lastDiv,1)+'/mo</b> · 🏢 💵 '+fmt(G.lastPrivDiv,1)+'/mo'+
      (G.relation<=-60?' · <b class="down">🚫 BANNED (🤝≤−60)</b>':"")+'</p>'+
      '<div class="tabs">'+sorts.map(function(x){
        return '<button data-sort="'+x[0]+'" class="'+(sortMode===x[0]?"sel":"")+'">'+x[1]+'</button>';}).join("")+'</div>';
    h+=list.map(function(st){
      return '<button class="row" data-state="'+MX.indexOf(st)+'"><span style="font-size:18px">'+
       (st.occ?"⚔":st.border?"🚧":"🇲🇽")+'</span>'+
       '<span class="grow"><b>'+st.n+'</b> <span class="sm mut">'+st.ind.split("·")[0]+'</span><br>'+
       '<span class="sm mut">dev '+Math.round(st.dev)+' · 🧭 '+sgn(Math.round(st.ideo))+' · 🚧 '+Math.round(st.mig)+
       (st.occ?' · 🔥 '+Math.round(st.occ.unrest):"")+'</span></span>'+
       '<span class="sm" style="text-align:right">🇺🇸 <b class="gold">'+(st.occ?"⚔100%":st.share.toFixed(0)+"%")+
       '</b>'+(st.share>0.05?' <span class="mut">🏢'+st.sharePriv.toFixed(0)+'/🏛️'+st.shareGov.toFixed(0)+'</span>':"")+
       '<br>💵 ×'+st.ret.toFixed(2)+' · 🏷️ '+fmt(priceParts(st).per1,2)+'/1%</span></button>';}).join("");
  }else{
    var tot=usInvTotals();
    var ulist=US.slice().sort(function(a,b){
      return ((b.invPriv+b.invGov)-(a.invPriv+a.invGov))||(b.pop-a.pop);});
    h+='<p class="sm mut">Stock <b>'+fmt(tot.total,1)+'</b> (🏢'+fmt(tot.priv,1)+
      '/🏛️'+fmt(tot.gov,1)+') — jobs/dev/tax/margin ▲ · −0.4%/mo. '+
      '🟨 swing = best target.</p>';
    h+=ulist.map(function(st){
      var stock=st.invPriv+st.invGov;
      return '<button class="row" data-ustate="'+US.indexOf(st)+'"><span style="font-size:18px">'+
       (st.swing?"🟨":st.border?"🚧":"🇺🇸")+'</span>'+
       '<span class="grow"><b>'+st.n+'</b> <span class="sm mut">'+st.ev+' EV'+(st.swing?" · swing":"")+
       ' · '+st.ind.split("·")[0]+'</span><br><span class="sm mut">dev '+Math.round(st.dev)+
       ' · jobless '+st.unemp.toFixed(1)+'% · 👥 '+st.pop.toFixed(1)+'M</span></span>'+
       '<span class="sm" style="text-align:right">💼 <b class="gold">'+fmt(stock,1)+'</b>'+
       (stock>0.05?'<br><span class="mut">🏢'+fmt(st.invPriv,0)+'/🏛️'+fmt(st.invGov,0)+'</span>':"")+
       '</span></button>';}).join("");
  }
  openSheet("💼 Invest 🏢/🏛️",h,"invest");
  Array.prototype.forEach.call(document.querySelectorAll("[data-invtab]"),function(b){
    b.onclick=function(){investTab=b.getAttribute("data-invtab");openInvest();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"),function(b){
    b.onclick=function(){sortMode=b.getAttribute("data-sort");openInvest();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-state]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-state")]);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-ustate]"),function(b){
    b.onclick=function(){openState(US[+b.getAttribute("data-ustate")]);};});
}
function openDiplomacy(){
  var ic=immigrationCalc(),vn=valuesNet();
  var h='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>💼 🇲🇽 OWN</small><b>'+weightedShare().toFixed(1)+'%</b> (🏢'+privShareW().toFixed(1)+
      '/🏛️'+govShareW().toFixed(1)+') · 🚧 border <b>'+borderShare().toFixed(1)+'%</b></div>'+
    '<div><small>🧭 / 😠</small>gap <b>'+Math.round(gap())+'</b> · 😠 <b>'+Math.round(G.grievance)+
      '</b>/100'+(occupied().length?' · ⚔ <b>'+occupied().length+'</b> 🔥'+
      Math.round(Math.max.apply(null,occupied().map(function(x){return x.occ.unrest;}))):"")+
      (G.surveillance>0?' · 🛰 '+durStr(G.surveillance):"")+
      (G.spyLvl>0?' · 🕵 lv'+G.spyLvl+' ⚠️'+exposureRisk().toFixed(0)+'%':'')+'</div></div>'+
    incursionCardHTML()+
    '<div class="sect">🤝</div>'+
    meterHTML("🤝",G.relation,-100,100,G.relation>=0?"var(--up)":"var(--down)",
      relFace()+" <b>"+Math.round(G.relation)+"</b> · cap "+Math.round(relationCap())+
      (G.relation<=-60?' · <b class="down">🚫 banned</b>':G.relation<=-30?' · 🏷️▲▲':""),-60)+
    meterHTML("💸 🇺🇸 take",equityUS(),0,100,equityUS()>65?"var(--down)":"var(--teal)",
      "<b>"+Math.round(equityUS())+"%</b> 🇺🇸 vs "+Math.round(100-equityUS())+"% 🇲🇽 (💵 "+
      fmt(G.cumDiv,1)+" · 🇲🇽 "+fmt(G.cumMexGain,1)+")",65)+
    meterHTML("😠",G.grievance,0,100,G.grievance>=70?"var(--down)":G.grievance>=45?"var(--gold)":"var(--up)",
      "<b>"+Math.round(G.grievance)+"</b>/100 · 📜 at 70 · own "+weightedShare().toFixed(1)+"%",70)+
    '<h3 style="margin:10px 0 2px">🧭 gap '+Math.round(gap())+'</h3>'+
    spectrumHTML([["🇺🇸",G.usIdeo],["🇲🇽",mexIdeo()]])+
    '<div class="sm mut">Closer → 🤝▲ 🏷️▼ · own 🇲🇽 → 🧭→🇺🇸</div>';
  if(G.lastRelParts.length)h+='<div class="card" style="margin-top:10px"><h3>🤝 drift/mo</h3>'+
    '<div class="why">'+G.lastRelParts.map(function(p){
      return p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+sgn(p[1],2)+'</b>';}).join("<br>")+'</div></div>';
  h+='<div class="card" style="margin-top:10px"><h3>🚧 '+Math.round(ic.flow)+'</h3>'+
    '<div class="why">'+ic.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]<=0?"up":"down")+'">'+sgn(p[1],0)+'</b>';}).join("<br>")+'</div></div>';
  /* values summary */
  h+='<div class="sect">⚖️ '+vn.matches+'✓ / '+vn.clashes+'✗</div>'+reformCardHTML()+
    '<p class="sm mut" style="line-height:1.6">Drift <b class="'+(vn.net>=0?"up":"down")+'">'+sgn(vn.net,2)+
    '/mo</b> · cap <b>'+Math.round(relationCap())+'</b>. Align = slow 🤝▲; '+
    '🛰 = best 🤝/👍.</p>'+valuesHTML(true)+
    (G.reformCd>0?'<p class="sm mut">⚖️ ⏳ '+durStr(G.reformCd)+'</p>':"");
  /* diplomacy actions */
  h+='<div class="sect">🎬 Actions'+(G.spyLvl>0?' <span class="sm mut">🕵 +'+(G.spyLvl*15)+'%</span>':"")+
    '</div><div class="cards">'+DIPLOMACY.map(function(d){
      var cd=G.cooldowns[d.id]||0,ok=cd===0&&d.can();
      return '<div class="card"><h3>'+d.icon+' '+d.name+'</h3><div class="sm mut" style="line-height:1.6">'+d.fx+
       '<br>'+d.cost+(cd>0?' · ⏳ '+durStr(cd):"")+'</div>'+
       '<button data-diplo="'+d.id+'" '+(ok?"":"disabled")+' style="width:100%;margin-top:8px">'+d.icon+' ▶</button></div>';
    }).join("")+'</div>';
  var active=[];
  if(G.tradeDeal>0)active.push("📦 trade "+durStr(G.tradeDeal));
  if(G.jointBorder>0)active.push("🚧 joint "+durStr(G.jointBorder));
  if(G.tariff>0)active.push("🧾 tariffs "+durStr(G.tariff));
  if(G.windfallTax>0)active.push("🧾 windfall tax "+durStr(G.windfallTax));
  if(G.militarise>0)active.push("🪖 show of force "+durStr(G.militarise));
  if(G.borderMil>0)active.push("🧱 border mil. "+durStr(G.borderMil));
  if(G.ceasefire>0)active.push("🕊️ ceasefire "+durStr(G.ceasefire));
  if(G.disruption>0)active.push("📉 disruption "+durStr(G.disruption));
  if(active.length)h+='<p class="sm mut">⏳ '+active.join(" · ")+'</p>';
  /* intelligence */
  h+='<div class="sect">🕵 Intel</div><div class="cards">'+
    '<div class="card"><h3>🛰 Surveillance</h3><div class="sm mut" style="line-height:1.65">'+
    (G.surveillance>0?'✅ <b>'+durStr(G.surveillance)+'</b> left · report ↓'
       :'◆2 · $4bn · 90d · ⏳5mo. ★ salience · 📜 · resist/🔥 · ⚠️ · ranked tips.')+
    (G.survCd>0&&G.surveillance<=0?' · ⏳ '+durStr(G.survCd):"")+'</div>'+
    '<button id="survBtn" '+(G.surveillance>0||G.survCd>0||G.treasury<4||G.influence<2?"disabled":"")+
    ' style="width:100%;margin-top:8px">🛰 Launch</button></div>'+
    '<div class="card"><h3>🕵 Network lv'+G.spyLvl+'/3</h3><div class="sm mut" style="line-height:1.65">'+
    'Upkeep '+fmt([0,0.4,0.9,1.6][G.spyLvl],1)+'/mo · 🤝 +'+(G.spyLvl*15)+'% · 🏷️ −'+(G.spyLvl*3)+
    '% · 🧭 drift +'+(G.spyLvl*8)+'%<br>⚠️ exposure: <b class="'+(exposureRisk()>=15?"down":"")+'">'+
    (G.spyLvl===0?"—":(intelOn()?exposureRisk().toFixed(0)+"%/mo":"≈"+Math.round(exposureRisk()/5)*5+"%/mo (🛰 exact)"))+
    '</b>'+(G.spyHeat>1?' · 🔥 heat '+G.spyHeat.toFixed(0):"")+'<br>'+
    (G.spyLvl<3?'Next: ◆'+[0,3,4,5][G.spyLvl+1]+' · '+fmt([0,6,10,16][G.spyLvl+1]):"Max")+'</div>'+
    '<button id="spyBtn" '+(G.spyLvl>=3?"disabled":"")+' style="width:100%;margin-top:8px">🕵 '+
    (G.spyLvl===0?"Build":"Upgrade")+'</button></div></div>';
  if(intelOn()){
    h+='<div class="card goldcard" style="margin-top:10px"><h3>🛰 Intel Report</h3>'+
      '<div class="why">😠 <b>'+Math.round(G.grievance)+'</b>/70 · 📜 likely: <b>'+
      DEMAND_LABEL[likelyDemand()]+'</b><br>🕵 ⚠️ <b>'+exposureRisk().toFixed(0)+
      '%/mo</b> · ★ above<br>'+
      intelRecs().map(function(r){return "• "+r;}).join("<br>")+'</div></div>';
  }else{
    h+='<div class="card" style="margin-top:10px"><h3>🔒 Intel Report</h3>'+
      '<p class="sm mut" style="line-height:1.6">🛰 / 🕵 lv2 → ★, '+
      '📜 likely + ranked tips.</p></div>';
  }
  var covertTargets=MX.filter(function(s){return !s.occ;});
  h+='<div class="card" style="margin-top:10px"><h3>🕵 Covert</h3>'+
    '<p class="sm mut" style="line-height:1.6">◆3 · lv1+ · 🧭/😊→🇺🇸 · ⚠️▲ · ⏳2mo'+
    (G.covertCd>0?' · ⏳ '+durStr(G.covertCd):"")+'</p>'+
    '<div class="btnrow"><select id="covertTarget" aria-label="Covert target state">'+
    covertTargets.map(function(s){return '<option value="'+MX.indexOf(s)+'">'+s.n+' (🧭 '+sgn(Math.round(s.ideo))+')</option>';}).join("")+
    '</select><button id="covertGo" '+(G.spyLvl<1||G.covertCd>0||G.influence<3?"disabled":"")+'>🕵 Run ◆3</button></div></div>';
  /* military */
  h+='<div class="sect">⚔ Military</div><div class="cards">'+
    '<div class="card"><h3>🪖 Show of force</h3><div class="sm mut" style="line-height:1.6">◆2 · $5bn · 👍+3 · 🤝−6 · 🏷️+6% 90d · ⏳4mo'+
    ((G.cooldowns.force||0)>0?' · ⏳ '+durStr(G.cooldowns.force):"")+'</div>'+
    '<button id="forceBtn" '+((G.cooldowns.force||0)>0||G.influence<2||G.treasury<5?"disabled":"")+
    ' style="width:100%;margin-top:8px">🪖 ▶</button></div>'+
    '<div class="card"><h3>🧱 Border mil.</h3><div class="sm mut" style="line-height:1.6">◆3 · $8bn · 🚧−10 90d · 👍+2 · 🤝−8 · ⏳6mo'+
    ((G.cooldowns.borderMil||0)>0?' · ⏳ '+durStr(G.cooldowns.borderMil):"")+'</div>'+
    '<button id="borderMilBtn" '+((G.cooldowns.borderMil||0)>0||G.influence<3||G.treasury<8?"disabled":"")+
    ' style="width:100%;margin-top:8px">🧱 ▶</button></div></div>';
  var invTargets=MX.filter(function(s){return !s.occ;});
  h+='<div class="card danger" style="margin-top:10px"><h3>⚔ Invade</h3>'+
    '<p class="sm mut" style="line-height:1.65">Control + ⛏️ income, but 🤝−42 (🚫 likely), '+
    '👍 shock, 📦 disrupted, 🔥 held by 🪖+🏛️. '+
    '🔥100 = revolt. 🚧/coast cheaper.</p>'+
    '<div class="btnrow"><select id="invTarget" aria-label="Invasion target state">'+
    invTargets.map(function(s){var c=invasionCost(s);
      return '<option value="'+MX.indexOf(s)+'">'+(s.border?"🚧 ":"")+s.n+' — '+fmt(c.usd)+' · ◆'+c.inf+'</option>';}).join("")+
    '</select><button id="invGo" class="dangerbtn">⚔ Invade</button></div></div>';
  if(controlled().length){
    h+='<div class="sect">⚔ Territory</div>'+controlled().map(function(s){
      var o=s.occ;
      return '<button class="row" data-occstate="'+MX.indexOf(s)+'"><span style="font-size:18px">'+
        (o.integrated?"🇺🇸":"⚔")+'</span><span class="grow"><b>'+s.n+'</b> '+
        '<span class="sm mut">'+(o.integrated?"integrated":"⚔ "+o.days+"d")+
        ' · 🪖'+o.garrison+' 🏛️'+o.civic+'</span></span>'+
        '<span class="sm" style="text-align:right">🔥 <b class="'+(o.unrest>=65?"down":o.unrest>=40?"gold":"up")+'">'+
        Math.round(o.unrest)+'</b> ('+sgn(unrestRate(s),1)+'/mo)<br>≈ '+
        fmt(s.out*0.062*(1-o.unrest/160)-o.garrison*0.85-o.civic*0.75,1)+'/mo</span></button>';}).join("");
  }
  if(occupied().length||G.relation<-50){
    h+='<div class="btnrow"><button id="ceaseBtn" class="primary" '+
      ((G.cooldowns.ceasefire||0)>0||G.influence<4||G.treasury<10?"disabled":"")+
      '>🕊️ Ceasefire ◆4 · $10bn — 🤝+12 · 😠−15 · 🔥▼ · ⏳8mo'+
      ((G.cooldowns.ceasefire||0)>0?' · ⏳ '+durStr(G.cooldowns.ceasefire):"")+'</button></div>';
  }
  openSheet("🤝 Diplomacy 🇲🇽",h,"diplo");
  Array.prototype.forEach.call(document.querySelectorAll("[data-diplo]"),function(b){
    b.onclick=function(){doDiplomacy(b.getAttribute("data-diplo"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-occstate]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-occstate")]);};});
  wireReformButtons();
  var sb=document.getElementById("survBtn");if(sb)sb.onclick=doSurveillance;
  var sp=document.getElementById("spyBtn");if(sp)sp.onclick=upgradeSpy;
  var cg=document.getElementById("covertGo");
  if(cg)cg.onclick=function(){covertOp(MX[+document.getElementById("covertTarget").value]);};
  var fb=document.getElementById("forceBtn");if(fb)fb.onclick=function(){doForce("force");};
  var bm=document.getElementById("borderMilBtn");if(bm)bm.onclick=function(){doForce("border");};
  var ig=document.getElementById("invGo");
  if(ig)ig.onclick=function(){invade(MX[+document.getElementById("invTarget").value]);};
  var cf=document.getElementById("ceaseBtn");if(cf)cf.onclick=doCeasefire;
  wireIncursionButtons(openDiplomacy);
}
function openDossier(){
  var h='<div class="tabs"><button data-dc="US" class="'+(dossierCountry==="US"?"sel":"")+'">🇺🇸 USA</button>'+
    '<button data-dc="MX" class="'+(dossierCountry==="MX"?"sel":"")+'">🇲🇽 Mexico</button></div>'+
    '<div class="tabs">'+[["overview","📋"],["economy","🏭"],["politics","🧭"],
      ["values","⚖️"],["geo","🗺️"]].map(function(t){
      return '<button data-dt="'+t[0]+'" class="'+(dossierTab===t[0]?"sel":"")+'">'+t[1]+'</button>';}).join("")+'</div>';
  if(dossierTab==="values"){
    var vn=valuesNet();
    h+=reformCardHTML()+
     '<p class="sm mut" style="line-height:1.65">Lit ribbon = pole · blue bar+pill = lean · '+
     'flag = other 🇺🇸/🇲🇽. ✓/✗ → 🤝 drift (★ '+
     (intelOn()?"shown":"🛰/🕵")+') + cap (now <b>'+Math.round(relationCap())+
     '</b>, drift <b class="'+(vn.net>=0?"up":"down")+'">'+sgn(vn.net,2)+'/mo</b>). '+
     '🇺🇸 lean → 🏛️ sector × — tap banner. '+
     'Reform ◆5 (preview; lean 0.18→consolidates); 🇲🇽 shifts via 🗳️/convergence.</p>'+valuesHTML(true)+
     (G.reformCd>0?'<p class="sm mut">⚖️ Reform cooldown '+durStr(G.reformCd)+'</p>':"");
  }else if(dossierCountry==="US"){
    if(dossierTab==="overview")h+='<div class="kv"><div><small>👥 ≈</small>340M</div>'+
      '<div><small>🏙️</small>Washington, DC</div>'+
      '<div><small>🏛️</small>Federal · '+PARTIES[G.party].icon+' '+G.presidentName+' ('+PARTIES[G.party].short+', '+G.stance.icon+' '+G.stance.name+')</div>'+
      '<div><small>🧭 GOV</small>'+sgn(G.usIdeo)+'</div>'+
      '<div><small>👍</small>'+Math.round(G.approval)+'% · ◆ +'+influenceRate().toFixed(1)+'/mo</div>'+
      '<div><small>💰/💳</small>'+fmt(G.treasury)+' / '+fmt(G.debt)+'</div></div>'+
      '<p class="sm mut" style="line-height:1.65">50+DC tiles: 🔴31 · 🔵19+DC · '+
      '🟨 = 2024 swing. Tap tile = details. '+
      '🗳️ 5/10y (Y2·4·6·8·10) · next '+daysToElection()+'d · 🏛️⚠️ '+Math.round(impeachmentRisk().risk)+'/100.</p>';
    if(dossierTab==="economy")h+='<div class="kv"><div><small>🏭</small>💻 tech · 🏦 finance · 🛢️ energy · 🚗 autos · 🌽 agriculture</div>'+
      '<div><small>📦 🇲🇽</small>Top partner; 🚗/💻 cross 🚧 repeatedly</div>'+
      '<div><small>💼 🇲🇽</small>avg '+weightedShare().toFixed(1)+'% · 💵 '+fmt(G.lastDiv,1)+'/mo</div>'+
      '<div><small>🚧</small>'+Math.round(G.immigration)+' (100=start)</div></div>';
    if(dossierTab==="politics")h+='<h3>🧭</h3>'+spectrumHTML([["🇺🇸",G.usIdeo],["🇲🇽",mexIdeo()]])+
      '<p class="sm mut" style="line-height:1.65">Gap <b>'+Math.round(gap())+'</b>. 🔴 South/Mountain, '+
      '🔵 coasts; 🟨 NV WI MI PA AZ NC GA decide. Stance = 🇺🇸 marker '+
      '🇲🇽 drifts to when owned. ⚖️ '+valuesNet().matches+'✓/'+valuesNet().clashes+'✗.</p>';
    if(dossierTab==="geo")h+='<p class="sm" style="line-height:1.75">🌊 Atlantic/Pacific/Gulf · ⛰️ Rockies/Appalachians · '+
      '🌾 Plains · 🛢️ TX shale · 🚧 3,100km (CA·AZ·NM·TX) · ❄️ AK · 🏝️ HI.</p>';
  }else{
    if(dossierTab==="overview")h+='<div class="kv"><div><small>👥 ≈</small>130M</div>'+
      '<div><small>🏙️</small>Mexico City (CDMX)</div>'+
      '<div><small>🏛️</small>Federal · 32 states · gov ≈ '+Math.round(G.mexGovIdeo)+'</div>'+
      '<div><small>🧭 AVG</small>'+Math.round(mexIdeo())+' (gap '+Math.round(gap())+')</div>'+
      '<div><small>🤝</small>'+relFace()+' '+Math.round(G.relation)+' (cap '+Math.round(relationCap())+')</div>'+
      '<div><small>🇺🇸 OWN</small>'+weightedShare().toFixed(1)+'% · ⚔ '+occupied().length+
      ' · 🚧 '+borderShare().toFixed(1)+'%</div></div>'+
      meterHTML("💸 🇺🇸 take",equityUS(),0,100,equityUS()>65?"var(--down)":"var(--teal)",
        "<b>"+Math.round(equityUS())+"%</b> 🇺🇸 · "+Math.round(100-equityUS())+"% 🇲🇽",65)+
      meterHTML("😠",G.grievance,0,100,G.grievance>=70?"var(--down)":"var(--gold)",
        "<b>"+Math.round(G.grievance)+"</b>/100"+(G.grievance>=55?" · ⚠️ 📜 brewing":""),70);
    if(dossierTab==="economy")h+='<div class="kv"><div><small>🏭</small>🚗 autos · 🏭 maquiladoras · 🛢️ oil · 🏖️ tourism · 🌽 agriculture · ⛏️ silver/copper</div>'+
      '<div><small>📦</small>~80% exports → 🇺🇸; 🧾/⚔/🤝 hit jobs fast</div>'+
      '<div><small>⬆️ NORTH</small>NL·QRO·AGS·BC — pricey, stable, 🟠</div>'+
      '<div><small>⬇️ SOUTH</small>Chiapas·Oaxaca·Guerrero — cheap, 🟣, 🚧 push▲</div></div>';
    if(dossierTab==="politics")h+='<h3>🧭</h3>'+spectrumHTML([["🇺🇸",G.usIdeo],["🇲🇽",mexIdeo()]])+
      '<p class="sm mut" style="line-height:1.65">North 🟠 · south/capital 🟣. '+
      'Own ≥10% → 🧭→🇺🇸 (≥30% strong; 😊▼ resists). '+
      '🇲🇽 🗳️ ~2y → 🧭/⚖️ shift.</p>';
    if(dossierTab==="geo")h+='<p class="sm" style="line-height:1.75">🚧 BC·Sonora·Chihuahua·Coahuila·'+
      'NL·Tamaulipas<br>🌵 north · ⛰️ Sierra Madre · 🌴 south · 🏖️ Cancún/Yucatán · '+
      '🛢️ Gulf (Tabasco/Campeche) · 🌀 coasts.</p>';
  }
  h+='<p class="sm mut">Game approx.</p>';
  openSheet("📖 Dossiers",h,"dossier");
  Array.prototype.forEach.call(document.querySelectorAll("[data-dc]"),function(b){
    b.onclick=function(){dossierCountry=b.getAttribute("data-dc");openDossier();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-dt]"),function(b){
    b.onclick=function(){dossierTab=b.getAttribute("data-dt");pendingReform=null;openDossier();};});
  wireReformButtons();
}
function openPolitics(){
  ensureCandidates();
  var num=electionNumber(),dte=daysToElection(),imp=impeachmentRisk();
  var chosen=G.chosenPath||"selfOwn",poll=pollFor(chosen);
  var h='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>🏛️ PRES.</small>'+PARTIES[G.party].icon+' <b>'+G.presidentName+'</b> · '+
      PARTIES[G.party].short+' · term '+G.presidentTerms+(G.presidentIsPlayer?" (you)":" (successor)")+'</div>'+
    '<div><small>🗳️ NEXT</small><b>'+num+'/5</b> in <b>'+dte+'d</b> (end Y'+(num*2)+
      ') · won '+G.electionsWon+'/5'+(num===5?' · <b class="gold">FINAL 🏆</b>':"")+'</div>'+
    '<div><small>👍 / ◆</small>'+Math.round(G.approval)+'% · ◆ +'+influenceRate().toFixed(1)+'/mo'+
      (G.defectorDebuff>0.5?' · 🔀 <b class="down">−'+G.defectorDebuff.toFixed(0)+
      '</b> (◆▼ 📣▼ 👍cap▼; ~3/yr)':"")+'</div>'+
    '<div><small>📣</small>'+(G.chosenPath?pathInfo(G.chosenPath).label+' · +'+
      G.campaignBoost.toFixed(1):"no path")+
      (dte>180?' · season in '+(dte-180)+'d':" · <b>season ✓</b>")+'</div></div>';
  h+='<div class="sect">🗳️ Poll — '+(G.chosenPath?"your path":"🏃 run")+'</div>'+
    meterHTML("🗳️ Vote %",poll.share,0,100,poll.share>=50?"var(--up)":"var(--down)",
      "<b>"+poll.share.toFixed(1)+"%</b> · win <b>"+poll.winChance+"%</b> · "+poll.info.label,50)+
    '<div class="card"><div class="why">'+poll.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+sgn(p[1],1)+'</b>';}).join("<br>")+'</div></div>';
  h+='<div class="sect">🗺️ Map 50+DC</div>'+electionMapHTML(chosen)+
    '<div class="legend">🗺️ Main map: 🔵 Dem / 🔴 Rep · pale=close, deep=safe · '+
    'EV (538, 270 wins) · 🟨 swing ≤5 · 🇲🇽 dashed = 🚧 border · ⚔ occupied · '+
    '🇲🇽 🟣/🟠 ideology</div>';
  var swing=swingStates(chosen).slice();
  if(swingSort==="ev")swing.sort(function(a,b){return b.st.ev-a.st.ev;});
  else swing.sort(function(a,b){return Math.abs(a.candMargin)-Math.abs(b.candMargin);});
  h+='<div class="sect">🟨 Swing ('+swing.length+')</div>'+
    '<div class="tabs"><button data-swingsort="ev" class="'+(swingSort==="ev"?"sel":"")+'">EV ↓</button>'+
    '<button data-swingsort="close" class="'+(swingSort==="close"?"sel":"")+'">Closest</button></div>'+
    (swing.length?swing.map(function(r){
      var trend=r.demMargin-(G.marginYearAgo[r.st.a]!=null?G.marginYearAgo[r.st.a]:r.demMargin);
      return '<button class="row" data-estate="'+r.st.a+'"><span style="font-size:16px">'+
        (r.demMargin>=0?"🔵":"🔴")+'</span><span class="grow"><b>'+r.st.n+'</b> <span class="sm mut">'+
        r.st.region+' · '+r.cls+'</span></span><span class="sm" style="text-align:right"><b>'+r.st.ev+
        ' EV</b> · '+(r.demMargin>=0?"D+":"R+")+Math.abs(r.demMargin).toFixed(1)+' '+
        (trend>0.4?"↗ D":trend<-0.4?"↘ R":"→")+'</span></button>';}).join("")
       :'<p class="sm mut">None ≤7 — polarised. Policy can pull back.</p>');
  h+='<div class="sect">🧭 Path — '+num+'/5</div>'+
    '<p class="sm mut" style="line-height:1.65">Party switch allowed. 🔀 = big '+
    '<b>debuff</b>; other party weighs it + 👍/electability/⚖️ distance '+
    '+ years. Rejected → other path, 👍−3.</p>';
  h+=PATHS.map(function(path){
    var pp=pollFor(path),info=pp.info,acc=info.defect>0?acceptanceFor(path):null;
    var rejected=path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay;
    return '<div class="pathcard'+(G.chosenPath===path?" sel":"")+'"><b>'+info.label+'</b>'+
      '<div class="why">🗳️ <b>'+pp.share.toFixed(0)+'%</b> · proj. <b>'+pp.ev.candEV+
      ' EV</b>+'+pp.ev.tossEV+' · win <b>'+pp.winChance+'%</b>'+
      (info.cand?'<br>🎤 '+info.cand.name+' — '+info.cand.trait+', 😊'+info.cand.popularity+
        ', ⭐'+info.cand.quality+', 🏠 '+info.cand.homeRegion+'<br><span class="sm mut">⚖️ '+platformLabel(info.cand)+'</span>':"")+
      (acc?'<br>🔀 debuff <b class="down">−'+info.defect+'</b> · accept ≈ <b>'+acc.score+'%</b><br>'+
        acc.parts.map(function(p){return '<span class="sm mut">'+p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+
          sgn(p[1],0)+'</b></span>';}).join("<br>"):"")+
      (rejected?'<br><span class="down">🚪 Rejected this cycle.</span>':"")+
      '</div><div class="btnrow"><button data-path="'+path+'" '+
      (rejected||G.chosenPath===path?"disabled":"")+' class="'+(G.chosenPath===path?"primary":"")+'">'+
      (G.chosenPath===path?"✅ Chosen":"Choose")+'</button></div></div>';
  }).join("");
  h+='<div class="sect">📣 Campaign</div><div class="cards">'+CAMPAIGN_ACTIONS.map(function(a){
      var cd=G.campaignCds[a.id],ok=G.chosenPath&&dte<=180&&cd===0&&a.can();
      var gain=1.1/(1+G.campaignCounts[a.id]*0.55)*(1-Math.min(0.5,G.defectorDebuff*0.02));
      return '<div class="card"><h3>'+a.icon+' '+a.name+'</h3><div class="sm mut" style="line-height:1.6">'+
        a.cost+' · poll ≈ +'+gain.toFixed(1)+' (√'+
        (G.defectorDebuff>0.5?", 🔀▼":"")+') · ⏳1mo'+(cd>0?' · ⏳ '+durStr(cd):"")+
        (!G.chosenPath?'<br>🗳️ pick path':dte>180?'<br>Season −180d':"")+'</div>'+
        '<button data-campaign="'+a.id+'" '+(ok?"":"disabled")+' style="width:100%;margin-top:8px">'+
        a.icon+' ▶</button></div>';}).join("")+'</div>';
  h+='<div class="sect">🏛️⚠️ Impeach</div>'+
    meterHTML("🏛️ Risk",imp.risk,0,100,imp.risk>=65?"var(--down)":imp.risk>=40?"var(--gold)":"var(--up)",
      "<b>"+Math.round(imp.risk)+"</b>/100 · warn 65 · vote 85",65)+
    '<div class="card"><div class="why">'+imp.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]<=0?"up":"down")+'">'+sgn(p[1],0)+'</b>';}).join("<br>")+
      '<br><span class="sm mut">Cure: 👍▲ 📰/🔥▼ 💳 stable. '+
      'Whip = fading 🛡️ (√).</span></div>'+
      '<div class="btnrow"><button id="whipBtn" '+(G.whipCd>0||G.influence<4?"disabled":"")+'>🏛️ Whip ◆4 · ⏳2mo'+
      (G.whipCd>0?' · ⏳ '+durStr(G.whipCd):"")+'</button></div></div>';
  h+='<div class="sect">🎤 Candidates</div><div class="cards">'+["D","R"].map(function(pid){
      var c=G.candidates[pid];
      return '<div class="card"><h3>'+PARTIES[pid].icon+' '+c.name+' <span class="sm mut">'+PARTIES[pid].short+
        '</span></h3><div class="sm mut" style="line-height:1.65">'+c.trait+' · 😊'+c.popularity+
        ' · ⭐'+c.quality+' · 🏠 '+c.homeRegion+'<br>⚖️ '+platformLabel(c)+'</div></div>';}).join("")+'</div>'+
    '<p class="sm mut" style="line-height:1.65">🏛️ '+G.history.map(function(x){
      return PARTIES[x.party].icon+" "+x.name+" ("+x.how+")";}).join(" → ")+
      '<br>🗳️ <b>5/10y</b> (Y2·4·6·8·10) = 🏆 · lose 1/impeach = 💀. '+
      'Successor platform → 🇺🇸 ⚖️ drift (🏛️×/🤝 follow); endorsement = part 👍.</p>';
  openSheet("🗳️ Politics",h,"politics");
  Array.prototype.forEach.call(document.querySelectorAll("[data-path]"),function(b){
    b.onclick=function(){choosePath(b.getAttribute("data-path"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-campaign]"),function(b){
    b.onclick=function(){campaignAction(b.getAttribute("data-campaign"));};});
  var wb=document.getElementById("whipBtn");if(wb)wb.onclick=whipVotes;
  wireElectionMap();
  Array.prototype.forEach.call(document.querySelectorAll("[data-swingsort]"),function(b){
    b.onclick=function(){swingSort=b.getAttribute("data-swingsort");openPolitics();};});
}
function openNews(){
  var h='<div class="log">'+(G.log.length?G.log.map(function(l){
    var m=Math.floor(l.d/30);
    return '<div><span class="mut sm">'+(l.d%30+1)+' '+MONTHS[m%12]+' Y'+(1+Math.floor(m/12))+'</span> '+l.t+'</div>';
  }).join("") :'<div>— +Day / ▶</div>')+'</div>';
  openSheet("📰 News",h,"news");
}
function openHelp(){
  var h='<div class="diagram"><b>🎯 Goal</b><br>🗳️ Win <b>5 elections / 10y</b> (Y2·4·6·8·10, no midterms) = 🏆<br>'+
   'Lose 1 / impeached = 💀 · Y10 final, no lame duck<br>'+
   'Legacy = 👍+🤝+🚧+💼🇲🇽+💳 → /100</div>'+
   '<div class="diagram"><b>◆ Influence</b><br>👍25%→◆<b>+0.2/mo</b> · 35%→<b>+0.4</b> · 50%→<b>+1.0</b> · 60%→<b>+1.3</b> · 75%→<b>+1.5</b> · max ~<b>1.6</b> ⚖️<br>'+
   '👍▼▼ → ◆≈0 (+🏛️⚠️ risk) · 👍▲▲ → ⚖️ law caps ceiling · start ◆12 · cap ◆24 · 🔀 cuts ≤45%<br>'+
   'Now: 👍 '+Math.round(G.approval)+'% → <b class="gold">◆ +'+influenceRate().toFixed(1)+'/mo</b> (have '+Math.floor(G.influence)+')</div>'+
   '<div class="diagram"><b>🗳️ Elections</b><br>🏃 run · 👑 successor · 🔀 defect+run · 🤝 endorse theirs<br>'+
   'Poll factors shown · season −180d · 📣 rally/ads/debate ◆/$ (√)<br>'+
   '🔀 debuff −12 run / −5 endorse: base▼ 📣▼ ◆▼ 👍cap▼, decays ~3/yr<br>'+
   'Other party accepts? 👍·electability·⚖️·years·debuff — shown first. Rejected → other path, 👍−3<br>'+
   'Successor platform → 🇺🇸 ⚖️ drift · endorsement = part 👍</div>'+
   '<div class="diagram"><b>🗺️ Election map</b><br>50+DC · 538 EV · 270 wins · state-by-state<br>'+
   '🌱 helps CA/NV/AZ/CO, hurts TX/PA/WV/ND/WY (⛏️ reverse) · welfare FL/AZ/WV/MS<br>'+
   '🛡️/🚧 TX/AZ/NM/CA/VA/NC · 🛣️/🎓/📦 manuf./tech/🚧 states · ⚖️ reform flips liberal/conservative oppositely<br>'+
   'Policy sustained → structural lean drifts → 🟨 swing (≤5) set moves. 📣 ◆ in swing states</div>'+
   '<div class="diagram"><b>🏛️⚠️ Impeach</b><br>Meter in Politics · HUD warn ≥50 · warn 65 · vote 85 (never blind)<br>'+
   '▲: 👍▼▼ · 📰 scandal · ⚔/🔥 · 💳 crisis · ▼: 👍▲ · quiet<br>'+
   'Whip ◆4 = fading 🛡️ · cure = good gov.</div>'+
   '<div class="diagram"><b>🗓️ Clock</b><br><b>+Day</b> = 1d (prorated) · ⏸ ▶ ▶▶ ⏩ (⏩=20d/tick)<br>'+
   '📜/🕵/💥/🏛️⚠️ settle month-end · 🗳️ pauses clock</div>'+
   '<div class="diagram"><b>🔗 Core</b><br>'+
   '💼 buy 🇲🇽 share → 💵 + jobs<br>'+
   '🇺🇸 ≥10% → 🧭 state → your gov<br>'+
   '🚧 share▲ → jobs▲ → 🚧 flow▼<br>'+
   '🧭 gap▼ + ⚖️ ✓ → 🤝▲ → 🏷️▼<br>'+
   '💸 take &gt;65% / own &gt;12% → 😠▲ → 📜 → 🤝≤−60 → 🚫</div>'+
   '<div class="diagram"><b>⚖️ Values</b> 📦 🏭 🚧 🏛️ 🕊️ 📰 ⚖️ 🌱<br>'+
   'Lit ribbon = pole · bar+pill = lean · flag = other 🇺🇸/🇲🇽<br>'+
   '✓/✗ × ★ salience → 🤝 drift + cap · tap banner = effects<br>'+
   'Reform 🇺🇸 ◆5 (preview, lean 0.18→consolidates) · 🇲🇽 shifts 🗳️/convergence</div>'+
   '<div class="diagram"><b>🗺️ Map</b><br>🗳️ 🔵 Dem / 🔴 Rep · pale=close, deep=safe · EV 538, 270 wins · 🟨 swing ≤5 (→ 🗳️ Politics)<br>'+
   '🇲🇽 dashed = 🚧 border · ⚔ occupied · 🟣/🟠 ideology · 🇲🇽⚔ contested 🇺🇸 state<br>'+
   'Modes: 🗳️ political · 🧭 ideology · 🇺🇸% share · 🏭 dev · 😊 sentiment/🔥 unrest · tap tile = details</div>'+
   '<div class="diagram"><b>🏛️ Budget × ⚖️</b><br>💳 🛣️ 🎓 🧑‍🤝‍🧑 🛡️ ⚡ — int./growth/🎓/👍/🚧/⚡<br>'+
   'min%: 💳5 · 🛣️8 · 🎓8 · 🧑‍🤝‍🧑12 · 🛡️8 · ⚡6 (🏦 idle fund min 0)<br>'+
   '🛟 sector reserve ≠ 🏦 fund: ≥min builds ▲ · &lt;min drains ▼, effect ▼▼<br>'+
   '0% + 🛟0 = 🚨 crisis until ≥min → damage decays slowly<br>'+
   '💳🚨 default scare · 🛣️🚨 decay/failures · 🎓🚨 cap.▼ · 🧑‍🤝‍🧑🚨 👍▼▼ 🏛️⚠️▲<br>'+
   '🛡️🚨 🚧 loose + 🇲🇽⚔ incursion risk · ⚡🚨 blackouts 🔥▲<br>'+
   '⚡ 🌱 ON: cost first → jobs/innovation/🔌▲, pollution/🔥▼ (stock builds)<br>'+
   '⚡ ⛏️ OFF: cheap/jobs/📈 now, pollution/🔥▲ · flip = momentum lost<br>'+
   'Fit: ⛏️=Resource+Market+Free Trade · 🌱=Green+Secular+State-led<br>'+
   'Sector ×0.75–1.35 by ⚖️ fit · √ diminishing · starving hurts · 🇲🇽 leans → inv. ×</div>'+
   '<div class="diagram"><b>💼 🏢 vs 🏛️</b><br>'+
   '🏢 <b>Private</b>: ◆ + cap./😊 (×0.65–1.35, regens) · returns→private, 💰 25% tax · pull ×0.55, friction▼ · no 🧾/🏦/💳<br>'+
   '🏛️ <b>Gov</b>: pull ×1.15, 💰 revenue, 😠▲ · source per deal:<br>'+
   '🧾 budget (strain ~3mo, room limit) · 🏦 reserve (idle % fund, no strain) · 💳 debt (fee+int., fees▲ if weak)<br>'+
   '🇺🇸 stock (jobs/dev/margin▲, −0.4%/mo) · 🇲🇽 share · split shown · preview before confirm</div>'+
   '<div class="diagram"><b>🕵 Intel · ⚔ Military</b><br>'+
   '🛰 90d = exact + ranked tips · 🕵 lv▲ 🤝/🏷️/🧭 + covert, ⚠️ exposure/mo<br>'+
   '🪖/🧱 = cheap coercion, 🤝 cost · ⚔ occupy 100% + ⛏️, 🔥 from nationalism/gap/😠/⛏️<br>'+
   'Hold 🪖+🏛️ civic or 🔥100 revolt · 🔥▼+🧭 close → 🗳️ integrate · 🕊️ ceasefire 🤝▲</div>'+
   '<div class="diagram"><b>🏷️/1%</b> = 🏭 size/dev × 🤝 × 🧭 gap × stance × 📦 × 🕵<br>'+
   'North pricey/stable · south cheap/volatile, 🚧 push▼</div>'+
   '<div class="diagram"><b>📈 Economy · 🔥 inflation · 🏦 Fed 🔒</b><br>'+
   '📈 growth · 🔥 inflation 🎯~2% · 🏦 Fed 🔒 independent (👉🚫 no button, ~45d)<br>'+
   '🦅 hike · 🕊️ cut · 👷 jobless · 💵 wages · ⛏️ raw index<br>'+
   'Levers: 🏛️ Budget · ⚡ Energy · 💼 invest · 🚧 immigration · 🤝 🇲🇽</div>'+
   '<div class="diagram"><b>☰ Menu</b> 📖 Docs · 📰 News · ❓ Help + shortcuts (dock = Map·Budget·Economy·Politics·Invest·Diplo·☰)</div>'+
   '<div class="diagram"><b>🔣 Legend</b><br>◆ influence (👍→/mo ↑) · 👍 approval · 🤝 relation · 🚧 immigration/border · 💰 treasury · 💵 dividends<br>'+
   '🏢 private · 🏛️ gov · 🏦 reserve · 🧾 budget · 💳 debt · ⚖️ values ✓/✗ · ★ salience<br>'+
   '🟨 swing · ⚔ occupied · 🔥 unrest · 😠 grievance · 🛰 surveillance · 🕵 spy · ⏳ cooldown<br>'+
   '🔀 defector debuff · 🌱 green stock · 📜 demand · 🚫 banned · ▲▼ up/down · √ diminishing<br>'+
   '📈 growth · 🔥 inflation (⚔ sheet: unrest) · 🏦 Fed rate 🔒 · 👷 jobless · 💵 wages · ⛏️ raw · 🦅 hike · 🕊️ cut<br>'+
   '🛟 sector reserve · 🚨 sector crisis · 🇲🇽⚔ incursion</div>'+
   '<div class="diagram"><b>💾 Save</b> autosave each month (this browser only) · one slot</div>'+
   '<button id="saveBtn" style="width:100%;margin-bottom:8px">💾 Save now</button>'+
   '<button id="restartBtn" style="width:100%">🔄 Restart</button>';
  openSheet("❓ Help",h,"help");
  document.getElementById("saveBtn").onclick=function(){saveGame(false);};
  document.getElementById("restartBtn").onclick=function(){
    closeSheet();setSpeed(0);refreshLoadBtn();document.getElementById("start").style.display="flex";document.querySelector("#start .wrap").scrollTop=0;};
}
function showEvent(){
  var ev=pendingEvent;
  openSheet(ev.title,'<p style="line-height:1.65">'+ev.body+'</p>'+ev.choices.map(function(c,i){
    return '<button data-choice="'+i+'" style="width:100%;margin-bottom:8px;text-align:left">'+c.label+'</button>';
  }).join(""),"event");
  Array.prototype.forEach.call(document.querySelectorAll("[data-choice]"),function(b){
    b.onclick=function(){chooseEvent(+b.getAttribute("data-choice"));};});
}
function chooseEvent(i){
  if(!pendingEvent)return;
  var ev=pendingEvent;
  var r=ev.choices[i].fn();if(r===false)return;
  if(pendingEvent===ev){pendingEvent=null;closeSheet();}
  G.immigration=immigrationCalc().flow;renderAll();
  if(!pendingEvent&&!G.over&&(G.impeachDue||G.day>=G.nextElectionDay))checkPoliticalMilestones();
}
/* ================= SAVE / LOAD ================= */
// One save slot in this browser's localStorage. Autosaves each month; manual save in Help.
// SAVE_VERSION goes up whenever the saved shape changes; add an upgrade from the old version
// to SAVE_UPGRADES so older saves keep loading.
var SAVE_KEY="countrysim.save",SAVE_VERSION=1;
var SAVE_UPGRADES={
  // 1:function(d){ /* change d from version 1 to 2 */ d.saveVersion=2;return d;}
};
function saveData(){
  return{saveVersion:SAVE_VERSION,savedAt:Date.now(),rng:{seed:RNG.seed,s:RNG.s},G:G,
    US:US.map(function(s){return s;}),MX:MX.map(function(s){return s;})};}
function saveGame(silent){
  if(!G||G.over||pendingEvent){if(!silent)toast("💾 ✗ finish the current event first");return false;}
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(saveData()));}
  catch(e){if(!silent)toast("💾 ✗ could not save in this browser");return false;}
  if(!silent)toast("💾 ✓ saved · "+dateStr());return true;}
function readSave(){
  try{var raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;
    var d=JSON.parse(raw);
    while(d&&d.saveVersion<SAVE_VERSION){var up=SAVE_UPGRADES[d.saveVersion];if(!up)return null;d=up(d);}
    if(!d||d.saveVersion!==SAVE_VERSION||!d.G)return null;
    return d;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
function restoreStates(list,saved){
  var byA={};(saved||[]).forEach(function(x){byA[x.a]=x;});
  list.forEach(function(s){if(byA[s.a])Object.assign(s,byA[s.a]);});}
function loadGame(){
  var d=readSave();if(!d){toast("💾 ✗ no usable save");return false;}
  setSpeed(0);restoreStates(US,d.US);restoreStates(MX,d.MX);
  G=d.G;RNG.seed=d.rng.seed>>>0;RNG.s=d.rng.s|0;_evCache.key="";
  pendingEvent=null;pendingReform=null;selected=null;closeSheet();
  document.getElementById("start").style.display="none";
  toast("💾 ✓ loaded · "+dateStr());renderAll();return true;}

/* ================= SPEED / START ================= */
function setSpeed(s){
  speed=s;clearInterval(timer);
  if(s>0){var per=[0,1,5,20][s];
    timer=setInterval(function(){for(var i=0;i<per;i++){if(pendingEvent||G.over)break;tickDay();}},420);}
  if(G)renderHUD();
}
function renderPartyPick(){
  document.getElementById("partyPick").innerHTML=["D","R"].map(function(pid){
    var pt=PARTIES[pid],plat=VALUES.map(function(v){
      return v.icon+" "+(pt.platform[v.id]===0?v.a:v.b);}).join(" · ");
    return '<button class="partybtn card'+(pendingParty===pid?" sel"+pid:"")+'" data-party="'+pid+'"><h3>'+
      pt.icon+' '+pt.name+'</h3><div class="sm mut" style="line-height:1.6">⚖️ '+plat+
      '<br>🔀 defect later = heavy debuff</div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-party]"),function(b){
    b.onclick=function(){pendingParty=b.getAttribute("data-party");renderPartyPick();};});
}
function renderStances(){
  renderPartyPick();
  document.getElementById("stances").innerHTML=STANCES.map(function(s){
    var vals=VALUES.map(function(v){return v.icon+" "+(v.us[s.id]===0?v.a:v.b);}).join(" · ");
    return '<button class="stance card'+(pendingStance===s.id?" sel":"")+'" data-stance="'+s.id+'"><h3>'+
     s.icon+' '+s.name+' <span class="sm mut">🧭 '+sgn(s.ideo)+'</span></h3>'+
     '<div class="sm" style="line-height:1.6">'+s.desc+'<br><span class="mut">'+s.fx+'</span>'+
     '<br><span class="mut">⚖️ '+vals+'</span></div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-stance]"),function(b){
    b.onclick=function(){pendingStance=b.getAttribute("data-stance");renderStances();};});
}
document.getElementById("startBtn").onclick=function(){
  var stance=STANCES.filter(function(s){return s.id===pendingStance;})[0];
  G=freshGame(stance,pendingParty);G.seed=RNG.seed;ensureCandidates();initElectionMapTracking();pendingEvent=null;pendingReform=null;selected=null;mapMode="political";
  G.immigration=immigrationCalc().flow;
  document.getElementById("start").style.display="none";
  news("🏛️ "+PARTIES[G.party].icon+" "+PARTIES[G.party].short+" · "+stance.icon+" "+stance.name+
    ". 🗳️ 5/10y = 🏆. ⚖️ "+
    valuesNet().matches+"✓/"+valuesNet().clashes+"✗.");
  hint("Tap state: 🏢 ◆ / 🏛️ 🧾·🏦·💳 · 🏦 idle % in Budget · +Day/▶.");
  setSpeed(0);renderAll();
};
renderStances();
function refreshLoadBtn(){var d=readSave(),b=document.getElementById("loadBtn");
  b.style.display=d?"block":"none";
  if(d){var m=Math.floor(d.G.day/30);b.textContent="💾 Continue — "+MONTHS[m%12]+" Y"+(1+Math.floor(m/12));}}
document.getElementById("loadBtn").onclick=function(){loadGame();};
refreshLoadBtn();
// expose for automated logic checks
window.__game={get G(){return G;},tickDay:tickDay,MX:MX,US:US,VALUES:VALUES,invest:invest,invade:invade,
  occAction:occAction,covertOp:covertOp,doSurveillance:doSurveillance,upgradeSpy:upgradeSpy,
  immigrationCalc:immigrationCalc,weightedShare:weightedShare,borderShare:borderShare,priceParts:priceParts,
  chooseEvent:chooseEvent,diplomacy:doDiplomacy,doReform:doReform,reformPreview:reformPreview,
  valuesNet:valuesNet,relationCap:relationCap,unrestRate:unrestRate,exposureRisk:exposureRisk,
  intelRecs:intelRecs,likelyDemand:likelyDemand,equityUS:equityUS,freshGame:freshGame,STANCES:STANCES,
  sectorEff:sectorEff,budgetEffects:budgetEffects,mxInvestEff:mxInvestEff,BUDGET_CATS:BUDGET_CATS,
  pollFor:pollFor,acceptanceFor:acceptanceFor,choosePath:choosePath,resolveElection:resolveElection,
  impeachmentRisk:impeachmentRisk,whipVotes:whipVotes,campaignAction:campaignAction,
  setGreenDev:setGreenDev,openPolitics:openPolitics,openBudget:openBudget,gameOver:gameOver,
  checkPoliticalMilestones:checkPoliticalMilestones,ensureCandidates:ensureCandidates,
  demMargin:demMargin,evProjection:evProjection,swingStates:swingStates,campaignInState:campaignInState,
  classifyMargin:classifyMargin,policyEffectRaw:policyEffectRaw,
  investPreview:investPreview,investLocal:investLocal,divest:divest,divestPreview:divestPreview,
  reserveInflow:reserveInflow,influenceRate:influenceRate,influenceBaseRate:influenceBaseRate,budgetRoom:budgetRoom,debtFeePct:debtFeePct,privEff:privEff,
  privCapMax:privCapMax,govShareW:govShareW,privShareW:privShareW,usInvTotals:usInvTotals,
  openInvest:openInvest,openState:openState,openEconomy:openEconomy,openMenu:openMenu,openScreen:openScreen,
  econCalc:econCalc,tickEcon:tickEcon,fedDesired:fedDesired,fedNextMove:fedNextMove,econApprovalAdj:econApprovalAdj,
  sectorStatus:sectorStatus,crisisScale:crisisScale,crisisSectors:crisisSectors,
  incursionAction:incursionAction,openBudget2:openBudget,openEconomy2:openEconomy,
  TOTAL_DAYS:TOTAL_DAYS,PARTIES:PARTIES,
  RNG:RNG,rngSeed:rngSeed,rnd:rnd,
  saveGame:saveGame,loadGame:loadGame,readSave:readSave,clearSave:clearSave,SAVE_VERSION:SAVE_VERSION,
  get pending(){return pendingEvent;}};
