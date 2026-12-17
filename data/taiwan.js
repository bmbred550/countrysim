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
  // Standing policies on Taiwan, shown on the Journal 🇹🇼 tab (and 🇨🇳 tab). Switch at most once per `gap`
  // days for ◆`cost`. once = applied on switching · relMo = monthly push on relations (partner drift, so it
  // settles about 10× (US game) or 50× (China game) higher while the policy holds) · wishMo = extra wish a month ·
  // conf = China game ⭐ target part while it holds · stepGap = days between Taiwan's steps while it holds.
  policies: {
    cn: { cost: 1, gap: 360, start: "none", options: [
      { id: "none", icon: "🤐", name: "Do nothing", text: "The wish drifts up and Taiwan takes steps by itself; each step costs ⭐3." },
      { id: "claim", icon: "🇨🇳", name: "Claim it", conf: 3, once: { rel: { us: -6, de: -4 } }, relMo: { us: -0.16, de: -0.1 },
        text: "Unlocks incentives, drills and a blockade threat. China vetoes a UN seat. 🇺🇸🇩🇪 cool." },
      { id: "support", icon: "🕊️", name: "Support independence", conf: -6, wishMo: 0.15, once: { rel: { us: 6, de: 5 }, confidence: -6 }, relMo: { us: 0.2, de: 0.16 },
        stepGap: 180, text: "The wish rises faster; no veto, steps twice as often and cost no ⭐. A big ⭐ hit. 🇺🇸🇩🇪 warm." } ] },
    us: { cost: 1, gap: 360, start: "ambiguity", options: [
      { id: "ambiguity", icon: "🌫️", name: "Strategic ambiguity", text: "The bars move only with time." },
      { id: "taipei", icon: "🛡️", name: "Back Taipei", wishMo: 0.1, once: { rel: { cn: -6, tw: 5 } }, relMo: { cn: -0.4, tw: 0.4 },
        text: "Wish rises faster; you can recognise Taiwan. 🇨🇳 cools." },
      { id: "beijing", icon: "🤝", name: "Back Beijing", wishMo: -0.1, once: { rel: { cn: 5, tw: -6 } }, relMo: { cn: 0.4, tw: -0.4 },
        text: "Wish falls slowly. 🇨🇳 warms, 🇹🇼 cools." } ] },
  },
  // China-game actions on Taiwan (each with its own cooldown in days). `policy` = the policy it needs.
  // fx uses the Journal's effect keys (src/systems/journal.js journalApply); delay = Taiwan's next step waits a year.
  cnActions: [
    { id: "incentives", icon: "🎁", name: "Cross-strait incentives", policy: "claim", inf: 2, cash: 4, cd: 180, fx: { wish: -2.5 } },
    { id: "drills", icon: "🚢", name: "Military drills", policy: "claim", inf: 1, cd: 180, fx: { wish: 2, confidence: 3, rel: { us: -8, de: -4 } } },
    { id: "blockade", icon: "⚓", name: "Blockade threat", policy: "claim", inf: 3, cd: 360, delay: true, fx: { wish: 4, confidence: 5, rel: { us: -15, de: -10 } } },
    { id: "sponsor", icon: "🌐", name: "Sponsor recognitions", policy: "support", inf: 2, cd: 360, now: true, fx: { rel: { us: 3, de: 3 } } },
  ],
  // China game, Diplo with Taiwan: wish change when Beijing holds a summit, starts a trade deal or puts on tariffs.
  cnDiploWish: { summit: -1, deal: -2, tariff: 2 },
  // China game, mainland investment in a Taiwan region (Map 🇹🇼 / Provinces 🇹🇼): $bn per tap, needed relation,
  // the region's wish change (×decay for each earlier tap there) and the relation change.
  cnInvest: { amount: 5, needRel: -60, wish: -1.5, decay: 0.8, rel: 1 },
  // US game: formal recognition (needs the Back Taipei policy).
  usRecognise: { inf: 4, fx: { rel: { cn: -25, tw: 10 } } },
  // When actual independence reaches 100.
  full: { cn: { confidence: -20 }, cnPart: -10, us: { rel: { cn: -10 } } },
  // What each step costs the side that does not want it.
  stepFx: {
    us: { rel: { cn: -4 } },   // US game: Beijing blames Washington a little
    cn: { confidence: -3 },     // China game: ⭐ Party confidence (unless China supports independence)
  },
};
