// HUD, tile map, dock and shared widgets (meters, spectrum, split bars).
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.


 // $bn/mo from idle %
 // current-budget room $bn

 // 🏦 real rate → 🏢 capacity

function splitBarHTML(priv,gov,totalLabel){
  var tot=priv+gov;
  return '<div class="splitbar" aria-label="'+totalLabel+'"><i class="sp-priv" style="width:'+
    (tot>0?priv/tot*100:0).toFixed(1)+'%"></i><i class="sp-gov" style="width:'+
    (tot>0?gov/tot*100:0).toFixed(1)+'%"></i></div>';}

/* ================= RENDER ================= */
function projRow(s){
  var rows=evProjection().rows;
  for(var i=0;i<rows.length;i++)if(rows[i].st===s)return rows[i];
  return null;
}

function tileStyle(s){
  if(mapMode==="political"){
    if(s.country===HOME){var r=projRow(s);return r&&r.demMargin<0?"red":"blue";}
    return s.ideo>=0?"ideoR":"ideoL";
  }
  return"";
}

// Night Atlas (DESIGN.md): fixed colour bins from src/ui/map-palette.js, never continuous gradients.
// Each na*() returns --tile-a/--tile-b/--tile-ink for the .tile rules in styles/game.css.
function tileBg(s){
  if(mapMode==="political"){
    if(s.country!==HOME)return naIdeology(s.ideo); // non-US tiles show ideology on the political map
    var r=projRow(s);return naPolitical(r?r.demMargin:s.lean0);
  }
  if(mapMode==="ideo")return naIdeology(s.ideo);
  if(mapMode==="share")return naShare(s.country!==HOME?(s.occ?100:s.share):Math.min(100,((s.invPriv||0)+(s.invGov||0))*2));
  if(mapMode==="econ")return naEcon(s.dev);
  return naSentiment(s.country!==HOME?(s.occ?-s.occ.unrest:s.sent):G.approval-50);
}

function tileVal(s){
  if(mapMode==="political")return s.country===HOME?s.ev+" EV":"";
  if(mapMode==="ideo")return Math.round(s.ideo);
  if(mapMode==="share")return s.country!==HOME?(s.occ?(s.occ.integrated?"🇺🇸✓":"⚔100%"):s.share.toFixed(0)+"%"):
    (((s.invPriv||0)+(s.invGov||0))>0.5?fmt((s.invPriv||0)+(s.invGov||0)):"");
  if(mapMode==="econ")return Math.round(s.dev);
  return s.country!==HOME?(s.occ?"🔥"+Math.round(s.occ.unrest):Math.round(s.sent)):Math.round(G.approval)+"%";
}

function tileHTML(s){
  var cls="tile "+tileStyle(s)+(s.a.length>=4?" long":"")+
    (s.country===HOME&&mapMode==="political"&&projRow(s)&&projRow(s).swing?" swing":"")+
    (s.country===FOREIGN&&s.border?" bordertile":"")+
    (s.occ?(s.occ.integrated?" integrated":" occupied"):"")+
    (selected===s?" selected":"");
  var fl={cls:"",style:""};
  if(s.country===HOME&&mapMode==="political"){ // Midnight Atlas motion: flip a tile when its side changes (motion.js)
    var pr=projRow(s),m=pr?pr.demMargin:s.lean0;fl=naFlipFor(s.a,m>2?"D":m<-2?"R":"T");cls+=fl.cls;}
  var flag=s.sar?"SAR":s.occ?(s.occ.unrest>=65&&!s.occ.integrated?"🔥":"⚔")
    :(G.incursion&&G.incursion.a===s.a?(G.incursion.stage==="contested"?"🇲🇽⚔":"🇲🇽⚠️"):"");
  var dx=s.pid?partnerMapOffset(s.pid):0; // 🇨🇳🇩🇪🇹🇼 maps are centred in their grid
  return '<button class="'+cls+'" data-tile="'+s.country+":"+s.a+'" style="grid-column:'+(s.x+1+dx)+
    ';grid-row:'+(s.y+1)+';'+tileBg(s)+fl.style+'" aria-label="'+s.n+(s.kind?" ("+s.kind+")":"")+'" title="'+s.n+'">'+
    (flag?'<span class="flag">'+flag+'</span>':"")+'<b>'+s.a+'</b><span>'+tileVal(s)+'</span></button>';
}

// Phones: a ⋯ button that folds the secondary top-bar stats (class hud2) away; shared by the US, China and Taiwan bars.
function hudMoreHTML(what){
  var open=document.body.classList.contains("hud-more");
  return '<button class="stat hudmore" id="hudMore" aria-expanded="'+open+'" title="More stats: '+what+'" aria-label="More stats">'+(open?"▴":"⋯")+'</button>';
}
function wireHudMore(){var b=document.getElementById("hudMore");if(b)b.onclick=function(){document.body.classList.toggle("hud-more");renderHUD();};}

function renderHUD(){
  if(G.mode==="cn")return cnRenderHUD(); // 🇨🇳 China mode: src/ui/china.js
  if(G.mode==="tw")return tpRenderHUD(); // 🇹🇼 Taiwan mode: src/ui/taiwan-play.js
  var imm=G.immigration;
  document.getElementById("hud").innerHTML=
   '<div class="stat" id="clockbox"><span class="date">'+hudIcon("clock", "📅")+' '+dateStr()+'</span>'+
   '<span class="sm mut">Y'+(1+Math.floor(G.month/12))+'/10 · M'+(G.month+1)+'/120</span>'+
   '<div id="termbar"><div id="termfill" style="width:'+Math.min(100,G.day/TOTAL_DAYS*100)+'%"></div></div></div>'+
   '<span class="stat hud2" title="President and party"><small>🏛️ PRES.</small>'+PARTIES[G.party].icon+' '+
     G.presidentName+' · '+PARTIES[G.party].short+'</span>'+
   '<span class="stat" title="Five must-win elections: end of Years 2, 4, 6, 8, 10"><small>🗳️ '+
     Math.min(5,G.electionsWon+1)+'/5</small>'+(G.over?"—":daysToElection()+"d")+'</span>'+
   (impeachmentRisk().risk>=50?'<button class="stat" id="hudImp" title="Impeachment risk — open Politics"><small>🏛️⚠️ IMPEACH</small><span class="down">'+
     Math.round(impeachmentRisk().risk)+'/100</span></button>':"")+
   (crisisSectors().length?'<button class="stat" id="hudCrisis" title="Sector crisis — open Budget, restore at/above minimum"><small>🚨 CRISIS</small><span class="down">'+
     crisisSectors().map(function(c){return c.icon;}).join(" ")+'</span></button>':"")+
   (atWar()?'<button class="stat" id="hudWar" title="War with Mexico — open the war panel"><small>⚔ WAR</small><span class="'+
     (G.war.score>=0?"up":"down")+'">'+sgn(Math.round(G.war.score))+'</span> 😩'+Math.round(G.war.weariness)+'</button>':"")+
   (G.congress&&G.congress.bill&&G.congress.bill.lean?'<button class="stat" id="hudBill" title="Congress debate — open it to lobby"><small>🏛️ VOTE</small><span>'+
     Math.max(0,G.congress.bill.voteDay-G.day)+'d · '+debateTally(G.congress.bill).yes+'–'+debateTally(G.congress.bill).no+'</span></button>':"")+
   (G.incursion?'<button class="stat" id="hudInc" title="Mexico incursion — open the war panel"><small>🇲🇽⚔</small><span class="down">'+
     G.incursion.a+(G.incursion.stage==="contested"?" "+Math.round(G.incursion.severity):" ⚠️")+'</span></button>':"")+
   '<span class="stat goldstat" title="Treasury"><small>'+hudIcon("treasury", "💰")+'</small>'+naCount("treasury",G.treasury,"money","v "+(G.treasury<0?"down":""))+' <span class="sm '+(G.lastNet>=0?"up":"down")+'">'+sgn(G.lastNet,1)+'/mo</span></span>'+
   '<span class="stat" title="◆ influence — 👍25%→+0.2/mo · 50%→+1.0 · 75%→+1.5 · max ~1.6 ⚖️ (cap ◆24)'+(G.defectorDebuff>0.5?' · 🔀 debuff cuts gain':"")+'"><small>'+hudIcon("influence", "◆")+'</small>'+naCount("influence",G.influence,"floor")+' <span class="sm mut">+'+influenceRate().toFixed(1)+'/mo</span></span>'+
   '<span class="stat" title="Approval — higher 👍 = faster ◆ growth"><small>'+hudIcon("approval", "👍")+'</small>'+naCount("approval",G.approval,"pct",G.approval<35?"down":"")+'</span>'+
   '<span class="stat hud2" title="Economy: GDP growth / inflation / Fed rate — tap 📈 Economy"><small>📈 ECON</small>'+
     G.econ.growth.toFixed(1)+'% · 🔥<span class="'+(G.econ.infl>4?"down":"")+'">'+G.econ.infl.toFixed(1)+
     '%</span> · 🏦'+G.econ.fed.toFixed(2)+'%</span>'+
   '<span class="stat hud2" title="Relation with Mexico"><small>'+hudIcon("relation", "🤝")+'</small>'+relFace()+' '+Math.round(G.relations[HF_PAIR])+
     (G.relations[HF_PAIR]<=-60?' <span class="down">🚫</span>':"")+'</span>'+
   '<span class="stat hud2" title="Illegal immigration flow index (100 = start)"><small>🚧</small><span class="'+
     (imm>110?"down":imm<75?"up":"")+'">'+Math.round(imm)+'</span></span>'+
   (G.lastDiv>=0.05?'<span class="stat hud2" title="Dividends"><small>💵</small>'+fmt(G.lastDiv,1)+'/mo</span>':"")+

   hudMoreHTML("president, economy, Mexico, immigration")+
   '<span class="speed"><button id="btnDay" title="Advance one day">+Day ▸</button>'+
   '<button id="btnPause" aria-label="Pause" class="'+(speed===0?"sel":"")+'">⏸</button>'+
   '<button data-speed="1" class="'+(speed===1?"sel":"")+'" title="Play: days tick by">▶</button>'+
   '<button data-speed="2" class="'+(speed===2?"sel":"")+'" title="Faster">▶▶</button>'+
   '<button data-speed="3" class="'+(speed===3?"sel":"")+'" title="Fastest">⏩</button></span>';
  naAnimateCounts();
  var hw=document.getElementById("hudWar");if(hw)hw.onclick=function(){openWar();};
  var hb=document.getElementById("hudBill");if(hb)hb.onclick=function(){openDebate();};
  var hi=document.getElementById("hudImp");if(hi)hi.onclick=function(){politicsTab="impeach";openPolitics();};
  var hc=document.getElementById("hudCrisis");if(hc)hc.onclick=function(){openBudget();};
  wireHudMore();
  var hn=document.getElementById("hudInc");if(hn)hn.onclick=function(){openWar();};
  document.getElementById("btnDay").onclick=function(){setSpeed(0);if(reshowEvent())return;tickDay();};
  document.getElementById("btnPause").onclick=function(){setSpeed(0);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-speed]"),function(b){
    b.onclick=function(){setSpeed(+b.getAttribute("data-speed"));reshowEvent();};});
}

function renderMap(){
  if(G.mode==="cn")return cnRenderMap();
  if(G.mode==="tw")return tpRenderMap();
  var modes=[["political","🗳️","Political / election map"],["ideo","🧭","Ideology"],
    ["share","🇺🇸 %","Share / control"],["econ","🏭","Development"],["sent","😊","Sentiment / unrest"]];
  var pv=mapView!=="NA"?mapView:null,pd=pv?partnerData(pv):null;
  var h='<div class="mapwrap"'+mapBackdrop(pv||GameData.home)+'><div class="panel">'+
   '<div class="tabs" role="tablist" aria-label="Map country">'+[["NA","🇺🇸🇲🇽","United States and Mexico"]].concat(
     partnerIds().map(function(id){var d=partnerData(id);return[id,d.flag,d.name];})).map(function(t){
       return '<button role="tab" aria-selected="'+(mapView===t[0])+'" data-mapview="'+t[0]+'" class="'+(mapView===t[0]?"sel":"")+
         '" aria-label="'+t[2]+'" title="'+t[2]+'">'+t[1]+'</button>';}).join("")+'</div>'+
   '<div class="maphead"><h2>'+(pd?pd.flag+" "+pd.name:'🇺🇸 America <span class="amp">&amp;</span> 🇲🇽 Mexico')+'</h2>'+
   '<span class="modes">'+modes.map(function(m){
     return '<button data-mode="'+m[0]+'" class="'+(mapMode===m[0]?"sel":"")+'" title="'+m[2]+'" aria-label="'+m[2]+'">'+m[1]+'</button>';}).join("")+'</span></div>'+
   (pd?'<div class="tilegrid" style="grid-template-columns:repeat('+partnerMapCols(pv)+',1fr)" aria-label="'+pd.name+' tile map">'+
       partnerRegions(pv).map(tileHTML).join("")+'</div>'+
       '<div class="sm mut" style="text-align:center;margin-top:6px">'+(pd.mapNote||"")+'</div>'
     :'<div class="tilegrid" aria-label="United States tile map">'+US.map(tileHTML).join("")+
       '<span class="ma-ocean" style="grid-column:1/4;grid-row:5/7" aria-hidden="true">Pacific<br>Ocean</span>'+
       '<span class="ma-ocean" style="grid-column:10/13;grid-row:6/8" aria-hidden="true">Atlantic<br>Ocean</span></div>'+
   // Midnight Atlas board: Mexico sits in a dashed brass frame below the US (the frame is the border)
   '<div class="ma-mexico'+(mapMode==="political"?" recede":"")+'" role="group" aria-label="Mexico, across the US–Mexico border">'+
   '<div class="tilegrid" aria-label="Mexico tile map">'+MX.map(tileHTML).join("")+'</div>'+
   '<span class="ma-mexico-label" aria-hidden="true">Mexico</span></div>')+
   '</div></div>';
  var _main=document.getElementById("main"),_st=_main.scrollTop;
  _main.innerHTML=h;_main.scrollTop=_st;
  Array.prototype.forEach.call(document.querySelectorAll("button[data-mode]"),function(b){
    b.onclick=function(){mapMode=b.getAttribute("data-mode");renderMap();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-tile]"),function(b){
    b.onclick=function(){var p=b.getAttribute("data-tile").split(":");
      var pid=p[0].toLowerCase();
      if(partnerIds().indexOf(pid)>=0){var r=partnerRegions(pid).filter(function(x){return x.a===p[1];})[0];
        selected=r;renderMap();openPartnerRegion(r);return;}
      var s=(p[0]===FOREIGN?MX:US).filter(function(x){return x.a===p[1];})[0];
      selected=s;renderMap();openState(s);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-mapview]"),function(b){
    b.onclick=function(){mapView=b.getAttribute("data-mapview");selected=null;renderMap();};});
}

window.DOCK=[["map","🗺️","Map"],["budget","🏛️","Budget"],["economy","📈","Economy"],["politics","🗳️","Politics"],
  ["invest","💼","Invest"],["diplo","🤝","Diplo"],["menu","☰","Menu"]];

function renderDock(){
  if(G&&G.mode==="cn")return cnRenderDock();
  if(G&&G.mode==="tw")return tpRenderDock();
  document.getElementById("dock").innerHTML=DOCK.map(function(d){
    var badge=(d[0]==="budget"&&warnSectors().length)?
        '<span class="badge">'+(crisisSectors().length?"🚨":"!")+'</span>'
      :(d[0]==="diplo"&&(G.grievance>=55||occupied().length>0||G.incursion))||
      (d[0]==="politics"&&(daysToElection()<=180||impeachmentRisk().risk>=50))||
      (d[0]==="economy"&&(G.econ.infl>=5||G.econ.infl<0))?'<span class="badge">!</span>'
      :(d[0]==="menu"&&window.journalCount&&journalCount())?'<span class="badge">❗</span>':""; // 📔 open Journal decisions
    var sel=sheetKind===d[0]||(d[0]==="menu"&&["dossier","news","help","education","war","peace","journal"].indexOf(sheetKind)>=0);
    return '<button data-dock="'+d[0]+'" class="'+(sel?"sel":"")+'" aria-label="'+d[2]+'"><span class="ic">'+uiIcon(d[0],d[1])+'</span><span class="lbl">'+d[2]+'</span>'+badge+'</button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-dock]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-dock"));};});
  fitViewport();
}

function renderAll(){renderHUD();renderMap();renderDock();if(window.journalPopup)journalPopup();}

function meterHTML(label,val,min,max,color,note,zoneFrom){
  var pct=clamp((val-min)/(max-min)*100,0,100);
  var zone=zoneFrom!=null?'<span class="zone" style="left:'+clamp((zoneFrom-min)/(max-min)*100,0,100)+'%;right:0"></span>':"";
  return '<div class="sm"><b>'+label+'</b> '+note+'</div><div class="meter">'+zone+
    '<i style="width:'+pct+'%;background:'+color+'"></i></div>';
}

function spectrumHTML(markers){
  return '<div class="spectrum">'+markers.map(function(m){
    return '<span class="mk" style="left:calc('+clamp((m[1]+100)/2,0,100)+'% - 1px)"><em>'+m[0]+'</em></span>';}).join("")+'</div>'+
    '<div class="sm mut" style="display:flex;justify-content:space-between"><span>🟣 −100 statist</span><span>0</span><span>🟠 +100 market</span></div>';
}

Object.assign(window, { hudMoreHTML, wireHudMore, splitBarHTML, projRow, tileStyle, tileBg, tileVal, tileHTML, renderHUD, renderMap, renderDock, renderAll, meterHTML, spectrumHTML });
