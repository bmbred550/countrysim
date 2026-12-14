# AGENTS.md — President: America & Mexico

Notes for AI tools (or humans) editing this game.

## Structure

- `index.html` — the entire game: markup, CSS, and JavaScript in one self-contained file. No external assets, fonts, CDNs, or network calls. Keep it that way; the game must run standalone from the single file.
- `README.md` — player-facing description and how to play. Keep it about the game only.
- `GRAPHICS.md` — visual style notes.
- `.nojekyll` — empty marker file; leave it in place.

## Game model (do not break these interactions)

Daily clock over a 48-month term (1,440 days): the gold +Day button advances one day, speeds advance multiple days per second, continuous flows (dividends, budget, relation/ideology/unrest/immigration drift) are prorated daily, and lump items (demands, elections, spy exposure, major events, term end) settle monthly. 30×+Day must ≈ one month of flows — no 30× blow-up. Core state: treasury, influence ◆, US approval, US–Mexico relation (−100…+100), US government ideology (set by starting stance: Market / Balanced / Interventionist), illegal immigration flow index, social values for both countries, spy network level, occupations, and per-state data for 50 US states + DC and all 32 Mexican states (ideology/lean, industries, resources, geography, output, jobs, US ownership share %, sentiment, migration pressure, unrest if occupied).

Interactions that must stay wired together:

1. **Ownership → ideology:** each Mexican state's ideology drifts toward the US government marker at a rate proportional to US share (negligible <10%, noticeable 10–30%, strong >30%, diminishing returns, local resistance when sentiment is low). National Mexican ideology is population-weighted. Ideology gap feeds relation.
2. **Border share → immigration:** flow falls with US share/jobs in the 6 border states (Baja California, Sonora, Chihuahua, Coahuila, Nuevo León, Tamaulipas), border-security spending, border militarisation, the joint border programme, and aid to high-pressure states; it rises when relation is very bad (cooperation stops), under occupation unrest, or when tariffs hurt Mexican jobs. Immigration affects approval and, slightly, growth.
3. **Equity → grievance → demands:** track cumulative profit split (US dividends vs value retained in Mexico: local share + jobs + aid). US taking roughly >65% of gains, or average ownership too high, raises grievance; at thresholds Mexico issues demands (ownership cap, windfall tax, invest in the south, reduce border control, ceasefire under occupation) with accept / negotiate / refuse choices. Refusal hurts relation; maximum grievance risks partial nationalisation.
4. **Relation → investment price/ban:** price per 1% = base (state size/development) × relation multiplier × ideology-gap factor, itemised in the invest panel. Relation ≤ −60 bans new investment.
5. **Social values (Victoria 3-style):** 8 binary pairs (Free Trade↔Protectionism, Market↔State-led, Open↔Restrictive Immigration, Federalism↔Centralism, Secular↔Religious Authority, Media Pluralism↔State-directed Media, Civil Liberties↔Security-first, Green Transition↔Resource-led). US starting sides depend on stance; Mexico starts from a fixed set. Each match/clash contributes to relation drift and cap, weighted by Mexico's hidden salience (1–3★, revealed by surveillance/spies). Player reforms a US value for ◆ with an accurate preview (relation, approval, mechanical effect); Mexico's values shift via elections, convergence, covert influence. Each value also has a small mechanical effect (trade→investment price/dividends, immigration→flow, green/resource→resource states, federalism→drift resistance, civil liberties→unrest vs exposure, media→scandal vs ideology pull). Verified v2: full alignment drift ≈ +3.20/mo (cap ~81) vs all-clash ≈ −3.84/mo (cap ~17).
6. **Intelligence:** surveillance (90 days) reveals hidden numbers (grievance/demand preview, unrest risk, exposure odds, salience weights) and generates an Intel Report of recommendations computed from live state (best value alignment per approval cost, best border buy, cheapest ideology pull, aid target) — never canned text. Spy network levels 0–3: upkeep, diplomacy effectiveness up, investment premium down, covert influence on a state (ideology/sentiment), monthly exposure risk rising with level/ops and falling with relation; exposure event offers deny / compensate / withdraw.
7. **Military/occupation:** show of force and border militarisation are cheap coercion (approval/immigration vs relation/premium). Invasion of a Mexican state: cost scales with population/development/distance, approval shock, relation crash (usually into ban zone), occupation with 100% control separate from ownership share, output extraction, and an Unrest meter (0–100) driven by sentiment/nationalism, ideology gap, grievance, extraction, duration. Unrest cuts output, triggers sabotage, raises immigration, drains approval/relation; at 100, revolt and forced withdrawal. Management: garrison ($/mo, unrest growth down), civic admin/aid ($/mo, unrest down, ideology pull, sentiment repair), extract ($ now, unrest/grievance up), withdraw (partial relation repair), integration referendum only when unrest low + ideology aligned (odds shown). Ceasefire action under occupation/very low relation. Keep presentation neutral and non-graphic.
8. **State traits are mechanical:** manufacturing = steady returns, resources = volatile, tourism = seasonal, poor south = cheap + high migration pressure, rich north = expensive + stable, border = immigration lever.

Balance checks verified by simulation at v2: passive 30 days prorated correctly (treasury +$1.6bn, relation +0.7); balanced 12 months relation ~29.5 with immigration falling; greedy buy-up + refusing demands fires demands and crashes relation into the ban zone; extraction-only occupation revolts, garrison+civic drives unrest to ~0 and integration can succeed; term end fires at day 1,440.

## UI rules

- Mimic The Ledger & the Lobby: dark navy panels, gold accents, HUD stat cards, ticker/hint bars, dock, call-out sheets. Tile map: 50 US states + DC as abbreviation tiles in approximate geographic positions (red/blue by 2024 winner in Political mode, gold ring on swing states NV/WI/MI/PA/AZ/NC/GA and on selection, AK/HI bottom-left), Mexico's 32 tiles below a dashed border line, border states marked, occupied states striped with ⚔, high unrest flagged. Colour modes: Political / Ideology / Share / Economy / Sentiment. Legend under the map.
- Fixed game screen, no page scrolling on the map; secondary screens (state sheet, budget, invest, diplomacy incl. intelligence/military, dossiers incl. Values tab, news, help) are call-out sheets that may scroll internally.
- Symbol-first, low-wordiness labels (icons + numbers + arrows); full wording in `title`/`aria-label`. Help contains the symbol legend. Prominent gold +Day button in the time controls.
- Green up/good, red down/bad.
- Phone portrait + landscape and desktop from one layout: `visualViewport`/`dvh`/`svh`/`vh` sizing, safe-area insets, fluid down to 320px, touch targets ≥44px, tile abbreviations legible at phone width.
- Pause / +Day / 3 speeds. Restart from Help. State is in-memory only (no persistence yet).

## Editing guidance

- Prefer small, targeted edits; re-check the interactions above after any balance change (simulate greedy, balanced, passive, values-aligned vs clashing, and occupation paths).
- Keep country/state figures labelled as game approximations; keep political content neutral and even-handed between the two countries, across stances, and on values/migration/military topics.
- Test at phone width (~390×844) and desktop width; confirm no console errors, no horizontal overflow, and tile counts (51 US incl. DC: 31R/20D, 7 swing; 32 MX; no duplicate tile positions).
