/*
 * gut-report.js — the personalised report on the Gut Score dashboard
 * ---------------------------------------------------------------------------
 * gut-score.js calls GutReport.start() once the score is calculated.
 * This file then:
 *   1. shows an animated "Gutty is reading your answers" loading state,
 *   2. sends the answers (never names or contact details) to OUR server at
 *      /api/gutty-report, which asks Gemini to write the report,
 *   3. draws the report as cards, a checklist, food lists and a sample day,
 *   4. if anything fails, falls back to the fixed built-in suggestions.
 * The API key is never here; it stays in server/server.js.
 */
(function () {
  "use strict";
  var API = window.GUTTY_REPORT_API || "/api/gutty-report";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var EVIDENCE = { strong: "Strong guidance", moderate: "Moderate evidence", limited: "Early or limited evidence" };
  var STATUS = [
    "Reading your answers…",
    "Looking at the pattern across diet, hydration and lifestyle…",
    "Matching everyday Indian foods to your gaps…",
    "Checking whether anything is worth a doctor’s attention…",
    "Putting your report together…"
  ];
  var ICON_SPARK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2l1.8 5.4L19 9l-5.2 1.6L12 16l-1.8-5.4L5 9l5.2-1.6zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---- Loading state ---------------------------------------------------------
  function loadingMarkup() {
    return '<div class="rp-loading" role="status">' +
      '<div class="rp-loading__top"><span class="rp-orb" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<div><p class="rp-eyebrow">' + ICON_SPARK + ' Personalised report</p><h2>Gutty is preparing your report</h2><p class="rp-status" id="rp-status">' + STATUS[0] + '</p></div></div>' +
      '<div class="rp-skeletons" aria-hidden="true"><span></span><span></span><span></span></div></div>';
  }

  // ---- Report pieces ---------------------------------------------------------
  function block(i, cls, inner) { return '<section class="rp-block ' + cls + '" style="--i:' + i + '">' + inner + '</section>'; }

  function render(r) {
    var n = 0, html = "";
    html += block(n++, "rp-lead",
      '<p class="rp-eyebrow">' + ICON_SPARK + ' Personalised report by Gutty</p><h2>' + esc(r.headline || "Your personalised report") + '</h2><p>' + esc(r.interpretation) + '</p>');

    if (r.see_doctor && r.see_doctor.level !== "none") {
      var urgent = r.see_doctor.level === "urgent";
      html += block(n++, "rp-doctor" + (urgent ? " rp-doctor--urgent" : ""),
        '<span class="rp-doctor__icon" aria-hidden="true">' + (urgent ? "!" : "✚") + '</span><div><h3>' + (urgent ? "Please seek medical attention promptly" : "Worth checking in with a healthcare professional") + '</h3><p>' + esc(r.see_doctor.note) + '</p></div>');
    }

    if (r.strengths && r.strengths.length) {
      html += block(n++, "rp-section", '<h3 class="rp-h">What’s going well</h3><div class="rp-grid">' +
        r.strengths.map(function (s) { return '<article class="rp-card rp-card--good"><span class="rp-tick" aria-hidden="true">' + ICON_CHECK + '</span><h4>' + esc(s.title) + '</h4><p>' + esc(s.detail) + '</p></article>'; }).join("") + '</div>');
    }

    if (r.focus_areas && r.focus_areas.length) {
      html += block(n++, "rp-section", '<h3 class="rp-h">Where to focus first</h3><p class="rp-sub">Tick off the steps as you try them. <span id="rp-progress"></span></p><div class="rp-focus">' +
        r.focus_areas.map(function (f, fi) {
          return '<article class="rp-card rp-focus__item"><div class="rp-focus__head"><span class="rp-num">' + (fi + 1) + '</span><h4>' + esc(f.title) + '</h4><span class="rp-evidence rp-evidence--' + esc(f.evidence) + '">' + esc(EVIDENCE[f.evidence] || EVIDENCE.moderate) + '</span></div>' +
            '<p>' + esc(f.why) + '</p><ul class="rp-checks">' + (f.actions || []).map(function (a, ai) {
              var id = "rp-a-" + fi + "-" + ai;
              return '<li><input type="checkbox" id="' + id + '" class="rp-check"><label for="' + id + '"><span class="rp-box" aria-hidden="true">' + ICON_CHECK + '</span><span>' + esc(a) + '</span></label></li>';
            }).join("") + '</ul></article>';
        }).join("") + '</div>');
    }

    if ((r.foods_to_add && r.foods_to_add.length) || (r.foods_to_limit && r.foods_to_limit.length)) {
      var list = function (arr, cls) { return (arr || []).map(function (f) { return '<li class="' + cls + '"><strong>' + esc(f.food) + '</strong><span>' + esc(f.why) + '</span></li>'; }).join(""); };
      html += block(n++, "rp-section", '<h3 class="rp-h">Indian foods to build around</h3><div class="rp-foods">' +
        '<div class="rp-foods__col rp-foods__col--add"><h4>Add more of</h4><ul>' + list(r.foods_to_add, "rp-pop") + '</ul></div>' +
        '<div class="rp-foods__col rp-foods__col--limit"><h4>Go a little easier on</h4><ul>' + list(r.foods_to_limit, "rp-pop") + '</ul></div></div>');
    }

    var d = r.sample_day || {}, meals = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["snack", "Snack"], ["dinner", "Dinner"]].filter(function (m) { return d[m[0]]; });
    if (meals.length) {
      html += block(n++, "rp-section", '<h3 class="rp-h">A sample day</h3><p class="rp-sub">One example only. Swap in what you enjoy, can afford and tolerate.</p>' +
        '<div class="rp-day"><div class="rp-tabs" role="tablist" aria-label="Meals">' + meals.map(function (m, i) { return '<button type="button" role="tab" class="rp-tab" id="rp-tab-' + m[0] + '" aria-selected="' + (i === 0) + '" aria-controls="rp-day-panel" data-meal="' + m[0] + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + m[1] + '</button>'; }).join("") + '<span class="rp-tab-pill" aria-hidden="true"></span></div>' +
        '<div class="rp-day__panel" id="rp-day-panel" role="tabpanel" aria-labelledby="rp-tab-' + meals[0][0] + '"><p id="rp-day-text">' + esc(d[meals[0][0]]) + '</p></div></div>');
    }

    if (r.habits && r.habits.length) {
      html += block(n++, "rp-section", '<h3 class="rp-h">Daily habits that go with it</h3><ul class="rp-habits">' + r.habits.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join("") + '</ul>');
    }

    html += block(n++, "rp-footer",
      (r.see_doctor && r.see_doctor.level === "none" && r.see_doctor.note ? '<p><strong>Professional advice:</strong> ' + esc(r.see_doctor.note) + '</p>' : "") +
      '<p><strong>How certain is this?</strong> ' + esc(r.uncertainty || "This report is general education based on self-reported answers. It cannot identify a cause or diagnose a condition.") + '</p>' +
      '<div class="rp-actions"><button type="button" class="button button--primary" data-gutty-ask="I have a few follow-up questions about my report.">Ask Gutty a follow-up</button><button type="button" class="button button--quiet" data-rp="print">Print or save as PDF</button></div>');
    return html;
  }

  // ---- Interactions after the report is drawn -------------------------------
  function wire(mount, report) {
    // Reveal each block as it scrolls into view.
    var blocks = mount.querySelectorAll(".rp-block");
    if (reduce || !("IntersectionObserver" in window)) { blocks.forEach(function (b) { b.classList.add("in"); }); }
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.1 });
      blocks.forEach(function (b) { io.observe(b); });
    }
    // "x of y steps tried" counter.
    
    if (!mount._rpWired) { mount._rpWired = true; mount.addEventListener("change", function (e) { if (e.target.classList.contains("rp-check")) { var p2 = mount.querySelector("#rp-progress"), all = mount.querySelectorAll(".rp-check"), done = mount.querySelectorAll(".rp-check:checked").length; if (p2) p2.textContent = done ? done + " of " + all.length + " tried" : ""; } }); }
    // Sample-day tabs (click, plus arrow keys for keyboard users).
    var tabs = Array.prototype.slice.call(mount.querySelectorAll(".rp-tab")), pill = mount.querySelector(".rp-tab-pill"), text = mount.querySelector("#rp-day-text");
    function movePill(t) { if (pill && t) { pill.style.width = t.offsetWidth + "px"; pill.style.transform = "translateX(" + t.offsetLeft + "px)"; } }
    function pick(t, focus) {
      tabs.forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; });
      movePill(t); if (focus) t.focus();
      var panel = mount.querySelector("#rp-day-panel"); panel.setAttribute("aria-labelledby", t.id);
      text.textContent = report.sample_day[t.getAttribute("data-meal")];
      if (!reduce) text.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "ease-out" });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(t); });
      t.addEventListener("keydown", function (e) { var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); pick(tabs[(i + k + tabs.length) % tabs.length], true); } });
    });
    setTimeout(function () { movePill(tabs[0]); }, 60); window.addEventListener("resize", function () { movePill(mount.querySelector(".rp-tab[aria-selected=true]")); });
    var print = mount.querySelector("[data-rp=print]"); if (print) print.addEventListener("click", function () { window.print(); });
  }

  // ---- Main entry ------------------------------------------------------------
  function start(opts) {
    var mount = opts.mount; if (!mount) return;
    mount.setAttribute("aria-busy", "true"); mount.innerHTML = loadingMarkup();
    var step = 0, timer = setInterval(function () {
      var s = document.getElementById("rp-status"); if (!s) return clearInterval(timer);
      step = (step + 1) % STATUS.length; s.textContent = STATUS[step];
      if (!reduce) s.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 350 });
    }, 2200);

    var ctrl = new AbortController(), timeout = setTimeout(function () { ctrl.abort(); }, 60000);
    fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(opts.payload), signal: ctrl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || "failed"); e.code = d.error; throw e; } return d; }); })
      .then(function (report) {
        clearInterval(timer); clearTimeout(timeout);
        mount.innerHTML = render(report); mount.setAttribute("aria-busy", "false"); wire(mount, report);
      })
      .catch(function (err) {
        clearInterval(timer); clearTimeout(timeout);
        var why = { not_configured: "The personalised report isn’t switched on yet (the site owner needs to add the API key to the server).", window: "You’ve requested several reports in a short time. Please wait a few minutes and try again.", daily: "The report service has reached today’s limit." }[err.code] || "We couldn’t create the personalised report just now.";
        mount.innerHTML = '<div class="rp-fallback-note" role="status"><div><strong>' + esc(why) + '</strong><p>Here are the built-in suggestions based on your answers instead.</p></div><button type="button" class="button button--quiet" data-rp="retry">Try again</button></div>' + opts.fallback();
        mount.setAttribute("aria-busy", "false");
        var retry = mount.querySelector("[data-rp=retry]"); if (retry) retry.addEventListener("click", function () { start(opts); });
      });
  }
  window.GutReport = { start: start };
})();
