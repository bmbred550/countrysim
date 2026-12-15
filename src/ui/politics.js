// Politics screen: election map, results, path decision, end-of-game legacy.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function electionMapHTML(path){
  var proj=evProjection(path),byAbbr={};
  proj.rows.forEach(function(r){byAbbr[r.st.a]=r;});
  var tiles=US.map(function(st){
    var r=byAbbr[st.a],m=r.demMargin,a=Math.min(Math.abs(m),30);
    var hue=m>=0?212:4,light=72-a*1.15,sat=45+a*1.1;
    return '<button class="tile'+(r.swing?" swing":"")+'" data-estate="'+st.a+'" style="grid-column:'+(st.x+1)+
      ';grid-row:'+(st.y+1)+';background:linear-gradient(180deg,hsl('+hue+','+sat+'%,'+(light+7)+'%),hsl('+hue+','+sat+'%,'+light+'%));color:'+(a<7?"#16233c":"#fff")+
      '" aria-label="'+st.n+', '+st.ev+' electoral votes, projected '+(m>=0?"Democrat":"Republican")+" by "+Math.abs(m).toFixed(1)+
      '" title="'+st.n+" · "+st.ev+" EV · "+r.cls+" "+(m>=0?"D+":"R+")+Math.abs(m).toFixed(1)+'"><b>'+st.a+'</b><span>'+st.ev+' EV</span></button>';
  }).join("");
  var total=proj.candEV+proj.oppEV+proj.tossEV;
  var bar='<div class="meter" style="height:20px" aria-label="Projected electoral votes">'+
    '<i style="width:'+(proj.candEV/TOTAL_EV*100)+'%;background:'+PARTIES[proj.info.party].color+'"></i>'+
    '<span class="zone" style="left:'+((proj.candEV+proj.tossEV)/TOTAL_EV*100)+'%;right:0;background:'+
    PARTIES[otherParty(proj.info.party)].color+'55;border-left:1px dashed #fff"></span></div>';
  return '<div class="tilegrid" aria-label="US election map, electoral votes by state">'+tiles+'</div>'+
    '<div class="legend">🔵/🔴 proj. · pale=close, deep=safe · 🟨 swing ≤5 · EV ('+TOTAL_EV+', '+WIN_EV+' wins)<br>'+
    'Safe &gt;10 · Likely 5–10 · Lean 2–5 · Toss-up &lt;2</div>'+bar+
    '<p class="sm" style="line-height:1.7">'+PARTIES[proj.info.party].icon+' <b>'+proj.info.candidateName+'</b> <b>'+
    proj.candEV+' EV</b> · '+PARTIES[otherParty(proj.info.party)].icon+' opp. <b>'+proj.oppEV+
    ' EV</b> · toss-up <b>'+proj.tossEV+' EV</b> · '+WIN_EV+': '+(proj.candEV>=WIN_EV?'<b class="up">✓ lean+ states</b>':
      'need <b>'+(WIN_EV-proj.candEV)+'</b>/'+proj.tossEV+' toss-up')+
    (proj.tipping?'<br>🎯 Tipping: <b>'+proj.tipping.st.n+'</b> ('+proj.tipping.st.ev+' EV, '+
      proj.tipping.cls+' '+proj.tipping.candMargin.toFixed(1)+')':"")+'</p>';
}

function wireElectionMap(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-estate]"),function(b){
    b.onclick=function(){var st=US.filter(function(x){return x.a===b.getAttribute("data-estate");})[0];
      openState(st);};});
}

function resultsMapHTML(results){
  var tiles=US.map(function(st){
    var r=results[st.a],m=r.demMargin,a=Math.min(Math.abs(m),30);
    var hue=m>=0?212:4,light=70-a*1.15,sat=48+a*1.1;
    return '<span class="tile" style="grid-column:'+(st.x+1)+';grid-row:'+(st.y+1)+
      ';background:linear-gradient(180deg,hsl('+hue+','+sat+'%,'+(light+7)+'%),hsl('+hue+','+sat+'%,'+light+'%));color:'+
      (a<7?"#16233c":"#fff")+'" title="'+st.n+" · "+st.ev+" EV · "+(m>=0?"D+":"R+")+Math.abs(m).toFixed(1)+
      '"><b>'+st.a+'</b><span>'+st.ev+'</span></span>';
  }).join("");
  return '<div class="tilegrid" aria-label="Election results map by state">'+tiles+'</div>'+
    '<div class="legend">🔵/🔴 winner · pale=close · EV</div>';
}

function showElectionDecision(){
  setSpeed(0);
  var num=electionNumber();
  var body="🗳️ <b>"+num+"/5</b> in <b>"+daysToElection()+"d</b> (end Y"+(num*2)+
    "). No midterms. Pick path; "+
    "📣 then opens in Politics. Poll = live."+
    (num===5?"<br><b>FINAL:</b> win = 🏆, lose = 💀. 😩 fatigue max if 🏃 again.":"")+
    PATHS.map(function(path){
      var poll=pollFor(path),info=poll.info,extra="";
      if(info.defect>0){var acc=acceptanceFor(path);
        extra="<br>🔀 debuff <b>−"+info.defect+"</b> · accept ≈ <b>"+acc.score+"%</b> ("+
          acc.parts.map(function(p){return p[0]+" "+sgn(p[1],0);}).join(" · ")+")";}
      if(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay)
        extra+="<br><span class='down'>🚪 Rejected this cycle.</span>";
      return "<br><br><b>"+info.label+"</b> — poll <b>"+poll.share.toFixed(0)+"%</b> · proj. <b>"+
        poll.ev.candEV+" EV</b>+"+poll.ev.tossEV+" ("+poll.winChance+"% win)"+extra;
    }).join("");
  pendingEvent={title:"🗳️ "+num+"/5 — pick path",body:body,
    choices:PATHS.filter(function(path){
        return !(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay);})
      .map(function(path){
        var poll=pollFor(path);
        return{label:poll.info.label+" — "+poll.share.toFixed(0)+"% · "+poll.ev.candEV+" EV",
          fn:function(){return choosePath(path,true);}};})};
  showEvent();
}

function legacyHTML(){
  var parts=scoreParts(),total=totalScore();
  var grade=total>=75?"🏆 Statesman":total>=60?"🥈 Solid":total>=45?"😐 Mixed":"📉 Rough";
  return '<div class="big">'+grade+' — '+total+'/100</div><div style="margin:12px 0">'+
    parts.map(function(p){return meterHTML(p[0],p[1],0,100,
      p[1]>=60?"var(--up)":p[1]>=40?"var(--gold)":"var(--down)","<b>"+Math.round(p[1])+"</b>");}).join("")+'</div>'+
    '<p class="sm mut" style="line-height:1.8">🗳️ <b>'+G.electionsWon+'/5</b> · survived '+
    (G.day/360).toFixed(1)+'y · 🔀×'+G.defections+
    '<br>🏛️ '+G.history.map(function(h){
      return PARTIES[h.party].icon+" "+h.name+" ("+h.how+", Y"+(1+Math.floor(h.fromDay/360))+")";}).join(" → ")+
    '<br>🇲🇽 own '+weightedShare().toFixed(1)+'% · 🚧 '+borderShare().toFixed(1)+
    '% · ⚔ '+occupied().length+' · ⚖️ '+valuesNet().matches+'✓/'+valuesNet().clashes+
    '✗ · 🤝 '+Math.round(G.relation)+' · 🚧 '+Math.round(G.immigration)+
    ' · ⚡ '+(G.greenDev?"🌱 "+Math.round(G.greenStock):"⛏️ conventional")+
    ' · 💵 '+fmt(G.cumDiv,1)+' · 🎁 '+fmt(G.cumAid,1)+' · 💰 '+fmt(G.treasury)+'</p>';
}

function openPolitics(){
  ensureCandidates();
  var num=electionNumber(),dte=daysToElection(),imp=impeachmentRisk();
  var chosen=G.chosenPath||"selfOwn",poll=pollFor(chosen);
  var h='<div class="kv" style="margin-bottom:10px">'+
    '<div><small>🏛️ PRES.</small>'+PARTIES[G.party].icon+' <b>'+G.presidentName+'</b> · '+
      PARTIES[G.party].short+' · term '+G.presidentTerms+(G.presidentIsPlayer?" (you)":" (successor)")+'</div>'+
    '<div><small>🗳️ NEXT</small><b>'+num+'/5</b> in <b>'+dte+'d</b> (end Y'+(num*2)+
      ') · won '+G.electionsWon+'/5'+(num===5?' · <b class="gold">FINAL 🏆</b>':"")+'</div>'+
    '<div><small>👍 / ◆</small>'+Math.round(G.approval)+'% · ◆ +'+influenceRate().toFixed(1)+'/mo'+
      (G.defectorDebuff>0.5?' · 🔀 <b class="down">−'+G.defectorDebuff.toFixed(0)+
      '</b> (◆▼ 📣▼ 👍cap▼; ~3/yr)':"")+'</div>'+
    '<div><small>📣</small>'+(G.chosenPath?pathInfo(G.chosenPath).label+' · +'+
      G.campaignBoost.toFixed(1):"no path")+
      (dte>180?' · season in '+(dte-180)+'d':" · <b>season ✓</b>")+'</div></div>';
  h+='<div class="sect">🗳️ Poll — '+(G.chosenPath?"your path":"🏃 run")+'</div>'+
    meterHTML("🗳️ Vote %",poll.share,0,100,poll.share>=50?"var(--up)":"var(--down)",
      "<b>"+poll.share.toFixed(1)+"%</b> · win <b>"+poll.winChance+"%</b> · "+poll.info.label,50)+
    '<div class="card"><div class="why">'+poll.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+sgn(p[1],1)+'</b>';}).join("<br>")+'</div></div>';
  h+='<div class="sect">🗺️ Map 50+DC</div>'+electionMapHTML(chosen)+
    '<div class="legend">🗺️ Main map: 🔵 Dem / 🔴 Rep · pale=close, deep=safe · '+
    'EV ('+TOTAL_EV+', '+WIN_EV+' wins) · 🟨 swing ≤5 · 🇲🇽 dashed = 🚧 border · ⚔ occupied · '+
    '🇲🇽 🟣/🟠 ideology</div>';
  var swing=swingStates(chosen).slice();
  if(swingSort==="ev")swing.sort(function(a,b){return b.st.ev-a.st.ev;});
  else swing.sort(function(a,b){return Math.abs(a.candMargin)-Math.abs(b.candMargin);});
  h+='<div class="sect">🟨 Swing ('+swing.length+')</div>'+
    '<div class="tabs"><button data-swingsort="ev" class="'+(swingSort==="ev"?"sel":"")+'">EV ↓</button>'+
    '<button data-swingsort="close" class="'+(swingSort==="close"?"sel":"")+'">Closest</button></div>'+
    (swing.length?swing.map(function(r){
      var trend=r.demMargin-(G.marginYearAgo[r.st.a]!=null?G.marginYearAgo[r.st.a]:r.demMargin);
      return '<button class="row" data-estate="'+r.st.a+'"><span style="font-size:16px">'+
        (r.demMargin>=0?"🔵":"🔴")+'</span><span class="grow"><b>'+r.st.n+'</b> <span class="sm mut">'+
        r.st.region+' · '+r.cls+'</span></span><span class="sm" style="text-align:right"><b>'+r.st.ev+
        ' EV</b> · '+(r.demMargin>=0?"D+":"R+")+Math.abs(r.demMargin).toFixed(1)+' '+
        (trend>0.4?"↗ D":trend<-0.4?"↘ R":"→")+'</span></button>';}).join("")
       :'<p class="sm mut">None ≤7 — polarised. Policy can pull back.</p>');
  h+='<div class="sect">🧭 Path — '+num+'/5</div>'+
    '<p class="sm mut" style="line-height:1.65">Party switch allowed. 🔀 = big '+
    '<b>debuff</b>; other party weighs it + 👍/electability/⚖️ distance '+
    '+ years. Rejected → other path, 👍−3.</p>';
  h+=PATHS.map(function(path){
    var pp=pollFor(path),info=pp.info,acc=info.defect>0?acceptanceFor(path):null;
    var rejected=path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay;
    return '<div class="pathcard'+(G.chosenPath===path?" sel":"")+'"><b>'+info.label+'</b>'+
      '<div class="why">🗳️ <b>'+pp.share.toFixed(0)+'%</b> · proj. <b>'+pp.ev.candEV+
      ' EV</b>+'+pp.ev.tossEV+' · win <b>'+pp.winChance+'%</b>'+
      (info.cand?'<br>🎤 '+info.cand.name+' — '+info.cand.trait+', 😊'+info.cand.popularity+
        ', ⭐'+info.cand.quality+', 🏠 '+info.cand.homeRegion+'<br><span class="sm mut">⚖️ '+platformLabel(info.cand)+'</span>':"")+
      (acc?'<br>🔀 debuff <b class="down">−'+info.defect+'</b> · accept ≈ <b>'+acc.score+'%</b><br>'+
        acc.parts.map(function(p){return '<span class="sm mut">'+p[0]+' <b class="'+(p[1]>=0?"up":"down")+'">'+
          sgn(p[1],0)+'</b></span>';}).join("<br>"):"")+
      (rejected?'<br><span class="down">🚪 Rejected this cycle.</span>':"")+
      '</div><div class="btnrow"><button data-path="'+path+'" '+
      (rejected||G.chosenPath===path?"disabled":"")+' class="'+(G.chosenPath===path?"primary":"")+'">'+
      (G.chosenPath===path?"✅ Chosen":"Choose")+'</button></div></div>';
  }).join("");
  h+='<div class="sect">📣 Campaign</div><div class="cards">'+CAMPAIGN_ACTIONS.map(function(a){
      var cd=G.campaignCds[a.id],ok=G.chosenPath&&dte<=180&&cd===0&&a.can();
      var gain=1.1/(1+G.campaignCounts[a.id]*0.55)*(1-Math.min(0.5,G.defectorDebuff*0.02));
      return '<div class="card"><h3>'+a.icon+' '+a.name+'</h3><div class="sm mut" style="line-height:1.6">'+
        a.cost+' · poll ≈ +'+gain.toFixed(1)+' (√'+
        (G.defectorDebuff>0.5?", 🔀▼":"")+') · ⏳1mo'+(cd>0?' · ⏳ '+durStr(cd):"")+
        (!G.chosenPath?'<br>🗳️ pick path':dte>180?'<br>Season −180d':"")+'</div>'+
        '<button data-campaign="'+a.id+'" '+(ok?"":"disabled")+' style="width:100%;margin-top:8px">'+
        a.icon+' ▶</button></div>';}).join("")+'</div>';
  var hElec=h;h=""; // ⚠️ Impeach tab collects below
  h+='<div class="sect">🏛️⚠️ Impeach</div>'+
    meterHTML("🏛️ Risk",imp.risk,0,100,imp.risk>=65?"var(--down)":imp.risk>=40?"var(--gold)":"var(--up)",
      "<b>"+Math.round(imp.risk)+"</b>/100 · warn 65 · vote 85",65)+
    '<div class="card"><div class="why">'+imp.parts.map(function(p){
      return p[0]+' <b class="'+(p[1]<=0?"up":"down")+'">'+sgn(p[1],0)+'</b>';}).join("<br>")+
      '<br><span class="sm mut">Cure: 👍▲ 📰/🔥▼ 💳 stable. '+
      'Whip = fading 🛡️ (√).</span></div>'+
      '<div class="btnrow"><button id="whipBtn" '+(G.whipCd>0||G.influence<4?"disabled":"")+'>🏛️ Whip ◆4 · ⏳2mo'+
      (G.whipCd>0?' · ⏳ '+durStr(G.whipCd):"")+'</button></div></div>';
  var hImp=h;h=hElec; // back to the 🗳️ Election tab
  h+='<div class="sect">🎤 Candidates</div><div class="cards">'+["D","R"].map(function(pid){
      var c=G.candidates[pid];
      return '<div class="card"><h3>'+PARTIES[pid].icon+' '+c.name+' <span class="sm mut">'+PARTIES[pid].short+
        '</span></h3><div class="sm mut" style="line-height:1.65">'+c.trait+' · 😊'+c.popularity+
        ' · ⭐'+c.quality+' · 🏠 '+c.homeRegion+'<br>⚖️ '+platformLabel(c)+'</div></div>';}).join("")+'</div>'+
    '<p class="sm mut" style="line-height:1.65">🏛️ '+G.history.map(function(x){
      return PARTIES[x.party].icon+" "+x.name+" ("+x.how+")";}).join(" → ")+
      '<br>🗳️ <b>5/10y</b> (Y2·4·6·8·10) = 🏆 · lose 1/impeach = 💀. '+
      'Successor platform → 🇺🇸 ⚖️ drift (🏛️×/🤝 follow); endorsement = part 👍.</p>';
  // Tabs: 🗳️ Election · 🏛️ Congress · ⚠️ Impeach, with the ◆ balance on every tab.
  var bill=G.congress&&G.congress.bill;
  var tabs=[["election","🗳️ Election"],["congress","🏛️ Congress"+(bill?" •":"")],["impeach","⚠️ Impeach"+(imp.risk>=50?" !":"")]];
  var top='<div class="tabs ptabs" role="tablist">'+tabs.map(function(t){
      return '<button role="tab" data-ptab="'+t[0]+'" aria-selected="'+(politicsTab===t[0])+'" class="'+(politicsTab===t[0]?"sel":"")+'">'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="infpill" title="Influence: balance and monthly gain">◆ <b>'+Math.floor(G.influence)+'</b> <span class="sm mut">/ 24 · +'+influenceRate().toFixed(1)+'/mo</span></div>';
  var body=politicsTab==="congress"?congressHTML():politicsTab==="impeach"?hImp:h;
  openSheet("🗳️ Politics",top+body,"politics");
  Array.prototype.forEach.call(document.querySelectorAll("[data-ptab]"),function(b){
    b.onclick=function(){politicsTab=b.getAttribute("data-ptab");document.getElementById("sheetBody").scrollTop=0;openPolitics();
      document.getElementById("sheetBody").scrollTop=0;};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-path]"),function(b){
    b.onclick=function(){choosePath(b.getAttribute("data-path"));};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-campaign]"),function(b){
    b.onclick=function(){campaignAction(b.getAttribute("data-campaign"));};});
  var wb=document.getElementById("whipBtn");if(wb)wb.onclick=whipVotes;
  wireCongress();
  wireElectionMap();
  Array.prototype.forEach.call(document.querySelectorAll("[data-swingsort]"),function(b){
    b.onclick=function(){swingSort=b.getAttribute("data-swingsort");openPolitics();};});
}

Object.assign(window, { electionMapHTML, wireElectionMap, resultsMapHTML, showElectionDecision, legacyHTML, openPolitics });
