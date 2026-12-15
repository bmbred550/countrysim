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

function renderStances(){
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
  if(d){var m=Math.floor(d.G.day/30);b.textContent="💾 Continue — "+MONTHS[m%12]+" Y"+(1+Math.floor(m/12));}}

Object.assign(window, { renderPartyPick, renderStances, refreshLoadBtn });
