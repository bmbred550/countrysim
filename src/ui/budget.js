// Budget screen: sector cards, energy toggle, impact lines.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

// "12% (8 + 🏛️4)": a sector minimum, with the part that laws in force add or remove. Shared by every
// country's budget screen.
function minLabelHTML(base,law,icon){
  if(!law)return base+'%';
  return (base+law)+'% <span class="sm mut">('+base+(law>0?' + ':' − ')+(icon||'🏛️')+Math.abs(law)+')</span>';}
function budMinLabel(c){return minLabelHTML(c.min,sectorMin(c.id)-c.min);}

// 🏫🛠️🎓 the three education levels: stock (0–100) and share of the Education budget.
function eduStocksHTML(){
  var e=ensureEdu();
  return EDU_LEVELS.map(function(l){
    return '<span title="'+l.name+': stock '+Math.round(e[l.id])+'/100, '+e.split[l.id]+
      '% of Education, arrives after ~'+Math.round(l.lag/12)+'y">'+l.icon+Math.round(e[l.id])+
      '<small>·'+e.split[l.id]+'%</small></span>';}).join(" ");
}

function sectorImpactLine(c,be){
  var r=be.roots[c.id];
  if(c.id==="debt")return "💳 int. <b>"+fmt(G.debt*0.0022*be.interestMul*fedInterestMul(),1)+"/mo</b> (🏦 "+G.econ.fed.toFixed(2)+"% · "+
    sgn((be.interestMul-1)*100,0)+"%) · repay <b>"+fmt(40*G.budget.debt/100*be.debtPayMul,1)+
    "/mo</b> · 💳 "+fmt(G.debt)+" · 👍—";
  if(c.id==="infra")return "📈 <b class=\""+(be.revInfra>=0?"up":"down")+"\">"+sgn(be.revInfra,1)+
    " $bn/mo</b> · 👍 target <b>"+sgn(be.apprInfra,1)+"</b> · 🇲🇽 dev ×"+be.devMul.toFixed(2);
  if(c.id==="education")return "🎓 cap. <b>"+Math.round(G.humanCap)+"</b> → <b>"+
    Math.round(be.hcTarget)+"</b> slow · "+eduStocksHTML()+" · 📈 <b>"+sgn(be.revEdu,1)+"</b> · 🕵 ⚠️ "+
    sgn(be.exposureAdj,1)+"pts · 👍 "+sgn(be.apprEdu,1);
  if(c.id==="social")return "👍 target <b class=\""+(be.apprSocial>=0?"up":"down")+"\">"+
    sgn(be.apprSocial,1)+"</b> · 🔥 "+sgn(-(r.root-1)*0.7,2)+"/mo ⚔";
  if(c.id==="security")return "🚧 immigration <b class=\""+(be.immSecurity<=0?"up":"down")+"\">"+
    sgn(be.immSecurity,0)+"</b> · ⚔ cost ×"+be.invasionMul.toFixed(2)+
    " · 🕵 ⚠️ "+sgn(-(r.root-1)*4,1)+" · 🔥 "+sgn(-(r.root-1)*0.9,2)+"/mo";
  return (G.greenDev?"🌱 green":"⛏️ conventional")+
    " · stock <b>"+Math.round(G.greenStock)+"/100</b> · 🔌 <b>"+Math.round(be.independence)+
    "%</b> · pollution <b>"+be.pollution.toFixed(1)+"</b><br>📈 <b class=\""+(be.revEnergy>=0?"up":"down")+
    "\">"+sgn(be.revEnergy,1)+" $bn/mo</b> · 👍 target <b>"+sgn(be.apprEnergy,1)+"</b> · 🔥 "+
    sgn(G.greenDev?-G.greenStock*0.004:be.pollution*0.14,2)+"/mo"+
    (G.greenDev&&G.greenStock<45?" · ⏳ transition cost":"");
}

function energyToggleHTML(){
  var c=catById("energy");
  var effOn=sectorEff(c,null,null,true),effOff=sectorEff(c,null,null,false);
  function reason(e){return (e.aligned.length?"✓ "+e.aligned.join(" + "):"")+
    (e.aligned.length&&e.clashing.length?" · ":"")+(e.clashing.length?"✗ "+e.clashing.join(" + "):"");}
  return '<div class="toggleRow" role="group" aria-label="Develop green industry?">'+
    '<button data-green="on" class="'+(G.greenDev?"on":"")+'" aria-pressed="'+G.greenDev+'">🌱 Green: '+
      (G.greenDev?"ON":"OFF")+'<br><span class="sm">×'+effOn.mult.toFixed(2)+' · '+reason(effOn)+'</span></button>'+
    '<button data-green="off" class="'+(!G.greenDev?"offsel":"")+'" aria-pressed="'+(!G.greenDev)+'">⛏️ Conventional: '+
      (!G.greenDev?"ON":"OFF")+'<br><span class="sm">×'+effOff.mult.toFixed(2)+' · '+reason(effOff)+'</span></button></div>'+
    '<div class="whyline">⚡ % = scale · toggle = direction. 🌱 ON: cost + fossil jobs▼ first, '+
    'then jobs/innovation/🔌▲, pollution/🔥▼ as stock ('+Math.round(G.greenStock)+
    '/100) builds. ⛏️ OFF: cheap ⚡/jobs, 📈 fast, pollution/🔥▲. '+
    'Flip = momentum lost; stock moves slowly.</div>';
}

var budFold={}; // which Budget detail folds are open (UI only)
function openBudget(){
  var total=BUDGET_CATS.reduce(function(t,c){return t+G.budget[c.id];},0)+(G.budget.reserve||0);
  var be=budgetEffects();
  var crises=crisisSectors(),warns=warnSectors();
  var info='<p class="sm mut" style="line-height:1.65">$40bn/mo by sector % + <b>🏦 idle %</b> '+
    '→ fund for 🏛️ deals (or 🧾/💳 in preview). '+
    'Impact × <b>⚖️ alignment</b> (×0.75–1.35) · √ diminishing.<br>'+
    'Each sector: <b>min%</b> floor + <b>🛟 reserve</b> (≠ 🏦 fund). '+
    'Below min → ⚠️ 🛟 drains, effect ▼▼ · <b>0% + 🛟0 = 🚨 crisis</b> '+
    'until ≥min, then damage decays.</p>';
  var alerts=(crises.length?'<div class="diagram" style="border-color:#c9554a">🚨 <b>'+
      crises.map(function(c){return c.icon+" "+c.name;}).join(" · ")+
      '</b><br>'+crises.map(function(c){return c.crisisFx+" · restore ≥"+sectorMin(c.id)+"%";}).join("<br>")+'</div>'
     :warns.length?'<div class="diagram">⚠️ <b>'+
      warns.map(function(c){var st=sectorStatus(c.id);
        return c.icon+" "+st.pct+"% &lt; min "+sectorMin(c.id)+"% · 🛟 "+Math.round(st.reserve)+
        " (~"+Math.max(1,Math.round(st.monthsToEmpty))+"mo)";}).join(" · ")+'</b></div>':"");
  info+='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>💰 NET/MO</small><b class="'+(G.lastNet>=0?"up":"down")+'">'+sgn(G.lastNet,1)+
      ' $bn</b> · 💵 '+fmt(G.lastDiv,1)+' · ⚔ '+fmt(G.lastExtract,1)+'</div>'+
    '<div><small>💳/INT.</small>'+fmt(G.debt)+' · '+fmt(G.debt*0.0022*be.interestMul*fedInterestMul(),1)+'/mo · 🏦 '+G.econ.fed.toFixed(2)+'%</div>'+
    '<div><small>🎓 CAP.</small>'+Math.round(G.humanCap)+' → '+Math.round(be.hcTarget)+' · '+eduStocksHTML()+'</div>'+
    '<div><small>🏦 RESERVE</small><b class="gold">'+fmt(G.reserveFund,1)+'</b> · +'+
      fmt(reserveInflow(),1)+'/mo · '+G.budget.reserve+'% idle · cap $150bn</div>'+
    '<div><small>🏢 CAP.</small>'+fmt(G.privCap,1)+' · 😊'+Math.round(G.privConf)+
      ' · ×'+privEff().toFixed(2)+' · ◆, no 🧾</div>'+
    '<div><small>🧾 STRAIN/ROOM</small>'+(G.budgetStrain>0.05?
      '<b class="down">'+fmt(G.budgetStrain,1)+'</b> · sectors ×'+strainMul().toFixed(2):
      '—')+' · room '+fmt(budgetRoom(),1)+'</div>'+
    '<div><small>💳 INV. DEBT</small>'+(G.invDebt>0.05?
      '<b>'+fmt(G.invDebt,1)+'</b> · int. '+fmt(invDebtInterest(),2)+
      '/mo · fee '+debtFeePct().toFixed(1)+'%':'— · fee '+debtFeePct().toFixed(1)+'%')+'</div>'+
    '<div><small>🇲🇽 INV. ×</small>×'+mxInvestEff().toFixed(2)+
      ' <span class="sm mut">🇲🇽 '+(FN().values.trade===0?"📦 Free Trade":"🧾 Protectionism")+
      ' + '+(FN().values.econ===0?"🏪 Market":"🏛️ State-led")+' → dev speed</span></div></div>';
  // Midnight Atlas board, "04 Budget": a header band, then one medallion row per sector (name, %, track,
  // −/+ taps of 1%); each sector's detail and the budget-wide figures fold away.
  var h='<div class="ma-budhead"><div><div class="ma-budtitle">National Budget</div><div class="sm">Year '+(1+Math.floor(G.month/12))+
    ' · $40bn/mo</div></div><div class="ma-budtotal"><b class="'+(total===100?"":"down")+'">'+total+'%</b><span class="sm">Total allocation</span></div></div>'+alerts;
  h+=BUDGET_CATS.map(function(c){
    var e=be.roots[c.id].eff, m=e.mult, st=sectorStatus(c.id);
    var cls=m>=1.08?"good":m<=0.92?"bad":"mid";
    var reason=(e.aligned.length?'✓ '+e.aligned.join(" + "):"")+
      (e.aligned.length&&e.clashing.length?" · ":"")+
      (e.clashing.length?'✗ '+e.clashing.join(" + "):"");
    var barPct=clamp((m-0.7)/(1.4-0.7)*100,0,100), tickPct=(1-0.7)/(1.4-0.7)*100;
    var status=st.crisis?'<span class="down"><b>🚨 CRISIS</b></span>'
      :st.under?'<span class="gold"><b>⚠️ below min</b></span>'
      :st.damage>1?'<span class="gold"><b>🛟 recovering</b></span>'
      :'<span class="up"><b>✅</b></span>';
    var scaleMax=35, pctW=clamp(st.pct/scaleMax*100,0,100), minW=sectorMin(c.id)/scaleMax*100;
    var resColor=st.reserve<=10?"var(--down)":st.reserve<=30?"var(--gold)":"var(--up)";
    var resLine=st.crisis?'🚨 🛟 empty — restore ≥'+sectorMin(c.id)+'%'
      :st.under?'⚠️ 🛟 draining ▼ ~'+Math.max(1,Math.round(st.monthsToEmpty))+'mo to empty'
      :'🛟 building ▲ +'+st.buildPerMo.toFixed(1)+'/mo';
    var trackPct=clamp(st.pct/scaleMax*100,0,100);
    return '<div class="sector ma-budrow'+(st.crisis?" crisis":st.under?" warn":"")+
     '"><div class="shead">'+medalHTML(c.id,c.icon)+'<b>'+c.name+'</b> '+status+
     '<span class="effpill '+cls+'" title="Value-alignment efficiency">×'+m.toFixed(2)+'</span></div>'+
     '<div class="stepper"><span class="grow"><span class="ma-track" aria-hidden="true"><i style="width:'+trackPct.toFixed(1)+'%"></i><span class="knob" style="left:'+trackPct.toFixed(1)+'%"></span>'+
       '<span class="mintick" style="left:'+minW.toFixed(1)+'%"></span></span><span class="sm mut">= '+fmt(40*G.budget[c.id]/100,1)+'/mo · min '+budMinLabel(c)+'</span></span>'+
     '<button data-bud="'+c.id+':-1" aria-label="Decrease '+c.name+' by 1 percent">−</button>'+
     '<span class="val">'+G.budget[c.id]+'%</span>'+
     '<button data-bud="'+c.id+':1" aria-label="Increase '+c.name+' by 1 percent">+</button></div>'+
     (c.id==="energy"?energyToggleHTML():"")+
     (c.id==="education"?'<div class="btnrow"><button id="goEdu" aria-label="Open the Education screen">🏫 🛠️ 🎓 Education ›</button></div>':"")+
     '<details class="ma-fold" data-fold="'+c.id+'"'+(budFold[c.id]?" open":"")+'><summary>Details</summary>'+
     '<div class="whyline">'+reason+' · ○ base '+c.base+'% · <b>min '+budMinLabel(c)+'</b></div>'+
     '<div class="effbar"><i style="width:'+barPct.toFixed(0)+'%;background:'+
       (cls==="good"?"var(--up)":cls==="bad"?"var(--down)":"var(--gold)")+'"></i>'+
       '<span class="tick1" style="left:'+tickPct.toFixed(0)+'%"></span></div>'+
     '<div class="impact">'+c.fx+'<br>'+sectorImpactLine(c,be)+'</div>'+
     (st.crisis||st.damage>1?'<div class="impact"><b class="'+(st.crisis?"down":"gold")+'">'+
       c.crisisFx+'</b>'+(st.damage>1?' · damage '+Math.round(st.damage)+
       (st.crisis?" ▲":" ▼ recovering"):"")+'</div>':"")+
     '<div class="minbar" aria-label="'+c.name+' '+st.pct+' percent, minimum '+sectorMin(c.id)+' percent">'+
       '<i style="width:'+pctW.toFixed(1)+'%;background:'+
       (st.crisis?"var(--down)":st.under?"var(--gold)":"var(--teal)")+'"></i>'+
       '<span class="mintick" style="left:'+minW.toFixed(1)+'%"></span></div>'+
     '<div class="barlbl"><span><b>'+st.pct+'%</b> vs min <b>'+sectorMin(c.id)+'%</b> ┃</span><span>'+
       (st.under?'<b class="gold">⚠️ '+(sectorMin(c.id)-st.pct)+'% short</b>':'✅ ≥min')+'</span></div>'+
     '<div class="resbar" aria-label="'+c.name+' sector reserve '+Math.round(st.reserve)+' of 100">'+
       '<i style="width:'+clamp(st.reserve,0,100).toFixed(1)+'%;background:'+resColor+'"></i></div>'+
     '<div class="barlbl"><span>🛟 <b>'+Math.round(st.reserve)+'</b>/100</span><span>'+resLine+'</span></div>'+
     '<div class="sm mut">eff. share '+effShare(c.id).toFixed(1)+'</div></details></div>';}).join("");
  h+='<div class="sector" style="border-color:var(--gold-deep)"><div class="shead"><b>🏦 Investment Reserve (idle fund)</b>'+
   '<span class="effpill mid">'+fmt(G.reserveFund,1)+'</span></div>'+
   '<div class="whyline">Idle % → fund daily; min 0% (exempt). ≠ 🛟 sector reserve. '+
   '🏛️ draws it, no strain. Alt: 🧾 strain / 💳 debt+int.</div>'+
   '<div class="impact">+<b class="up">'+fmt(reserveInflow(),1)+'/mo</b> at '+G.budget.reserve+
   '% · <b>'+fmt(G.reserveFund,1)+'</b>/$150bn · 🏛️ total '+fmt(G.cumGovInv,1)+
   ' · 🏢 total '+fmt(G.cumPrivInv,1)+'</div>'+
   '<div class="stepper"><span class="grow"><b>'+G.budget.reserve+'%</b> '+
   '<span class="sm mut">= '+fmt(40*G.budget.reserve/100,1)+'/mo → fund</span></span>'+
   '<button data-bud="reserve:-1" aria-label="Decrease Investment Reserve by 1 percent">−</button>'+
   '<span class="val">'+G.budget.reserve+'%</span>'+
   '<button data-bud="reserve:1" aria-label="Increase Investment Reserve by 1 percent">+</button></div></div>';
  h+='<details class="ma-fold" data-fold="_info"'+(budFold._info?" open":"")+'><summary>Budget figures &amp; rules</summary>'+info+'</details>';
  h+='<p>Total <b class="'+(total===100?"up":"down")+'">'+total+'%</b> '+
     (total!==100?"— aim 100% (±1%/tap)":"✅")+'</p>'+
     '<div class="diagram">⚖️ → 💰: '+
     (usVal("trade")===1?"🧾 +$1.2bn/mo":"📦 💵+5%")+
     ' · '+(usVal("imm")===0?"🚪 +$0.6bn/mo, 🚧+8":"🧱 🚧−8")+
     '<br>💡 % → ✓ sectors, or reform ⚖️ first.</div>'+
     '<div class="btnrow"><button id="goValues2">⚖️ Values</button></div>';
  openSheet("🏛️ Budget",h,"budget");
  Array.prototype.forEach.call(document.querySelectorAll("details[data-fold]"),function(d){
    d.ontoggle=function(){budFold[d.getAttribute("data-fold")]=d.open;};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-bud]"),function(b){
    b.onclick=function(){var q=b.getAttribute("data-bud").split(":");
      var before=G.budget[q[0]];
      G.budget[q[0]]=clamp(G.budget[q[0]]+(+q[1]),0,q[0]==="reserve"?40:70);
      if(q[0]!=="reserve"){var c=catById(q[0]);
        if(G.budget[q[0]]===0&&before>0)toast("🚨 "+c.icon+" 0% — 🛟 "+Math.round(sectorReserve(c.id))+" draining to crisis!");
        else if(before>=sectorMin(c.id)&&G.budget[q[0]]<sectorMin(c.id))toast("⚠️ "+c.icon+" below min "+sectorMin(c.id)+"% — 🛟 draining");
        else if(before<sectorMin(c.id)&&G.budget[q[0]]>=sectorMin(c.id))toast("✅ "+c.icon+" ≥min "+sectorMin(c.id)+"% — 🛟 rebuilding");}
      G.immigration=immigrationCalc().flow;renderAll();openBudget();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-green]"),function(b){
    b.onclick=function(){setGreenDev(b.getAttribute("data-green")==="on");};});
  var ge=document.getElementById("goEdu");if(ge)ge.onclick=function(){openScreen("education");};
  var gv=document.getElementById("goValues2");
  if(gv)gv.onclick=function(){dossierCountry=HOME;dossierTab="values";valuesCountry=HOME;openDossier();};
}

// Shared Midnight Atlas budget pieces for the China and Taiwan sheets (same look as the US sheet above).
function maBudHead(sub,big,small,bad){
  return '<div class="ma-budhead"><div><div class="ma-budtitle">National Budget</div><div class="sm">'+sub+'</div></div>'+
    '<div class="ma-budtotal"><b class="'+(bad?"down":"")+'">'+big+'</b><span class="sm">'+small+'</span></div></div>';
}
function maTrack(pct,min){
  var w=clamp(pct/35*100,0,100),m=clamp(min/35*100,0,100);
  return '<span class="ma-track" aria-hidden="true"><i style="width:'+w.toFixed(1)+'%"></i><span class="knob" style="left:'+w.toFixed(1)+'%"></span>'+
    '<span class="mintick" style="left:'+m.toFixed(1)+'%"></span></span>';
}
function maFold(key,inner){return '<details class="ma-fold" data-fold="'+key+'"'+(budFold[key]?" open":"")+'><summary>Details</summary>'+inner+'</details>';}
function wireMaFolds(){Array.prototype.forEach.call(document.querySelectorAll("details[data-fold]"),function(d){
  d.ontoggle=function(){budFold[d.getAttribute("data-fold")]=d.open;};});}

Object.assign(window, { minLabelHTML, budMinLabel, maBudHead, maTrack, maFold, wireMaFolds, eduStocksHTML, sectorImpactLine, energyToggleHTML, openBudget });
