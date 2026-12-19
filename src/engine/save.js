// Versioned save format. The game keeps one slot in localStorage.
// When the saved shape changes: bump SAVE_VERSION and add UPGRADES[oldVersion],
// a function that turns a save of that version into the next one.

export const SAVE_KEY = "countrysim.save";
export const SAVE_VERSION = 9;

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
  // Version 6 → 7 (world plan stage 4): the per-country fields of a US game (valuesUS/MX, vStrUS/MX, usIdeo,
  // mexGovIdeo, mexShiftCount, relation) move into G.nations[id] and G.relations["a|b"]. The ids come from the
  // game data (home and foreign country). China and Taiwan games had none of these fields and are left as they are.
  6: (d) => {
    const G = d.G, D = globalThis.GameData;
    if (G && G.valuesUS !== undefined && D) {
      const h = D.home, f = D.foreign, key = h < f ? h + "|" + f : f + "|" + h;
      G.nations = {
        [h]: { ideo: G.usIdeo, values: G.valuesUS, vStr: G.vStrUS },
        [f]: { ideo: G.mexGovIdeo, values: G.valuesMX, vStr: G.vStrMX, shifts: G.mexShiftCount || 0 },
      };
      G.relations = { [key]: G.relation };
      for (const k of ["usIdeo", "valuesUS", "vStrUS", "mexGovIdeo", "valuesMX", "vStrMX", "mexShiftCount", "relation"]) delete G[k];
    }
    d.saveVersion = 7;
    return d;
  },
  // Version 7 → 8 (world plan stage 5c): a China or Taiwan game's own state moves into the played country's
  // record G.nations[G.mode]: provinces/regions (cnProv, twReg → regions), the Legislative Yuan (twLeg →
  // legislature), the US action cooldowns (usCd → cd) and China's base-relation shift (cnBaseAdj → relAdj.cn).
  7: (d) => {
    const G = d.G;
    if (G && G.mode && (G.cnProv || G.twReg)) {
      const me = { regions: G.cnProv || G.twReg };
      if (G.twLeg) me.legislature = G.twLeg;
      if (G.usCd) me.cd = G.usCd;
      if (G.cnBaseAdj != null) me.relAdj = { cn: G.cnBaseAdj };
      G.nations = Object.assign(G.nations || {}, { [G.mode]: me });
      for (const k of ["cnProv", "twReg", "twLeg", "usCd", "cnBaseAdj"]) delete G[k];
    }
    d.saveVersion = 8;
    return d;
  },
  // Version 8 → 9 (world plan stage 5d): every relation moves into the pair table G.relations["a|b"]: a US game's
  // partner and contact relations (G.partners[pid].rel) and a China or Taiwan game's G.rel[pid].
  8: (d) => {
    const G = d.G, D = globalThis.GameData;
    const key = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
    if (G) {
      const me = G.mode || (D && D.home);
      G.relations = G.relations || {};
      if (G.rel) { for (const pid in G.rel) G.relations[key(me, pid)] = G.rel[pid]; delete G.rel; }
      if (G.partners && me) for (const pid in G.partners) {
        const p = G.partners[pid];
        if (p && p.rel !== undefined) { if (p.init) G.relations[key(me, pid)] = p.rel; delete p.rel; }
      }
    }
    d.saveVersion = 9;
    return d;
  },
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
