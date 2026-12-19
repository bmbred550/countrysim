// Boot: build the engine, load and check the country data, load the systems and screens, then load the
// game core (src/game-core.js), a classic script that reaches the engine through window.Engine and the
// data through window.GameData.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=60";
import * as save from "./engine/save.js?v=60";
import { createBus } from "./engine/events.js?v=60";
import { createClock } from "./engine/clock.js?v=60";
import { validateCountry } from "../data/schema.js?v=60";
import us from "../data/countries/us.js?v=60";
import mx from "../data/countries/mx.js?v=60";
import cn from "../data/countries/cn.js?v=60";
import de from "../data/countries/de.js?v=60";
import tw from "../data/countries/tw.js?v=60";
import { createGovernment } from "./gov/index.js?v=60";
import world from "../data/world/world.js?v=60";
import laws from "../data/laws.js?v=60";
import education from "../data/education.js?v=60";
import journal from "../data/journal.js?v=60";
import chinaPlay from "../data/china-play.js?v=60";
import taiwan from "../data/taiwan.js?v=60";
import taiwanPlay from "../data/taiwan-play.js?v=60";
import twLaws from "../data/tw-laws.js?v=60";
import aiProfiles from "../data/ai/profiles.js?v=60";
import stories from "../data/stories/stories.js?v=60";
import { ART, artForEventText } from "../data/art.js?v=60";
import { initWorld, registerTiers } from "./sim/tiers.js?v=60";
// Game systems (rules). Each publishes its functions on window.
import "./systems/influence.js?v=60";
import "./systems/economy.js?v=60";
import "./systems/budget.js?v=60";
import "./systems/education.js?v=60";
import "./systems/investment.js?v=60";
import "./systems/values.js?v=60";
import "./systems/lean.js?v=60";
import "./systems/elections.js?v=60";
import "./systems/impeachment.js?v=60";
import "./systems/immigration.js?v=60";
import "./systems/equity.js?v=60";
import "./systems/diplomacy.js?v=60";
import "./systems/intel.js?v=60";
import "./systems/military.js?v=60";
import "./systems/partners.js?v=60";
import "./systems/congress.js?v=60";
import "./systems/war.js?v=60";
import "./systems/journal.js?v=60";
import "./systems/taiwan.js?v=60";
import "./systems/china.js?v=60";
import "./systems/taiwan-play.js?v=60";
import "./systems/tw-legislature.js?v=60";
// Computer-run countries (src/ai/) and the Global Journal (src/stories/): kept in their own folders.
import "./ai/engine.js?v=60";
import "./ai/actions.js?v=60";
import "./stories/stories.js?v=60";
// Screens. Each publishes its functions on window.
import "./ui/map-palette.js?v=60";
import "./ui/hud.js?v=60";
import "./ui/icons.js?v=60";
import "./ui/postcard.js?v=60";
import "./ui/motion.js?v=60";
import "./ui/sheet.js?v=60";
import "./ui/values.js?v=60";
import "./ui/state.js?v=60";
import "./ui/budget.js?v=60";
import "./ui/economy.js?v=60";
import "./ui/menu.js?v=60";
import "./ui/invest.js?v=60";
import "./ui/diplomacy.js?v=60";
import "./ui/picker.js?v=60";
import "./ui/partners.js?v=60";
import "./ui/war.js?v=60";
import "./ui/education.js?v=60";
import "./ui/dossier.js?v=60";
import "./ui/politics.js?v=60";
import "./ui/congress.js?v=60";
import "./ui/journal.js?v=60";
import "./stories/ui.js?v=60";
import "./ui/taiwan.js?v=60";
import "./ui/taiwan-play.js?v=60";
import "./ui/tw-legislature.js?v=60";
import "./ui/china.js?v=60";
import "./ui/start.js?v=60";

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
// Midnight Atlas painting paths (data/art.js, relative to index.html) for the screens.
Object.assign(window, { ART, artForEventText });
window.GameData = { countries, validateCountry, problems, laws, education, chinaPlay, journal, taiwan, taiwanPlay, twLaws, ai: aiProfiles, stories };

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
core.src = "src/game-core.js?v=60";
core.async = false;
document.body.appendChild(core);
