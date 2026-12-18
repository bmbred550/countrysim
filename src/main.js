// Boot: build the engine, load and check the country data, load the systems and screens, then load the
// game core (src/game-core.js), a classic script that reaches the engine through window.Engine and the
// data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=45";
import * as save from "./engine/save.js?v=45";
import { createBus } from "./engine/events.js?v=45";
import { createClock } from "./engine/clock.js?v=45";
import { validateCountry } from "../data/schema.js?v=45";
import us from "../data/countries/us.js?v=45";
import mx from "../data/countries/mx.js?v=45";
import cn from "../data/countries/cn.js?v=45";
import de from "../data/countries/de.js?v=45";
import tw from "../data/countries/tw.js?v=45";
import { createGovernment } from "./gov/index.js?v=45";
import world from "../data/world/world.js?v=45";
import laws from "../data/laws.js?v=45";
import education from "../data/education.js?v=45";
import journal from "../data/journal.js?v=45";
import chinaPlay from "../data/china-play.js?v=45";
import taiwan from "../data/taiwan.js?v=45";
import taiwanPlay from "../data/taiwan-play.js?v=45";
import { initWorld, registerTiers } from "./sim/tiers.js?v=45";
// Game systems (rules). Each publishes its functions on window.
import "./systems/influence.js?v=45";
import "./systems/economy.js?v=45";
import "./systems/budget.js?v=45";
import "./systems/education.js?v=45";
import "./systems/investment.js?v=45";
import "./systems/values.js?v=45";
import "./systems/lean.js?v=45";
import "./systems/elections.js?v=45";
import "./systems/impeachment.js?v=45";
import "./systems/immigration.js?v=45";
import "./systems/equity.js?v=45";
import "./systems/diplomacy.js?v=45";
import "./systems/intel.js?v=45";
import "./systems/military.js?v=45";
import "./systems/partners.js?v=45";
import "./systems/congress.js?v=45";
import "./systems/war.js?v=45";
import "./systems/journal.js?v=45";
import "./systems/taiwan.js?v=45";
import "./systems/china.js?v=45";
import "./systems/taiwan-play.js?v=45";
// Screens. Each publishes its functions on window.
import "./ui/map-palette.js?v=45";
import "./ui/hud.js?v=45";
import "./ui/sheet.js?v=45";
import "./ui/values.js?v=45";
import "./ui/state.js?v=45";
import "./ui/budget.js?v=45";
import "./ui/economy.js?v=45";
import "./ui/menu.js?v=45";
import "./ui/invest.js?v=45";
import "./ui/diplomacy.js?v=45";
import "./ui/picker.js?v=45";
import "./ui/partners.js?v=45";
import "./ui/war.js?v=45";
import "./ui/education.js?v=45";
import "./ui/dossier.js?v=45";
import "./ui/politics.js?v=45";
import "./ui/congress.js?v=45";
import "./ui/journal.js?v=45";
import "./ui/taiwan.js?v=45";
import "./ui/taiwan-play.js?v=45";
import "./ui/china.js?v=45";
import "./ui/start.js?v=45";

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
window.GameData = { countries, validateCountry, problems, laws, education, chinaPlay, journal, taiwan, taiwanPlay };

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
  window.registerTaiwan(window.Engine.clock);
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
core.src = "src/game-core.js?v=45";
core.async = false;
document.body.appendChild(core);
