// Immigration flow: border share, jobs, security, relation, unrest (AGENTS.md interaction 9).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

 // spy network makes diplomacy land better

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
  if(G.relations[HF_PAIR]<-40){flow+=16;parts.push(["😠 🇲🇽 no coop. ("+Math.round(G.relations[HF_PAIR])+")",16]);}
  else if(G.relations[HF_PAIR]>40){flow-=6;parts.push(["😊 🇲🇽 coop. ("+Math.round(G.relations[HF_PAIR])+")",-6]);}
  if(G.tariff>0){flow+=9;parts.push(["🧾 tariffs",9]);}
  occupied().forEach(function(s){var u=s.occ.unrest*0.09;flow+=u;
    parts.push(["⚔ 🔥 "+s.n+" ("+Math.round(s.occ.unrest)+")",u]);});
  var lf=lawFx().flow;if(lf){flow+=lf;parts.push(["🏛️ laws",lf]);}
  var ef=eduPolicyFx().flow;if(ef){flow+=ef;parts.push(["🔬 STEM visas",ef]);} // 🎓 education policies (0 when none) // 🏛️ laws in force (0 when none)
  return{flow:clamp(flow,12,195),parts:parts};
}

Object.assign(window, { immigrationCalc });
