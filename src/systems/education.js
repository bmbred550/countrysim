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
  return clamp(28+effShare("education")*1.7*eduSplitMul(id)*(eduPolicyFx().mul[id]||1),12,92);}

// Effects that act at once: laws, partner research, green industry, budget crisis.
function eduBoost(id){
  var b=(G.greenDev?G.greenStock*0.09:0)-18*crisisScale("education");
  if(id==="school")b+=lawFx().hc/eduLevel("school").w;  // 🏛️ Education Investment Act
  if(id==="uni")b+=partnerFx().hc/eduLevel("uni").w;    // 🇩🇪🇨🇳 research partnership
  b+=eduPolicyFx().boost[id]||0;                        // 🔬 policies that act at once (STEM visas)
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
  if(e.polCd)for(var k in e.polCd)if(e.polCd[k]>0)e.polCd[k]--;
  if(G.day%30===0)tickSchoolAid();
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

/* ===== 🧑‍🏫 education policies (data/education.js) ===== */
function eduPolicies(){return (GameData.education&&GameData.education.policies)||[];}
function eduPolicy(id){return eduPolicies().filter(function(p){return p.id===id;})[0];}
function eduPolicyOn(id){return !!(G&&G.edu&&G.edu.pol&&G.edu.pol[id]);}

// Sum of the policies in force. Every number is 0 (or ×1) when none is, so passive games replay unchanged.
function eduPolicyFx(){
  var fx={mul:{school:1,trades:1,uni:1},boost:{school:0,trades:0,uni:0},
    revenue:0,growth:0,conf:0,flow:0,appr:0,eff:0};
  if(!G||!G.edu||!G.edu.pol)return fx;
  eduPolicies().forEach(function(p){
    if(!G.edu.pol[p.id])return;
    var f=p.fx||{},k;
    if(f.mul)for(k in f.mul)fx.mul[k]*=f.mul[k];
    if(f.boost)for(k in f.boost)fx.boost[k]+=f.boost[k];
    ["revenue","growth","conf","flow","appr"].forEach(function(x){if(f[x])fx[x]+=f[x];});
    if(p.value)fx.eff+=usVal(p.value.id)===p.value.side?0.03:-0.03;
  });
  return fx;
}

function canEduPolicy(id){
  var p=eduPolicy(id),e=ensureEdu();
  if(!p)return{ok:false,why:"unknown policy"};
  if(e.pol&&e.pol[id])return{ok:true,repeal:true};
  var cd=(e.polCd&&e.polCd[id])||0;
  if(cd>0)return{ok:false,why:"⏳ "+cd+"d after repeal"};
  if(G.influence<p.cost)return{ok:false,why:"needs ◆"+p.cost};
  return{ok:true};
}

// Enact (costs ◆) or repeal (free; 180 days before it can be enacted again).
function toggleEduPolicy(id){
  var c=canEduPolicy(id),p=eduPolicy(id),e=ensureEdu();
  if(!c.ok)return false;
  e.pol=e.pol||{};e.polCd=e.polCd||{};
  if(c.repeal){delete e.pol[id];e.polCd[id]=180;news("🎓 "+p.icon+" "+p.name+" repealed.");return true;}
  G.influence-=p.cost;e.pol[id]=G.day;news("🎓 "+p.icon+" "+p.name+" in force.");return true;
}

/* ===== 🇲🇽 school aid for a Mexican state ===== */
function schoolAidRules(){return (GameData.education&&GameData.education.schoolAid)||{};}
function isSouthMX(s){return ["Chiapas","Oaxaca","Guerrero","Michoacán"].indexOf(s.n)>=0;}
function canSchoolAid(s){
  var r=schoolAidRules();
  if(!s||s.occ)return{ok:false,why:"not while occupied"};
  if((s.aidCd||0)>0)return{ok:false,why:"⏳ "+s.aidCd+"d"};
  if(G.influence<r.influence)return{ok:false,why:"needs ◆"+r.influence};
  if(G.treasury<r.amount)return{ok:false,why:"needs $"+r.amount+"bn"};
  return{ok:true};
}
// Cut in migration pressure the aid given so far will reach (gradually, about a year).
function schoolAidTarget(s){
  var r=schoolAidRules();
  return Math.min(r.migCap,(s.schoolAid||0)*r.migPerBn*(isSouthMX(s)?r.southMul:1));}
function schoolAid(s){
  var r=schoolAidRules(),c=canSchoolAid(s);if(!c.ok)return false;
  G.influence-=r.influence;G.treasury-=r.amount;G.cumAid+=r.amount;G.cumMexGain+=r.amount;
  s.schoolAid=(s.schoolAid||0)+r.amount;s.aidCd=r.cooldown;
  s.sent=clamp(s.sent+r.sentOnce,-90,90);G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+r.relOnce,-100,100);
  news("🏫 $"+r.amount+"bn school aid → "+s.n+". 🚧 push▼ over ~1y.");return true;
}
function tickSchoolAid(){
  MX.forEach(function(s){
    if(s.aidCd>0)s.aidCd=Math.max(0,s.aidCd-30);
    if(!s.schoolAid)return;
    var step=(schoolAidTarget(s)-(s.eduMig||0))*0.08;
    if(Math.abs(step)<1e-6)return;
    s.eduMig=(s.eduMig||0)+step;s.mig=clamp(s.mig-step,10,98);
  });
}

Object.assign(window,{eduPolicies,eduPolicy,eduPolicyOn,eduPolicyFx,canEduPolicy,toggleEduPolicy,
  schoolAidRules,isSouthMX,canSchoolAid,schoolAidTarget,schoolAid,tickSchoolAid,EDU_LEVELS,EDU_STEP,EDU_MIN,EDU_MAX,eduLevel,eduSplit,eduSplitMul,eduRoot,eduFunded,
  eduBoost,ensureEdu,eduTarget,eduLongRunTarget,eduHeadlineTarget,eduArrivals,eduHumanCap,eduTick,eduShift});
