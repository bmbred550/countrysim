// Elections: parties, candidates, the four paths, defection, results (AGENTS.md interactions 1, 2).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

window.PARTIES={
 D:{id:"D",icon:"🔵",name:"Democrat",short:"Dem",color:"#4a90d9",
    platform:{trade:0,econ:1,imm:0,fed:1,secular:0,media:0,civil:0,green:0}},
 R:{id:"R",icon:"🔴",name:"Republican",short:"Rep",color:"#e0554d",
    platform:{trade:1,econ:0,imm:1,fed:0,secular:1,media:1,civil:1,green:1}}};

function otherParty(p){return p==="D"?"R":"D";}

window.CAND_NAMES=["Alex Morgan","Jordan Reyes","Sam Whitaker","Casey Nolan","Robin Alvarez","Jamie Thornton",
 "Taylor Brooks","Morgan Ellis","Riley Chen","Avery Dawson","Quinn Harper","Dana Whitfield",
 "Chris Delgado","Pat Sandoval","Lee Harrington","Noel Fitzgerald","Skyler Boone","Frankie Delgado",
 "Marion Cole","Victor Hale","Elena Vasquez","Marcus Webb","Priya Nair","Tom Beckett"];

window.CAND_TRAITS=["charismatic","policy wonk","populist streak","steady manager","media-savvy","base favourite",
 "moderate bridge-builder","fiery debater","quietly competent","outsider energy"];

function makeCandidate(party,avoid){
  var pool=CAND_NAMES.filter(function(n){return avoid.indexOf(n)<0;});
  var name=pool[Math.floor(rnd()*pool.length)];
  var platform={},base=PARTIES[party].platform;
  VALUES.forEach(function(v){platform[v.id]=base[v.id];});
  // each candidate deviates from the party line on 1-2 values
  var flips=1+Math.floor(rnd()*2);
  for(var i=0;i<flips;i++){var v=VALUES[Math.floor(rnd()*VALUES.length)];
    platform[v.id]=1-platform[v.id];}
  return{name:name,party:party,popularity:Math.round(43+rnd()*15),
    quality:Math.round(40+rnd()*35),trait:CAND_TRAITS[Math.floor(rnd()*CAND_TRAITS.length)],
    homeRegion:["West","Midwest","South","Northeast","Mountain","Pacific"][Math.floor(rnd()*6)],
    platform:platform};
}

function platformLabel(cand){
  return VALUES.map(function(v){return v.icon+" "+(cand.platform[v.id]===0?v.a:v.b);}).join(" · ");
}

/* ================= ELECTIONS / DEFECTION / IMPEACHMENT =================
   Five must-win presidential elections: end of Years 2, 4, 6, 8 and 10.
   Winning the 5th (Year 10) wins the game; losing any election — or being
   impeached — loses it. The final term is no lame-duck free ride: polling,
   campaign, impeachment and term fatigue all apply in full. */
function ensureCandidates(){
  if(G.candidates)return G.candidates;
  var avoid=[G.presidentName];
  var d=makeCandidate("D",avoid);avoid.push(d.name);
  var r=makeCandidate("R",avoid);
  G.candidates={D:d,R:r};
  return G.candidates;
}

function electionNumber(){return Math.min(GOV.electionsToWin,Math.round(G.nextElectionDay/ELECTION_EVERY));}

function daysToElection(){return Math.max(0,G.nextElectionDay-G.day);}

function pathInfo(path){
  ensureCandidates();
  var own=G.party,opp=otherParty(own);
  if(path==="selfOwn")return{path:path,label:"🏃 Run · "+PARTIES[own].icon+" "+PARTIES[own].short,
    candidateName:G.presidentName,party:own,self:true,defect:0};
  if(path==="succOwn")return{path:path,label:"👑 Successor · "+PARTIES[own].icon+" "+G.candidates[own].name,
    candidateName:G.candidates[own].name,party:own,self:false,defect:0,cand:G.candidates[own]};
  if(path==="selfOpp")return{path:path,label:"🔀 Defect+run · "+PARTIES[opp].icon+" "+PARTIES[opp].short,
    candidateName:G.presidentName,party:opp,self:true,defect:12};
  return{path:path,label:"🤝 Endorse · "+PARTIES[opp].icon+" "+G.candidates[opp].name,
    candidateName:G.candidates[opp].name,party:opp,self:false,defect:5,cand:G.candidates[opp]};
}

window.PATHS=["selfOwn","succOwn","selfOpp","succOpp"];

/* Will the opposite party accept you? The defector debuff counts against you:
   a bigger debuff makes you a worse bet. Fully shown before you commit. */
function acceptanceFor(path){
  var info=pathInfo(path),parts=[],score=path==="succOpp"?72:40;
  function add(label,pts){parts.push([label,pts]);score+=pts;}
  if(path==="selfOpp"){
    add("👍 popularity "+Math.round(G.approval)+"%",(G.approval-50)*0.55);
    var mp=pollFor("selfOpp"),tp=pollFor("succOpp");
    add("🗳️ electability ("+mp.share.toFixed(0)+"%/"+mp.ev.candEV+" EV vs "+
      tp.share.toFixed(0)+"% / "+tp.ev.candEV+" EV)",(mp.share-tp.share)*0.8+(mp.ev.candEV-tp.ev.candEV)*0.08);
    var align=valueAlignmentWith(PARTIES[info.party].platform);
    add("⚖️ distance ("+align.matches+"/8 ✓)",align.score*2.2);
    add("🕰️ years other party ("+((G.day-G.partySinceDay)/360).toFixed(1)+"y)",
      -((G.day-G.partySinceDay)/360)*1.6);
    add("🔀 debuff −"+info.defect,-info.defect*1.15);
    add("◆ backing",Math.min(6,G.influence*0.35));
  }else if(path==="succOpp"){
    add("🤝 their candidate — easy",10);
    add("👍 endorsement "+Math.round(G.approval)+"%",(G.approval-50)*0.25);
    add("🔀 trust −"+info.defect,-info.defect*0.8);
  }
  return{score:Math.round(clamp(score,2,96)),parts:parts};
}

function applyDefectorDebuff(magnitude){
  G.defectorDebuff=Math.max(G.defectorDebuff,magnitude);G.defections++;
}

function choosePath(path,fromModal){
  if(G.over)return false;
  if(path==="selfOpp"&&G.defectRejectedFor===G.nextElectionDay){
    toast("🚪 Rejected this cycle");return false;}
  var info=pathInfo(path);
  if(info.defect>0){
    var acc=acceptanceFor(path);
    if(rnd()*100>=acc.score){
      // rejected — fall back to remaining paths, small embarrassment cost, no soft-lock
      if(path==="selfOpp")G.defectRejectedFor=G.nextElectionDay;
      G.approval=clamp(G.approval-3,2,96);G.scandalHeat=clamp(G.scandalHeat+3,0,60);
      G.chosenPath=null;
      setSpeed(0);
      pendingEvent={title:"🚪 "+PARTIES[info.party].short+"s reject you",
        body:"Acceptance <b>"+acc.score+"%</b> — 🔀 debuff (−"+info.defect+
          "), record/⚖️ distance = too risky. Leak: 👍−3.<br><br>"+
          "Pick another: 🏃 run · 👑 successor · 🤝 endorse theirs.",
        choices:[{label:"🗳️ Other path",fn:function(){setTimeout(openPolitics,0);}}]};
      showEvent();renderAll();return false;
    }
    applyDefectorDebuff(info.defect);
    news("🔀 "+PARTIES[info.party].short+"s ACCEPT ("+acc.score+"%). Debuff −"+info.defect+
      ": base▼ campaign▼ ◆ gain▼ 👍 cap▼ — decays ~3/yr.");
  }
  G.chosenPath=path;G.decisionFor=G.nextElectionDay;
  var poll=pollFor(path);
  news("🗳️ "+electionNumber()+"/5: "+info.label+". Poll ≈ "+poll.share.toFixed(0)+
    "% ("+poll.winChance+"% win). 📣 Politics.");
  hint("📣 Rally/ads/debate in Politics · 🗳️ "+daysToElection()+"d.");
  renderAll();
  if(!fromModal&&sheetKind==="politics")openPolitics();
  return true;
}

function resolveElection(){
  var path=G.chosenPath||"selfOwn";
  var poll=pollFor(path),info=poll.info,num=electionNumber();
  // state-by-state resolution to 270 EV: common national swing + state noise
  var natSwing=(rnd()+rnd()-1)*2.6;
  var results={},candEV=0,oppEV=0,demEV=0,repEV=0,flips=[],closest=[];
  US.forEach(function(st){
    var dm=demMargin(st,path).margin+natSwing+(rnd()+rnd()+rnd()-1.5)*3.2;
    var winner=dm>=0?"D":"R";
    results[st.a]={demMargin:dm,winner:winner,ev:st.ev};
    if(winner==="D")demEV+=st.ev;else repEV+=st.ev;
    if(winner===info.party)candEV+=st.ev;else oppEV+=st.ev;
    if(G.lastElectionWinners[st.a]&&G.lastElectionWinners[st.a]!==winner)
      flips.push(st.n+" ("+st.ev+" EV) → "+PARTIES[winner].icon);
    closest.push({st:st,margin:dm});
    // slow structural realignment from the actual result
    st.structLean=clamp(st.structLean+clamp(dm-st.structLean,-3,3)*0.07,-55,60);
  });
  closest.sort(function(a,b){return Math.abs(a.margin)-Math.abs(b.margin);});
  G.lastResults={results:results,candEV:candEV,oppEV:oppEV,demEV:demEV,repEV:repEV,num:num};
  G.electionsHeld++;
  var breakdown=poll.parts.map(function(p){
    return p[0]+" <b class='"+(p[1]>=0?"up":"down")+"'>"+sgn(p[1],1)+"</b>";}).join("<br>")+
    "<br>🎲 night swing <b class='"+(natSwing>=0?"up":"down")+"'>"+sgn(natSwing,1)+"</b> (Dem)";
  var resultHTML=resultsMapHTML(results)+
    "<p><b>"+PARTIES[info.party].icon+" "+info.candidateName+": "+candEV+" EV</b> · opponent: <b>"+oppEV+
    " EV</b> ("+WIN_EV+" wins) · 🔵 "+demEV+" · 🔴 "+repEV+"<br>"+
    "📍 Closest: "+closest.slice(0,6).map(function(c){
      return c.st.n+" ("+c.st.ev+" EV, "+(c.margin>=0?"D+":"R+")+Math.abs(c.margin).toFixed(1)+")";}).join(" · ")+
    "<br>🔀 Flips: "+(flips.length?flips.join(" · "):"—")+"</p>";
  US.forEach(function(st){G.lastElectionWinners[st.a]=results[st.a].winner;});
  setSpeed(0);
  if(candEV<WIN_EV){
    gameOver("election","🗳️ "+num+"/5 lost: "+info.label+" <b>"+candEV+
      " EV</b> ("+WIN_EV+" needed; proj. "+poll.ev.candEV+"+"+poll.ev.tossEV+" toss-up, "+
      poll.winChance+"% win).<br><br>"+resultHTML+"<br>"+breakdown);
    return;
  }
  G.electionsWon++;
  if(num>=5){ // winning the 5th election at Year 10 wins the game
    gameOver("win","🏆 <b>5/5 WON</b> — "+info.label+" <b>"+candEV+
      " EV</b> Y10. Decade survived.<br><br>"+resultHTML+"<br>"+breakdown);
    return;
  }
  // inauguration: update president / party / platform drift
  var oldParty=G.party,changed=[];
  if(info.self){
    G.presidentTerms++;
    if(info.party!==oldParty){G.party=info.party;G.partySinceDay=G.day;
      changed=driftValuesToward(PARTIES[info.party].platform,0.14);}
    G.approval=clamp(G.approval+2,2,96-G.defectorDebuff*0.5);
  }else{
    var c=info.cand;
    G.presidentName=c.name;G.presidentIsPlayer=false;G.presidentTerms=1;
    if(info.party!==oldParty)G.partySinceDay=G.day;
    G.party=info.party;
    changed=driftValuesToward(c.platform,path==="succOpp"?0.26:0.18);
    G.approval=clamp(G.approval*0.6+c.popularity*0.4+(path==="succOwn"?2:-1),2,96);
    G.history.push({name:c.name,party:c.party,fromDay:G.day,how:path==="succOpp"?"endorsed":"anointed"});
  }
  if(info.self&&info.party!==oldParty)
    G.history.push({name:"You",party:info.party,fromDay:G.day,how:"defected"});
  G.nextElectionDay+=ELECTION_EVERY;G.chosenPath=null;G.decisionFor=0;
  G.campaignBoost=0;G.campaignCounts={rally:0,ads:0,debate:0};G.stateCampaign={};
  G.candidates=null;ensureCandidates();G.whipUses=0;
  initElectionMapTracking();
  US.forEach(function(st){G.lastElectionWinners[st.a]=results[st.a].winner;});
  var relNote=changed.length?" ⚖️ "+changed.join(" · ")+
    " — 🇲🇽 drift "+sgn(valuesNet().net,2)+"/mo, cap "+Math.round(relationCap())+".":"";
  news("🗳️🏆 "+num+"/5 WON ("+candEV+" EV): "+PARTIES[G.party].icon+" "+
    G.presidentName+" Y"+(num*2+1)+"–"+(num*2+2)+"."+relNote);
  pendingEvent={title:"🏆 Election "+num+"/5 won — "+candEV+" EV",poster:"electionNight",
    body:"<b>"+info.label+"</b> <b>"+candEV+"–"+oppEV+" EV</b> (proj. "+poll.ev.candEV+"+"+
      poll.ev.tossEV+").<br><br>"+resultHTML+"<br>"+breakdown+
      "<br><br>🏛️ <b>"+G.presidentName+"</b> ("+PARTIES[G.party].icon+" "+
      PARTIES[G.party].short+") 2y."+(changed.length?"<br>⚖️ drift: "+changed.join(" · "):"")+
      (G.defectorDebuff>0.5?"<br>🔀 debuff −"+G.defectorDebuff.toFixed(0)+" (~3/yr decay).":"")+
      "<br>Next 🗳️ "+(num+1)+"/5 in 2y"+(num===4?" — FINAL Y10, no lame duck!":"")+".",
    choices:[{label:"▶ Govern on",fn:function(){
      hint("🏛️ New term. 🗳️ "+(num+1)+"/5 in 2y — swing map in Politics.");}}]};
  showEvent();renderAll();
}

function checkPoliticalMilestones(){
  if(!G||G.over||pendingEvent)return;
  ensureCandidates();
  if(G.impeachDue){resolveImpeachment();return;}
  if(G.day>=G.nextElectionDay){resolveElection();return;}
  var dte=daysToElection();
  if(dte<=180&&G.seasonWarnedFor!==G.nextElectionDay){
    G.seasonWarnedFor=G.nextElectionDay;
    news("🗳️ Season: "+electionNumber()+"/5 in "+dte+
      "d. Pick path + 📣 in Politics.");
    hint("🗳️ "+electionNumber()+"/5 in "+dte+"d — Politics: path + 📣.");
  }
  if(dte<=150&&!G.chosenPath){showElectionDecision();return;}
}

Object.assign(window, { otherParty, makeCandidate, platformLabel, ensureCandidates, electionNumber, daysToElection, pathInfo, acceptanceFor, applyDefectorDebuff, choosePath, resolveElection, checkPoliticalMilestones });
