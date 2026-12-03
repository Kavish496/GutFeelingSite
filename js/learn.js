/* learn.js — builds the microbe cards and fades cards in (Learn page only) */
(function () {
  "use strict";
  var M = [
    ["Lactobacillus","Bacterium · lactic acid bacteria","rod","#5B3E96","#E9E3F5","Ferments carbohydrates and makes lactic acid. Found in curd and many fermented foods.","Not one species: the group is large and effects differ by strain. Many former Lactobacillus species were renamed in 2020."],
    ["Bifidobacterium","Bacterium · Gram-positive","branch","#5B3E96","#E9E3F5","Breaks down carbohydrates and fibre and makes acids such as acetate and lactate. Common in infants’ guts.","Different species handle different sugars, so benefits depend on the species and strain."],
    ["Faecalibacterium prausnitzii","Bacterium · butyrate producer","curve","#5B3E96","#E9E3F5","Makes butyrate, a fuel for the cells lining the colon. It needs a gut with no oxygen.","Lower levels have been seen in some bowel conditions. That is a link, not proof of cause."],
    ["Akkermansia muciniphila","Bacterium · mucus-layer dweller","oval","#CF3F6B","#FADDE5","Lives in and feeds on the gut’s protective mucus layer, which may help keep the layer renewed.","Much of the evidence comes from animals and early human studies."],
    ["Bacteroides","Bacterium · Gram-negative","rod","#CF3F6B","#FADDE5","Breaks down complex carbohydrates and dietary fibre that human enzymes cannot digest.","Helpful inside the gut, but some strains can cause infections if they spread elsewhere in the body."],
    ["Escherichia coli (E. coli)","Bacterium · Gram-negative","ecoli","#CF3F6B","#FADDE5","Most strains are harmless residents of the gut.","Some strains, such as Shiga toxin-producing E. coli, cause illness. Strain makes all the difference."],
    ["Candida","Fungus · yeast","yeast","#7A5A0B","#FBEFCB","A yeast that often lives in the gut without harm.","It can overgrow and cause infections, especially when immunity is weak or after some medicines. Common species: Candida albicans."],
    ["Methanobrevibacter smithii","Archaeon · methane producer","arch","#1D5A37","#DDF0E4","An archaeon, not a bacterium. It uses hydrogen made by other microbes to produce methane gas.","The most common archaeon in the human gut. Its health effects are still being studied."]
  ];
  var X = {"Lactobacillus": ["lactobacillus", "Bacillota (Firmicutes)", "Gram-positive \u00b7 rod", ["L._reuteri.jpg", "Gram stain of Lactobacillus reuteri, A. Dmytriv, CC BY 4.0, Wikimedia Commons"]], "Bifidobacterium": ["bifidobacterium", "Actinomycetota", "Gram-positive \u00b7 branched rod", ["Bifidobacterium_bifidum_CDC_20527.jpg", "Bifidobacterium bifidum, CDC/Dr. Lucille K. Georg (public domain), Wikimedia Commons"]], "Faecalibacterium prausnitzii": ["faecalibacterium", "Bacillota (Firmicutes)", "Gram-positive \u00b7 rod, strict anaerobe", null], "Akkermansia muciniphila": ["akkermansia", "Verrucomicrobiota", "Gram-negative \u00b7 oval", null], "Bacteroides": ["bacteroides", "Bacteroidota", "Gram-negative \u00b7 rod", null], "Escherichia coli (E. coli)": ["ecoli", "Pseudomonadota (Proteobacteria)", "Gram-negative \u00b7 rod", null], "Candida": ["candida", "Ascomycota (fungus)", "Yeast \u00b7 round or oval, budding", null], "Methanobrevibacter smithii": ["methanobrevibacter", "Methanobacteriota (archaea)", "Not stained as bacteria \u00b7 short rod / coccobacillus", null]};
  var box = document.getElementById("microbes-grid");
  if (box) M.forEach(function (m, i) {
    var b = document.createElement("button");
    var x = X[m[0]]; b.type = "button"; b.className = "lr-card lr-mic"; b.setAttribute("aria-expanded", "false");
    b.innerHTML = '<div class="art" style="color:' + m[3] + '"><svg viewBox="0 0 64 40" role="img" aria-label="Schematic drawing of ' + m[0] + '"><use href="#s-' + m[2] + '"/></svg></div>' +
      '<h3>' + m[0] + '</h3><span class="tag" style="background:' + m[4] + ';color:' + m[3] + '">' + m[1] + '</span>' +
      '<dl class="facts-s"><dt>Shape</dt><dd>' + x[2] + '</dd><dt>Group</dt><dd>' + x[1] + '</dd></dl><p class="short">' + m[5] + '</p><figcaption class="cred"></figcaption><p class="more"><strong>Good to know:</strong> ' + m[6] + '</p><p class="hint">Tap to read more</p>';
    b.addEventListener("click", function () {
      var o = b.getAttribute("aria-expanded") === "true";
      b.setAttribute("aria-expanded", String(!o));
      b.querySelector(".hint").textContent = o ? "Tap to read more" : "Tap to close";
    });
    var art = b.querySelector(".art"), cred = b.querySelector(".cred");
    var srcs = ["../img/microbes/" + x[0] + ".jpg"];
    if (x[3]) srcs.push("https://commons.wikimedia.org/wiki/Special:FilePath/" + x[3][0] + "?width=500");
    (function try_(k) {
      if (k >= srcs.length) return;
      var im = new Image(); im.alt = "Microscope image of " + m[0]; im.loading = "lazy";
      im.onload = function () { art.innerHTML = ""; art.appendChild(im); art.classList.add("photo");
        cred.textContent = k === 0 ? "Photo: see img/microbes credits" : "Image: " + x[3][1]; };
      im.onerror = function () { try_(k + 1); };
      im.src = srcs[k];
    })(0);
    box.appendChild(b);
  });

  /* ======================================================================
     PART 2 — Interactive digestive-system diagram
     ----------------------------------------------------------------------
     The drawing itself is plain SVG in the HTML. Every organ is a <g> with a
     data-organ="..." name, and every text label has the same data-organ.
     This code (a) shows information about whichever organ is selected and
     (b) animates a "food dot" along the tract.
     ====================================================================== */
  var ORGANS = {
    "mouth": ["Mouth", "Upper digestive tract", "Digestion starts here. Teeth break food into smaller pieces and saliva begins to break down starch.", "Chewing also mixes food with saliva so it is easier to swallow."],
    "salivary-glands": ["Salivary glands", "Upper digestive tract", "Three pairs of major glands make saliva. It moistens food and contains an enzyme (amylase) that starts digesting starch.", "Saliva also helps protect the teeth and mouth."],
    "oesophagus": ["Oesophagus", "Upper digestive tract", "A muscular tube about 25 cm long. Waves of muscle contraction, called peristalsis, push food down to the stomach.", "Peristalsis works even if you swallow while lying down."],
    "liver": ["Liver", "Helper organ", "Makes bile, which helps digest fats, and processes nutrients absorbed from the intestine.", "Food does not pass through the liver. It supports digestion from the side."],
    "gallbladder": ["Gallbladder", "Helper organ", "Stores bile made by the liver and releases it into the small intestine, especially after a fatty meal.", "Bile is not an enzyme. It breaks fat into tiny droplets so enzymes can work."],
    "stomach": ["Stomach", "Upper digestive tract", "A muscular bag that churns food with acid and enzymes into a thick liquid called chyme.", "Stomach acid also helps defend against many germs in food."],
    "pancreas": ["Pancreas", "Helper organ", "Releases digestive enzymes into the small intestine. It also makes insulin, which helps control blood sugar.", "It sits behind the stomach, so it is only partly visible in this drawing."],
    "small-intestine": ["Small intestine", "Small intestine", "Around 6 metres long. Most digestion finishes here and most nutrients pass into the blood through tiny finger-like folds called villi.", "It is “small” because it is narrow, not because it is short."],
    "caecum": ["Caecum", "Large intestine", "A pouch where the small and large intestines meet. Microbes begin fermenting leftover plant fibre here.", "A valve between the two intestines stops waste flowing backwards."],
    "appendix": ["Appendix", "Large intestine", "A small pouch attached to the caecum. Its exact role is still being studied. It contains immune tissue.", "Some researchers think it may act as a safe house for helpful microbes."],
    "ascending-colon": ["Ascending colon", "Large intestine", "Carries waste upward on the right side of the body. Water is absorbed here and microbes ferment fibre.", "“Ascending” simply means it travels upward."],
    "transverse-colon": ["Transverse colon", "Large intestine", "Crosses the abdomen from right to left, continuing to absorb water and salts.", "It hangs a little, like a hammock, below the stomach."],
    "descending-colon": ["Descending colon", "Large intestine", "Runs down the left side of the body and stores stool until it is ready to move on.", "By this point, most of the water has been absorbed."],
    "sigmoid-colon": ["Sigmoid colon", "Large intestine", "An S-shaped bend that leads to the rectum. Its muscles help push stool along.", "“Sigmoid” comes from the Greek letter sigma, which looks like an S."],
    "rectum": ["Rectum", "Large intestine", "Holds stool until it is time to go to the toilet.", "Stretch sensors here tell the brain when the rectum is filling."],
    "anus": ["Anus", "Large intestine", "The opening at the end of the digestive tract. Sphincter muscles control when stool leaves the body.", "Together, the colon, rectum and anus make up the large intestine, about 1.5 metres long."]
  };
  // The route the food dot follows. Each stop = [organ id, SVG path, relative duration].
  // Coordinates match the drawing in the HTML (same local space as the organs).
  var ROUTE = [
    ["mouth", "M270 36 L270 58", 1],
    ["oesophagus", "M270 58 C270 90 264 120 266 166", 1.4],
    ["stomach", "M266 166 C262 200 300 212 292 250", 2],
    ["small-intestine", "M292 250 C262 262 214 268 216 292 C218 316 302 306 306 328 C310 350 214 342 216 362 C218 382 306 372 308 392 C310 412 236 402 228 416 C220 428 192 420 182 432", 4],
    ["ascending-colon", "M182 432 L178 430 V 316", 1.6],
    ["transverse-colon", "M178 316 C178 296 192 296 208 302 C246 316 294 316 332 302 C348 296 344 312 344 326", 1.8],
    ["descending-colon", "M344 322 V 400", 1.3],
    ["sigmoid-colon", "M344 396 C344 430 312 436 290 446 C268 456 262 466 266 480", 1.5],
    ["rectum", "M266 476 V 502", 1]
  ];
  var svg = document.getElementById("gut-diagram");
  if (svg) {
    var panel = document.getElementById("organ-panel");
    var dot = document.getElementById("food-dot");
    var playBtn = document.getElementById("journey-play");
    var steps = document.querySelectorAll("[data-step-organ]");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var current = null;

    // Highlight one organ (and its label + step) and fill in the side panel.
    function select(id, fromJourney) {
      if (!ORGANS[id]) return;
      current = id;
      svg.classList.add("has-active");
      svg.querySelectorAll("[data-organ]").forEach(function (el) { el.classList.toggle("is-active", el.getAttribute("data-organ") === id); });
      steps.forEach(function (s) { s.classList.toggle("is-active", s.getAttribute("data-step-organ") === id); });
      var o = ORGANS[id];
      panel.classList.remove("is-new"); void panel.offsetWidth; panel.classList.add("is-new");
      panel.innerHTML = '<p class="organ-part">' + o[1] + '</p><h3>' + o[0] + '</h3><p>' + o[2] + '</p><p class="organ-fact"><span>Did you know?</span> ' + o[3] + '</p>';
    }
    function clear() {
      current = null; svg.classList.remove("has-active");
      svg.querySelectorAll(".is-active").forEach(function (el) { el.classList.remove("is-active"); });
      steps.forEach(function (s) { s.classList.remove("is-active"); });
      panel.innerHTML = '<p class="organ-part">Start here</p><h3>Select an organ</h3><p>Tap or hover over any organ or label in the drawing to learn what it does. Or press “Follow the food” to watch a meal travel through.</p>';
    }
    svg.addEventListener("click", function (e) { var t = e.target.closest("[data-organ]"); if (t) { stopJourney(); pinned = true; select(t.getAttribute("data-organ")); } });
    svg.addEventListener("mouseover", function (e) { var t = e.target.closest("[data-organ]"); if (t && !running) select(t.getAttribute("data-organ")); });
    svg.addEventListener("mouseleave", function () { if (!running && !pinned) clear(); });
    svg.addEventListener("focusin", function (e) { var t = e.target.closest("[data-organ]"); if (t && !running) select(t.getAttribute("data-organ")); });
    svg.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-organ]")) { e.preventDefault(); stopJourney(); select(e.target.closest("[data-organ]").getAttribute("data-organ")); } });
    steps.forEach(function (s) {
      var id = s.getAttribute("data-step-organ");
      s.addEventListener("mouseenter", function () { if (!running) select(id); });
      s.addEventListener("focus", function () { if (!running) select(id); });
      s.addEventListener("click", function () { stopJourney(); pinned = true; select(id); svg.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); });
    });
    var pinned = false;   // set true once the visitor has clicked, so the panel stays put

    // ---- Follow-the-food animation ----------------------------------------
    // We measure each route path with getTotalLength() and ask for points along it
    // with getPointAtLength(). requestAnimationFrame then moves the dot each frame.
    var segs = ROUTE.map(function (r) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", r[1]); return { id: r[0], path: p, len: p.getTotalLength(), weight: r[2] };
    });
    var totalWeight = segs.reduce(function (a, s) { return a + s.weight; }, 0);
    var running = false, raf = 0, stopIdx = 0, SECONDS = 14;

    function place(seg, t) {
      var pt = seg.path.getPointAtLength(seg.len * t);
      dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
    }
    function stopJourney() {
      if (!running && !stopIdx) return;
      running = false; cancelAnimationFrame(raf); stopIdx = 0;
      dot.classList.remove("is-on"); dot.setAttribute("cx", -50);
      playBtn.textContent = "Follow the food"; playBtn.setAttribute("aria-pressed", "false");
      svg.classList.remove("is-travelling");
    }
    function startJourney() {
      pinned = false; running = true;
      playBtn.textContent = "Stop"; playBtn.setAttribute("aria-pressed", "true");
      svg.classList.add("is-travelling"); dot.classList.add("is-on");
      var start = performance.now(), lastId = null;
      function frame(now) {
        var elapsed = (now - start) / 1000 / SECONDS * totalWeight, acc = 0, seg = null, t = 1;
        for (var i = 0; i < segs.length; i++) {
          if (elapsed <= acc + segs[i].weight) { seg = segs[i]; t = (elapsed - acc) / segs[i].weight; break; }
          acc += segs[i].weight;
        }
        if (!seg) { // finished
          running = false; stopIdx = 0; dot.classList.remove("is-on"); playBtn.textContent = "Follow the food again"; playBtn.setAttribute("aria-pressed", "false"); svg.classList.remove("is-travelling");
          setTimeout(function () { if (!running) { pinned = false; clear(); } }, 1800); return;
        }
        place(seg, Math.min(1, Math.max(0, t)));
        if (seg.id !== lastId) { lastId = seg.id; select(seg.id, true); }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    // Reduced motion: no moving dot. The button steps through the organs one click at a time.
    function stepJourney() {
      stopIdx = (stopIdx % segs.length) + 1; var seg = segs[stopIdx - 1];
      place(seg, 0.5); dot.classList.add("is-on"); select(seg.id, true);
      playBtn.textContent = stopIdx === segs.length ? "Start again" : "Next stop";
      if (stopIdx === segs.length) stopIdx = 0;
    }
    playBtn.addEventListener("click", function () {
      if (reduce) { stepJourney(); return; }
      if (running) { stopJourney(); clear(); } else startJourney();
    });
    clear();
  }

  /* ======================================================================
     PART 3 — Glossary: a list of terms with search and category filters
     ====================================================================== */
  var G = [
    ["Anaerobe", "microbes", "A microbe that grows without oxygen, like many gut bacteria."],
    ["Antibiotic", "microbes", "A medicine that kills or stops the growth of bacteria. It can also reduce helpful gut bacteria for a time."],
    ["Archaeon", "microbes", "A single-celled microbe from a separate domain of life from bacteria. Some live in the gut."],
    ["Bile", "digestive", "A fluid made by the liver and stored in the gallbladder. It helps break fats into small droplets for digestion."],
    ["Bloating", "symptoms", "A feeling of fullness or tightness in the abdomen, often linked with gas."],
    ["Bristol Stool Scale", "symptoms", "A medical chart that sorts stool into seven types by shape and firmness. It reflects how quickly stool moved through the colon."],
    ["Butyrate", "microbes", "A short-chain fatty acid made when gut microbes ferment fibre. It is a main fuel for the cells lining the colon."],
    ["Chyme", "digestive", "The thick, partly digested liquid made when the stomach churns food with acid and enzymes."],
    ["Colon", "digestive", "The main part of the large intestine. It absorbs water and hosts most of the gut microbes."],
    ["Constipation", "symptoms", "Fewer, harder or difficult-to-pass stools."],
    ["Diarrhoea", "symptoms", "Loose or watery stools, usually three or more in a day."],
    ["Dysbiosis", "microbes", "A shift in the usual balance or variety of gut microbes. Researchers use the word loosely, and it is not a diagnosis on its own."],
    ["Enzyme", "digestive", "A protein that speeds up a chemical reaction, such as breaking starch, protein or fat into smaller pieces."],
    ["Fermentation", "microbes", "Breakdown of sugars by microbes without oxygen, making acids, gases or alcohol."],
    ["Fibre", "food", "The part of plant foods that human enzymes cannot fully digest. Gut microbes can ferment much of it."],
    ["Gram-positive / Gram-negative", "microbes", "Two bacterial groups, told apart by a lab stain that reflects differences in the cell wall."],
    ["Gut–brain axis", "digestive", "The two-way communication between the gut and brain through nerves, hormones and immune signals."],
    ["Heartburn / acid reflux", "symptoms", "Stomach acid moving up into the oesophagus, causing a burning feeling in the chest."],
    ["Microbial diversity", "microbes", "How many different kinds of microbes live in a place, and how evenly they are spread. A varied community is generally more resilient."],
    ["Microbiota / microbiome", "microbes", "The microbes in a place (microbiota), and their genes (microbiome). Often used interchangeably."],
    ["Mucus layer", "digestive", "The slimy coating over the gut lining that protects it and houses microbes."],
    ["Nutrient absorption", "digestive", "The movement of nutrients from the gut into the blood, mostly across the wall of the small intestine."],
    ["Peristalsis", "digestive", "Waves of muscle contraction that push food and waste along the digestive tract."],
    ["Postbiotic", "food", "A preparation of inanimate (killed) microbes and/or their parts that gives a health benefit."],
    ["Prebiotic", "food", "A substrate, usually a type of fibre, that selected helpful microbes use as food."],
    ["Probiotic", "food", "Live microorganisms that, in adequate amounts, give a health benefit."],
    ["Resistant starch", "food", "Starch that escapes digestion in the small intestine and is fermented by microbes in the colon. Found in cooled rice or potato, legumes and slightly unripe bananas."],
    ["Short-chain fatty acids", "microbes", "Acids such as acetate, propionate and butyrate made when microbes ferment fibre."],
    ["Strain", "microbes", "A genetic variant within a species. Strains of one species can behave very differently."],
    ["Transit time", "digestive", "How long food takes to travel through the digestive tract."],
    ["Ultra-processed food", "food", "Industrial products made mostly from extracted ingredients and additives (NOVA group 4), such as packaged snacks, instant noodles and sweetened drinks."],
    ["Vagus nerve", "digestive", "A long nerve that carries signals between the brain and many organs, including the gut."],
    ["Villi", "digestive", "Tiny finger-like folds lining the small intestine. They increase the surface area for absorbing nutrients."]
  ];
  var CATS = { all: "All terms", digestive: "Digestive system", microbes: "Microbes", food: "Food & nutrition", symptoms: "Symptoms & measures" };
  var gl = document.getElementById("glossary-list");
  if (gl) {
    var q = "", cat = "all", box2 = document.getElementById("glossary-chips"), search = document.getElementById("glossary-search"), count = document.getElementById("glossary-count");
    Object.keys(CATS).forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("data-cat", k); b.setAttribute("aria-pressed", String(k === "all")); b.textContent = CATS[k];
      b.addEventListener("click", function () { cat = k; box2.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); }); renderGloss(); });
      box2.appendChild(b);
    });
    G.forEach(function (g) {
      var d = document.createElement("div"); d.className = "gl-item"; d.setAttribute("data-cat", g[1]);
      d.innerHTML = '<dt>' + g[0] + '</dt><dd>' + g[2] + '</dd>';
      d.setAttribute("data-search", (g[0] + " " + g[2]).toLowerCase()); gl.appendChild(d);
    });
    function renderGloss() {
      var shown = 0;
      gl.querySelectorAll(".gl-item").forEach(function (d) {
        var ok = (cat === "all" || d.getAttribute("data-cat") === cat) && (!q || d.getAttribute("data-search").indexOf(q) !== -1);
        d.hidden = !ok; if (ok) { shown++; d.style.setProperty("--i", String(shown)); d.classList.remove("pop"); void d.offsetWidth; d.classList.add("pop"); }
      });
      count.textContent = shown + (shown === 1 ? " term" : " terms");
      document.getElementById("glossary-empty").hidden = shown !== 0;
    }
    search.addEventListener("input", function () { q = search.value.trim().toLowerCase(); renderGloss(); });
    renderGloss();
  }

  /* ======================================================================
     PART 4 — Scroll effects: reveal on scroll, reading progress, active topic
     ====================================================================== */
  var root = document.documentElement;
  var reveals = document.querySelectorAll("[data-reveal], .lr-card, .lr-fig, .lr-steps li, .gl-item");
  reveals.forEach(function (el, i) { if (!el.hasAttribute("data-reveal")) el.setAttribute("data-reveal", ""); });
  document.querySelectorAll(".lr-grid, .lr-tri, .lr-steps").forEach(function (grid) {
    Array.prototype.forEach.call(grid.children, function (c, i) { c.style.setProperty("--d", Math.min(i, 8) * 70 + "ms"); });
  });
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("lr-anim");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll("[data-reveal]").forEach(function (el) { io.observe(el); });
  }
  // Reading-progress bar
  var bar = document.getElementById("lr-progress-fill");
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar && h > 0) bar.style.width = Math.min(100, window.scrollY / h * 100) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  // "Where am I" highlighting in the sticky topic bar
  var links = document.querySelectorAll(".lr-topbar a[href^='#']");
  if ("IntersectionObserver" in window && links.length) {
    var map = {}; links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("is-current"); a.removeAttribute("aria-current"); });
        var a = map[e.target.id]; if (a) { a.classList.add("is-current"); a.setAttribute("aria-current", "true"); a.scrollIntoView({ block: "nearest", inline: "center" }); }
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();
