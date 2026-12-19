// State sheet: one US or Mexican state, with investment channels and previews.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.


/* ===== investment channel UI (🏢 private vs 🏛️ government, preview first) ===== */
function channelCardsHTML(s){
  var isMX=s.country===FOREIGN,tiers=[INVEST_STEP]; // one $5bn step (src/systems/investment.js)
  function btns(channel){
    return '<div class="amt">'+tiers.map(function(a){
      var pv=investPreview(s,channel,a);
      var gain=isMX?"+"+pv.gain.toFixed(1)+"pts":"+"+fmt(pv.gain,0);
      var cost=channel==="priv"?"◆"+pv.costInf+" · cap "+fmt(a,0):"🧾/🏦/💳";
      return '<button data-invchan="'+channel+':'+a+'" '+(pv.ok?"":"disabled")+'>'+fmt(a)+
        '<br><span class="sm">'+gain+' · '+cost+'</span></button>';}).join("")+'</div>';
  }
  var privPv=investPreview(s,"priv",tiers[0]);
  var h='<div class="chan priv"><h4>🏢 Private</h4>'+
    '<div class="why">Steer private capital — <b>no 🧾/🏦/💳</b>. Cost ◆ + 🏢 cap.'+
    '<br>Cap <b>'+fmt(G.privCap,1)+'</b>/'+fmt(privCapMax(),0)+' · 😊<b>'+Math.round(G.privConf)+
    '</b> → <b>×'+privEff().toFixed(2)+'</b> · +~'+
    fmt(2.2+G.privConf/22,1)+'/mo'+
    '<br>Returns → private econ. (jobs/tax/👍); 💰 keeps 25%. '+
    'Pull ×0.55'+(isMX?', friction▼.':'.')+'</div>'+
    btns("priv")+(!privPv.ok?'<div class="sm down">'+privPv.reason+'</div>':"")+'</div>';
  h+='<div class="chan gov"><h4>🏛️ Government</h4>'+
    '<div class="why">State own — pull ×1.15, 💰 revenue'+
    (isMX?', 😠/friction▲':'')+'. '+
    'Source in preview: <b>🧾 budget</b> (room '+fmt(budgetRoom(),1)+
    ', squeeze), <b>🏦 reserve</b> ('+fmt(G.reserveFund,1)+', +'+
    fmt(reserveInflow(),1)+'/mo, '+G.budget.reserve+'% idle), <b>💳 debt</b> (fee '+
    debtFeePct().toFixed(1)+'%).</div>'+btns("gov")+'</div>';
  return h;
}

function investPreviewHTML(s){
  if(!pendingInvest||pendingInvest.a!==s.a||pendingInvest.country!==s.country)return"";
  var pv=investPreview(s,pendingInvest.channel,pendingInvest.amt,pendingInvest.source);
  var isMX=s.country===FOREIGN,priv=pv.channel==="priv";
  var h='<div class="card goldcard" style="margin-top:10px"><h3>'+(priv?"🏢":"🏛️")+
    ' '+fmt(pv.amt,1)+' → '+(isMX?"🇲🇽 ":"🇺🇸 ")+s.n+'</h3><div class="why">';
  if(priv)h+='Cost: <b>◆'+pv.costInf+' + '+fmt(pv.amt,1)+' 🏢 cap</b> ('+
    fmt(G.privCap,1)+' → '+fmt(Math.max(0,G.privCap-pv.amt),1)+') · ×'+pv.eff.toFixed(2)+
    '<br>🧾/🏦/💳 untouched.';
  else{
    h+='<b>Source:</b>'+["budget","reserve","debt"].map(function(src){
      var so=pv.sources[src];
      return '<button class="srcbtn'+(pv.source===src?" sel":"")+'" data-invsrc="'+src+'" '+
        (so.ok?"":"disabled")+'>'+so.line+(so.ok?"":'<br><span class="down">✗ '+so.reason+'</span>')+'</button>';
    }).join("");
  }
  if(isMX){
    h+='<br>Gain: <b class="gold">+'+pv.gain.toFixed(1)+'pts</b> '+(priv?"🏢":"🏛️")+
      ' → '+s.share.toFixed(1)+'% → <b>'+(s.share+pv.gain).toFixed(1)+'%</b> (🏢'+
      (s.sharePriv+(priv?pv.gain:0)).toFixed(1)+'/🏛️'+(s.shareGov+(priv?0:pv.gain)).toFixed(1)+')'+
      '<br>💵 ≈ <b class="up">'+fmt(pv.divMo,2)+'/mo</b> — '+
      (priv?"💰 tax "+fmt(pv.divMo*0.25,2)+"/mo, rest private (👍/tax▲)":
            "→ 💰")+
      '<br>🧭 pull '+(priv?"×0.55":"×1.15")+
      (s.border?' · 🚧 jobs → 🚧▼':"")+
      (priv?'<br>😠 friction▼: 😊/😠 ~—':
            '<br>😠 +'+(pv.gain*0.18).toFixed(1)+', 🤝 −'+
            clamp(pv.gain*0.06,0.2,1.6).toFixed(1)+', 😊▼');
  }else{
    h+='<br>Gain: <b class="gold">+'+fmt(pv.gain,1)+' stock</b> → 🏢'+
      fmt(s.invPriv+(priv?pv.gain:0),1)+'/🏛️'+fmt(s.invGov+(priv?0:pv.gain),1)+
      '<br>🏭 dev +'+(pv.gain*0.05).toFixed(1)+' · jobless −'+(pv.gain*0.008).toFixed(2)+
      ' · output▲ margin▲ (√)'+
      '<br>'+(priv?"💵 tax ≈ +"+fmt(pv.gain*0.0035,2)+"/mo + 👍▲":
                   "💵 returns ≈ +"+fmt(pv.gain*0.0055,2)+"/mo")+
      ' · −0.4%/mo'+
      '<br>🧭 pull '+(priv?"×0.55":"×1.15");
  }
  if(!pv.ok)h+='<br><b class="down">✗ '+pv.reason+'</b>';
  h+='</div><div class="btnrow"><button id="invConfirm" class="primary" '+(pv.ok?"":"disabled")+'>✅ '+
    (priv?"🏢":"🏛️")+' '+fmt(pv.amt,1)+
    (!priv&&pv.source?" ("+{budget:"🧾",reserve:"🏦",debt:"💳"}[pv.source]+")":"")+
    '</button><button id="invCancel">Cancel</button></div></div>';
  return h;
}

function openState(s){
  selected=s;
  if(pendingInvest&&(pendingInvest.a!==s.a||pendingInvest.country!==s.country))pendingInvest=null;
  var isMX=s.country===FOREIGN,pp=isMX?priceParts(s):null;
  var lean=isMX?(s.ideo>25?"🟠 market":s.ideo<-25?"🟣 statist":"⚪ centre")
    :(s.winner==="R"?"🔴 Rep 2024":"🔵 Dem 2024")+(s.swing?" · 🟨 swing":"");
  var h='<div class="kv">'+
   '<div><small>🏙️</small>'+s.cap+'</div><div><small>👥 ≈</small>'+s.pop.toFixed(1)+'M</div>'+
   '<div><small>🧭</small>'+lean+' ('+sgn(Math.round(s.ideo))+')</div>'+
   '<div><small>🏭</small>'+fmt(s.out)+'/mo · dev '+Math.round(s.dev)+'</div>'+
   '<div><small>🛠️</small>'+s.ind+'</div><div><small>⛏️</small>'+s.res+'</div>'+
   '<div><small>🗺️</small>'+s.geo+'</div>'+
   '<div><small>💼</small>jobless '+s.unemp.toFixed(1)+'%'+
     (isMX?' · 🚧 push '+Math.round(s.mig):"")+'</div>'+
   (isMX?'<div><small>🇺🇸 OWN</small><b class="gold">'+s.share.toFixed(1)+'%</b> · 🏢 '+
          s.sharePriv.toFixed(1)+'% · 🏛️ '+s.shareGov.toFixed(1)+'% · 😊 '+
          (s.sent>=0?"😊 ":"😟 ")+Math.round(s.sent)+
          splitBarHTML(s.sharePriv,s.shareGov,"Private vs government ownership split")+'</div>'+
         '<div><small>💵</small>×'+s.ret.toFixed(2)+(s.vol>=1?" · 🎢 volatile":s.vol<=0.45?" · 🛡️ stable":"")+
          (s.ind.indexOf("🏖️")>=0||s.geo.indexOf("🏖️")>=0?" · 🏖️ seasonal":"")+'</div>'
        :'<div><small>🏛️ %</small>🛣️ '+G.budget.infra+'% · 🎓 '+G.budget.education+
          '% · 🧑‍🤝‍🧑 '+G.budget.social+'% · 🛡️ '+G.budget.security+'%</div>'+
         '<div><small>👍</small>'+Math.round(G.approval)+'% · 🚧 '+(s.border?"✓":"—")+'</div>'+
         '<div><small>💼 STOCK</small>🏢 '+fmt(s.invPriv,1)+' · 🏛️ '+fmt(s.invGov,1)+
          splitBarHTML(s.invPriv,s.invGov,"Private vs government investment stock")+'</div>')+
   '</div>';
  h+='<h3 style="margin:14px 0 2px">🧭</h3>'+spectrumHTML([["📍",s.ideo],["🇺🇸",HN().ideo],["🇲🇽",mexIdeo()]])+
     '<div class="sm mut">📍 here · 🇺🇸 '+sgn(HN().ideo)+' · 🇲🇽 avg '+Math.round(mexIdeo())+'</div>';
  if(isMX&&intelOn()){
    var resist=s.sent<0?"high (😊▼ drift½)":"normal";
    var drift=s.share<10?"weak (<10%)":s.share<30?"med.":"strong (≥30%)";
    h+='<div class="card goldcard" style="margin-top:10px"><h3>🛰 Intel — '+s.n+'</h3><div class="why">'+
      'Resist: <b>'+resist+'</b> · 🧭 drift: <b>'+drift+'</b><br>'+
      '⚔ start 🔥: <b>'+(s.occ?Math.round(s.occ.unrest):Math.round(clamp(34+Math.abs(s.ideo-HN().ideo)*0.18-s.sent*0.15,22,68)))+
      '</b> · 😊 '+Math.round(s.sent)+'</div></div>';
  }
  if(isMX&&s.occ){
    var o=s.occ,rate=unrestRate(s);
    h+='<div class="card danger" style="margin-top:12px"><h3>'+(o.integrated?"🇺🇸 Integrated":"⚔ Occupied 100%")+
      '</h3>'+
      meterHTML("🔥",o.unrest,0,100,o.unrest>=65?"var(--down)":o.unrest>=40?"var(--gold)":"var(--up)",
        "<b>"+Math.round(o.unrest)+"</b>/100 · "+sgn(rate,1)+"/mo · revolt 100",80)+
      '<div class="why">'+o.days+'d · ⛏️ ≈ <b>'+fmt(s.out*0.062*(1-o.unrest/160),1)+
      '/mo</b> − upkeep '+fmt(o.garrison*0.85+o.civic*0.75,1)+'<br>'+
      '🔥: nationalism+😊+gap+😠'+
      (o.extractHeat>0.2?"+⛏️":"")+' −🪖 −🏛️'+(G.ceasefire>0?" −🕊️":"")+'</div>'+
      '<div class="stepper" style="margin-top:8px"><span class="grow"><b>🪖 Garrison</b><br><span class="sm mut">$0.85bn/mo · 🔥 −1.7/mo</span></span>'+
      '<button data-occ="gar-">−</button><span class="val">'+o.garrison+'</span><button data-occ="gar+">+</button></div>'+
      '<div class="stepper"><span class="grow"><b>🏛️ Civic / aid</b><br><span class="sm mut">$0.75bn/mo · 🔥 −2.3/mo · 🧭/😊 repair</span></span>'+
      '<button data-occ="civ-">−</button><span class="val">'+o.civic+'</span><button data-occ="civ+">+</button></div>'+
      '<div class="btnrow">'+
      (o.integrated?"":'<button data-occ="extract" '+(s.extractCd>0?"disabled":"")+'>⛏️ Extract (+'+
        fmt(s.out*0.35,1)+', 🔥+11'+(s.extractCd>0?" · ⏳ "+durStr(s.extractCd):"")+')</button>')+
      '<button data-occ="withdraw">🕊️ Hand back (🤝+9)</button></div>'+
      (!o.integrated?
        (o.unrest<30&&Math.abs(s.ideo-HN().ideo)<35?
          '<div class="btnrow"><button data-occ="integrate" class="primary">🗳️ Integrate ◆6 — '+
          integrationOdds(s)+'%</button></div><p class="sm mut">✓ 🇺🇸 territory, 🔥½ · ✗ 🔥+24</p>'
           :'<p class="sm mut">🗳️ Integrate 🔒: 🔥&lt;30 (now '+Math.round(o.unrest)+
           ') · gap&lt;35 (now '+Math.round(Math.abs(s.ideo-HN().ideo))+'). 🏛️ civic → there.</p>')
        :"")+
      '</div>';
  }
  if(isMX&&!s.occ){
    var divGovNow=s.shareGov/100*s.out*0.10*s.ret, divPrivNow=s.sharePriv/100*s.out*0.10*s.ret;
    h+='<div class="card" style="margin-top:12px"><h3>💼 Invest 🏢/🏛️</h3>';
    if(pp.banned)h+='<p class="down"><b>🚫 BANNED</b> — 🤝 '+Math.round(G.relations[HF_PAIR])+
      ' ≤ −60. Fix 🤝 first (aid/summit/🕊️/⚖️/sell).</p>';
    else{
      h+='<div class="why">🏷️/1%: <b class="gold">'+fmt(pp.per1,2)+'</b><br>'+
       '🏭 '+fmt(pp.base,2)+' × 🤝×'+pp.relM.toFixed(2)+' × 🧭×'+pp.gapM.toFixed(2)+
       ' × '+G.stance.icon+'×'+pp.stanceM.toFixed(2)+' × 📦×'+pp.valM.toFixed(2)+
       (G.spyLvl>0?' × 🕵×'+pp.spyM.toFixed(2):"")+(G.militarise>0?' × 🪖×'+pp.milM.toFixed(2):"")+'<br>'+
       '💵 now: 🏛️ <b class="up">'+fmt(divGovNow,2)+'/mo</b> →💰 · 🏢 <b class="up">'+
       fmt(divPrivNow,2)+'/mo</b> (tax '+fmt(divPrivNow*0.25,2)+') · 🇲🇽 keeps '+
       (100-s.share).toFixed(0)+'%+jobs</div>'+investPreviewHTML(s)+channelCardsHTML(s);
    }
    if(s.share>0.5){var dvp=divestPreview(s,5);
      h+='<button id="divestBtn" style="width:100%;margin-top:9px">↩️ Sell '+dvp.pts.toFixed(0)+
      'pts (🏛️ first: '+fmt(dvp.toReserve,1)+' →🏦'+
      (dvp.privCut>0.05?', 🏢 tax '+fmt(dvp.toTreasury,1):"")+') 💸▲ 🤝▲</button>';}
    h+='<p class="sm mut" style="line-height:1.6">Control (🏛️×1.15+🏢×0.55) ≥10% → 🧭→🇺🇸'+
       (s.border?' · 🚧 jobs→🚧▼':'')+
       (s.mig>70?' · 🌴 push▲: jobs cut it':'')+
       ' · 🏛️ avg&gt;12% → 😠▲ (🏢×0.55)</p></div>';
    var ic=invasionCost(s);
    h+='<div class="card danger" style="margin-top:10px"><h3>⚔/🕵</h3>'+
      '<div class="why">🕵 Covert ◆3 (lv1+): 🧭/😊→🇺🇸, ⚠️▲ · ⏳2mo'+
      (G.covertCd>0?' · ⏳ '+durStr(G.covertCd):"")+'<br>'+
      '⚔ Invade: <b>'+fmt(ic.usd)+' · ◆'+ic.inf+'</b> (×'+ic.dist.toFixed(2)+
      ') · 👍 shock · 🤝−42 · 📦 disrupted · 🔥 manage</div>'+
      '<div class="btnrow"><button id="covertBtn" '+(G.spyLvl<1||G.covertCd>0||G.influence<3?"disabled":"")+
      '>🕵 Covert ◆3</button>'+
      '<button id="invadeBtn" class="dangerbtn" '+(G.treasury<ic.usd||G.influence<ic.inf?"disabled":"")+
      '>⚔ Invade '+s.n+'</button></div></div>';
  }
  if(!isMX&&G.incursion&&G.incursion.a===s.a)h+=incursionCardHTML();
  if(!isMX){
    var dm=demMargin(s),cls=classifyMargin(dm.margin);
    var trend=dm.margin-(G.marginYearAgo[s.a]!=null?G.marginYearAgo[s.a]:dm.margin);
    var sensList=SENS_KEYS.filter(function(k){return s.sens[k]>0;})
      .sort(function(a,b){return s.sens[b]-s.sens[a];})
      .map(function(k){return SENS_LABEL[k]+" "+"★".repeat(s.sens[k]);}).join(" · ");
    var topFactors=dm.parts.slice().sort(function(a,b){return Math.abs(b[1])-Math.abs(a[1]);}).slice(0,6);
    var camp=G.stateCampaign[s.a];
    h+='<div class="card" style="margin-top:12px"><h3>🗳️ '+s.ev+' EV</h3>'+
      '<div class="why">📍 '+s.region+' · '+(s.coastal?"🌊 coastal":"⛰️ inland")+' · '+s.urban+
      (s.border?" · 🚧 border":"")+' · 👥 '+s.pop.toFixed(1)+'M<br>'+
      '🧭 2024: <b>'+(s.lean0>=0?"D+":"R+")+Math.abs(s.lean0).toFixed(1)+
      '</b> · structural: <b>'+(s.structLean>=0?"D+":"R+")+Math.abs(s.structLean).toFixed(1)+'</b><br>'+
      '🗳️ Proj.: <b class="'+(dm.margin>=0?"":"down")+'">'+(dm.margin>=0?"🔵 D+":"🔴 R+")+
      Math.abs(dm.margin).toFixed(1)+'</b> · <b>'+cls+'</b>'+(isSwingMargin(dm.margin)?' · 🟨 swing state':"")+
      ' · 1y: '+(trend>0.4?"↗ D +"+trend.toFixed(1):trend<-0.4?"↘ R "+trend.toFixed(1):"→")+
      '<br>🎯 '+sensList+
      '<br><b>Top factors:</b><br>'+topFactors.map(function(f){
        return f[0]+' <b class="'+(f[1]>=0?"up":"down")+'">'+sgn(f[1],1)+'</b>';}).join("<br>")+
      (camp?'<br>📣 here: +'+camp.boost.toFixed(1)+' (×'+camp.count+')':"")+
      '</div><div class="btnrow"><button id="stateCampBtn" '+
      (daysToElection()>180||!G.chosenPath||G.influence<2?"disabled":"")+'>📣 '+s.n+
      ' ◆2'+(daysToElection()>180?" (⏳ −180d)":!G.chosenPath?" (🗳️ pick path)":"")+
      '</button></div><p class="sm mut">🟨 swing = ◆ pays · safe = waste (√)</p></div>';
    h+='<div class="card" style="margin-top:12px"><h3>💼 Invest 🏢/🏛️</h3>'+
      '<div class="why">Stock: 🏢 <b>'+fmt(s.invPriv,1)+'</b> · 🏛️ <b>'+fmt(s.invGov,1)+
      '</b> — jobs/dev/tax/margin ▲ · −0.4%/mo</div>'+
      investPreviewHTML(s)+channelCardsHTML(s)+'</div>';
    h+='<div class="card" style="margin-top:12px"><h3>🏛️ Federal</h3>'+
      '<p class="sm mut" style="line-height:1.6">'+(s.winner==="R"?"🔴 Rep":"🔵 Dem")+
      (s.swing?" · 2024 🟨 swing — 👍 swings matter":"")+
      '. Steer: 🏛️ budget + ⚖️ values.</p>'+
      '<div class="btnrow"><button id="goBudget">🏛️ Budget</button>'+
      '<button id="goValues">⚖️ Values</button></div></div>';
  }
  openSheet((isMX?"🇲🇽 ":"🇺🇸 ")+s.n+(s.border?" 🚧":""),artheadHTML(s)+h,"state");
  Array.prototype.forEach.call(document.querySelectorAll("[data-invchan]"),function(b){
    b.onclick=function(){var q=b.getAttribute("data-invchan").split(":");
      pendingInvest={a:s.a,country:s.country,channel:q[0],amt:+q[1],source:null};openState(s);};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-invsrc]"),function(b){
    b.onclick=function(){if(pendingInvest)pendingInvest.source=b.getAttribute("data-invsrc");openState(s);};});
  var icf=document.getElementById("invConfirm");
  if(icf)icf.onclick=function(){if(pendingInvest)
    invest(s,pendingInvest.amt,pendingInvest.channel,pendingInvest.source);};
  var icc=document.getElementById("invCancel");
  if(icc)icc.onclick=function(){pendingInvest=null;openState(s);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-occ]"),function(b){
    b.onclick=function(){occAction(s,b.getAttribute("data-occ"));};});
  var dv=document.getElementById("divestBtn");if(dv)dv.onclick=function(){divest(s,5);};
  var gb=document.getElementById("goBudget");if(gb)gb.onclick=openBudget;
  var gv=document.getElementById("goValues");
  if(gv)gv.onclick=function(){dossierCountry=HOME;dossierTab="values";openDossier();};
  var cb=document.getElementById("covertBtn");if(cb)cb.onclick=function(){covertOp(s);};
  var scb=document.getElementById("stateCampBtn");if(scb)scb.onclick=function(){campaignInState(s);};
  var ib=document.getElementById("invadeBtn");if(ib)ib.onclick=function(){invade(s);};
  wireIncursionButtons(function(){openState(s);});
}

Object.assign(window, { channelCardsHTML, investPreviewHTML, openState });
