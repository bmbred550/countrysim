// Call-out sheets: open, close, refresh, event pop-ups.
// Moved verbatim from the game script (restructure step 9). Classic-script style on purpose: builds HTML
// from the game globals (G, US, MX, …) and publishes its functions on window, so callers did not change.


/* ================= SHEETS ================= */
function openSheet(title,html,kind){
  var body=document.getElementById("sheetBody");
  var keep=sheetKind===(kind||"")&&document.getElementById("overlay").classList.contains("open");
  var st=keep?body.scrollTop:0;
  sheetKind=kind||"";
  document.getElementById("sheetTitle").textContent=title;
  body.innerHTML=html;body.scrollTop=st;
  document.getElementById("overlay").classList.add("open");
  // +Day on open screens (not on cards that wait for an answer, nor the end card)
  document.getElementById("sheetDay").hidden=sheetKind==="event"||sheetKind==="end";
  renderDock();
}

// +Day in the sheet header does what the top bar's +Day does (that one is under the open sheet).
document.getElementById("sheetDay").onclick=function(){var b=document.getElementById("btnDay");if(b)b.click();};

function closeSheet(){document.getElementById("overlay").classList.remove("open");sheetKind="";renderDock();}

function openScreen(k){
  if(G&&G.mode==="cn"&&k!=="map"&&k!=="news"&&cnOpenScreen(k))return; // 🇨🇳 China mode screens (src/ui/china.js)
  if(G&&G.mode==="tw"&&k!=="map"&&k!=="news"&&tpOpenScreen(k))return; // 🇹🇼 Taiwan mode screens (src/ui/taiwan-play.js)
  if(k==="map"){closeSheet();return;}
  if(k==="budget")openBudget(); else if(k==="economy")openEconomy();
  else if(k==="politics")openPolitics(); else if(k==="invest")openInvest();
  else if(k==="diplo")openDiplomacy(); else if(k==="war")openWar(); else if(k==="education")openEducation(); else if(k==="peace")openPeace(); else if(k==="dossier")openDossier(); else if(k==="journal")openJournal();
  else if(k==="news")openNews(); else if(k==="help")openHelp(); else if(k==="menu")openMenu();
}

function refreshSheet(){
  var a=document.activeElement;if(a&&a.tagName==="INPUT"&&document.getElementById("sheetBody").contains(a))return; // typing in a search box: keep it
  if(sheetKind&&sheetKind!=="state")openScreen(sheetKind);}

function showEvent(){
  var ev=pendingEvent;
  // Midnight Atlas: text-only cards become a parchment postcard; cards with their own panels
  // (election paths, bill seat lists) keep the plain layout so those panels stay readable.
  var text=!/<(div|button|table)/i.test(ev.body);
  // Board style: on a postcard the title moves onto the card and the header becomes the "Event" kicker.
  var top=text?postcardHTML({art:eventArt(null,ev.title),title:ev.title,body:ev.body}):'<p style="line-height:1.65">'+ev.body+'</p>';
  if(ev.poster)top=posterHTML(ev.poster,ev.poster==="electionNight"?"Election night":"")+top;
  openSheet(text?"Event":ev.title,top+'<div class="ma-choices">'+ev.choices.map(function(c,i){
    return '<button data-choice="'+i+'">'+c.label+'</button>';
  }).join("")+'</div>',"event");
  Array.prototype.forEach.call(document.querySelectorAll("[data-choice]"),function(b){
    b.onclick=function(){chooseEvent(+b.getAttribute("data-choice"));};});
}

Object.assign(window, { openSheet, closeSheet, openScreen, refreshSheet, showEvent });
