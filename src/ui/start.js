// Start screen: party and stance pickers, Continue button.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function renderPartyPick(){
  document.getElementById("partyPick").innerHTML=["D","R"].map(function(pid){
    var pt=PARTIES[pid],plat=VALUES.map(function(v){
      return v.icon+" "+(pt.platform[v.id]===0?v.a:v.b);}).join(" · ");
    return '<button class="partybtn card'+(pendingParty===pid?" sel"+pid:"")+'" data-party="'+pid+'"><h3>'+
      pt.icon+' '+pt.name+'</h3><div class="sm mut" style="line-height:1.6">⚖️ '+plat+
      '<br>🔀 defect later = heavy debuff</div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-party]"),function(b){
    b.onclick=function(){pendingParty=b.getAttribute("data-party");renderPartyPick();};});
}

// 🌍 Country picker: the United States (the classic game), China (China mode) or Taiwan (Taiwan mode).
// Midnight Atlas (DESIGN.md): painted country cards (ART.countries) on the painted start poster
// (ART.startPoster). Paintings load after the page is drawn; if one fails, the ink background stays.
var COUNTRY_CARDS=[["us","🇺🇸 United States","Win five elections in ten years. Mexico is watching."],
  ["cn","🇨🇳 China","Survive two Party Congresses. Keep 33 provinces content."],
  ["tw","🇹🇼 Taiwan","Win two elections. Decide the independence question."]];
function artUrl(path){return path?"url('"+path+"')":"none";}
function renderCountryPick(){
  var art=window.ART||{countries:{}};
  document.getElementById("countryPick").innerHTML=COUNTRY_CARDS.map(function(o){
    return '<button class="partybtn country-art'+(pendingCountry===o[0]?" sel":"")+'" data-country="'+o[0]+'" aria-pressed="'+(pendingCountry===o[0])+
      '" style="background-image:'+artUrl(art.countries[o[0]])+'"><h3>'+o[1]+'</h3><p>'+o[2]+'</p></button>';}).join("");
  var st=document.getElementById("start");
  if(art.startPoster&&!st.style.backgroundImage)st.style.backgroundImage=artUrl(art.startPoster);
  Array.prototype.forEach.call(document.querySelectorAll("[data-country]"),function(b){
    b.onclick=function(){pendingCountry=b.getAttribute("data-country");renderStances();};});
  var cn=pendingCountry==="cn",tw=pendingCountry==="tw";
  document.getElementById("usIntro").style.display=cn||tw?"none":"";
  document.getElementById("cnIntro").style.display=cn?"":"none";
  document.getElementById("twIntro").style.display=tw?"":"none";
  document.getElementById("startBtn").textContent="▶ Start — Year 1 of 10"+(cn?" 🇨🇳":tw?" 🇹🇼":"");
}

function renderCnLines(){
  document.getElementById("cnLines").innerHTML=GameData.chinaPlay.lines.map(function(l){
    return '<button class="stance card'+(pendingLine===l.id?" sel":"")+'" data-cnline="'+l.id+'"><h3>'+l.icon+' '+l.name+
      ' <span class="sm mut">🧭 '+sgn(l.ideo)+' · ⭐ '+l.conf+'</span></h3><div class="sm" style="line-height:1.6">'+l.desc+
      '<br><span class="mut">'+l.fx+'</span></div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-cnline]"),function(b){
    b.onclick=function(){pendingLine=b.getAttribute("data-cnline");renderCnLines();};});
}

// 🇹🇼 Taiwan mode: pick a party (data/taiwan-play.js).
function renderTwParties(){
  document.getElementById("twParties").innerHTML=GameData.taiwanPlay.parties.map(function(p){
    return '<button class="stance card'+(pendingTwParty===p.id?" sel":"")+'" data-twparty="'+p.id+'"><h3>'+p.icon+' '+p.name+
      ' <span class="sm mut">💭 line '+p.stance+'</span></h3><div class="sm" style="line-height:1.6">'+p.desc+'<br><span class="mut">'+p.fx+'</span></div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-twparty]"),function(b){
    b.onclick=function(){pendingTwParty=b.getAttribute("data-twparty");renderTwParties();};});
}

function renderStances(){
  renderCountryPick();renderCnLines();renderTwParties();
  renderPartyPick();
  document.getElementById("stances").innerHTML=STANCES.map(function(s){
    var vals=VALUES.map(function(v){return v.icon+" "+(v.us[s.id]===0?v.a:v.b);}).join(" · ");
    return '<button class="stance card'+(pendingStance===s.id?" sel":"")+'" data-stance="'+s.id+'"><h3>'+
     s.icon+' '+s.name+' <span class="sm mut">🧭 '+sgn(s.ideo)+'</span></h3>'+
     '<div class="sm" style="line-height:1.6">'+s.desc+'<br><span class="mut">'+s.fx+'</span>'+
     '<br><span class="mut">⚖️ '+vals+'</span></div></button>';}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-stance]"),function(b){
    b.onclick=function(){pendingStance=b.getAttribute("data-stance");renderStances();};});
}

function refreshLoadBtn(){var d=readSave(),b=document.getElementById("loadBtn");
  b.style.display=d?"block":"none";
  if(d){var m=Math.floor(d.G.day/30);b.textContent="💾 Continue — "+(d.G.mode==="cn"?"🇨🇳 ":d.G.mode==="tw"?"🇹🇼 ":"")+MONTHS[m%12]+" Y"+(1+Math.floor(m/12));}}

Object.assign(window, { renderCountryPick, renderCnLines, renderTwParties, renderPartyPick, renderStances, refreshLoadBtn });
