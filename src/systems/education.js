// Education (education revamp, step 1): the Education budget share is split between three levels.
// Each level builds its own stock (0–100). Money reaches a stock only after a delay, like students
// moving through school: what is funded now goes into a pipeline and arrives `lag` months later, then
// the stock moves toward it at `rate` per day. Laws, partner deals, green industry and a budget crisis
// act at once. Human capital (G.humanCap), which the rest of the game reads, is the weighted sum.
// The weights equal the default split, so the default split gives the most long-run human capital;
// leaning on one level trades some of it for that level's own effects and speed.
// Deterministic: no random numbers. Classic-script style like the other systems: reads the game
// globals by name and publishes its functions on window.

var EDU_LEVELS=[
  {id:"school",icon:"🏫",name:"Schools",w:0.50,lag:48,rate:1/720,def:50,
    fx:"basic skills · long-run productivity · every state a little"},
  {id:"trades",icon:"🛠️",name:"Trades",w:0.30,lag:6,rate:1/180,def:30,
    fx:"skilled workers · manufacturing growth · manufacturing states"},
  {id:"uni",icon:"🎓",name:"Universities",w:0.20,lag:24,rate:1/360,def:20,
    fx:"graduates · services growth · tech and university states"}
];
var EDU_STEP=5,EDU_MIN=10,EDU_MAX=80;

function eduLevel(id){return EDU_LEVELS.filter(function(l){return l.id===id;})[0];}
function eduSplit(id){
  var s=G&&G.edu&&G.edu.split;return s?s[id]:eduLevel(id).def;}

// How strongly a level is funded compared with the default split (1 = default).
function eduSplitMul(id){return Math.sqrt(eduSplit(id)/eduLevel(id).def);}

// The level's share of the Education budget feeds its effect on state politics (lean.js).
function eduRoot(id){return rootEff("education")*eduSplitMul(id);}

// What today's funding will sustain, before the delay. Same formula as the old single target,
// so the default split gives the old numbers.
function eduFunded(id){
  return clamp(28+effShare("education")*1.7*eduSplitMul(id),12,92);}

// Effects that act at once: laws, partner research, green industry, budget crisis.
function eduBoost(id){
  var b=(G.greenDev?G.greenStock*0.09:0)-18*crisisScale("education");
  if(id==="school")b+=lawFx().hc/eduLevel("school").w;  // 🏛️ Education Investment Act
  if(id==="uni")b+=partnerFx().hc/eduLevel("uni").w;    // 🇩🇪🇨🇳 research partnership
  return b;
}

function ensureEdu(){
  if(G.edu)return G.edu;
  var e={split:{},pipe:{}};
  EDU_LEVELS.forEach(function(l){
    e.split[l.id]=l.def;e[l.id]=G.humanCap;
    var f=clamp(28+effShare("education")*1.7,12,92),p=[];
    for(var i=0;i<l.lag;i++)p.push(f);
    e.pipe[l.id]=p;});
  G.edu=e;return e;
}

// What is arriving now (funded `lag` months ago), plus the immediate effects.
function eduTarget(id){
  var e=ensureEdu(),p=e.pipe[id];
  return clamp((p.length?p[0]:eduFunded(id))+eduBoost(id),12,95);}

// Where each stock is heading with today's funding, once the pipeline has caught up.
function eduLongRunTarget(id){return clamp(eduFunded(id)+eduBoost(id),12,95);}
function eduHeadlineTarget(){
  return clamp(EDU_LEVELS.reduce(function(t,l){return t+l.w*eduLongRunTarget(l.id);},0),15,95);}

// What reaches each level in 1, 2, 3… years: for the Education screen.
function eduArrivals(id){
  var e=ensureEdu(),p=e.pipe[id],out=[];
  for(var y=1;y*12<=p.length;y++)out.push(p[y*12-1]);
  return out;
}

function eduHumanCap(){
  var e=ensureEdu();
  return clamp(EDU_LEVELS.reduce(function(t,l){return t+l.w*e[l.id];},0),15,95);}

// Daily: stocks move toward what is arriving; at month end this month's funding enters the pipeline.
function eduTick(){
  var e=ensureEdu();
  EDU_LEVELS.forEach(function(l){
    e[l.id]=clamp(e[l.id]+(eduTarget(l.id)-e[l.id])*l.rate,0,100);});
  if(G.day%30===0)EDU_LEVELS.forEach(function(l){
    var p=e.pipe[l.id];p.push(eduFunded(l.id));while(p.length>l.lag)p.shift();});
  G.humanCap=eduHumanCap();
}

// Move EDU_STEP points of the Education budget to (dir +1) or away from (dir −1) a level.
// The points come from the largest other level, or go to the smallest. Each level stays 10–80%.
function eduShift(id,dir){
  var e=ensureEdu(),s=e.split,others=EDU_LEVELS.map(function(l){return l.id;}).filter(function(x){return x!==id;});
  if(dir>0){
    if(s[id]+EDU_STEP>EDU_MAX)return false;
    var from=others.filter(function(x){return s[x]-EDU_STEP>=EDU_MIN;})
      .sort(function(a,b){return s[b]-s[a];})[0];
    if(!from)return false;
    s[from]-=EDU_STEP;s[id]+=EDU_STEP;return true;
  }
  if(s[id]-EDU_STEP<EDU_MIN)return false;
  var to=others.filter(function(x){return s[x]+EDU_STEP<=EDU_MAX;})
    .sort(function(a,b){return s[a]-s[b];})[0];
  if(!to)return false;
  s[id]-=EDU_STEP;s[to]+=EDU_STEP;return true;
}

Object.assign(window,{EDU_LEVELS,EDU_STEP,EDU_MIN,EDU_MAX,eduLevel,eduSplit,eduSplitMul,eduRoot,eduFunded,
  eduBoost,ensureEdu,eduTarget,eduLongRunTarget,eduHeadlineTarget,eduArrivals,eduHumanCap,eduTick,eduShift});
