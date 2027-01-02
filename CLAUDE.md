# Whimsy Works — website

Static marketing site for Whimsy Works, a volunteer-run nonprofit that brings
theme-park-quality character performers to pediatric hospitals, fundraisers,
and community events across Ontario at no cost.

## Stack & deploy

- Plain HTML + CSS + vanilla JS. **No build step, no framework, no bundler.**
- Hosted on **GitHub Pages** from the `main` branch; custom domain in `CNAME`.
  **Pushing to `main` publishes the live site** — commit/push only when asked.
- Preview locally with a static server from the repo root, e.g.
  `python -m http.server 8000`, then open http://localhost:8000.

## Layout

- Pages (repo root): `index.html` (home), `events.html` (Event Calendar),
  `book.html`, `princesses.html`, `superheros.html`, `more-characters.html`,
  `volunteer.html`, `trickorsuite.html`, `trickorsuite-montreal.html`.
- `meet-the-cast.html` (volunteer profiles) is listed in the header nav (as "Meet the Cast")
  and the footer's "Around the site" list on every page (Catie, Dec 2026).
  It's a wall of taped polaroids: add a volunteer = copy one `<article class="crew-card">`
  into `.crew-grid`. Catie and Nat sit in their own featured `.crew-leads` row (`crew-lead`)
  with no character list, since they play everyone.
  The role badge (`.crew-title`) is optional, and so is `data-teaser="…"` on the article (a
  question about one of their answers, e.g. "What's in Spooli's emergency bag?"; without it
  the tab says "peek backstage"). Optional `data-offstage="images/cast-NAME-offstage.webp"`
  adds an out-of-costume polaroid overlapping the backstage photo, captioned per person with
  `data-offstage-caption="…"` (the costume photo then has no caption); tapping swaps them. Leads can skip chips with `data-skips="Spider-Man, Superman, …"`. `script.js` builds the "Who plays…?" chips (tucked behind a small "psst… who plays who?" toggle) from every
  card's `.crew-plays` list, adds that teaser tab, and opens the full answers
  (`.crew-qa`) in a backstage `<dialog>`.
- **Onboarding pages** (not in the nav or footer, `noindex`; get-started is linked from the volunteer page's "Ready to join?" card):
  `get-started.html` (new-volunteer onboarding: VSC "where do I apply?" finder, link to the
  code, and the embedded Jotform "Whimsy Works Volunteer Onboarding", form 263608314324049)
  and `code-of-conduct.html` (the volunteer code of conduct for donated events; the website
  copy is the source of truth, update its "Version:" line and the form's checkbox wording
  together). The finder's police services, fees and postal-code (FSA) lists live in
  `VSC_SERVICES` / `FSA` at the bottom of `script.js`; fees are December 2026 rates, recheck
  yearly. Never publish the Toronto Police agency code on the site; it goes out by email.
- `styles.css` — all styling (shared across pages). Pages load it (and the JS)
  with a `?v=YYYY-MM-DD` suffix; bump it on every page when CSS/JS changes so
  phones don't keep a stale cached copy.
- `script.js` — all interactivity: mobile menu, event rendering,
  character galleries/outfit switchers, booking-form helpers, the sparkle
  cursor trail, and a friendly placeholder for missing images.
- `images/` — site images, served as **`.webp`**. Full-res originals are
  backed up under `images/originals/` (committed).
- `scripts/` — helper scripts (see below).

## Events (Event Calendar)

- **`events-data.js` is the single source of truth.** It exports a `const EVENTS`
  array; `script.js` renders each entry into Upcoming vs. Past and sorts them by
  `date` automatically — nothing is moved by hand as events pass. A past event's
  `time` and `link` fields are simply not displayed.
- To add/edit an event, copy an existing object in `events-data.js`. Field docs
  are in the comment header of that file (`date`, `title`, `badge`, `location`,
  `time`, `charity`, `description`, `link`).
- When an event moves into the past, rewrite its `description` into a past-tense
  recap (see the 2025 entries for tone) and drop the now-unused `time`/`link`.

## Homepage scrapbook

- The "Making magic across Ontario" section in `index.html` is a grid of
  taped-up snapshots: each is one `<figure class="snap taped">` with an
  `<img>` and a `<figcaption>` (short handwritten line + a `<small>` detail
  sentence). **Adding a photo just means adding one `<figure>`** — no JS.
  Optional `tape-sky` / `tape-coral` classes change the tape colour. Images use
  the `event-N.webp` naming convention.

## Founder note & mirror

- The `#about` section of `index.html` is Catie's first-person founder note
  (Whimsy Works is run by her personally; keep it in her voice, not "a collective").
- Beside it, `.mirror-frame` stacks `images/mirror-*.webp` front-hall selfies
  (900x1200, cropped so the mirror lines up). Tap/click advances; hover
  flips through them (`script.js`). Add a look = add one `<img data-name="...">`.

## Look & feel

- Warm paper background, flat colours pulled from the shield logo (sky,
  coral, butter, mauve — tokens at the top of `styles.css`). No gradients.
- Fonts: Fraunces (headings), Atkinson Hyperlegible (body), Caveat (the
  handwritten notes/kickers). Every page loads the same Google Fonts link.
- Reusable bits: `.snap` (polaroid), `.taped` (washi tape), `.stitched`
  (card with a dashed seam), `.kicker` (handwritten line above a heading),
  `.squiggle` (hand-drawn underline).
- The header and footer are identical on every page; when changing one,
  change all ten pages. The header collapses to the Menu button at 1200px and narrower (raised from 1100px when "Wrapped" joined the nav, Dec 2026; nav needs about 1170px).
- The sparkle cursor trail in `script.js` is beloved — keep it.

## Adding / updating images

Use the converter so everything stays small and consistent:

1. Drop new `.jpg`/`.png` files anywhere under `images/` (name them to match the
   relevant convention, e.g. `event-4.jpg`).
2. Run `python scripts/compress_images.py` (needs Pillow: `pip install Pillow`).
   It converts to `.webp`, backs up originals to `images/originals/`, deletes the
   source, and rewrites `images/*.jpg|png` references in the HTML. `--force`
   recompresses everything.
3. Reference the resulting `images/<name>.webp` in your HTML.

## Conventions

- Serve images as `.webp`; keep full-res originals in `images/originals/`.
- Canadian spelling in copy (e.g. Centre, Tumour, honour).
