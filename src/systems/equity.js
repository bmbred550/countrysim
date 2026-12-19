// Equity → grievance → demands (AGENTS.md interaction 10).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

function likelyDemand(){
  if(borderShare()>18)return"border";
  if(equityUS()>70&&G.cumDiv>8)return"tax";
  if(southShare()<3&&weightedShare()>8)return"south";
  return"cap";
}

window.DEMAND_LABEL={cap:"🇺🇸 cap 30%/state",tax:"🧾 dividend tax",
  south:"🌴 invest south",border:"🚧 loosen border"};

function acceptDemand(kind){
  G.grievance=18;G.relations[HF_PAIR]=clamp(G.relations[HF_PAIR]+relGain(14),-100,100);G.demandCooldown=300;
  if(kind==="cap"){MX.forEach(function(s){if(s.share>30&&!s.occ){var cut=reduceShare(s,s.share-30);
    G.reserveFund=clamp(G.reserveFund+cut.gov*priceParts(s).per1*0.6,0,150);
    G.treasury+=cut.priv*priceParts(s).per1*0.6*0.25;}});
    news("✅ Cap 30%/state. 🏛️ excess → 🏦. 🤝▲▲");}
  if(kind==="tax"){G.windfallTax=360;news("✅ 🧾 windfall: 💵−25% 12mo. 🤝▲▲");}
  if(kind==="south"){G.treasury-=8;G.cumAid+=8;G.cumMexGain+=8;
    MX.forEach(function(s){if(["Chiapas","Oaxaca","Guerrero"].indexOf(s.n)>=0){
      s.dev=clamp(s.dev+4,5,97);s.unemp=clamp(s.unemp-0.5,1.8,9);s.sent=clamp(s.sent+14,-90,90);}});
    news("✅ $8bn 🌴 south fund. 🤝▲▲");}
  if(kind==="border"){MX.forEach(function(s){if(s.border&&s.share>15&&!s.occ){var cut=reduceShare(s,s.share-15);
    G.reserveFund=clamp(G.reserveFund+cut.gov*priceParts(s).per1*0.7,0,150);
    G.treasury+=cut.priv*priceParts(s).per1*0.7*0.25;}});
    news("✅ 🚧 share → 15%. 🤝▲▲");}
}

Object.assign(window, { likelyDemand, acceptDemand });
