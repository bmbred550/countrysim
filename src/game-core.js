/* President: America & Mexico: game core. State (G), the daily turn (tickDay / monthEnd / maybeEvent),
   new game, save/load wiring, speed and start-up. Rules live in src/systems/, screens in src/ui/, data in data/.
   A classic script on purpose: its var globals (G, US, MX, …) are shared by every system and screen.
   Loaded by src/main.js after the engine, data, systems and screens are ready. */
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
  return{country:FOREIGN,n:n,a:a,cap:cap,pop:pop,ideo:ideo,out:out,dev:dev,unemp:unemp,ind:ind,res:res,geo:geo,
  border:!!border,mig:mig,ret:ret,vol:vol,x:x,y:y,share:0,sharePriv:0,shareGov:0,sent:8,occ:null};}
// Country data lives in data/countries/*.js (loaded and checked by src/main.js into window.GameData).
var US_DATA=window.GameData.countries[window.GameData.home],MX_DATA=window.GameData.countries[window.GameData.foreign];
// HOME = the player's country, FOREIGN = the neighbour; region objects carry these as .country.
var HOME=US_DATA.id.toUpperCase(),FOREIGN=MX_DATA.id.toUpperCase();
var MX=MX_DATA.regions.map(function(r){
  return M(r.n,r.a,r.cap,r.pop,r.ideo,r.out,r.dev,r.unemp,r.ind,r.res,r.geo,r.border,r.mig,r.ret,r.vol,r.x,r.y);});
/* US tiles: [abbr,x,y,2024 winner R/D,swing,name,capital,industry,geo/resource,pop M,ideo], built from data/countries/us.js */
var US_RAW=US_DATA.regions.map(function(r){return[r.a,r.x,r.y,r.winner,r.swing?1:0,r.n,r.cap,r.ind,r.geo,r.pop,r.ideo];});
var US=US_RAW.map(function(r){return{country:HOME,a:r[0],x:r[1],y:r[2],winner:r[3],swing:!!r[4],n:r[5],cap:r[6],
  ind:r[7],geo:r[8],pop:r[9],ideo:r[10],border:["CA","AZ","NM","TX"].indexOf(r[0])>=0,
  res:r[8],dev:r[3]==="D"?82:74,unemp:4.2,out:Math.round(r[9]*3.2),mig:0,ret:1,vol:.4,share:0,sharePriv:0,shareGov:0,invPriv:0,invGov:0,sent:60,occ:null};});

/* ===== US ELECTION MAP DATA (from data/countries/us.js) =====
   ev = electoral votes (2024 allocation, total 538, 270 to win).
   lean0 = baseline Dem margin in points (+ = Dem, − = Rep), approx. 2024.
   sens = issue sensitivities 0–3: how strongly policies move this state. */
var US_EV={},US_LEAN={},US_REGION={},US_COASTAL=[],SENS_OVERRIDE={};
US_DATA.regions.forEach(function(r){
  US_EV[r.a]=r.ev;if(r.lean0!=null)US_LEAN[r.a]=r.lean0;if(r.region)US_REGION[r.a]=r.region;
  if(r.coastal)US_COASTAL.push(r.a);if(r.sens)SENS_OVERRIDE[r.a]=r.sens;});
var SENS_KEYS=["green","fossil","immigration","trade","agriculture","welfare","security","education","fiscal","manufacturing"];
var SENS_LABEL={green:"🌱 green",fossil:"⛏️ fossil",immigration:"🚧 border",
 trade:"📦 trade",agriculture:"🌾 farm",welfare:"🧑‍🤝‍🧑 welfare",
 security:"🛡️ security",education:"🎓 edu/tech",fiscal:"💳 fiscal",
 manufacturing:"🏭 manuf."};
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
var swingSort="ev",politicsTab="election"; // 🗳️ Politics tab: election · congress · impeach
var STANCES=[
{id:"market",icon:"📈",name:"Market",ideo:58,desc:"💸 low tax · 💼 invest · 🚧 tough",fx:"◆ deals cheaper · 🚧 hurts 👍▲ · 🤝 starts low",appr:50,rel:-6,immSens:1.5,invDisc:.9},
{id:"balanced",icon:"⚖️",name:"Balanced",ideo:12,desc:"⚖️ centre · 🤝 deals+aid · 🚧 steady",fx:"— no big ± · 🤝 easiest",appr:54,rel:10,immSens:1.0,invDisc:1.0},
{id:"interv",icon:"🏛️",name:"Interventionist",ideo:-34,desc:"🏛️ state-led · 🎁 aid · 🚧 softer",fx:"🧭 close 🇲🇽 → 🤝 easier · 💸 spend → 👍▲",appr:52,rel:22,immSens:.6,invDisc:1.05}
];

/* ================= POLITICS: parties, elections, impeachment =================
   10-year game (120 months of 30 days). Five must-win presidential elections
   at the end of Years 2/4/6/8/10; winning the 5th wins the game. */
// Game length and election cycle come from the government rules (src/gov/), built from data/countries/us.js:
// 5 must-win elections every 2 years = 3,600 days; WIN_EV of TOTAL_EV electoral votes wins (270 of 538).
var GOV=Engine.gov,TOTAL_DAYS=GOV.totalDays,ELECTION_EVERY=GOV.electionEveryDays,WIN_EV=GOV.winTarget,TOTAL_EV=GOV.seats;

/* ================= SEEDED RNG ================= */
// All game randomness goes through rnd(), backed by src/engine/rng.js. Same seed + same actions = same game.
// Add ?seed=123 to the URL to replay a game; otherwise each new game gets a fresh seed.
var Engine=window.Engine;
var RNG=Engine.rng.state;
function rngSeed(n){Engine.rng.seed(n);}
function nextSeed(){return Engine.seedFromUrl(location.search);}
function rnd(){return Engine.rng.next();}
rngSeed(nextSeed());

/* ================= STATE ================= */
var G=null,speed=0,timer=null,mapMode="political",mapView="NA",sortMode="share",
  dossierCountry=HOME,dossierTab="overview",pendingStance="balanced",pendingEvent=null,
  sheetKind="",selected=null,pendingReform=null,valuesCountry=HOME,selectedValue=null,pendingParty="D",
  pendingInvest=null,investTab=FOREIGN,
  pendingCountry="us",pendingLine="prosperity",pendingTwParty="green"; // 🌍 start screen: "us", "cn" (China mode, src/systems/china.js) or "tw" (Taiwan mode, src/systems/taiwan-play.js)
function freshGame(stance,party){ party=party||"D";rngSeed(nextSeed());
  resetPartnerRegions(); // 🇨🇳🇩🇪 regions back to their data values
  US.forEach(function(s){s.structLean=s.lean0;s.invPriv=0;s.invGov=0;
    s.dev=s.dev0;s.unemp=s.unemp0;s.out=s.out0;s.ideo=s.ideo0;});
  MX.forEach(function(s){s.share=0;s.sharePriv=0;s.shareGov=0;s.sent=8;s.occ=null;s.extractCd=0;s.schoolAid=0;s.eduMig=0;s.aidCd=0;
    if(s.ideo0==null){s.ideo0=s.ideo;s.dev0=s.dev;s.unemp0=s.unemp;s.out0=s.out;s.mig0=s.mig;}
    s.ideo=s.ideo0;s.dev=s.dev0;s.unemp=s.unemp0;s.out=s.out0;s.mig=s.mig0;});
  var vUS={},vMX={},sUS={},sMX={};
  VALUES.forEach(function(v){vUS[v.id]=v.us[stance.id];vMX[v.id]=v.mx;
    sUS[v.id]=clamp(VAL_STR0[v.id][0]+(stance.id==="balanced"?-0.12:0.08),0.08,0.9);
    sMX[v.id]=VAL_STR0[v.id][1];});
  return{day:0,month:0,stance:stance,treasury:120,influence:12,approval:stance.appr,
    debt:820,humanCap:52,budget:{debt:14,infra:17,education:16,social:21,security:17,energy:10,reserve:5},
    reserveFund:15,privCap:34,privConf:stance.id==="market"?62:stance.id==="interv"?46:55,
    budgetStrain:0,invDebt:0,cumPrivInv:0,cumGovInv:0,lastPrivDiv:0,lastGovDiv:0,lastReserveIn:2,
    // 🛟 per-sector capacity reserve (≠ 🏦 idle fund) + 🚨 crisis latch/damage
    sectorReserve:{debt:50,infra:50,education:50,social:50,security:50,energy:50},
    sectorCrisis:{},sectorDamage:{},sectorCrisisDays:{},sectorWarned:{},
    incursion:null,incursionCd:0,war:null,
    cumDiv:0,cumMexGain:0,cumAid:0,grievance:0,immigration:100,lastDiv:0,lastNet:0,lastExtract:0,
    windfallTax:0,tradeDeal:0,jointBorder:0,tariff:0,cooldowns:{},demandCooldown:0,log:[],over:false,
    continued:false,lastRelParts:[],reformCd:0,
    surveillance:0,survCd:0,spyLvl:0,spyHeat:0,covertCd:0,militarise:0,borderMil:0,disruption:0,ceasefire:0,
    nations:makeNations(stance,vUS,vMX,sUS,sMX),relations:makeRelations(stance),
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
/* ===== One record per country (world plan, stage 4) =====
   G.nations[id] = { ideo (government marker −100…+100), values (VALUES poles), vStr (lean strengths), shifts (foreign only) };
   G.relations[pairKey(a,b)] = relation between two countries (−100…+100). HN()/FN() = the home / foreign record. */
var HOME_ID=US_DATA.id,FOREIGN_ID=MX_DATA.id;
function pairKey(a,b){return a<b?a+"|"+b:b+"|"+a;}
var HF_PAIR=pairKey(HOME_ID,FOREIGN_ID);
function HN(){return G.nations[HOME_ID];}
function FN(){return G.nations[FOREIGN_ID];}
function makeNations(stance,vHome,vForeign,sHome,sForeign){
  var n={};n[HOME_ID]={ideo:stance.ideo,values:vHome,vStr:sHome};n[FOREIGN_ID]={ideo:-30,values:vForeign,vStr:sForeign,shifts:0};return n;}
function makeRelations(stance){var r={};r[HF_PAIR]=stance.rel;return r;}

function fmt(n,d){return (n<0?"−":"")+"$"+Math.abs(n).toFixed(d==null?0:d)+"bn";}
function sgn(n,d){return (n>0?"+":"")+n.toFixed(d==null?0:d);}
var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dateStr(){var m=Math.floor(G.day/30);return (G.day%30+1)+" "+MONTHS[m%12]+" Y"+(1+Math.floor(m/12));}
function durStr(days){if(days<=0)return"—";if(days<30)return days+"d";var mo=Math.ceil(days/30);return mo+"mo";}
function toast(t,kind){var e=document.getElementById("toast");e.textContent=t;e.classList.toggle("warn",kind==="warn");e.style.display="block";clearTimeout(e._t);e._t=setTimeout(function(){e.style.display="none";},2800);}
function news(t){G.log.unshift({d:G.day,t:t});if(G.log.length>160)G.log.pop();document.getElementById("ticker").textContent="📰 "+t;}
function hint(t){document.getElementById("hint").textContent="💡 "+t;}

function relFace(){return G.relations[HF_PAIR]>=50?"😍":G.relations[HF_PAIR]>=25?"😊":G.relations[HF_PAIR]>=0?"😐":G.relations[HF_PAIR]>=-30?"😟":G.relations[HF_PAIR]>=-60?"😠":"🚫";}
function scoreParts(){
  var imm=clamp(100-(G.immigration-40)*0.9,0,100);
  var fisc=clamp(70-G.debt/40+(G.treasury+G.reserveFund)/4,0,100);
  var ctrl=0,tp=0;controlled().forEach(function(s){ctrl+=s.pop;});MX.forEach(function(s){tp+=s.pop;});
  return[["👍 Approval",G.approval],["🤝 Relation",clamp(G.relations[HF_PAIR]+50,0,100)],["🚧 Border",imm],
    ["💼 🇲🇽 control",clamp(weightedShare()*6+ctrl/tp*160,0,100)],["💳 Fiscal",fisc]];
}
function totalScore(){var s=scoreParts(),t=0;s.forEach(function(x){t+=x[1];});return Math.round(t/s.length);}

/* ================= DAILY TICK =================
   Continuous flows prorated /30 per day; lump items (demands, elections,
   exposure, sabotage, random events) settle at month boundaries.
   30 × +Day ≈ one old monthly tick. */
// The classic game (the US): registered here because its rules live in this file. Engines that leave out a
// hook get the classic behaviour.
Engine.modes.register("classic",{intro:"usIntro",
  // Budget (shared rules: src/systems/sectors.js): sectors from the home country's data, 🏛️ laws raise minimums.
  budget:function(){return{sectors:BUDGET_CATS};},
  minBonus:function(id){return G?lawFx().min[id]||0:0;}});
// Which country is played (G.mode, or the home country in a classic game) and the engine that runs it
// (data `play.engine`, src/engine/modes.js). Hooks an engine leaves out fall back to the classic game below.
function playedId(g){g=g||G;return(g&&g.mode)||GameData.home;}
// Relations between any two countries: the shared pair table G.relations["a|b"] (stage 5d). me defaults to the
// played country. relAdd clamps to −100…+100.
function relHas(pid,me){return!!(G&&G.relations&&G.relations[pairKey(me||playedId(),pid)]!=null);}
function relOf(pid,me){var v=G&&G.relations?G.relations[pairKey(me||playedId(),pid)]:null;return v==null?0:v;}
function relSet(pid,v,me){if(!G.relations)G.relations={};G.relations[pairKey(me||playedId(),pid)]=v;}
function relAdd(pid,d,me){relSet(pid,clamp(relOf(pid,me)+d,-100,100),me);}
// The played country's record in G.nations (regions, legislature, cooldowns… of a China or Taiwan game).
function myNation(g){g=g||G;return g.nations[playedId(g)];}
function engineFor(id){return Engine.modes.forCountry(GameData.countries[id])||Engine.modes.get("classic");}
function currentEngine(){return engineFor(playedId());}
function tickDay(){
  var eng=currentEngine();if(eng.tickDay){eng.tickDay();return;}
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
      s.ideo=clamp(s.ideo+(HN().ideo-s.ideo)*(0.0006+o.civic*0.0016+(o.integrated?0.002:0)),-95,95);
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
      s.ideo=clamp(s.ideo+(HN().ideo-s.ideo)*rate*(ctrl/30)*resist*D,-95,95);
      s.sent=clamp(s.sent+(G.relations[HF_PAIR]*0.5-(s.shareGov*0.75+s.sharePriv*0.35)-s.sent)*0.06*D,-90,90);
    }else if(!s.occ){
      s.ideo=clamp(s.ideo+(s.ideo0-s.ideo)*0.01*D,-95,95);
      var sentTarget=G.relations[HF_PAIR]*0.5+(usVal("secular")===0?4:0)+(usVal("green")===0?3:0)+(usVal("civil")===1?-5:0);
      s.sent=clamp(s.sent+(sentTarget-s.sent)*0.04*D,-90,90);
    }
  });
  if(pendingEvent)return; // revolt paused the clock
  G.lastDiv=div*30;G.lastGovDiv=govDiv*30;G.lastPrivDiv=privDiv*30;G.lastExtract=extract*30;
  G.cumDiv+=div+0.5*privDiv+Math.max(0,extract);G.cumMexGain+=mexGain;
  // 🎓 human capital builds/decays slowly toward what education funding sustains, after a delay;
  // ⚖️ value leans consolidate over time (a fresh reform starts weak, then beds in)
  eduTick(); // 🏫🛠️🎓 three levels; G.humanCap is their weighted sum (src/systems/education.js)
  // 🌱 green-industry stock: builds toward what Energy funding sustains (toggle on),
  // decays toward a rump when off. Momentum rewards staying the course.
  G.energyMomentum=clamp(G.energyMomentum+0.004,0,1);
  var greenTarget=G.greenDev?clamp(effShare("energy")*4.6+partnerFx().green,0,96):6;
  G.greenStock=clamp(G.greenStock+(greenTarget-G.greenStock)*(0.0012+0.0022*G.energyMomentum),0,100);
  // 🏛️ scandal heat cools, whip shield fades, defector debuff decays slowly (~3pts/yr)
  G.scandalHeat=Math.max(0,G.scandalHeat-0.035);
  G.whipShield=Math.max(0,G.whipShield-0.05);
  if(G.whipCd>0)G.whipCd--;
  if(G.impeachImmunity>0)G.impeachImmunity--;
  if(G.defectorDebuff>0)G.defectorDebuff=Math.max(0,G.defectorDebuff-0.008);
  ["rally","ads","debate"].forEach(function(k){if(G.campaignCds[k]>0)G.campaignCds[k]--;});
  VALUES.forEach(function(v){
    HN().vStr[v.id]=clamp(HN().vStr[v.id]+(0.58-HN().vStr[v.id])*0.0006,0.05,0.92);
    FN().vStr[v.id]=clamp(FN().vStr[v.id]+(0.55-FN().vStr[v.id])*0.0006,0.05,0.92);});
  // --- 🇺🇸 local investment stock: depreciates, returns revenue/tax, nudges states ---
  var usGovRet=0,usPrivTax=0;
  US.forEach(function(st){
    if(st.invPriv>0||st.invGov>0){
      usGovRet+=st.invGov*0.0055;usPrivTax+=st.invPriv*0.0035; // $bn/mo
      var tot=st.invPriv+st.invGov;
      st.dev=clamp(st.dev+((st.dev0+Math.min(10,tot*0.12))-st.dev)*0.01*D*30/30,5,97);
      st.unemp=clamp(st.unemp+(Math.max(2.2,st.unemp0-tot*0.012)-st.unemp)*0.01,1.8,9);
      st.ideo=clamp(st.ideo+(HN().ideo-st.ideo)*Math.min(0.02,(st.invGov*1.15+st.invPriv*0.55)*0.00004),-95,95);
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
    +(usVal("trade")===1?1.2:0)+(usVal("econ")===0?0.8:-0.4)+(usVal("imm")===0?0.6:0)
    +lawFx().revenue+eduPolicyFx().revenue; // 🏛️ laws, 🎓 education policies in force (0 when none)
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
  if(G.relations[HF_PAIR]>cap){var cp=-(G.relations[HF_PAIR]-cap)*0.06;rd+=cp;parts.push(["🧢 values cap "+Math.round(cap),cp]);}
  var mr=(20-G.relations[HF_PAIR])*0.012;rd+=mr;parts.push(["🌡️ → normal",mr]);
  G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+rd*D,-100,100);G.lastRelParts=parts;
  tickEcon(); // 📈/🔥/🏦 daily (🚧 flow fresh above)
  // --- approval ---
  var target=50+be2.apprSocial+be2.apprInfra+be2.apprEdu+be2.apprEnergy+be2.apprSecurity+eduPolicyFx().appr // 🎓 education policies (0 when none)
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
  Engine.clock.endOfDay(G); // systems moved to src/systems/ run here, in order
  if(G.day%30===0&&!pendingEvent&&!G.over)saveGame(true); // 💾 monthly autosave
  renderAll();
  if(sheetKind&&!pendingEvent)refreshSheet();
}
function monthEnd(){
  var _e=G.econ;_e.hist.push({g:_e.growth,i:_e.infl,f:_e.fed});
  if(_e.hist.length>37)_e.hist.shift();
  news("🔥 "+_e.infl.toFixed(1)+"% · 📈 "+_e.growth.toFixed(1)+"% · 🏦 "+_e.fed.toFixed(2)+"% · 👷 "+_e.unemp.toFixed(1)+"% jobless.");
  if(G.relations[HF_PAIR]<=-60)news("🚫 🤝 "+Math.round(G.relations[HF_PAIR])+" — 🇲🇽 BANS new 🇺🇸 investment!");
  else if(G.relations[HF_PAIR]<=-45)news("😠 🤝 "+Math.round(G.relations[HF_PAIR])+" — 🏷️ premium ▲▲.");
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
    var clash=VALUES.filter(function(v){return HN().values[v.id]!==FN().values[v.id];});
    if(clash.length){var v=clash[Math.floor(rnd()*clash.length)];
      FN().values[v.id]=HN().values[v.id];FN().vStr[v.id]=0.20;
      news("⚖️ 🇲🇽 → "+v.icon+" "+(FN().values[v.id]===0?v.a:v.b)+" — ✓▲ 🤝 drift▲.");}}
  maybeEvent();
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
          G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(7),-100,100);G.demandCooldown=180;
          news("🤝 Negotiated. 🤝 "+Math.round(G.relations[HF_PAIR])+".");}},
        {label:"❌ Refuse — 🤝▼▼ · 🏷️▲",fn:function(){
          G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-20,-100,100);G.grievance=clamp(G.grievance+12,0,100);G.demandCooldown=90;
          news("❌ Refused! 🤝 "+Math.round(G.relations[HF_PAIR])+".");
          if(G.grievance>=95){var big=MX.slice().sort(function(a,b){return b.share-a.share;})[0];
            if(big&&big.share>10&&!big.occ){var cut=Math.min(15,big.share*0.4);reduceShare(big,cut);
              news("🏴 Nationalised: "+big.n+" 🇺🇸 −"+cut.toFixed(0)+"pts!");G.grievance=55;}}}}]
    };
    setSpeed(0);showEvent();return;
  }
  if(G.month>=18&&(G.month-18)%24===0&&FN().shifts<Math.floor((G.month-18)/24)+1){FN().shifts++;
    FN().ideo+=(rnd()<0.5?-14:16);
    MX.forEach(function(s){s.ideo=clamp(s.ideo+(FN().ideo-mexIdeo())*0.25,-95,95);s.ideo0=s.ideo;});
    var flipped=[];
    for(var i=0;i<2;i++){var v=VALUES[Math.floor(rnd()*VALUES.length)];
      if(flipped.indexOf(v.id)<0){flipped.push(v.id);FN().values[v.id]=1-FN().values[v.id];FN().vStr[v.id]=0.20;}}
    pendingEvent={title:"🗳️ 🇲🇽 election — shift",
      body:"🇲🇽 gov 🧭 → <b>"+Math.round(FN().ideo)+"</b> (gap <b>"+Math.round(gap())+"</b>)<br>"+
        "⚖️ "+flipped.map(function(id){var v=valById(id);
          return v.icon+" "+(FN().values[id]===0?v.a:v.b);}).join(" · ")+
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

function gameOver(kind,detail){
  G.over=true;clearSave();G.endKind=kind;setSpeed(0);pendingEvent=null;
  var titles={win:"🏆 Victory — 5/5",
    election:"🗳️ Defeat",
    impeached:"🏛️ Removed"};
  var h='<p style="line-height:1.7">'+detail+'</p>'+legacyHTML()+
    '<button id="againBtn" style="width:100%">🔄 New game</button>';
  // The end card can be closed to look at the map; +Day / ▶ bring it back (reshowEvent) instead of doing nothing.
  showEndCard=function(){
    openSheet(titles[kind]||"🏁 Game over",(kind==="win"?posterHTML("electionNight","Victory"):posterHTML("defeat","Defeat"))+h,"end");
    document.getElementById("againBtn").onclick=function(){
      closeSheet();document.getElementById("start").style.display="flex";
      document.querySelector("#start .wrap").scrollTop=0;};
  };
  showEndCard();
  news(titles[kind]+" — "+totalScore()+"/100 · 🗳️ "+G.electionsWon+"/5.");
  renderAll();
}
var showEndCard=null;

// A card that waits for an answer (vote, election, demand…) cannot be closed with ✕: closing it used to hide
// the card while the clock stayed stopped, so the game froze. Other screens opened over it bring it back on
// +Day / ▶ (reshowEvent).
document.getElementById("sheetClose").onclick=function(){
  if(pendingEvent&&sheetKind==="event"){toast("👆 Answer the card first");return;}
  closeSheet();};
function reshowEvent(){
  if(G&&G.over&&showEndCard){if(sheetKind!=="end")showEndCard();return true;}
  if(!pendingEvent)return false;
  if(sheetKind!=="event")(pendingEvent.reopen||showEvent)();
  return true;}
document.getElementById("overlay").addEventListener("click",function(e){
  if(e.target===this&&!pendingEvent)closeSheet();});

function chooseEvent(i){
  if(!pendingEvent)return;
  var ev=pendingEvent;
  var r=ev.choices[i].fn();if(r===false)return;
  if(pendingEvent===ev){pendingEvent=null;closeSheet();}
  var eng=currentEngine();if(eng.afterChoice){eng.afterChoice();return;}
  G.immigration=immigrationCalc().flow;renderAll();
  if(!pendingEvent&&!G.over&&(G.impeachDue||G.day>=G.nextElectionDay))checkPoliticalMilestones();
}
/* ================= SAVE / LOAD ================= */
// One save slot in this browser's localStorage, format and versions in src/engine/save.js.
// Autosaves each month; manual save in Help.
var SAVE_VERSION=Engine.save.SAVE_VERSION;
function saveData(){
  return{rng:{seed:RNG.seed,s:RNG.s},G:G,
    US:US.map(function(s){return s;}),MX:MX.map(function(s){return s;}),PR:PR};}
function saveGame(silent){
  if(!G||G.over||pendingEvent){if(!silent)toast("💾 ✗ finish the current event first");return false;}
  if(!Engine.save.write(localStorage,saveData())){if(!silent)toast("💾 ✗ could not save in this browser");return false;}
  if(!silent)toast("💾 ✓ saved · "+dateStr());return true;}
function readSave(){return Engine.save.read(localStorage);}
function clearSave(){Engine.save.clear(localStorage);}
function restoreStates(list,saved){
  var byA={};(saved||[]).forEach(function(x){byA[x.a]=x;});
  list.forEach(function(s){if(byA[s.a])Object.assign(s,byA[s.a]);});}
// Night Atlas country skin (styles/game.css body[data-mode]); set on every start and load.
function applySkin(){document.body.dataset.mode=playedId();}
function loadGame(){
  var d=readSave();if(!d){toast("💾 ✗ no usable save");return false;}
  setSpeed(0);restoreStates(US,d.US);restoreStates(MX,d.MX);
  resetPartnerRegions();partnerIds().forEach(function(pid){restoreStates(partnerRegions(pid),d.PR&&d.PR[pid]);});
  G=d.G;RNG.seed=d.rng.seed>>>0;RNG.s=d.rng.s|0;_evCache.key="";
  pendingEvent=null;pendingReform=null;pendingPInvest=null;selected=null;closeSheet();
  document.getElementById("start").style.display="none";
  applySkin();toast("💾 ✓ loaded · "+dateStr());renderAll();return true;}

/* ================= SPEED / START ================= */
function setSpeed(s){
  speed=s;clearInterval(timer);
  if(s>0){var per=[0,1,5,20][s];
    timer=setInterval(function(){for(var i=0;i<per;i++){if(pendingEvent||G.over)break;tickDay();}},420);}
  if(G)renderHUD();
}

document.getElementById("startBtn").onclick=function(){
  var eng=engineFor(pendingCountry);
  if(eng.start){ // an engine with its own start (China, Taiwan: src/modes/)
    resetPartnerRegions();var say=eng.start();
    pendingEvent=null;pendingReform=null;pendingPInvest=null;selected=null;
    document.getElementById("start").style.display="none";
    if(say)say();
    setSpeed(0);applySkin();renderAll();return;}
  var stance=STANCES.filter(function(s){return s.id===pendingStance;})[0];
  G=freshGame(stance,pendingParty);G.seed=RNG.seed;G.world=Engine.initWorld();ensureCandidates();initElectionMapTracking();pendingEvent=null;pendingReform=null;pendingPInvest=null;selected=null;mapMode="political";mapView="NA";
  G.immigration=immigrationCalc().flow;
  document.getElementById("start").style.display="none";
  news("🏛️ "+PARTIES[G.party].icon+" "+PARTIES[G.party].short+" · "+stance.icon+" "+stance.name+
    ". 🗳️ 5/10y = 🏆. ⚖️ "+
    valuesNet().matches+"✓/"+valuesNet().clashes+"✗.");
  hint("Tap state: 🏢 ◆ / 🏛️ 🧾·🏦·💳 · 🏦 idle % in Budget · +Day/▶.");
  setSpeed(0);applySkin();renderAll();
};
renderStances();

document.getElementById("loadBtn").onclick=function(){loadGame();};
refreshLoadBtn();
// expose for automated logic checks
window.__game={get G(){return G;},tickDay:tickDay,MX:MX,US:US,PR:PR,VALUES:VALUES,invest:invest,invade:invade,
  occAction:occAction,covertOp:covertOp,doSurveillance:doSurveillance,upgradeSpy:upgradeSpy,
  immigrationCalc:immigrationCalc,weightedShare:weightedShare,borderShare:borderShare,priceParts:priceParts,
  chooseEvent:chooseEvent,reshowEvent:reshowEvent,diplomacy:doDiplomacy,doReform:doReform,reformPreview:reformPreview,
  valuesNet:valuesNet,relationCap:relationCap,unrestRate:unrestRate,exposureRisk:exposureRisk,
  intelRecs:intelRecs,likelyDemand:likelyDemand,equityUS:equityUS,freshGame:freshGame,STANCES:STANCES,
  sectorEff:sectorEff,budgetEffects:budgetEffects,mxInvestEff:mxInvestEff,BUDGET_CATS:BUDGET_CATS,
  pollFor:pollFor,acceptanceFor:acceptanceFor,choosePath:choosePath,resolveElection:resolveElection,
  impeachmentRisk:impeachmentRisk,whipVotes:whipVotes,campaignAction:campaignAction,
  setGreenDev:setGreenDev,openPolitics:openPolitics,openBudget:openBudget,gameOver:gameOver,
  checkPoliticalMilestones:checkPoliticalMilestones,
  chinaFreshGame:chinaFreshGame,chinaTickDay:chinaTickDay,taiwanFreshGame:taiwanFreshGame,taiwanTickDay:taiwanTickDay,cnHappyTarget:cnHappyTarget,cnConfidenceTarget:cnConfidenceTarget,
  cnInvest:cnInvest,cnTour:cnTour,cnTogglePolicy:cnTogglePolicy,cnRally:cnRally,cnPurge:cnPurge,cnDiplo:cnDiplo,
  budgetShift:budgetShift,cnCrackdown:cnCrackdown,cnConcede:cnConcede,ensureCandidates:ensureCandidates,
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
  Engine:Engine,HN:HN,FN:FN,myNation:myNation,relOf:relOf,relSet:relSet,relAdd:relAdd,relHas:relHas,playedId:playedId,HF_PAIR:HF_PAIR,pairKey:pairKey,saveGame:saveGame,loadGame:loadGame,readSave:readSave,clearSave:clearSave,SAVE_VERSION:SAVE_VERSION,
  get pending(){return pendingEvent;}};
