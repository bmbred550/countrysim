// 🎓 Education screen: the three levels (stock, split, what arrives when), policies, and 🇲🇽 school aid.
// Rules live in src/systems/education.js. Classic-script style: builds HTML from the game globals and
// publishes its functions on window.

var EDU_LEAN_LABEL={D:"🔵 D",R:"🔴 R",both:"⚪ either"};

function eduTrend(id){var d=eduTarget(id)-G.edu[id];return Math.abs(d)<0.5?"→":d>0?"▲":"▼";}

function eduPolicyFxText(p){
  var f=p.fx||{},out=[],k;
  if(f.mul)for(k in f.mul)out.push(eduLevel(k).icon+" ×"+f.mul[k].toFixed(2));
  if(f.boost)for(k in f.boost)out.push(eduLevel(k).icon+" +"+f.boost[k]+" now");
  if(f.revenue)out.push("💰 "+sgn(f.revenue,1)+"/mo");
  if(f.growth)out.push("📈 "+sgn(f.growth,2));
  if(f.conf)out.push("😊 "+sgn(f.conf));
  if(f.flow)out.push("🚧 "+sgn(f.flow));
  if(f.appr)out.push("👍 "+sgn(f.appr,1));
  return out.join(" · ");
}

function openEducation(){
  var e=ensureEdu(),be=budgetEffects(),h="";
  h+='<div class="card"><h3>🎓 Human capital <b>'+Math.round(G.humanCap)+'</b> → <b>'+Math.round(be.hcTarget)+'</b></h3>'+
    '<div class="why">🏛️ Education <b>'+G.budget.education+'%</b> of budget · eff. '+effShare("education").toFixed(1)+
    ' · 🎓 = ½🏫 + ⅓🛠️ + ⅕🎓 roughly (default split = most long-run 🎓)</div></div>';
  h+=EDU_LEVELS.map(function(l){
    var arr=eduArrivals(l.id),lagY=Math.round(l.lag/12);
    return '<div class="sector"><div class="shead"><b>'+l.icon+' '+l.name+'</b> '+
      '<span class="effpill mid" title="Stock out of 100">'+Math.round(e[l.id])+' '+eduTrend(l.id)+'</span></div>'+
      '<div class="whyline">'+l.fx+' · ⏳ ~'+(lagY>=1?lagY+'y':Math.round(l.lag)+'mo')+' delay</div>'+
      meterHTML("",e[l.id],0,100,"var(--teal)","→ "+Math.round(eduTarget(l.id))+" now · "+Math.round(eduLongRunTarget(l.id))+" long-run")+
      (arr.length?'<div class="impact">📅 arriving: '+arr.map(function(v,i){return (i+1)+'y <b>'+Math.round(v)+'</b>';}).join(" · ")+'</div>':
        '<div class="impact">📅 arriving within '+l.lag+'mo: <b>'+Math.round(e.pipe[l.id][0])+'</b></div>')+
      '<div class="stepper"><span class="grow"><b>'+e.split[l.id]+'%</b> <span class="sm mut">of Education · '+
        EDU_MIN+'–'+EDU_MAX+'%</span></span>'+
      '<button data-edushift="'+l.id+':-1" aria-label="Move 5 percent away from '+l.name+'">−</button>'+
      '<span class="val">'+e.split[l.id]+'%</span>'+
      '<button data-edushift="'+l.id+':1" aria-label="Move 5 percent to '+l.name+'">+</button></div></div>';
  }).join("");
  h+='<div class="sect">📜 Policies</div>'+eduPolicies().map(function(p){
    var on=eduPolicyOn(p.id),c=canEduPolicy(p.id),fit=p.value?usVal(p.value.id)===p.value.side:null;
    var v=p.value?VALUES.filter(function(x){return x.id===p.value.id;})[0]:null;
    return '<div class="row'+(on?" sel":"")+'"><span style="font-size:20px">'+p.icon+'</span>'+
      '<span class="grow"><b>'+p.name+'</b> <span class="sm mut">'+EDU_LEAN_LABEL[p.lean]+'</span><br>'+
      '<span class="sm">'+eduPolicyFxText(p)+(v?' · '+(fit?'✓':'✗')+' '+v.icon+' '+(p.value.side?v.b:v.a)+
        ' <span class="mut">('+(fit?'+3%':'−3%')+' 🎓 eff.)</span>':'')+'</span></span>'+
      '<button data-edupol="'+p.id+'" '+(c.ok?"":"disabled")+' aria-label="'+(on?"Repeal ":"Enact ")+p.name+'">'+
        (on?"✓ In force<br><span class=\"sm\">repeal</span>":c.ok?"◆"+p.cost+"<br><span class=\"sm\">enact</span>":
        '<span class="sm">'+c.why+'</span>')+'</button></div>';
  }).join("");
  var r=schoolAidRules(),list=MX.filter(function(s){return !s.occ;}).sort(function(a,b){return b.mig-a.mig;}).slice(0,6);
  h+='<div class="sect">🇲🇽 School aid</div>'+
    '<p class="sm mut" style="line-height:1.6">💵 $'+r.amount+'bn + ◆'+r.influence+' per state · 🚧 push ▼ over ~1y · 🌴 south ×'+
      r.southMul+' · ⏳ '+r.cooldown+'d per state · 😊+'+r.sentOnce+' 🤝+'+r.relOnce+'</p>'+
    list.map(function(s){var c=canSchoolAid(s),cut=schoolAidTarget(s);
      return '<div class="row"><span class="grow"><b>'+s.n+'</b> <span class="sm mut">🚧 push <b>'+Math.round(s.mig)+'</b>'+
        (s.schoolAid?' · 🏫 $'+s.schoolAid+'bn → −'+cut.toFixed(1)+' ('+Math.round(s.eduMig||0)+' so far)':'')+
        (isSouthMX(s)?' · 🌴':'')+'</span></span>'+
        '<button data-eduaid="'+MX.indexOf(s)+'" '+(c.ok?"":"disabled")+' aria-label="School aid for '+s.n+'">'+
        (c.ok?'🏫 $'+r.amount+'bn':'<span class="sm">'+c.why+'</span>')+'</button></div>';}).join("");
  openSheet("🎓 Education",h,"education");
  Array.prototype.forEach.call(document.querySelectorAll("[data-edushift]"),function(b){
    b.onclick=function(){var q=b.getAttribute("data-edushift").split(":");
      if(!eduShift(q[0],+q[1]))toast("🎓 each level stays "+EDU_MIN+"–"+EDU_MAX+"%");
      renderAll();openEducation();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-edupol]"),function(b){
    b.onclick=function(){toggleEduPolicy(b.getAttribute("data-edupol"));renderAll();openEducation();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-eduaid]"),function(b){
    b.onclick=function(){schoolAid(MX[+b.getAttribute("data-eduaid")]);renderAll();openEducation();};});
}

Object.assign(window,{eduTrend,eduPolicyFxText,openEducation});
