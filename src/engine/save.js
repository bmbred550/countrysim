// Versioned save format. The game keeps one slot in localStorage.
// When the saved shape changes: bump SAVE_VERSION and add UPGRADES[oldVersion],
// a function that turns a save of that version into the next one.

export const SAVE_KEY = "countrysim.save";
export const SAVE_VERSION = 1;

export const UPGRADES = {
  // 1: (d) => { /* change d from version 1 to 2 */ d.saveVersion = 2; return d; },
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
