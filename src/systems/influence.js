// Influence ◆: monthly regeneration scaled by approval (AGENTS.md interaction 15).
// Moved verbatim from src/legacy-main.js (restructure step 8). Classic-script style on purpose: these functions
// read and write the game globals (G, US, MX, …) by name, and are published on window so the rest of the
// game calls them exactly as before.

/* ◆/mo vs 👍 approval: NON-LINEAR, asymmetric logistic 1.6/(1+exp(-(👍-45)/10)).
   Unpopular = almost no influence (25%→+0.2 · 35%→+0.4 · 50%→+1.0 baseline),
   popular hits a low legal ceiling (60%→+1.3 · 75%→+1.5 · max ≈+1.6 ⚖️).
   Defector debuff then cuts the gain by up to 45%. Start ◆12, cap ◆24, prorated daily. */
function influenceBaseRate(){return G?1.6/(1+Math.exp(-(G.approval-45)/10)):1;}

function influenceRate(){return influenceBaseRate()*(1-Math.min(0.45,(G?G.defectorDebuff:0)*0.025))*lawFx().infMul;} // 🏛️ Oversight Act (×1 when none)

Object.assign(window, { influenceBaseRate, influenceRate });
