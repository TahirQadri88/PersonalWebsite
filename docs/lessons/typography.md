# Lessons: Typography and fonts

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds the faces and their coverage, Urdu and Arabic setting, justification and leading, the reading-face control, patch fonts, and the scripts a kind or a description is shown in.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### Typography is not cosmetic

**Typography is not cosmetic.** Urdu must render in Nastaleeq and Arabic in
Naskh (`Amiri`). Set `language: "ur" | "ar" | "en"` on every entry; the code
derives font, `dir` and size from it. Nastaliq needs generous line-height
(~2.0) and vertical room for descenders — check any spacing change against a
long Urdu title. Urdu body text is Mehr Nastaliq Web (`--font-urdu`); a
record's own title — and an in-prose subheading inside a post — is Aslam
(`--font-urdu-heading`) instead, a bold Naskh face, since Nastaliq mostly has
no bold cut of its own to set a heading apart from the body under it. Both
fall back to Noto Nastaliq Urdu, already loaded regardless, if their own file
is ever slow or unreachable. `.record-title` in `common.js` is the class that
carries the heading font, on every title the site renders, wherever shown.

### A font stack is a claim about coverage, and a claim is worth measuring

**A font stack is a claim about coverage, and a claim is worth
measuring.** The English and the Arabic transliteration are
**Gentium Book Plus**. Newsreader was here, and it had no glyph for
eight of the characters this library is written in — `ʿ ḍ Ḥ ḥ Ṣ ṣ ṭ ẓ`,
**353 uses** across the site — so each one was drawn by whatever serif
the reader's device happened to have, in the middle of a word, while
`ā ī ū` beside them came from Newsreader. In `Ṣaḥīḥ` three of six
letters were a different typeface.

Nothing in the source said so, and this is the part worth remembering:
Newsreader's `latin-ext` subset **declares** `U+1E00-1E9F` and
`U+02BD-02C5` and holds neither. A declared `unicode-range` is a
statement about which file to fetch, not a promise that the glyph is
in it. So the CSS looked right, the HTML looked right, and the whole
test suite passed. The author reported it by eye, from a phone.

### Check a candidate by reading its cmap, not its reputation

**Check a candidate by reading its cmap, not its reputation.** Twelve
serifs and twelve sans were pulled from Google and their character maps
read directly. The results overturned three plausible answers in a row:

- **Playfair Display** is missing the same eight. **Playfair** (the
  variable family) has them but is a Didone, and its hairlines break up
  at the 265px WhatsApp size — the same argument that put Aslam rather
  than Nastaliq on the cards.
- **EB Garamond** has all of them and sets the macron of `ī` into the
  `ʿ` beside it, so `Sharīʿah` — the most-used term here — collides into
  a blob. Found by looking, not by measuring.
- **Gentium**, the face designed for exactly this, is missing the **ayn**
  and the **hamza** in the build Google serves. Both Gentium families
  carry five glyphs from the whole `U+02B0-02FF` block. Three of the six
  words offered as its strength — `Qurʾān`, `ʿilm`, `muʿāmalāt` — fell
  back. Reputation is not coverage.
- **Cardo** was the only candidate with no gap at all (76 glyphs from
  that block), and is what the patch below is cut from. It lost on looks:
  it reads small at this body size and took an English post's h1 to a
  fourth line.

So Gentium is used **with its gap filled deliberately**: `Ayn and hamza`
in `styles.css` is two glyphs cut from Cardo, self-hosted, scoped by
`unicode-range: U+02BE-02BF` so it can draw nothing else. 1.3KB for both
weights — less than the icon sprite — and no extra CDN request. The
order in the stack matters and is guarded: Gentium first, the patch
behind it.

### Prose is the serif; the chrome is the sans

**Prose is the serif; the chrome is the sans.** `body` carries
`--font-display` and `--font-ui` is pinned back onto the wordmark, the
nav, the eyebrows, the labels, the buttons, the counts and the footer.
That pin list is necessary rather than tidy, and it was **measured**:
every text-owning element on five pages was walked with the block lifted,
and these are the ones that changed family and should not have. Setting
`body` alone swept the wordmark into the serif and grew the header from
**68px to 83px**. `.category-arrow` is deliberately *not* in the list — a
`<button>` does not inherit `font-family`, so it has always drawn its
arrow in the UA default, and naming it would change a glyph this had no
business touching.

Body is **17px**, not 16: Gentium's x-height is 454 against DM Sans's
526, so the same number reads 14% smaller. Exact parity would be 18.5px,
which is a larger body than this page wants; 17 is a deliberate middle.

### The hero costs 27px and the budget moved for it

**The hero costs 27px and the budget moved for it.** Gentium is wider
than DM Sans, so the hero's paragraph takes four lines where it took
three — measured at 16, 16.5 and 17px, where the hero is 752px at all
three, so it is the face and not the size. The library-top budget in
`test/homepage.mjs` went 1940 → 1970 for that, deliberately, the way the
strip's own budget moved once before. The strip did not move: it is still
408px.

### The suite could not have caught any of this, and still cannot see Gentium

**The suite could not have caught any of this, and still cannot see
Gentium.** `open()` in `test/homepage.mjs` turns Google's CDN away, so
every one of its assertions has always been measured on fallback faces.
That is right for the rest of the suite — what it asserts is which side
of a box something landed on — and it is why the fault lived here for
months. What *can* be guarded is the committed half, and is: the ayn is
self-hosted, so the browser really draws it in the suite, and CDP's
`getPlatformFontsForNode` is asked which face did it. Take the patch out
of the stack and that assertion reports `drawn by Liberation Serif` and
fails. The run proving that is the only reason it is worth having.

### The same gap was in the sans all along, and nobody had re-checked it

**The same gap was in the sans all along, and nobody had re-checked
it.** The Gentium work above fixed the serif and stopped there.
**DM Sans** — which draws the whole chrome, and with it the one personal
name on the site — has `ā ī ū` and has **none** of `ḥ Ḥ ṭ Ṭ ṣ Ṣ ḍ ẓ`,
nor the ayn. Its `latin-ext` **declares** `U+1E00-1E9F` and `U+02BD-02C5`
and holds neither: Newsreader's fault exactly, in the face sitting beside
it the whole time. So *Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī* —
in the hero above the headline, in the footer beside the copyright, and
baked into the byline of all thirty share cards — had the **ḥ**, the
**Ṭ** and the **ʿ** drawn by the device while the `ā` and `ī` next to
them came from DM Sans. Three letters of a name in another typeface.

`Latin marks sans` in `styles.css` is the answer, cut from **Noto Sans**,
the only sans measured that had all fifteen. It carries the whole
`U+1E00-1E9F` block rather than the ten characters used today — 12KB for
both weights, against 4.6KB for the ten, measured — because that makes it
cover **exactly what Gentium covers** on the display side, so a word in a
label can never come out in a different face from the same word in the
prose beside it. A `unicode-range` is only ever as honest as the file: it
declares 162 code points and the file holds 162, read off the cmap.

### Order in a stack is not the same as a unicode-range, and the superscripts are where that bites

**Order in a stack is not the same as a `unicode-range`, and the
superscripts are where that bites.** Gentium has `¹ ² ³ ⁴` and does
**not** have `⁰ ⁵ ⁶ ⁷ ⁸ ⁹`. The posts number their references `¹` to
`⁷`, so markers 1–4 were Gentium and 5, 6, 7 a system serif — twelve
characters down two lists, in the one place a reader compares two marks
directly. `Superscript digits` (1.4KB, cut from Noto Serif, which is the
only serif measured that has all ten) is named **before** Gentium in
`--font-display`, and that is the whole point: a `unicode-range` says
what a face is *allowed* to draw, never that it is preferred. Behind
Gentium the file would be fetched and then never used for `¹ ² ³ ⁴`, and
the list would still be set in two faces. Noto Serif had to be built from
**two** of Google's subsets — `¹ ² ³` are in `latin` and the rest in
`latin-ext`, so no single file it serves holds all ten.

### Arabic inside an English sentence had no face at all

**Arabic inside an English sentence had no face at all.** The honorifics
— `(رضي الله عنه)`, `(عليه السلام)` — are a few words inside a Latin
paragraph, so they carry no `.arabic` class, inherit `--font-display`,
and fell out of it to DejaVu Sans. `Amiri` is last in that stack now. It
sits after Gentium and both patches, so it is never reached for Latin.

### And --font-arabic ended in a bare serif, which is not a typeface but a question put to the reader's machine

**And `--font-arabic` ended in a bare `serif`, which is not a typeface
but a question put to the reader's machine.** Reported as *the Arabic
titles are in Nastaliq* — on the **desktop**, with mobile fine, which is
the detail that solves it.

Amiri comes from Google with `font-display: swap`, so for about **1.2s**
on a 5 Mbps line (measured; Amiri lands at 1.2s, well ahead of Jameel at
13s, so it is not being starved) the title is painted by whatever comes
next in the stack. `Noto Naskh Arabic` is not on most desktops, so it
reached `serif` — and **Windows 8 and later ship Urdu Typesetting**,
which Microsoft's own font list calls "based on the Nastaliq style of
Arabic calligraphy, in the Eastern or Pakistani tradition". A phone
answers the same question with Noto Naskh Arabic, a Naskh that looks
near enough to Amiri that nothing seems wrong. **Desktop Nastaliq,
mobile fine, same page, same CSS.**

### Every probe in this repository had said the page was perfect

**Every probe in this repository had said the page was perfect**, and
all of them were right: they wait for `document.fonts.ready` before
measuring, so they only ever see the settled page. The fault lives
entirely in the window before it. Four separate sweeps — 69
Arabic-dominant elements across 38 live pages, the work heroes, the
search suggestion rows, a before/after render of the hero that came back
**byte-identical** — all reported Amiri, because all of them looked
after the swap. When a report says a face is wrong and the measurement
says it is right, **ask when the measurement was taken.**

The stack is `"Amiri", "Noto Naskh Arabic", "Traditional Arabic",
"Aslam", serif`. Two free local Naskh faces first, then the site's own.

`Traditional Arabic` is named and `Simplified Arabic` is not: Microsoft
says the first "is in the traditional Naskh style" and says **nothing**
about the second's, and this file does not name a face it has not
checked. The two to keep out are `Urdu Typesetting` and `Aldhabi`
(Nastaliq, and Diwani with Nastaliq features) — and the guard asserts
their absence, because letting one in would be the fault itself.

`Aslam` behind them is the floor, and it is the part that is not a guess
about anybody's device: the site's own bold Naskh, self-hosted, covering
all four Arabic titles in `content.js` with nothing missing (411
codepoints, read off the cmap). 53KB, and only on a page that reaches
it — three of the four Arabic work pages do not fetch it today, and on
Windows the local names answer first and cost nothing.

Measured with Amiri turned away: **before, `DejaVu Sans + Liberation
Serif`; after, `Aslam`.** With Amiri served, `Amiri:45` either way, so
the settled page does not move.

### The guard creates its own condition instead of inheriting one, and that is how the next thing was found

**The guard creates its own condition instead of inheriting one, and
that is how the next thing was found.** It needs Amiri to be absent.
`open()` is documented here and in its own comment as turning Google's
CDN away, so the obvious thing was to lean on that — and the first run
reported `Amiri`, present.

### open()'s context.route('https://fonts.g

**`open()`'s `context.route('https://fonts.g**', …)` has stopped
matching anything.** Playwright tightened its glob handling; on 1.56.1
that pattern lets all six gstatic requests through, while
`**fonts.gstatic.com**` and a plain RegExp both block them. So this
file's assertions have been measured with Google's real faces served,
which is the opposite of what its own comments and the notes above
assert as long-standing fact. **A glob is a claim about some matcher's
dialect, and this one expired in silence** — the same shape as a
`unicode-range` that declares what a file does not hold.

### It is NOT fixed here, deliberately

**It is NOT fixed here, deliberately.** Replacing all sixteen with a
RegExp really does block the CDN and leaves the suite at one failure:
*the two are the same pixels, so nothing was sheared*, the Nastaliq
italic guard. That one is worth care rather than a quick patch — with
the CDN blocked the italic run is still `Jameel Noori Nastaleeq:121`
with `font-synthesis-style: none` on both clones, so no shear is
occurring and the byte comparison is reporting something else. A
standalone reproduction then disagreed with the suite in both
directions and placed its two clones 719px apart, which is this file's
own rule arriving on schedule: when a fresh probe disagrees that
sharply, suspect the probe. Bundling a test-infrastructure change with
a typography fix, on an investigation that is not finished, is how a
guard gets weakened to make a run green. **Left as the next piece of
work, written down so it is not rediscovered.**

### document.fonts.load() without its second argument is the subtlest trap here, and it had caught three faces

**`document.fonts.load()` without its second argument is the subtlest
trap here, and it had caught three faces.** It fetches only the files the
text it is given needs, and the text it assumes is `BESbswy`. So
`ensureCardFonts` named `Ayn and hamza` and never loaded it; it named
`Latin marks sans` and would not have; and — the one that had actually
shipped — it named **Amiri**, fetched Amiri's *latin* file, and drew
every Arabic card title with no Arabic glyph in the family it had just
"loaded". `document.fonts.check` answered `true` throughout, which this
file already records as what it does for a family that was never loaded.

### files/cards/bustan-bani-amir.jpg was published that way

**`files/cards/bustan-bani-amir.jpg` was published that way**, in the
browser's own Arabic face — heavy and geometric where Amiri is a fine
traditional Naskh — and a card is a PNG, so it stayed wrong. It was
visible only by putting the old card beside the new one and **looking**;
no measurement of the card said anything. The other two Arabic cards come
back byte-identical once Amiri is asked for properly, which is what
proves the fix rather than a third opinion about the shapes.

Aslam and Mehr need no text and that is not because they are Arabic: they
are self-hosted as one file each, with no `unicode-range` to split them,
so any load fetches the whole face. **The difference is the subsetting,
not the script** — which means every face Google serves needs asking in
the script it will draw.

The regeneration harness had the same bug in its own proof, and that is
why this survived: it checked `amiri` with the default probe and printed
`true` while writing cards drawn without it. A proof that asks the wrong
question is worse than no proof, because the run looks verified.

### How all of this was found, and the probe that had to be thrown away twice

**How all of this was found, and the probe that had to be thrown away
twice.** Not by reading stacks — every one of them *looked* right. The
sweep wraps nothing and asks `CSS.getPlatformFontsForNode` of the element
that **owns** the text, then fails on any family the site does not name.
Three earlier versions were wrong, each in a way that reads exactly like
a fault:

- `(none)` from that call means *no glyphs were painted*, which is a
  hidden element, not a fallback. The library rows are shut `<details>`
  and `.print-credit` exists only in `@media print`. Open the first;
  emulate print for the second — in a **separate pass**, because print
  media hides the library you just opened.
- `scrollIntoView` is defeated here: the page scrolls smoothly, which is
  asynchronous, and the category rail listens on scroll. `window.scrollTo`
  on the document, then two frames.
- Wrapping each mark in its own `<span>` **splits the shaping run**, and
  Chromium then reports the glyphs against the parent — so a span sitting
  mid-word answers "no fonts" on text that is drawn perfectly well. This
  one reported 284 false faults and is the same mistake as the
  `getClientRects()` probe above: when a fresh probe reports a large fault
  rate, suspect the probe.

### A width measured without the real font is not a width, and this cost a wrong comment before it cost anything else

**A width measured without the real font is not a width, and this cost a
wrong comment before it cost anything else.** The hero name was measured
with Google's CDN turned away — the suite's own default — and the numbers
said the name needed 402px against a 328px column and that *no* step
could bring it onto one line. With DM Sans actually served it is
**355px**, and the graded form is 322. The first account was written into
two comments as fact before the second measurement contradicted it. The
suite cannot be used for this: what decides the wrap is DM Sans's width,
and `open()` never loads DM Sans.

### The hero name is graded, and 0.78 is a measurement not a taste

**The hero name is graded, and 0.78 is a measurement not a taste.** The
kunya and the nisba are `0.78em` of the name proper — one line from
**390px** up, where the plain name needs 430. The ladder is shallow,
because the two outer names are only 146px of the 355: `0.82` gives 328
against a 328px column, which is a fit by exactly nothing, and `0.74`
gives 317. `0.78` is 322, six pixels clear. Below 390px it is two lines
and no step mends it — the middle name and its spaces are 209px alone
against 302px at 360px, so the flanks would have to go under `0.64em`, a
9.6px name.

Written from `eyebrowParts` in `content.js`, which must spell `eyebrow`
exactly or `heroName` writes the plain string instead — so a name edited
in the editor cannot publish a hero that disagrees with the byline, the
card and the introduction. The guard asserts the **structure**, never the
line count, for the reason above.

### The nav had two copies of its own words

**The nav had two copies of its own words.** `indexNav` reads
`model.nav`; `pageNav` held its own list — so the same link was `Fatāwā`
on the homepage and `Fatawa` on all thirty-three generated pages, and on
the fatāwā page's own `<title>`. `pageNav` takes the text from
`content.js` now, matched by the anchor each link answers to on the
homepage, and keeps only the hrefs, which really are structure: a
generated page sits one folder down and climbs out with `../`.

### The chrome was reading at 0.71 of the prose on a phone

**The chrome was reading at 0.71 of the prose on a phone.** The body went
to 17px with the face change and the chrome did not follow. Raised a step
at each band — and the narrow bands had to be measured, because at
**390px**, the width where all four nav links first appear, the three
claims on the header's 358px content box are exact: a 125px wordmark at
its `15ch` cap, the row's own 12px gap, and the links. At 13px the links
want 222, so the sum came to 359 and Contact sat **one pixel** off the
edge. The nav's own gap went 12 → 10px, which gives 6px back across three
gaps and lands it at 216 of 221. Nothing is lost for it: the invisible tap
pad is `inset: -8px 0`, vertical only, so a narrower gap cannot make two
targets overlap — the warning beside it is about widening the links
sideways, which is a different thing. The three alternatives were measured
and each costs something: the row gap gives only 2px, a `14ch` wordmark
risks the wrap that drives header height at 480–620, and leaving the links
at 12px gives up the readability on the one screen the raise was for.

### Share and Print are drawn now, and the rule under them is 2px

**Share and Print are drawn now, and the rule under them is 2px.** They
were two words with a 1px hairline, which at 15px on cream read as text
rather than as controls. Both icons are in the same sprite as the rest —
no new request — and the rule doubled, which is the same argument the
search box's own 2px gold edge already makes.

### Every page asks for its fonts with one URL now

**Every page asks for its fonts with one URL now.** There were five
variants, two disagreeing about a weight and one on a page nobody had
looked at in a while. The guard reads every `.html` in the repository and
refuses more than one distinct URL — and it earned itself immediately, by
failing on `share-card.html`, which a `grep` over the four pages I
thought existed had missed.

### ch is the width of the font's own zero, so a measure pegged to it moves when the face does

**`ch` is the width of the font's own zero, so a measure pegged to it
moves when the face does.** This is the bill for the change above, and it
arrived as *the subtitle wraps despite space* and *use the full
horizontal width*. Both were one cause: `1ch` is **11px in DM Sans at
16px and 8px in Gentium at 17px**, so every `ch` cap on the site shrank
by about 27% the moment the face changed. The body column went **744px →
496px**, the standfirst **408 → 272** — and 272px is just under what
*"For a Muslim, that power is an amanah."* needs, so it broke to two
lines at **every width from 390 to 1680**, which is why it looked like a
bug rather than a cap.

Measured, pooling every English paragraph of the technology post: the old
744px column was **70 characters a line**, which is right; 496px was 62
and read cramped inside an 1100px page. The caps are in **`em`** now —
`em = ch × 0.70`, which reproduces every old width within a few pixels
and cannot move again unless the size does. `.post-body` is `43em`
(731px, 70 characters) and the standfirst `24em` (408px, one line).

Left in `ch` deliberately: `.hero-urdu`, `.post-body.arabic`,
`.app-tagline.urdu`, `.app-about p.arabic` and `.brand`, because those
are measured in Mehr's, Amiri's and DM Sans's digits and none of those
faces changed. `.work-hero h1` keeps its `22ch` too — the comment beside
it says it is Aslam's digit width, and a Latin title still fits one line
at every width swept.

### English is justified from 760px up, and that bound is the gap not the fill

**English is justified from 760px up, and that bound is the gap not the
fill** — the third time that lesson has been paid for here, after
`CARD_STRETCH` and `CARD_FILL`. Worst word gap against the face's own
space, measured on the longest English paragraph with the inline Arabic
runs excluded, because a gap beside an RTL run is a bidi artefact of the
measurement and not a hole in the setting:

```
 360px → 302px column → 4.07x      620px → 521px → 2.27x
 390px → 328px        → 3.53x      820px → 689px → 1.59x
 480px → 403px        → 3.15x     1280px → 731px → 1.34x
```

Four times a space is a bar of white with a word at each end. The 2× bar
is crossed at a column of about 600px, so the rule starts at 760px and a
phone keeps its ragged edge, which is what a 328px column wants anyway.
`hyphens: auto` is kept for where it helps and is **unverified**:
headless Chromium here ships no hyphenation dictionary, so `auto` and
`none` render identically. Do not write a number for it without a real
browser.

An English block inside an Urdu post is **not** justified: those are
bibliography entries, and a justified numbered reference list is a state
this site has never been in.

### own-edge had a mirror and it was missing for years

**`own-edge` had a mirror and it was missing for years.** The rule above
it in `styles.css` said so in as many words — *"it also mirrors the case
where an English paragraph sits in a right-reading column, which this
does not"* — and `proseBlock` is where that bit. For an Urdu record it
handed **both** halves of the description panel a flat `align-right`,
which is correct for the Urdu and rags the edge English begins from. The
falaq/nas ruling's English description started its ten lines at
`[511, 618, 529, 493, 526, 543, 517, 502, 575, 674]`, a spread of 181px;
the qaṭʿ-e-taʿalluq one at `[874, 1101]`. Reported as *the cards look
misaligned*.

Two faults, not one, and the first hid the second: the rtl row of
`proseBlock` handed `record.description` — the **English** one — the
*record's* language, which is `ur`. So `edge()` was told the English
paragraph read right-to-left, and a new branch for it could not fire
until the pair was labelled by what each half is written in.

`.own-edge-latin` is the mirror, and **all three of its declarations do
work, depending on whether the text wraps**. It was nearly shipped as
`text-align` alone on a measurement taken only on a wrapping block:
there `fit-content` collapses to the available width and the margin has
nothing to distribute. On **one line** it shrinks the box to the words
and `margin-left: auto` puts the ink on the column's right, which is the
edge its Urdu sibling begins on — and the stacked-pairs guard compares
ink when a block is one line and treats opposite edges as the fault
itself. Simplifying the rule failed that guard on the Farewell Sermon
row. `margin-left` is physical so it cannot be read two ways.

### Three things in that guard had to learn the difference, and each was caught by running it

**Three things in that guard had to learn the difference, and each was
caught by running it.** Which edge a *placed* box sits against was
inferred from the parent's direction; that held while the only placed box
was Urdu in an LTR panel, and broke when an English box was placed right
inside a container still `ltr` — six correct work rows reported 161 to
619px apart. It measures the edge now. A box that **spans** the column is
placed against both and cannot disagree with its sibling; the first
version of that tie-break called every LTR row a fault. And the ink
comparison only means anything when **both** blocks hug their words — one
line of Urdu beside four lines of English whose right edge reached the
same pixel was reported as pulled apart.

### The group that should have caught this did not exist

**The group that should have caught this did not exist.** *urdu sets
flush on the edge it reads from* measures Urdu blocks, so a ragged
**English** one was invisible to it — "a guard that inspects only what is
marked cannot see what is not", again. *english sets flush on the edge it
reads from* is the mirror: 200 multi-line Latin blocks, lines grouped
with a tolerance on `top` so an inline Arabic run on its own baseline is
not mistaken for a line of its own. Restoring the fault reports
`spread: 596`. Note what it took to know the guard was worth having:
with the fault put back, the **stacked-pairs** group still passed, 206
green. It asks where a block *begins*, and in the faulty state both
blocks did begin on the same edge.

It also found the only other ragged English on the site: `.record-meta`
inherited `right` under an Urdu title and wrapped on a phone, two-line
labels beginning 45px and 192px apart. It is `direction: ltr` now, the
same argument `.more-like` already makes — the site's own words about a
record, set in the site's own direction as well as its own face.

### A control is not a prose block

**A control is not a prose block.** The pairing guard was comparing the
Urdu call to action on the app page against the **Open the app** button
below it, which has no answer: a button is sized by what it does. It
passed only because the old parent-direction shortcut called both
"left". Excluded by name now.

### The share cards are not byte-identical between runs

**The share cards are not byte-identical between runs.** Regenerating
moved the two whose titles carry an ayn by a pixel or two vertically —
same size, same breaks, same glyphs. Nothing had changed about them, so
they were left out of the commit rather than churning two binaries. If
cards appear in a diff after an unrelated change, check whether anything
actually differs before committing them.

### The mixed-script alignment was audited and is sound — and the hand-rolled probe that said otherwise was the thing that was wrong

**The mixed-script alignment was audited and is sound — and the
hand-rolled probe that said otherwise was the thing that was wrong.** It
reported 284 of 525 blocks misaligned. `getClientRects()` over a range
returns a rect per **inline fragment**, not per line, so every paragraph
holding a link or an `<i>` reported mid-line starts as line starts. The
honest check was to run the suite's own two vetted groups — *Urdu stacked
against english* (89 pairs) and *Urdu sets flush on the edge it reads
from* (64 blocks) — with the real fonts served instead of turned away.
All 206 assertions passed. **Prefer re-running a vetted assertion over
writing a new probe**, and when a fresh probe reports a fault rate that
large, suspect the probe.

That run is also the recipe when a face changes: copy `test/homepage.mjs`,
pin `ROOT` to the repository, and fulfil `fonts.googleapis.com` from a
local bundle of the real woff2 files rather than aborting it. Worth doing
once per font change; not worth making the default, which would tie the
suite to someone else's uptime for assertions that are about geometry.

### The cards were being drawn without their fonts

**The cards were being drawn without their fonts.** `drawCard` asks for
`700 34px "DM Sans"` for the byline, and every committed card had it in a
fallback serif — the font had not loaded when the card was drawn. Only
visible by comparing the regenerated card against the old one. Whatever
regenerates the cards has to **prove the faces are loaded before
drawing**, because a canvas bakes in whatever is there and says nothing.
`document.fonts.check()` is not that proof: it answers `true` for a
family that was never loaded, which is how this was missed twice.

### A line can be marked inside, not only as a whole

**A line can be marked inside, not only as a whole.** Bold, italic,
underline and two size steps apply to the words picked out. They are kept
in the page itself — `<b>`, `<i>`, `<u>`, `span.text-small`,
`span.text-large` — since a post's own HTML file is the store. Between
reading that file and writing it again the text passes through `bodies`,
which is memory and never a file, so the marks travel there as two
characters no keyboard produces (U+0002 opens and names a run, U+0003
closes it) and nothing needs escaping.

The sizes are steps in `em`, never pixels: "one larger" has to hold
whether the line is Nastaliq at 21px, Naskh at 23 or English at 15.

Bold inside Urdu is Mehr with the weight the browser synthesises. Mehr
has exactly one weight — one file upstream, not variable. Noto Nastaliq
Urdu's real 700 was tried and measured against it: **45% wider and 40%
taller** at the same size, because Noto's letterforms run larger at the
same declared size (the same reason the body size here was tuned up for
Mehr). A bold word came out heavier *and* bigger, which breaks the line
instead of emphasising part of it. The synthesised one measures **0%
wider**. Less contrast, and right: emphasis inside a sentence must not
resize the sentence.

### And the browser will make up an italic, which is the same bargain refused

**And the browser will make up an italic, which is the same bargain
refused.** Nastaliq has no italic cut, so `font-style: italic` — one of
the five marks the writing box puts on a picked-out run — was being
answered by Chromium **shearing the glyphs**. Reported from the live
site and measured there: the Urdu quotation in `hunar-nahin-amanat`
came out leaning, drawn by Jameel at `font-style: italic` with the
default `font-synthesis: weight style small-caps`, which permits
exactly that. Emphasis in this script is **kasheeda**, the elongation
of a joining stroke — a property of the letterforms, and not something
a transform can fake. The author's instruction was the right one: if
the face has no italic, show none.

`font-synthesis-style: none`, and **never the `font-synthesis`
shorthand**, which would take the synthesised *weight* with it and undo
the paragraph above in the one mark an author reaches for most. The
guard measures the shear rather than the declaration: the real `<i>` is
cloned, one copy forced back to `font-style: normal`, and the two are
screenshotted and compared byte for byte. A computed
`font-synthesis-style: none` would also go red when the rule comes out,
but it says nothing about whether the glyphs moved — and this
repository has shipped a stack that *declared* coverage it did not
have. Nine italic runs across the posts, exactly one of them Urdu,
which the guard counts so a rewrite that loses it fails rather than
passes on an empty set.

### An in-prose Urdu heading is justified, like the prose under it

**An in-prose Urdu heading is justified, like the prose under it.**
The body has been justified all along and the headings were not, so they
sat ragged above justified paragraphs with the first line short. Setting
them the same way fills every line but the last. `text-wrap: wrap` goes
with it to cancel the inherited `balance` — justification would otherwise
stretch lines balance had deliberately shortened. It outranks the
`align-right` the editor writes onto a heading, deliberately.

This is what three rounds of `balance` / `pretty` / font size were
circling without reaching. The question to ask first is *how is the text
around it set* — not *how should this break*.

### text-wrap: balance elsewhere stays, and a measurement said otherwise once

**`text-wrap: balance` elsewhere stays, and a measurement said
otherwise once.** `h1, h2, h3` set it, and `text-wrap` inherits, so an
in-prose subheading gets it too. On a heading that is a whole sentence —
the shares post has three over 96 characters — it leaves the first line
short: one measured `200, 175` in a 328px column, 128px unused, because
the words were moved down to even the two lines. That looks wrong and was
reported as wrong.

`pretty` and plain filling were both tried and both look **worse**. They
strand the tail of the sentence on a line of its own — `موقوف نہیں۔` under
a full line, `شرعی ”ضرورت“ نہیں۔` under two. Two even lines beat one full
line and a stub.

The lesson is the measurement, not the setting. First-line fill was the
wrong quantity: by that number `pretty` won, and rendering the three side
by side at 390px showed within seconds that it lost. **A typographic
judgement needs looking at, not only measuring** — screenshot the element
and read it. Line count, worth knowing: identical under all three, so
balance was only ever redistributing.

The under-filled first line is real and `text-wrap` cannot fix it — it
is the heading being too long for the column at 20px. What fixes it is
the text fitting: under 620px an in-prose Urdu heading is 17px and h2
20px, which is where the shortest of the three comes back onto one line
(it needs 381px at 20px against a 328px column). Three headings on that
post lost a line outright. The heading goes *under* the 21px body rather
than over it, which it already did at 20px — what sets one apart here is
bold Aslam against Mehr, not size.

### Mehr and Aslam carry Latin, and Mehr's had to be taken away

**Mehr and Aslam carry Latin, and Mehr's had to be taken away.** An
English term inside an Urdu sentence — `board of directors`, `legal
entity`, `screening criteria`, and this library is full of them — was
being drawn by Mehr itself at the Urdu's own 21px. Measured: `HHHH` in
Mehr is 60px against Arial's 61, while three letters of Mehr are 12px.
Beside Nastaliq that is enormous, and in a printed capture of the shares
article the English is the first thing the eye meets in every paragraph
holding any.

`font-size-adjust` cannot fix it — measured, it scales Mehr by the same
proportion, because Mehr reports an x-height. So Mehr's `@font-face`
carries a `unicode-range` that withholds **Latin letters only**, and they
fall through to `Latin in Urdu`: the same system face at `size-adjust:
71%`, which is the site's own ratio (a block of English in an Urdu piece
is 15px against the body's 21px). Digits, brackets and punctuation stay
with Mehr deliberately — they are shared with the Urdu around them, and a
bracket in an Urdu clause set at 71% would be a new fault. Aslam still
has its Latin; nothing has asked for it yet.

### That fallback was local(), and local() is a claim about the reader's device

**That fallback was `local()`, and `local()` is a claim about the
reader's device.** The same class of fault as the declared
`unicode-range` above, one layer out: the stack named DM Sans, Segoe
UI, Roboto, Helvetica and Arial, and the first of those is a *webfont*.
Nobody has DM Sans installed. So every reader got a different sans
depending on what their device happened to carry — Liberation Sans in
the test container, Roboto on the author's phone — and every one of
them got a **sans**, inside a page whose English everywhere else is
Gentium, a serif. Asked of the rendered page with
`getPlatformFontsForNode`: **330 glyphs drawn by Liberation Sans** in
the middle of the shares article's Urdu. Reported as *the articles seem
unattractive, not a professional readable format*, which is what a
paragraph looks like when the terms inside it are in somebody else's
typeface.

It is a self-hosted cut of **Gentium** now — the site's own English
face, 406 codepoints, 16.9KB, renamed inside the font because
*Gentium* is SIL's Reserved Font Name. Same pattern as the other three
patches, and the fourth time this repository has paid for the lesson
that **a font stack is a claim and a claim is worth measuring**.

### 78%, not 71%, and the number moved because the face did

**78%, not 71%, and the number moved because the face did.** 71% was
DM Sans's; Gentium's x-height is 454 against DM Sans's 526, so the same
apparent size needs a larger em — 82% is the arithmetic match. 78, 82
and 88 were drawn and **looked at**: 78 reads better here and keeps the
worst justification gap where it already was (9.6px at 390px, against
12.3 at 82).

### It makes the page lighter, which is the whole argument for it

**It makes the page lighter, which is the whole argument for it.**
`«` and `»` wrap an Arabic quotation inside an Urdu paragraph; Mehr
*declares* them and does not hold them, so they fell past `Latin in
Urdu` (letters only) to **Noto Nastaliq Urdu — 20KB over the wire to
draw two characters**, more than a third of Mehr itself. `Urdu
guillemets` is a second `@font-face` on the same file, so one fetch,
and it carries **no** `size-adjust`: those are punctuation belonging to
the Urdu clause, exactly the reason brackets were left with Mehr.
Measured off the wire, the post's fonts went **363KB → 360KB** and
Noto is no longer fetched at all.

Two consequences of sharing one file. CDP reports the family name
*inside* the font, so both rules answer `Latin in Urdu` and the guard
cannot tell the guillemets apart by name — what it asserts is that
nothing off the device drew them, with the size half read out of the
stylesheet. And no em-dash was added to the range, deliberately: the
note below about not patching Mehr's dashes still holds, and at 78% a
dash would be a *shorter* bar than the Urdu around it wants.

### Its guard had to be moved twice, and the second move is the one that matters

**Its guard had to be moved twice, and the second move is the one that
matters.** The post that carried the only `« »` on the site has since
been edited: the درر الحکام citation is marked `.arabic` now, which it
is — the quotation inside it is Arabic — so there is no Urdu-block
guillemet left for a probe to find, and the patch is **correct and
latent** exactly as the ayn is. It cannot be measured on the Arabic
block instead: `.arabic` sets Amiri, Amiri comes off Google's CDN, and
`open()` turns that CDN away, so in this suite those marks are painted
by a system face whatever the stylesheet says. An assertion there would
report a fault on a page that is right.

So the mark is planted, the same move the ayn already makes. **And the
first version of that planted probe could not fail.** The default face
is Jameel, which declares `U+007B-00BF` and really holds `« »` — the
comment on its own `@font-face` says so — so on a post the patch is
never reached, and deleting the whole `@font-face` left the run at
**PASS (410)**. The probe takes the `jameel` class off first now, which
is not tidying: Mehr is the configuration the patch exists for, being
what a reader on Save-Data, on 2g, or who has chosen it is reading in.
On Mehr the marks are drawn by `Latin in Urdu + Mehr Nastaliq Web`, and
with the rule deleted the same assertion reports `Noto Nastaliq Urdu +
Mehr Nastaliq Web` — the 20KB-for-two-characters fetch this patch exists
to prevent, named in the failure itself. One failure, no others.

The class goes back on afterwards. The rhythm measured below it is in
`em` and does not depend on the family, but leaving a page in a state no
reader is in is how a later assertion comes to be measured in the wrong
configuration — which this file already records costing a false number
once.

### Ayn and hamza was named in --font-display and never in --font-urdu

**`Ayn and hamza` was named in `--font-display` and never in
`--font-urdu`.** The patch has been sitting in the repository fixing
one side of the site and not the other. An ayn in an Urdu sentence fell
past Mehr (declares the block, holds neither mark), past `Latin in
Urdu`, past Noto Nastaliq, to the device. 672 bytes to fix, and it is
in the Urdu stack now.

### No Urdu paragraph on the site carries one yet

**No Urdu paragraph on the site carries one yet**, which is why the
guard writes the mark into the page itself and measures that. All eight
ayns on the shares article sit in its English reference entries, which
are `.latin` and take the display stack. Same move the background rule
already makes for a combination the library has not written — inventing
a post to hold one would be the expensive way round. Stated plainly
because the fix is **correct and latent**, and a note that implied
otherwise would be the false account this file keeps warning about.

### A paragraph break has to be bigger than a line break, and in Nastaliq it was half of one

**A paragraph break has to be bigger than a line break, and in Nastaliq
it was half of one.** `.post-body > *` carries `margin: 0 0 1.1em`,
which is sane under the 1.5 line-height English has. The Urdu body is
21px at 2.15, so the line pitch is **45.15px and the paragraph gap was
23.1px** — paragraphs stopped reading as paragraphs and the article
came out as one grey slab. That is the first thing a reader notices and
the hardest to name; it arrived as the same sentence about the articles
not looking professional, and it is a *second* cause, not the same one.
`1.6em` is 33.6px and the article grows 4%.

Not `li` — a list wants its items closer than its paragraphs, which is
the shape of a list. Not `.latin` either: a block of English in an Urdu
piece is 15px at 1.5 and already has this ratio, and the fourteen
bibliography entries at the foot of an Urdu article should stay a list
rather than fourteen paragraphs.

### Removing the justification was tried and is worse — keep it

**Removing the justification was tried and is worse — keep it.** The
obvious thing to reach for, and the measurement says it is inert for
pure Urdu anyway: median gap = worst gap = **0.5px**, Mehr's own
natural space, because Nastaliq separates words by letterform and not
by an advance. It only stretches around the Latin terms. But with it
off, `جانچ Shariah` **collides** — the justification is supplying the
only separation at the Urdu/Latin boundary. Found by rendering it and
looking, not by the 9.8 → 6.7px the gap measurement reported, which
says the change was an improvement.

### The leading was Mehr's and the face is Jameel's, and nobody moved the number

**The leading was Mehr's and the face is Jameel's, and nobody moved
the number.** Reported from the live site as *unusually extra
paragraphs and line spacing*, with a paragraph of his own beside it
that was set correctly.

The first thing checked was the piece rather than the stylesheet,
because an article full of empty blocks looks identical from the
outside: `reservations-shariah-screening-stocks` holds **56
paragraphs, zero empty**, no `<br>`, no `&nbsp;`. So it was the CSS.

Measured at 21px by painting each face on a canvas and reading the ink
rows: **Mehr is 22px tall and 215px wide** for the same words,
**Jameel is 27 tall and 149 wide** — a quarter taller, a third
narrower. Two faces with quite different proportions under the same
**45.15px** pitch, because 2.15 was set when Mehr was the only body
face and the default moved to Jameel without it being re-measured.
Exactly the shape of `71% → 78%` for `Latin in Urdu`: **a number
tuned for one face does not survive the face changing.**

Settled by rendering the author's own sentence at 2.15, 1.95 and 1.8
and **looking at the three together** — the only way a typographic
judgement has ever been settled here. He chose 1.95, and the gap came
down with it: **1.3em against the new 40.95px pitch is 0.667 of a
line**, where 1.6em under the old pitch was 0.74. The gap follows the
leading rather than moving independently, because what a reader sees
is the **ratio** — leaving 1.6em under a tighter line would have made
the breaks louder than before rather than quieter.

`.space-below`, the bigger-gap control, went 3.2em → 2.6em for the
same reason: it means *twice the usual break*, so it has to follow the
usual break or it says something different the day the break moves.

### The guard passed by 0.7% and that is a failure of the guard

**The guard passed by 0.7% and that is a failure of the guard.** Its
floor was 0.66, set when the gap measured 0.74 and had eight points of
room; the new setting cleared it by **seven thousandths**. Green here,
red on the next container, for a document that is perfectly correct —
the scroll-anchoring lesson again. The floor is **0.60** now, sitting
between the fault (0.51, the grey slab) and the setting (0.667) with
room on both sides, and the assertion prints the ratio rather than
hiding it. Widening a floor is only honest when the fault still fails:
restored at 1.1em it reports **0.56** and goes red.

### Print was left at 2.1 deliberately

**Print was left at 2.1 deliberately.** Paper is a different medium
and no printed page was looked at; the report was about reading on a
phone. Changing it would be a judgement made without the measurement
this one was made with.

### Jameel Noori is the Urdu face, and Mehr is what holds the page while it arrives

**Jameel Noori is the Urdu face, and Mehr is what holds the page while
it arrives.** The author wanted it and was right to: beside Mehr at
21px it is plainly more open and more legible. It is also **6.57MB as
woff2**, a hundred and twenty times Mehr.

It shipped behind a control first, opt-in, and the author came back
having tried it: *Jameel loaded without taking time — can we make it
default.* His experience was not the one to design for — the file was
already in his cache and his connection is not a student's — so the
question was measured on the live site with a cold cache before the
default moved:

```
 3G  ~0.4 Mbps   words on screen while waiting: yes   Jameel usable 151.5s
 slow 4G ~1.6    words on screen while waiting: yes   Jameel usable  38.8s
 4G  ~8 Mbps     words on screen while waiting: yes   Jameel usable   9.1s
 wifi ~40        words on screen while waiting: yes   Jameel usable   2.9s
```

### The 3G row used to read 33.7s and that was impossible

**The 3G row used to read 33.7s and that was impossible.** 6.57MB at
0.4 Mbps has a floor of 131 seconds; no measurement can beat the
arithmetic. The tell was sitting in the table all along — 33.7 and 31.8
are within two seconds of each other across a **fourfold** difference in
bandwidth, which cannot be true of a download that is bandwidth-bound.
Re-measured with CDP's own throttling, the figures are **151.5s on 3G
and 38.8s on slow 4G**, and 38.8 against a 32.8s arithmetic floor is
what a real measurement looks like. The slow-4G row was right; the 3G
row was out by 4.5x, and most likely came from Chrome's "Fast 3G"
preset, which is 1.6 Mbps and is the row below.

### Nothing in the conclusion moves, and that is worth saying plainly so the correction is not read as a reversal

**Nothing in the conclusion moves, and that is worth saying plainly so
the correction is not read as a reversal.** First contentful paint was
measured at the same time: **1.6s on slow 4G and 4.0s on 3G**, with
`#post-body` painted at 0.5s and 0.75s. Nobody waits to read, exactly as
the paragraph below says. What changes is the stated price to the reader
the Save-Data branch exists for: two and a half minutes of their data
in the background, not thirty seconds.

### Lighthouse scores these pages 55 and reports FCP as 37.4s. Ignore it

**Lighthouse scores these pages 55 and reports FCP as 37.4s. Ignore
it.** Its mobile run uses simulated (lantern) throttling, which folds
the 6.5MB font into the critical path; the real first paint is the 1.6s
above, measured with the network actually throttled. Accessibility 100,
best practices 100 and SEO 100 on the same runs are worth having. The
performance number on a post or work page is not.

### Nobody ever waits to read

**Nobody ever waits to read**, and that is the whole of why the default
is safe. `font-display: swap` with **`Mehr` named inside the same
stack** draws the article in Mehr from the first paint and replaces it
when the file lands. Mehr in that line is load-bearing, not tidy: take
it out and a reader on 3G gets thirty-three seconds of a system face.
There is a guard reading that one stack for it.

What a reader does pay is 6.5MB of their own data and a reflow when it
lands. So there is one line of restraint and only one: if their own
browser says their data is precious — `saveData`, or a 2g
`effectiveType` — we believe it and stay on Mehr. Neither is a guess
about who they are; `saveData` is a setting a person turns on
themselves. An explicit tap outranks both, because somebody who asks
for it on a metered phone has answered better than we can.

### The class is what makes that restraint real

**The class is what makes that restraint real.** `common.js` adds
`jameel` before first paint unless the reader has said no or the
connection has; nothing in the stylesheet names the family except the
one rule behind it. On `:root` the browser would be away with 6.5MB
before any script could speak, so the Save-Data branch would be a
comment rather than a behaviour.

### The negative assertion did not go away, it moved

**The negative assertion did not go away, it moved.** It used to be
*nobody gets it unless they ask*; it is now *nobody gets it who has
said no, or whose browser has said no for them*. That is the branch a
later change breaks silently — the happy path announces itself and the
Save-Data path does not.

### 'mehr' is stored, not an empty key

**`'mehr'` is stored, not an empty key.** Clearing it would hand the
reader back to the default, so a tap meant to turn the face off would
last exactly one page load. Both answers are answers now; only the
absence of one asks the connection.

### The cost of the class, stated rather than hidden:

**The cost of the class, stated rather than hidden:** a reader with
JavaScript off keeps Mehr. That is a complete, correct page — the one
the site shipped for years — and it is the right thing to lose, because
the alternative spends 6.5MB with no way to decline it.

### A condition written twice came apart within a day

**A condition written twice came apart within a day.** The default
shipped and the live check found the **English** vegetarianism fatwa
pulling the whole 6.57MB. Its page carries the اردو میں پڑھیے link to
its twin and five Urdu tag pills and nothing else in Urdu — fourteen
characters and five labels. This file already recorded that exact
reasoning about *offering the control* on such a page; the default was
given its own copy of the test and did not get it. One string now,
`URDU_PROSE` in `common.js`, read to decide whether to spend the bytes
and read again to decide whether to offer the control.

The consequence, said rather than found later: **the homepage, the
fatāwā index and the author page stay in Mehr.** Their Urdu is titles,
one-line descriptions and tags — a catalogue, not reading — and the
front door is the worst place on the site to spend six and a half
megabytes. The face is for the pieces. Both cases are guarded, and
taking the one line out fails them together.

### Making it the default turned three assertions red in other groups, for one reason

**Making it the default turned three assertions red in other groups,
for one reason.** They named `Mehr Nastaliq Web` literally, from when it
was the only face the site set Urdu body text in — the Latin-in-Urdu
probe, the guillemets probe and the background's prose. Three literals
going red together is the signal that the name belonged in a constant:
`URDU_BODY_FACES` in `test/homepage.mjs`. **Aslam is deliberately not in
it** — a heading is told from the body under it by being a bold Naskh
rather than by being bigger, and an assertion that accepted Aslam as a
body face would stop saying so.

### A seed that does nothing is the same family as a test that cannot fail

**A seed that does nothing is the same family as a test that cannot
fail.** The Save-Data guard failed on its first run and read exactly
like the code being wrong. It was the test: `addInitScript` runs a
string as a *script*, so the `() => { … }` it was given was an
expression that evaluated to a function and was never called. The page
saw the container's real connection. It is an IIFE now, and the guard
asserts **that the page really sees the faked link** before asserting
what the page did about it — because a seed that silently no-ops turns
a green run into a lie in whichever direction the code happens to go.

### It withholds the Latin letters, exactly as Mehr does

**It withholds the Latin letters, exactly as Mehr does.** Jameel
carries 196 non-Arabic codepoints of its own, read off the cmap, so
without the `unicode-range` turning the toggle on would quietly undo
the work that put an English term in an Urdu sentence into the site's
own serif — it would go back to being drawn at the Urdu's full size,
by the Urdu face this time.

### That also corrects a number measured too early

**That also corrects a number measured too early.** The first
measurement said Jameel ran the article 5% *longer*; it was taken
before the Latin was withheld, so Jameel was setting the English at
21px too. With the range on it is **13,465 → 12,842px, 4.6% shorter**.
A measurement taken in the wrong configuration is not a measurement,
and the first version of this paragraph would have been false.

### It is the whole font, not a subset, and that is the measurement too

**It is the whole font, not a subset, and that is the measurement
too.** Cutting it to the 92 Arabic-script characters the site uses
today saves **1.3%** — 6,802,296 against 6,889,712 — because the file
is 25,269 pre-drawn ligatures and the GSUB closure keeps nearly all of
them from almost any Urdu. 87KB is not worth a face that silently lacks
a glyph the first time an article uses a character the subsetter was
not told about. Contrast Gulzar below, where the same operation saved
18%, which is the structural difference showing itself.

### Offered where the reading matter is Urdu, which is not "wherever there is Urdu"

**Offered where the reading matter is Urdu, which is not "wherever
there is Urdu".** Asking for `.urdu` anywhere was written first and is
wrong: every English post carries one — the اردو میں پڑھیے link to its
twin — so the English pieces each offered a 6.5MB download to re-typeset
fourteen characters of chrome. Found by looking at what the selector
matched. It asks for Urdu in `#post-body`, the work description, the
background or the work's own title.


### The control that offers it was in the wrong category, and only one of its three faults was the wording

**The control that offers it was in the wrong category, and only one of
its three faults was the wording.** It was a button in the Share/Print
row reading `Jameel Noori · on`, with `6.5 MB, downloaded once` in a
`title`. Reported as *bad labels and at the wrong place*, which was
right on both counts and understated the third:

- **A `title` never appears on a phone.** There is no hover. So the one
  place the cost was stated was invisible to exactly the readers paying
  it — which makes *the size is on the control before it is spent*, this
  file's own rule, false in practice rather than in wording.
- **It was filed with the wrong things.** Share and Print act on the
  page as an object; this is a reading setting. Measured at 390px: it
  sat **2259px down a 2970px article, 76% of the way**, offered after
  the reader had read the whole piece in whatever face they got. It is
  at **13%** now, above the body.
- **It was named after a font.** A reader who does not know what Jameel
  Noori is cannot act on `Jameel Noori · on`.

### Aa at the top of the piece, opening a panel that shows the two faces

**`Aa` at the top of the piece, opening a panel that shows the two
faces.** `Aa` is the convention for text settings and needs no
translating on a page whose reader may want neither English chrome nor a
Nastaliq word at UI size — a pairing this file already records twice
(`.bio-facts dt`, the kind in a suggestion row). Inside the panel each
face is **its own name set in itself**, which is the one caption that
cannot disagree with what it describes: a reader who cannot evaluate the
words *Jameel Noori* can see which of two Urdu lines they prefer. **The
sample is the label.**

### The one decision the whole panel is built around

**The one decision the whole panel is built around.** Drawing a live
Jameel sample for a reader who has *not* got Jameel would start the
6.57MB download **from the act of opening the panel** — spending their
data before they asked, which is the single thing the control exists to
let them decline. So Jameel's sample is a **1,231-byte picture** until
Jameel is actually on, and live type once it is; Mehr is always live,
being 55KB and already drawing the page. The guard counts fonts **off
the wire** rather than reading the markup, and reports `no font` with
Jameel off.

### The picture is transparent, and that was found by looking

**The picture is transparent, and that was found by looking.** On the
page's cream it drew a visible rectangle around the one row that has a
picture, and would have fought the warm ground that marks the chosen
row. Transparent is also **less than half the size** — 1,231 against
2,685 — because the ground was most of the pixels. No measurement said
any of that.

### margin-left, physical, for the same reason .own-edge-latin gives

**`margin-left`, physical, for the same reason `.own-edge-latin` gives.**
The hero of an Urdu piece is `dir="rtl"` and everything in it sits
right; a full-width `ltr` block put the control alone on the far left,
reading as something that had fallen off the page.
`margin-inline-start: auto` is the trap — in a right-reading hero it
pushes a box *away* from the edge it has to sit on, which the standfirst
already paid for. The box moves; its contents stay `ltr`, because they
are the site's own words about the page.

### What the guard asserts beyond the fetch:

**What the guard asserts beyond the fetch:** that the seed really took
before anything is concluded from it; that the control is above the
writing and out of the tools row; that the cost is **rendered** text of
a real size and not an attribute; that the control is 44px and the panel
stays on the screen at 390 — the Download lesson applied before a report
rather than after; and that choosing stores `'mehr'` rather than
clearing the key, since clearing hands the reader back to the default,
which *is* Jameel, so a tap meant to turn it off would last one page
load.

### The three cases hold

**The three cases hold.** No JavaScript: no control, no download, the
page exactly as it is today in Mehr. Storage blocked or refused: every
read and write is wrapped, and the choice simply lasts the one page.
Nothing starts invisible waiting for a script. The size is on the
control **before** it is spent, not only after — a button that quietly
takes 6.5MB of someone's mobile data has not asked.

What is *not* asserted, and the comment beside it says so: that the
class is on before first paint. `common.js` is one parser-blocking
script at the end of `<body>`, so applying the class at the top of the
file and applying it down in the mount both land in the same
synchronous pass and both would pass. The ordering is a reasoned claim,
not a measured one, and naming the assertion after it would be a test
that cannot fail.

### The advice that prompted this was two-thirds right, and the third matters

**The advice that prompted this was two-thirds right, and the third
matters.** Three claims were checked rather than taken:

- *"Self-host with `Cache-Control: public, max-age=31536000, immutable`
  and after the first visit it costs nothing."* **You cannot set
  headers on GitHub Pages.** Read off the live site:
  `server: GitHub.com`, `cache-control: max-age=600`. Ten minutes. The
  domain is on Cloudflare **DNS only** — no `cf-cache-status`, and that
  `via: varnish` is GitHub's own Fastly — so there is no edge in the
  request path to put a rule on. A returning reader revalidates and
  gets a 304 *while the file is still in their browser cache*, which
  for a 6.5MB entry on a phone is not a promise. Making the advice true
  means proxying the domain through Cloudflare and adding a cache rule:
  a DNS change, not a repository change.
- *"Use Brotli or gzip on the server."* **woff2 is already a Brotli
  container.** Measured: recompressing at q11 makes it **24 bytes
  bigger**, gzip -9 adds 2KB. It also beats raw TTF + Brotli
  (7,498,520) by 700KB.
- *"Preload it, and also show the page first and swap it in."* Those
  two fight. `<link rel=preload as=font>` fetches at the highest
  priority immediately, against the HTML, the CSS and the other six
  fonts. Nothing is preloaded here.

### Gulzar was measured as the way out and is a real one, not taken

**Gulzar was measured as the way out and is a real one, not taken.**
OFL, by Borna Izadpanah, Fiona Ross, Alice Savoie and Simon Cozens.
Component-based like Mehr — 817 glyphs and 89 GSUB lookups against
Jameel's 25,269 — so subsetting works on it: Google serves 204KB, cut
to the site's own characters it is **167KB**. It covers 89 of the 92
characters here against Mehr's 87, having `﴾ ﴿ ﷺ` that Mehr lacks. On
the test line its ink is within **1.2%** of Jameel's. The author chose
to stay on Mehr; the file is not in the repository, and this is the
note that says where to start if that is ever revisited.

One trap found while measuring it, and it is this file's own lesson in
a new place: **Gulzar's Arabic subset contains exactly one Latin letter,
`A`.** So `AAOIFI` drew its two `A`s in Gulzar at 21px and `OIFI` in the
serif at 78% — one acronym, two faces, two sizes. Any Nastaliq brought
in here needs Mehr's `unicode-range` copied onto it on the same day.

### What Amiri costs, for the record

**What Amiri costs, for the record.** 118KB on that article to draw
**26 glyphs** — the single line `باسمه تعالى و تقدس الجواب:`. A third
of the page's fonts for one line. Not a fault; a real Naskh for Arabic
quotation is worth something, and the fetch is demand-driven, so a page
with no Arabic never pays it. Written down so the price is known rather
than rediscovered.

### A class the editor writes must outrank the stylesheet's default, or the button is a lie — except where the class is the context leaking

**A class the editor writes must outrank the stylesheet's default, or
the button is a lie — except where the class is the context leaking.** Three rules were quietly beating the writing
box's alignment classes, all found by measuring one post:
`.post-body.urdu p:not(.latin)` (0,3,1) justified every Urdu paragraph
whatever was chosen; `.post-body .latin` (0,2,0) pinned every English
block left, so `(مصادر و مراجع )` centred and `References:` beside it did
not; and `align-left` read literally rags the edge Urdu *begins* from, so
in a post body it means `own-edge` — the block at the column's left, the
words on their own reading edge. `admin.js` writes an alignment class
only when someone picks one (`if (b.align)`), so every one in a file is a
decision. Each default now excuses `.align-left`/`-center`/`-right`/
`-justify` by name, which keeps the default visible in the selector that
sets it.

One exception, learned by breaking it: a Latin block does **not** get
`align-right`. All fourteen in that post carry it, and all fourteen are
English bibliography entries; honouring it set a numbered reference list
flush right and ragged down the left, a state the site had never been in.
An English line inside an Urdu piece is surrounded by right-set text, so
`right` is the context leaking into the block rather than a decision
about it. Centre and justify are still honoured — `References:` beside
`(مصادر و مراجع )` was genuinely not being centred. The flush group in `test/homepage.mjs` measures post bodies for
this reason — it used to exempt them whole, and all three faults lived in
that exemption.

### A kind is shown in the language the record reads in

**A kind is shown in the language the record reads in.** Every `kind` in
`content.js` is written in Urdu, because Urdu is what the library is
catalogued in — so an English essay wore `مضمون` on its row, on its page,
on its share card, and the caption dropped the label rather than
translate it. `site.recordKind` turns it round through `KIND_IN_ENGLISH`
in `common.js`, a small closed table rather than a second field on every
entry; an unmapped kind falls through as itself, which is the right way
to fail. It carries the fatwa default (`فتویٰ` / `Fatwa`) too, so the
row, the page and the card cannot disagree about what an untitled ruling
is called — they each used to keep their own copy of that fallback and
one of them was missing it. `site.kindMarkup` writes the element, and
picks the font, `lang`, `dir` and the `urdu`/`latin` class off the script
the word actually came out in. Translations are renderings, not the
author's own English: change them in that one table.

### How a description is written, and it is not how a summary is written

**How a description is written, and it is not how a summary is written.**
The author asked for this in as many words — *they should not seem
typical AI words and style; humanize texts in a proper flow and manner
every time* — and he was right about the ones that were there. Prefer
**his own words** wherever he has written any: he had already posted a
caption for the vegetarianism fatwa, *"Can a Muslim give up meat
permanently? Short answer: it depends on why"*, and it was better than
the paragraph that had replaced it. Ask for the caption before writing
a description.

The tells, every one of them taken out of this repository rather than
from a list:

- **A prefix that explains the record to whoever maintains the site.**
  Three Urdu posts opened with *"The Urdu version: …"*. A reader meeting
  that in a search result or a WhatsApp preview learns nothing; it was a
  note to self, published.
- **Em-dash asides, stacked.** *"…shapes them — and Imām al-Ghazālī's
  five aims of the Sharīʿah are the measure for anyone who builds it:
  does this protect faith, life, mind, family and wealth, or damage
  them?"* Three clauses and a rhetorical question in one breath. Two
  plain sentences say it.
- **The "N things drawn from X" formula**, and the trailing three-item
  list that always follows it: *"Eight principles of employment drawn
  from … — judging character before hiring, deciding on evidence, and
  the employer's own duty of clear terms and gentle treatment."*
- **A semicolon catalogue.** The first version of the vegetarianism
  description put all four rulings, the animal-welfare section, the
  qurbānī section and the endorsements into one sentence. That is a
  table of contents, not a description.
- **Padding for the sake of a search engine.** A short true sentence
  outranks a long complete one.

What to do instead: short sentences, a full stop where a dash was
reached for, a colon only where a list is genuinely the point, and the
concrete thing named — the sūrah and the verse, the two qualities, the
one question the piece answers. The older descriptions in `content.js`
are the model, not the newer ones: *"Establishes the weight of a ṣāʿ in
modern units from Fatāwā Raḍawiyya, working through the tola and bhar to
a figure in grams"* says exactly what the booklet does and reads like a
teacher describing his own work.

Leave the **Urdu** alone unless the change is certain. Most of the Urdu
descriptions carry the author's own phrasing out of the articles
themselves, and a stylistic improvement made in a language you cannot
hear is a risk taken with somebody else's voice. Rewrite the English,
say plainly which Urdu was left as it stood, and let him point at any he
wants changed.

### A description shown to a reader follows the piece, not the site

**A description shown to a reader follows the piece, not the site.**
`og:description` in `buildPost` and `buildWork`, and `shareCaption` in
`common.js`, all take `descriptionUr` first for an Urdu or Arabic record
and `description` first otherwise. An Urdu article carried an English
sentence under its Urdu title for months because the meta tags read
`record.description` and nothing else.

### A passage is set in the face its own words want, and for years the record chose instead

**A passage is set in the face its own words want, and for years the
record chose instead.** `proseMarkup`'s comment said it already — *"a
hint, not an instruction — the text itself decides"* — and the text
decided only the **direction**. The `language` hint still picked the
*face*, and the four Arabic-language works carry **Urdu** descriptions:
`bay-al-hayawan`, `bustan-bani-amir`, `al-ithaf-fazail-tawaf`,
`sai-ul-ifham`. So `descriptionUr` on each came out `class="arabic"
lang="ar"` — Amiri at **29px** where Mehr Nastaliq at **19** was wanted,
and Amiri is served, so that is what a reader saw. Reported from a
screenshot of the library row.

The same sentence was already right on the work's own page, because
`buildWork` passes `'ur'` by hand while `proseBlock` passed the record's
language. One sentence, two faces, depending on which page you read it
on — and the two pages share `proseMarkup`, which is where it is fixed
now, so a builder cannot be taught it and a renderer left behind.

### scriptOf lives in common.js now, and that is the actual repair

**`scriptOf` lives in `common.js` now, and that is the actual repair.**
Telling Urdu from Arabic needs the letters Urdu added, and that function
was in `admin.js` alone — so the site's own renderers had *no way* to ask
a passage what it was, and had to ask the record. `common.js` could only
answer Arabic-script-or-Latin, which settles direction and nothing else.
`admin.js` keeps the name as an alias; a second copy is the drift this
repository has paid for twice.

The hint is still consulted, and must be: a line of ا, د and و belongs to
both alphabets, and nothing but the record can say which. So a genuinely
Arabic description on an Arabic work still gets Naskh — it is the words
that are asked, not the field's name.

`lang` is written from the same answer as the class. They were both from
the hint, so they could not disagree; the moment one was derived they
could, and a paragraph telling a screen reader one language and a
typeface another is a worse fault than the one being fixed.

The guard reads the **rendered** text, not `content.js`: a block counts as
Urdu when it holds more of the letters Urdu added than the ones Arabic
uses in their place. So it covers records added later and cannot be
satisfied by a field being spelt right. With the fault restored it names
all four and the count it reports does not move, which is what says the
selector still found everything.

### Mehr has no em-dash, and the patch was measured, looked at and not shipped

**Mehr has no em-dash, and the patch was measured, looked at and not
shipped.** Reading its cmap: 211 glyphs, and neither `—` (U+2014) nor `–`
(U+2013). **73** of them sit inside Urdu text across `content.js`, the
posts and the works, every one drawn by whatever serif the device has —
the same shape as the superscript digits, which got a 1.4KB patch for
twelve characters.

A two-glyph subset of Aslam is 752 bytes and would have slotted in behind
Mehr the way `Ayn and hamza` sits behind Gentium. It is not here, because
rendering the same Urdu line with and without it at 19px and **looking**
shows no difference worth a file: a dash is a horizontal bar in every
serif, where a missing `ḥ` is a different letterform mid-word. The
measurement and the eye disagreed and the eye won, which is the same
lesson as `pretty` beating `balance` on paper and losing on screen — in
the direction that saves a font file rather than spending one.

### That paragraph was right about the shape and wrong about the cost, and the dash is patched now

**That paragraph was right about the shape and wrong about the cost, and
the dash is patched now.** It asked which face drew the dash and never
asked what fetching that face cost. Mehr holds neither mark, so both fall
to **Noto Nastaliq Urdu**, which is in `--font-urdu` as the last resort —
and the browser really pulls its **20,492-byte** subset to draw a short
bar. Counted off the wire: fetched on the homepage, the author page, the
fatāwā page and `choice-of-words`. That is precisely the
"20KB-over-the-wire-for-two-characters" the `Urdu guillemets` rule was
added to stop, in the one character its range does not cover. 223
em-dashes across the repository, 64 in `content.js`.

`Urdu dashes` is **980 bytes**, and the eye still decides which face it is
cut from. Three were drawn in a real bio line at 19px and looked at,
because what settles this is the side bearing and no stack states one:

```
 Aslam      908 B   advance 1.000em, side bearing 0.000em
 Noto Sans  948 B   advance 1.000em, side bearing 0.040em
 Gentium  4,580 B   advance 0.778em, side bearing 0.028em
```

### Aslam is the face the paragraph above had costed, and it is the wrong one

**Aslam is the face the paragraph above had costed, and it is the wrong
one**: a side bearing of exactly zero puts its bar against the glyphs on
both sides, reading *tighter* than the Noto Nastaliq it replaces. Noto
Sans has air on both sides and reads best; Gentium is close and five
times the bytes, its em-dash dragging extra tables along.

### A file of its own rather than more code points on a face already here, and that was forced by measurement

**A file of its own rather than more code points on a face already here,
and that was forced by measurement.** Sharing was the elegant answer and
does not survive the wire: **Aslam is not fetched on the author page**,
and `latin-in-urdu` is not fetched on the homepage, the fatāwā page or
`choice-of-words`. No already-present file is on all four, so sharing
would have traded Noto's 20KB for a **53KB** Aslam fetch on the page
carrying the most dashes on the site. The one-fetch trick the guillemets
play is not available here.

Jameel holds both dashes itself, so on a page where it has landed this is
never reached. What it serves is the Mehr pages — the catalogue, which
this file says stays on Mehr deliberately — and the swap window on every
Jameel page.

### And DM Sans holds ↑ and ↓ and does not hold ← or →

**And DM Sans holds ↑ and ↓ and does not hold ← or →.** Two of the four,
which is the sort of thing only a cmap read tells you, and the fifth time
this repository has paid for *a font stack is a claim worth measuring*.
Every arrow on the site is in the chrome and therefore DM Sans's to draw
— `Browse the works →`, `Read →`, `← All works`, `All of <category> →` —
so **71 `→` and 33 `←`** were drawn by whatever sans the device had: 122
glyphs of the container's Inter, measured with
`getPlatformFontsForNode`. A fallback does not carry DM Sans's weight
with it, so what a reader sees is a thin pale arrow beside heavy bold
letters; rendered side by side at the real 14px and 15px, the `↓` DM Sans
*does* hold is plainly heavier than the `→` it does not.

`latin-marks-sans` could not simply be extended: **Noto Sans, which it is
cut from, has no arrows either.** Four candidates with both at a weight
axis were cut and drawn beside DM Sans — Figtree, IBM Plex Sans, Source
Sans 3, Work Sans. Figtree and Work Sans are indistinguishable there and
Figtree is half the bytes; both are geometric, which is what DM Sans is.
`Arrow marks sans` is 788 and 792 bytes.

Named **after** DM Sans in `--font-ui`, which is safe here and is *not*
the superscript-digits case: that patch had to come first because Gentium
holds four of the ten digits and would have won them on source order. DM
Sans holds neither arrow, so there is nothing to lose the race to.
`.category-arrow`'s `›` is still deliberately untouched — a `<button>`
does not inherit `font-family`, which this file already records as
intentional.

### .text-link was handing Urdu to DM Sans, and the fix was already in the file for its sibling

**`.text-link` was handing Urdu to DM Sans, and the fix was already in
the file for its sibling.** `.urdu` and `.text-link` are both `(0,1,0)`
and `.text-link` is declared later, so it won the family and the
اردو میں پڑھیے link — the only Urdu on five English pages — computed
`"DM Sans", "Latin marks sans", system-ui` with **no Urdu face in it at
all**. DM Sans has no Arabic script, so the device drew it: 12 glyphs of
a system **Naskh**, 88×26px where Mehr gives 62×33, on a site whose one
emphatic rule is that Urdu is Nastaliq. Looked at, not just measured —
the live link is flat Naskh beside the cascading Nastaliq it should be.

The take-it-back rule at `.document-link.urdu` has existed since the day
that rule was written and `.text-link` was simply never added to it —
`Ayn and hamza` named in one stack and not the other, exactly. It is
named there now beside its sibling rather than in a rule of its own, so
the two cannot part again. No size is lost: every such link sits inside
`.post-alt`/`.work-alt`, whose own 17px is declared later and wins that
block's 15px on source order.

`.button.urdu` was already in that block and was never broken; the fault
was specific to the one pair. **The faces sweep had never looked at
either** — its page list held no work with Urdu file labels, so six
`.button.urdu` controls went unmeasured for as long as the sweep has
existed. Widen the page list before trusting a sweep's silence.

### axe-core and Lighthouse were run over the live site and found almost nothing, which is worth recording as plainly as the faults

**axe-core and Lighthouse were run over the live site and found almost
nothing, which is worth recording as plainly as the faults.** axe 4.10.2
(WCAG 2.0/2.1 A+AA plus best-practice) over eight templates at two widths
with every `<details>` forced open: **one** violation. Lighthouse 12 on
four pages: accessibility 100/100/100/98, best practices 100, SEO 100.

That one violation was heading order, and it is **not** geometry, which
is why nothing in the suite had anything to say. `/fatawa/` ran `h1` then
nine `h3` cards with no `h2`; two posts put sub-headings before their
first heading. The homepage is deliberately not in that list — the same
card sits under `<h2>Islamic rulings</h2>` there, so `h3` is right on
that page and wrong where the same words are the `<h1>`. `.ruling h2` is
named beside `.ruling h3` for the reason `.intro h1` is named beside
`.intro h2`: a heading must not change size because its level did.

For the two posts the level change does move something, and it was looked
at rather than assumed: an Urdu `h3` is 17px Aslam at 390px and an `h2`
is 20px in the same face, so nine section headings on the stocks article
and one on `hunar-nahin-amanat` grew 3px. They read as headings now
rather than as slightly larger body text, which is what the author chose
the control for.

### A proofreading fault is not geometry either, and the suite could not see one

**A proofreading fault is not geometry either, and the suite could not
see one.** 1,382 blocks of rendered text were read off all 38 pages. An
unclosed straight quotation mark that opened and never shut; eight
straight apostrophes among 29 typographic ones, with one page using both
forms; a post title carrying a question mark inside quotation marks for a
statement, baked into its tab title, `og:title`, JSON-LD, share card and
the *More in* list on four other posts; `قران` for `قرآن`; `Sūrat` and
`Sūrah` for the same sūrah in one post; `al-Nasafi` beside `al-Qurṭubī`
and `al-Rāzī`; `hadith` bare in a sentence that also says `Ṣaḥīḥ
al-Bukhārī`; 10 double spaces and 27 spaces before an Urdu `،` or `۔`.
And one post numbered its references `[1]`–`[7]` where the rest of the
site uses superscripts — **a repository that carries a font subset built
to draw all ten of those digits**.

That post's reference entries also carried **no `.footnote` class at
all**, so all seven rendered at 17px, the body's own size. The guard that
exists for this reads `.footnote`, so it had nothing to measure — "a
guard that inspects only what is marked cannot see what is not" — and
`unmarkedReferences` in `admin.js` missed them because it only knows
superscript numerals, not `[n]`.

*the words are set as this library sets words* in `test/homepage.mjs` is
the mirror. It reads the committed source rather than the page, so it
covers `content.js`, where a description lives before any page is
generated from it.

### Three things it had to learn, each from its own first run

**Three things it had to learn, each from its own first run.** Block
comments in `content.js` document the format and are full of English
contractions and example keys in straight quotes; eight of those were
reported as faults, so a comment is not prose and is stripped. A `"` is
the **delimiter** of a JS string and of every JSON-LD value, so the
character is structural there and prose only inside it — that check reads
string contents for `.js` and drops `<script>` bodies for `.html`, and
those bodies must come off the **raw** html before the tags do, or
`prose()` has already erased the `<script>` and the JSON-LD survives
whole. The apostrophe check deliberately keeps looking inside those
bodies, and that is not an inconsistency: **seven straight apostrophes
were still sitting in `og:description` and JSON-LD after `content.js` had
been corrected**, which is what a crawler and a share sheet read.

### The search index is generated from a post's own words, so correcting a post leaves it disagreeing

**The search index is generated from a post's own words, so correcting a
post leaves it disagreeing.** `window.siteContent.searchIndex` still held
every pre-fix form — the straight quote, the `[n]` markers, `Sūrat`,
`al-Nasafi`, `قران`. *the content.js it writes is the content.js in the
branch* in `test/editor.mjs` is what caught the last of it, and caught a
real mistake of mine inside the correction: the index joins blocks with a
space, and replacing `' [1]'` with `'¹'` ate that join on all seven list
entries — `Sources¹` where the editor writes `Sources ¹`. The in-text
markers correctly have no space, so the two cases are not
distinguishable by pattern and the generator is the only authority.
**When a hand-edit touches a generated region, the generator decides, not
the pattern.**

### One claim from this round was withdrawn after checking the sources

**One claim from this round was withdrawn after checking the sources.**
Footnote `²` looked like it was doing two jobs — a hadith source and
al-Qurṭubī on ijārah. Reading the list says `²` **is** al-Qurṭubī
(تفسير القرطبي) and `³` is al-Ḥākim; the citation was right and the
reading was wrong. `⁴` twice is one source, Sharḥ al-Shifā, for two
statements about the same thing. Seven footnotes, nine markers, nothing
to fix.

### Lighthouse's own performance number is the one thing from this audit to ignore

**Lighthouse's own performance number is the one thing from this audit to
ignore**, and it is written up under the Jameel table above: 55 with an
FCP of 37.4s on a post page, against 1.6s measured with the network
really throttled. A simulated-throttling artefact that folds the 6.5MB
font into the critical path.

### With each fault put back, one at a time:

**With each fault put back, one at a time:** `.text-link` **4** (naming
`drawn by FreeSerif + DM Sans 9pt`), the arrows **1** (`drawn by Inter`),
the dashes **2** (`drawn by Noto Nastaliq Urdu + Mehr Nastaliq Web` — the
20KB fetch named in the failure), the fatāwā cards back to `h3` **1**,
`.ruling h2` deleted **1**, and four text faults one of each kind **4**.
The suites are 441 and 224.

### Urdu in a left-reading column

**Urdu in a left-reading column.** This one rule has been broken eight
times, so it is stated once here rather than told as eight stories.

`.urdu` carries `text-align: right` *and* a font size. An Urdu element
also carries `dir="rtl"`, which turns even an inherited `text-align:
start` into **right** — so a line of Urdu inside a left-reading column
goes to the far edge of its own box with no rule saying so anywhere.
The four consequences:

- Never put `.urdu` on something that has a size or an alignment of its
  own; it brings both.
- Anything Urdu in a left-reading column needs `align-left`, even where
  nothing sets alignment at all. That is what hid in the hero: its Urdu
  line began 234px in while the eyebrow, the headline and the paragraph
  above it all began at the column edge. A label typed by hand into
  `index.html` is the same case and does not get it for free — three of
  them went years without it, up to 1180px from the words they named.
- **A paragraph needs `own-edge` beside it, and `align-left` alone is
  wrong for one.** `align-left` pins every line at the left, which means
  every line *begins* — on the right, where the script begins — in a
  different place. That is a paragraph set ragged-left, and it is what
  the Zakat app's description was doing: `[192→808], [192→828],
  [192→678]`. `.own-edge.urdu` shrinks the box to its own longest line
  (`fit-content`) and sets the words right inside it, so the block starts
  at the column edge and the words fall back from it as Urdu should. One
  line renders identically to `align-left`, which is why it is safe to
  write anywhere `align-left` goes on Urdu.

  **A paragraph takes it; a label does not.** It went on ten call sites
  first, and measuring found only three where anything wrapped: the two
  descriptions, `.app-about` and the app's tagline. A kind, a category
  name and a record's title are drawn short by construction and have
  never taken a second line, so there `align-left` alone is the whole
  answer and `own-edge` is a `width: fit-content` nobody asked for.
  Author-typed running text — the hero's Urdu line, the app's call to
  action — keeps it, because those can grow.

  Decide per **string**, not per record. A panel holds an Urdu
  description and an English one; `.own-edge` is scoped to
  `.urdu`/`.arabic` and cannot match Latin, so writing it on the English
  half put a class with no rule behind it on fourteen paragraphs.
  `prose()` in `script.js` and the `.app-about` loop in `admin.js` both
  ask `site.direction` of the string they are about to write.

  Where it is written it is written **beside** `align-left`, never
  instead: `.own-edge.urdu` (0,2,0) outbids `.align-left` (0,1,0) only
  when the content really is Urdu. `.align-left` itself could not simply
  be redefined — the writing box authors it onto a post's blocks as the
  author's own choice, and that must stand.
- Do not set `text-align: right` on an Urdu selector "for safety". It
  buys nothing — the direction already does it — and it outranks
  `align-left`, which is how the two descriptions in an open library row
  ended up at opposite edges of one panel.

Two limits on all of the above. **Urdu among Urdu keeps its own edge** —
a block of Urdu surrounded by Urdu is right-set because that is how the
script sets; it is only when the two scripts stack in one column that
they have an edge to share. And **a box shrunk to its own longest line
is *placed*, not aligned**: a work's page does this deliberately,
`fit-content` plus `margin-inline-start: auto`, so the box ends at the
page's margin while a long run of English still reads from its own left
— easier to read than it is tidy. Section 11 of `styles.css`.

Two groups in `test/homepage.mjs` hold it. *Urdu stacked against
english* measures 89 pairs across four pages at two widths — where each
block **starts**, and it found two of these faults itself. *Urdu sets
flush on the edge it reads from* measures 64 multi-line blocks and asks
whether the lines **inside** one block begin together. The first passed
the Zakat page while it read badly, which is why there are two.

### Urdu and Arabic are never tracked, and an outside design skill is what made it a guard

**Urdu and Arabic are never tracked, and an outside design skill is what
made it a guard.** In December 2026 the rules of Unslop — a third-party
design-audit skill, read as text and not installed — were run over the
site. It found almost nothing: no emoji, no glow, no looping motion, no
hype, a hero that is a split and not a centred stack. Its one rule that
this site could break and had not been tested for is in its RTL notes:
Arabic-script text takes **no letter-spacing**, because tracking pulls the
joined letters of a word apart. The site's Latin labels are uppercase and
tracked (ten selectors), so the fault is one new class away — a label that
can hold an Urdu word. Only the search list's meta line was guarded.

Measured in a browser over nine pages at 390 and 1280: **858** runs of
Arabic script, none tracked, none italic. The probe was proved by putting
the fault back (`.urdu` given 0.1em): it flagged 762. `test/homepage.mjs`
now reads every text run on those pages — not every element marked as
Urdu, which is the guard that cannot see what is not marked — and with the
fault in, exactly one assertion goes red and names the labels.

**What did not carry over, measured and dropped:** its advice to give
numerals tabular figures. DM Sans as Google serves it carries no `tnum`
feature at all (only calt, ccmp, dnom, frac, liga, locl, numr), and
`font-variant-numeric` and `font-feature-settings` both measured the same
widths for 1111 and 8888. A rule that does nothing is a statement the page
does not keep. It would need DM Sans self-hosted with its full feature
set, which is a bigger decision than the benefit.

Its other findings were decisions, not slop: 63% of spacing values off a
4px grid (the rhythm is tuned to Nastaliq leading), the gold corner light
in the hero (the ornament's own), a gold italic in the headline.

## The name in calligraphy is a path in the page, filled with the site's gold
A set of SVGs of the name arrived (two styles, black/gold/white): `files/images/calligraphy/`. The old picture was a
navy PNG with a white outline, which showed as a halo on the night ground. Style 1 replaces it — the proportions the
old picture had — drawn INLINE (`bioCalligraphy` in admin.js writes it into the homepage and the author page) with
`fill="currentColor"` and `color: var(--gold)`, so it is the ink gold by day and by night and sharp at any size.
Not `<img src=….svg>` (it cannot take the page's colour) and not a CSS mask (refused from file://, and a refused mask
draws nothing). Its coordinates are as drawn: rounding them to a tenth merged neighbouring numbers ("2.3" then ".95"
became "2.31") and the drawing came out as two dots — the measured box was right and the page was empty. Looked at.

### A mushaf face for Quranic text: DigitalKhatt <dk-text>, on trial

December 2026, on branch `claude/digitalkhatt-trial`, one post
(`qawi-aur-ameen`). DigitalKhatt's `<dk-text>` draws Uthmani text in the
New Madina face with real kashida justification, on a canvas, from
WebAssembly. Vendored whole in `files/vendor/digitalkhatt/` (MIT + OFL,
0.1.0-beta.1): about 3.1 MB on disk, about 1.1 MB over the wire,
fetched only by a page that has a `<dk-text>`, by four lines in common.js.
Drawn in about 1.1 s on a fast connection.

What it took, and each one is a decision someone may want to undo:
- The page builder drops any tag it does not know, so the post markup
  gained a mark: `Q` in admin.js's INLINE table, written as
  `<dk-text lang="ar" dir="rtl">` and read back from it.
- The policy every page carries forbade WebAssembly: `'wasm-unsafe-eval'`
  was added to `script-src` everywhere. It allows WebAssembly to compile
  and nothing else; JavaScript eval is still refused.
- The component writes an inline `<style>` into its shadow root, which
  `style-src 'self'` refuses. Rather than allow inline style site-wide,
  the vendored `core/text-component.js` was patched to adopt a
  constructed stylesheet, which the policy does not govern. A new
  version of the package has to carry that patch again.
- The text must be in the ENCODING the face was built for, not only the
  rasm. The first try used alquran.cloud's quran-uthmani (Tanzil): it
  writes a waqf mark as its own word, ` ۖ ` with a space each side, and
  the face drew that ۖ on top of the ḍamma of ٱسْتَـْٔجِرْهُ. The author
  saw it at once. DigitalKhatt's own Madina text (its repository,
  apps/site-angular/.../quranotf/pages.component.ts.html) differs from
  Tanzil in encoding only, no letter or vowel: the waqf mark joined to
  its word (`ٱسْتَـْٔجِرْهُۖ`), ي not ى in ٱلْقَوِيُّ, and hamza before
  sukūn, shadda before ḍamma. Copied from there, the mark stacks cleanly.
  So an ayah for <dk-text> comes from DigitalKhatt's text, compared
  letter by letter against a fetched Uthmani text, never retyped.

The three cases: with no JavaScript, on a file:// page, or if the
download fails, the element is plain Arabic in the page's Amiri, which
holds the Uthmani marks; nothing is hidden while it loads. Words drawn
on the canvas cannot be selected; the text stays in the DOM for a screen
reader.
