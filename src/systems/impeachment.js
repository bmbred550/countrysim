// Impeachment: risk meter, whip votes, removal vote (AGENTS.md interaction 3).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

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
  if(G.war&&G.war.weariness>0)add("😩 war weariness "+Math.round(G.war.weariness),warImpeachPts());
  add("🔀 distrust −"+G.defectorDebuff.toFixed(0),G.defectorDebuff*0.35);
  if(lawFx().impeach)add("🔍 oversight",lawFx().impeach); // 🏛️ laws in force (none when 0)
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

Object.assign(window, { impeachmentRisk, whipVotes, resolveImpeachment, finishImpeachment });
