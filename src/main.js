// Boot: build the engine, load and check the country data, load the systems and screens, then load the
// game core (src/game-core.js), a classic script that reaches the engine through window.Engine and the
// data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=12";
import * as save from "./engine/save.js?v=12";
import { createBus } from "./engine/events.js?v=12";
import { createClock } from "./engine/clock.js?v=12";
import { validateCountry } from "../data/schema.js?v=12";
import us from "../data/countries/us.js?v=12";
import mx from "../data/countries/mx.js?v=12";
import { createGovernment } from "./gov/index.js?v=12";
// Game systems (rules). Each publishes its functions on window.
import "./systems/influence.js?v=12";
import "./systems/economy.js?v=12";
import "./systems/budget.js?v=12";
import "./systems/investment.js?v=12";
import "./systems/values.js?v=12";
import "./systems/lean.js?v=12";
import "./systems/elections.js?v=12";
import "./systems/impeachment.js?v=12";
import "./systems/immigration.js?v=12";
import "./systems/equity.js?v=12";
import "./systems/diplomacy.js?v=12";
import "./systems/intel.js?v=12";
import "./systems/military.js?v=12";
// Screens. Each publishes its functions on window.
import "./ui/hud.js?v=12";
import "./ui/sheet.js?v=12";
import "./ui/values.js?v=12";
import "./ui/state.js?v=12";
import "./ui/budget.js?v=12";
import "./ui/economy.js?v=12";
import "./ui/menu.js?v=12";
import "./ui/invest.js?v=12";
import "./ui/diplomacy.js?v=12";
import "./ui/dossier.js?v=12";
import "./ui/politics.js?v=12";
import "./ui/start.js?v=12";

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

// The player's country and its government rules (election cycle, game length, votes needed to win).
if (!problems.length) {
  window.GameData.home = "us";
  window.GameData.foreign = "mx";
  window.Engine.gov = createGovernment(countries.us);
  window.Engine.createGovernment = createGovernment;
}

if (problems.length) {
  // Broken data: say what is wrong instead of showing a blank or half-working game.
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;inset:0;z-index:9999;margin:0;padding:16px;overflow:auto;background:#200;color:#fdd;font:14px/1.5 monospace;white-space:pre-wrap";
  box.textContent = "Country data problems — the game cannot start:\n\n" + problems.join("\n");
  document.body.appendChild(box);
  throw new Error("Country data problems: " + problems.join("; "));
}

const core = document.createElement("script");
core.src = "src/game-core.js?v=12";
core.async = false;
document.body.appendChild(core);
