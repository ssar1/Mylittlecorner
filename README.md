# Little Word Garden

Sight-word practice for preschool and kindergarten only.

## Files
- index.html: page layout
- styles.css: responsive styling
- app.js: starter word lists, flashcards, listening game and browser progress

No npm installation, build step, API key, paid API, database or backend is required.

## Cloudflare Pages: direct upload
1. Open Cloudflare Dashboard > Workers & Pages.
2. Choose Create application > Pages > Use direct upload (labels may vary).
3. Name the project and upload this ZIP, or the extracted folder containing index.html.
4. Deploy and open the provided pages.dev address.

index.html must be at the root of the uploaded assets. The ZIP is arranged this way already.
Cloudflare Pages offers a Free plan; account limits apply. A purchased domain is optional.
Direct Upload projects cannot be converted to Git integration; create a Git-integrated project instead if you want automatic deployment from the beginning.

## Git-based hosting
Commit these files at the repository root. Select no framework, no build command, and the repository root as the publish/output directory. Host-specific field names vary. This also works with ordinary static web hosting.

## Run locally
Open index.html in a browser, or use Python from this folder:

    python3 -m http.server 8000

Visit http://localhost:8000. Using a local server gives browser storage a consistent origin.

## Editing words
The `sets` object at the top of app.js holds `pre` (preschool) and `k` (kindergarten). Each item is a word and an example sentence. Keep at least four distinct words in each set for the matching game. The current lists contain 10 and 15 words respectively and are small curated starter sets, not a full curriculum.

## Audio and progress
Audio uses the browser/device English speech voice. Voice availability varies; the listening game includes expandable grown-up read-aloud help. No microphone is needed. Test audio on the phones/tablets you plan to use.
Progress is saved in localStorage on this browser and origin only. It is not an account, does not sync, and can be cleared under For grown-ups. A new domain starts with fresh progress. The app does not add analytics or collect child names. Speech handling depends on the browser and selected voice.

## Teaching note
Use these activities with phonics instruction and shared reading. Practiced words are not a measure of mastery.

## Hosting references
https://developers.cloudflare.com/pages/get-started/direct-upload/
https://developers.cloudflare.com/pages/platform/limits/
