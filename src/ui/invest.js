// Invest screen.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function openInvest(){
  var h='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>🏢 PRIVATE</small>cap <b>'+fmt(G.privCap,1)+'</b> · 😊'+Math.round(G.privConf)+
      ' · ×'+privEff().toFixed(2)+' · ◆, no 🧾/🏦/💳</div>'+
    '<div><small>🏛️ GOV</small>🏦 <b class="gold">'+fmt(G.reserveFund,1)+'</b> (+'+fmt(reserveInflow(),1)+
      '/mo) · 🧾 room '+fmt(budgetRoom(),1)+' · 💳 fee '+debtFeePct().toFixed(1)+'%</div></div>'+
    '<div class="tabs" role="tablist" aria-label="Invest where">'+
    '<button data-invtab="'+FOREIGN+'" class="'+(investTab===FOREIGN?"sel":"")+'">'+MX_DATA.flag+' Share</button>'+
    partnerIds().map(function(pid){var d=partnerData(pid);   // 🇨🇳🇩🇪 src/ui/partners.js
      return '<button data-invtab="'+pid+'" class="'+(investTab===pid?"sel":"")+'">'+d.flag+' Share</button>';}).join("")+
    '<button data-invtab="'+HOME+'" class="'+(investTab===HOME?"sel":"")+'">'+US_DATA.flag+' Home</button></div>';
  if(partnerIds().indexOf(investTab)>=0){h+=partnerInvestListHTML(investTab);}
  else if(investTab===FOREIGN){
    var sorts=[["share","🇺🇸 share"],["ret","💵 return"],["price","🏷️ price"],["name","🔤 name"]];
    var list=MX.slice();
    if(sortMode==="share")list.sort(function(a,b){return b.share-a.share;});
    if(sortMode==="ret")list.sort(function(a,b){return b.ret-a.ret;});
    if(sortMode==="price")list.sort(function(a,b){return priceParts(a).per1-priceParts(b).per1;});
    if(sortMode==="name")list.sort(function(a,b){return a.n<b.n?-1:1;});
    h+='<p class="sm mut">Avg own <b>'+weightedShare().toFixed(1)+'%</b> (🏢'+privShareW().toFixed(1)+
      '/🏛️'+govShareW().toFixed(1)+') · 🚧 border <b>'+borderShare().toFixed(1)+'%</b> · 🧭 gap <b>'+
      Math.round(gap())+'</b> · 😠 <b>'+Math.round(G.grievance)+'</b>/100 · 💵→💰 <b class="up">'+
      fmt(G.lastDiv,1)+'/mo</b> · 🏢 💵 '+fmt(G.lastPrivDiv,1)+'/mo'+
      (G.relations[HF_PAIR]<=-60?' · <b class="down">🚫 BANNED (🤝≤−60)</b>':"")+'</p>'+
      '<div class="tabs">'+sorts.map(function(x){
        return '<button data-sort="'+x[0]+'" class="'+(sortMode===x[0]?"sel":"")+'">'+x[1]+'</button>';}).join("")+'</div>';
    h+=list.map(function(st){
      return '<button class="row" data-state="'+MX.indexOf(st)+'"><span style="font-size:18px">'+
       (st.occ?"⚔":st.border?"🚧":"🇲🇽")+'</span>'+
       '<span class="grow"><b>'+st.n+'</b> <span class="sm mut">'+st.ind.split("·")[0]+'</span><br>'+
       '<span class="sm mut">dev '+Math.round(st.dev)+' · 🧭 '+sgn(Math.round(st.ideo))+' · 🚧 '+Math.round(st.mig)+
       (st.occ?' · 🔥 '+Math.round(st.occ.unrest):"")+'</span></span>'+
       '<span class="sm" style="text-align:right">🇺🇸 <b class="gold">'+(st.occ?"⚔100%":st.share.toFixed(0)+"%")+
       '</b>'+(st.share>0.05?' <span class="mut">🏢'+st.sharePriv.toFixed(0)+'/🏛️'+st.shareGov.toFixed(0)+'</span>':"")+
       '<br>💵 ×'+st.ret.toFixed(2)+' · 🏷️ '+fmt(priceParts(st).per1,2)+'/1%</span></button>';}).join("");
  }else{
    var tot=usInvTotals();
    var ulist=US.slice().sort(function(a,b){
      return ((b.invPriv+b.invGov)-(a.invPriv+a.invGov))||(b.pop-a.pop);});
    h+='<p class="sm mut">Stock <b>'+fmt(tot.total,1)+'</b> (🏢'+fmt(tot.priv,1)+
      '/🏛️'+fmt(tot.gov,1)+') — jobs/dev/tax/margin ▲ · −0.4%/mo. '+
      '🟨 swing = best target.</p>';
    h+=ulist.map(function(st){
      var stock=st.invPriv+st.invGov;
      return '<button class="row" data-ustate="'+US.indexOf(st)+'"><span style="font-size:18px">'+
       (st.swing?"🟨":st.border?"🚧":"🇺🇸")+'</span>'+
       '<span class="grow"><b>'+st.n+'</b> <span class="sm mut">'+st.ev+' EV'+(st.swing?" · swing":"")+
       ' · '+st.ind.split("·")[0]+'</span><br><span class="sm mut">dev '+Math.round(st.dev)+
       ' · jobless '+st.unemp.toFixed(1)+'% · 👥 '+st.pop.toFixed(1)+'M</span></span>'+
       '<span class="sm" style="text-align:right">💼 <b class="gold">'+fmt(stock,1)+'</b>'+
       (stock>0.05?'<br><span class="mut">🏢'+fmt(st.invPriv,0)+'/🏛️'+fmt(st.invGov,0)+'</span>':"")+
       '</span></button>';}).join("");
  }
  openSheet("💼 Invest 🏢/🏛️",h,"invest");
  Array.prototype.forEach.call(document.querySelectorAll("[data-invtab]"),function(b){
    b.onclick=function(){investTab=b.getAttribute("data-invtab");openInvest();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"),function(b){
    b.onclick=function(){sortMode=b.getAttribute("data-sort");openInvest();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-state]"),function(b){
    b.onclick=function(){openState(MX[+b.getAttribute("data-state")]);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-ustate]"),function(b){
    b.onclick=function(){openState(US[+b.getAttribute("data-ustate")]);};});
  wirePartnerInvestList();
}

Object.assign(window, { openInvest });
