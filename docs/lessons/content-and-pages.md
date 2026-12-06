# Lessons: Content, records and pages

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds content.js and the records in it, ids, the generated pages for works, posts and apps, translation pairs (alsoIn) and seeAlso, and documents that carry their own design.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### One source of truth

**One source of truth.** All content lives in `content.js`. Never hardcode a work
into `index.html` — an earlier version did, and a work went missing because the
two lists drifted.

### IDs are permanent

**IDs are permanent.** Each work and fatwa has an explicit `id` and its own
page, `works/<id>.html`. Links get shared with students. Never regenerate IDs
from array position, and never rename an existing one.

### Missing files are a normal state

**Missing files are a normal state.** A work with no `files` array renders as
"Not published here yet". Do not delete such entries or invent placeholder URLs.

### Escape user content

**Escape user content.** All strings from `content.js` go through
`site.escapeHtml` before reaching `innerHTML`.


---

### The homepage's words live in content.js, and index.html is a rendering of them

**The homepage's words live in `content.js`, and `index.html` is a
rendering of them.** The hero, the author's introduction and the whole
collapsible bio, the header links, the contact lines and the footer
credit are `hero`, `about`, `nav`, `contact` and `footer` in `content.js`.
`index.html` carries them between marker comments — `<!-- editor:about -->`
and its closing half — and a publish replaces what is between each pair
and touches nothing else in the file. Editing between the markers by hand
is editing a generated file: the next publish overwrites it.

Drawing them with a script at load is the wrong answer: the introduction
is the most-read prose about the author on the site, and a crawler, a
WhatsApp preview and a reader with JavaScript off never run one. The
library can afford to be JS-rendered because `sitemap.xml` and every
work's own page carry it; the introduction has no such second copy.

`buildIndex` in `admin.js` does the splice, and it is all-or-nothing: a
missing marker writes **no** region and stops the publish with a sentence
naming it. `index.html` is the front door; a half-generated one is worse
than an unchanged one. The editor reads the committed page back over
http, so this needs the editor opened over http, not from the file system.

None of these strings says which script it is in. `langAttrs` asks
`scriptOf` — the same function the writing box asks of a typed line — and
writes `lang` and `dir` itself. It never writes a **class**: `.urdu`
brings a font size and `text-align: right` along with the font, and the
hero's Urdu line has a size of its own and no alignment of its own, so
the class would send it to the far edge of its column. Which classes an
element wears is written out element by element in the builders.

### A post is a page, not a download

**A post is a page, not a download.** Entries in the `posts` category carry
`page` and `date` instead of `files`, and their words live in the HTML file, not
in `content.js`. `admin.html` writes that file; editing one needs the editor
opened over http so it can read the page back.

### A work or a fatwa also has its own page

**A work or a fatwa also has its own page.** `works/<id>.html`, written by
`buildWork` in `admin.js` and regenerated in full on every publish — nothing
about one lives anywhere but `content.js`, so there is no "has it changed"
question the way there is for a post's free-text body. This exists because a
crawler — WhatsApp, Facebook, Telegram — reads only the file it fetches and
never runs its script; before this, every work and fatwa shared the same
generic preview, whichever one the link actually named, because the real
title and description were filled in by `work.js` after the page had already
loaded. `work.html?work=<id>` still answers an old link — it redirects to the
real page when one exists, and renders the record itself, exactly as it used
to, when a record has been added straight into `content.js` and not yet
published through the editor. Relative file paths inside a work page climb
back out with `../`, since the page now lives one folder down; an offsite
link (Google Drive) is left alone. See `site.isOffsite`.

### An app is a record with an app block, and its page is built from fields

**An app is a record with an `app` block, and its page is built from
fields.** `apps/<id>.html`, written by `buildApp` and regenerated in full
on every publish the way a work's page is — there is no writing to read
back, so nothing to lose. `isApp` is what tells it from a post, and it is
checked first everywhere `isPost` is: an app has a `page` too, and
without that order it would be handed the writing box, blocked by
`problems()` for having no writing in it, and given a `BlogPosting` in
its structured data. It is a `SoftwareApplication`, because it is
something you open rather than something you read.

Everything else reaches it untold — the sitemap line, the share card, the
category pill, the search — because they all walk the library and an app
is in it. Two things did need telling: **Print** is mounted on
`record.page && !record.app` (an app page prints a stub with a button
that does nothing on paper, the same argument a work's page makes), and
the Worker's `WRITABLE` needs `apps/…`, which is a hand deploy.

### An app is opened, so its row opens it, and its page says who stands behind it

**An app is opened, so its row opens it, and its page says who stands
behind it.** `recordMeta` answers "Opens in a browser" for a record with
an `app` block and names no language — this one has two, and calling it
English because the title is in English describes nothing a reader would
get. `workMarkup` puts **Open the app** first, straight to
`record.app.url` and offsite, with **About this app** beside it: the
request was for a direct link *as well*, not instead.

`presentedBy`, `preparedBy` and `verifiedBy[]` on the `app` block become
the پیشکش / تیار کردہ / تصدیق panel at the foot of the page. The تصدیق is
the part that matters: a zakāt calculator two muftis have checked is a
different thing from one nobody has, and a page that does not say which
leaves a reader to guess. Fields, not a sentence somebody remembers to
type. The labels are Urdu words so they are set in Urdu — `.bio-facts dt`
had to learn the same thing, where نام and کنیت were being set in the
Latin UI face at 12px with 0.08em of tracking, which pulls joined letters
apart. Who built it is said once: the *Built by* cell in the facts row is
written only when `preparedBy` is absent.

### The same piece in two languages is two records joined by alsoIn

**The same piece in two languages is two records joined by `alsoIn`.**
Each is a page to be read, so each has its own id and its own file — and
nothing joined them, which meant a reader arriving on one from a
forwarded link could not learn the other existed. The field names the
other record's id; `relatedOf` resolves it and a page is never written
from an id naming nothing.

### It is not only for posts, and three things said otherwise

**It is not only for posts, and three things said otherwise.** The
vegetarianism ruling is an English page and an Urdu one now — one record
carrying both PDFs meant a reader in either language scrolled past the
half they could not read, and the page printed its description twice to
serve both. Making that pair work took undoing three assumptions, none of
which was about `alsoIn` itself:

- `twinOf` would not resolve a target without a `page`. See above.
- `buildWork` wrote no cross-language line and no `hreflang` at all.
  `buildPost` had both; a work simply had never been asked for them.
- the **Also in** menu was inside the editor's `isPost` branch, so a
  fatwa could not be given the field even by hand.

The visible line and the `hreflang` trio are **one helper each**, called
by both builders, rather than the same markup typed into both — this file
already records what that costs, in the standfirst that was patched in
one builder and left in the other while the test went green.

### The href is '../' + ownPage, and the bare filename it replaced was a latent undefined

**The href is `'../' + ownPage`, and the bare filename it replaced was a
latent `undefined`.** `buildPost` took the twin's filename off
`twin.record.page` with `split('/').pop()`. That resolves only while both
ends sit in the same folder, and a fatwa has no `page` — so the moment
the pair was not two posts it wrote `href="undefined"`. Both a post and a
work sit one folder down, so `../` + `ownPage` is right from either.

The guard **clicks the link** rather than reading the href, and that is
the point: restoring the old form writes `href="undefined"`, and the test
reports landing on `/works/undefined`. A string assertion would have had
to know to look for the word *undefined* to catch it.

`buildPost` writes two things from it: the visible line under the date,
and `<link rel="alternate" hreflang>` for both sides plus `x-default`,
which is the half a crawler reads to see one piece rather than two
unrelated pages.

### x-default is the English page, on both sides

**`x-default` is the English page, on both sides.** It answers one
question — where a reader whose language is neither should land — so the
two halves have to give the same answer, and for as long as pairing has
existed they did not: each named *itself*, which is two pages each
claiming to be the one fallback for the same piece. English is the
author's call, being the wider-reach of the two. For a pair with no
English side, which this library has not got yet, the helper sorts the
two ids and takes the first: arbitrary about which page wins, exact about
the thing that matters, which is that both sides compute the same answer.
Naming "the page being written" there would put the fault straight back.

The guard walks **every pair in `content.js`**, not the one that happened
to prompt it — the fault was never about fatāwā, it was in the helper
both builders call, and it had been shipping on five post pairs for
months. Restoring the old line fails all five. The visible line is written **in the language it goes
to** — whoever wants it reads that language, so offering it in the one
they are already reading helps nobody. That is not the "a kind is shown
in the language the record reads in" case: a kind describes this piece,
this describes the other one. And an Urdu link on an English page takes
`align-left`, the trap above in one more place.

The **Also in** menu writes the field on *both* records and clears both,
because a one-sided pairing is the failure that matters — the reader
crosses over and the far page offers no way back. `problems()` catches
the hand-edited cases: an id naming nothing, a mate that does not point
back, and a pairing between two records in the same language.

### seeAlso points one way, and that is the difference from alsoIn

**`seeAlso` points one way, and that is the difference from `alsoIn`.**
A chart summarising a ruling names the ruling; the ruling does not name
the chart back, because it already carries the chart's own sheets in its
gallery — the far side offers the thing itself rather than a link to it,
and a return link would only send the reader where they came from. That
is why this one has no two-sided write and no "does it point back" check.
`alsoIn` needs both because two translations each hold half a piece.

Both it and `alsoIn` resolve through `relatedOf`. There were two lookups
until the vegetarianism ruling was split: `twinOf` served `alsoIn` and
insisted the target carry a `page`, on the reasoning — written down here,
and wrong — that *a translation pair is only ever two posts*. A fatwa in
two languages is a translation pair and has no `page`. The requirement
had never been about linkability, since `site.ownPage` gives every record
one; it was about the single shape the field had been used in so far.

`problems()` catches the two states a hand-edited `content.js` can reach
— an id naming nothing, and a record naming itself — and both were
proved by writing them in and watching the publish refuse.

### A title quoted as a reference keeps the serif, and .text-link takes it away

**A title quoted as a reference keeps the serif, and `.text-link` takes
it away.** The first version of that line borrowed `.text-link` for its
underline and got DM Sans with it, so the record's own title was drawn in
the UI face while "See also" beside it stayed in Gentium. A title is the
author's words, not chrome: `.more-like li a` sets no `font-family` at
all for exactly that reason, and those two are the only places a title is
quoted rather than set as a heading. They must not disagree, so
`.work-seealso a` carries its own colour and rule and nothing else.


---

### A document with its own design is framed, not given the header

**A document with its own design is framed, not given the header.** The
lesson notes on al-ḥujaj al-fāsida are one self-contained file: their own
Nastaliq, their own print layout, 9.8 MB of it. Opened from "Read online"
they showed none of the site's header or navigation, and a reader had no
way back. Linking `styles.css` into them would have given the header and
restyled the notes with it — the site's `p`, `table` and `body` rules
outrank nothing in the notes but reach everything they do not set.

So the address students already had became a site page — the real header,
from the real stylesheet, following the theme — with the notes in a frame
filling the rest of one screen. The notes moved beside it to
`hujaj-e-fasida-notes.html`, unchanged but for their own PDF link, which
now targets the whole tab: where a browser ignores `download` inside a
frame, the PDF would otherwise open in the frame and trap the reader
there. No script measures the frame, so it holds with JavaScript off. On
paper the frame would print as one clipped screen, so the print view hides
it and names the PDF instead — a control that fails must say so.

That had one consequence elsewhere. `fileLinks` offered every local file a
Download, and the Download of a framing page hands over a page whose frame
points back at the site — an empty box once it is opened anywhere else. A
web page is read, not saved: an `.html` file now gets the reading link
alone, as an offsite one always has.

### A PDF's weight was its fonts, and the fonts can be cut without touching a word

**A PDF's weight was its fonts, and the fonts can be cut without touching a
word.** In December 2026 the library's 30 PDFs came to 135 MB, and in every
large one 92–98% of the file was embedded fonts: Word had put nearly the
whole of Jameel Noori Nastaleeq (6 to 8 MB a copy, sometimes twice) or
Payami Nastaleeq into a 7-page fatwa. Moving the files off GitHub was
considered first and set aside: the site used 16% of GitHub Pages' 1 GB,
GitHub Releases serve a PDF as a forced download so "Read online" would
stop working, and Pages does not serve Git LFS at all.

Ghostscript, the usual tool, was tried and REFUSED by its own checks: it
rebuilds fonts, and in rebuilding them lost the map from glyph to letter.
The pages looked identical, and copying the Urdu gave the wrong letters
and stray Telugu; in English every "fl" became "n". A PDF that looks right
and quotes wrong is worse than a heavy one.

`tools/slim-pdf.py` cuts only the font program, to the glyphs each page
draws, keeping every glyph's number, and never touches the map copy and
search read — so the text cannot change. It took three faults, each caught
by the checks rather than by reading, to get right: a font program Word
shares with a plain TrueType entry for Latin text (its letters became
empty boxes), the font being saved and restored around a passage with
q/Q (whole words vanished), and `/Length1` left stating the old size.

Its checks are the lesson as much as the method. Identical text and page
count are exact. For what is drawn, a pixel difference could not tell a
lost word from a change in edge smoothing — re-subsetting rebuilds a
font's hinting, and Poppler, which applies hinting, shows hundreds of
pixels moved on a perfectly intact ﷺ, while Ghostscript, which ignores
it, shows nothing. Ink — the dark pixels on a page — can: a lost word
removes it, smoothing barely moves it. Put back, the version that lost
words changed ink by 1.67% and was refused; the fixed one, 0.07%.

17 of 30 files passed every check and went from 96.0 MB to 16.2 MB. The
other 13 had little to gain, or (one) failed the ink check, and were left
exactly as they were. `tools/check.mjs` now warns — never fails — when a
file is heavier than what it is: a PDF by its largest embedded font and
its size per page, an image by its size per megapixel. The cure for a new
PDF is at export: embed only the characters used.

---

### One file per record: records/ is the source, content.js is built from it

**One file per record: `records/` is the source, `content.js` is built
from it.** (6 December 2026.) The author asked for it plainly: the
library keeps growing, and every fatwa and every article should be its
own file, so that updating one updates only that one, with everything
else organised and mapped. content.js had become 155 KB, and two thirds
of it was not records at all but the full text of every post, appended
as `searchIndex` — loaded by every page in the library, including a
booklet's page that only needed one title.

The design, and why each part is the shape it is:

- **`records/<id>.json`** holds exactly one record's fields, in the order
  `recordFields` (admin.js) lists them. The file name is the id, which is
  permanent and already restricted to `[a-z0-9-]`, so the Worker's
  pattern is that and nothing wider. A publish sends the json of a record
  only when that record's signature moved — the same rule as its page and
  card — so a one-fatwa publish changes one json, its page and its card,
  plus the files built from the whole library.
- **`records/_library.json`** is everything that is not a record: the
  site settings, the header, hero, introduction, contact and footer, the
  categories' own fields, and the order and membership of the library as
  lists of ids. Membership lives in one small place, so a json that no
  record owns cannot come back into the library by being on disk.
- **`content.js` stays**, same global and same shape, so no page changed
  a line. It is generated — by the editor, in the same publish — and says
  so at its top. It no longer carries the posts' words: 155 KB to 53 KB.
- **`search-index.js`** (`window.siteSearchIndex`) is the old
  searchIndex. Nothing loads it by default; the homepage asks for it the
  first time its search box is focused or typed in, as a `<script>` so it
  works from the file system, found beside whichever content.js the page
  loaded. When it arrives every row's `data-search` is rewritten and the
  current query runs again. Until then a search still works on titles,
  descriptions and tags; if it fails, the count line says the search saw
  titles and descriptions only. The fatawa page needs none of this: its
  `data-search` is written into the file by the editor, from the words
  the editor holds (`site.searchText(record, index)`), not from a global.
- **One writer.** The initial records/ were written by
  `node tools/build-pages.mjs --content` — the editor's own code, through
  the Files… dialog — not by a conversion script, and the round trip was
  checked: the new search index equals the old searchIndex, and the new
  content.js equals the old one without it. After a hand edit of
  records/, `build-pages.mjs --from-records` assembles the object in
  Node, serves it to the editor *as* content.js, and the editor writes
  every file.
- **Drift fails the check.** tools/check.mjs fails if any record's json
  differs from content.js field for field (key order included), if
  _library.json's order, categories or words differ, or if
  search-index.js does not run or lacks any post. An orphan json is a
  **warning, not a failure**: a publish cannot delete a file, so failing
  would stop the site going live after every deletion made from a phone,
  and _library.json already keeps the orphan out. Remove it by hand.

What it costs: two copies of every record in the repository (the json
and its entry in content.js), held together only by the check; a Worker
redeploy before the editor can publish (version 2026-12-06.1 — the
editor warns on load against the older one, by design); one more
request, about 100 KB, on the first search; and a reader who searches
the instant the page opens sees body-only matches arrive a moment
later. search-index.js grows with every post, and the Worker refuses any
file over 512 KB — at roughly 6 KB a post that is years away, but it is
the number to watch.
