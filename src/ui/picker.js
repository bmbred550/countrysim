// Country picker for Diplo (US game and China game): a search box plus a short row of countries.
// With the box empty the row shows the country open now and the last few opened; typing a few letters shows
// every match. All countries are in the page (unmatched ones hidden), so filtering needs no re-render and the
// box keeps focus. Classic-script style: builds HTML and publishes its functions on window.

var PICKER_RECENT = 4;              // countries kept in the "recently opened" row
window.pickerQuery = window.pickerQuery || "";
window.pickerRecent = window.pickerRecent || {}; // per picker key: ids, most recent first

function pickerFold(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

// items: [[id, flag, name]] · current: id open now · key: which recent list (e.g. "us", "cn") · attr: data attribute
function countryPickerHTML(items, current, key, attr) {
  var recent = (pickerRecent[key] || []).filter(function (id) { return items.some(function (x) { return x[0] === id; }); });
  if (!recent.length) recent = items.slice(0, PICKER_RECENT).map(function (x) { return x[0]; });
  var q = pickerFold(pickerQuery);
  var shown = function (x) { return q ? pickerFold(x[2] + " " + x[0]).indexOf(q) >= 0 : x[0] === current || recent.slice(0, PICKER_RECENT).indexOf(x[0]) >= 0; };
  return '<div class="picker"><input type="search" id="pickerBox" placeholder="🔍 Find a country (' + items.length + ')" aria-label="Find a country" ' +
    'autocomplete="off" value="' + pickerQuery.replace(/"/g, "&quot;") + '"></div>' +
    '<div class="tabs" role="tablist" aria-label="Country" id="pickerRow">' + items.map(function (x) {
      var sel = x[0] === current;
      return '<button role="tab" aria-selected="' + sel + '" ' + attr + '="' + x[0] + '" data-pname="' + pickerFold(x[2] + " " + x[0]) + '" class="' + (sel ? "sel" : "") + '"' +
        (shown(x) ? "" : ' hidden') + '>' + x[1] + ' ' + x[2] + '</button>';
    }).join("") + '<span class="sm mut" id="pickerNone"' + (items.some(shown) ? " hidden" : "") + '>No country matches.</span></div>';
}

// Wires the box (filters in place) and the buttons (remember as recent, clear the box, then onPick(id)).
function wireCountryPicker(key, attr, onPick) {
  var box = document.getElementById("pickerBox"), row = document.getElementById("pickerRow");
  if (!box || !row) return;
  var initial = Array.prototype.filter.call(row.querySelectorAll("[" + attr + "]"), function (b) { return !b.hidden; });
  box.oninput = function () {
    pickerQuery = box.value; var q = pickerFold(box.value), any = false;
    Array.prototype.forEach.call(row.querySelectorAll("[" + attr + "]"), function (b) {
      var on = q ? b.getAttribute("data-pname").indexOf(q) >= 0 : initial.indexOf(b) >= 0;
      b.hidden = !on; if (on) any = true;
    });
    document.getElementById("pickerNone").hidden = any;
  };
  Array.prototype.forEach.call(row.querySelectorAll("[" + attr + "]"), function (b) {
    b.onclick = function () {
      var id = b.getAttribute(attr), r = (pickerRecent[key] || []).filter(function (x) { return x !== id; });
      r.unshift(id); pickerRecent[key] = r.slice(0, PICKER_RECENT); pickerQuery = "";
      document.getElementById("sheetBody").scrollTop = 0; onPick(id);
    };
  });
}

Object.assign(window, { countryPickerHTML, wireCountryPicker });
