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

Object.assign(window, { eventArt, postcardHTML });
