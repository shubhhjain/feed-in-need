# Mission Feed In Need — The 1 Billion Meals Challenge

Static site. No build step. Open `index.html` or serve the folder.

```
python3 -m http.server 8899     # then visit http://localhost:8899
```

## Where to change things

### Numbers & money  → `assets/js/main.js` (CONFIG block at the top)
| Key | Meaning |
|---|---|
| `inrPerMeal` | ₹7 |
| `usdPerMeal` | $0.08 — drives the whole slider and every tier |
| `fxRate` | ₹ per US$ (currently 88) |
| `goalMeals` | 1,000,000,000 |
| `mealsFunded` | Currently **unused** — the "meals funded so far" progress bar was removed from the page. The code in `main.js` self-disables when `#mission-bar` is absent, so re-adding that markup restores it. |

If `usdPerMeal` or `fxRate` changes, also update the hard-coded tier amounts in the
`#give` section of `index.html` and the marquee strip near the top.

### Photos → `assets/img/`
Drop-in replacements, same filenames, and they appear automatically:

| File | Used for | Status |
|---|---|---|
| `sneh.jpg` | Founder portrait (left of the pair) | present — from `source-photos/DSC05550.JPG` |
| `shivangi.jpg` | Co-founder portrait (right of the pair) | present — from `source-photos/DSC01577.JPG` |
| `shivangi-stage.jpg` | Big gallery tile | present — from `source-photos/A85I5258.JPG` |
| `movement-highfive.jpg` | Full-bleed movement band | present — from `DSC03499.JPG` |
| `movement-crowd.jpg` | Spare full-bleed crowd shot (unused) | present — from `DSC08054.JPG` |
| `sneh-gratitude.jpg` | Spare red-lit shot (unused) | present — from `DSC05508.JPG` |
| `donate-qr.png` | Donation QR in the Give section | **MISSING** — shows a dashed placeholder until added. Square PNG |
| `poster-journey.jpg` / `poster-light.jpg` | Stills shown until the ambient videos load | present |
| `hero-meal-line.jpg` | Hero background | present |
| everything else | body sections + gallery | present |

Every `<img>` fails gracefully — a missing file degrades to a warm gradient block,
never a broken-image icon.

### Payment links
Two buttons currently point at `#`:
- "Give online" in the Give section
- Any tier card (they are `<button>` elements, not yet wired)

Point them at the live payment URL when it exists.

### Contact
`hello@feedinneed.org` is a placeholder — appears in the footer and the
"Talk to the founders" button.

## The motion layer

`assets/css/premium.css` + `assets/js/motion.js`. All of it is progressive
enhancement — delete both files and the page is still a complete, working site.

| Piece | Where |
|---|---|
| Film grain + vignette + cursor warmth | `.fx-*` divs at the top of `<body>` |
| Drifting marigold aurora + masked grid | `.fx-aurora`, `.fx-grid` |
| Rising ember particles (dark bands) | `<canvas class="embers">` |
| Hero dust + light bloom + slow Ken Burns | `.hero-bloom`, `.hero-dust` |
| Mask-reveal headlines | any heading with `data-lines` |
| Image wipes | any element with `.wipe` |
| Rolling odometer digits | any element with `.odo` (or `data-odo` to auto-run) |
| **The plate sequence** | `<section class="seq">` — scroll-driven canvas |
| Ambient video bands | `.vbg` inside `#mission` and `.final` |

Everything respects `prefers-reduced-motion` and the embers/canvas loops only
run while their section is on screen.

### The plate sequence
The signature moment: one plate becomes a billion as you scroll. Stages live in
the `STAGES` array in `motion.js` — edit the amounts, meal counts and captions
there. Preview a stage without scrolling by running `FIN_seq(0..5)` in the console.

### Gotchas worth knowing
- **Reveal animations use a geometry sweep, not IntersectionObserver.** An earlier
  version clipped the observed element with `clip-path`, which zeroed its
  intersection rect — the element hid itself so thoroughly the observer could
  never fire it back. The clip now lives on the inner `<img>`, and the sweep in
  `motion.js` is deterministic with a 2.5s safety net. Do not "optimise" this
  back into an observer.
- **Odometer cells force `font: inherit`.** Ancestor rules targeting bare
  `span`/`b` were resizing the digit cells, so `height: 1.3em` resolved against
  the wrong font-size and clipped the glyphs. Cells are `1ch` wide with
  `tabular-nums`; narrower clips them horizontally.
- The billion / final / seq sections are dark but do **not** carry the `.dark`
  class, so their heading and body colours are set explicitly in `premium.css`.

### Videos
`assets/video/journey.mp4` and `light.mp4` (~9.5MB total). Loaded lazily, only
when the band is near the viewport, and skipped entirely on Save-Data or 2G.
A poster JPG shows until the video is ready. Both are colour-graded warm in CSS.

## Notes
- Partner is deliberately never named on the page; it is referred to as
  "our implementation partner" / "India's largest school-meal kitchen network".
- All operational statistics (5 billion meals, 2.35M children/day, 78 kitchens,
  25,768 schools, 55 ISO-certified kitchens) belong to that partner network and
  are framed as the partner's, not as Feed In Need's own record.
- Fonts load from Google Fonts; the page falls back to Georgia/system sans offline.
- `source-photos/` holds the original untouched camera files. It is excluded from
  deploys via `.vercelignore` — the shipped site is ~12MB.
- There is no photo of Shivangi yet, so the founders section is built around
  Sneh's portrait and a text roster rather than two avatars.
