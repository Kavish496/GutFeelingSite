/* ==========================================================================
   microbes.js  —  the living "microscope slide" in the home page hero
   --------------------------------------------------------------------------
   Draws a handful of rod-shaped and round microbes on an HTML <canvas>.
   They drift slowly, and gently swim away from your cursor or finger.

   NEW TO CANVAS? A <canvas> is a blank drawing surface. JavaScript draws on
   it with commands like "move here, draw a line, fill with this colour".
   To animate, we repeatedly (about 60 times a second):
       1. clear the canvas   2. move every microbe a tiny bit   3. redraw all
   That repeating loop uses requestAnimationFrame().

   The animation:
     - pauses when scrolled out of view or when the tab is hidden (saves battery)
     - becomes a still picture if the visitor prefers reduced motion
   ========================================================================== */

(function () {
  "use strict";

  const canvas = document.getElementById("microbe-canvas");
  if (!canvas) return;                       // this page has no canvas: do nothing

  const ctx = canvas.getContext("2d");       // the object we draw with

  // Read stain colours from tokens.css so the palette stays in ONE place.
  const css = getComputedStyle(document.documentElement);
  const COLORS = [
    css.getPropertyValue("--color-violet").trim() || "#5B3E96",
    css.getPropertyValue("--color-pink").trim()   || "#E4577F",
    css.getPropertyValue("--color-ink-soft").trim() || "#4A5A70",
  ];

  // Has the visitor asked their device to reduce motion?
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- State ----------------------------------------------------------------
  let width = 0, height = 0;   // canvas size in CSS pixels
  let microbes = [];           // the list of microbe objects
  let pointer = null;          // {x, y} of the cursor over the canvas, or null
  let running = false;         // is the animation loop currently going?
  let frameId = 0;             // id returned by requestAnimationFrame (so we can cancel)

  // Small helper: random number between min and max.
  const rand = (min, max) => min + Math.random() * (max - min);

  // ---- Create microbes -------------------------------------------------------
  function makeMicrobe() {
    // Pick a shape: rods are most common, then single round cells, then chains.
    const roll = Math.random();
    const kind = roll < 0.5 ? "rod" : roll < 0.8 ? "coccus" : "chain";

    return {
      kind,
      x: rand(0, width),
      y: rand(0, height),
      vx: rand(-0.25, 0.25),                 // velocity: pixels per frame
      vy: rand(-0.25, 0.25),
      angle: rand(0, Math.PI * 2),           // rotation in radians
      spin: rand(-0.004, 0.004),             // how fast it rotates
      size: rand(6, 11),                     // radius / half thickness
      color: COLORS[Math.floor(rand(0, COLORS.length))],
      alpha: rand(0.65, 0.95),
    };
  }

  function populate() {
    // Roughly one microbe per 6000 square pixels, between 14 and 48.
    const count = Math.max(14, Math.min(48, Math.round((width * height) / 6000)));
    microbes = Array.from({ length: count }, makeMicrobe);
  }

  // ---- Size the canvas sharply on high-resolution (retina) screens -----------
  function resize() {
    const rect = canvas.getBoundingClientRect();     // size on the page
    const dpr = window.devicePixelRatio || 1;        // screen sharpness (1, 2, 3 ...)
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);          // real pixels
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);          // so we can keep drawing in CSS pixels
    populate();
    draw();                                          // draw immediately (important for the still picture)
  }

  // ---- Drawing -----------------------------------------------------------------
  function drawMicrobe(m) {
    ctx.save();                       // remember the canvas state...
    ctx.translate(m.x, m.y);          // ...move the origin to the microbe...
    ctx.rotate(m.angle);              // ...and rotate, so we always draw at (0, 0)
    ctx.globalAlpha = m.alpha;
    ctx.fillStyle = m.color;
    ctx.strokeStyle = m.color;

    if (m.kind === "rod") {
      // A rod is a thick line with round ends.
      ctx.lineWidth = m.size * 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-m.size * 1.4, 0);
      ctx.lineTo(m.size * 1.4, 0);
      ctx.stroke();
    } else if (m.kind === "coccus") {
      // A coccus is a round cell.
      ctx.beginPath();
      ctx.arc(0, 0, m.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A chain: four small round cells in a row.
      const r = m.size * 0.6;
      for (let i = -1.5; i <= 1.5; i += 1) {
        ctx.beginPath();
        ctx.arc(i * r * 2, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();                    // put the canvas state back for the next microbe
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    microbes.forEach(drawMicrobe);
  }

  // ---- Movement ------------------------------------------------------------------
  const MAX_SPEED = 0.6;       // pixels per frame
  const PUSH_RADIUS = 90;      // how close the cursor must be to disturb a microbe

  function update() {
    for (const m of microbes) {
      // Tiny random wobble, like real microbes jostled by their surroundings.
      m.vx += rand(-0.01, 0.01);
      m.vy += rand(-0.01, 0.01);

      // Swim away from the pointer if it's close.
      if (pointer) {
        const dx = m.x - pointer.x;
        const dy = m.y - pointer.y;
        const dist = Math.hypot(dx, dy);           // straight-line distance
        if (dist < PUSH_RADIUS && dist > 0.1) {
          const strength = (1 - dist / PUSH_RADIUS) * 0.12;   // stronger when closer
          m.vx += (dx / dist) * strength;
          m.vy += (dy / dist) * strength;
        }
      }

      // Limit speed so nothing zooms off.
      const speed = Math.hypot(m.vx, m.vy);
      if (speed > MAX_SPEED) {
        m.vx = (m.vx / speed) * MAX_SPEED;
        m.vy = (m.vy / speed) * MAX_SPEED;
      }

      m.x += m.vx;
      m.y += m.vy;
      m.angle += m.spin;

      // Wrap around the edges: leave on the left, re-enter on the right.
      const pad = 20;
      if (m.x < -pad) m.x = width + pad;
      if (m.x > width + pad) m.x = -pad;
      if (m.y < -pad) m.y = height + pad;
      if (m.y > height + pad) m.y = -pad;
    }
  }

  // ---- The animation loop -----------------------------------------------------------
  function loop() {
    if (!running) return;
    update();
    draw();
    frameId = requestAnimationFrame(loop);   // ask the browser to call loop() again next frame
  }

  function start() {
    if (running || reduceMotion) return;     // never animate for reduced-motion visitors
    running = true;
    frameId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
  }

  // ---- Pointer (mouse / touch / pen) -------------------------------------------------
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; });

  // ---- Start / stop automatically ------------------------------------------------------
  // IntersectionObserver tells us when the canvas scrolls in or out of view.
  new IntersectionObserver((entries) => {
    entries[0].isIntersecting ? start() : stop();
  }).observe(canvas);

  // Also pause when the browser tab is hidden.
  document.addEventListener("visibilitychange", () => {
    document.hidden ? stop() : start();
  });

  // Resize when the window changes size. ResizeObserver watches the canvas itself.
  new ResizeObserver(resize).observe(canvas);

  resize();   // first draw
})();
