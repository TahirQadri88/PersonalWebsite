# Scholarly Works and Research — project notes

Personal scholarly library for **Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī**
(أبو اللّیث محمد طاہر القادری النّعیمی), teacher of dars-e-niẓāmī at Jamia tun Noor,
Karachi: his booklets, edited Ḥanafī manuscripts, charts, articles and fatāwā in
Urdu, Arabic and English. Replaces an older Notion/Super site.

## Stack

Plain static HTML, CSS and vanilla JS. **No build step, no framework, no
dependencies.** Opening `index.html` from the file system must keep working —
do not introduce anything that requires bundling, `npm run`, or a dev server.
Deployed on GitHub Pages by `.github/workflows/pages.yml`: every push to `main`
publishes a copy with `docs/ test/ tools/ worker/ records/ CLAUDE.md README.md` taken
out, once `node tools/check.mjs` passes. Those paths are not on the live site.

The one exception is `worker/`, which is not part of the site: a Cloudflare
Worker so the editor can publish without a GitHub token sitting on a phone.
Delete it and every page still works. Never let it become a dependency.

## Layout

```
records/       THE CONTENT: one <id>.json per work, post, fatwa and app, and
                 _library.json — categories, the order of everything, the site's words
content.js     GENERATED from records/ (same global, every page loads it) — never hand-edit
search-index.js  GENERATED: every post's words, loaded by the homepage on its first search
files/         PDFs and documents
index.html     homepage
work.html      an old work.html?work=<id> link — redirects to works/, or renders
                 the record itself when that page does not exist yet
common.js      shared helpers (escaping, script/direction, file links, lookup)
script.js      homepage rendering, category nav, search
work.js        the work.html fallback above — nothing else uses it
admin.html     form editor — publishes to GitHub, or hands you the files
admin.css admin.js   its styles and logic, loaded by nothing else
docx-import.js reads a Word .docx in the browser into the editor's post markup (admin.html only;
                 test/docx.mjs, ~2 s). Fonts decide a run's ROLE, never get copied
worker/        the editor's backend — Cloudflare Worker, deployed separately
test/          the browser suites — see "The suites" under Working on this
tools/check.mjs  the library's consistency check — plain Node, under a second; also warns
                 (never fails) when a file is heavier than what it is
tools/slim-pdf.sh  cuts a PDF's embedded fonts to what it draws; replaces it only if the text,
                 pages and ink are unchanged (needs pikepdf, fonttools, poppler, gs, imagemagick)
tools/build-pages.mjs  writes every generated page as admin.html would (needs test/'s Playwright)
                 `--from-records` after a hand edit of records/: rebuilds content.js and the pages
                 `--docx <id>=<file.docx> [--edit <id>=tools/docx-edits/<id>.js]` publishes a
                 Word file as that record's page in ONE command: import, pages, sitemap line
tools/look.mjs   a whole page at phone width as sheets of four columns, to be READ before
                 it is called done (`--night` for the dark theme)
posts/         one HTML file per post — the writing is the page, not a download
works/         one HTML file per work and fatwa — written by admin.html
apps/          one HTML file per app — built from fields, not written
fatawa/        index.html — every ruling on one page, generated
author/        index.html — the author's introduction on a page of its own
styles.css     all design, in 13 numbered sections
404.html robots.txt sitemap.xml CNAME
share-card.html share-card.png   the card for a link to the site itself
files/images/   the seal used as favicon and header mark, and the calligraphed name
files/cards/    one link-preview picture per post/work/fatwa, drawn by admin.js
files/fonts/    Mehr Nastaliq Web, Aslam, and four small patch faces
```

## Where the long memory lives

Everything this project has learned — every rule, measurement and mistake, word
for word — is in **`docs/lessons/`**: twelve files, one per area (typography,
the editor, navigation and search, motion, colour and theme, tests and CI, the
Worker…). **`docs/LESSONS.md` is their index**: every lesson title, under the
file it is in. **Before changing an area, read or grep that area's file.**
`grep -rn "search box" docs/lessons/` finds one subject wherever it is. A new
lesson goes at the end of its area's file.

## Rules that matter — the short list

Each line is the rule; the reasoning is in `docs/lessons/` under the same name
(`docs/LESSONS.md` says which file).

**Content and structure**

- All content lives in `records/`; `content.js` is generated from it. Never hand-edit
  `content.js`, never hardcode a work into `index.html`. After a hand edit of
  `records/`, run `node tools/build-pages.mjs --from-records`; `tools/check.mjs` fails
  while the two disagree.
- IDs are permanent. Never regenerate them from array position, never rename one.
- A work with no files renders as "Not published here yet". That is a normal state.
- All strings from `content.js` go through `site.escapeHtml` before `innerHTML`.
- Adding a work by hand means `records/<id>.json`, its id in `records/_library.json`,
  `sitemap.xml` too, then `node tools/build-pages.mjs --from-records` to write
  content.js, its page and card exactly as a publish would.
- A new field must be added to `recordFields` in `admin.js` or a publish drops it.
- A field the form offers and the page ignores is a button that does not do what it says.
- A kind, a description and a date are each shown in the language the record reads in.
- The site's own words about the library — the way back, More in, the meta line —
  are set in the site's own direction, whatever the piece is.
- A link to the page you are on is not a way anywhere. Where only two links fit,
  the self-link stands down.
- A publish sends only the records whose signature moved, plus the files built from
  the whole library. No baseline means send everything; **Rebuild every page** forces it.

**Typography**

- Urdu renders in Nastaleeq, Arabic in Naskh. Set `language` on every entry.
- A font stack is a claim about coverage, and a claim is worth measuring — read the
  cmap, not the reputation. This has been paid for five times.
- Never put `.urdu` on something that has a size or an alignment of its own: it brings both.
- The same goes for any class borrowed so a selector can find it. Take a selector instead.
- Urdu in a left-reading column needs `align-left`; a *paragraph* needs `own-edge` beside it.
- Do not add `text-align: right` to an Urdu selector "for safety". It outranks `align-left`.
- A typographic judgement needs looking at, not only measuring. Render it and read it.
- A number tuned for one face does not survive the face changing.
- A mark beside a label is larger than the words; beside a heading it is smaller.

**Colour and theme**

- The two golds exist because each fails where the other works. Never collapse them.
- Ask of every token whether it is ink, a ground, or a control's face. A token doing
  two of those cannot have one night value.
- A ground that does not change theme must not carry contents that do (the hero, the footer).
- There are four kinds of colour literal: `#hex`, `rgba()`, a `filter:` chain, and a
  `box-shadow`. A sweep that looks for one will not see the others.
- Contrast says whether a word can be read. It says nothing about whether a card
  looks like a card.
- An ornament goes where the words are not, and the width it is safe at is a
  measurement. The site has one figure of its own; do not draw a second.

**Motion and behaviour**

- Three cases, always: no JavaScript, no `IntersectionObserver`, and
  `prefers-reduced-motion` must each leave the thing exactly as it should look.
- Nothing may start invisible waiting for a script to reveal it.
- A scroll written in JavaScript is motion too.
- A scroll-driven animation (`animation-timeline`) ignores the reduced-motion block's
  duration rule. `auto` hands it back to the clock; `none` pins it invisible for ever.
- A view-timeline cannot be measured without waiting two frames after the scroll.
  Read it in the same tick and you get the value from before the jump.
- Motion may touch content only where no case can leave it invisible, and only if
  nothing is still fading in the upper third of the screen.
- A rule that fails to animate is still a rule. A progress bar that fails to animate
  is a false statement — put that one behind `@supports`.
- A stagger says "these arrived together". Count it per arrival, never for the
  life of the page, or a thing that arrives alone is held back for a group of one.
- A control that fails must say so. A silent control is indistinguishable from a broken one.
- An error should name its own remedy.

**Measuring**

- When a fresh probe reports a large fault rate, suspect the probe.
- A ratio near 1.00 on text means the probe is wrong, not the page.
- Measure a tap target by tapping it (`elementFromPoint`), not by its box.
- The measurement outranks the inference: arithmetic saying a control is too small
  is not a fault until a finger fails to land on it.
- When a change makes a string longer, measure the box it has to fit in.
- A percentage is not a finding until you know which page it is on and who is
  standing there. Only the homepage ever had two sticky bars.
- When a measurement needs a tolerance, find out what is filling it.
- When a report says something is wrong and the measurement says it is right,
  ask *when* the measurement was taken.

**Tests**

- Put the fault back once, and watch the new test fail. A test that cannot fail is
  worse than no test: it says the fault is guarded.
- Count what you matched, in every group that matches a set.
- A guard that inspects only what is marked cannot see what is not.
- A guard whose subject the fixture cannot produce asserts nothing. Label it a
  companion, or verify that half outside the suite, and say which.
- When an existing guard goes red, read its comment before its assertion. It may
  have encoded the symptom where the comment had the rule right.
- Measure the ink, not the element's box. A box is wider than its words.
- Do not reach for `networkidle` in these suites.
- Run a suite several times before believing a flake is fixed, and apply a fault,
  run, and restore in one command so nothing else is editing the file.

## Standing rule — how to reply

**No Urdu summary at the end of a reply.** The author asked for this plainly
(6 December 2026): Urdu mixed with English technical words loses its alignment
and cannot be followed, and technical matters do not read well in Urdu. End
with a short summary in **simple English** instead. This overrides any skill
that asks for an Urdu summary. Keep replies short: when everything is working,
say so in a line or two.

## Standing rule — use the skills, every time

The author has said this more than once: **when a skill exists for the kind of
work in hand, load it BEFORE doing the work, not after a fault is reported.**
Measuring by hand and judging by eye alone is how a page went live with Arabic
in the wrong face and a citation larger than its text. This is not optional and
does not wait to be asked.

| The work touches | Load first (Skill tool) |
| --- | --- |
| Type: a face, a size, line-height, Urdu Nastaliq / Arabic Naskh, a pairing | `anthropic-skills:typography-master` |
| Colour: an ink, a ground, contrast, day and night values | `anthropic-skills:ui-color-palette-designer` |
| Layout, spacing, touch targets, how a screen reads on a phone | `anthropic-skills:apple-hig-designer` |
| A new page design, a redesign, a visual direction to choose between | `design` (Claude Design), with `artifact-design` |
| Before a merge that changes JS or CSS | `code-review`; `simplify` for cleanups |
| The editor, the Worker, anything that takes input or holds a key | `anthropic-skills:vibe-app-security-audit`, `security-review` |
| A Word file, a PDF | `anthropic-skills:docx`, `anthropic-skills:pdf` |
| A seal, calligraphy, a picture to vectorise, any SVG, an Islamic phrase or honorific as a drawing | `anthropic-skills:svg-vectorizer` — check its bundled Islamic pack first; safety-check every SVG before it ships |

- More than one row usually applies — a fatwa page is type AND colour AND
  layout. Load each.
- The skill list changes between sessions. At the start of design or content
  work, read the list the session offers and use what fits, including ones not
  named here (a motion skill, when one is offered, for anything animated).
- If a skill that should apply is missing from the session, say so in the
  reply rather than quietly working without it.
- In the reply, name which skills were used and what each one found.
- A skill does not replace looking: `node tools/look.mjs <page>` and reading
  every column still comes last.
- **Search before assuming.** At the start of a piece of work, search the
  author's skills by keyword (`SearchSkills`: the kind of work, "typography",
  "colour", "motion", "audit"…) as well as reading the session's list. The table
  above is a floor, not the list.

## Standing rule — several agents at once

The author has asked for this in so many words: **do not do in a row what can
be done side by side.** When a task splits into parts that do not wait on each
other, give them to three, four or five agents in one go (the Agent tool, all
launched in the same message) and gather the results.

- Good splits: an audit by discipline (type / colour / layout), one page each,
  one suite each, research on separate sites, a fix and its independent check.
- Each agent gets what it needs to work cold: the page, the command
  (`node tools/look.mjs …`), the skill to load, and exactly what to report.
- Audits are read-only; edits to the SAME file stay with one hand. Two agents
  editing `styles.css` at once is a merge by accident.
- Not for a one-line fix: an agent starts cold and costs more than the fix.

## Testing — what to run and when

**The two browser suites run on GitHub, on every push to any branch, side by
side** (`.github/workflows/test.yml`). So the ordinary way to test is: push the
branch, carry on working, and read the result
(`gh api repos/TahirQadri88/PersonalWebsite/commits/<sha>/check-runs`).
**Do not run `test/editor.mjs` or `test/homepage.mjs` locally as a routine.**
Each is three to five minutes of the author waiting. Run one locally only to
debug a failure CI reported, or once before a merge when CI has not answered.
One afternoon had fifteen local runs, and the faults that reached the live site
that day were ones no test can see.

**What a test cannot see, look at.** After any change to how a page reads —
an import, a text fix, CSS — run `node tools/look.mjs <page>` (add `--night`)
and READ every column before saying it is done. It takes a minute. A page is
not checked by its top and its end.

**Always, because it takes a second:** `node tools/check.mjs`, and
`node test/docx.mjs` after touching the importer.

**Proving a guard by restoring its fault is OPTIONAL and costs a full run
each.** Do it where the guard protects something subtle, or when asked. When it
is skipped, say so: an unproved guard may be a guard that cannot fail.

**A flake is not the task.** If an unrelated assertion goes red once and passes
on a re-run, write it down and carry on.

Which suite covers what, for reading a CI failure or debugging one:

| If you changed | Run |
| --- | --- |
| `script.js`, `common.js`, or the library's CSS | `node test/homepage.mjs` |
| `admin.js` | `node test/editor.mjs` |
| `docx-import.js` | `node test/docx.mjs` |
| `worker/` | `node worker/test.mjs` |
| `records/`, `content.js`, `sitemap.xml`, a page, a file | `node tools/check.mjs` — always, it takes a second |

- **Content-only changes** — a new post, a PDF, a text fix, nothing in JS or
  CSS — skip the browser suites entirely. Run `node tools/check.mjs`; CI runs it
  on every push and pull request anyway.
- If a test fails, fix it and **rerun only that suite**. `test/README.md` says
  what each suite covers and why.

## Working on this

- Preview: open `index.html` directly, or `python -m http.server 4173`.
- Check Urdu at ~380px after any layout change — that is where Nastaliq breaks first.
- Search with `grep` and read only the parts of files you need; these files are large.
- Work on a branch. Small commits, plain language — the author reads the history.
- The address `https://tahirqadri.com.pk/` is written in five places that change
  together: `site.baseUrl` in `content.js`, `robots.txt`, `sitemap.xml`, the
  canonical and sharing tags in `index.html`, and `CNAME`.

## Outstanding

The live list is **`docs/lessons/outstanding.md`**. In
short: the attestation block is built as fields but has no seal yet, and the two
insurance pages still carry their signatures as typed text; the twenty-two works
carry no date.
