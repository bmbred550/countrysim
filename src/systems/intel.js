// Intelligence: surveillance, Intel Report, spy network, covert influence, exposure (AGENTS.md interaction 12).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

function intelOn(){return G.surveillance>0||G.spyLvl>=2;}

function exposureRisk(){ // % per month
  if(G.spyLvl===0)return 0;
  var r=1+G.spyLvl*2+G.spyHeat;
  if(usVal("media")===0)r+=1;
  if(usVal("civil")===0)r+=1;
  if(G.relations[HF_PAIR]>30)r-=2; else if(G.relations[HF_PAIR]<-30)r+=3;
  r+=budgetEffects().exposureAdj;
  return clamp(r,1,38);
}

function spyExposed(){
  G.scandalHeat=clamp(G.scandalHeat+18,0,60);setSpeed(0);
  pendingEvent={title:"🕵️ Spy exposed!",
    body:"🇲🇽 counter-intel rolls up lv"+G.spyLvl+" network. 📸 Response?",
    choices:[
      {label:"🙊 Deny — 🤝−8 · 👍−2 · 🔥 stays",fn:function(){
        G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-8,-100,100);G.approval=clamp(G.approval-2,2,96);G.spyHeat+=4;
        news("🙊 Denied. 🇲🇽 unconvinced. 🤝 "+Math.round(G.relations[HF_PAIR])+".");}},
      {label:"💸 Pay $12bn — 🤝−4 · 🔥→0",fn:function(){
        if(G.treasury<12){toast("Need $12bn");return false;}
        G.treasury-=12;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-4,-100,100);G.spyHeat=0;
        news("💸 Paid quietly. 🤝 "+Math.round(G.relations[HF_PAIR])+".");}},
      {label:"↩️ Withdraw — lv→0 · 🤝−2 · 👍−3",fn:function(){
        G.spyLvl=0;G.spyHeat=0;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-2,-100,100);G.approval=clamp(G.approval-3,2,96);
        news("↩️ Network out. 🕵 dark.");}}
    ]};
  showEvent();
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
  s.ideo=clamp(s.ideo+Math.sign(HN().ideo-s.ideo)*Math.min(push,Math.abs(HN().ideo-s.ideo)),-95,95);
  s.sent=clamp(s.sent+3+G.spyLvl,-90,90);
  news("🕵 Covert "+s.n+": 🧭/😊 → 🇺🇸. ⚠️▲.");
  renderAll();
  if(sheetKind==="state")openState(s);else openDiplomacy();
}

function intelRecs(){
  var recs=[];
  // best value reform: relation drift per approval cost
  var best=null;
  VALUES.forEach(function(v){if(HN().values[v.id]!==FN().values[v.id]){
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
    var pp=priceParts(s);var pull=s.pop*Math.abs(HN().ideo-s.ideo)/Math.max(0.05,pp.per1);
    if(!bi||pull>bi.pull)bi={s:s,pull:pull};});
  if(bi)recs.push("🧭 Cheapest pull: <b>"+bi.s.n+"</b> — "+fmt(priceParts(bi.s).per1,2)+"/1%, 👥 "+bi.s.pop.toFixed(1)+
    "M, gap "+Math.round(Math.abs(HN().ideo-bi.s.ideo))+". ≥10% drift starts; ≥30% strong.");
  // southern aid efficiency
  var south=MX.filter(function(s){return["Chiapas","Oaxaca","Guerrero"].indexOf(s.n)>=0;});
  var avgMig=south.reduce(function(t,s){return t+s.mig;},0)/3;
  recs.push("🌴 Aid south ◆2·$6bn: 🚧 push avg <b>"+Math.round(avgMig)+
    "</b> — best 🚧▼/$ , no 😠.");
  if(G.grievance>=45)recs.push("😠 <b>"+Math.round(G.grievance)+"</b> — 📜 ("+DEMAND_LABEL[likelyDemand()]+
    ") at 70. 🎁 Aid (−16) / sell first.");
  occupied().forEach(function(s){if(s.occ.unrest>=45)recs.push("🔥 <b>"+s.n+"</b> unrest "+Math.round(s.occ.unrest)+
    " "+sgn(unrestRate(s),1)+"/mo — 🏛️ civic/🪖▲ or out before 100.");});
  if(G.relations[HF_PAIR]<=-45)recs.push("🚫 🤝 "+Math.round(G.relations[HF_PAIR])+" — ban at −60. Summit+aid+⚖️ before buying.");
  return recs;
}

Object.assign(window, { intelOn, exposureRisk, spyExposed, doSurveillance, upgradeSpy, covertOp, intelRecs });
