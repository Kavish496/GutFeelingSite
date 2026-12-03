/*
 * gut-score-help.js — the "extra explanation" layer for the questionnaire.
 * --------------------------------------------------------------------------
 * This file holds only TEXT and DRAWINGS. It never changes scoring.
 * The scoring data lives in gut-score-data.js; this file is looked up by
 * question id (D1, D2 ...). To edit a note, change the sentence below —
 * no other file needs to be touched.
 *
 * Three things are defined here:
 *   1. GUT_SCORE_HELP  — a short "In plain words" note shown under a question.
 *   2. GUT_SCORE_TIPS  — small ⓘ pop-ups that explain one term (e.g. prebiotic).
 *   3. GUT_SCORE_BRISTOL — the Bristol Stool Scale pictures (inline SVG).
 *
 * Keep the wording general-education only: no diagnosis, no treatment advice.
 */

/* ---- 1. "In plain words" notes -----------------------------------------
 * Shape:  question id -> { note: "text", tips: ["tipKey", ...] }
 * `tips` is optional. Each key must exist in GUT_SCORE_TIPS below.
 * Questions without scientific terms are simply left out.               */
window.GUT_SCORE_HELP = {
  D1: { note: "Fibre is the part of plant foods your body cannot fully digest. Gut microbes ferment it into short-chain fatty acids, compounds that help nourish the lining of the large intestine." },
  D2: { note: "Fermented foods are made with the help of microbes. Only some still contain live cultures when you eat them (plain curd, for example), and those are the ones this question counts.", tips: ["fermented", "probiotic"] },
  D3: { note: "Prebiotics are not live microbes. They are food components, mostly certain fibres, that helpful gut bacteria use as fuel.", tips: ["prebiotic"] },
  D4: { note: "“Ultra-processed” is a food-science label (NOVA group 4) for industrial products made mostly from extracted ingredients and additives, rather than from whole foods.", tips: ["ultraprocessed"] },
  D5: { note: "“Free sugars” are sugars added to foods and drinks, plus the sugars in honey, syrups and fruit juice. Sugar in whole fruit is not counted here." },
  D7: { note: "Processed meat is meat preserved by curing, smoking, salting or adding preservatives. Red meat means mutton, beef and pork." },
  D8: { note: "Eating at similar times each day fits with your circadian rhythm, the body’s roughly 24-hour internal clock, which also influences digestion." },
  H2: { note: "Caffeine is a stimulant. In some people it speeds up gut movement (motility); in others it can make reflux feel worse." },
  L2: { note: "A regular schedule means going to bed and waking at similar times. It supports your circadian rhythm, the body’s 24-hour internal clock." },
  L3: { note: "“Moderate” effort is the talk test: you can talk but not sing. Brisk walking, easy cycling and most yoga classes fit." },
  L4: { note: "Sitting time is sometimes called “sedentary time”: hours spent sitting or reclining while awake, using very little energy." },
  L5: { note: "Stress can affect digestion through the gut–brain axis, the network of nerves, hormones and immune signals that links the brain and the digestive system." },
  S1: { note: "Bowel frequency means how often you pass stool. A wide range is considered normal, from about three times a day to three times a week." },
  S2: { note: "The Bristol Stool Scale is a medical chart that sorts stool into seven types by shape and firmness. It reflects how long stool spent in the large intestine (transit time). Pick the picture closest to your usual." },
  S3: { note: "Bloating is a feeling of fullness or tightness in the abdomen. Some gas is normal: part of it is made when gut microbes ferment food in the large intestine." },
  S4: { note: "Acid reflux means stomach acid moving up into the food pipe (oesophagus). Heartburn is the burning feeling in the chest that it can cause." },
  S6: { note: "Constipation means fewer, harder or difficult-to-pass stools. Diarrhoea means loose or watery stools, usually three or more a day. Count each separate stretch as one episode." },
};

/* ---- 2. Tooltip definitions --------------------------------------------
 * Shape:  key -> { label, title, text }
 * `label` is the small button text, `title`/`text` fill the pop-up.     */
window.GUT_SCORE_TIPS = {
  fermented: {
    label: "What is a fermented food?",
    title: "Fermented foods",
    text: "Foods made when microbes break down sugars in the food, such as curd (dahi), kanji, kefir, kimchi and brine pickles. Cooking or baking after fermenting (idli, dosa, bread) usually kills the live cultures, and vinegar pickles are not fermented in the same way.",
  },
  probiotic: {
    label: "What is a probiotic?",
    title: "Probiotics",
    text: "Live microorganisms that, in adequate amounts, may give a health benefit. A fermented food is only “probiotic” if live cultures survive until you eat it. Plain curd with live cultures is a common example.",
  },
  prebiotic: {
    label: "What is a prebiotic food?",
    title: "Prebiotic foods",
    text: "Foods rich in fibres and starches (inulin, resistant starch, beta-glucan) that feed helpful gut bacteria. Common sources: onion, garlic, banana, oats, legumes, whole wheat and flaxseed. Probiotics are the live bacteria; prebiotics are their food. Add them gradually if fibre makes you gassy.",
  },
  ultraprocessed: {
    label: "What counts as ultra-processed?",
    title: "Ultra-processed foods",
    text: "Packaged products with long ingredient lists that include things you would not cook with at home, such as flavour enhancers, emulsifiers, colours or sweeteners. Think chips, instant noodles, packaged biscuits and ready-to-eat meals. Freshly cooked home food is not counted.",
  },
};

/* ---- 3. Bristol Stool Scale drawings -----------------------------------
 * Simple 64 x 40 line-and-fill shapes, drawn with `currentColor` so they pick
 * up the card's colour (and will follow dark mode later without changes).
 * Keys are the Bristol type numbers 1-7.
 * `.bs-cut` strokes use the card surface colour to draw cracks.         */
(function () {
  const svg = (inner) => `<svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true" focusable="false">${inner}</svg>`;
  window.GUT_SCORE_BRISTOL = {
    // Type 1: separate hard lumps, like nuts
    1: svg('<circle cx="11" cy="26" r="5"/><circle cx="23" cy="14" r="4.5"/><circle cx="33" cy="27" r="5.5"/><circle cx="45" cy="15" r="4.5"/><circle cx="54" cy="27" r="4"/>'),
    // Type 2: lumpy, sausage-shaped
    2: svg('<circle cx="14" cy="21" r="9"/><circle cx="26" cy="19" r="9.5"/><circle cx="38" cy="21" r="9.5"/><circle cx="50" cy="19" r="8.5"/>'),
    // Type 3: sausage with cracks on the surface
    3: svg('<rect x="5" y="10" width="54" height="20" rx="10"/><path class="bs-cut" d="M17 11v7M29 22v8M41 11v7M50 22v7"/>'),
    // Type 4: smooth, soft snake
    4: svg('<path d="M9 26C22 12 38 32 55 14" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round"/>'),
    // Type 5: soft blobs with clear-cut edges
    5: svg('<ellipse cx="13" cy="21" rx="9" ry="8"/><ellipse cx="32" cy="23" rx="9" ry="8.5"/><ellipse cx="51" cy="19" rx="8" ry="7.5"/>'),
    // Type 6: mushy, fluffy pieces with ragged edges
    6: svg('<path d="M5 28l4-9 5 3 4-8 6 6 4-7 5 8 6-6 5 8 6-5 4 9z"/>'),
    // Type 7: entirely liquid
    7: svg('<path d="M5 24q6-6 11 0t11 0 11 0 11 0 10 0v8H5z" opacity=".85"/><circle cx="24" cy="11" r="2.4"/><circle cx="43" cy="9" r="2"/>'),
  };

  // Which Bristol types each answer choice stands for, keyed by the choice's
  // exact text prefix in gut-score-data.js. The data has ONE choice for
  // "Type 3 or 4", so that card shows two drawings.
  window.GUT_SCORE_BRISTOL_TYPES = [
    { match: "Type 1", types: [1] },
    { match: "Type 2", types: [2] },
    { match: "Type 3 or 4", types: [3, 4] },
    { match: "Type 5", types: [5] },
    { match: "Type 6", types: [6] },
    { match: "Type 7", types: [7] },
  ];
})();
