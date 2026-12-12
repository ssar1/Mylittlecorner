# Add Flashcards to ReTechNotes

Copy `assets/flashcards/` into your repository's existing `assets/` directory. Do not replace your entire assets directory.

In `build.mjs`, locate `// TECH CORNER` and the `await write('/archive/', page(...` section. Inside the HTML template for that page, immediately after the existing Tech notes learning-card link, insert:

```html
<a class="learning-card" href="/assets/flashcards/">
  <div>
    <h2>Flashcards</h2>
    <p>Refresh your knowledge, one card at a time.</p>
  </div>
  <span class="learning-arrow" aria-hidden="true">→</span>
</a>
```

If your hosting does not resolve directory indexes, use `/assets/flashcards/index.html` instead. Existing build logic copies assets to dist automatically; no new npm dependencies are required.

Run `npm ci` if dependencies are not installed, then `node build.mjs`. Preview using your existing local server, or `python3 -m http.server 8000 --directory dist`. Open `/assets/flashcards/index.html` on the local server and test topic selection, revealing answers, rating, shuffle, missed-only review and persistence after refresh.

Add questions by editing a deck JSON file in `assets/flashcards/decks/`. Use a unique, stable `id` for each question; never reuse IDs. To add a topic, create its JSON file and register it in `decks/index.json`. Progress is local to the browser, not shared across devices. No accounts or backend are needed.

Commit `assets/flashcards/` and `build.mjs` and optionally add this guide to your README. Do not commit dist or node_modules.
