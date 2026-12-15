// Government types. createGovernment(country) turns a country's data into the rules the game core
// uses for leadership and elections. Only presidential systems are playable so far; parliamentary
// (Germany prototype) and one-party (China prototype) come later in the roadmap.
import { presidential } from "./presidential.js?v=17";

const TYPES = {
  presidential,
  parliamentary: () => { throw new Error("Parliamentary government is not implemented yet (planned with the Germany prototype)."); },
  "one-party": () => { throw new Error("One-party government is not implemented yet (planned with the China prototype)."); },
};

export function createGovernment(country) {
  const make = TYPES[country.government.type];
  if (!make) throw new Error("Unknown government type: " + country.government.type);
  return make(country);
}
