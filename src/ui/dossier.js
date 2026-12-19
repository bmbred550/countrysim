// Country dossiers.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function openDossier(){
  var h='<div class="tabs"><button data-dc="'+HOME+'" class="'+(dossierCountry===HOME?"sel":"")+'">'+US_DATA.flag+' '+US_DATA.name+'</button>'+
    '<button data-dc="'+FOREIGN+'" class="'+(dossierCountry===FOREIGN?"sel":"")+'">'+MX_DATA.flag+' '+MX_DATA.name+'</button></div>'+
    '<div class="tabs">'+[["overview","📋"],["economy","🏭"],["politics","🧭"],
      ["values","⚖️"],["geo","🗺️"]].map(function(t){
      return '<button data-dt="'+t[0]+'" class="'+(dossierTab===t[0]?"sel":"")+'">'+t[1]+'</button>';}).join("")+'</div>';
  if(dossierTab==="values"){
    var vn=valuesNet();
    h+=reformCardHTML()+
     '<p class="sm mut" style="line-height:1.65">Lit ribbon = pole · blue bar+pill = lean · '+
     'flag = other 🇺🇸/🇲🇽. ✓/✗ → 🤝 drift (★ '+
     (intelOn()?"shown":"🛰/🕵")+') + cap (now <b>'+Math.round(relationCap())+
     '</b>, drift <b class="'+(vn.net>=0?"up":"down")+'">'+sgn(vn.net,2)+'/mo</b>). '+
     '🇺🇸 lean → 🏛️ sector × — tap banner. '+
     'Reform ◆5 (preview; lean 0.18→consolidates); 🇲🇽 shifts via 🗳️/convergence.</p>'+valuesHTML(true)+
     (G.reformCd>0?'<p class="sm mut">⚖️ Reform cooldown '+durStr(G.reformCd)+'</p>':"");
  }else if(dossierCountry===HOME){
    if(dossierTab==="overview")h+='<div class="kv"><div><small>👥 ≈</small>340M</div>'+
      '<div><small>🏙️</small>Washington, DC</div>'+
      '<div><small>🏛️</small>Federal · '+PARTIES[G.party].icon+' '+G.presidentName+' ('+PARTIES[G.party].short+', '+G.stance.icon+' '+G.stance.name+')</div>'+
      '<div><small>🧭 GOV</small>'+sgn(HN().ideo)+'</div>'+
      '<div><small>👍</small>'+Math.round(G.approval)+'% · ◆ +'+influenceRate().toFixed(1)+'/mo</div>'+
      '<div><small>💰/💳</small>'+fmt(G.treasury)+' / '+fmt(G.debt)+'</div></div>'+
      '<p class="sm mut" style="line-height:1.65">50+DC tiles: 🔴31 · 🔵19+DC · '+
      '🟨 = 2024 swing. Tap tile = details. '+
      '🗳️ 5/10y (Y2·4·6·8·10) · next '+daysToElection()+'d · 🏛️⚠️ '+Math.round(impeachmentRisk().risk)+'/100.</p>';
    if(dossierTab==="economy")h+='<div class="kv"><div><small>🏭</small>💻 tech · 🏦 finance · 🛢️ energy · 🚗 autos · 🌽 agriculture</div>'+
      '<div><small>📦 🇲🇽</small>Top partner; 🚗/💻 cross 🚧 repeatedly</div>'+
      '<div><small>💼 🇲🇽</small>avg '+weightedShare().toFixed(1)+'% · 💵 '+fmt(G.lastDiv,1)+'/mo</div>'+
      '<div><small>🚧</small>'+Math.round(G.immigration)+' (100=start)</div></div>';
    if(dossierTab==="politics")h+='<h3>🧭</h3>'+spectrumHTML([["🇺🇸",HN().ideo],["🇲🇽",mexIdeo()]])+
      '<p class="sm mut" style="line-height:1.65">Gap <b>'+Math.round(gap())+'</b>. 🔴 South/Mountain, '+
      '🔵 coasts; 🟨 NV WI MI PA AZ NC GA decide. Stance = 🇺🇸 marker '+
      '🇲🇽 drifts to when owned. ⚖️ '+valuesNet().matches+'✓/'+valuesNet().clashes+'✗.</p>';
    if(dossierTab==="geo")h+='<p class="sm" style="line-height:1.75">🌊 Atlantic/Pacific/Gulf · ⛰️ Rockies/Appalachians · '+
      '🌾 Plains · 🛢️ TX shale · 🚧 3,100km (CA·AZ·NM·TX) · ❄️ AK · 🏝️ HI.</p>';
  }else{
    if(dossierTab==="overview")h+='<div class="kv"><div><small>👥 ≈</small>130M</div>'+
      '<div><small>🏙️</small>Mexico City (CDMX)</div>'+
      '<div><small>🏛️</small>Federal · 32 states · gov ≈ '+Math.round(FN().ideo)+'</div>'+
      '<div><small>🧭 AVG</small>'+Math.round(mexIdeo())+' (gap '+Math.round(gap())+')</div>'+
      '<div><small>🤝</small>'+relFace()+' '+Math.round(G.relations[HF_PAIR])+' (cap '+Math.round(relationCap())+')</div>'+
      '<div><small>🇺🇸 OWN</small>'+weightedShare().toFixed(1)+'% · ⚔ '+occupied().length+
      ' · 🚧 '+borderShare().toFixed(1)+'%</div></div>'+
      meterHTML("💸 🇺🇸 take",equityUS(),0,100,equityUS()>65?"var(--down)":"var(--teal)",
        "<b>"+Math.round(equityUS())+"%</b> 🇺🇸 · "+Math.round(100-equityUS())+"% 🇲🇽",65)+
      meterHTML("😠",G.grievance,0,100,G.grievance>=70?"var(--down)":"var(--gold)",
        "<b>"+Math.round(G.grievance)+"</b>/100"+(G.grievance>=55?" · ⚠️ 📜 brewing":""),70);
    if(dossierTab==="economy")h+='<div class="kv"><div><small>🏭</small>🚗 autos · 🏭 maquiladoras · 🛢️ oil · 🏖️ tourism · 🌽 agriculture · ⛏️ silver/copper</div>'+
      '<div><small>📦</small>~80% exports → 🇺🇸; 🧾/⚔/🤝 hit jobs fast</div>'+
      '<div><small>⬆️ NORTH</small>NL·QRO·AGS·BC — pricey, stable, 🟠</div>'+
      '<div><small>⬇️ SOUTH</small>Chiapas·Oaxaca·Guerrero — cheap, 🟣, 🚧 push▲</div></div>';
    if(dossierTab==="politics")h+='<h3>🧭</h3>'+spectrumHTML([["🇺🇸",HN().ideo],["🇲🇽",mexIdeo()]])+
      '<p class="sm mut" style="line-height:1.65">North 🟠 · south/capital 🟣. '+
      'Own ≥10% → 🧭→🇺🇸 (≥30% strong; 😊▼ resists). '+
      '🇲🇽 🗳️ ~2y → 🧭/⚖️ shift.</p>';
    if(dossierTab==="geo")h+='<p class="sm" style="line-height:1.75">🚧 BC·Sonora·Chihuahua·Coahuila·'+
      'NL·Tamaulipas<br>🌵 north · ⛰️ Sierra Madre · 🌴 south · 🏖️ Cancún/Yucatán · '+
      '🛢️ Gulf (Tabasco/Campeche) · 🌀 coasts.</p>';
  }
  h+='<p class="sm mut">Game approx.</p>';
  openSheet("📖 Dossiers",h,"dossier");
  Array.prototype.forEach.call(document.querySelectorAll("[data-dc]"),function(b){
    b.onclick=function(){dossierCountry=b.getAttribute("data-dc");openDossier();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-dt]"),function(b){
    b.onclick=function(){dossierTab=b.getAttribute("data-dt");pendingReform=null;openDossier();};});
  wireReformButtons();
}

Object.assign(window, { openDossier });
