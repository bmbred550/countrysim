// Boot: build the engine, then load the game script that still lives in src/legacy-main.js.
// The legacy script is a classic script and reaches the engine through window.Engine.
// Keep every ?v= number in index.html and src/ the same; bump it in each PR that changes a file.
import { createRng, seedFromUrl } from "./engine/rng.js?v=6";
import * as save from "./engine/save.js?v=6";
import { createBus } from "./engine/events.js?v=6";
import { createClock } from "./engine/clock.js?v=6";

const bus = createBus();
window.Engine = {
  rng: createRng(),
  seedFromUrl,
  save,
  bus,
  clock: createClock(bus),
};

const legacy = document.createElement("script");
legacy.src = "src/legacy-main.js?v=6";
legacy.async = false;
document.body.appendChild(legacy);
