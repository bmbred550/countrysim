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
  var tr=w.treaty;
  h+='<div class="card'+(w.active?" danger":"")+'"><h3>'+(w.active?"⚔ War with 🇲🇽 · "+w.days+"d":"🕊️ War over"+(w.weariness>0?" · 😩 fading":""))+'</h3>'+
    (!w.active&&tr?'<div class="why">'+(tr.forced?"🇲🇽 forced peace":"🕊️ Treaty")+': 🗺️ kept '+tr.kept+' · ↩️ returned '+tr.returned+
      ' · ➕ ceded '+tr.ceded+(tr.rep?' · 💵 $'+tr.rep*10+'bn':'')+'</div>':'')+
    (inTruce()?'<div class="why">🕊️ Truce: no ⚔ invasion for '+durStr(G.warTruce-G.day)+'</div>':'')+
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
      '<div class="btnrow"><button id="peaceBtn" class="primary" '+(w.days<PEACE_MIN_DAYS?"disabled":"")+
      '>🤝 Peace talks'+(w.days<PEACE_MIN_DAYS?' (⏳ '+(PEACE_MIN_DAYS-w.days)+'d)':'')+'</button></div>'+
      '<p class="sm mut" style="line-height:1.6">🕊️ War ends with a treaty, at ⚔ −100 (🇲🇽 forces peace), '+
      'or when no ⚔ state is held.</p>';
  }
  h+=incursionCardHTML();
  openSheet("⚔ War",h,"war");
  Array.prototype.forEach.call(document.querySelectorAll("[data-posture]"),function(b){
    b.onclick=function(){setWarPosture(b.getAttribute("data-posture"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-warstate]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-warstate")]);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-advance]"),function(b){
    b.onclick=function(){warAdvance(MX[+b.getAttribute("data-advance")]);};});
  var pb=document.getElementById("peaceBtn");if(pb)pb.onclick=function(){pendingTreaty=null;openPeace();};
  var cf=document.getElementById("warCeaseBtn");
  if(cf)cf.onclick=function(){doCeasefire();if(sheetKind==="diplo")openWar();};
  wireIncursionButtons(openWar);
}

/* ---- 🤝 peace talks: build a treaty, see Mexico's answer before sending ---- */
var pendingTreaty=null;

function openPeace(){
  if(!atWar()){openWar();return;}
  if(!pendingTreaty)pendingTreaty={keep:occupied().map(function(s){return s.a;}),cede:[],rep:0};
  var t=pendingTreaty;
  t.keep=t.keep.filter(function(a){return occupied().some(function(s){return s.a===a;});});
  var opts=peaceCedeOptions(t.keep);
  t.cede=t.cede.filter(function(a){return opts.some(function(s){return s.a===a;});});
  var pr=treatyPrice(t),chk=peaceCheck(t),lim=peaceLimit();
  var h=warScoreBarHTML(G.war.score)+
    '<p class="sm mut" style="line-height:1.6">Each term costs ⚔ score. 🇲🇽 accepts when the price ≤ ⚔ score + 🤝 goodwill (<b>'+
    Math.floor(lim)+'</b>). ❌ refused = ◆2 + 60d wait.</p>';
  h+='<div class="sect">🗺️ Held states</div>'+occupied().map(function(s){var k=t.keep.indexOf(s.a)>=0;
    return '<button class="row'+(k?" sel":"")+'" data-tkeep="'+s.a+'" aria-pressed="'+k+'"><span style="font-size:18px">'+(k?"🗺️":"↩️")+
      '</span><span class="grow"><b>'+s.n+'</b> <span class="sm mut">'+(k?"keep (🔥−20, 🗳️ odds +15)":"return")+
      '</span></span><span class="sm">⚔ '+(k?"10":"+5")+'</span></button>';}).join("");
  h+='<div class="sect">➕ Mexico cedes</div>'+(opts.length?opts.map(function(s){var on=t.cede.indexOf(s.a)>=0;
    return '<button class="row'+(on?" sel":"")+'" data-tcede="'+s.a+'" aria-pressed="'+on+'"><span style="font-size:18px">'+(on?"✅":"➕")+
      '</span><span class="grow"><b>'+s.n+'</b> <span class="sm mut">👥 '+s.pop+'M · 🔥20</span></span>'+
      '<span class="sm">⚔ '+peaceCedePrice(s)+'</span></button>';}).join(""):'<p class="sm mut">— keep a state to claim its neighbours</p>');
  h+='<div class="sect">💵 Reparations</div><div class="btnrow">'+[0,1,2,3,4,5].map(function(n){
    return '<button data-trep="'+n+'" class="'+(t.rep===n?"sel":"")+'">$'+n*10+'bn'+(n?' · ⚔'+n*5:'')+'</button>';}).join("")+
    '</div><p class="sm mut">💵 → 💰 · 😠 +5 each</p>';
  h+='<div class="card '+(chk.ok&&chk.accept?"":"danger")+'" style="margin-top:10px"><h3>'+
    (!chk.ok?"⏳ "+chk.why:chk.accept?"✅ Mexico will accept":"❌ Too much — Mexico refuses")+'</h3>'+
    '<div class="why">Price <b>'+pr.total+'</b> / '+Math.floor(lim)+'<br>'+
    pr.parts.map(function(p){return p[0]+' <b>'+sgn(p[1])+'</b>';}).join(" · ")+'</div>'+
    '<div class="btnrow"><button id="tSend" class="'+(chk.ok&&chk.accept?"primary":"dangerbtn")+'" '+(chk.ok?"":"disabled")+'>'+
    (chk.ok&&chk.accept?"🕊️ Sign treaty":"📨 Send anyway (◆2)")+'</button>'+
    '<button id="tWhite">🏳️ White peace</button><button id="tBack">⚔ Back</button></div></div>';
  openSheet("🤝 Peace talks",h,"peace");
  Array.prototype.forEach.call(document.querySelectorAll("[data-tkeep]"),function(b){
    b.onclick=function(){var a=b.getAttribute("data-tkeep"),i=t.keep.indexOf(a);if(i>=0)t.keep.splice(i,1);else t.keep.push(a);openPeace();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-tcede]"),function(b){
    b.onclick=function(){var a=b.getAttribute("data-tcede"),i=t.cede.indexOf(a);if(i>=0)t.cede.splice(i,1);else t.cede.push(a);openPeace();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-trep]"),function(b){
    b.onclick=function(){t.rep=+b.getAttribute("data-trep");openPeace();};});
  document.getElementById("tWhite").onclick=function(){pendingTreaty={keep:[],cede:[],rep:0};openPeace();};
  document.getElementById("tBack").onclick=openWar;
  var s=document.getElementById("tSend");
  if(s)s.onclick=function(){var ok=proposePeace(t);pendingTreaty=null;if(ok)openWar();else openPeace();};
}

Object.assign(window, { warScoreBarHTML, openWar, openPeace });
