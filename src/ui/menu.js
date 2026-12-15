// Menu, News and Help screens.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.

function openMenu(){
  var items=[
    ["dossier","📖","Docs","⚖️ values · 🇺🇸/🇲🇽 dossiers",""],
    ["news","📰","News","🔥 prints · 🏦 Fed · events",""],
    ["help","❓","Help","🔣 legend · rules",""],
    ["budget","🏛️","Budget","💰 "+fmt(G.treasury)+" · "+sgn(G.lastNet,1)+"/mo · 🏦 "+fmt(G.reserveFund)+
      (crisisSectors().length?" · 🚨 "+crisisSectors().map(function(c){return c.icon;}).join(""):""),
      warnSectors().length?(crisisSectors().length?"🚨":"!"):""],
    ["economy","📈","Economy","📈"+G.econ.growth.toFixed(1)+"% 🔥"+G.econ.infl.toFixed(1)+"% 🏦"+G.econ.fed.toFixed(2)+"%",
      (G.econ.infl>=5||G.econ.infl<0)?"!":""],
    ["politics","🗳️","Politics","🗳️ "+daysToElection()+"d · 🏛️⚠️ "+Math.round(impeachmentRisk().risk),
      (daysToElection()<=180||impeachmentRisk().risk>=50)?"!":""],
    ["invest","💼","Invest","🇲🇽 "+weightedShare().toFixed(1)+"% · 🚧 "+borderShare().toFixed(1)+
      "% · 🏢 cap "+fmt(G.privCap)+" 😊"+Math.round(G.privConf),""],
    ["diplo","🤝","Diplo","🤝 "+Math.round(G.relation)+" · 🚧 "+Math.round(G.immigration)+
      " · 🧭 gap "+Math.round(gap())+" · 😠 "+Math.round(G.grievance),
      (G.grievance>=55||occupied().length>0||G.incursion)?"!":""],
    ["education","🎓","Education","🎓 "+Math.round(G.humanCap)+" · 🏫"+Math.round(ensureEdu().school)+" 🛠️"+Math.round(G.edu.trades)+" 🎓"+Math.round(G.edu.uni),""],
    ["journal","📔","Journal",(function(){var n=journalCount();return n?"❗ "+n+" decision"+(n>1?"s":"")+" · 🎯 goals":"🎯 goals · ❗ events";})(),journalCount()?"❗":""]];
  if(G.war&&(G.war.active||G.war.weariness>0)||G.incursion)items.unshift(["war","⚔","War",G.war&&G.war.active?"⚔ "+sgn(Math.round(G.war.score))+
    " · 😩 "+Math.round(G.war.weariness):G.war?"😩 "+Math.round(G.war.weariness)+" fading":"🇲🇽⚔ "+G.incursion.a,
    G.war&&G.war.active||G.incursion?"!":""]);
  var h='<div class="menugrid">'+items.map(function(m){
    return '<button class="menubtn" data-menu="'+m[0]+'" aria-label="'+m[2]+'">'+
      (m[4]?'<span class="badge">'+m[4]+'</span>':"")+
      '<span class="ic">'+m[1]+'</span><span class="lbl">'+m[2]+'</span>'+
      '<span class="sub">'+m[3]+'</span></button>';}).join("")+'</div>'+saveRestartHTML();
  openSheet("☰ Menu",h,"menu");
  wireSaveRestart();
  Array.prototype.forEach.call(document.querySelectorAll("[data-menu]"),function(b){
    b.onclick=function(){openScreen(b.getAttribute("data-menu"));};});
}

function openNews(){
  var h='<div class="log">'+(G.log.length?G.log.map(function(l){
    var m=Math.floor(l.d/30);
    return '<div><span class="mut sm">'+(l.d%30+1)+' '+MONTHS[m%12]+' Y'+(1+Math.floor(m/12))+'</span> '+l.t+'</div>';
  }).join("") :'<div>— +Day / ▶</div>')+'</div>';
  openSheet("📰 News",h,"news");
}

function openHelp(){
  var h='<div class="diagram"><b>🎯 Goal</b><br>🗳️ Win <b>5 elections / 10y</b> (Y2·4·6·8·10, no midterms) = 🏆<br>'+
   'Lose 1 / impeached = 💀 · Y10 final, no lame duck<br>'+
   'Legacy = 👍+🤝+🚧+💼🇲🇽+💳 → /100</div>'+
   '<div class="diagram"><b>◆ Influence</b><br>👍25%→◆<b>+0.2/mo</b> · 35%→<b>+0.4</b> · 50%→<b>+1.0</b> · 60%→<b>+1.3</b> · 75%→<b>+1.5</b> · max ~<b>1.6</b> ⚖️<br>'+
   '👍▼▼ → ◆≈0 (+🏛️⚠️ risk) · 👍▲▲ → ⚖️ law caps ceiling · start ◆12 · cap ◆24 · 🔀 cuts ≤45%<br>'+
   'Now: 👍 '+Math.round(G.approval)+'% → <b class="gold">◆ +'+influenceRate().toFixed(1)+'/mo</b> (have '+Math.floor(G.influence)+')</div>'+
   '<div class="diagram"><b>🗳️ Elections</b><br>🏃 run · 👑 successor · 🔀 defect+run · 🤝 endorse theirs<br>'+
   'Poll factors shown · season −180d · 📣 rally/ads/debate ◆/$ (√)<br>'+
   '🔀 debuff −12 run / −5 endorse: base▼ 📣▼ ◆▼ 👍cap▼, decays ~3/yr<br>'+
   'Other party accepts? 👍·electability·⚖️·years·debuff — shown first. Rejected → other path, 👍−3<br>'+
   'Successor platform → 🇺🇸 ⚖️ drift · endorsement = part 👍</div>'+
   '<div class="diagram"><b>🗺️ Election map</b><br>50+DC · '+TOTAL_EV+' EV · '+WIN_EV+' wins · state-by-state<br>'+
   '🌱 helps CA/NV/AZ/CO, hurts TX/PA/WV/ND/WY (⛏️ reverse) · welfare FL/AZ/WV/MS<br>'+
   '🛡️/🚧 TX/AZ/NM/CA/VA/NC · 🛣️/🎓/📦 manuf./tech/🚧 states · ⚖️ reform flips liberal/conservative oppositely<br>'+
   'Policy sustained → structural lean drifts → 🟨 swing (≤5) set moves. 📣 ◆ in swing states</div>'+
   '<div class="diagram"><b>🏛️ Congress</b> (Politics)<br>20 seats 🔵/🔴 · hollow / m = moderate · <b>11</b> to pass · re-seated each 🗳️<br>'+
   'Bill every ~3–5mo → ⏸ intro card → 🗳️ 30d debate → vote by itself (? = coin flip)<br>'+
   'Lobby in Politics: tap member → firm your side · n lobbies = ◆n² (1·4·9·16) · moderates drift /10d, lobbied may slip<br>'+
   '📜 propose ◆3 / 6mo · today’s lean shown first · laws ⏳3y (🔍 Oversight 2y) · ⚖️ push 1 value<br>'+
   'Your party\'s bill passes 👍+1 · fails 👍−1</div>'+
   '<div class="diagram"><b>🎓 Education</b><br>🏛️ Education % split 🏫 Schools · 🛠️ Trades · 🎓 Universities (5%/tap, 10–80%)<br>'+
   '⏳ funding arrives later: 🏫 ~4y · 🛠️ ~6mo · 🎓 ~2y · 🎓 cap. = ½🏫+⅓🛠️+⅕🎓 · default 50/30/20 = most long-run<br>'+
   '📜 policies ◆ to enact, free to repeal (⏳180d) · ✓/✗ value fit ±3% · 🇲🇽 🏫 aid $5bn+◆1 → 🚧 push▼ ~1y</div>'+
   '<div class="diagram"><b>📔 Journal</b> (☰)<br>🎯 goals: 📌 pursue ◆1 → ✅ reward in time · ❌ penalty if missed · ✓/✗ live progress<br>'+
   '❗ special events per country (🇨🇳 incl. the Taiwan question) wait ~3mo, no pause · unanswered = lapse, no effect</div>'+
   '<div class="diagram"><b>🏛️⚠️ Impeach</b><br>Meter in Politics · HUD warn ≥50 · warn 65 · vote 85 (never blind)<br>'+
   '▲: 👍▼▼ · 📰 scandal · ⚔/🔥 · 💳 crisis · ▼: 👍▲ · quiet<br>'+
   'Whip ◆4 = fading 🛡️ · cure = good gov.</div>'+
   '<div class="diagram"><b>🗓️ Clock</b><br><b>+Day</b> = 1d (prorated) · ⏸ ▶ ▶▶ ⏩ (⏩=20d/tick)<br>'+
   '📜/🕵/💥/🏛️⚠️ settle month-end · 🗳️ pauses clock</div>'+
   '<div class="diagram"><b>🔗 Core</b><br>'+
   '💼 buy 🇲🇽 share → 💵 + jobs<br>'+
   '🇺🇸 ≥10% → 🧭 state → your gov<br>'+
   '🚧 share▲ → jobs▲ → 🚧 flow▼<br>'+
   '🧭 gap▼ + ⚖️ ✓ → 🤝▲ → 🏷️▼<br>'+
   '💸 take &gt;65% / own &gt;12% → 😠▲ → 📜 → 🤝≤−60 → 🚫</div>'+
   '<div class="diagram"><b>⚖️ Values</b> 📦 🏭 🚧 🏛️ 🕊️ 📰 ⚖️ 🌱<br>'+
   'Lit ribbon = pole · bar+pill = lean · flag = other 🇺🇸/🇲🇽<br>'+
   '✓/✗ × ★ salience → 🤝 drift + cap · tap banner = effects<br>'+
   'Reform 🇺🇸 ◆5 (preview, lean 0.18→consolidates) · 🇲🇽 shifts 🗳️/convergence</div>'+
   '<div class="diagram"><b>🗺️ Map</b><br>🗳️ 🔵 Dem / 🔴 Rep · pale=close, deep=safe · EV '+TOTAL_EV+', '+WIN_EV+' wins · 🟨 swing ≤5 (→ 🗳️ Politics)<br>'+
   '🇲🇽 dashed = 🚧 border · ⚔ occupied · 🟣/🟠 ideology · 🇲🇽⚔ contested 🇺🇸 state<br>'+
   'Modes: 🗳️ political · 🧭 ideology · 🇺🇸% share · 🏭 dev · 😊 sentiment/🔥 unrest · tap tile = details</div>'+
   '<div class="diagram"><b>🏛️ Budget × ⚖️</b><br>💳 🛣️ 🎓 🧑‍🤝‍🧑 🛡️ ⚡ — int./growth/🎓/👍/🚧/⚡<br>'+
   'min%: 💳5 · 🛣️8 · 🎓8 · 🧑‍🤝‍🧑12 · 🛡️8 · ⚡6 (🏦 idle fund min 0)<br>'+
   '🛟 sector reserve ≠ 🏦 fund: ≥min builds ▲ · &lt;min drains ▼, effect ▼▼<br>'+
   '0% + 🛟0 = 🚨 crisis until ≥min → damage decays slowly<br>'+
   '💳🚨 default scare · 🛣️🚨 decay/failures · 🎓🚨 cap.▼ · 🧑‍🤝‍🧑🚨 👍▼▼ 🏛️⚠️▲<br>'+
   '🛡️🚨 🚧 loose + 🇲🇽⚔ incursion risk · ⚡🚨 blackouts 🔥▲<br>'+
   '⚡ 🌱 ON: cost first → jobs/innovation/🔌▲, pollution/🔥▼ (stock builds)<br>'+
   '⚡ ⛏️ OFF: cheap/jobs/📈 now, pollution/🔥▲ · flip = momentum lost<br>'+
   'Fit: ⛏️=Resource+Market+Free Trade · 🌱=Green+Secular+State-led<br>'+
   'Sector ×0.75–1.35 by ⚖️ fit · √ diminishing · starving hurts · 🇲🇽 leans → inv. ×</div>'+
   '<div class="diagram"><b>💼 🏢 vs 🏛️</b><br>'+
   '🏢 <b>Private</b>: ◆ + cap./😊 (×0.65–1.35, regens) · returns→private, 💰 25% tax · pull ×0.55, friction▼ · no 🧾/🏦/💳<br>'+
   '🏛️ <b>Gov</b>: pull ×1.15, 💰 revenue, 😠▲ · source per deal:<br>'+
   '🧾 budget (strain ~3mo, room limit) · 🏦 reserve (idle % fund, no strain) · 💳 debt (fee+int., fees▲ if weak)<br>'+
   '🇺🇸 stock (jobs/dev/margin▲, −0.4%/mo) · 🇲🇽 share · split shown · preview before confirm</div>'+
   '<div class="diagram"><b>🕵 Intel · ⚔ Military</b><br>'+
   '🛰 90d = exact + ranked tips · 🕵 lv▲ 🤝/🏷️/🧭 + covert, ⚠️ exposure/mo<br>'+
   '🪖/🧱 = cheap coercion, 🤝 cost · ⚔ occupy 100% + ⛏️, 🔥 from nationalism/gap/😠/⛏️<br>'+
   'Hold 🪖+🏛️ civic or 🔥100 revolt · 🔥▼+🧭 close → 🗳️ integrate · 🕊️ ceasefire 🤝▲</div>'+
   '<div class="diagram"><b>🏷️/1%</b> = 🏭 size/dev × 🤝 × 🧭 gap × stance × 📦 × 🕵<br>'+
   'North pricey/stable · south cheap/volatile, 🚧 push▼</div>'+
   '<div class="diagram"><b>📈 Economy · 🔥 inflation · 🏦 Fed 🔒</b><br>'+
   '📈 growth · 🔥 inflation 🎯~2% · 🏦 Fed 🔒 independent (👉🚫 no button, ~45d)<br>'+
   '🦅 hike · 🕊️ cut · 👷 jobless · 💵 wages · ⛏️ raw index<br>'+
   'Levers: 🏛️ Budget · ⚡ Energy · 💼 invest · 🚧 immigration · 🤝 🇲🇽</div>'+
   '<div class="diagram"><b>☰ Menu</b> 📖 Docs · 📰 News · ❓ Help + shortcuts (dock = Map·Budget·Economy·Politics·Invest·Diplo·☰)</div>'+
   '<div class="diagram"><b>🔣 Legend</b><br>◆ influence (👍→/mo ↑) · 👍 approval · 🤝 relation · 🚧 immigration/border · 💰 treasury · 💵 dividends<br>'+
   '🏢 private · 🏛️ gov · 🏦 reserve · 🧾 budget · 💳 debt · ⚖️ values ✓/✗ · ★ salience<br>'+
   '🟨 swing · ⚔ occupied · 🔥 unrest · 😠 grievance · 🛰 surveillance · 🕵 spy · ⏳ cooldown<br>'+
   '🔀 defector debuff · 🌱 green stock · 📜 demand · 🚫 banned · ▲▼ up/down · √ diminishing<br>'+
   '📈 growth · 🔥 inflation (⚔ sheet: unrest) · 🏦 Fed rate 🔒 · 👷 jobless · 💵 wages · ⛏️ raw · 🦅 hike · 🕊️ cut<br>'+
   '🛟 sector reserve · 🚨 sector crisis · 🇲🇽⚔ incursion</div>'+
   '<div class="diagram"><b>💾 Save</b> autosave each month (this browser only) · one slot</div>'+saveRestartHTML();
  openSheet("❓ Help",h,"help");
  wireSaveRestart();
}

// 💾 Save now / 🔄 Restart: in the Menu (easy to find) and at the end of Help.
function saveRestartHTML(){
  return '<div class="btnrow"><button id="saveBtn">💾 Save now</button><button id="restartBtn">🔄 Restart</button></div>';
}
function wireSaveRestart(){
  document.getElementById("saveBtn").onclick=function(){saveGame(false);};
  document.getElementById("restartBtn").onclick=function(){
    closeSheet();setSpeed(0);refreshLoadBtn();document.getElementById("start").style.display="flex";document.querySelector("#start .wrap").scrollTop=0;};
}

Object.assign(window, { openMenu, openNews, openHelp, saveRestartHTML, wireSaveRestart });
