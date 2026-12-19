// Social values: 8 binary pairs, match/clash, reforms, ideology gap (AGENTS.md interactions 7, 8).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.


/* ===== SOCIAL VALUES (Victoria 3-style binary pairs) =====
   side 0 = left label, side 1 = right label. sal = salience to Mexico (1-3, hidden until intel).
   usStart per stance, mxStart = game setup. fx[side] = US mechanical effect text. */
window.VALUES=[
{id:"trade",icon:"📦",a:"Free Trade",b:"Protectionism",sal:3,
 us:{market:0,balanced:0,interv:1},mx:0,
 fx:["💼 price−5% · 💵+5%","🧾 +$1.2bn/mo · 💼 price+5%"]},
{id:"econ",icon:"🏭",a:"Market Economy",b:"State-led Economy",sal:2,
 us:{market:0,balanced:0,interv:1},mx:1,
 fx:["💰 +$0.8bn/mo","👍 target+2 · 💰−$0.4bn/mo"]},
{id:"imm",icon:"🚧",a:"Open Immigration",b:"Restrictive Immigration",sal:3,
 us:{market:1,balanced:0,interv:0},mx:0,
 fx:["🚧 flow+8 · 💰+$0.6bn/mo","🚧 flow−8"]},
{id:"fed",icon:"🏛️",a:"Federalism",b:"Centralism",sal:1,
 us:{market:0,balanced:0,interv:1},mx:1,
 fx:["🧭 drift+25%","😠 demands+15% · 👍+1"]},
{id:"secular",icon:"🕊️",a:"Secular State",b:"Religious Authority",sal:1,
 us:{market:1,balanced:0,interv:0},mx:0,
 fx:["🇲🇽 😊 drift▲","👍 target+1.5"]},
{id:"media",icon:"📰",a:"Media Pluralism",b:"State-directed Media",sal:2,
 us:{market:0,balanced:0,interv:0},mx:1,
 fx:["🕵 exposure+2 · 👍+1","🧭 pull+20% · 👍−1"]},
{id:"civil",icon:"⚖️",a:"Civil Liberties",b:"Security-first Order",sal:2,
 us:{market:1,balanced:0,interv:0},mx:1,
 fx:["🔥 growth−20% · 🕵 exposure+2","🔥 growth−25% · 🇲🇽 😊▼"]},
{id:"green",icon:"🌱",a:"Green Transition",b:"Resource-led Growth",sal:2,
 us:{market:1,balanced:0,interv:0},mx:1,
 fx:["⛏️ 💵−8% · 🇲🇽 😊▲","⛏️ 💵+8% · 😠 drift▲"]}
];

function valById(id){return VALUES.filter(function(v){return v.id===id;})[0];}

window.VAL_STR0={trade:[.55,.58],econ:[.48,.46],imm:[.62,.40],fed:[.38,.50],
  secular:[.30,.34],media:[.44,.42],civil:[.52,.48],green:[.36,.52]};

/* ================= DERIVED ================= */
function mexIdeo(){var p=0,s=0;MX.forEach(function(x){p+=x.pop;s+=x.pop*x.ideo;});return s/p;}

function gap(){return Math.abs(HN().ideo-mexIdeo());}

function relGain(x){return x*(1+0.15*G.spyLvl);}

/* values alignment */
function valuesNet(){var net=0,matches=0,clashes=0;
  VALUES.forEach(function(v){if(HN().values[v.id]===FN().values[v.id]){net+=0.20*v.sal;matches++;}
    else{net-=0.24*v.sal;clashes++;}});
  return{net:net,matches:matches,clashes:clashes};}

function relationCap(){var vn=valuesNet();return clamp(52+vn.net*9,8,95);}

function usVal(id){return HN().values[id];}

/* ---- values reform ---- */
function reformPreview(v){
  var cur=HN().values[v.id],next=1-cur;
  var matchNow=cur===FN().values[v.id],matchNext=next===FN().values[v.id];
  var driftDelta=((matchNext?0.20:-0.24)-(matchNow?0.20:-0.24))*v.sal;
  var preferred=v.us[G.stance.id];
  var appr=next===preferred?2:(G.stance.id==="balanced"?-2:-4);
  var so={},to={};so[v.id]=next;to[v.id]=0.18; // new lean starts weak
  var budDelta=BUDGET_CATS.filter(function(c){
      return catTies(c).some(function(t){return t.v===v.id;});})
    .map(function(c){return{cat:c,from:sectorEff(c).mult,to:sectorEff(c,so,to).mult};});
  return{v:v,cur:cur,next:next,driftDelta:driftDelta,capDelta:driftDelta*9,appr:appr,cost:5,budDelta:budDelta};
}

function doReform(id){
  var v=valById(id),p=reformPreview(v);
  if(G.influence<p.cost||G.reformCd>0){toast("Need ◆"+p.cost+" · ⏳ reform");return;}
  G.influence-=p.cost;G.reformCd=180;HN().values[id]=p.next;HN().vStr[id]=0.18;
  G.approval=clamp(G.approval+p.appr,2,96);pendingReform=null;
  news("⚖️ 🇺🇸 → "+(p.next===0?v.a:v.b)+". 🤝 drift "+sgn(p.driftDelta,2)+"/mo, 👍 "+sgn(p.appr)+".");
  hint("⚖️ "+valuesNet().matches+"✓/"+valuesNet().clashes+"✗ — 🤝 cap "+Math.round(relationCap())+".");
  renderAll();
  if(sheetKind==="dossier")openDossier();else if(sheetKind==="diplo")openDiplomacy();
}

function driftValuesToward(platform,strength){
  var changed=[];
  VALUES.forEach(function(v){
    if(HN().values[v.id]!==platform[v.id]){
      HN().vStr[v.id]-=strength;
      if(HN().vStr[v.id]<0.12){HN().values[v.id]=platform[v.id];HN().vStr[v.id]=0.18;
        changed.push(v.icon+" "+(platform[v.id]===0?v.a:v.b));}
    }else HN().vStr[v.id]=clamp(HN().vStr[v.id]+0.05,0.05,0.92);
  });
  return changed;
}

Object.assign(window, { valById, mexIdeo, gap, relGain, valuesNet, relationCap, usVal, reformPreview, doReform, driftValuesToward });
