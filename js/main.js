/* ==========================================================================
   main.js  —  small interactive features shared across pages
   --------------------------------------------------------------------------
   Currently: the card filters on the home page (food groups AND lifestyle
   habits). Each filter works on its own: clicking "Eat less often" in the
   food section does not change the lifestyle section.

   HOW A FILTER GROUP IS BUILT IN THE HTML
   Wrap the buttons, the status line and the cards in ONE element that has
   the attribute data-filter-group:

     <div data-filter-group data-noun="lifestyle habit">
       <button class="chip" data-filter="support"> ...       <- filter buttons
       <p data-filter-status class="sr-only" aria-live="polite"></p>
       <article class="food-card" data-verdict="support"> ... <- the cards
     </div>

   - data-filter on a button says which verdict it shows ("all" shows everything)
   - data-verdict on a card says which verdict it has (support | depends | limit)
   - data-noun is the name used in the message read out to screen-reader users
   When a button is clicked we loop over the cards in THAT group and show only
   those whose data-verdict matches.

   To add a third filter group somewhere else, just copy the markup above.
   No change to this file is needed.
   ========================================================================== */

(function () {
  "use strict";

  /**
   * Sets up one filter group.
   * @param {HTMLElement} group - the element carrying data-filter-group
   */
  function setUpFilterGroup(group) {
    // Because we search inside "group" (not the whole document), each group
    // only ever sees its own buttons and cards.
    const chips = group.querySelectorAll(".chip[data-filter]");
    const cards = group.querySelectorAll(".food-card[data-verdict]");
    const status = group.querySelector("[data-filter-status]");   // live message for screen readers
    const noun = group.dataset.noun || "item";                     // e.g. "food group"

    if (chips.length === 0 || cards.length === 0) return;         // nothing to filter

    function applyFilter(filter) {
      let visibleCount = 0;

      cards.forEach((card) => {
        const matches = filter === "all" || card.dataset.verdict === filter;
        card.hidden = !matches;             // the HTML "hidden" attribute hides the element
        if (matches) visibleCount += 1;
      });

      // Update which button looks "selected". aria-pressed also tells screen
      // readers that these buttons work as toggles.
      chips.forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.dataset.filter === filter));
      });

      // Announce the result to screen-reader users (the element has aria-live="polite").
      if (status) {
        status.textContent = `Showing ${visibleCount} ${noun}${visibleCount === 1 ? "" : "s"}.`;
      }
    }

    chips.forEach((chip) => {
      chip.addEventListener("click", () => applyFilter(chip.dataset.filter));
    });
  }

  // Find every filter group on the page and set each one up.
  document.querySelectorAll("[data-filter-group]").forEach(setUpFilterGroup);
})();
