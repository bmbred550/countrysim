// Boot: build the engine, load and check the country data, then load the game script that still
// lives in src/legacy-main.js. The legacy script is a classic script and reaches the engine through
// window.Engine and the data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=10";
import * as save from "./engine/save.js?v=10";
import { createBus } from "./engine/events.js?v=10";
import { createClock } from "./engine/clock.js?v=10";
import { validateCountry } from "../data/schema.js?v=10";
import us from "../data/countries/us.js?v=10";
import mx from "../data/countries/mx.js?v=10";
// Game systems moved out of src/legacy-main.js. Each publishes its functions on window.
import "./systems/influence.js?v=10";
import "./systems/economy.js?v=10";
import "./systems/budget.js?v=10";
import "./systems/investment.js?v=10";
import "./systems/values.js?v=10";
import "./systems/lean.js?v=10";
import "./systems/elections.js?v=10";
import "./systems/impeachment.js?v=10";
import "./systems/immigration.js?v=10";
import "./systems/equity.js?v=10";
import "./systems/diplomacy.js?v=10";
import "./systems/intel.js?v=10";
import "./systems/military.js?v=10";

const bus = createBus();
window.Engine = {
  rng: createRng(),
  seedFromUrl,
  save,
  bus,
  clock: createClock(bus),
};

const countries = { us, mx };
const problems = Object.values(countries).flatMap(validateCountry);
window.GameData = { countries, validateCountry, problems };

if (problems.length) {
  // Broken data: say what is wrong instead of showing a blank or half-working game.
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;inset:0;z-index:9999;margin:0;padding:16px;overflow:auto;background:#200;color:#fdd;font:14px/1.5 monospace;white-space:pre-wrap";
  box.textContent = "Country data problems — the game cannot start:\n\n" + problems.join("\n");
  document.body.appendChild(box);
  throw new Error("Country data problems: " + problems.join("; "));
}

const legacy = document.createElement("script");
legacy.src = "src/legacy-main.js?v=10";
legacy.async = false;
document.body.appendChild(legacy);
