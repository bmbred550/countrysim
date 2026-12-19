// Budget: sectors, value-alignment efficiency, energy/green toggle, 🛟 reserves and 🚨 crises (AGENTS.md interactions 5, 6, 18).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

/* Budget sectors. ties: value poles this sector works best under —
   spending efficiency scales with how strongly US values lean that way.
   base = neutral allocation % the impact formulas are calibrated around. */
/* min = soft floor %: below it the sector 🛟 reserve drains and effect
   falls nonlinearly; 0% + 🛟0 = 🚨 crisis (crisisFx) until restored ≥ min.
   🏦 idle Investment Reserve fund is separate (min 0, exempt). */
window.BUDGET_CATS=[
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
/* A sector's minimum % today: the data floor plus 🏛️ laws in force that raise or lower it
   (lawFx().min, 0 when no law is in force). Read this, never c.min, in rules and screens. */
function sectorMin(id){var c=catById(id),lf=G?lawFx().min[id]||0:0;return Math.max(0,c.min+lf);}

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
    var side=sideOverride&&sideOverride[t.v]!=null?sideOverride[t.v]:HN().values[t.v];
    var str=strOverride&&strOverride[t.v]!=null?strOverride[t.v]:HN().vStr[t.v];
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

function sectorDrainPerMo(id){var c=catById(id),pct=G?G.budget[id]:c.base,mn=sectorMin(id);
  return pct>=mn?0:2.5+(mn-pct)*1.35+(pct===0?3:0);}

function sectorBuildPerMo(id){var c=catById(id),pct=G?G.budget[id]:c.base,mn=sectorMin(id);
  return pct<mn?0:Math.min(8,1.8+(pct-mn)*0.32);}

function crisisScale(id){ // 0 none · ~0.5–1.35 in crisis · fading tail after
  if(!G||!G.sectorDamage)return 0;
  var d=G.sectorDamage[id]||0;
  if(G.sectorCrisis&&G.sectorCrisis[id])return clamp(Math.max(d,35)/70,0.5,1.35);
  return clamp(d/160,0,0.6);}

function sectorStatus(id){
  var c=catById(id),pct=G.budget[id],res=sectorReserve(id);
  var drain=sectorDrainPerMo(id),crisis=!!(G.sectorCrisis&&G.sectorCrisis[id]);
  var mn=sectorMin(id);
  return{cat:c,pct:pct,min:mn,lawMin:mn-c.min,reserve:res,under:pct<mn,crisis:crisis,
    damage:(G.sectorDamage&&G.sectorDamage[id])||0,scale:crisisScale(id),
    drainPerMo:drain,buildPerMo:sectorBuildPerMo(id),
    monthsToEmpty:drain>0?res/drain:Infinity};}

function crisisSectors(){return BUDGET_CATS.filter(function(c){
  return G&&G.sectorCrisis&&G.sectorCrisis[c.id];});}

function warnSectors(){return BUDGET_CATS.filter(function(c){var st=sectorStatus(c.id);
  return st.crisis||(st.under&&st.monthsToEmpty<4);});}

function effShare(id){var c=catById(id),m=sectorEff(c).mult,pct=G.budget[id];
  var fill=Math.max(0,sectorMin(id)-pct)*m*(sectorReserve(id)/100)*0.85; // 🛟 fills shortfall
  return (pct*m+fill)*(1+lawFx().eff[id]+(id==="education"?eduPolicyFx().eff:0));} // 🏛️ laws in force (×1 when none)

function rootEff(id){var c=catById(id);
  var root=Math.sqrt(Math.max(0,effShare(id))/c.base)*strainMul();
  if(id==="security")root*=1+partnerFx().secEff; // 🇩🇪 defence cooperation (×1 when none)
  var mn=sectorMin(id);
  if(G.budget[id]<mn) // nonlinear fall below the floor
    root*=0.62+0.38*Math.pow(Math.max(0,G.budget[id])/mn,1.4);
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
    hcTarget:eduHeadlineTarget(), // where human capital heads once today's funding has worked through (education.js)
    devMul:(0.75+0.25*r.infra.root)*(1-0.3*cr.infra)
  };
}

/* ===== 🛟 daily sector reserve / 🚨 crisis / 🇲🇽 incursion ===== */
function tickSectors(){
  var D=1/30;
  if(G.incursionCd>0)G.incursionCd--;
  BUDGET_CATS.forEach(function(c){
    var pct=G.budget[c.id],res=sectorReserve(c.id),mn=sectorMin(c.id);
    if(pct>=mn)res=clamp(res+sectorBuildPerMo(c.id)*D,0,100);
    else res=clamp(res-sectorDrainPerMo(c.id)*D,0,100);
    G.sectorReserve[c.id]=res;
    if(res>42)G.sectorWarned[c.id]=0;
    var warned=G.sectorWarned[c.id]||0;
    if(pct<mn&&res<=25&&warned<1&&!G.sectorCrisis[c.id]){
      G.sectorWarned[c.id]=1;
      news("⚠️ "+c.icon+" "+c.name+" "+pct+"% < min "+mn+"% · 🛟 "+Math.round(res)+
        " ▼ (~"+Math.max(1,Math.round(res/Math.max(1,sectorDrainPerMo(c.id))))+
        "mo) — restore ≥"+mn+"% or 🚨.");
    }else if(pct<mn&&res<=10&&warned<2&&!G.sectorCrisis[c.id]){
      G.sectorWarned[c.id]=2;
      news("🚨⚠️ "+c.icon+" "+c.name+" 🛟 "+Math.round(res)+" — crisis imminent at 0% + 🛟0!");
    }
    // latch crisis at 0% + empty reserve; clear only at/above min
    if(pct===0&&res<=0.01&&!G.sectorCrisis[c.id]){
      G.sectorCrisis[c.id]=true;G.sectorCrisisDays[c.id]=0;
      G.sectorDamage[c.id]=Math.max(G.sectorDamage[c.id]||0,35);
      news("🚨 "+c.icon+" "+c.name+" CRISIS — 0% + 🛟0. "+c.crisisFx+
        " · restore ≥"+mn+"%.");
      hint("🚨 "+c.icon+" crisis: 🏛️ Budget → "+c.name+" ≥"+mn+"%.");
    }
    if(G.sectorCrisis[c.id]){
      G.sectorCrisisDays[c.id]=(G.sectorCrisisDays[c.id]||0)+1;
      G.sectorDamage[c.id]=clamp((G.sectorDamage[c.id]||35)+18*D,0,100);
      if(pct>=mn){
        G.sectorCrisis[c.id]=false;
        news("🛟 "+c.icon+" "+c.name+" ≥min — crisis over, damage "+
          Math.round(G.sectorDamage[c.id])+" decays as 🛟 rebuilds.");
      }
    }else if(pct>=mn&&(G.sectorDamage[c.id]||0)>0){
      G.sectorDamage[c.id]=Math.max(0,G.sectorDamage[c.id]
        -(5+(pct-mn)*0.35)*D); // recovery lag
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

Object.assign(window, { catById, sectorMin, energyTies, catTies, sectorEff, sectorReserve, sectorDrainPerMo, sectorBuildPerMo, crisisScale, sectorStatus, crisisSectors, warnSectors, effShare, rootEff, budgetEffects, tickSectors, setGreenDev });
