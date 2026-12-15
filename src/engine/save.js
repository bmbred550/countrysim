// Versioned save format. The game keeps one slot in localStorage.
// When the saved shape changes: bump SAVE_VERSION and add UPGRADES[oldVersion],
// a function that turns a save of that version into the next one.

export const SAVE_KEY = "countrysim.save";
export const SAVE_VERSION = 6;

export const UPGRADES = {
  // Version 1 → 2 (restructure step 11): games gained G.world. Leave it empty; the world tier
  // creates it at the next month end (src/sim/tiers.js).
  1: (d) => { d.saveVersion = 2; return d; },
  // Version 2 → 3 (partner countries): games gained G.partners (China, Germany). Leave it empty; the
  // partner rules create it at the next day (src/systems/partners.js).
  2: (d) => { d.saveVersion = 3; return d; },
  // Version 3 → 4 (partner regions): saves gained PR, the China and Germany regions. Older saves start them
  // from the data values when loaded (src/game-core.js loadGame).
  3: (d) => { d.saveVersion = 4; return d; },
  // Version 4 → 5 (Congress): games gained G.congress. Leave it empty; the Congress rules create it at the
  // next day (src/systems/congress.js ensureCongress).
  4: (d) => { d.saveVersion = 5; return d; },
  // Version 5 → 6 (education revamp): games gained G.edu (three school levels). Leave it empty; the
  // education rules create it from the saved human capital at the next day (src/systems/education.js ensureEdu).
  5: (d) => { d.saveVersion = 6; return d; },
};

export function encode(payload) {
  return JSON.stringify({ saveVersion: SAVE_VERSION, savedAt: Date.now(), ...payload });
}

// Returns the save upgraded to SAVE_VERSION, or null if it is missing, corrupt or unknown.
export function decode(raw) {
  try {
    if (!raw) return null;
    let d = JSON.parse(raw);
    while (d && d.saveVersion < SAVE_VERSION) {
      const up = UPGRADES[d.saveVersion];
      if (!up) return null;
      d = up(d);
    }
    if (!d || d.saveVersion !== SAVE_VERSION || !d.G) return null;
    return d;
  } catch (e) {
    return null;
  }
}

export function read(storage) {
  try { return decode(storage.getItem(SAVE_KEY)); } catch (e) { return null; }
}

// Returns true when written, false when the browser refuses (private mode, full storage).
export function write(storage, payload) {
  try { storage.setItem(SAVE_KEY, encode(payload)); return true; } catch (e) { return false; }
}

export function clear(storage) {
  try { storage.removeItem(SAVE_KEY); } catch (e) { /* nothing to clear */ }
}
