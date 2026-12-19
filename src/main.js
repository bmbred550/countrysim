// Boot: build the engine, load and check the country data, load the systems and screens, then load the
// game core (src/game-core.js), a classic script that reaches the engine through window.Engine and the
// data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=70";
import * as save from "./engine/save.js?v=70";
import { createBus } from "./engine/events.js?v=70";
import { createClock } from "./engine/clock.js?v=70";
import { createModes } from "./engine/modes.js?v=70";
import chinaEngine from "./modes/china.js?v=70";
import taiwanEngine from "./modes/taiwan.js?v=70";
import { validateCountry, validateWorld } from "../data/schema.js?v=70";
import us from "../data/countries/us.js?v=70";
import mx from "../data/countries/mx.js?v=70";
import cn from "../data/countries/cn.js?v=70";
import de from "../data/countries/de.js?v=70";
import tw from "../data/countries/tw.js?v=70";
import { createGovernment } from "./gov/index.js?v=70";
import world from "../data/world/countries.js?v=70";
import worldDiplomacy from "../data/world/diplomacy.js?v=70";
import laws from "../data/laws.js?v=70";
import education from "../data/education.js?v=70";
import journal from "../data/journal.js?v=70";
import chinaPlay from "../data/china-play.js?v=70";
import taiwan from "../data/taiwan.js?v=70";
import taiwanPlay from "../data/taiwan-play.js?v=70";
import twLaws from "../data/tw-laws.js?v=70";
import aiProfiles from "../data/ai/profiles.js?v=70";
import stories from "../data/stories/stories.js?v=70";
import { ART, artForEventText } from "../data/art.js?v=70";
import { initWorld, registerTiers, tierWorld } from "./sim/tiers.js?v=70";
// Game systems (rules). Each publishes its functions on window.
import "./systems/influence.js?v=70";
import "./systems/economy.js?v=70";
import "./systems/budget.js?v=70";
import "./systems/sectors.js?v=70";
import "./systems/education.js?v=70";
import "./systems/investment.js?v=70";
import "./systems/values.js?v=70";
import "./systems/lean.js?v=70";
import "./systems/elections.js?v=70";
import "./systems/impeachment.js?v=70";
import "./systems/immigration.js?v=70";
import "./systems/equity.js?v=70";
import "./systems/diplomacy.js?v=70";
import "./systems/intel.js?v=70";
import "./systems/military.js?v=70";
import "./systems/partners.js?v=70";
import "./systems/legislature.js?v=70";
import "./systems/congress.js?v=70";
import "./systems/war.js?v=70";
import "./systems/journal.js?v=70";
import "./systems/taiwan.js?v=70";
import "./systems/china.js?v=70";
import "./systems/taiwan-play.js?v=70";
import "./systems/tw-legislature.js?v=70";
// Computer-run countries (src/ai/) and the Global Journal (src/stories/): kept in their own folders.
import "./ai/engine.js?v=70";
import "./ai/actions.js?v=70";
import "./stories/stories.js?v=70";
import "./stories/approaches.js?v=70";
// Screens. Each publishes its functions on window.
import "./ui/map-palette.js?v=70";
import "./ui/hud.js?v=70";
import "./ui/icons.js?v=70";
import "./ui/postcard.js?v=70";
import "./ui/motion.js?v=70";
import "./ui/sheet.js?v=70";
import "./ui/values.js?v=70";
import "./ui/state.js?v=70";
import "./ui/budget.js?v=70";
import "./ui/economy.js?v=70";
import "./ui/menu.js?v=70";
import "./ui/invest.js?v=70";
import "./ui/diplomacy.js?v=70";
import "./ui/picker.js?v=70";
import "./ui/partners.js?v=70";
import "./ui/war.js?v=70";
import "./ui/education.js?v=70";
import "./ui/dossier.js?v=70";
import "./ui/politics.js?v=70";
import "./ui/congress.js?v=70";
import "./ui/journal.js?v=70";
import "./stories/ui.js?v=70";
import "./ui/taiwan.js?v=70";
import "./ui/taiwan-play.js?v=70";
import "./ui/tw-legislature.js?v=70";
import "./ui/china.js?v=70";
import "./ui/start.js?v=70";

const bus = createBus();
window.Engine = {
  rng: createRng(),
  seedFromUrl,
  save,
  bus,
  clock: createClock(bus),
  modes: createModes(),
};
// Game engines other than the classic one (which src/game-core.js registers itself). A country picks one in
// its data file (`play.engine`).
window.Engine.modes.register("china", chinaEngine);
window.Engine.modes.register("taiwan", taiwanEngine);

const countries = { us, mx, cn, de, tw };
const problems = validateWorld(world, countries);
// Every detailed country file takes its national totals from the world list (one source for the numbers).
const worldById = {};
world.countries.forEach((c) => { worldById[c.id] = c; });
for (const id in countries) {
  const w = worldById[id];
  if (w) countries[id].national = { pop: w.pop, gdp: w.gdp, growth: w.growth };
}
problems.push(...Object.values(countries).flatMap(validateCountry));
// Midnight Atlas painting paths (data/art.js, relative to index.html) for the screens.
Object.assign(window, { ART, artForEventText });
window.GameData = { countries, validateCountry, validateWorld, worldDiplomacy, problems, laws, education, chinaPlay, journal, taiwan, taiwanPlay, twLaws, ai: aiProfiles, stories };

// The player's country and its government rules (election cycle, game length, votes needed to win).
if (!problems.length) {
  window.GameData.home = "us";
  // The classic game's budget sectors come from the home country's data file (src/systems/budget.js).
  window.BUDGET_CATS = countries[window.GameData.home].budget.sectors;
  window.GameData.foreign = "mx";
  window.Engine.gov = createGovernment(countries.us);
  window.Engine.createGovernment = createGovernment;
  // Partner countries: every detailed country file other than the two played in full (home and foreign).
  // The player deals with them; China and Taiwan are also playable in their own modes.
  window.GameData.partners = Object.keys(countries).filter((id) => id !== window.GameData.home && id !== window.GameData.foreign);
  // The world tier: every country in the world list not simulated in full detail (partners always monthly).
  const tiers = tierWorld(world.countries, [window.GameData.home, window.GameData.foreign], window.GameData.partners);
  const worldData = { countries: world.countries, blocs: world.blocs, byId: worldById, majors: tiers.majors, minors: tiers.minors };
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
core.src = "src/game-core.js?v=70";
core.async = false;
document.body.appendChild(core);
