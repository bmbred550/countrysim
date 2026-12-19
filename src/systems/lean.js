// State lean and swing: polling, policy effects by state sensitivity, margins, EV projection, campaigning (AGENTS.md interaction 4).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

function valueAlignmentWith(platform){
  var score=0,matches=0;
  VALUES.forEach(function(v){
    if(HN().values[v.id]===platform[v.id]){score+=HN().vStr[v.id];matches++;}
    else score-=HN().vStr[v.id];});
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
  add("🤝 🇲🇽 "+Math.round(G.relations[HF_PAIR]),clamp(G.relations[HF_PAIR],-80,80)*0.018);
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
    winChance:Math.round(clamp(50+(share-50)*3.6+(ev.candEV+ev.tossEV/2-WIN_EV)*0.32,2,98)),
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
  eff+=(eduRoot("uni")-1)*s.education*1.1;                      // 🎓 universities → tech/university states
  eff+=(eduRoot("trades")-1)*s.manufacturing*0.5;               // 🛠️ trades → manufacturing states
  eff+=(eduRoot("school")-1)*0.3;                               // 🏫 schools → every state a little
  eff+=(r.social.root-1)*s.welfare*1.15;                         // 🧑‍🤝‍🧑 poorer/retiree
  eff+=(r.security.root-1)*(s.security*1.0+s.immigration*0.55);  // 🛡️ military/border
  eff+=(r.debt.root-1)*s.fiscal*0.9-(G.debt>1050?s.fiscal*0.5:0);// 💳 fiscally conservative
  eff+=s.trade*(G.relations[HF_PAIR]/55+(G.tradeDeal>0?0.45:0)+(G.tariff>0?-0.5:0)); // 📦 Mexico trade
  eff+=s.manufacturing*(weightedShare()/22);                      // 💼 Mexico investment jobs
  eff+=Math.min(2.4,(st.invPriv||0)*0.055+(st.invGov||0)*0.04)*
    (0.65+0.18*s.manufacturing+0.12*s.education);                  // 🇺🇸 local investment jobs
  var hawk=clamp(-st.lean0/16,-1,1);                              // 🚧 border outcomes
  eff+=s.immigration*hawk*(88-G.immigration)/55;
  eff+=s.agriculture*(G.tariff>0?-0.4:0.12);                      // 🌾 farm trade
  eff+=partnerLeanEffect(s);                                       // 🇨🇳🇩🇪 partner deals/tariffs (0 when none)
  return eff;
}

function valueAlignState(st){ // + state's preferred poles match current US values
  var pref=st.lean0>=0?PARTIES.D.platform:PARTIES.R.platform,score=0;
  VALUES.forEach(function(v){
    score+=(HN().values[v.id]===pref[v.id]?1:-1)*HN().vStr[v.id];});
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
  var record=(G.approval-50)*0.21+clamp(G.lastNet,-6,6)*0.22+clamp(G.relations[HF_PAIR],-80,80)*0.006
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

window._evCache={key:"",byPath:{}};

function evProjection(path){
  path=path||G.chosenPath||"selfOwn";
  var key=[G.day,G.approval.toFixed(1),G.lastNet.toFixed(2),Math.round(G.relations[HF_PAIR]),Math.round(G.immigration),
    Math.round(G.grievance),G.greenDev,Math.round(G.greenStock),
    BUDGET_CATS.map(function(c){return G.budget[c.id];}).join(","),
    VALUES.map(function(v){return HN().values[v.id]+HN().vStr[v.id].toFixed(2);}).join(","),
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
  for(var i=0;i<won.length;i++){cum+=won[i].st.ev;if(cum>=WIN_EV){tip=won[i];break;}}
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

window.CAMPAIGN_ACTIONS=[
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

Object.assign(window, { valueAlignmentWith, partyBaseLean, pollFor, classifyMargin, isSwingMargin, policyEffectRaw, valueAlignState, demMargin, evProjection, swingStates, initElectionMapTracking, electionMapMonthEnd, campaignInState, campaignAction });
