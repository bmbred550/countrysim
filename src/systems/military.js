// Military: show of force, invasion, occupation and unrest, ceasefire, 🇲🇽 incursion (AGENTS.md interactions 13, 18).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

function occupied(){return MX.filter(function(s){return s.occ&&!s.occ.integrated;});}

function controlled(){return MX.filter(function(s){return s.occ;});}

/* unrest monthly growth rate for an occupied state */
function unrestRate(s){
  var o=s.occ;if(!o)return 0;
  var r=2.4;                                            // nationalism baseline
  r+=clamp(-s.sent,0,80)*0.045;                         // hostile sentiment
  r+=Math.abs(s.ideo-HN().ideo)*0.022;                   // ideology gap
  r+=G.grievance*0.028;                                 // national grievance
  r+=o.extractHeat;                                     // recent extraction
  r-=o.garrison*1.7;                                    // garrison suppresses
  r-=o.civic*2.3;                                       // civic admin repairs
  if(o.days>180)r-=0.9;                                 // adaptation over time
  if(G.ceasefire>0)r-=1.6;
  if(usVal("civil")===0)r*=0.8; else r*=0.75;           // liberties / security-first
  r+=budgetEffects().unrestAdj;                         // 🛡️ security + 🧑‍🤝‍🧑 welfare funding
  if(o.integrated)r-=3.2;
  return r;
}

function incursionState(){return G.incursion?
  US.filter(function(x){return x.a===G.incursion.a;})[0]:null;}

function pickIncursionState(){
  var pool=US.filter(function(x){return x.border;}); // TX AZ NM CA
  var tot=pool.reduce(function(t,x){return t+x.pop;},0),roll=rnd()*tot;
  for(var i=0;i<pool.length;i++){roll-=pool[i].pop;if(roll<=0)return pool[i];}
  return pool[0];
}

function tickIncursion(){
  var inc=G.incursion,secOk=G.budget.security>=sectorMin("security");
  if(!inc){
    // 🇲🇽 opportunism: security crisis persists + poor relation / high grievance
    var days=G.sectorCrisisDays.security||0;
    var hostile=G.relations[HF_PAIR]<=-15||G.grievance>=45;
    var ripe=G.sectorCrisis.security&&hostile&&G.incursionCd<=0&&
      (days>=45||(days>=20&&G.relations[HF_PAIR]<=-40));
    if(ripe&&!pendingEvent){
      var st=pickIncursionState();
      G.incursion={a:st.a,stage:"warn",days:0,deadline:G.day+30,severity:0};
      setSpeed(0);
      pendingEvent={title:"🇲🇽⚠️ Border warning — "+st.n,
        body:"🛡️🚨 border defence loose (0% + 🛟0, "+days+"d) · 🤝 "+
          Math.round(G.relations[HF_PAIR])+" · 😠 "+Math.round(G.grievance)+
          ".<br>🇲🇽 forces massing opposite <b>"+st.n+"</b>. ~30d to act.",
        choices:[
          {label:"🛡️ Restore ≥8% + mobilise $12bn · ◆3 — avert",fn:function(){
            if(G.treasury<12||G.influence<3){toast("Need $12bn · ◆3");return false;}
            G.treasury-=12;G.influence-=3;
            G.budget.security=Math.max(G.budget.security,sectorMin("security"));
            G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-4,-100,100);G.incursion=null;G.incursionCd=180;
            news("🛡️ Mobilised "+st.n+" — 🇲🇽 backs down. Rebalance 🏛️ total.");}},
          {label:"🤝 Negotiate ◆4 · $8bn concessions — avert",fn:function(){
            if(G.treasury<8||G.influence<4){toast("Need $8bn · ◆4");return false;}
            G.treasury-=8;G.influence-=4;G.cumAid+=8;G.cumMexGain+=8;
            G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(6),-100,100);
            G.grievance=clamp(G.grievance-12,0,100);
            G.incursion=null;G.incursionCd=180;
            news("🤝 Concessions accepted — 🇲🇽 stands down. 🤝 "+Math.round(G.relations[HF_PAIR])+".");}},
          {label:"👀 Ignore — risk ⚔ incursion",fn:function(){
            news("👀 Warning ignored — 🇲🇽 watching "+st.n+". 🛡️ restore ≥8% to avert.");}}]};
      showEvent();
    }
    return;
  }
  inc.days++;
  var st=incursionState();
  if(inc.stage==="warn"){
    if(secOk&&sectorReserve("security")>8){
      news("🛡️ Border re-manned — 🇲🇽 stands down from "+st.n+".");
      G.incursion=null;G.incursionCd=180;return;
    }
    if(G.day>=inc.deadline&&!pendingEvent){
      inc.stage="contested";inc.severity=45+rnd()*20;inc.days=0;
      st.dev=clamp(st.dev-6,5,97);
      G.approval=clamp(G.approval-6,2,96);
      G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-10,-100,100);
      G.scandalHeat=clamp(G.scandalHeat+8,0,60);
      setSpeed(0);
      pendingEvent={title:"🇲🇽⚔ Incursion — "+st.n+" contested!",
        body:"🇲🇽 forces cross into <b>"+st.n+"</b> (severity "+
          Math.round(inc.severity)+"). 🏙️ dev▼ 👍−6 🚧 chaos▲.<br>"+
          "🛡️ ≥8% first, then mobilise — or negotiate withdrawal.",
        choices:[
          {label:"🛡️ Mobilise $14bn · ◆3 (needs 🛡️ ≥8%)",fn:function(){
            return incursionAction("mobilise");}},
          {label:"🤝 Negotiate ◆4 · $10bn — withdrawal",fn:function(){
            return incursionAction("negotiate");}},
          {label:"👀 Ignore — worsens",fn:function(){
            if(G.incursion){G.incursion.severity=clamp(G.incursion.severity+15,0,100);
              G.approval=clamp(G.approval-3,2,96);}
            news("👀 "+st.n+" left contested — severity ▲.");}}]};
      showEvent();
    }
    return;
  }
  // contested: retake progress when funded, worsen when not
  if(secOk)inc.severity-=(11+sectorReserve("security")*0.12)/30;
  else inc.severity+=7/30;
  if(inc.severity>=100){
    inc.severity=70;st.dev=clamp(st.dev-8,5,97);
    G.approval=clamp(G.approval-6,2,96);
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-8,-100,100);
    G.grievance=clamp(G.grievance+8,0,100);
    news("🇲🇽⚔ "+st.n+" chaos — dev▼▼ 👍▼. 🛡️ fund + mobilise / 🤝 negotiate.");
  }else if(inc.severity<=0){
    news("🛡️ "+st.n+" retaken — 🇲🇽 out. 👍▲");
    G.approval=clamp(G.approval+3,2,96);
    G.incursion=null;G.incursionCd=180;
  }
}

function incursionAction(kind){
  var inc=G.incursion;if(!inc)return false;
  var st=incursionState(),min=sectorMin("security");
  if(kind==="mobilise"){
    if(G.budget.security<min){toast("🛡️ Restore ≥"+min+"% first (🏛️ Budget)");return false;}
    if(G.treasury<14||G.influence<3){toast("Need $14bn · ◆3");return false;}
    G.treasury-=14;G.influence-=3;
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-6,-100,100);
    inc.severity-=48;
    if(inc.severity<=0){G.incursion=null;G.incursionCd=180;
      G.approval=clamp(G.approval+3,2,96);
      news("🛡️ Mobilised — "+st.n+" retaken, 🇲🇽 out.");}
    else news("🛡️ Mobilised "+st.n+" — severity "+Math.round(inc.severity)+". Keep 🛡️ ≥"+min+"%.");
  }else if(kind==="negotiate"){
    if(G.treasury<10||G.influence<4){toast("Need $10bn · ◆4");return false;}
    G.treasury-=10;G.influence-=4;G.cumAid+=10;G.cumMexGain+=10;
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(8),-100,100);
    G.grievance=clamp(G.grievance-15,0,100);
    G.approval=clamp(G.approval-2,2,96);
    G.incursion=null;G.incursionCd=180;
    news("🤝 Negotiated withdrawal from "+st.n+". 🤝 "+Math.round(G.relations[HF_PAIR])+".");
  }
  G.immigration=immigrationCalc().flow;renderAll();
  return true;
}

function revolt(s){
  s.occ=null;s.sent=-70;setShareTotal(s,Math.max(0,s.share-10));G.scandalHeat=clamp(G.scandalHeat+10,0,60);
  G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-10,-100,100);G.approval=clamp(G.approval-5,2,96);
  G.grievance=clamp(G.grievance+10,0,100);
  setSpeed(0);
  pendingEvent={title:"🔥 Revolt in "+s.n,
    body:"🔥 100 — <b>"+s.n+"</b> occupation collapses, 🇺🇸 withdraws. 🤝▼ 👍▼. Hold = 🪖+🏛️ civic; ⛏️ alone → revolt.",
    choices:[{label:"↩️ Withdraw",fn:function(){news("🔥 Revolt: 🇺🇸 out of "+s.n+".");}}]};
  showEvent();
}


/* ---- military ---- */
function doForce(kind){
  if(kind==="force"){
    if(G.cooldowns.force>0||G.influence<2||G.treasury<5){toast("⏳ Not now");return;}
    G.influence-=2;G.treasury-=5;G.cooldowns.force=120;G.militarise=90;
    G.approval=clamp(G.approval+3*(1-0.6*crisisScale("security")),2,96);
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-6,-100,100);
    news("🪖 Show of force. 👍 base▲, 🇲🇽 alarmed. 🏷️+6% 90d.");
  }else{
    if(G.cooldowns.borderMil>0||G.influence<3||G.treasury<8){toast("⏳ Not now");return;}
    G.influence-=3;G.treasury-=8;G.cooldowns.borderMil=180;G.borderMil=90;
    G.approval=clamp(G.approval+2,2,96);G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-8,-100,100);
    news("🧱 Border mil.: 🚧−10 90d. 🤝▼.");
  }
  G.immigration=immigrationCalc().flow;renderAll();openDiplomacy();
}

function invasionCost(s){
  var coastal=/🌊|🏖️|⚓|🏝️/.test(s.geo);
  var dist=s.border?1:coastal?1.15:1.35;
  var secMul=budgetEffects().invasionMul;
  return{usd:Math.round((16+s.pop*2.1+s.dev*0.22)*dist*secMul),inf:6,dist:dist,secMul:secMul};
}

function invade(s){
  if(s.occ){toast("⚔ Already 🇺🇸");return;}
  if(inTruce()){toast("🕊️ Truce until "+durStr(G.warTruce-G.day));return;}
  var c=invasionCost(s);
  if(G.treasury<c.usd||G.influence<c.inf){toast("Need "+fmt(c.usd)+" · ◆"+c.inf);return;}
  G.treasury-=c.usd;G.influence-=c.inf;
  var shock=G.stance.id==="market"?-5:G.stance.id==="balanced"?-9:-14;
  G.approval=clamp(G.approval+shock,2,96);
  G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-42,-100,100);
  G.grievance=clamp(G.grievance+35,0,100);
  G.tradeDeal=0;G.disruption=60;G.scandalHeat=clamp(G.scandalHeat+12,0,60);
  s.occ={unrest:clamp(34+Math.abs(s.ideo-HN().ideo)*0.18-s.sent*0.15,22,68),
    garrison:1,civic:0,extractHeat:0,days:0,integrated:false};
  s.sent=clamp(s.sent-34,-90,90);
  news("⚔ Occupy "+s.n+" ("+fmt(c.usd)+" · ◆"+c.inf+"). 🤝 → "+Math.round(G.relations[HF_PAIR])+
    (G.relations[HF_PAIR]<=-60?" — 🚫 BANNED":"")+". 🔥 "+Math.round(s.occ.unrest)+".");
  hint("⚔ "+s.n+": 🪖+🏛️ civic hold 🔥▼; ⛏️ → revolt.");
  var newWar=startWar(s); // ⚔ war panel: src/systems/war.js, src/ui/war.js
  G.immigration=immigrationCalc().flow;renderAll();
  if(newWar){setSpeed(0);openWar();}else openState(s);
}

function occAction(s,kind){
  var o=s.occ;if(!o)return;
  if(kind==="gar+"||kind==="gar-"){o.garrison=clamp(o.garrison+(kind==="gar+"?1:-1),0,3);}
  else if(kind==="civ+"||kind==="civ-"){o.civic=clamp(o.civic+(kind==="civ+"?1:-1),0,3);}
  else if(kind==="extract"){
    if(s.extractCd>0){toast("⛏️ ⏳ "+durStr(s.extractCd));return;}
    var gain=s.out*0.35;G.treasury+=gain;s.extractCd=90;o.extractHeat+=2.6;
    o.unrest=clamp(o.unrest+11,0,100);G.grievance=clamp(G.grievance+8,0,100);G.scandalHeat=clamp(G.scandalHeat+3,0,60);
    news("⛏️ Extract "+s.n+": +"+fmt(gain,1)+". 🔥/😠▲▲.");
  }
  else if(kind==="withdraw"){
    s.occ=null;s.sent=clamp(s.sent+16,-90,90);
    G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(9),-100,100);G.grievance=clamp(G.grievance-12,0,100);
    news("🕊️ "+s.n+" handed back. 🤝▲ ("+Math.round(G.relations[HF_PAIR])+").");
  }
  else if(kind==="integrate"){
    var odds=integrationOdds(s);
    if(G.influence<6){toast("Need ◆6");return;}
    G.influence-=6;
    if(rnd()*100<odds){o.integrated=true;o.unrest=Math.round(o.unrest*0.45);
      G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-5,-100,100);
      news("🗳️ Integration "+s.n+" PASSES ("+odds+"%). 🇺🇸 territory, 🔥▼▼.");}
    else{o.unrest=clamp(o.unrest+24,0,100);
      news("🗳️ Integration "+s.n+" FAILS ("+odds+"%). 🔥 → "+Math.round(o.unrest)+"!");}
  }
  G.immigration=immigrationCalc().flow;renderAll();openState(s);
}

function integrationOdds(s){
  var o=s.occ;if(!o)return 0;
  return Math.round(clamp(72-o.unrest*0.9-Math.abs(s.ideo-HN().ideo)*0.45+s.sent*0.25+o.civic*6+(o.recognised?15:0),5,92));
}

function doCeasefire(){
  if(G.cooldowns.ceasefire>0||G.influence<4||G.treasury<10){toast("⏳ Not now");return;}
  G.influence-=4;G.treasury-=10;G.cooldowns.ceasefire=240;G.ceasefire=90;
  G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(12),-100,100);G.grievance=clamp(G.grievance-15,0,100);
  news("🕊️ Ceasefire: 🤝▲ "+Math.round(G.relations[HF_PAIR])+", 🔥 growth▼ 90d."+
    (occupied().length?" 🇲🇽 wants withdrawal.":""));
  renderAll();openDiplomacy();
}

Object.assign(window, { occupied, controlled, unrestRate, incursionState, pickIncursionState, tickIncursion, incursionAction, revolt, doForce, invasionCost, invade, occAction, integrationOdds, doCeasefire });
