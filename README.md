# UpDownCard

UpDownCard is a mobile-first flashcard app for learning by swiping. It ships
with a vocabulary deck built from Lenny's Podcast excerpts and accepts custom
JSON decks in the browser.

## Local development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Useful commands:

```bash
npm test          # Validate deck utilities
npm run build     # Build static files into dist/
npm run preview   # Preview the production build
npm run check     # Run tests, then build
```

## Deck format

Decks are JSON objects. `_title` identifies the primary field and `_blur`
lists fields hidden until the learner reveals the answer.

```json
{
  "_title": "question",
  "_blur": ["answer", "note"],
  "cards": [
    {
      "question": "What does MVP mean?",
      "answer": "Minimum viable product",
      "note": "A product-learning milestone"
    }
  ]
}
```

Every card must contain the configured title field. Fields listed in `_blur`
must exist somewhere in the deck. Invalid files are rejected with a specific
error message.

Uploaded decks are stored in `sessionStorage`, so they remain available during
the current browser session only. At study time the app samples up to 50 cards.

## Deployment

The Vite build is fully static and uses relative asset URLs, so the same `dist/`
folder works on both Cloudflare and GitHub Pages.

### Cloudflare Workers Static Assets

Authenticate with Cloudflare once, then run:

```bash
npm run deploy:cloudflare
```

`wrangler.jsonc` publishes only `dist/`; source files and the Markdown dataset
are not uploaded.

### GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` runs tests, builds the app,
and publishes `dist/` whenever `main` is updated. It also uses the
`PROFILE_SITE_DEPLOY_KEY` repository secret to sync the same build into
`imvanessali/imvanessali/Up-Down-Cards/`, which serves
`https://imvanessa.li/Up-Down-Cards/`.

In repository settings, set Pages → Build and deployment → Source to
**GitHub Actions**.

## Project structure

```text
index.html                    Page markup
src/main.js                   Browser UI and interactions
src/styles.css                Tailwind and custom styles
src/deck.js                   Deck validation and sampling
test/deck.test.js             Unit tests
vocabulary_learning.json     Built-in deck source
vocabulary_learning.md       Human-readable dataset
wrangler.jsonc                Cloudflare static deployment
```
