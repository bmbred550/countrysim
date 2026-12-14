# President: America & Mexico

A small two-country strategy game. You are the President of the United States for a 48-month term, and Mexico is the only other country in the world. Spend influence ◆, direct the US budget, invest directly in Mexican states, align (or clash on) social values, spy, negotiate — or invade. How much of the money the US takes home, and how the two countries' values line up, decides whether Mexico keeps the door open.

## How to play

1. **Pick your stance** — Market, Balanced, or Interventionist. This sets your government's ideology marker, your approval base, your starting social values, and how sensitive voters are to immigration.
2. **Read the map** — a tile map of all 50 US states + DC (red/blue by the 2024 winner, gold ring on swing states) above Mexico's 32 states, across a dashed border line. Switch the colour mode between Political, Ideology, US Share, Economy, and Sentiment. Border states are marked; occupied states are striped.
3. **Tap any state** to see its capital, population, political stance, industries, natural resources, geographic trait, jobs, migration pressure, and your ownership share.
4. **Invest** — buy a share of a Mexican state's economy. You earn dividends; Mexico keeps the rest, plus the jobs and development. You can also divest.
5. **Run the budget** — allocate US spending across infrastructure, industry, border security, welfare, green energy, and debt repayment.
6. **Do diplomacy** — trade deals, aid packages, a joint border programme, summits, or tariff threats.
7. **Use intelligence and the military** — surveillance, a spy network, covert influence, shows of force, border militarisation, or outright invasion and occupation (see below).
8. **Check the dossiers** — background pages for both the USA and Mexico: overview, economy, politics, geography and resources, and social values.
9. **Finish the term** — after 48 months you get a score breakdown (approval, relationship, immigration control, US share, fiscal health), then you can keep playing.

Time controls: pause, the gold **+Day** button to advance one day at a time, or run at three speeds. Flows are prorated daily; demands, elections, and other big items settle monthly.

## Social values

Each country sits on one side of eight binary value pairs, Victoria 3-style:

- Free Trade ↔ Protectionism
- Market Economy ↔ State-led Economy
- Open Immigration ↔ Restrictive Immigration
- Federalism ↔ Centralism
- Secular State ↔ Religious Authority
- Media Pluralism ↔ State-directed Media
- Civil Liberties ↔ Security-first Order
- Green Transition ↔ Resource-led Growth

Matching values (✓) pull the relationship up; clashes (✗) drag it down — and some values matter much more to Mexico than others. That salience is hidden until your surveillance or spies reveal it. You can reform a US value for ◆, with a preview of the relation gain versus the approval cost, and Mexico's values can shift over time through elections and convergence. Each value also has a small mechanical effect: trade values move investment prices, immigration values move the flow, green/resource values move resource states, and so on.

## Intelligence

- **Surveillance** (90 days) reveals hidden numbers — grievance and demand previews, unrest risk, exposure odds, and Mexico's value salience — and produces an **Intel Report**: ranked recommendations computed from the current game state, such as which value alignment buys the most relationship, or which border state is cheapest for cutting immigration.
- **Spy network** (levels 0–3, with upkeep) makes diplomacy more effective, trims the investment premium, and unlocks **covert influence** to push a Mexican state's ideology and sentiment toward the US. Networks can be exposed; then you choose to deny, pay compensation, or withdraw.

## Military action

- **Show of force** and **border militarisation** are the cheaper coercive tools: base approval up, immigration down, relationship down, investment more expensive.
- **Invasion** occupies a Mexican state directly: 100% control and a share of its output, but the relationship crashes (likely into the investment ban), approval takes a shock, and the occupied state gains an **Unrest** meter. Extraction, ideology gap, and grievance feed unrest; unrest cuts output, sparks sabotage, pushes immigration, and drains approval — at 100, the state revolts and throws you out. Manage an occupation with a garrison, civic administration and aid, resource extraction, withdrawal, or — if unrest is low and ideology aligned — an integration referendum. A ceasefire is available when things have gone too far.

## The interactions that matter

- **Ownership pulls ideology.** The more of a Mexican state the US owns, the more that state's ideology drifts toward your government — negligible under 10% ownership, strong above 30%. Mexico's national ideology is the population-weighted average, and the ideology gap feeds the relationship.
- **Border ownership cuts immigration.** US share and jobs in the 6 border states, border-security spending, a joint border programme, and aid to high-pressure states all reduce illegal immigration flow. If the relationship collapses, Mexico stops cooperating and the flow jumps back up. Immigration also has a trade-off: it strains approval but supports labour and growth.
- **Equity drives grievance.** The game tracks the profit split — dividends extracted by the US versus value retained in Mexico (local share, jobs, aid). If the US takes too much, Mexico's grievance meter rises and its government issues demands: cap ownership, a windfall tax, investment in the poor south. Accept, negotiate, or refuse. Refusing damages the relationship and, at maximum grievance, risks partial nationalisation of your stakes.
- **Values and ideology set the relationship's direction.** The relation breakdown itemises ideology gap, equity, values alignment, occupation, and recent diplomacy, so you can see exactly why it is moving.
- **Relationship sets the price.** The cost of buying 1% of a state is itemised before you buy: base price × relationship factor × ideology-gap factor. Good relations mean a discount; bad relations mean a premium — and at a relationship of −60 or worse, **investment is banned** until you repair it.

So the greedy path makes money fast, then poisons the relationship and locks you out. The balanced path — shared gains, aligned values, aid, border jobs — keeps the door open. The military path takes land now and pays for it in unrest.

## State traits

Traits are mechanical, not just flavour: manufacturing states pay steadier dividends, resource states are volatile, tourism is seasonal, poor southern states are cheap to invest in but push migration, rich northern states are expensive but stable, and border states are your lever on immigration.

## Notes

- Symbol-first interface: icons, numbers, and arrows, with a legend in Help (❓).
- Green means up/good, red means down/bad.
- Works on phone (portrait and landscape) and desktop. The map screen does not scroll; detail pages open as call-out sheets.
- A single self-contained `index.html` — no external assets, fonts, or network calls.
- Progress is kept in memory for the session; restart any time from Help.
- All country and state figures are game approximations for play, not real statistics.
