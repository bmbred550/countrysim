// ⚔ War panel: war score, weariness, posture, held states, ceasefire, and any 🇲🇽 incursion.
// Rules live in src/systems/war.js. Classic-script style: builds HTML from the game globals and publishes
// its functions on window.

function warScoreBarHTML(score){
  var pct=clamp((score+100)/2,0,100);
  return '<div class="sm"><b>⚔ War score</b> <b class="'+(score>=0?"up":"down")+'">'+sgn(Math.round(score))+
    '</b> <span class="mut">(−100 🇲🇽 · +100 🇺🇸)</span></div>'+
    '<div class="meter" role="img" aria-label="War score '+Math.round(score)+' of −100 to +100">'+
    '<span class="zone" style="left:50%;right:auto;width:1px;background:var(--gold)"></span>'+
    '<i style="width:'+pct+'%;background:'+(score>=0?"var(--up)":"var(--down)")+'"></i></div>';
}

function openWar(){
  var w=G.war,h="";
  if(!w){
    h='<p class="sm mut" style="line-height:1.65">🕊️ No war. ⚔ Invading a 🇲🇽 state (Diplo or a state sheet) starts one.</p>'+
      incursionCardHTML();
    openSheet("⚔ War",h,"war");wireIncursionButtons(openWar);return;
  }
  var sp=warScoreParts(),wr=warWearinessRate();
  h+='<div class="card'+(w.active?" danger":"")+'"><h3>'+(w.active?"⚔ War with 🇲🇽 · "+w.days+"d":"🕊️ War over · 😩 fading")+'</h3>'+
    (w.active?warScoreBarHTML(w.score):"")+
    meterHTML("😩 Weariness",w.weariness,0,100,"var(--down)",
      "<b>"+Math.round(w.weariness)+"</b> ("+sgn(wr,1)+"/mo) · 👍 −"+warApprovalDrain().toFixed(1)+
      "/mo · 🏛️⚠️ +"+Math.round(warImpeachPts()),60)+
    (w.active?'<div class="why">💰 −'+fmt(warMonthlyCost(),1)+'/mo · ⚔ '+sgn(sp.total,1)+'/mo: '+
      sp.parts.map(function(p){return p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+sgn(p[1],1)+'</b>';}).join(" · ")+
      '</div>':"")+'</div>';
  if(w.active){
    h+='<div class="sect">🎯 Posture</div><div class="btnrow">'+
      Object.keys(WAR_POSTURES).map(function(id){var p=WAR_POSTURES[id];
        return '<button data-posture="'+id+'" class="'+(w.posture===id?"sel":"")+
          '" aria-label="'+p.label+' posture: '+p.cost+' billion a month">'+p.icon+' '+p.label+
          '<br><span class="sm">💰'+fmt(p.cost,1)+' · ⚔'+sgn(p.score)+' · 😩+'+p.weary+'</span></button>';}).join("")+
      '</div>';
  }
  var held=controlled();
  if(held.length){
    h+='<div class="sect">🗺️ Held</div>'+held.map(function(s){
      var o=s.occ;
      return '<button class="row" data-warstate="'+MX.indexOf(s)+'"><span style="font-size:18px">'+
        (o.integrated?"🇺🇸":"⚔")+'</span><span class="grow"><b>'+s.n+'</b> '+
        '<span class="sm mut">'+(o.integrated?"integrated":"⚔ "+o.days+"d")+
        ' · 🪖'+o.garrison+' 🏛️'+o.civic+'</span></span>'+
        '<span class="sm">🔥 <b class="'+(o.unrest>=65?"down":o.unrest>=40?"gold":"up")+'">'+
        Math.round(o.unrest)+'</b> ('+sgn(unrestRate(s),1)+'/mo)</span></button>';}).join("");
  }
  if(w.active){
    var tg=advanceTargets();
    h+='<div class="sect">➡️ Advance</div>'+
      '<p class="sm mut" style="line-height:1.6">⚔ ≥ +'+WAR_ADVANCE_MIN+' · ½ cost · ◆3 · ⚔−10 · neighbours of held states'+
      (w.score<WAR_ADVANCE_MIN?' · <b class="down">⚔ '+sgn(Math.round(w.score))+' too low</b>':'')+
      ' · ⚔ &lt; −40 → 🇲🇽 retakes one /mo</p>'+
      (tg.length?tg.map(function(s){var c=advanceCost(s),ok=canAdvance(s);
        return '<button class="row" data-advance="'+MX.indexOf(s)+'" '+(ok.ok?"":"disabled")+
          ' aria-label="Advance into '+s.n+'"><span style="font-size:18px">➡️</span><span class="grow"><b>'+s.n+'</b> '+
          '<span class="sm mut">👥 '+s.pop+'M · 🧭 '+sgn(Math.round(s.ideo))+'</span></span>'+
          '<span class="sm">'+fmt(c.usd)+' · ◆'+c.inf+'</span></button>';}).join(""):
        '<p class="sm mut">— no neighbour left</p>');
    h+='<div class="btnrow"><button id="warCeaseBtn" class="primary" '+
      ((G.cooldowns.ceasefire||0)>0||G.influence<4||G.treasury<10?"disabled":"")+
      '>🕊️ Ceasefire ◆4 · $10bn — 🤝+12 · 😠−15 · 🔥▼ · ⏳8mo'+
      ((G.cooldowns.ceasefire||0)>0?' · ⏳ '+durStr(G.cooldowns.ceasefire):"")+'</button></div>'+
      '<p class="sm mut" style="line-height:1.6">🕊️ War ends when no ⚔ state is held (withdraw, integrate, or revolt). '+
      '🤝 Peace talks: coming next.</p>';
  }
  h+=incursionCardHTML();
  openSheet("⚔ War",h,"war");
  Array.prototype.forEach.call(document.querySelectorAll("[data-posture]"),function(b){
    b.onclick=function(){setWarPosture(b.getAttribute("data-posture"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-warstate]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-warstate")]);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-advance]"),function(b){
    b.onclick=function(){warAdvance(MX[+b.getAttribute("data-advance")]);};});
  var cf=document.getElementById("warCeaseBtn");
  if(cf)cf.onclick=function(){doCeasefire();if(sheetKind==="diplo")openWar();};
  wireIncursionButtons(openWar);
}

Object.assign(window, { warScoreBarHTML, openWar });
