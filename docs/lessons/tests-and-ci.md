# Lessons: Tests and CI

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds the browser suites, flakes, which suite to run, and the workflows that run them and publish the site.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### An assertion that passes in every state, labelled rather than kept

*a reader who asked for less motion is given the cards* was written to
catch the reduced-motion handling going wrong. **It cannot.** Measured
in three states — the lever at `auto`, the lever at `none`, and the
whole reduced-motion block reverted — every card reads **1.00** and the
assertion passes in all three.

The cards differ from the ruled lines because their animation carries no
duration of its own, so the block's `animation-duration` finishes them
whichever way the timeline lever is set. The property IS guarded, in
*a section is ruled*, where `none` pins the rules at `scaleX(0)` and
that group goes red.

So it is renamed to say *companion — passes either way* and kept only
because an always-clear line is still worth printing. **A test that
cannot fail is worse than no test**, and the only honest alternatives
are to label it or to delete it.

### A second flake, found by running the suite rather than by reading it

*…and the reader scrolls past it* went red once and passed on the next
three runs. It scrolled to the foot of the document and waited **200ms**
before asking whether the strip had gone off screen — usually enough,
which is the definition of the problem. It waits for `scrollY` to stop
changing now.

That makes two flakes in one session, both of the same shape and both
found only by **running the suite repeatedly**, not by reading it. A
green run proves nothing about a fault that appears one time in eight;
the fix for one has to be run several times before it is believed, and
the first fix attempted for the other was worse than the flake and went
straight back out.

### Two commands must not edit the same file at once

A fault was restored by one backgrounded command while another was
restoring the fix, and the suite ran against a file both were writing.
The run came back empty and read as a crash in the editor. **Apply a
fault, run, and restore in ONE command** — the restoration is part of
the experiment, not a separate chore.



---

## Working on this

- Preview: open `index.html` directly, or `python -m http.server 4173`.
- Check Urdu at mobile width (~380px) after any layout change — that is where
  Nastaliq breaks first.
- Keep commits small and in plain language; the author reads the history.

### The suites, and which one to run

**The suites, and which one to run.** `test/README.md` says what each
covers in full.

- **Touching `script.js`, `common.js` or the library's CSS means running
  `node test/homepage.mjs`.** It measures where things landed on the
  rendered page, because the faults it guards against were all geometry —
  a grid whose column count orphaned a card, a label sent to the far edge
  of its block by a rule written for something else, a row with its title
  on one side and the label naming it on the other, a category named
  twice at opposite ends of its head, a paragraph of Urdu ragged on the
  edge it reads from. Not one of them changed a string or would fail a
  linter, and looking at the source could not see any of them.
- **Touching `admin.js` means running `node test/editor.mjs`.** It types
  into the writing box, presses the toolbar, exports a post and reads it
  back, and counts a publish against the Worker's own limits. It exists
  because looking at the editor was the only check there was for months,
  and looking at it cannot see a Script button that clears a block's
  language instead of setting it, a heading ignoring the script marked on
  it, or a publish grown past what the Worker will take — all three of
  which shipped.
- **Touching `worker/` means running `node worker/test.mjs`**, which the
  deploy workflow runs too, so a failure there stops the Worker going out.

### Put the fault back once, and watch the new test fail

**Put the fault back once, and watch the new test fail.** Twice now a
guard written against a real fault could not have caught it. Both times
the assertion looked obviously right and both times the *fault* was
restored and the test went on passing.

The last one is the clearest. In a block marked English holding only
Urdu, two measurements were tried before one worked. *The first word
sits to the right of the last* — true in the broken block too, since a
run of Urdu is laid out right to left inside itself wherever it is put.
*The first word ends on the block's right edge* — failed on a perfectly
correct block, at 682 against 1112, because that block had inherited
`align-center` from the tests above it; alignment confounds it, and
setting alignment to any known value makes it pass in both states.

What separated them was the space bar — the very thing the reader
complained about. Reached from the other end than the report, and only
by restoring the fault twice. **A test that cannot fail is worse than no
test:** it says the fault is guarded.

### A sleep that is usually long enough is a flake with a timer on it

**A sleep that is usually long enough is a flake with a timer on it.**
The export dialog fills in two stages — the pages and `content.js` at
once, the link-preview cards when thirty-odd canvases have finished — and
every read in `test/editor.mjs` slept 800 or 900ms and hoped. On a slower
container that failed about one run in two, as *its own share card is
drawn for it* with no card in the export at all, passing on re-run.

The signal was already there and simply not waited on: `#export-summary`
reads *Drawing the link-preview cards…* until `buildCardFiles` settles.
`exported(page)` waits for that sentence to change. And it can now change
two ways, because the promise had no `.catch`: a canvas that failed left
the dialog on that same sentence for ever with no cards under it and
nothing saying why — a failure that looked exactly like still working. It
names the reason now, and says the rest of the publish is still good.

### They are quick, and they should stay quick

**They are quick, and they should stay quick.** `test/homepage.mjs` took
seven and a half minutes because every one of its thirty-odd page loads
waited for `networkidle` — and Google's CDN is turned away at the top of
the file, so there was never anything for it to go quiet about.
`domcontentloaded` plus `document.fonts.ready` is the right wait here:
`script.js` runs at the end of `<body>`, so the library is drawn by the
time the document has loaded, and the only thing left is the two
self-hosted faces. One minute forty-nine now. Do not reach for
`networkidle` in these tests.


---

### The browser suites run in CI, and main was red until they did

`main` failed four homepage assertions for days with nothing to say so,
because the suites only ran when somebody remembered. Two were content:
posts written outside the editor lacked the language links it writes, and
the homepage's static "recently added" strip and `content.js`'s search
text had drifted from what the editor generates — the editor suite's
round-trip check caught both the first time it ran. `.github/workflows/
test.yml` now runs both suites on every push to every branch.

### The site is published from a copy, not from the branch

GitHub Pages served the repository whole, so `docs/LESSONS.md`,
`CLAUDE.md`, the test suites, `tools/` and the Worker's source all
answered 200 on tahirqadri.com.pk; `robots.txt` only asked crawlers not to
index them. `.github/workflows/pages.yml` now builds what is served with
`git archive` — committed files only — takes those paths out, refuses to
publish a copy missing `index.html`, `content.js` or the other files the
site needs or still carrying what it must not, and deploys only after
`tools/check.mjs` passes. Nothing is minified or rewritten, so the served
files still open from the file system.

Measured on the live site after the switch: every page, the lesson notes,
their PDF, the editor and the font licences 200; every working file 404;
HTTP still redirects to HTTPS on the custom domain. It needed Settings →
Pages → Source set to GitHub Actions, which only the owner could do.

The browser suites deliberately do not gate the deploy. They take minutes,
and an author publishing from a phone should not wait on them; they run
on every push and say red or green beside it.

## The suites run on GitHub; a page is checked by reading it
The day the first fatwa was imported from Word had about fifteen local suite runs — an hour of the author
waiting — and the faults that went live were Arabic in the wrong face, a citation larger than its text, uneven
sizes. All three suites were green throughout: no test reads a page. Asked, fairly, whether the tests were the
reason for slow and sloppy work. They were the reason for slow; the sloppy was publishing a page after looking at
its top and its end. So: `test.yml` already runs both suites on every push to any branch — push and read the
result instead of running them locally; and `tools/look.mjs` lays a whole page out as sheets of columns, to be
read before the page is called done. `tools/build-pages.mjs --docx` now does the import, the second build and
the sitemap line in one command, each of which was once a hand step and each of which was once forgotten.
