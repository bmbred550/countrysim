// Economy: growth, inflation, wages, raw prices and the independent Fed (AGENTS.md interaction 17).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

function fedInterestMul(){return G&&G.econ?clamp(0.55+G.econ.fed*0.12,0.55,1.75):1;}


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
  var e=G.econ,be=budgetEffects(),r=be.roots,pf=partnerFx(),lf=lawFx(); // 🇨🇳🇩🇪 partner deals/tariffs, 🏛️ laws (0 when none)
  // ⛏️ raw-material supply stock target (lagged in tickEcon)
  var usRes=0;US.forEach(function(st){if(isResourceState(st))usRes+=(st.invPriv||0)+(st.invGov||0);});
  var mxRes=0;MX.forEach(function(st){if(isResourceState(st)&&!st.occ)mxRes+=st.share||0;});
  var energySupply=G.greenDev?G.greenStock*0.35:effShare("energy")*1.3;
  var supplyTarget=clamp(energySupply+Math.sqrt(usRes)*1.5+Math.sqrt(mxRes)*2.0+pf.supply+lf.supply,0,100); // 🇨🇳🇩🇪 resource shares
  var transCost=G.greenDev?clamp((45-G.greenStock)*0.16,0,7):0; // 🌱 transition cost first
  var rawTarget=clamp(100+transCost-e.rawSupply*0.42+(G.tariff>0?11:0)
    +38*crisisScale("energy") // ⚡🚨 blackouts → supply shock
    +Math.max(0,-G.relations[HF_PAIR])*0.16+occupied().length*6+(G.borderMil>0?4:0)
    +(G.militarise>0?3:0)+(G.disruption>0?5:0)-(G.tradeDeal>0?5:0)+pf.raw+lf.raw,52,185);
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
    +(G.edu?(G.edu.trades-G.humanCap)*0.01+(G.edu.uni-G.humanCap)*0.01:0) // 🛠️ manufacturing · 🎓 services
    +Math.min(0.4,weightedShare()*0.02)+(G.privConf-55)*0.012
    +rrFx+inflFx+fiscalImpulse-0.9*crisisScale("infra")-0.5*crisisScale("education")
    -0.8*crisisScale("energy")-0.4*crisisScale("social")-0.3*crisisScale("debt")
    +(G.tradeDeal>0?0.25:0)-(G.tariff>0?0.35:0)
    +clamp(G.relations[HF_PAIR],-60,60)*0.004+clamp((G.immigration-95)*0.006,-0.35,0.4)
    -occupied().length*0.15-(G.disruption>0?0.3:0)-(G.treasury<0?0.25:0)+pf.growth+lf.growth+eduPolicyFx().growth,-4.2,6.2);
  var unempTarget=clamp(4.4-(e.growth-2)*0.55,2.6,11);
  // 🇲🇽 proxy strip only (no second sim)
  var mxGrowth=clamp(1.7+weightedShare()*0.05+G.relations[HF_PAIR]*0.008-G.grievance*0.012
    -(G.tariff>0?0.7:0)-occupied().length*0.5,-3,5.5);
  var mxInfl=clamp(3.5-weightedShare()*0.03+Math.max(0,-G.relations[HF_PAIR])*0.012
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

Object.assign(window, { fedInterestMul, isResourceState, econCalc, fedDesired, fedNextMove, fedStance, econApprovalAdj, tickEcon });
