// Investment: US ownership shares, private vs government channels, funding sources, prices (AGENTS.md interactions 11, 16).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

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

// Every investment is one step of $5bn (Bee, 2026-12-15): the invest screens offer a single amount per channel,
// and raising debt for a government deal raises $5bn each time.
window.INVEST_STEP=5;

function reserveInflow(){return 40*(G.budget.reserve||0)/100;}

function budgetRoom(){return Math.max(0,14-(G.budgetStrain||0));}

function strainMul(){return 1-Math.min(0.15,(G.budgetStrain||0)*0.006);}

function debtFeePct(){ // issuance fee % — fiscal health, confidence, overuse, 💳🚨
  return clamp(0.8+G.debt/650+(G.invDebt||0)/110+(G.treasury<0?1.6:0)-G.privConf/70
    +2.5*crisisScale("debt"),0.4,9);}

 // 🏦 3.75%→×1
function invDebtInterest(){return (G.invDebt||0)*0.0022*budgetEffects().interestMul*fedInterestMul();}

function privConfTarget(){
  var econ=HN().values.econ===0?8*HN().vStr.econ:-7*HN().vStr.econ;
  var trade=HN().values.trade===0?6*HN().vStr.trade:-5*HN().vStr.trade;
  var rr=G.econ?G.econ.fed-G.econ.infl:1.15;
  return clamp(42+(G.approval-50)*0.35+G.relations[HF_PAIR]*0.08+econ+trade
    -18*crisisScale("debt")-5*crisisScale("social")-4*crisisScale("energy")
    -Math.max(0,rr-1)*3+Math.max(0,0.5-rr)*2
    +(G.treasury<0?-10:G.treasury>80?4:0)-G.grievance*0.08
    +(G.stance.id==="market"?5:G.stance.id==="interv"?-4:0)+lawFx().conf+eduPolicyFx().conf,5,95);} // 🏛️ laws (0 when none)

function privCapMax(){var rr=G&&G.econ?G.econ.fed-G.econ.infl:1.15;
  return (38+G.privConf*0.45)*(1-clamp((rr-1)*0.04,-0.08,0.22));}

function privEff(){ // how much share/stock $1 of steered private capital buys
  var econ=HN().values.econ===0?0.10*HN().vStr.econ:-0.09*HN().vStr.econ;
  var trade=HN().values.trade===0?0.06*HN().vStr.trade:-0.05*HN().vStr.trade;
  return clamp(0.80+G.privConf/240+econ+trade
    +(G.stance.id==="market"?0.05:G.stance.id==="interv"?-0.04:0),0.65,1.35);}

function privCostInf(amt){return Math.max(1,Math.round(amt*0.16));}

function usInvTotals(){var pr=0,gv=0;US.forEach(function(x){pr+=x.invPriv||0;gv+=x.invGov||0;});
  return{priv:pr,gov:gv,total:pr+gv};}


/* Mexico's values matter too: US investment develops Mexican states faster
   when Mexico leans market/open (Free Trade + Market Economy). */
function mxInvestEff(){
  var lean=0;
  [{v:"trade",side:0},{v:"econ",side:0}].forEach(function(t){
    lean+=FN().values[t.v]===t.side?FN().vStr[t.v]:-FN().vStr[t.v];});
  return clamp(1+0.30*(lean/2),0.8,1.25);
}

function priceParts(s){
  var base=s.out*0.055*(0.7+s.dev/200);
  var relM=clamp(1-G.relations[HF_PAIR]/220,0.55,1.45);
  var gapM=1+gap()/350;
  var stanceM=G.stance.invDisc;
  var valM=usVal("trade")===0?0.95:1.05;
  var spyM=1-0.03*G.spyLvl;
  var milM=G.militarise>0?1.06:1;
  return{base:base,relM:relM,gapM:gapM,stanceM:stanceM,valM:valM,spyM:spyM,milM:milM,
    per1:base*relM*gapM*stanceM*valM*spyM*milM,banned:G.relations[HF_PAIR]<=-60||!!s.occ};
}


/* ================= ACTIONS ================= */
/* Preview one investment: channel 🏢priv/🏛️gov × (gov) funding source
   budget/reserve/debt. Returns costs, gain, effects, ok/reason per source. */
function investPreview(s,channel,amt,source){
  var isMX=s.country===FOREIGN,pp=isMX?priceParts(s):null;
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
  else if(isMX&&pp.banned){ok=false;reason="🚫 Banned — 🤝 "+Math.round(G.relations[HF_PAIR])+" ≤ −60";}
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
  if(s.country===HOME)return investLocal(s,amt,channel,source);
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
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-clamp(gain*0.06,0.2,1.6),-100,100);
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
  s.ideo=clamp(s.ideo+Math.sign(HN().ideo-s.ideo)*Math.min(pull,Math.abs(HN().ideo-s.ideo)),-95,95);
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
  G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+pv.pts*0.15,-100,100);
  news("↩️ Sold "+pv.pts.toFixed(0)+"pts "+s.n+" (🏛️"+pv.govCut.toFixed(1)+" first): "+
    fmt(pv.toReserve,1)+" → 🏦"+(pv.privCut>0.05?", "+fmt(pv.toTreasury,1)+" 🏢 exit tax":"")+
    ". 💸▲ 🤝▲");
  G.immigration=immigrationCalc().flow;renderAll();openState(s);
}

Object.assign(window, { weightedShare, borderShare, southShare, equityUS, syncShare, setShareTotal, reduceShare, shareW, govShareW, privShareW, controlShareW, borderJobsShare, southJobsShare, reserveInflow, budgetRoom, strainMul, debtFeePct, invDebtInterest, privConfTarget, privCapMax, privEff, privCostInf, usInvTotals, mxInvestEff, priceParts, investPreview, payGovSource, invest, investLocal, divestPreview, divest });
