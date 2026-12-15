// Economy screen: headline tiles and the 36-month chart.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function econChartHTML(){
  var h=G.econ.hist,W=340,H=128,padL=30,padR=8,padT=10,padB=18;
  var vals=[];h.forEach(function(p){vals.push(p.g,p.i,p.f);});
  var lo=Math.min.apply(null,vals.concat([0])),hi=Math.max.apply(null,vals.concat([4]));
  lo=Math.floor(lo-0.5);hi=Math.ceil(hi+0.5);if(hi-lo<4)hi=lo+4;
  function X(i){return padL+(W-padL-padR)*(h.length<2?0:i/(h.length-1));}
  function Y(v){return padT+(H-padT-padB)*(1-(v-lo)/(hi-lo));}
  function line(key,color){return '<polyline fill="none" stroke="'+color+'" stroke-width="2.4" '+
    'stroke-linejoin="round" points="'+h.map(function(p,i){
      return X(i).toFixed(1)+","+Y(p[key]).toFixed(1);}).join(" ")+'"/>';}
  var grid=[lo,Math.round((lo+hi)/2),hi].map(function(v){
    return '<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+Y(v)+'" y2="'+Y(v)+
      '" stroke="#2b3f61" stroke-width="1"/><text x="2" y="'+(Y(v)+4)+
      '" fill="#9db1c9" font-size="10">'+v+'%</text>';}).join("");
  var target=(lo<2&&hi>2)?'<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+Y(2)+'" y2="'+Y(2)+
    '" stroke="#e8b64c" stroke-width="1" stroke-dasharray="4 3" opacity=".65"/>':"";
  return '<svg class="ecochart" viewBox="0 0 '+W+' '+H+'" role="img" '+
    'aria-label="History chart: inflation, Fed rate and GDP growth">'+grid+target+
    line("g","#2dd4bf")+line("f","#e8b64c")+line("i","#ff6f61")+
    '<text x="'+padL+'" y="'+(H-4)+'" fill="#9db1c9" font-size="10">−'+(h.length-1)+'mo</text>'+
    '<text x="'+(W-padR-28)+'" y="'+(H-4)+'" fill="#9db1c9" font-size="10">now</text></svg>'+
    '<div class="sm mut">🔴 🔥 inflation · 🟡 🏦 Fed · 🩵 📈 growth · ┄ 🎯 2%</div>';
}

function openEconomy(){
  var e=G.econ,c=econCalc(),hist=e.hist,prev=hist[Math.max(0,hist.length-2)]||hist[0];
  function arrow(now,was,goodUp){var d=now-was;
    if(Math.abs(d)<0.05)return '<span class="mut">→</span>';
    var good=goodUp?d>0:d<0;
    return '<span class="'+(good?"up":"down")+'">'+(d>0?"▲":"▼")+'</span>';}
  function zone(v,a,b){return v>=a&&v<=b?"up":(v<a-1.5||v>b+1.5)?"down":"gold";}
  var tiles=[
    ["📈 GDP GROWTH",e.growth.toFixed(1)+"%",arrow(e.growth,prev.g,true),zone(e.growth,1.5,3.5),"🎯 1.5–3.5%"],
    ["🔥 INFLATION",e.infl.toFixed(1)+"%",arrow(e.infl,prev.i,false),zone(e.infl,1.5,3),"🎯 ~2%"],
    ["🏦 FED RATE 🔒",e.fed.toFixed(2)+"%",arrow(e.fed,prev.f,false),"gold","🔒 independent"],
    ["👷 JOBLESS",e.unemp.toFixed(1)+"%","",""+zone(e.unemp,3.5,5),"🎯 3.5–5%"],
    ["💵 WAGE GROWTH",e.wage.toFixed(1)+"%","",""+zone(e.wage,2.5,4.5),""],
    ["⛏️ RAW INDEX",Math.round(e.raw),"",zone(e.raw,85,112),"100 = start"]];
  var h='<div class="ecotiles">'+tiles.map(function(t){
    return '<div class="ecotile"><small>'+t[0]+'</small><span class="v '+t[3]+'">'+t[1]+
      '</span> '+t[2]+'<div class="z">'+t[4]+'</div></div>';}).join("")+'</div>';
  h+='<div class="card" style="margin-bottom:9px"><h3>📊 '+(hist.length-1)+'mo</h3>'+econChartHTML()+'</div>';
  var press=c.inflTarget-e.infl;
  h+='<div class="diagram">🔥 pressure <b class="'+(press>0.3?"down":press<-0.3?"up":"")+'">'+
    (press>0.3?"▲ rising":press<-0.3?"▼ easing":"→ steady")+'</b>'+
    (G.sectorCrisis.energy?' · ⚡🚨 blackouts → 🔥▲ 📈▼':"")+
    (G.tariff>0?' · 🧾 tariffs → 🔥▲':"")+
    (G.tradeDeal>0?' · 📦 trade → 🔥▼':"")+
    '<br><span class="sm mut">Levers: 🏛️ Budget · ⚡ Energy · 💼 invest · 🚧 immigration · 🤝 🇲🇽</span></div>';
  var mv=fedNextMove();
  h+='<div class="card goldcard" style="margin-bottom:9px"><h3>🏦 Fed 🔒 independent</h3>'+
    '<div class="kv"><div><small>RATE</small><b class="big">'+e.fed.toFixed(2)+'%</b> '+fedStance()+'</div>'+
    '<div><small>⏳ NEXT MEETING</small><b>'+e.nextFed+'d</b> · expect <b>'+
      (mv>0?"🦅 +":mv<0?"🕊️ −":"⏸ ±")+Math.abs(mv).toFixed(2)+'</b></div>'+
    '<div><small>LAST</small>'+e.lastFed+'</div>'+
    '<div><small>🔒</small>👉🚫 you cannot set it · ~45d · ≤0.50</div></div></div>';
  h+='<div class="diagram">🇲🇽 ~ 📈 <b>'+c.mxGrowth.toFixed(1)+'%</b> · 🔥 <b>'+c.mxInfl.toFixed(1)+
    '%</b></div>'+
    '<div class="btnrow"><button data-eco-go="budget">🏛️ Budget</button>'+
    '<button data-eco-go="invest">💼 Invest</button>'+
    '<button data-eco-go="diplo">🤝 Diplo</button></div>';
  openSheet("📈 Economy 🇺🇸",h,"economy");
  Array.prototype.forEach.call(document.querySelectorAll("[data-eco-go]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-eco-go"));};});
}

Object.assign(window, { econChartHTML, openEconomy });
