// Journal: goals and special events for each country (src/systems/journal.js, screen src/ui/journal.js).
// Game approximations and invented scenarios, written to stay neutral between parties and countries.
//
// Every entry: id · c = journal tab ("us", "mx", "cn", "de", "tw") · icon · name · text.
//   req: partner id the entry needs (hidden while that country is not in the game).
//   mode: "cn" for entries shown only in a China game (G.mode === "cn"), "tw" only in a Taiwan game; default = US games.
//
// kind "goal": the player chooses to pursue it (costs ◆ cost). From then on, at each month end, every line
//   of `need` must hold for `months` month ends in a row before `days` run out → `reward`, else `fail`.
//   need lines: { m: metric, min, max } or { m, up } = at least `up` above the value when pursued.
//   A goal that is not pursued shows its progress and does nothing.
// kind "event": opens at a month end once the game month is ≥ `from`, every `need` line holds and the
//   `after` flag is set (if any). The player has `days` (default 90) to pick a choice; unanswered, it lapses
//   with no effect. A choice may set a `flag` that opens later events.
//
// Metrics (src/systems/journal.js journalMetric): net ($bn/mo budget balance) · infl · unemp · growth ·
//   raw (raw-material price index) · flow (immigration index) · hc (human capital) · uni (🎓 Universities stock) ·
//   green (green stock) · approval · mxRel · south (avg US share % in Chiapas, Oaxaca, Guerrero) ·
//   mxMatch (social values shared with Mexico, 0–8) · sec (Security budget %) · infra (Infrastructure %) ·
//   rel_<pid> (partner relation) · deal_<pid>_<action> (1 while that partner deal/tariff/control runs).
//
// Effects (fx): inf ◆ · cash $bn · approval · conf (business confidence) · heat (scandal) · griev (Mexican
//   grievance) · mxRel · green · rel {pid: pts} · goodwill {pid: pts, baseline, capped at 15 like summits} ·
//   lean {state: pts} toward the president's party (slow structural lean).
// China-game effects (mode "cn"): confidence (⭐ Party confidence) · happy (national happiness).

export default [
  // ---------------------------------------------------------------- 🇺🇸 United States
  { id: "us_books", c: "us", kind: "goal", icon: "⚖️", name: "Balance the books",
    text: "Run a budget surplus for six months in a row.",
    need: [{ m: "net", min: 0 }], months: 6, days: 720, cost: 1,
    reward: { inf: 3, conf: 8 }, fail: { inf: -2 } },
  { id: "us_prices", c: "us", kind: "goal", icon: "🔥", name: "Steady prices",
    text: "Hold inflation between 1.5% and 3% for six months in a row.",
    need: [{ m: "infl", min: 1.5, max: 3 }], months: 6, days: 720, cost: 1,
    reward: { inf: 3, conf: 6 }, fail: { inf: -2 } },
  { id: "us_jobs", c: "us", kind: "goal", icon: "👷", name: "Full employment",
    text: "Keep unemployment at 4.2% or lower for four months in a row.",
    need: [{ m: "unemp", max: 4.2 }], months: 4, days: 720, cost: 1,
    reward: { inf: 2, lean: { MI: 1, PA: 1, WI: 1, OH: 1 } }, fail: { inf: -2 } },
  { id: "us_border", c: "us", kind: "goal", icon: "🚧", name: "Orderly border",
    text: "Bring the immigration flow to 75 or below for six months in a row.",
    need: [{ m: "flow", max: 75 }], months: 6, days: 720, cost: 1,
    reward: { inf: 3, heat: -5 }, fail: { inf: -2, heat: 4 } },
  { id: "us_skills", c: "us", kind: "goal", icon: "🎓", name: "Skills nation",
    text: "Raise human capital 5 points above where it is when you start.",
    need: [{ m: "hc", up: 5 }], months: 1, days: 1080, cost: 1,
    reward: { inf: 3, conf: 6 }, fail: { inf: -2 } },
  { id: "us_green", c: "us", kind: "goal", icon: "🌱", name: "Clean-energy build-out",
    text: "Build the green-industry stock to 45.",
    need: [{ m: "green", min: 45 }], months: 1, days: 1080, cost: 1,
    reward: { inf: 2, lean: { CA: 1, NV: 1, AZ: 1, CO: 1 } }, fail: { inf: -2 } },
  { id: "us_energy", c: "us", kind: "goal", icon: "⛽", name: "Cheap energy",
    text: "Push the raw-material price index to 92 or below for four months in a row.",
    need: [{ m: "raw", max: 92 }], months: 4, days: 720, cost: 1,
    reward: { inf: 2, lean: { TX: 1, PA: 1, WV: 1, ND: 1 } }, fail: { inf: -2 } },

  { id: "us_jubilee", c: "us", kind: "event", icon: "🎆", name: "National jubilee", from: 5,
    text: "The country marks a round-number anniversary of its founding. How big a party?",
    choices: [
      { label: "🎆 Grand celebration", fx: { cash: -6, approval: 4, inf: 1 } },
      { label: "🏛️ Modest ceremony", fx: { heat: -2 } }] },
  { id: "us_storm", c: "us", kind: "event", icon: "🌀", name: "Gulf Coast hurricane", from: 20,
    text: "A major hurricane hits Florida, Louisiana and Texas. Governors ask for federal help.",
    choices: [
      { label: "🚑 Full federal relief", fx: { cash: -10, approval: 2, lean: { FL: 1.5, LA: 1.5, TX: 1 } } },
      { label: "🤝 Share the cost with the states", fx: { cash: -4, lean: { FL: 0.5, LA: 0.5 } } },
      { label: "📋 States handle it", fx: { heat: 4, lean: { FL: -1, LA: -1, TX: -0.5 } } }] },
  { id: "us_bridge", c: "us", kind: "event", icon: "🌉", name: "Bridge collapse", from: 12,
    need: [{ m: "infra", max: 10 }],
    text: "An old interstate bridge fails. Critics point at thin infrastructure spending.",
    choices: [
      { label: "💸 Emergency rebuild", fx: { cash: -8, heat: -4 } },
      { label: "📋 Order a review", fx: { heat: 3 } }] },
  { id: "us_tech", c: "us", kind: "event", icon: "🖥️", name: "Big Tech antitrust case", from: 30,
    text: "Regulators finish a long case against the largest tech platforms. What now?",
    choices: [
      { label: "⚖️ Break them up", fx: { conf: -8, heat: -6, inf: 1 } },
      { label: "🤝 Settle for fines", fx: { cash: 12, conf: -2 } },
      { label: "🕊️ Drop the case", fx: { conf: 6, heat: 4 } }] },
  { id: "us_strike", c: "us", kind: "event", icon: "🚆", name: "National rail strike", from: 40,
    text: "Rail workers walk out over pay and schedules. Freight is piling up.",
    choices: [
      { label: "🤝 Broker a deal", cost: { inf: 2 }, fx: { conf: 4, lean: { MI: 0.5, PA: 0.5, OH: 0.5 } } },
      { label: "⚖️ Order them back to work", fx: { conf: 6, lean: { MI: -1, PA: -1, OH: -1 } } }] },

  // ---------------------------------------------------------------- 🇲🇽 Mexico
  { id: "mx_partner", c: "mx", kind: "goal", icon: "🤝", name: "North American partnership",
    text: "Keep the relation with Mexico at 40 or more for six months in a row.",
    need: [{ m: "mxRel", min: 40 }], months: 6, days: 720, cost: 1,
    reward: { griev: -15, inf: 2 }, fail: { mxRel: -5 } },
  { id: "mx_south", c: "mx", kind: "goal", icon: "🌴", name: "Lift the south",
    text: "Own an average of 10% in Chiapas, Oaxaca and Guerrero.",
    need: [{ m: "south", min: 10 }], months: 1, days: 1080, cost: 1,
    reward: { mxRel: 10, inf: 2 }, fail: { mxRel: -6 } },
  { id: "mx_values", c: "mx", kind: "goal", icon: "⚖️", name: "Shared values",
    text: "Share at least 6 of the 8 social values with Mexico for three months in a row.",
    need: [{ m: "mxMatch", min: 6 }], months: 3, days: 1080, cost: 1,
    reward: { mxRel: 8, inf: 2 }, fail: { mxRel: -4 } },

  { id: "mx_cup", c: "mx", kind: "event", icon: "⚽", name: "Co-hosted football tournament", from: 6,
    text: "The US and Mexico co-host a world football tournament. Matches sell out on both sides of the border.",
    choices: [
      { label: "🏟️ Joint opening gala", fx: { cash: -3, mxRel: 6, approval: 2 } },
      { label: "🎟️ Keep it low-key", fx: { mxRel: 2 } }] },
  { id: "mx_cartel", c: "mx", kind: "event", icon: "🚨", name: "Cartel violence in the north", from: 10,
    need: [{ m: "flow", min: 95 }],
    text: "Fighting between cartels spreads in Mexico's border states, and more people head north.",
    choices: [
      { label: "🤝 Joint task force", cost: { inf: 2 }, fx: { cash: -6, mxRel: 6, heat: -3 } },
      { label: "🎯 Unilateral strike", fx: { mxRel: -18, griev: 10, heat: 4, lean: { TX: 1, AZ: 1 } } },
      { label: "💵 Development aid", fx: { cash: -8, mxRel: 8, griev: -10 } }] },
  { id: "mx_remit", c: "mx", kind: "event", icon: "💸", name: "Remittance tax", from: 26,
    text: "Congress floats a tax on money sent home by workers from Mexico.",
    choices: [
      { label: "✅ Back the tax", fx: { cash: 6, mxRel: -10, griev: 8 } },
      { label: "❌ Oppose it", cost: { inf: 1 }, fx: { mxRel: 4 } }] },
  { id: "mx_water", c: "mx", kind: "event", icon: "💧", name: "Rio Grande water dispute", from: 44,
    text: "Drought leaves Mexico behind on water deliveries owed under the border water treaty.",
    choices: [
      { label: "🤝 Share the drought burden", fx: { mxRel: 6, lean: { TX: -1 } } },
      { label: "📜 Hold Mexico to the treaty", fx: { mxRel: -6, lean: { TX: 1 } } }] },

  // ---------------------------------------------------------------- 🇨🇳 China (seen from Washington)
  { id: "cn_truce", c: "cn", req: "cn", kind: "goal", icon: "🕊️", name: "Trade truce",
    text: "Run a trade deal with China while the relation is 15 or more, for three months in a row.",
    need: [{ m: "deal_cn_trade", min: 1 }, { m: "rel_cn", min: 15 }], months: 3, days: 720, cost: 1,
    reward: { goodwill: { cn: 3 }, conf: 6, inf: 2 }, fail: { rel: { cn: -5 } } },
  { id: "cn_tech", c: "cn", req: "cn", kind: "goal", icon: "🔬", name: "Win the tech race",
    text: "Raise the 🎓 Universities stock 8 points above where it is when you start.",
    need: [{ m: "uni", up: 8 }], months: 1, days: 1080, cost: 1,
    reward: { conf: 8, inf: 2 }, fail: { inf: -2 } },

  { id: "cn_taiwan", c: "cn", req: "cn", kind: "event", icon: "🌊", name: "The Taiwan question", from: 14,
    text: "Reports of new arms sales to Taiwan reach Beijing, which asks Washington to restate its long-standing position on Taiwan.",
    choices: [
      { label: "🌫️ Keep strategic ambiguity", fx: { rel: { cn: 2, tw: -1 } } },
      { label: "🛡️ Reassure Taipei", fx: { rel: { cn: -10, tw: 8 }, wish: 3 }, flag: "strait" },
      { label: "🤝 Reassure Beijing", cost: { inf: 2 }, fx: { rel: { cn: 8, tw: -8 }, goodwill: { cn: 2 }, wish: -3 } }] },
  { id: "cn_warning", c: "cn", req: "cn", kind: "event", icon: "🚩", name: "Beijing's red line", from: 6,
    need: [{ m: "tw_actual", min: 30 }],
    text: "Taiwan has taken a step toward independence. Beijing calls it a red line and asks Washington to restrain Taipei.",
    choices: [
      { label: "✋ Urge Taipei to slow down", fx: { rel: { cn: 4, tw: -5 }, wish: -2 } },
      { label: "🛡️ Defend Taiwan's choice", fx: { rel: { cn: -6, tw: 4 } }, flag: "strait" },
      { label: "🤐 Say nothing", fx: { rel: { cn: -2 } } }] },
  { id: "cn_strait", c: "cn", req: "cn", kind: "event", icon: "⚓", name: "Crisis in the Taiwan Strait", from: 18,
    after: "strait",
    text: "China holds large military exercises around Taiwan. Shipping slows and markets wobble.",
    choices: [
      { label: "🚢 Send a carrier group", fx: { cash: -6, rel: { cn: -15, tw: 10 }, approval: 3, conf: -4, wish: 2 } },
      { label: "🕊️ Back-channel talks", cost: { inf: 3 }, fx: { rel: { cn: 6, tw: -3 }, conf: 2, wish: -1 } },
      { label: "🚫 Sanction Chinese firms", fx: { rel: { cn: -20 }, conf: -5, inf: 1 } }] },
  { id: "cn_strait2", c: "cn", req: "cn", kind: "event", icon: "⚓", name: "Strait standoff", from: 30,
    need: [{ m: "rel_cn", max: -45 }],
    text: "With relations this low, Chinese and US ships shadow each other near Taiwan. One wrong move could escalate.",
    choices: [
      { label: "📞 Open a military hotline", cost: { inf: 2 }, fx: { rel: { cn: 8 }, conf: 3 } },
      { label: "🛡️ Hold firm", fx: { rel: { cn: -5, tw: 4 }, approval: 2, wish: 1 } }] },
  { id: "cn_rare", c: "cn", req: "cn", kind: "event", icon: "⛏️", name: "Rare-earth export curbs", from: 6,
    need: [{ m: "rel_cn", max: -25 }],
    text: "China restricts exports of rare earths used in electronics and wind turbines.",
    choices: [
      { label: "🤝 Negotiate", cost: { inf: 2 }, fx: { rel: { cn: 6 } } },
      { label: "🏗️ Build supply at home", fx: { cash: -8, conf: 4 } },
      { label: "🇲🇽 Source from Mexico", fx: { cash: -4, mxRel: 4 } }] },
  { id: "cn_panda", c: "cn", req: "cn", kind: "event", icon: "🐼", name: "Panda diplomacy", from: 8,
    need: [{ m: "rel_cn", min: 20 }],
    text: "Beijing offers to lend a pair of giant pandas to a US zoo.",
    choices: [
      { label: "🐼 Welcome them", fx: { rel: { cn: 4 }, approval: 1 } },
      { label: "🙅 Politely decline", fx: { rel: { cn: -3 } } }] },
  { id: "cn_students", c: "cn", req: "cn", kind: "event", icon: "🎓", name: "Student visas", from: 34,
    text: "Universities and security agencies disagree on visas for students from China.",
    choices: [
      { label: "✅ Keep the doors open", fx: { rel: { cn: 5 }, conf: 2 } },
      { label: "🔒 Tighten screening", fx: { rel: { cn: -6 }, heat: -2 } }] },

  // ---------------------------------------------------------------- 🇩🇪 Germany
  { id: "de_climate", c: "de", req: "de", kind: "goal", icon: "🌍", name: "Transatlantic climate alliance",
    text: "Run the climate pact with Germany while the green stock is 30 or more.",
    need: [{ m: "deal_de_climate", min: 1 }, { m: "green", min: 30 }], months: 1, days: 1080, cost: 1,
    reward: { goodwill: { de: 3 }, inf: 2 }, fail: { rel: { de: -5 } } },
  { id: "de_nato", c: "de", req: "de", kind: "goal", icon: "🛡️", name: "Burden sharing",
    text: "Run defence cooperation with Germany while Security gets 10% or more of the budget.",
    need: [{ m: "deal_de_defence", min: 1 }, { m: "sec", min: 10 }], months: 1, days: 720, cost: 1,
    reward: { goodwill: { de: 2 }, inf: 2, heat: -2 }, fail: { rel: { de: -4 } } },

  { id: "de_gas", c: "de", req: "de", kind: "event", icon: "🔥", name: "Europe's energy crunch", from: 22,
    text: "A cold winter and tight supply push up gas prices across Europe. Berlin asks for help.",
    choices: [
      { label: "⛽ Ship more LNG to Europe", fx: { rel: { de: 8 }, conf: 2, lean: { TX: 1, LA: 1 } } },
      { label: "🏠 Keep gas at home", fx: { rel: { de: -4 }, approval: 1 } }] },
  { id: "de_auto", c: "de", req: "de", kind: "event", icon: "🚗", name: "A German carmaker eyes the US", from: 16,
    need: [{ m: "rel_de", min: 10 }],
    text: "A big German carmaker plans a new plant in the American South and asks what support is on offer.",
    choices: [
      { label: "💵 Offer incentives", fx: { cash: -4, conf: 3, rel: { de: 3 }, lean: { SC: 1.5, TN: 1.5, GA: 1 } } },
      { label: "🙅 No subsidies", fx: { heat: -1 } }] },
  { id: "de_chancellor", c: "de", req: "de", kind: "event", icon: "🗳️", name: "A new chancellor", from: 38,
    text: "Germany's coalition talks end and a new chancellor takes office.",
    choices: [
      { label: "📞 Call early", cost: { inf: 1 }, fx: { rel: { de: 5 } } },
      { label: "✉️ Send a letter", fx: { rel: { de: 1 } } }] },

  // ---------------------------------------------------------------- 🇹🇼 Taiwan
  { id: "tw_shield", c: "tw", req: "tw", kind: "goal", icon: "💾", name: "Silicon shield",
    text: "Run the chip supply deal while the relation with Taiwan is 30 or more, for three months in a row.",
    need: [{ m: "deal_tw_chips", min: 1 }, { m: "rel_tw", min: 30 }], months: 3, days: 720, cost: 1,
    reward: { conf: 8, inf: 2, rel: { cn: -3 } }, fail: { rel: { tw: -5 } } },
  { id: "tw_fab", c: "tw", req: "tw", kind: "event", icon: "🏭", name: "A chip plant for Arizona", from: 12,
    need: [{ m: "rel_tw", min: 10 }],
    text: "A Taiwanese chipmaker offers to build an advanced plant in Arizona if the government helps.",
    choices: [
      { label: "💵 Co-fund the plant", fx: { cash: -8, conf: 5, lean: { AZ: 2 }, rel: { tw: 4, cn: -3 } } },
      { label: "🙅 Let the market decide", fx: {} }] },
  { id: "tw_typhoon", c: "tw", req: "tw", kind: "event", icon: "🌀", name: "Typhoon hits Taiwan", from: 31,
    text: "A strong typhoon floods towns on Taiwan's east coast.",
    choices: [
      { label: "📦 Send relief", fx: { cash: -2, rel: { tw: 6, cn: -2 } } },
      { label: "💬 Send condolences", fx: { rel: { tw: 1 } } }] },
  { id: "tw_vote", c: "tw", req: "tw", kind: "event", icon: "🗳️", name: "Taiwan votes", from: 50,
    text: "Taiwan holds its presidential election. Beijing watches how Washington reacts.",
    choices: [
      { label: "📣 Congratulate publicly", fx: { rel: { tw: 5, cn: -5 }, wish: 1 } },
      { label: "🤐 Keep it low-key", fx: { rel: { cn: 1 } } }] },

  { id: "tw_referendum", c: "tw", req: "tw", kind: "event", icon: "🗳️", name: "Taiwan's referendum",
    need: [{ m: "tw_step_referendum", min: 1 }],
    text: "Taiwan has voted that its future is for its own people to decide. Beijing is furious and the world waits for Washington.",
    choices: [
      { label: "👏 Welcome the vote", fx: { rel: { tw: 5, cn: -6 }, wish: 1 } },
      { label: "✋ Urge caution", fx: { rel: { tw: -3, cn: 3 }, wish: -1 } }] },
  { id: "tw_unbid", c: "tw", req: "tw", kind: "event", icon: "🇺🇳", name: "Taiwan's UN bid",
    need: [{ m: "tw_step_unobserver", min: 1 }],
    text: "Taiwan applies for full UN membership. China says it will veto it in the Security Council. How does the US vote?",
    choices: [
      { label: "✅ Vote yes", fx: { rel: { cn: -10, tw: 8 }, approval: 1, wish: 2 } },
      { label: "🤷 Abstain", fx: { rel: { tw: -3 } } },
      { label: "❌ Vote no", fx: { rel: { tw: -8, cn: 5 }, wish: -2 } }] },

  // ================================================================ China game (G.mode === "cn"), seen from Beijing
  // ---------------------------------------------------------------- 🇨🇳 at home
  { id: "cnm_plan", c: "cn", mode: "cn", kind: "goal", icon: "📜", name: "Five-year plan",
    text: "Keep growth at 4.5% or more for six months in a row.",
    need: [{ m: "growth", min: 4.5 }], months: 6, days: 1080, cost: 1,
    reward: { confidence: 6, inf: 2 }, fail: { confidence: -5 } },
  { id: "cnm_happy", c: "cn", mode: "cn", kind: "goal", icon: "😊", name: "A contented country",
    text: "Lift national happiness to 60 or more for six months in a row.",
    need: [{ m: "happy", min: 60 }], months: 6, days: 1080, cost: 1,
    reward: { confidence: 5, inf: 2 }, fail: { confidence: -4 } },
  { id: "cnm_jobs", c: "cn", mode: "cn", kind: "goal", icon: "👷", name: "Jobs for the young",
    text: "Bring unemployment to 4.8% or lower for four months in a row.",
    need: [{ m: "unemp", max: 4.8 }], months: 4, days: 1080, cost: 1,
    reward: { confidence: 4, inf: 2 }, fail: { confidence: -3 } },
  { id: "cnm_skies", c: "cn", mode: "cn", kind: "goal", icon: "🌱", name: "Blue skies",
    text: "Build the green stock to 50.",
    need: [{ m: "green", min: 50 }], months: 1, days: 1440, cost: 1,
    reward: { confidence: 4, inf: 2 }, fail: { confidence: -3 } },

  { id: "cnm_flood", c: "cn", mode: "cn", kind: "event", icon: "🌊", name: "Floods along the Yangtze", from: 8,
    text: "Summer rains flood towns and farmland along the Yangtze. Provincial leaders ask Beijing for help.",
    choices: [
      { label: "🚁 Send the army and relief funds", fx: { cash: -8, confidence: 3 } },
      { label: "📋 Provinces handle it", fx: { confidence: -3 } }] },
  { id: "cnm_chip", c: "cn", mode: "cn", kind: "event", icon: "💾", name: "A chip breakthrough", from: 20,
    text: "A Chinese firm shows an advanced chip made with home-grown machines.",
    choices: [
      { label: "🎉 Celebrate it loudly", fx: { confidence: 4, rel: { us: -6 } } },
      { label: "🤫 Keep it low-key", fx: { rel: { us: 2 } } }] },
  { id: "cnm_grads", c: "cn", mode: "cn", kind: "event", icon: "🎓", name: "Graduates without jobs", from: 26,
    need: [{ m: "unemp", min: 5.5 }],
    text: "A record number of graduates cannot find work, and the mood online turns sour.",
    choices: [
      { label: "🏗️ Public job scheme", fx: { cash: -10, confidence: 2 } },
      { label: "📣 Ask for patience", fx: { confidence: -3 } }] },
  { id: "cnm_expo", c: "cn", mode: "cn", kind: "event", icon: "🏟️", name: "World expo in Shanghai", from: 44,
    text: "Shanghai offers to host a world expo. It would cost money and draw visitors from everywhere.",
    choices: [
      { label: "🎆 Host it in style", fx: { cash: -6, confidence: 2, rel: { us: 3, de: 5, mx: 4 } } },
      { label: "🙅 Not this time", fx: {} }] },

  // ---------------------------------------------------------------- 🇹🇼 the Taiwan question, from Beijing
  { id: "cnm_tw_vote", c: "tw", mode: "cn", kind: "event", icon: "🗳️", name: "Taiwan elects a new leader", from: 12,
    text: "Taiwan's election brings a new leader to office. The world watches how Beijing responds.",
    choices: [
      { label: "🤝 Offer cross-strait talks", cost: { inf: 2 }, fx: { rel: { us: 4, de: 2 }, confidence: -1, wish: -2 } },
      { label: "🚢 Hold military drills", fx: { rel: { us: -10, de: -4 }, confidence: 4, wish: 3 }, flag: "drills" },
      { label: "🤐 Say little", fx: {} }] },
  { id: "cnm_tw_arms", c: "tw", mode: "cn", kind: "event", icon: "🛩️", name: "US arms sale to Taiwan", from: 16,
    after: "drills",
    text: "After the drills, Washington approves a large arms sale to Taiwan.",
    choices: [
      { label: "🧾 Sanction US arms makers", fx: { rel: { us: -6 }, confidence: 2, wish: 1 } },
      { label: "📞 Protest through diplomats", fx: { rel: { us: 2 }, confidence: -1 } }] },
  { id: "cnm_tw_strait", c: "tw", mode: "cn", kind: "event", icon: "⚓", name: "Standoff in the Strait", from: 24,
    need: [{ m: "rel_us", max: -40 }],
    text: "With US relations this low, warships from both sides shadow each other near Taiwan.",
    choices: [
      { label: "📞 Open a military hotline", cost: { inf: 2 }, fx: { rel: { us: 8 }, confidence: -1 } },
      { label: "🛡️ Stand firm", fx: { rel: { us: -5, de: -2 }, confidence: 3, wish: 1 } }] },
  { id: "cnm_tw_trade", c: "tw", mode: "cn", kind: "event", icon: "📦", name: "Cross-strait trade", from: 36,
    text: "Taiwanese firms on the mainland ask whether their tariff breaks will continue.",
    choices: [
      { label: "✍️ Keep the tariff breaks", fx: { cash: -4, confidence: 1, rel: { us: 2 }, wish: -2, twTrade: 0.05 } },
      { label: "🚫 Suspend some imports", fx: { cash: 2, confidence: 1, rel: { us: -3 }, wish: 1, twTrade: -0.05 } }] },

  { id: "cnm_tw_ref", c: "tw", mode: "cn", kind: "event", icon: "🗳️", name: "Taiwan's referendum",
    need: [{ m: "tw_step_referendum", min: 1 }],
    text: "Taiwan has voted in a sovereignty referendum. The Party expects an answer from Beijing.",
    choices: [
      { label: "📣 Condemn it", fx: { confidence: 2, wish: 1 } },
      { label: "🚢 Hold drills", fx: { confidence: 4, rel: { us: -8, de: -4 }, wish: 2 } },
      { label: "🤐 Stay quiet", fx: { confidence: -2 } }] },
  { id: "cnm_tw_talks", c: "tw", mode: "cn", kind: "event", icon: "🤝", name: "Reunification talks", from: 12,
    need: [{ m: "tw_claim", min: 1 }, { m: "tw_wish", max: 25 }],
    text: "With support for independence in Taiwan at a low, Taipei agrees to talks on a framework for reunification.",
    choices: [
      { label: "🤝 Open the talks", cost: { inf: 3 }, fx: { confidence: 15, rel: { us: -5 }, twTalks: 1 } },
      { label: "⏳ Not yet", fx: {} }] },

  // ---------------------------------------------------------------- 🇺🇸 and 🇩🇪, from Beijing
  { id: "cnm_us_truce", c: "us", mode: "cn", kind: "goal", icon: "🕊️", name: "Steady ties with Washington",
    text: "Keep the relation with the United States at 10 or more for six months in a row.",
    need: [{ m: "rel_us", min: 10 }], months: 6, days: 1080, cost: 1,
    reward: { confidence: 3, inf: 2 }, fail: { rel: { us: -5 } } },
  { id: "cnm_us_tariffs", c: "us", mode: "cn", kind: "event", icon: "🧾", name: "Washington raises tariffs", from: 6,
    need: [{ m: "rel_us", max: -30 }],
    text: "The US announces new tariffs on Chinese goods.",
    choices: [
      { label: "↩️ Retaliate", fx: { rel: { us: -5 }, confidence: 3 } },
      { label: "🤝 Negotiate", cost: { inf: 2 }, fx: { rel: { us: 6 } } }] },
  { id: "cnm_de_partner", c: "de", mode: "cn", kind: "goal", icon: "🤝", name: "Partner in Europe",
    text: "Keep the relation with Germany at 40 or more for six months in a row.",
    need: [{ m: "rel_de", min: 40 }], months: 6, days: 1080, cost: 1,
    reward: { confidence: 2, inf: 2 }, fail: { rel: { de: -4 } } },
  { id: "cnm_de_cars", c: "de", mode: "cn", kind: "event", icon: "🚗", name: "German carmakers want to expand", from: 16,
    text: "German carmakers plan bigger plants in China and ask about the rules for foreign partners.",
    choices: [
      { label: "✅ Welcome them", fx: { rel: { de: 6 } } },
      { label: "🔒 Ask for tech sharing", fx: { rel: { de: -4 }, confidence: 2 } }] },

  // ================================================================ Taiwan game (G.mode === "tw"), seen from Taipei
  { id: "twm_chips", c: "tw", mode: "tw", kind: "goal", icon: "💾", name: "Silicon shield",
    text: "Build the chip industry to 75 or more for six months in a row.",
    need: [{ m: "chips", min: 75 }], months: 6, days: 1440, cost: 1,
    reward: { approval: 4, rel: { us: 10 } }, fail: { approval: -3 } },
  { id: "twm_calm", c: "tw", mode: "tw", kind: "goal", icon: "🌊", name: "Calm across the strait",
    text: "Keep the relation with China at 0 or more for six months in a row.",
    need: [{ m: "rel_cn", min: 0 }], months: 6, days: 1080, cost: 1,
    reward: { approval: 3, cash: 5 }, fail: { approval: -2 } },
  { id: "twm_tiger", c: "tw", mode: "tw", kind: "goal", icon: "🐯", name: "Tiger economy",
    text: "Keep growth at 3.5% or more for six months in a row.",
    need: [{ m: "growth", min: 3.5 }], months: 6, days: 1080, cost: 1,
    reward: { approval: 4, inf: 2 }, fail: { approval: -3 } },
  { id: "twm_typhoon", c: "tw", mode: "tw", kind: "event", icon: "🌀", name: "Super typhoon", from: 14,
    text: "A super typhoon floods the east coast and cuts power to a million homes.",
    choices: [
      { label: "🚁 National relief fund", fx: { cash: -4, approval: 3 } },
      { label: "🏘️ Leave it to local budgets", fx: { approval: -2 } }] },
  { id: "twm_arms", c: "tw", mode: "tw", kind: "event", icon: "🛡️", name: "US arms package", from: 20,
    need: [{ m: "rel_us", min: 40 }],
    text: "Washington offers a package of air-defence missiles and drones.",
    choices: [
      { label: "✅ Buy it", fx: { cash: -6, rel: { us: 8, cn: -6 } } },
      { label: "🙅 Decline politely", fx: { rel: { us: -5, cn: 3 } } }] },
  { id: "twm_shortage", c: "tw", mode: "tw", kind: "event", icon: "💾", name: "World chip shortage", from: 30,
    text: "Carmakers everywhere run short of chips. Everyone asks Taiwan's foundries for more.",
    choices: [
      { label: "🤝 Allies first", fx: { rel: { us: 6, de: 4, cn: -3 } } },
      { label: "💰 Sell to the highest bidder", fx: { cash: 5, rel: { us: -5 } } }] },
  { id: "twm_drills", c: "tw", mode: "tw", kind: "event", icon: "🚢", name: "Drills encircle the island", from: 12,
    need: [{ m: "tw_actual", min: 60 }],
    text: "China's navy and air force rehearse an encirclement of Taiwan.",
    choices: [
      { label: "😌 Stay calm", fx: { approval: -1 } },
      { label: "📞 Call Washington", fx: { rel: { us: 3, cn: -5 }, wish: 1 } }] },
];
