// Taiwan's status: the two independence bars shared by the US game and the China game.
// Rules in src/systems/taiwan.js; shown on the Journal 🇹🇼 tab and the Taiwan Diplo panel. Game approximations.
//
// 💭 Independence wish (0–100): what people in Taiwan want. Each of the 22 regions has its own wish:
//    the national base minus its political lean (data/countries/tw.js `ideo`) × regionPull, so the south
//    (Tainan, Kaohsiung) wants it more and Kinmen and Matsu less. The bar is the population average.
//    With nothing done it drifts up `drift` points a month.
// 🏛️ Actual independence (0–100): what the world accepts. It starts at 20 (own government, army and
//    currency, about 12 countries recognise it, no UN seat) and moves only when Taiwan takes a step.
//    Taiwan takes the first step in this list whose needs hold, at a month end, at most one per `stepGap`
//    days. No random numbers, so the same play gives the same result.
export default {
  start: { wish: 50, actual: 20 },
  regionPull: 0.5,     // wish points per point of regional lean (lean −14 → +7 wish)
  drift: 0.125,        // wish points a month with nothing done (+1.5 a year)
  stepGap: 360,        // days between two steps
  // Each step: wish = national wish needed · after = steps that must come first · times = how often it can
  // happen · need = an outside condition (src/systems/taiwan.js taiwanNeed) · add = actual independence gained.
  steps: [
    { id: "referendum", icon: "🗳️", name: "Sovereignty referendum", wish: 60, add: 10,
      text: "Taiwan votes on whether its future is for its own people to decide." },
    { id: "constitution", icon: "📜", name: "New name and constitution", wish: 70, after: ["referendum"], add: 10,
      text: "Taiwan adopts a new constitution under its own name." },
    { id: "recognition", icon: "🌐", name: "New recognitions", wish: 60, times: 3, add: 5,
      text: "More countries open embassies in Taipei." },
    { id: "usrecog", icon: "🇺🇸", name: "US recognition", wish: 70, need: "usRecognises", add: 15,
      text: "The United States formally recognises Taiwan." },
    { id: "unobserver", icon: "🇺🇳", name: "UN observer status", wish: 65, add: 10,
      text: "Taiwan gains observer status at the United Nations." },
    { id: "unseat", icon: "🇺🇳", name: "Full UN seat", wish: 65, after: ["referendum", "constitution", "recognition", "usrecog", "unobserver"],
      need: "noVeto", add: 20, text: "Taiwan takes a seat in the UN General Assembly." },
  ],
  // What each step costs the side that does not want it.
  stepFx: {
    us: { rel: { cn: -4 } },   // US game: Beijing blames Washington a little
    cn: { confidence: -3 },     // China game: ⭐ Party confidence (unless China supports independence)
  },
};
