// CountrySim — Night Atlas icon set, drawn by Cucu (painter) for Claude (engineer).
// One consistent 24×24 line style replaces emoji as UI chrome (dock, HUD, menu).
// Emoji stay in news/events/content, where their personality helps.
// Integration: import in src/main.js with the current ?v=N; use icon("map") etc.
// where the dock/HUD/menu currently print an emoji. Colour follows currentColor.

var NA_ICON_PATHS = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
  budget: '<path d="M3 10 12 4l9 6"/><path d="M5 10v9M9.5 10v9M14.5 10v9M19 10v9"/><path d="M3 20h18"/>',
  economy: '<path d="M4 4v16h16"/><path d="m6 15 4-5 3 3 5-7"/><path d="M15 6h3v3"/>',
  politics: '<rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 13V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v8"/><path d="m10 8 1.6 1.6L15 6.2"/>',
  invest: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2"/><path d="M3 13h18M12 12v2"/>',
  diplo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  shield: '<path d="M12 3 5 5.5V11c0 4.6 3 7.9 7 9.5 4-1.6 7-4.9 7-9.5V5.5L12 3Z"/><path d="m9 11.5 2.2 2.2L15.5 9.4"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><rect x="10.2" y="10.2" width="3.6" height="3.6"/><path d="M9 7V4M12 7V4M15 7V4M9 20v-3M12 20v-3M15 20v-3M7 9H4M7 12H4M7 15H4M20 9h-3M20 12h-3M20 15h-3"/>',
  journal: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M8 7h7M8 11h7M8 15h4"/>',
  education: '<path d="m2.5 9.5 9.5-4 9.5 4-9.5 4-9.5-4Z"/><path d="M6.5 11.5V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.5"/><path d="M21.5 9.5V15"/>',
  war: '<path d="M5 21V4"/><path d="M5 5c4-2.2 7 2.2 12 0v8c-5 2.2-8-2.2-12 0"/>',
  news: '<rect x="3" y="5" width="15" height="14" rx="1.5"/><path d="M18 9h2a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2"/><path d="M6.5 9h8M6.5 12.5h8M6.5 16h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2A2.6 2.6 0 1 1 12 12.4V14"/><circle cx="12" cy="17.2" r=".4" fill="currentColor"/>',
  save: '<path d="M5 3h11l5 5v13H5Z"/><path d="M8 3v5h8V3M8 21v-7h8v7"/>',
  restart: '<path d="M4.5 9A8 8 0 1 1 4 14"/><path d="M4 4v5h5"/>',
  influence: '<path d="M12 3.5 18 12l-6 8.5L6 12l6-8.5Z"/><path d="M6 12h12M12 3.5 9.5 12l2.5 8.5L14.5 12 12 3.5Z"/>',
  approval: '<path d="M7 20v-9"/><path d="M7 11c2.8.6 4.2-1.2 4.7-4.2.2-1.3 2-1.6 2.6-.4.5 1 .2 2.6-.4 3.6h4.9c1.1 0 1.9 1 1.6 2.1l-1 5.2a2 2 0 0 1-2 1.7H7"/>',
  relation: '<circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/>',
  crisis: '<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.3" r=".4" fill="currentColor"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  treasury: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M15 8.8c-.6-1-1.7-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 3 6.2 1.6 6.2 4.2 0 1.3-1.4 2.2-3.2 2.2-1.4 0-2.6-.6-3.2-1.7"/>'
};

function naIcon(name, cls) {
  var p = NA_ICON_PATHS[name];
  if (!p) return "";
  return '<svg class="na-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + "</svg>";
}

window.NightAtlasIcons = NA_ICON_PATHS;
Object.assign(window, { naIcon });
