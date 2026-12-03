# Lessons: Archive

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds the notes that used to sit in CLAUDE.md's Layout block, and its unabridged original front matter.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

## The Layout block's own notes

These two entries were lifted word for word out of the file map at the top of
`CLAUDE.md`, where they had grown into lessons rather than a list of folders.
They describe `share-card.html` and what is in `files/fonts/`.

### share-card.html and share-card.png

```
share-card.html share-card.png   the one card for a link to the site itself,
                  not to a record. The .html is its source: it is shot at
                  1200×630 and saved over the .png, and nothing reads it.
                  Re-shoot it whenever the display face or its wording changes
                  — it was left on Newsreader for a while after the rest moved,
                  and the fonts guard in test/homepage.mjs is what found that.
```

### files/fonts/

```
files/fonts/    Mehr Nastaliq Web (CC BY-SA, credited in the footer) and Aslam
                  (no open license found — used anyway; see its NOTICE.txt).
                  Each ships as .woff2 with the .ttf behind it as a fallback.
                  Neither is on Google's CDN, so each gets its own @font-face
                  in styles.css instead of a <link> in every page's <head>.
                  Also ayn-and-hamza-400/700.woff2 — two glyphs, 672 and 664
                  bytes, cut from Cardo under the OFL because Gentium has
                  neither. See its NOTICE.txt and the rule below.
                  arrow-marks-sans-400/700.woff2 — ← and →, 788 and 792
                  bytes, cut from Figtree, because DM Sans holds ↑ and ↓
                  and not these two. urdu-dashes-400.woff2 — – and —, 980
                  bytes, cut from Noto Sans, because Mehr holds neither
                  and the fallback behind it really fetched Noto
                  Nastaliq's 20KB to draw a horizontal line.
```


## The original front matter

The top of `CLAUDE.md` — its title, the description of the library, the Stack
section and the full Layout block — kept word for word as it stood before the
file was slimmed. The live version of this material is at the top of
`CLAUDE.md`; some of it was shortened there, so this is the unabridged copy.

# Scholarly Works and Research — project notes

Personal scholarly library for **Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī**
(أبو اللّیث محمد طاہر القادری النّعیمی), teacher of dars-e-niẓāmī at Jamia tun Noor,
Karachi. Publishes his booklets, edited Ḥanafī manuscripts, charts, articles and
fatāwā in Urdu, Arabic and English.

Replaces an older Notion/Super site (`tahirqadri.super.site`) and complements a
Google Site (`sites.google.com/view/tahirqadri88`).

## Stack

Plain static HTML, CSS and vanilla JS. **No build step, no framework, no
dependencies.** Opening `index.html` from the file system must keep working —
do not introduce anything that requires bundling, `npm run`, or a dev server.
Deployed on GitHub Pages.

The one exception is `worker/`, and it is not part of the site. It is a
Cloudflare Worker that exists so the editor can publish without a GitHub token
sitting on a phone. Nothing the site serves depends on it; delete it and every
page still works, and `admin.html` falls back to asking for a token. Do not
let anything from `worker/` become a dependency of the pages.

## Layout

```
content.js     the only file that holds content — works, categories, fatawa
files/         PDFs and documents
index.html     homepage
work.html      an old work.html?work=<id> link — redirects to works/, or renders
                 the record itself when that page does not exist yet
common.js      shared helpers (escaping, script/direction, file links, lookup)
script.js      homepage rendering, category nav, search
work.js        the work.html fallback above — nothing else uses it
admin.html     form editor — publishes to GitHub, or hands you the files
admin.css admin.js   its styles and logic, loaded by nothing else
worker/        the editor's backend — Cloudflare Worker, deployed separately
test/          the browser suites — see "The suites" under Working on this
posts/         one HTML file per post — the writing is the page, not a download
works/         one HTML file per work and fatwa — written by admin.html
apps/          one HTML file per app — built from fields, not written
fatawa/        index.html — every ruling on one page, generated
author/        index.html — the author's introduction on a page of its own
styles.css     all design, in 13 numbered sections
404.html robots.txt sitemap.xml CNAME
share-card.html share-card.png   the one card for a link to the site itself,
                  not to a record. The .html is its source: it is shot at
                  1200×630 and saved over the .png, and nothing reads it.
                  Re-shoot it whenever the display face or its wording changes
                  — it was left on Newsreader for a while after the rest moved,
                  and the fonts guard in test/homepage.mjs is what found that.
files/images/   the seal used as favicon and header mark, and the calligraphed name
files/cards/    one link-preview picture per post/work/fatwa, drawn by admin.js
files/fonts/    Mehr Nastaliq Web (CC BY-SA, credited in the footer) and Aslam
                  (no open license found — used anyway; see its NOTICE.txt).
                  Each ships as .woff2 with the .ttf behind it as a fallback.
                  Neither is on Google's CDN, so each gets its own @font-face
                  in styles.css instead of a <link> in every page's <head>.
                  Also ayn-and-hamza-400/700.woff2 — two glyphs, 672 and 664
                  bytes, cut from Cardo under the OFL because Gentium has
                  neither. See its NOTICE.txt and the rule below.
                  arrow-marks-sans-400/700.woff2 — ← and →, 788 and 792
                  bytes, cut from Figtree, because DM Sans holds ↑ and ↓
                  and not these two. urdu-dashes-400.woff2 — – and —, 980
                  bytes, cut from Noto Sans, because Mehr holds neither
                  and the fallback behind it really fetched Noto
                  Nastaliq's 20KB to draw a horizontal line.
```
