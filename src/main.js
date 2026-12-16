// Boot: build the engine, load and check the country data, load the systems and screens, then load the
// game core (src/game-core.js), a classic script that reaches the engine through window.Engine and the
// data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=38";
import * as save from "./engine/save.js?v=38";
import { createBus } from "./engine/events.js?v=38";
import { createClock } from "./engine/clock.js?v=38";
import { validateCountry } from "../data/schema.js?v=38";
import us from "../data/countries/us.js?v=38";
import mx from "../data/countries/mx.js?v=38";
import cn from "../data/countries/cn.js?v=38";
import de from "../data/countries/de.js?v=38";
import tw from "../data/countries/tw.js?v=38";
import { createGovernment } from "./gov/index.js?v=38";
import world from "../data/world/world.js?v=38";
import laws from "../data/laws.js?v=38";
import education from "../data/education.js?v=38";
import journal from "../data/journal.js?v=38";
import chinaPlay from "../data/china-play.js?v=38";
import { initWorld, registerTiers } from "./sim/tiers.js?v=38";
// Game systems (rules). Each publishes its functions on window.
import "./systems/influence.js?v=38";
import "./systems/economy.js?v=38";
import "./systems/budget.js?v=38";
import "./systems/education.js?v=38";
import "./systems/investment.js?v=38";
import "./systems/values.js?v=38";
import "./systems/lean.js?v=38";
import "./systems/elections.js?v=38";
import "./systems/impeachment.js?v=38";
import "./systems/immigration.js?v=38";
import "./systems/equity.js?v=38";
import "./systems/diplomacy.js?v=38";
import "./systems/intel.js?v=38";
import "./systems/military.js?v=38";
import "./systems/partners.js?v=38";
import "./systems/congress.js?v=38";
import "./systems/war.js?v=38";
import "./systems/journal.js?v=38";
import "./systems/china.js?v=38";
// Screens. Each publishes its functions on window.
import "./ui/hud.js?v=38";
import "./ui/sheet.js?v=38";
import "./ui/values.js?v=38";
import "./ui/state.js?v=38";
import "./ui/budget.js?v=38";
import "./ui/economy.js?v=38";
import "./ui/menu.js?v=38";
import "./ui/invest.js?v=38";
import "./ui/diplomacy.js?v=38";
import "./ui/partners.js?v=38";
import "./ui/war.js?v=38";
import "./ui/education.js?v=38";
import "./ui/dossier.js?v=38";
import "./ui/politics.js?v=38";
import "./ui/congress.js?v=38";
import "./ui/journal.js?v=38";
import "./ui/china.js?v=38";
import "./ui/start.js?v=38";

const bus = createBus();
window.Engine = {
  rng: createRng(),
  seedFromUrl,
  save,
  bus,
  clock: createClock(bus),
};

const countries = { us, mx, cn, de, tw };
const problems = Object.values(countries).flatMap(validateCountry);
window.GameData = { countries, validateCountry, problems, laws, education, chinaPlay, journal };

// The player's country and its government rules (election cycle, game length, votes needed to win).
if (!problems.length) {
  window.GameData.home = "us";
  window.GameData.foreign = "mx";
  window.Engine.gov = createGovernment(countries.us);
  window.Engine.createGovernment = createGovernment;
  // Partner countries: the player deals with them but does not play them (yet). Their national totals
  // join the world tier's monthly majors, so the background world model keeps covering them.
  window.GameData.partners = ["cn", "de", "tw"];
  const partnerMajors = window.GameData.partners.map((id) => {
    const c = countries[id];
    return { id, name: c.name, flag: c.flag, government: c.government.type, pop: c.national.pop, gdp: c.national.gdp, growth: c.national.growth };
  });
  const worldData = { majors: [...partnerMajors, ...world.majors], blocs: world.blocs };
  window.GameData.world = worldData;
  window.Engine.initWorld = () => initWorld(worldData);
  registerTiers(window.Engine.clock, worldData);
  window.registerPartners(window.Engine.clock);
  window.registerCongress(window.Engine.clock);
  window.registerWar(window.Engine.clock);
  window.registerJournal(window.Engine.clock);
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
core.src = "src/game-core.js?v=38";
core.async = false;
document.body.appendChild(core);
