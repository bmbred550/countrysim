// Social values screen: EU5-style banners and reform cards.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.


/* pole medallion icons [left,right], starting lean strength [US,MX] 0..1,
   scenic banner hues (CSS gradients only — no copied artwork) */
window.VAL_POLE_ICON={trade:["📦","🧾"],econ:["🏪","🏛️"],imm:["🚪","🧱"],fed:["🏘️","🏛️"],
  secular:["🔬","⛪"],media:["📰","📺"],civil:["🕊️","🛡️"],green:["🌱","⛏️"]};

window.VAL_SCENE={trade:[188,32],econ:[222,262],imm:[24,210],fed:[150,262],
  secular:[262,42],media:[210,330],civil:[160,8],green:[130,36]};

function valuesHTML(editable){
  var showSal=intelOn(),view=valuesCountry;
  var h='<div class="tabs" role="tablist" aria-label="Whose values">'+
    '<button data-vcountry="'+HOME+'" class="'+(view===HOME?"sel":"")+'">'+US_DATA.flag+' '+US_DATA.name+'</button>'+
    '<button data-vcountry="'+FOREIGN+'" class="'+(view===FOREIGN?"sel":"")+'">'+MX_DATA.flag+' '+MX_DATA.name+'</button>'+
    '<span class="sm mut" style="align-self:center">tap = effects · flag = other '+US_DATA.flag+'/'+MX_DATA.flag+'</span></div>'+
    '<div class="eu5stack">';
  h+=VALUES.map(function(v){
    var us=HN().values[v.id],mx=FN().values[v.id],match=us===mx;
    var side=view===HOME?us:mx, str=view===HOME?HN().vStr[v.id]:FN().vStr[v.id];
    var oSide=view===HOME?mx:us, oStr=view===HOME?FN().vStr[v.id]:HN().vStr[v.id];
    var oFlag=view===HOME?MX_DATA.flag:US_DATA.flag;
    var hues=VAL_SCENE[v.id], icons=VAL_POLE_ICON[v.id];
    // Midnight Atlas: Cucu's painted strip over the old gradient (the gradient shows if the file fails)
    var paint=window.ART&&ART.values&&ART.values[v.id];
    var scene="background:"+(paint?"linear-gradient(180deg,rgba(11,19,43,.18),rgba(11,19,43,.42)),url('"+paint+"') center/cover no-repeat,":"")+"linear-gradient(100deg,hsl("+hues[0]+",38%,30%),hsl("+hues[1]+",34%,22%) 62%,hsl("+hues[0]+",30%,16%)),"+
      "radial-gradient(220px 60px at 22% 88%,hsla("+hues[0]+",55%,55%,.5),transparent 70%),"+
      "radial-gradient(260px 70px at 82% 15%,hsla("+hues[1]+",55%,50%,.45),transparent 70%)";
    var fill=side===0
      ?'<span class="fill" style="right:50%;width:'+(str*50).toFixed(1)+'%"></span>'
      :'<span class="fill" style="left:50%;width:'+(str*50).toFixed(1)+'%"></span>';
    var oPos=50+(oSide===0?-1:1)*oStr*50;
    var banner='<button class="vbanner" data-vbanner="'+v.id+'" aria-expanded="'+(selectedValue===v.id)+
      '" aria-label="'+v.a+" versus "+v.b+": "+(view===HOME?US_DATA.name:MX_DATA.name)+" leans "+
      (side===0?v.a:v.b)+" strength "+str.toFixed(2)+'">'+
      '<span class="scene" style="'+scene+'"></span>'+
      '<span class="vribbon left '+(side===0?"lit":"dim")+'"><span class="medal">'+icons[0]+'</span><span>'+v.a+'</span></span>'+
      '<span class="vribbon right '+(side===1?"lit":"dim")+'"><span class="medal">'+icons[1]+'</span><span>'+v.b+'</span></span>'+
      '<span class="vtrack">'+fill+'<span class="diamond"></span>'+
      '<span class="othermk" style="left:'+oPos.toFixed(1)+'%">'+oFlag+'</span></span>'+
      '<span class="vstrength">'+str.toFixed(2)+'</span>'+
      '<span class="vmatch '+(match?"up":"down")+'" title="'+(match?"USA and Mexico match":"USA and Mexico clash")+'">'+
      (match?"✓":"✗")+'</span></button>';
    if(selectedValue!==v.id)return banner;
    var drift=(match?0.20:-0.24)*v.sal;
    var tied=BUDGET_CATS.filter(function(c){return catTies(c).some(function(t){return t.v===v.id;});});
    var detail='<div class="vdetail">'+v.icon+' <b>'+(side===0?v.a:v.b)+'</b> '+
      (view===HOME?US_DATA.flag:MX_DATA.flag)+' lean <b>'+str.toFixed(2)+'</b> · '+oFlag+' '+
      (oSide===0?v.a:v.b)+' '+oStr.toFixed(2)+' · '+(match?'<span class="up">✓ match</span>':'<span class="down">✗ clash</span>')+
      '<br>🤝 drift <b class="'+(drift>=0?"up":"down")+'">'+sgn(drift,2)+'/mo</b>'+
      (showSal?' · '+'★'.repeat(v.sal):' · ★? (🛰/🕵)')+
      '<br>🇺🇸 now: '+v.fx[us]+
      (tied.length?'<br>🏛️ ×: '+tied.map(function(c){
        return c.icon+' '+c.name+' <b>×'+sectorEff(c).mult.toFixed(2)+'</b>';}).join(" · "):"")+
      (editable?'<div class="btnrow"><button data-reform="'+v.id+'" '+
        (G.reformCd>0||G.influence<5?"disabled":"")+'>⚖️ Reform → '+(us===0?v.b:v.a)+
        ' ◆5 · lean 0.18</button></div>':
        '<br><span class="sm mut">Reform in 🤝/📖 → ⚖️.</span>')+
      '</div>';
    return banner+detail;
  }).join("");
  return h+'</div>';
}

function wireReformButtons(root){
  Array.prototype.forEach.call(document.querySelectorAll("[data-vcountry]"),function(b){
    b.onclick=function(){valuesCountry=b.getAttribute("data-vcountry");
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-vbanner]"),function(b){
    b.onclick=function(){var id=b.getAttribute("data-vbanner");
      selectedValue=selectedValue===id?null:id;
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-reform]"),function(b){
    b.onclick=function(){pendingReform=b.getAttribute("data-reform");
      if(sheetKind==="dossier")openDossier();else openDiplomacy();};});
  var cf=document.getElementById("reformConfirm");
  if(cf)cf.onclick=function(){doReform(pendingReform);};
  var cc=document.getElementById("reformCancel");
  if(cc)cc.onclick=function(){pendingReform=null;
    if(sheetKind==="dossier")openDossier();else openDiplomacy();};
}

function reformCardHTML(){
  if(!pendingReform)return"";
  var p=reformPreview(valById(pendingReform)),v=p.v;
  return '<div class="card goldcard" style="margin-bottom:10px"><h3>⚖️ Reform — '+v.icon+' '+
    (p.cur===0?v.a:v.b)+' → '+(p.next===0?v.a:v.b)+'</h3>'+
    '<div class="why">◆'+p.cost+' · ⏳6mo<br>'+
    '🤝 drift <b class="'+(p.driftDelta>=0?"up":"down")+'">'+sgn(p.driftDelta,2)+'/mo</b> · cap '+
    Math.round(relationCap())+' → <b>'+Math.round(clamp(relationCap()+p.capDelta,8,95))+'</b><br>'+
    '👍 <b class="'+(p.appr>=0?"up":"down")+'">'+sgn(p.appr)+'</b><br>'+
    '⚙️ '+v.fx[p.cur]+' → <b>'+v.fx[p.next]+'</b><br>'+
    (p.budDelta.length?'🏛️ ×: '+p.budDelta.map(function(d){
      return d.cat.icon+' '+d.cat.name+' ×'+d.from.toFixed(2)+' → <b class="'+
        (d.to>=d.from?"up":"down")+'">×'+d.to.toFixed(2)+'</b>';}).join(" · ")+
      ' <span class="sm mut">(lean 0.18 → consolidates)</span><br>':"")+
    (p.next===FN().values[v.id]?'✓ = 🇲🇽 ('+(FN().values[v.id]===0?v.a:v.b)+') ▲':
      '✗ ≠ 🇲🇽 ('+(FN().values[v.id]===0?v.a:v.b)+') ▼')+'</div>'+
    '<div class="btnrow"><button id="reformConfirm" class="primary">✅ Reform ◆'+p.cost+'</button>'+
    '<button id="reformCancel">Cancel</button></div></div>';
}

Object.assign(window, { valuesHTML, wireReformButtons, reformCardHTML });
