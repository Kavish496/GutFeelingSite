/*
 * gutty.js — the "Ask Gutty" chat box
 * ---------------------------------------------------------------------------
 * Add Ask Gutty to ANY page with two lines in that page's <head>/<body>:
 *     <link rel="stylesheet" href="css/gutty.css">
 *     <script src="js/gutty.js" defer></script>
 * It builds its own floating button and chat panel, so no HTML is needed.
 *
 * How it works:
 *   1. The visitor types a question.
 *   2. We send the last few messages to OUR server (POST /api/gutty).
 *   3. The server (server/server.js) adds the safety rules and reviewed material,
 *      asks Gemini, and sends back { answer, in_scope, see_doctor }.
 *   The API key never appears in this file. It lives only on the server.
 *
 * Other scripts can use:   Gutty.open("a question")   Gutty.setContext("text")
 */
(function () {
  "use strict";
  // Where the server lives. Change this if the site and server are on different addresses.
  var API = window.GUTTY_API || "/api/gutty";
  var MAX = 600;                       // longest question (the server enforces this too)
  var history = [];                    // [{ role: "user" | "assistant", content }]
  var context = "";                    // optional summary of the visitor's Gut Score answers
  var busy = false;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Suggested starter questions shown in an empty chat.
  var STARTERS = [
    "Which Indian foods are good for gut bacteria?",
    "Is dahi (curd) good for my gut?",
    "How do I add fibre without feeling bloated?",
    "When should I see a doctor about stomach problems?"
  ];

  // ---- Build the widget ----------------------------------------------------
  var AVATAR = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="#5B3E96"/><circle cx="21" cy="20" r="7" fill="#E4577F"/><circle cx="10" cy="11" r="1.6" fill="#fff"/><circle cx="15" cy="11" r="1.6" fill="#fff"/></svg>';
  var launcher = el("button", "gutty-launcher", '<span class="gutty-launcher__icon">' + AVATAR + '</span><span class="gutty-launcher__text">Ask Gutty</span>');
  launcher.type = "button"; launcher.setAttribute("aria-haspopup", "dialog"); launcher.setAttribute("aria-expanded", "false");

  var panel = el("section", "gutty-panel",
    '<header class="gutty-head"><span class="gutty-avatar">' + AVATAR + '</span>' +
    '<div class="gutty-head__text"><h2 id="gutty-title">Ask Gutty</h2><p>Gut health &amp; diet questions only</p></div>' +
    '<button type="button" class="gutty-icon-btn" data-act="clear" aria-label="Start a new chat" title="New chat">↺</button>' +
    '<button type="button" class="gutty-icon-btn" data-act="close" aria-label="Close Ask Gutty">✕</button></header>' +
    '<p class="gutty-note">General education from reviewed material, not medical advice. Please don’t share names or personal details.</p>' +
    '<div class="gutty-log" role="log" aria-live="polite" aria-label="Conversation with Gutty"></div>' +
    '<form class="gutty-form"><label class="sr-only" for="gutty-input">Your question</label>' +
    '<textarea id="gutty-input" rows="1" maxlength="' + MAX + '" placeholder="Ask about gut health or food…"></textarea>' +
    '<button type="submit" class="gutty-send" aria-label="Send question"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>');
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "gutty-title"); panel.hidden = true;

  var log = panel.querySelector(".gutty-log"), form = panel.querySelector("form"), input = panel.querySelector("textarea");

  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Turns the assistant's simple text (**bold**, "- " bullets) into safe HTML.
  // Everything is escaped FIRST, so nothing the model writes can inject HTML.
  function format(text) {
    var out = "", list = "";   // list is "", "ul" or "ol"
    var close = function () { if (list) { out += "</" + list + ">"; list = ""; } };
    var bold = function (s) { return s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); };
    esc(text).split(/\n/).forEach(function (line) {
      var m = line.match(/^\s*(?:([-•*])|(\d+)[.)])\s+(.*)$/);
      if (m) {
        var kind = m[2] ? "ol" : "ul";
        if (list !== kind) { close(); out += "<" + kind + ">"; list = kind; }
        out += "<li>" + bold(m[3]) + "</li>";
      } else { close(); if (line.trim()) out += "<p>" + bold(line) + "</p>"; }
    });
    close();
    return out;
  }

  // ---- Messages ------------------------------------------------------------
  function addMessage(role, html, extraClass) {
    var m = el("div", "gutty-msg gutty-msg--" + role + (extraClass ? " " + extraClass : ""), html);
    log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }
  function showStarters() {
    var box = el("div", "gutty-starters", "<p>Try one of these:</p>");
    STARTERS.forEach(function (q) { var b = el("button", "gutty-chip", esc(q)); b.type = "button"; b.addEventListener("click", function () { ask(q); }); box.appendChild(b); });
    log.appendChild(box);
  }
  function reset() {
    history = []; log.innerHTML = "";
    addMessage("bot", "<p>Hi, I’m <strong>Gutty</strong>. Ask me about gut health, digestion and food, including Indian meals and habits.</p>");
    showStarters();
  }

  var ERRORS = {
    not_configured: "Ask Gutty isn’t switched on yet. The site owner needs to add the API key to the server (see README-ASK-GUTTY.md).",
    daily: "Ask Gutty has reached today’s question limit. Please try again tomorrow.",
    window: "You’ve asked a lot of questions in a short time. Please wait a few minutes and try again.",
    network: "I couldn’t reach the Gutty server. Open the site through the server (node server/server.js) and check your internet connection.",
    upstream: "Something went wrong while getting an answer. Please try again in a moment."
  };

  function ask(question) {
    question = (question || "").trim().slice(0, MAX);
    if (!question || busy) return;
    var starters = log.querySelector(".gutty-starters"); if (starters) starters.remove();
    addMessage("user", "<p>" + esc(question) + "</p>");
    history.push({ role: "user", content: question });
    busy = true; panel.classList.add("is-busy");
    var typing = addMessage("bot", '<span class="gutty-typing" aria-label="Gutty is typing"><i></i><i></i><i></i></span>');
    fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history, context: context }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        typing.remove();
        if (!res.ok) { history.pop(); var key = res.d.error; addMessage("bot", "<p>" + esc(ERRORS[key] || ERRORS.upstream) + "</p>", "gutty-msg--error"); return; }
        history.push({ role: "assistant", content: res.d.answer });
        var alert = "";
        if (res.d.see_doctor === "urgent") alert = '<p class="gutty-alert gutty-alert--urgent"><strong>This may need prompt medical attention.</strong> Please contact a doctor or local emergency services rather than relying on this chat.</p>';
        else if (res.d.see_doctor === "soon") alert = '<p class="gutty-alert"><strong>Worth checking with a doctor.</strong> Persistent or worrying symptoms should be assessed by a healthcare professional.</p>';
        addMessage("bot", alert + format(res.d.answer), res.d.in_scope ? "" : "gutty-msg--note");
      })
      .catch(function () { typing.remove(); history.pop(); addMessage("bot", "<p>" + esc(ERRORS.network) + "</p>", "gutty-msg--error"); })
      .then(function () { busy = false; panel.classList.remove("is-busy"); input.focus(); });
  }

  // ---- Open / close --------------------------------------------------------
  function open(question) {
    panel.hidden = false; launcher.setAttribute("aria-expanded", "true"); launcher.classList.add("is-hidden");
    requestAnimationFrame(function () { panel.classList.add("is-open"); });
    if (!log.children.length) reset();
    setTimeout(function () { input.focus(); }, reduce ? 0 : 200);
    if (question) ask(question);
  }
  function close() {
    panel.classList.remove("is-open"); launcher.setAttribute("aria-expanded", "false"); launcher.classList.remove("is-hidden");
    setTimeout(function () { if (!panel.classList.contains("is-open")) panel.hidden = true; }, reduce ? 0 : 260);
    launcher.focus();
  }
  launcher.addEventListener("click", function () { open(); });
  panel.addEventListener("click", function (e) {
    var act = e.target.closest("[data-act]"); if (!act) return;
    if (act.dataset.act === "close") close(); else if (act.dataset.act === "clear") reset();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; autosize(); ask(v); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  input.addEventListener("input", autosize);
  function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 110) + "px"; }

  // Any form on the page marked data-gutty-form (e.g. on the home page) opens the chat with its text.
  document.addEventListener("submit", function (e) {
    var f = e.target.closest("[data-gutty-form]"); if (!f) return;
    e.preventDefault(); var i = f.querySelector("input"); var v = i.value; i.value = ""; open(v);
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-gutty-ask]"); if (b) open(b.getAttribute("data-gutty-ask"));
  });

  document.body.appendChild(launcher); document.body.appendChild(panel);
  window.Gutty = { open: open, close: close, setContext: function (text) { context = String(text || "").slice(0, 2000); } };
})();
