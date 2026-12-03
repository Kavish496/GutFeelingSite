/* ==========================================================================
   layout.js  —  builds the header and footer once, for every page
   --------------------------------------------------------------------------
   WHY: if the menu were copied into every HTML file, changing one link would
   mean editing every file. Instead each page contains two empty placeholders:

       <div id="site-header"></div>
       <div id="site-footer"></div>

   and this script fills them in.

   TRADE-OFF: if JavaScript is switched off, the menu does not appear. For an
   awareness site that is an acceptable trade; if you later want the menu to
   work without JavaScript, the HTML can be copied into each page instead.

   HOW PAGES TELL THIS SCRIPT WHERE THEY LIVE:
   Pages in the main folder use   <body data-root="">
   Pages inside /pages/ use       <body data-root="../">
   so that links like "pages/about.html" still point to the right place.
   ========================================================================== */

(function () {
  "use strict";   // strict mode catches common mistakes early (e.g. typos in variable names)

  // ---- Settings you may want to change ------------------------------------
  const BRAND_NAME = "GutFeeling";   // WORKING NAME: change it here and it updates everywhere

  // The menu items. "file" is the path from the site root.
  const NAV_ITEMS = [
    { label: "Food and your gut",  file: "pages/food-and-gut.html" },
    { label: "Lifestyle habits",   file: "pages/lifestyle-habits.html" },
    { label: "Eat for your gut",   file: "pages/eat-for-your-gut.html" },
    { label: "Body health basics", file: "pages/body-health.html" },
    { label: "About",              file: "pages/about.html" },
  ];

  // ---- Footer contact details (PLACEHOLDERS: replace with the real ones) -----
  // The ".example" ending is reserved for examples, so this address can never
  // belong to a real person. Swap in your real address when you have one.
  const CONTACT_EMAIL = "hello@gutfeeling.example";

  // Social links shown in the footer. These URLs are made up for now.
  //   label : the name read out by screen readers (the icon itself has no text)
  //   icon  : which drawing to show; must match a key in ICONS just below
  //   url   : where the link goes
  // To change a link, edit its "url". To remove one, delete its line.
  // To add one, copy a line, then add a matching drawing to ICONS.
  const SOCIAL_LINKS = [
    { label: "Instagram", icon: "instagram", url: "https://www.instagram.com/gutfeeling.example" },
    { label: "LinkedIn",  icon: "linkedin",  url: "https://www.linkedin.com/company/gutfeeling-example" },
    { label: "YouTube",   icon: "youtube",   url: "https://www.youtube.com/@gutfeeling-example" },
    { label: "X",         icon: "x",         url: "https://x.com/gutfeeling_example" },
  ];

  // The icons: small inline SVG drawings (SVG = shapes described in text).
  //  - viewBox="0 0 24 24" gives each drawing a 24 x 24 grid to draw on; CSS then
  //    scales the whole thing to any size.
  //  - "currentColor" means "use the text colour of the link", so the icons change
  //    colour on hover automatically and work in any colour scheme.
  //  - aria-hidden="true" hides the drawing from screen readers, because the link
  //    already has a text label (aria-label) that says what it is.
  //  - Instagram, LinkedIn and YouTube are outline drawings (stroke); X is a filled
  //    shape (fill). They are simple look-alikes drawn for this site; to use the
  //    official artwork, replace the contents of the matching entry.
  const SVG_OPEN_STROKE =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
  const SVG_OPEN_FILL =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false">';

  const ICONS = {
    // A rounded square (the camera body), a circle (the lens) and a small dot (the flash).
    instagram: SVG_OPEN_STROKE +
      '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>' +
      '<path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>' +
      '<line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',

    // The letters "in": a dot and a post on the left, a curved shape on the right.
    linkedin: SVG_OPEN_STROKE +
      '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>' +
      '<rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>',

    // A rounded screen shape with a play triangle inside.
    youtube: SVG_OPEN_STROKE +
      '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/>' +
      '<polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>',

    // The X mark: one filled shape made of a thick and a thin diagonal.
    x: SVG_OPEN_FILL +
      '<path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
  };

  // ---- Work out where this page is -----------------------------------------
  // document.body.dataset.root reads the data-root="" attribute from <body>.
  const root = document.body.dataset.root || "";

  // The file name of the current page, e.g. "about.html" ("index.html" if empty).
  const currentFile = location.pathname.split("/").pop() || "index.html";
  const isGutScorePage = currentFile === "gut-score.html";

  // ---- Build the header ----------------------------------------------------
  // Homepage refresh: group learning links under Explore and keep the primary
  // destinations together on the right. The wordmark remains the Home link.
  // Each item has a small outline icon (same drawings as the home page cards).
  const exploreItems = [
    { label: "Learn", file: "pages/body-health.html", icon: '<path d="M17 8h14M21 8v8l-9 17a4 4 0 0 0 3.5 6h17a4 4 0 0 0 3.5-6l-9-17V8"/><path d="M17 27h14M19 33h10"/><circle cx="22" cy="31" r="1"/><circle cx="28" cy="35" r="1"/>' },
    { label: "Food", file: "pages/food-and-gut.html", icon: '<path d="M24 40s-15-8.3-15-20a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11.7-15 20-15 20Z"/><path d="M24 15c0-5 3-8 8-9M24 15c-1-4-4-6-8-6"/>' },
    { label: "Habits", file: "pages/lifestyle-habits.html", icon: '<circle cx="27" cy="8" r="4"/><path d="m23 17-7 7 7 4 4-6 5 5 7 1M21 29l-5 9M29 28l2 10M22 18l8 1 5-5"/>' },
    { label: "Diet", file: "pages/eat-for-your-gut.html", icon: '<path d="M11 7v13M17 7v13M23 7v13M11 14h12M17 20v21M34 7v34M34 7c7 6 7 14 0 18"/>' },
  ];
  const exploreLinks = exploreItems.map((item, i) => {
    const isCurrent = item.file.endsWith(currentFile) ? ' aria-current="page"' : "";
    return `<li style="--i:${i}"><a class="nav__link nav__link--icon" href="${root}${item.file}"${isCurrent}>` +
      `<svg class="nav__icon" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">${item.icon}</svg><span>${item.label}</span></a></li>`;
  }).join("");
  const aboutCurrent = currentFile === "about.html" ? ' aria-current="page"' : "";

  const headerHTML = `
    <header class="site-header">
      <div class="container site-header__inner">
        <a class="wordmark" href="${root}index.html" aria-label="${BRAND_NAME} home">
          <!-- Simple logo mark: two overlapping microbes (violet and pink stain colours) -->
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="12" cy="13" r="9" fill="#5B3E96"/>
            <circle cx="21" cy="20" r="8" fill="#E4577F" fill-opacity="0.9"/>
          </svg>
          ${BRAND_NAME}
        </a>

        <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>

        <nav class="nav" id="main-nav" aria-label="Main">
          <ul class="nav__list">
            <li class="nav__explore">
              <details class="nav__dropdown">
                <summary class="nav__link nav__dropdown-trigger">Explore <svg viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="m1 1.5 5 5 5-5"/></svg></summary>
                <ul class="nav__dropdown-menu">${exploreLinks}</ul>
              </details>
            </li>
            <li><a class="nav__link" href="${root}pages/about.html"${aboutCurrent}>About</a></li>
          </ul>
          <a class="button button--outline" href="${root}pages/gut-score.html"${isGutScorePage ? ' aria-current="page"' : ""}>Gut Score</a>
        </nav>
      </div>
    </header>`;
  // ---- Build the footer ----------------------------------------------------
  const year = new Date().getFullYear(); // Keeps the requested copyright year current.

  // Use the centered footer treatment from the reference. Links stay on live
  // destinations, while the education disclaimer remains visible on every page.
  const footerHTML = `
    <footer class="site-footer site-footer--centered">
      <div class="container">
        <a class="site-footer__brand-link" href="${root}index.html" aria-label="${BRAND_NAME} home">
          <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <circle cx="12" cy="13" r="9" fill="#5B3E96"/>
            <circle cx="21" cy="20" r="8" fill="#E4577F" fill-opacity="0.9"/>
          </svg>
          <span>${BRAND_NAME}</span>
        </a>
        <p class="site-footer__tagline">Understand your gut. Make informed choices.</p>
        <nav class="site-footer__quick-links" aria-label="Footer">
          <a href="${root}pages/about.html">About</a>
          <a href="${root}pages/food-and-gut.html">Food</a>
          <a href="${root}pages/lifestyle-habits.html">Habits</a>
          <a href="mailto:${CONTACT_EMAIL}">Contact</a>
        </nav>
        <p class="site-footer__copy">&copy; ${year} ${BRAND_NAME}</p>
        <p class="disclaimer">This site is for education only and is not medical advice. If you have symptoms, a health condition, or plan a big change to your diet, talk to a doctor or a registered dietitian.</p>
      </div>
    </footer>`;

  // ---- Put them on the page ------------------------------------------------
  const headerSlot = document.getElementById("site-header");
  const footerSlot = document.getElementById("site-footer");
  if (headerSlot) headerSlot.innerHTML = headerHTML;
  if (footerSlot) footerSlot.innerHTML = footerHTML;

  // ---- Explore menu hover support -----------------------------------------
  // Native <details> retains click, touch, and keyboard support. On mouse devices,
  // pointer entry opens the panel and pointer exit closes it unless focus remains.
  const exploreDropdown = document.querySelector(".nav__dropdown");
  if (exploreDropdown) {
    exploreDropdown.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") exploreDropdown.open = true;
    });
    exploreDropdown.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !exploreDropdown.contains(document.activeElement)) {
        exploreDropdown.open = false;
      }
    });
    exploreDropdown.addEventListener("focusout", () => {
      window.setTimeout(() => {
        if (!exploreDropdown.matches(":hover") && !exploreDropdown.contains(document.activeElement)) {
          exploreDropdown.open = false;
        }
      }, 0);
    });
    exploreDropdown.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && exploreDropdown.open) {
        exploreDropdown.open = false;
        exploreDropdown.querySelector("summary").focus();
      }
    });
  }

  // ---- Mobile menu toggle --------------------------------------------------
  const toggle = document.querySelector(".nav__toggle");
  const nav = document.getElementById("main-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      // classList.toggle adds the class if missing, removes it if present;
      // it returns true when the class is now present.
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));   // tells screen readers the state
    });

    // Pressing Escape closes the menu and returns focus to the button.
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }
})();

