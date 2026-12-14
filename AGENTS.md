# AGENTS.md — President: America & Mexico

Notes for AI tools (or humans) editing this game.

## Structure

- `index.html` — the entire game: markup, CSS, and JavaScript in one self-contained file. No external assets, fonts, CDNs, or network calls. Keep it that way; the game must run standalone from the single file.
- `README.md` — player-facing description and how to play. Keep it about the game only.
- `GRAPHICS.md` — visual style notes.
- `.nojekyll` — empty marker file; leave it in place.

## Game model (do not break these interactions)

Monthly ticks over a 48-month term. Core state: treasury, influence ◆, US approval, US–Mexico relation (−100…+100), US government ideology (set by starting stance: Market / Balanced / Interventionist), illegal immigration flow index, and per-state data for 6 US regions + all 32 Mexican states (ideology, industries, resources, geography, output, jobs, US ownership share %, sentiment, migration pressure).

Interactions that must stay wired together:

1. **Ownership → ideology:** each Mexican state's ideology drifts toward the US government marker at a rate proportional to US share (negligible <10%, noticeable 10–30%, strong >30%, diminishing returns, local resistance when sentiment is low). National Mexican ideology is population-weighted. Ideology gap feeds relation.
2. **Border share → immigration:** flow falls with US share/jobs in the 6 border states (Baja California, Sonora, Chihuahua, Coahuila, Nuevo León, Tamaulipas), border-security spending, the joint border programme, and aid to high-pressure states; it rises when relation is very bad (cooperation stops) or tariffs hurt Mexican jobs. Immigration affects approval and, slightly, growth.
3. **Equity → grievance → demands:** track cumulative profit split (US dividends vs value retained in Mexico: local share + jobs + aid). US taking roughly >65% of gains, or average ownership too high, raises grievance; at thresholds Mexico issues demands (ownership cap, windfall tax, invest in the south, reduce border control) with accept / negotiate / refuse choices. Refusal hurts relation; maximum grievance risks partial nationalisation.
4. **Relation → investment price/ban:** price per 1% = base (state size/development) × relation multiplier × ideology-gap factor, itemised in the invest panel. Relation ≤ −60 bans new investment.
5. **State traits are mechanical:** manufacturing = steady returns, resources = volatile, tourism = seasonal, poor south = cheap + high migration pressure, rich north = expensive + stable, border = immigration lever.

Balance targets verified by simulation at v1: a balanced path (border + southern stakes, aid, summits) keeps relation high, grievance at 0, immigration falling; a greedy reinvest-everything path that refuses demands pushes US equity share to ~76%, triggers demands, and drives relation into the ban zone; a passive path stays stable.

## UI rules

- Fixed game screen, no page scrolling on the map; secondary screens (state sheet, budget, invest list, diplomacy, dossiers, news, help) are call-out sheets that may scroll internally.
- Symbol-first, low-wordiness labels (icons + numbers + arrows); full wording in `title`/`aria-label`. Help contains the symbol legend.
- Green up/good, red down/bad.
- Phone portrait + landscape and desktop from one layout: `visualViewport`/`dvh`/`svh`/`vh` sizing, safe-area insets, fluid down to 320px, touch targets ≥44px.
- Pause / step-one-month / 3 speeds. Restart from Help. State is in-memory only (no persistence in v1).

## Editing guidance

- Prefer small, targeted edits; re-check the four interactions above after any balance change (simulate greedy, balanced, and passive 48-month runs).
- Keep country/state figures labelled as game approximations; keep political content neutral and even-handed between the two countries and across stances.
- Test at phone width (~390×844) and desktop width; confirm no console errors and no horizontal overflow.
