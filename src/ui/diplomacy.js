// Diplomacy screen, including the incursion card.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function incursionCardHTML(){
  var inc=G.incursion;if(!inc)return"";
  var st=incursionState(),min=sectorMin("security");
  if(inc.stage==="warn")return '<div class="card danger" style="margin-top:10px"><h3>🇲🇽⚠️ '+
    st.n+' — ~'+Math.max(0,inc.deadline-G.day)+'d</h3><div class="why">'+
    '🛡️ restore ≥'+min+'% + 🛟&gt;8 → avert · or 🤝 negotiate in event/Diplo</div></div>';
  return '<div class="card danger" style="margin-top:10px"><h3>🇲🇽⚔ '+st.n+' contested</h3>'+
    meterHTML("⚔ severity",inc.severity,0,100,"var(--down)",
      "<b>"+Math.round(inc.severity)+"</b> · 🛡️ "+G.budget.security+"% (min "+min+"%)"+
      (G.budget.security>=min?" · retaking ▼":" · worsening ▲"),80)+
    '<div class="btnrow"><button data-incursion="mobilise" '+
    (G.budget.security<min||G.treasury<14||G.influence<3?"disabled":"")+
    '>🛡️ Mobilise $14bn · ◆3'+(G.budget.security<min?" (🛡️ ≥"+min+"% first)":"")+'</button>'+
    '<button data-incursion="negotiate" '+(G.treasury<10||G.influence<4?"disabled":"")+
    '>🤝 Negotiate ◆4 · $10bn</button></div></div>';
}

function wireIncursionButtons(after){
  Array.prototype.forEach.call(document.querySelectorAll("[data-incursion]"),function(b){
    b.onclick=function(){if(incursionAction(b.getAttribute("data-incursion"))&&after)after();};});
}

function openDiplomacy(){
  if(diploCountry&&diploCountry!==FOREIGN){openPartner(diploCountry);return;} // 🇨🇳🇩🇪 partner panels: src/ui/partners.js
  var ic=immigrationCalc(),vn=valuesNet();
  var h=diploTabsHTML()+'<div class="kv" style="margin-bottom:10px">'+
    '<div><small>💼 🇲🇽 OWN</small><b>'+weightedShare().toFixed(1)+'%</b> (🏢'+privShareW().toFixed(1)+
      '/🏛️'+govShareW().toFixed(1)+') · 🚧 border <b>'+borderShare().toFixed(1)+'%</b></div>'+
    '<div><small>🧭 / 😠</small>gap <b>'+Math.round(gap())+'</b> · 😠 <b>'+Math.round(G.grievance)+
      '</b>/100'+(occupied().length?' · ⚔ <b>'+occupied().length+'</b> 🔥'+
      Math.round(Math.max.apply(null,occupied().map(function(x){return x.occ.unrest;}))):"")+
      (G.surveillance>0?' · 🛰 '+durStr(G.surveillance):"")+
      (G.spyLvl>0?' · 🕵 lv'+G.spyLvl+' ⚠️'+exposureRisk().toFixed(0)+'%':'')+'</div></div>'+
    incursionCardHTML()+
    '<div class="sect">🤝</div>'+
    meterHTML("🤝",G.relations[HF_PAIR],-100,100,G.relations[HF_PAIR]>=0?"var(--up)":"var(--down)",
      relFace()+" <b>"+Math.round(G.relations[HF_PAIR])+"</b> · cap "+Math.round(relationCap())+
      (G.relations[HF_PAIR]<=-60?' · <b class="down">🚫 banned</b>':G.relations[HF_PAIR]<=-30?' · 🏷️▲▲':""),-60)+
    meterHTML("💸 🇺🇸 take",equityUS(),0,100,equityUS()>65?"var(--down)":"var(--teal)",
      "<b>"+Math.round(equityUS())+"%</b> 🇺🇸 vs "+Math.round(100-equityUS())+"% 🇲🇽 (💵 "+
      fmt(G.cumDiv,1)+" · 🇲🇽 "+fmt(G.cumMexGain,1)+")",65)+
    meterHTML("😠",G.grievance,0,100,G.grievance>=70?"var(--down)":G.grievance>=45?"var(--gold)":"var(--up)",
      "<b>"+Math.round(G.grievance)+"</b>/100 · 📜 at 70 · own "+weightedShare().toFixed(1)+"%",70)+
    '<h3 style="margin:10px 0 2px">🧭 gap '+Math.round(gap())+'</h3>'+
    spectrumHTML([["🇺🇸",HN().ideo],["🇲🇽",mexIdeo()]])+
    '<div class="sm mut">Closer → 🤝▲ 🏷️▼ · own 🇲🇽 → 🧭→🇺🇸</div>';
  if(G.lastRelParts.length)h+='<div class="card" style="margin-top:10px"><h3>🤝 drift/mo</h3>'+
    '<div class="why">'+G.lastRelParts.map(function(p){
      return p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+sgn(p[1],2)+'</b>';}).join("<br>")+'</div></div>';
  h+='<div class="card" style="margin-top:10px"><h3>🚧 '+Math.round(ic.flow)+'</h3>'+
    '<div class="why">'+ic.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]<=0?"up":"down")+'">'+sgn(p[1],0)+'</b>';}).join("<br>")+'</div></div>';
  /* values summary */
  h+='<div class="sect">⚖️ '+vn.matches+'✓ / '+vn.clashes+'✗</div>'+reformCardHTML()+
    '<p class="sm mut" style="line-height:1.6">Drift <b class="'+(vn.net>=0?"up":"down")+'">'+sgn(vn.net,2)+
    '/mo</b> · cap <b>'+Math.round(relationCap())+'</b>. Align = slow 🤝▲; '+
    '🛰 = best 🤝/👍.</p>'+valuesHTML(true)+
    (G.reformCd>0?'<p class="sm mut">⚖️ ⏳ '+durStr(G.reformCd)+'</p>':"");
  /* diplomacy actions */
  h+='<div class="sect">🎬 Actions'+(G.spyLvl>0?' <span class="sm mut">🕵 +'+(G.spyLvl*15)+'%</span>':"")+
    '</div><div class="cards">'+DIPLOMACY.map(function(d){
      var cd=G.cooldowns[d.id]||0,ok=cd===0&&d.can();
      return '<div class="card"><h3>'+d.icon+' '+d.name+'</h3><div class="sm mut" style="line-height:1.6">'+d.fx+
       '<br>'+d.cost+(cd>0?' · ⏳ '+durStr(cd):"")+'</div>'+
       '<button data-diplo="'+d.id+'" '+(ok?"":"disabled")+' style="width:100%;margin-top:8px">'+d.icon+' ▶</button></div>';
    }).join("")+'</div>';
  var active=[];
  if(G.tradeDeal>0)active.push("📦 trade "+durStr(G.tradeDeal));
  if(G.jointBorder>0)active.push("🚧 joint "+durStr(G.jointBorder));
  if(G.tariff>0)active.push("🧾 tariffs "+durStr(G.tariff));
  if(G.windfallTax>0)active.push("🧾 windfall tax "+durStr(G.windfallTax));
  if(G.militarise>0)active.push("🪖 show of force "+durStr(G.militarise));
  if(G.borderMil>0)active.push("🧱 border mil. "+durStr(G.borderMil));
  if(G.ceasefire>0)active.push("🕊️ ceasefire "+durStr(G.ceasefire));
  if(G.disruption>0)active.push("📉 disruption "+durStr(G.disruption));
  if(active.length)h+='<p class="sm mut">⏳ '+active.join(" · ")+'</p>';
  /* intelligence */
  h+='<div class="sect">🕵 Intel</div><div class="cards">'+
    '<div class="card"><h3>🛰 Surveillance</h3><div class="sm mut" style="line-height:1.65">'+
    (G.surveillance>0?'✅ <b>'+durStr(G.surveillance)+'</b> left · report ↓'
       :'◆2 · $4bn · 90d · ⏳5mo. ★ salience · 📜 · resist/🔥 · ⚠️ · ranked tips.')+
    (G.survCd>0&&G.surveillance<=0?' · ⏳ '+durStr(G.survCd):"")+'</div>'+
    '<button id="survBtn" '+(G.surveillance>0||G.survCd>0||G.treasury<4||G.influence<2?"disabled":"")+
    ' style="width:100%;margin-top:8px">🛰 Launch</button></div>'+
    '<div class="card"><h3>🕵 Network lv'+G.spyLvl+'/3</h3><div class="sm mut" style="line-height:1.65">'+
    'Upkeep '+fmt([0,0.4,0.9,1.6][G.spyLvl],1)+'/mo · 🤝 +'+(G.spyLvl*15)+'% · 🏷️ −'+(G.spyLvl*3)+
    '% · 🧭 drift +'+(G.spyLvl*8)+'%<br>⚠️ exposure: <b class="'+(exposureRisk()>=15?"down":"")+'">'+
    (G.spyLvl===0?"—":(intelOn()?exposureRisk().toFixed(0)+"%/mo":"≈"+Math.round(exposureRisk()/5)*5+"%/mo (🛰 exact)"))+
    '</b>'+(G.spyHeat>1?' · 🔥 heat '+G.spyHeat.toFixed(0):"")+'<br>'+
    (G.spyLvl<3?'Next: ◆'+[0,3,4,5][G.spyLvl+1]+' · '+fmt([0,6,10,16][G.spyLvl+1]):"Max")+'</div>'+
    '<button id="spyBtn" '+(G.spyLvl>=3?"disabled":"")+' style="width:100%;margin-top:8px">🕵 '+
    (G.spyLvl===0?"Build":"Upgrade")+'</button></div></div>';
  if(intelOn()){
    h+='<div class="card goldcard" style="margin-top:10px"><h3>🛰 Intel Report</h3>'+
      '<div class="why">😠 <b>'+Math.round(G.grievance)+'</b>/70 · 📜 likely: <b>'+
      DEMAND_LABEL[likelyDemand()]+'</b><br>🕵 ⚠️ <b>'+exposureRisk().toFixed(0)+
      '%/mo</b> · ★ above<br>'+
      intelRecs().map(function(r){return "• "+r;}).join("<br>")+'</div></div>';
  }else{
    h+='<div class="card" style="margin-top:10px"><h3>🔒 Intel Report</h3>'+
      '<p class="sm mut" style="line-height:1.6">🛰 / 🕵 lv2 → ★, '+
      '📜 likely + ranked tips.</p></div>';
  }
  var covertTargets=MX.filter(function(s){return !s.occ;});
  h+='<div class="card" style="margin-top:10px"><h3>🕵 Covert</h3>'+
    '<p class="sm mut" style="line-height:1.6">◆3 · lv1+ · 🧭/😊→🇺🇸 · ⚠️▲ · ⏳2mo'+
    (G.covertCd>0?' · ⏳ '+durStr(G.covertCd):"")+'</p>'+
    '<div class="btnrow"><select id="covertTarget" aria-label="Covert target state">'+
    covertTargets.map(function(s){return '<option value="'+MX.indexOf(s)+'">'+s.n+' (🧭 '+sgn(Math.round(s.ideo))+')</option>';}).join("")+
    '</select><button id="covertGo" '+(G.spyLvl<1||G.covertCd>0||G.influence<3?"disabled":"")+'>🕵 Run ◆3</button></div></div>';
  /* military */
  h+='<div class="sect">⚔ Military</div><div class="cards">'+
    '<div class="card"><h3>🪖 Show of force</h3><div class="sm mut" style="line-height:1.6">◆2 · $5bn · 👍+3 · 🤝−6 · 🏷️+6% 90d · ⏳4mo'+
    ((G.cooldowns.force||0)>0?' · ⏳ '+durStr(G.cooldowns.force):"")+'</div>'+
    '<button id="forceBtn" '+((G.cooldowns.force||0)>0||G.influence<2||G.treasury<5?"disabled":"")+
    ' style="width:100%;margin-top:8px">🪖 ▶</button></div>'+
    '<div class="card"><h3>🧱 Border mil.</h3><div class="sm mut" style="line-height:1.6">◆3 · $8bn · 🚧−10 90d · 👍+2 · 🤝−8 · ⏳6mo'+
    ((G.cooldowns.borderMil||0)>0?' · ⏳ '+durStr(G.cooldowns.borderMil):"")+'</div>'+
    '<button id="borderMilBtn" '+((G.cooldowns.borderMil||0)>0||G.influence<3||G.treasury<8?"disabled":"")+
    ' style="width:100%;margin-top:8px">🧱 ▶</button></div></div>';
  var invTargets=MX.filter(function(s){return !s.occ;});
  h+='<div class="card danger" style="margin-top:10px"><h3>⚔ Invade</h3>'+
    '<p class="sm mut" style="line-height:1.65">Control + ⛏️ income, but 🤝−42 (🚫 likely), '+
    '👍 shock, 📦 disrupted, 🔥 held by 🪖+🏛️. '+
    '🔥100 = revolt. 🚧/coast cheaper.</p>'+
    '<div class="btnrow"><select id="invTarget" aria-label="Invasion target state">'+
    invTargets.map(function(s){var c=invasionCost(s);
      return '<option value="'+MX.indexOf(s)+'">'+(s.border?"🚧 ":"")+s.n+' — '+fmt(c.usd)+' · ◆'+c.inf+'</option>';}).join("")+
    '</select><button id="invGo" class="dangerbtn">⚔ Invade</button></div></div>';
  if(controlled().length){
    h+='<div class="sect">⚔ Territory</div>'+controlled().map(function(s){
      var o=s.occ;
      return '<button class="row" data-occstate="'+MX.indexOf(s)+'"><span style="font-size:18px">'+
        (o.integrated?"🇺🇸":"⚔")+'</span><span class="grow"><b>'+s.n+'</b> '+
        '<span class="sm mut">'+(o.integrated?"integrated":"⚔ "+o.days+"d")+
        ' · 🪖'+o.garrison+' 🏛️'+o.civic+'</span></span>'+
        '<span class="sm" style="text-align:right">🔥 <b class="'+(o.unrest>=65?"down":o.unrest>=40?"gold":"up")+'">'+
        Math.round(o.unrest)+'</b> ('+sgn(unrestRate(s),1)+'/mo)<br>≈ '+
        fmt(s.out*0.062*(1-o.unrest/160)-o.garrison*0.85-o.civic*0.75,1)+'/mo</span></button>';}).join("");
  }
  if(atWar()){
    h+='<div class="btnrow"><button id="warPanelBtn" class="dangerbtn">⚔ War panel · '+sgn(Math.round(G.war.score))+
      ' · 😩 '+Math.round(G.war.weariness)+'</button></div>';
  }else if(occupied().length||G.relations[HF_PAIR]<-50){
    h+='<div class="btnrow"><button id="ceaseBtn" class="primary" '+
      ((G.cooldowns.ceasefire||0)>0||G.influence<4||G.treasury<10?"disabled":"")+
      '>🕊️ Ceasefire ◆4 · $10bn — 🤝+12 · 😠−15 · 🔥▼ · ⏳8mo'+
      ((G.cooldowns.ceasefire||0)>0?' · ⏳ '+durStr(G.cooldowns.ceasefire):"")+'</button></div>';
  }
  openSheet("🤝 Diplomacy 🇲🇽",h,"diplo");
  Array.prototype.forEach.call(document.querySelectorAll("[data-diplo]"),function(b){
    b.onclick=function(){doDiplomacy(b.getAttribute("data-diplo"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-occstate]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-occstate")]);};});
  wireReformButtons();
  var sb=document.getElementById("survBtn");if(sb)sb.onclick=doSurveillance;
  var sp=document.getElementById("spyBtn");if(sp)sp.onclick=upgradeSpy;
  var cg=document.getElementById("covertGo");
  if(cg)cg.onclick=function(){covertOp(MX[+document.getElementById("covertTarget").value]);};
  var fb=document.getElementById("forceBtn");if(fb)fb.onclick=function(){doForce("force");};
  var bm=document.getElementById("borderMilBtn");if(bm)bm.onclick=function(){doForce("border");};
  var ig=document.getElementById("invGo");
  if(ig)ig.onclick=function(){invade(MX[+document.getElementById("invTarget").value]);};
  var cf=document.getElementById("ceaseBtn");if(cf)cf.onclick=doCeasefire;
  var wp=document.getElementById("warPanelBtn");if(wp)wp.onclick=openWar;
  wireIncursionButtons(openDiplomacy);
  wireDiploTabs();
}

Object.assign(window, { incursionCardHTML, wireIncursionButtons, openDiplomacy });
