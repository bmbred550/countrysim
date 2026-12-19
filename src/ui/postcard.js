// Midnight Atlas event postcards (DESIGN.md, ART-AUDIT.md; slice 3). A postcard is a light parchment
// inset on the dark shell: Cucu's painting on top (ART.events), the text, and a round postmark with the
// country and date. Choices stay below it as normal large buttons. Classic-script style, published on window.
// Paintings: an explicit key per Journal entry where Cucu's keyword fallback (artForEventText in
// data/art.js) would pick the wrong picture or none; otherwise the fallback on the event's words.
// The <img> loads lazily and removes itself if the file fails, leaving the plain parchment card.

var EVENT_ART = { // Journal entry id → ART.events key (null = no painting)
  cnm_chip: "breakthrough", cn_taiwan: "strait", cn_warning: "strait", twm_drills: "strait", mx_cartel: null };
var POSTMARK_NAME = { us: "USA", mx: "MEXICO", cn: "CHINA", de: "GERMANY", tw: "TAIWAN" };

function eventArt(id, words) {
  var art = window.ART;
  if (!art) return null;
  if (id && Object.prototype.hasOwnProperty.call(EVENT_ART, id)) return EVENT_ART[id] ? art.events[EVENT_ART[id]] : null;
  return window.artForEventText ? artForEventText(String(words || "").replace(/<[^>]*>/g, " ")) : null;
}

function postmarkHTML(c) {
  var m = Math.floor(G.day / 30);
  return '<div class="postmark" aria-hidden="true">' + (POSTMARK_NAME[c] || String(c || "").toUpperCase()) + '<br>' +
    MONTHS[m % 12].toUpperCase() + ' Y' + (1 + Math.floor(m / 12)) + '</div>';
}

// o: { art, title, body, c (country for the postmark) }
function postcardHTML(o) {
  return '<div class="postcard">' +
    (o.art ? '<img src="' + o.art + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : "") +
    postmarkHTML(o.c || (G && G.mode) || "us") +
    (o.title ? '<h3>' + o.title + '</h3>' : "") + '<p>' + o.body + '</p></div>';
}

Object.assign(window, { mapBackdrop, eventArt, postcardHTML });

// ---------- Slice 4: painted medallions and place header bands ----------
// Budget sector / education level id → ART.medallions key. Anything unlisted keeps its emoji.
var MEDAL_KEY = { debt: "debt", infra: "infrastructure", education: "education", social: "welfare",
  security: "security", defence: "security", energy: "energy", industry: "industry",
  school: "education", trades: "trades", uni: "university" };

// A painted medallion in place of the emoji; if the file fails, the emoji comes back.
function medalHTML(id, emoji, small) {
  var src = window.ART && MEDAL_KEY[id] && ART.medallions[MEDAL_KEY[id]];
  if (!src) return emoji ? '<span class="ma-medal-fb" aria-hidden="true">' + emoji + '</span>' : "";
  return '<img class="medallion' + (small === false ? "" : " medallion--sm") + '" src="' + src + '" alt="" loading="lazy" decoding="async"' +
    ' onerror="this.outerHTML=\'<span class=&quot;ma-medal-fb&quot; aria-hidden=&quot;true&quot;>' + (emoji || "") + '</span>\'">';
}

// Which landscape a region gets, read from its geography and industry words (first match wins).
var PLACE_RULES = [
  ["desert", /🌵|🏜️|desert/i, "geo"], ["megacity", /🏙️|capital|metropol/i, "geo"],
  ["mountains", /⛰️|🏔️|mountain|rockies|alps|appalach|plateau/i, "geo"],
  ["coast", /🌊|⚓|🏖️|coast|port|delta|island|beach/i, "geo"], ["farmland", /🌾|🌽|🐄|farm|plain|prairie|corn/i, "geo"],
  ["factoryCity", /🏭|🚗|steel|manufactur|electronics|autos/i, "ind"], ["farmland", /🌾|🌽|🐄|agricult|farm|dairy/i, "ind"]];
function placeArt(s) {
  var art = window.ART; if (!art || !s) return null;
  for (var i = 0; i < PLACE_RULES.length; i++) {
    var r = PLACE_RULES[i]; if (r[1].test(String(s[r[2]] || ""))) return art.places[r[0]];
  }
  return null;
}

// Painted header band (.arthead) with the region's name overlaid; nothing when no landscape fits.
// The painting is an inline background, so a failed file leaves the ink band and the name.
function artheadHTML(s, title) {
  var src = placeArt(s);
  if (!src) return "";
  return '<div class="arthead" style="background-image:url(\'' + src + '\')"><div class="arthead-title">' + (title || s.n) + '</div></div>';
}

Object.assign(window, { medalHTML, placeArt, artheadHTML });

// ---------- Slice 5: line icons in the chrome, election-night and defeat posters ----------
// Dock / Menu key → Cucu's line icon (src/ui/icons.js). Keys without an icon keep their emoji.
var UI_ICON = { map: "map", budget: "budget", economy: "economy", politics: "politics", invest: "invest", diplo: "diplo",
  menu: "menu", news: "news", help: "help", education: "education", journal: "journal", war: "war" };
function uiIcon(key, emoji) {
  if (key === "politics" && G && G.mode === "cn") return emoji; // ⭐ Party: no Party icon in the set yet
  return (window.naIcon && UI_ICON[key] && naIcon(UI_ICON[key])) || emoji;
}
function hudIcon(name, emoji) { return (window.naIcon && naIcon(name)) || emoji; }

// Painted poster band for results: ART.places.electionNight / defeat, with a short caption.
function posterHTML(key, caption) {
  var src = window.ART && ART.places[key];
  return src ? '<div class="arthead ma-posterband" style="background-image:url(\'' + src + '\')"><div class="arthead-title">' + caption + '</div></div>' : "";
}

// Map-table backdrop (Cucu's contour SVGs, ART.backdrops). Returns a style attribute for .mapwrap, or "".
function mapBackdrop(key) {
  var b = window.ART && ART.backdrops && (ART.backdrops[key] || ART.backdrops.us);
  return b ? ' style="background-image:url(\'' + b + '\')"' : "";
}

Object.assign(window, { uiIcon, hudIcon, posterHTML });
