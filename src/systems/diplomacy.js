// Diplomacy options with Mexico (trade, aid, summit, joint border, tariff).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

window.DIPLOMACY=[
{id:"trade",icon:"📦",name:"Trade",cost:"◆4 · $5bn",cd:420,fx:"🤝+6 · 💵+10% 12mo · ⏳14mo",
 can:function(){return G.influence>=4&&G.treasury>=5&&G.relations[HF_PAIR]>-50;},
 fn:function(){G.influence-=4;G.treasury-=5;G.tradeDeal=360;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(6),-100,100);
   news("📦 Trade signed! 🤝 "+Math.round(G.relations[HF_PAIR])+", 💵▲.");}},
{id:"aid",icon:"🎁",name:"Aid",cost:"◆2 · $10bn",cd:180,fx:"🤝+5 · 😠−16 · 💸▲ · ⏳6mo",
 can:function(){return G.influence>=2&&G.treasury>=10;},
 fn:function(){G.influence-=2;G.treasury-=10;G.cumAid+=10;G.cumMexGain+=10;
   G.grievance=clamp(G.grievance-16,0,100);G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(5),-100,100);
   news("🎁 $10bn aid. 😠▼ 🤝▲.");}},
{id:"aidSouth",icon:"🌴",name:"Aid 🌴 South",cost:"◆2 · $6bn",cd:180,fx:"🌴 dev▲ · 🚧▼ · 🤝+5 · ⏳6mo",
 can:function(){return G.influence>=2&&G.treasury>=6;},
 fn:function(){G.influence-=2;G.treasury-=6;G.cumAid+=6;G.cumMexGain+=6;
   G.grievance=clamp(G.grievance-10,0,100);G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(5),-100,100);
   MX.forEach(function(s){if(["Chiapas","Oaxaca","Guerrero","Michoacán"].indexOf(s.n)>=0){
     s.dev=clamp(s.dev+3,5,97);s.unemp=clamp(s.unemp-0.4,1.8,9);s.mig=clamp(s.mig-4,10,98);
     s.sent=clamp(s.sent+10,-90,90);}});
   news("🌴 Aid: jobs▲ 🚧 push▼.");}},
{id:"summit",icon:"🤝",name:"Summit",cost:"◆3",cd:240,fx:"🤝+5 · 🧭 converge · ⏳8mo",
 can:function(){return G.influence>=3;},
 fn:function(){G.influence-=3;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(5),-100,100);
   MX.forEach(function(s){s.ideo=clamp(s.ideo+(HN().ideo-s.ideo)*0.03,-95,95);});
   news("🤝 Summit. 🤝 "+Math.round(G.relations[HF_PAIR])+", 🧭 closer.");}},
{id:"joint",icon:"🚧",name:"Joint 🚧",cost:"◆4 · $8bn",cd:360,fx:"🚧−12 12mo · needs 🤝>−20 · ⏳12mo",
 can:function(){return G.influence>=4&&G.treasury>=8&&G.relations[HF_PAIR]>-20;},
 fn:function(){G.influence-=4;G.treasury-=8;G.jointBorder=360;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(3),-100,100);
   news("🚧 Joint programme — 🚧▼▼.");}},
{id:"tariff",icon:"🧾",name:"Tariffs",cost:"◆2",cd:300,fx:"💰+$6bn · 👍+3 · 🤝−12 · 🚧▲ · ⏳10mo",
 can:function(){return G.influence>=2;},
 fn:function(){G.influence-=2;G.treasury+=6;G.approval=clamp(G.approval+3,2,96);
   G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]-12,-100,100);G.tariff=240;
   news("🧾 Tariffs! 💰▲ 🤝▼▼ 🏷️▲.");}}
];

function doDiplomacy(id){
  var d=DIPLOMACY.filter(function(x){return x.id===id;})[0];
  if(G.cooldowns[id]>0||!d.can()){toast("⏳ Not now");return;}
  d.fn();G.cooldowns[id]=d.cd;G.immigration=immigrationCalc().flow;renderAll();openDiplomacy();
}

Object.assign(window, { doDiplomacy });
