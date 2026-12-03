/*
 * Gut Score interaction — revised scoring scheme.
 * --------------------------------------------------------------------------
 * Uses the supplied workbook's 24 scored variables, weights, point options,
 * category weights, bands, and recommendation/strength thresholds. No answers
 * are saved. When the questionnaire is finished, an anonymous summary of the
 * answers is sent to our own server (see js/gut-report.js) so the personalised
 * report can be written. The built-in suggestions below are the fallback copy. The score is an educational project measure, not a diagnosis.
 */
(function () {
  "use strict";
  const questions = window.GUT_SCORE_ITEMS;
  const error = document.getElementById("score-data-error");
  const MIN_ANSWERS = 15;
  if (!Array.isArray(questions) || questions.length !== 24 || questions.reduce((sum, item) => sum + item.weight, 0) !== 100) {
    if (error) { error.textContent = "The questionnaire scoring data could not be loaded. Please reload or return later."; error.hidden = false; }
    return;
  }

  // The final answer category doubles as the review/submit step: there is no separate unscored safety page.
  const sections = [
    { title: "Diet", kicker: "Food patterns", intro: "Think about a usual week, not an unusually good or difficult day.", category: "Diet" },
    { title: "Hydration", kicker: "Fluids", intro: "Choose the closest answer for a typical day.", category: "Hydration" },
    { title: "Lifestyle", kicker: "Daily rhythms", intro: "These questions are about your usual routine over recent weeks.", category: "Lifestyle" },
    { title: "Digestive symptoms", kicker: "How you feel", intro: "Answer based on what is typical for you. This section is not a diagnostic test.", category: "Digestive symptoms" },
  ];
  const bands = [
    { lower: 85, name: "Stronger supportive habits", meaning: "Your answers point to many supportive habits and few reported digestive concerns." },
    { lower: 70, name: "Generally supportive habits", meaning: "Your answers point to several supportive habits, with a few areas you may want to explore." },
    { lower: 55, name: "Some areas to improve", meaning: "Your answers show a mixed picture. A small, focused change may be a useful starting point." },
    { lower: 40, name: "Several areas to work on", meaning: "Your answers show a mix of supportive habits and areas that may benefit from attention." },
    { lower: 0, name: "More areas to work on", meaning: "Your answers suggest several areas to discuss or work on gradually. The score cannot identify a cause." },
  ];
  // Workbook recommendation triggers; priority reflects the sheet's prioritisation and item weight.
  const recommendations = [
    ["D1",2,"Add a plant-food serving","Try adding one familiar fibre-rich plant food you tolerate. Increase gradually, especially if fibre tends to cause gas.",100],
    ["D2",2,"Include fermented food if it suits you","If you enjoy and tolerate it, try a small serving of a live-culture fermented food such as plain dahi or chaas. This is optional.",75],
    ["D3",2,"Try a prebiotic-rich food","Consider a small serving of a familiar food such as oats, banana, onion or legumes, if it suits you.",74],
    ["D4",2,"Make one less-processed swap","Choose one packaged snack or ready meal this week to replace with an option you enjoy. Aim for a realistic swap, not a ban.",96],
    ["D5",2,"Reduce one sweetened item","Try replacing one sweetened drink with water or an unsweetened drink, or choose a smaller or less frequent sweet portion.",92],
    ["D6",2,"Try a different preparation","When convenient, swap one fried meal or snack for a roasted, steamed, grilled or lightly cooked option you enjoy.",52],
    ["D7",2,"Make one meal plant-forward","Consider a plant-forward meal using a protein that fits your preferences. This suggestion is skipped for not-applicable answers.",42],
    ["D8",1,"Try one steady meal time","If it fits your routine, try keeping one meal or snack at a more consistent time on most days.",30],
    ["D9",2,"Choose a balanced outside meal","When choosing an outside meal, look for a vegetable or pulse and a less-fried preparation if available.",20],
    ["H1",2,"Make water easy to reach","Keep water nearby and drink regularly through the day. Needs vary with climate, activity, pregnancy and health.",72],
    ["H2",2,"Notice caffeine and symptoms","If caffeine seems to worsen sleep, reflux or bowel symptoms, consider gradually reducing one cup.",34],
    ["L1",3,"Build a steady sleep routine","Try a consistent wake time and a calming wind-down routine. Ongoing insomnia or daytime impairment is worth discussing with a professional.",74],
    ["L2",2,"Choose one sleep routine","Make one small routine more consistent, such as a regular wake time or a screen-free wind-down.",32],
    ["L3",2,"Build movement gradually","Start with manageable activity you enjoy, such as a short walk, and build gradually. Adapt to your health and mobility.",74],
    ["L4",2,"Break up long sitting periods","If practical, take brief standing or walking breaks during long sitting periods. Adapt to your work and mobility.",31],
    ["L5",2,"Make room for a reset","Try a helpful unwind activity, such as slow breathing, a short walk or talking to someone you trust. Stress does not mean you caused symptoms.",64],
    ["L6",1,"Consider reducing alcohol","If you drink, reducing or avoiding alcohol can reduce health risks. Seek medical advice before stopping suddenly if dependence or withdrawal may be a concern.",53],
    ["L7",1,"Get support to quit tobacco","If you use tobacco and want to quit, a healthcare professional or cessation service can help you make a plan.",55],
    ["S1",1,"Discuss a persistent bowel pattern","If this pattern continues, note how often it happens and discuss it with a healthcare professional. Frequency alone cannot diagnose a condition.",80],
    ["S2",2,"Keep track of stool changes","Track stool changes. If they recur or concern you, discuss them with a clinician rather than starting a restrictive diet.",95],
    ["S3",2,"Look for personal symptom patterns","If useful, keep a short food-and-symptom diary before changing foods. Avoid restrictive diets based on this questionnaire alone.",70],
    ["S4",2,"Notice heartburn patterns","Notice which foods or situations seem linked to symptoms. Night-time symptoms or ongoing reflux are worth discussing with a clinician.",72],
    ["S5",2,"Consider discussing recurring pain","If pain continues or affects daily life, discuss it with a healthcare professional rather than trying food exclusions on your own.",98],
    ["S6",2,"Track repeated bowel-upset episodes","Keep a brief record of episodes and how long they last; discuss repeated episodes with a clinician.",88],
  ].map(([id,max,title,text,priority]) => ({ id,max,title,text,priority,area: questions.find(q => q.id===id)?.category||"Diet" }));
  const strengthThresholds = {D1:3,D2:3,D3:3,D4:3,D5:3,D6:3,D7:3,D8:3,D9:3,H1:4,H2:3,L1:4,L2:3,L3:3,L4:3,L5:3,L6:3,L7:3,S1:3,S2:4,S3:3,S4:3,S5:3,S6:3};
  // ==========================================================================
  // STATE
  // --------------------------------------------------------------------------
  // `index`   : which question (0-23) is on screen.
  // `answers` : id -> chosen option number (0, 1, 2 ...), or -1 if skipped.
  //             A question that is missing from this object is unanswered.
  // ==========================================================================
  const state = { index: 0, answers: Object.create(null) };
  let busy = false;       // true while a slide animation runs (ignores double clicks)
  let leaving = false;    // true once the visitor confirmed they want to leave

  // Optional help text. If gut-score-help.js failed to load, the quiz still works.
  const help = window.GUT_SCORE_HELP || {};
  const tipDefs = window.GUT_SCORE_TIPS || {};
  const bristolArt = window.GUT_SCORE_BRISTOL || {};
  const bristolTypes = window.GUT_SCORE_BRISTOL_TYPES || [];

  // Page elements we touch often.
  const intro = document.getElementById("intro-view"), quiz = document.getElementById("quiz-view"), result = document.getElementById("result-view");
  const panel = document.getElementById("quiz-panel"), rail = document.getElementById("section-rail");
  const adult = document.getElementById("adult-confirmation"), introError = document.getElementById("intro-error");
  const prevBtn = document.getElementById("prev-button"), skipBtn = document.getElementById("skip-button"), nextBtn = document.getElementById("next-button");
  const message = document.getElementById("minimum-error");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- Small helpers -------------------------------------------------------
  // esc(): makes text safe to place inside HTML (so "<" in a label cannot break the page).
  function esc(value) { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  // An "answered" question has a real choice (0 or higher). -1 means skipped.
  function isAnswered(id) { const v = state.answers[id]; return Number.isInteger(v) && v >= 0; }
  function answeredCount() { return questions.filter(q => isAnswered(q.id)).length; }
  function hasAnyActivity() { return Object.keys(state.answers).length > 0; }
  function sectionOf(item) { return sections.find(s => s.category === item.category); }
  function questionsIn(section) { return questions.filter(q => q.category === section.category); }
  function show(view, heading) {
    intro.hidden = view !== "intro"; quiz.hidden = view !== "quiz"; result.hidden = view !== "result";
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    setTimeout(() => heading?.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 120);
  }

  // ==========================================================================
  // PROGRESS: section rail, dots, counters
  // ==========================================================================
  // The rail has one row per section showing "answered / total" and a check
  // mark once every question in that section has a real answer.
  function renderRail() {
    const current = sectionOf(questions[state.index]);
    rail.innerHTML = sections.map((section, i) => {
      const list = questionsIn(section), done = list.filter(q => isAnswered(q.id)).length;
      const complete = done === list.length, active = section === current;
      const pct = Math.round(done / list.length * 100);
      return `<li class="gs-step${active ? " is-active" : ""}${complete ? " is-complete" : ""}">
        <button type="button" class="gs-step__btn" data-jump-section="${i}"${active ? ' aria-current="step"' : ""}>
          <span class="gs-step__badge" aria-hidden="true">${complete ? "✓" : i + 1}</span>
          <span class="gs-step__text"><strong>${esc(section.title)}</strong><span>${done} of ${list.length} answered${complete ? " · complete" : ""}</span></span>
          <span class="gs-step__bar" aria-hidden="true"><span style="width:${pct}%"></span></span>
        </button></li>`;
    }).join("");
  }
  // The overall bar, counter and the "x of 24 answered" line.
  function renderCounters() {
    const n = questions.length, count = answeredCount(), pos = state.index + 1, pct = Math.round(pos / n * 100);
    document.getElementById("section-count").textContent = `Question ${pos} of ${n}`;
    document.getElementById("progress-percent").textContent = `${pct}%`;
    document.getElementById("progress-fill").style.width = `${pct}%`;
    document.getElementById("progress-track").setAttribute("aria-valuenow", String(pct));
    document.getElementById("answered-count").textContent = count >= MIN_ANSWERS
      ? `${count} of ${n} answered · minimum reached ✓`
      : `${count} of ${n} answered · at least ${MIN_ANSWERS} needed`;
  }
  // Previous / Skip / Continue. They keep their position; only text and state change.
  function renderFooter() {
    const item = questions[state.index], last = state.index === questions.length - 1, answered = state.answers[item.id] !== undefined;
    prevBtn.disabled = state.index === 0;
    nextBtn.innerHTML = last ? "See my score" : 'Continue <span aria-hidden="true">→</span>';
    nextBtn.setAttribute("aria-disabled", String(!answered));
    nextBtn.classList.toggle("is-waiting", !answered);
    // When an answer exists the middle slot offers to clear it; otherwise it offers to skip.
    skipBtn.textContent = isAnswered(item.id) ? "Clear answer" : "Skip this question";
    skipBtn.dataset.mode = isAnswered(item.id) ? "clear" : "skip";
    message.hidden = true;
  }
  function refreshProgress() { renderRail(); renderCounters(); renderFooter(); }

  // ==========================================================================
  // QUESTION SCREEN
  // ==========================================================================
  // Splits "How often ...? (extra detail)" into the question and the small print.
  function splitPrompt(text) {
    const q = text.indexOf("?");
    return q === -1 || q === text.length - 1 ? [text, ""] : [text.slice(0, q + 1), text.slice(q + 1).trim()];
  }
  // One row of dots for the current section: filled = answered, ring = current.
  function dotsMarkup(item) {
    const list = questionsIn(sectionOf(item));
    return list.map(q => {
      const idx = questions.indexOf(q), cls = ["gs-dot", isAnswered(q.id) ? "is-answered" : "", state.answers[q.id] === -1 ? "is-skipped" : "", q === item ? "is-current" : ""].join(" ");
      const status = isAnswered(q.id) ? "answered" : state.answers[q.id] === -1 ? "skipped" : "not answered";
      return `<button type="button" class="${cls}" data-jump="${idx}" aria-label="Question ${idx + 1}, ${esc(q.name)}, ${status}"${q === item ? ' aria-current="true"' : ""}></button>`;
    }).join("");
  }
  // The tick that appears inside a selected option.
  const CHECK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function optionMarkup(item, choice, index, extra = "") {
    const selected = state.answers[item.id] === index;
    return `<label class="gs-option${selected ? " is-selected" : ""}${extra}" for="a-${item.id}-${index}">
      <input id="a-${item.id}-${index}" type="radio" name="answer-${item.id}" value="${index}"${selected ? " checked" : ""}>
      <span class="gs-option__mark" aria-hidden="true">${CHECK}</span>`;
  }
  // Standard answer list.
  function choicesMarkup(item) {
    return `<div class="gs-options">${item.choices.map((c, i) => optionMarkup(item, c, i) + `<span class="gs-option__text">${esc(c.label)}</span></label>`).join("")}</div>`;
  }
  // Bristol Stool Scale: picture cards in chart order (1 → 7), plus a hard-to-loose strip.
  function bristolMarkup(item) {
    const cards = bristolTypes.map(info => {
      const index = item.choices.findIndex(c => c.label.startsWith(info.match));
      if (index === -1) return "";
      const choice = item.choices[index];
      const [title, ...rest] = choice.label.split(" - ");
      const desc = rest.join(" - ").replace(/\s*\(normal\)\s*/i, "");   // keep the card neutral: no hint about "best" answers
      const art = info.types.map(t => bristolArt[t] || "").join("");
      return optionMarkup(item, choice, index, " gs-option--bristol") + `<span class="gs-bristol__art">${art}</span><span class="gs-option__text"><strong>${esc(title)}</strong><span>${esc(desc)}</span></span></label>`;
    }).join("");
    return `<div class="gs-bristol"><div class="gs-options gs-options--bristol">${cards}</div>
      <div class="gs-bristol__scale" aria-hidden="true"><span>Harder, slower</span><i></i><span>Looser, faster</span></div></div>`;
  }
  // Small ⓘ buttons that open a pop-up definition (e.g. "What is a prebiotic food?").
  function tipsMarkup(item) {
    const keys = (help[item.id]?.tips || []).filter(k => tipDefs[k]);
    if (!keys.length) return "";
    return `<div class="gs-tips">${keys.map(k => {
      const t = tipDefs[k], id = `tip-${item.id}-${k}`;
      return `<span class="gs-tip"><button type="button" class="gs-tip__btn" aria-expanded="false" aria-controls="${id}"><span class="gs-tip__i" aria-hidden="true">i</span>${esc(t.label)}</button><span id="${id}" class="gs-tip__pop" role="region" aria-label="${esc(t.title)}" hidden><strong>${esc(t.title)}</strong>${esc(t.text)}</span></span>`;
    }).join("")}</div>`;
  }
  function renderQuestion() {
    const item = questions[state.index], section = sectionOf(item), list = questionsIn(section);
    const [main, extra] = splitPrompt(item.prompt), note = help[item.id]?.note;
    const naHint = item.id === "D7" ? '<p class="gs-note gs-note--hint">Choose “Not applicable” if you are vegetarian or vegan. This question is then left out and the other answers are rescaled.</p>' : "";
    panel.innerHTML = `
      <div class="gs-qhead">
        <p class="section-kicker">${esc(section.title)} · ${list.indexOf(item) + 1} of ${list.length}</p>
        <div class="gs-dots" role="group" aria-label="Questions in ${esc(section.title)}">${dotsMarkup(item)}</div>
      </div>
      <p class="gs-qtopic">${esc(item.name)}</p>
      <h2 id="question-title" class="gs-qtitle" tabindex="-1">${esc(main)}</h2>
      ${extra ? `<p class="gs-qextra">${esc(extra)}</p>` : ""}
      ${tipsMarkup(item)}
      ${note ? `<p class="gs-note"><span class="gs-note__label">In plain words</span>${esc(note)}</p>` : ""}
      ${naHint}
      <fieldset class="gs-question"><legend class="sr-only">${esc(item.name)}: ${esc(main)}</legend>
        ${item.id === "S2" ? bristolMarkup(item) : choicesMarkup(item)}
      </fieldset>`;
    refreshProgress();
  }

  // ==========================================================================
  // MOVING BETWEEN QUESTIONS (with a slide animation)
  // ==========================================================================
  // direction: 1 = forward (new card arrives from the right), -1 = backward.
  async function goTo(target, direction) {
    if (busy || target < 0 || target >= questions.length) return;
    busy = true; closeTips();
    if (reduceMotion.matches || target === state.index) {
      state.index = target; renderQuestion();
    } else {
      // 1) slide the old card out, 2) swap its content, 3) slide the new card in.
      const out = panel.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-direction * 28}px)` }], { duration: 150, easing: "ease-in", fill: "forwards" });
      await out.finished;
      state.index = target; renderQuestion(); out.cancel();
      await panel.animate([{ opacity: 0, transform: `translateX(${direction * 28}px)` }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" }).finished;
    }
    busy = false;
    panel.querySelector("#question-title")?.focus({ preventScroll: true });
  }
  function firstOpenIndex(fromSection) {
    // The first question that has no real answer (optionally limited to one section).
    const pool = fromSection ? questionsIn(fromSection) : questions;
    const open = pool.find(q => !isAnswered(q.id));
    return questions.indexOf(open || pool[0]);
  }
  function next() {
    const item = questions[state.index];
    if (state.answers[item.id] === undefined) {          // nothing chosen yet: explain instead of silently failing
      message.textContent = "Choose an answer, or use “Skip this question”."; message.hidden = false;
      if (!reduceMotion.matches) nextBtn.animate([{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }], { duration: 220 });
      return;
    }
    if (state.index === questions.length - 1) finish(); else goTo(state.index + 1, 1);
  }


  // ==========================================================================
  // TOOLTIPS (the little ⓘ buttons)
  // ==========================================================================
  function closeTips(except) {
    document.querySelectorAll(".gs-tip__btn[aria-expanded='true']").forEach(btn => {
      if (btn === except) return;
      btn.setAttribute("aria-expanded", "false"); btn.dataset.pinned = "";
      document.getElementById(btn.getAttribute("aria-controls")).hidden = true;
    });
  }
  function setTip(btn, open) {
    const pop = document.getElementById(btn.getAttribute("aria-controls"));
    if (open) closeTips(btn);
    btn.setAttribute("aria-expanded", String(open)); pop.hidden = !open;
    if (open) {                                        // keep the pop-up inside the screen
      pop.style.left = "0px";
      const overflow = pop.getBoundingClientRect().right - (window.innerWidth - 12);
      if (overflow > 0) pop.style.left = `${-overflow}px`;
    }
  }

  // ==========================================================================
  // CONFIRMATION DIALOG
  // --------------------------------------------------------------------------
  // askDialog() shows the <dialog> and returns a Promise that resolves to true
  // (the main button) or false (the other button, or the Escape key).
  // ==========================================================================
  const dialog = document.getElementById("gs-dialog");
  function askDialog({ title, text, ok, cancel, danger = false }) {
    if (typeof dialog.showModal !== "function") return Promise.resolve(window.confirm(`${title}\n\n${text}`));   // very old browsers
    document.getElementById("gs-dialog-title").textContent = title;
    document.getElementById("gs-dialog-text").textContent = text;
    const okBtn = document.getElementById("gs-dialog-ok");
    okBtn.textContent = ok; okBtn.classList.toggle("gs-danger", danger);
    document.getElementById("gs-dialog-cancel").textContent = cancel;
    return new Promise(resolve => {
      dialog.returnValue = "";
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "ok"), { once: true });
      dialog.showModal();
    });
  }
  function confirmExit() {
    const n = answeredCount();
    return askDialog({
      title: "Leave the check-in?",
      text: `You have answered ${n} ${n === 1 ? "question" : "questions"}. If you leave now those answers will be lost, because nothing is saved.`,
      ok: "Leave and discard", cancel: "Keep answering", danger: true,
    });
  }
  // Warn on tab close / refresh as well (the browser shows its own wording).
  window.addEventListener("beforeunload", e => {
    if (!quiz.hidden && hasAnyActivity() && !leaving) { e.preventDefault(); e.returnValue = ""; }
  });

  // ==========================================================================
  // SCORING (unchanged from the previous version)
  // ==========================================================================
  // Formula: Σ(points/4 × item weight) / Σ(answered item weight) × 100.
  // Skips and N/A are left out; a minimum of 15 actual responses is enforced separately.
  function calculate() {
    let numerator=0,denominator=0,included=0,na=0;
    for(const item of questions){const i=state.answers[item.id];if(!Number.isInteger(i)||i<0)continue;const choice=item.choices[i];if(!choice||choice.points<0){na++;continue;}numerator+=(choice.points/4)*item.weight;denominator+=item.weight;included++;}
    return denominator?{score:Math.round(numerator/denominator*100),answered:answeredCount(),included,na,denominator}:null;
  }
  function answerFor(id){const item=questions.find(q=>q.id===id),i=state.answers[id],choice=item?.choices[i];return item&&choice&&choice.points>=0?{item,choice,points:choice.points}:null;}
  function chooseRecommendations(){
    const eligible=recommendations.filter(r=>{const a=answerFor(r.id);return r.area!=="Digestive symptoms"&&a&&a.points<=r.max&&!(r.id==="D7"&&a.choice.points<0);}).sort((a,b)=>b.priority-a.priority);
    // Spread the short action list across categories; symptom prompts may still be shown as separate clinical follow-ups.
    const chosen=[]; for(const area of ["Diet","Hydration","Lifestyle"]){const next=eligible.find(r=>r.area===area&&!chosen.includes(r));if(next)chosen.push(next);if(chosen.length===3)break;}
    for(const r of eligible){if(chosen.length===3)break;if(!chosen.includes(r))chosen.push(r);}return chosen;
  }
  function chartMarkup(){return ["Diet","Hydration","Lifestyle","Digestive symptoms"].map(area=>{
    const items=questions.filter(q=>q.category===area);let got=0,max=0;
    for(const item of items){const a=answerFor(item.id);if(!a)continue;got+=a.points/4*item.weight;max+=item.weight;}
    const pct=max?Math.round(got/max*100):0;
    return `<div class="category-row"><div class="category-row__label"><strong>${esc(area)}</strong><span>${max?`${pct}% of answered weight`:`Not enough answers`}</span></div><div class="category-track" role="img" aria-label="${esc(area)} ${max?pct+" percent":"not scored"}"><span style="width:${pct}%"></span></div></div>`;
  }).join("");}
  // Sends a short, anonymous summary of the answers to the report writer (see js/gut-report.js).
  function categoryPercents(){const out={};["Diet","Hydration","Lifestyle","Digestive symptoms"].forEach(area=>{let got=0,max=0;for(const item of questions.filter(q=>q.category===area)){const a=answerFor(item.id);if(!a)continue;got+=a.points/4*item.weight;max+=item.weight;}out[area]=max?Math.round(got/max*100):null;});return out;}
  function startReport(score,band,care,fallbackHTML){
    const mount=document.getElementById("ai-report");if(!mount)return;
    if(!window.GutReport){mount.innerHTML=fallbackHTML;mount.setAttribute("aria-busy","false");return;}
    const answers=questions.filter(q=>isAnswered(q.id)).map(q=>`${q.name}: ${q.choices[state.answers[q.id]].label}`);
    window.GutReport.start({mount,fallback:()=>fallbackHTML,payload:{score:score.score,band:band.name,care,categories:categoryPercents(),answers}});
  }
  function renderResult(score,band){
    const strengths=questions.map(item=>{const a=answerFor(item.id);return a&&a.points>=strengthThresholds[item.id]?{item,points:a.points,earned:a.points*item.weight/4}:null;}).filter(Boolean).sort((a,b)=>b.earned-a.earned).slice(0,3);
    const actions=chooseRecommendations();
    // Digestive symptom prompts remain separate from the capped lifestyle actions per workbook guidance.
    const symptomRules={S1:1,S2:2,S3:2,S4:2,S5:2,S6:2};
    const symptomCards=Object.entries(symptomRules).map(([id,max])=>{const a=answerFor(id);if(!a||a.points>max)return "";const rule=recommendations.find(r=>r.id===id);return `<article class="dashboard-card dashboard-card--symptom"><span class="recommendation-card__tag">Digestive follow-up</span><h3>${esc(rule.title)}</h3><p>${esc(rule.text)}</p></article>`;}).filter(Boolean).join("");
    const care=questions.some(q=>q.category==="Digestive symptoms"&&(answerFor(q.id)?.points??4)<=1);
    const scoreBand=[{low:0,high:39,label:"More areas to work on"},{low:40,high:54,label:"Several areas to work on"},{low:55,high:69,label:"Some areas to improve"},{low:70,high:84,label:"Generally supportive habits"},{low:85,high:100,label:"Stronger supportive habits"}].map(b=>`<span class="band-pill ${score.score>=b.low&&score.score<=b.high?"band-pill--active":""}">${b.low}–${b.high} ${b.label}</span>`).join("");
    const strengthCards=strengths.length?strengths.map(s=>`<article class="dashboard-card dashboard-card--strength"><span class="recommendation-card__tag">Going well · ${esc(s.item.category)}</span><h3>${esc(s.item.name)}</h3><p>Your answer falls in the scheme’s “going well” range.</p></article>`).join(""):'<p class="empty-recommendations">No “going well” threshold was reached in the answered items. This is only a project score; it is not a judgement.</p>';
    const actionCards=actions.length?actions.map(r=>`<article class="dashboard-card"><span class="recommendation-card__tag">${esc(r.area)} · suggested next step</span><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></article>`).join(""):'<p class="empty-recommendations">No specific suggestion was triggered by your answers. Explore the food and lifestyle guides for general ideas.</p>';
    // Built-in suggestions (fixed, reviewed copy). They are shown only if the personalised report cannot be created.
    const fallbackHTML=`      ${symptomCards?`<section class="result-section"><div class="result-section__heading"><h2>Digestive symptom follow-up</h2><p>These prompts are not diagnoses and are kept separate from habit suggestions.</p></div><div class="dashboard-grid">${symptomCards}</div></section>`:""}
      <section class="result-section"><div class="result-section__heading"><h2>Strengths in your answers</h2><p>These appear when an answer meets the workbook’s “going well” threshold.</p></div><div class="dashboard-grid">${strengthCards}</div></section>
      <section class="result-section"><div class="result-section__heading"><h2>Small next steps</h2><p>Up to three suggestions, selected from answer-level thresholds and spread across areas.</p></div><div class="dashboard-grid">${actionCards}</div></section>`;
    result.innerHTML=`<header class="result-header"><div><p class="gs-eyebrow"><span class="gs-eyebrow__dot" aria-hidden="true"></span>Your check-in is complete</p><h1 id="result-title" tabindex="-1">Your gut score dashboard</h1></div><p>A reflection tool for everyday patterns, not a health label.</p></header>
      <section class="result-hero dashboard-hero"><div class="score-dial" id="score-dial" aria-hidden="true"><div class="score-dial__content"><span id="score-number" class="score-dial__number">0</span><span class="score-dial__label">out of 100</span></div></div><div class="score-copy"><p class="section-kicker">Project-defined awareness score</p><h2>${esc(band.name)}</h2><p>${esc(band.meaning)}</p><div class="score-meta"><span class="meta-chip"><strong>${score.answered}</strong> answered</span><span class="meta-chip"><strong>${score.included}</strong> weighted items used</span><span class="meta-chip"><strong>${score.denominator}</strong> of 100 weight counted</span>${score.na?`<span class="meta-chip"><strong>${score.na}</strong> not applicable</span>`:""}</div><div class="score-band-key" aria-label="Score band guide">${scoreBand}</div></div></section>
      <section class="result-section dashboard-breakdown"><div class="result-section__heading"><h2>Pattern by area</h2><p>Each bar uses only answered, applicable items in that area.</p></div><div class="category-chart">${chartMarkup()}</div></section>
      ${care?'<section class="result-section care-banner"><h3>Consider checking in with a healthcare professional</h3><p>Some digestive answers fell in a lower range. If symptoms persist, worsen or affect daily life, discuss them with a clinician. Seek prompt medical evaluation for blood in stool, black stools, unexplained weight loss, persistent pain, difficulty swallowing or symptoms that wake you at night.</p></section>':""}
      <section id="ai-report" class="report" aria-live="polite" aria-busy="true"></section>
      <p class="score-disclaimer">Unanswered and not-applicable answers are excluded and the remaining weights are rescaled. The score bands and weights are project-defined and have not been clinically validated. This is general education, not a diagnosis or treatment plan.</p><div class="result-actions"><button class="button button--primary" type="button" data-action="restart">Start over</button><button class="button button--quiet" type="button" data-action="edit-answers">Review answers</button><button class="button button--quiet" type="button" data-gutty-ask="Based on my questionnaire answers, what should I focus on first, and what Indian foods could help?">Ask Gutty about my result</button></div>`;
    startReport(score,band,care,fallbackHTML);
  }
  function animateScore(value){const n=document.getElementById("score-number"),dial=document.getElementById("score-dial");dial.style.setProperty("--score-progress",`${value}%`);if(reduceMotion.matches){n.textContent=value;return;}const start=performance.now();function frame(now){const p=Math.min(1,(now-start)/750);n.textContent=Math.round(value*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(frame);}requestAnimationFrame(frame);}

  // ==========================================================================
  // FINISHING
  // ==========================================================================
  async function finish() {
    const count = answeredCount();
    if (count < MIN_ANSWERS) {
      const more = MIN_ANSWERS - count;
      const go = await askDialog({
        title: "A few more answers needed",
        text: `You have answered ${count} of the ${MIN_ANSWERS} questions needed for a score. Answer ${more} more ${more === 1 ? "question" : "questions"} to continue. Skipped questions can be answered now.`,
        ok: "Go to the first unanswered", cancel: "Stay here",
      });
      if (go) goTo(firstOpenIndex(), -1);
      return;
    }
    const score = calculate();
    if (!score) return;
    shareWithGutty(score);
    renderResult(score, bands.find(b => score.score >= b.lower) || bands.at(-1));
    show("result", document.getElementById("result-title"));
    animateScore(score.score);
  }
  // Gives Ask Gutty a short text summary of the visitor's answers so its replies can refer to them.
  // It is sent only when the visitor asks Gutty a question, and only to our own server.
  function shareWithGutty(score) {
    if (!window.Gutty) return;
    const lines = questions.filter(q => isAnswered(q.id)).map(q => `${q.name}: ${q.choices[state.answers[q.id]].label}`);
    window.Gutty.setContext(`Gut Score ${score.score}/100 (${(bands.find(b => score.score >= b.lower) || bands.at(-1)).name}). Self-reported answers: ${lines.join("; ")}`);
  }
  async function exitQuiz() {
    if (hasAnyActivity() && !(await confirmExit())) return;
    restart();
  }
  function restart() {
    state.index = 0; state.answers = Object.create(null); adult.checked = false; introError.hidden = true; result.innerHTML = "";
    show("intro", document.getElementById("page-title"));
  }

  // ==========================================================================
  // EVENTS
  // ==========================================================================
  document.getElementById("start-button").addEventListener("click", () => {
    if (!adult.checked) { introError.hidden = false; adult.focus(); return; }
    introError.hidden = true; state.index = 0; renderQuestion();
    show("quiz", panel.querySelector("#question-title"));
  });
  document.getElementById("quit-button").addEventListener("click", exitQuiz);
  prevBtn.addEventListener("click", () => goTo(state.index - 1, -1));
  nextBtn.addEventListener("click", next);
  skipBtn.addEventListener("click", () => {
    const item = questions[state.index];
    if (skipBtn.dataset.mode === "clear") {               // remove the chosen answer
      delete state.answers[item.id];
      panel.querySelectorAll(".gs-option").forEach(l => { l.classList.remove("is-selected"); l.querySelector("input").checked = false; });
      refreshProgress();
    } else { state.answers[item.id] = -1; refreshProgress(); next(); }
  });

  // A radio button was chosen: remember it and update the highlights (no re-render, so focus stays put).
  panel.addEventListener("change", e => {
    if (!e.target.matches('input[type="radio"][name^="answer-"]')) return;
    state.answers[e.target.name.slice(7)] = Number(e.target.value);
    panel.querySelectorAll(".gs-option").forEach(l => l.classList.toggle("is-selected", l.querySelector("input").checked));
    refreshProgress();
  });

  // Delegated clicks: tooltips, dots, section rail, result buttons, and in-site links.
  document.addEventListener("click", async e => {
    const tip = e.target.closest(".gs-tip__btn");
    if (tip) { const open = tip.getAttribute("aria-expanded") !== "true"; setTip(tip, open); tip.dataset.pinned = open ? "1" : ""; return; }
    if (!e.target.closest(".gs-tip")) closeTips();

    const dot = e.target.closest("[data-jump]");
    if (dot) { const t = Number(dot.dataset.jump); goTo(t, t > state.index ? 1 : -1); return; }
    const sec = e.target.closest("[data-jump-section]");
    if (sec) { const t = firstOpenIndex(sections[Number(sec.dataset.jumpSection)]); goTo(t, t > state.index ? 1 : -1); return; }

    const action = e.target.closest("[data-action]")?.dataset.action;
    if (action === "restart") restart();
    if (action === "edit-answers") { state.index = 0; renderQuestion(); show("quiz", panel.querySelector("#question-title")); }

    // Leaving through a header/footer link while answers exist: ask first.
    const link = e.target.closest("a[href]");
    if (link && !quiz.hidden && hasAnyActivity() && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && link.target !== "_blank" && !/^(#|javascript:|mailto:|tel:)/.test(link.getAttribute("href"))) {
      e.preventDefault();
      if (await confirmExit()) { leaving = true; location.href = link.href; }
    }
  });
  // Mouse hover also opens a tooltip (keyboard users get it from the button itself).
  document.addEventListener("pointerover", e => {
    const wrap = e.target.closest?.(".gs-tip");
    if (wrap && e.pointerType === "mouse") { const b = wrap.querySelector(".gs-tip__btn"); if (b.getAttribute("aria-expanded") !== "true") setTip(b, true); }
  });
  document.addEventListener("pointerout", e => {
    const wrap = e.target.closest?.(".gs-tip");
    if (wrap && e.pointerType === "mouse" && !wrap.contains(e.relatedTarget)) { const b = wrap.querySelector(".gs-tip__btn"); if (!b.dataset.pinned) setTip(b, false); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeTips(); });
})();
