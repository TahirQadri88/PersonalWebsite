# Lessons: Navigation and search

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds the header, the rail, the search boxes, tap targets, galleries and file links, the sitemap, and the narrow and sideways phone.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### The site has three navigational surfaces, and two of them are new

**The site has three navigational surfaces, and two of them are new.**
`fatawa/index.html` and `author/index.html` are generated whole from
`content.js` on every publish, the way a work's page and an app's page
are — every ruling on one, the `about` block on the other. There is no
writing to read back and therefore no "has this changed" question, which
is why neither is spliced between markers the way `index.html` is.

They exist because the site had **one** surface. Every record already had
a permanent page and a sitemap line; what there was no way to do was ask
for *the fatāwā*, or link a reader to the author's profile on its own.
Both were a scroll down the homepage and nothing else.

Neither page introduces a class of its own, and that is the measure of
whether a new page belongs. `.intro` and `.rulings` are whole sections
carrying their own full-bleed padding, so each page is a `<main>` with
one of them inside it and the design is already right. What did need
saying in CSS: the back link on the dark panel is `--gold-on-dark`
(`--moss` is unreadable there — the two golds exist for this and must
never be collapsed), `.intro h1` beside `.intro h2` and `.bio-heading h2`
beside its `h3`, because the same block is a *section* of the homepage
and the *whole* of its own page, and a heading must not change size for
that reason.

### A page in the sitemap that nothing links to is an orphan

**A page in the sitemap that nothing links to is an orphan.** Both are
linked from the homepage — `author/index.html` from inside the generated
`editor:about` region, `fatawa/index.html` from the hand-written rulings
section. `test/homepage.mjs` asserts both links, because `index.html` is
generated and a builder that quietly stopped writing one would take it
away with nothing to show for it.

### The header is one function now, and nav-echo is not what a generated page wants

**The header is one function now, and `nav-echo` is not what a generated
page wants.** `pageNav` in `admin.js` writes the banner for every
generated page; there were three identical copies of it, which is three
chances for one to go on pointing at the old place the day Author and
Fatawa stopped being anchors.

On the homepage `nav-echo` hides Library and Fatawa on a phone because
the category strip underneath repeats them. No generated page has that
strip, so the class there would hide the one link reachable no other way.
What those pages carry instead is `nav-anchor`, and which two wear it was
**measured, not chosen**: four links need 207px beside a 141px wordmark,
which fits from 390px up and clips by **56px at 320** — so below 390 the
two that stand down are the two that are *anchors on the homepage*, which
the wordmark beside them already links to. Author and Fatawa are pages
that exist nowhere else and stay at every width. A work page used to show
Author and Contact on every phone, so no width loses a link it had. The
guess before measuring was that all four would fit; they do not.

### Two lists name what a publish writes, and a page added to one is missing from the other

**Two lists name what a publish writes, and a page added to one is
missing from the other.** `filesToCommit` is the publish; the `Files…`
dialog builds its own. The landing pages went into the first and not the
second — and `Files…` is the fallback at every address but one, so
wherever there is no Worker the editor handed over everything except the
two new pages. `test/editor.mjs` now reads both landing pages **out of
that dialog** and holds them against the committed files, which is what
makes the divergence fail rather than pass quietly.

### A fatwa was linked through a redirect, and so was every record in the homepage's structured data

**A fatwa was linked through a redirect, and so was every record in the
homepage's structured data.** `script.js` built the fatāwā cards as
`work.html?work=<id>` while every work beside them used `recordHref` —
the fatāwā were simply missed when works gained pages of their own — and
the `CollectionPage` JSON-LD gave that same address as the canonical one
for all twenty-four records, each of which redirects to a page whose own
canonical tag says something else. Both read `site.recordHref` now, and
`test/homepage.mjs` asserts no `work.html?` survives in either place and
that every card points at a file that exists.

### site.proseBlock is in common.js because it has two callers

**`site.proseBlock` is in `common.js` because it has two callers.** The
description pair under a title — which edge each of the two scripts takes
— lived in `script.js` while the homepage was the only place a card was
drawn. The fatāwā page generates the same card into a file. A card on
`/fatawa/` disagreeing with the same card on `/` is exactly the drift
this codebase has already been bitten by once.

### A button says what it will do, and one of them never had

**A button says what it will do, and one of them never had.** The first
link on a file has always opened the document in the browser —
`target="_blank"`, no `download` attribute — and the one beside it has
always saved a copy. Nothing said so. "Urdu PDF" next to "Download" reads
as a *name* beside an *action*, and the guess most readers make is that
both do the same thing. It says **Read Urdu PDF online** now, which is
two offers rather than a label and a verb.

Composed in `fileLinks`, not in `content.js`: `file.label` is data, and
`recordMeta` reads it to derive the language a row announces. Only where
the label is Latin. Six of the labels are Urdu chart names, and there the
whole anchor carries `dir="rtl"` — English words put inside it are laid
out by that direction, so *Read* and *online* would be reordered around
the name instead of reading as a sentence. Those keep the name alone and
carry the sentence in `aria-label`, where it is announced in one script.
A work page's buttons are **baked in by `buildWork`**, so changing this
meant regenerating every page; the homepage's rows call `fileLinks` at
render time and changed on their own. The test read the committed page
and caught exactly that gap.

### And making the label say more broke the row it sits in

**And making the label say more broke the row it sits in.** The change
above lengthened every Latin file label — *Slides — colour print*
became *Read Slides — colour print online* — and `.work-files` is
`grid-template-columns: max-content max-content`, which says neither
column may shrink. So a label too long for the row does not wrap: it
**pushes its Download out of the card**. Reported from a phone with a
screenshot, the word Download sitting against the edge of the screen
outside the cream panel. Measured on the live site: **4 rows escaped at
390px, 12 at 360, the worst by 80px.** `minmax(0, max-content)` on the
first column, with the second left at `max-content` because
`.file-download` is `white-space: nowrap` and *Download* must not break.

### Two guards were green while it was plainly visible, and that is the part worth keeping

**Two guards were green while it was plainly visible, and that is the
part worth keeping.** *a file button says whether it opens or saves*
measured the **words** and nothing measured the **row** — the group that
asked for the longer label had no idea the label had to fit anywhere.
And *nothing pushes the page sideways* measures the **document's**
scroll width; the overflow was inside a card and never widened the page.
A guard named for exactly this fault watched the wrong quantity.

The third reason, and the cheapest to repeat by accident: **every row in
the library is a shut `<details>`.** A guard that does not open them is
measuring nothing — the same lesson as `(none)` from
`getPlatformFontsForNode` meaning *hidden* rather than *fallback*. The
new group opens every row and measures every file link against the card
that holds it at 320, 360, 390 and 480, with the count asserted beside
it.

### The general rule this is the third instance of: when a change makes a string longer, measure the box

**The general rule this is the third instance of: when a change makes a
string longer, measure the box.** `ch`-to-`em` was this. The toolbar's
*One step larger* was this. A label is not a string, it is a thing that
has to fit.

### Measure a tap target by tapping it

**Measure a tap target by tapping it.** Three kinds of control here carry
an invisible pad — an `::after` stretched past the text — so the box
`getBoundingClientRect` reports is nothing like the area that answers a
finger. Measuring the box said `.file-download` was 22px and called four
healthy controls broken; walking `elementFromPoint` out from the centre
says 46px, which is what is actually true. **The claim "half the buttons
are too small" was wrong and had to be withdrawn.**

What that measurement did find is the fault the box could not see.
`.header-nav` takes `overflow-x: auto` under 420px so the links can
scroll sideways — and `overflow-x` computes `overflow-y` to auto as well,
the two axes cannot disagree, so the nav became a scroll box that
**clips**. What it clipped was the pad: 46px at 620px, **29px at 390px**,
on the only screens where it matters. Nothing in the source says the two
are connected. Fixed with `padding-block` on the scroller and an equal
negative margin, so the pad has room and the header is the height it
always was.

The category pills took real padding instead (35px → 47px): a pill is a
*drawn* button, and the thing you aim at should be the thing that is
there. That makes the strip taller, which is why the rule below moved
with it.

### scroll-padding-top has to clear both sticky bars, and it never did

**`scroll-padding-top` has to clear both sticky bars, and it never did.**
The header and the category strip are both sticky, so a jump to a section
— a deep link, or a tap on a pill — has to clear the sum of them. Swept
every width from 320 to 1920: the stack is 142px on a desktop and 148px
between 480 and 620, where the wordmark wraps and the header grows to 78.
The values were **128 and 116**. So a section has always landed a little
under the strip; making the pills tappable only made it obvious. 152 and
158 now, ten pixels of air on the worst case of each band, and
`test/homepage.mjs` jumps to a section at six widths and checks it can be
seen. Judge any change to the header or the strip against that guard, not
against the numbers, which will move again.

### A phone never sees a hover

**A phone never sees a hover.** The lift on a card and the colour change
on a link were the whole of this site's "you hit it" feedback, and a
touchscreen got none of it — a tap that navigated and a tap that missed
felt identical while the page thought about it. `:active` covers exactly
the moment the feedback is for. It is written *after* the responsive
rules because `.ruling:hover` sets a transform at the same specificity
and both states apply at once on a touchscreen. It passes the three cases
without being asked to: one pseudo-class, no script, no observer, and the
reduced-motion block collapses the transition so the state simply applies
at once — which is what feedback on a press should do anyway.

### A search that filters as you type must not animate

**A search that filters as you type must not animate.** A fade on the
results was planned and then dropped after looking at the interaction
rather than the idea: the list re-filters on every keystroke, so a
per-keystroke fade is a strobe. `type="search"` already gives a native
clear button, which was the thing actually missing. Not every place that
*could* move *should*.

### A record page is not a dead end any more

**A record page is not a dead end any more.** `moreLike` in `common.js`
puts up to four siblings from the same category at the foot of every
work, fatwa and post — mounted from `common.js` exactly as Share and
Print are, so it reached all twenty-four committed pages without
regenerating one. It takes the siblings from the one *after* this record
and wraps round, so a record at the end of its category offers the start
of it; a record alone in its category (the one app) writes **no block**,
because an empty "More in …" heading is worse than no heading.

Two things it had to be told. `allRecords()` in `common.js` hands back
flat records carrying a `category` property — not the `{ record,
category }` entry `admin.js` builds, which is the shape this was written
against first, and every record page threw on load. And the block is set
**in Latin whatever the piece is**, the same decision `.record-meta`
already makes: the heading and the link are the site's own words about
the library, not the author's words in the piece. Inheriting the page
flipped the whole thing on an Urdu fatwa — an English heading flush
right, and the arrow in "All of Islamic rulings →" mirrored to the
*front* of the phrase it was meant to lead away from.

### Two ways a new test passed while the fault was there

**Two ways a new test passed while the fault was there.** Both were
caught only by restoring the fault, and both are the same mistake in
different clothes.

`/→$/.test(textContent)` on that arrow **cannot fail**: `textContent` is
source order, and direction changes only what is *painted*. It now
measures where the arrow lands against the middle of its own link.

And the file-button group asserted over `#work-page-files .document-link`
— a selector matching **nothing**, because a work page asks `fileLinks`
for the class `button` instead. Two `every()` calls over an empty list
both passed. The only reason it showed is the assertion beside them that
counts what was found. **Count what you matched, in every group that
matches a set** — it is the cheapest guard against a green test that
looked at nothing.

### A rule added "for safety" was measured and taken out again

**A rule added "for safety" was measured and taken out again.**
`text-align: right` was written onto the wrapping Urdu titles in that
block, against the real worry that an LTR container would pin both lines
left and leave each one *beginning*, on the right, in a different place.
Removing it on its own left the guard green — three wrapping titles at
390px, all starting together — because `.urdu` already carries the
alignment, exactly as these notes say. It is gone. This file warns
against that rule specifically, since it outranks `align-left` wherever
one is later wanted, and the warning was right.

### A search box has to say that it is one

**A search box has to say that it is one.** It was white on cream behind
a 1px `#b8beb5` border — three tones within six points of each other — so
the one control on the page read as a faint rectangle, and it was
reported as *mixed with the website*. It carries the gold rule at 2px and
a shadow now, so it sits **on** the page rather than in it. No new
colour: `--gold-rule` and `--paper-warm` were already here, which is why
it still reads as the same site rather than a widget dropped onto it. On
the fatāwā page the border is `--gold-on-dark` instead, the two-golds
rule in one more place.

### A placeholder that is cut off says less than a short one

**A placeholder that is cut off says less than a short one.** It read
*Search titles, subjects, descriptions — Urdu, Arabic or English*, and a
phone showed *…descriptio*. The part that was lost was the part worth
knowing, so it moved out of the box and under it as `.search-hint`, where
there is room, and the box says *Search the library*. The full sentence
stays as the input's accessible name. `test/homepage.mjs` draws the
placeholder in the input's own font and refuses one wider than the field
— a character count would not have caught it across three scripts.

### The fatāwā page has a search, and the argument for it changed

**The fatāwā page has a search, and the argument for it changed.** Six
rulings on a three-screen page is a list, not a haystack, and that was
right until the author said more were coming; twenty is a haystack.
`site.mountCardSearch` in `common.js` is the homepage's own matching —
two passes, every typed word present, falling back to consonant skeletons
only when nothing matched exactly **and saying so** rather than passing
looser results off as what was asked for. It lives in `common.js` and not
`script.js` because `script.js` is the homepage's file and that page does
not load it; one implementation means the two pages cannot come to
disagree about what a word finds. `buildFatawa` writes `data-search` and
`data-skeleton` into each card, so the filter reads the file rather than
fetching anything, and a crawler sees the words too. Wired from the
markup — any page writing an input with `data-card-search` naming a
container gets it.

### A search that filters a page you cannot see has done nothing

**A search that filters a page you cannot see has done nothing.**
Reported as *I search commodities it filters the page but mobile screens
have the fatwa scrolled down*. Measured at 390px: the box sits **2040px**
down the homepage — the hero, the introduction and the recent strip are
above it — and the fatāwā are a section *below* the library, so a term
matching one work and one fatwa put them at **2363 and 2734**. The filter
ran, the count said *1 work and 1 fatwa*, and neither was on the screen.
Nothing scrolled, so what a reader saw depended entirely on where they
were standing when they typed.

`site.anchorSearch` brings the box to the top of the screen on the way
*into* a search — once, not once per keystroke, and never when the box is
cleared, because a reader correcting a query has usually scrolled down
into the results. `window.scrollTo` on the document, never
`scrollIntoView`, for the reason already recorded about the rail.

### It passes no behavior, and that is the one case where the stylesheet can reach a scripted scroll

**It passes no `behavior`, and that is the one case where the stylesheet
can reach a scripted scroll.** `behavior: 'auto'` is defined as *use the
scrolling box's own `scroll-behavior`*, and `html` carries
`scroll-behavior: smooth` with the reduced-motion block setting it back to
`auto`. So it is smooth for a reader who wants motion and instant for one
who does not, with nothing in the script asking the question. Writing
`'smooth'` would have put it beyond the stylesheet's reach — the trap the
carousel's own scrolls had to ask `matchMedia` about. The guard fails on
that one line alone.

The clearance is **read**, not copied: `scroll-padding-top` off the root,
which is the one number that already knows how tall the two sticky bars
are. Both of its values have moved once already.

### Anchoring was not enough on its own, and the rest was furniture

**Anchoring was not enough on its own, and the rest was furniture.** With
the box at the top, the ruling still landed one pixel off the bottom of an
844px screen. `body.is-searching` compressions existed for exactly this and
covered only `.library.is-empty` — which reads as right and is half the
case: the hole is between the last result and the fatāwā heading, and it
is there whether the library matched nothing or matched one work. That,
plus hiding `.category-blurb` — a sentence explaining what a chapter of
the page collects is of no use to someone who has already named what they
want — takes the ruling to **745** on an 844px screen.

### The guard measures the title, not the card's top edge

**The guard measures the title, not the card's top edge**, and the
difference is the point. A card whose first two pixels have cleared the
fold is not a result anybody can see; the title is 51px into a ruling's
card, so the assertion fails by **61px** when the furniture grows back
where the top edge failed by **10** and would have let half a regression
through.

### This one could not be proved with real keystrokes

**This one could not be proved with real keystrokes.** Scroll down past
the box, press a key, and Chromium scrolls the caret back into view by
itself — honouring `scroll-padding-top` doing it, so it lands within two
pixels of where our own anchor would have put it. The first version of
*correcting a query leaves the reader where they were reading* failed on
exactly that and read as our fault. It is the browser's, it is right (you
cannot type into a box you cannot see), and it is not what is under test;
the input event is raised directly instead, since that is all the handler
ever sees.

### And raising the event directly was still not enough — the browser moves the page a second way

**And raising the event directly was still not enough — the browser moves
the page a second way.** The assertion that replaced it allowed 40px of
drift and explained the rest as the browser clamping a scroll position
past the end of a now-shorter document, *"8px here"*. **Both halves of
that were wrong**, and it passed for a fortnight on one container and
failed three times out of three on the next.

The cause is **scroll anchoring**. A narrower term hides cards *above*
the viewport, the document loses 300px, and Chromium moves the scroll
position to keep what you are looking at still. Measured: parked at 2276
the same keystroke lands at **1975**, and the search row goes from 262px
above the screen to 31px below its top — which reads exactly like our own
anchor firing, and is not ours at all. The clean experiment is one line:
with `overflow-anchor: none` the same press leaves **2300 at 2300**.

So the guard turns anchoring off for that one measurement, which is a
**control** rather than a convenience — it holds still the one thing that
legitimately moves the page, leaving the handler as the only thing that
could move it, and the assertion becomes exact rather than a tolerance
covering an unexplained 301px. It is named for what it proves now:
*correcting a query does not re-anchor the page*, with a second quantity
beside it — the box stays above the screen — because a clamp would move
`y` without bringing the box back, and anchoring moves both.

The lesson is the one this file keeps relearning in new clothes: **when a
measurement needs a tolerance, find out what is filling it.** A 40px
allowance hiding a 301px effect is not a tolerance, it is an unread
result; and the sentence written to excuse it taught the next reader
something false, which this file already says is worse than silence.

### A count over a filtered list must count the list

**A count over a filtered list must count the list.** Looking at the
fixed page — screenshotting it, which is what found this — the category
head read **2 works** above one row, which says the library lost something
rather than that the search hid it. It reads `1 of 2 works` during a
search and goes back to `2 works` when the box is cleared.

### The box opens a list of what it found, and the list decides nothing

**The box opens a list of what it found, and the list decides nothing.**
Asked for as *the search bar should open a drop-down type thing listing
things* — and it is the better answer to the fault above, because
filtering the page says "here is everything about X" while a reader on a
phone is asking "which one is it".

`site.suggestionBox` is handed **the cards the filter has just kept**, in
the order it kept them, and builds a row from each. It matches nothing
itself, so a list disagreeing with the page beneath it is not a state it
can reach — the same argument that put `mountCardSearch` in `common.js`
rather than in `script.js`. Each part of a row comes from the helper the
library row uses for the same part, so a row cannot say something the
record's own row does not.

### It is handed the cards, not their ids, and the href is why

**It is handed the cards, not their ids, and the href is why.**
`recordHref` is relative to the site root; the fatāwā page sits a folder
down and its own cards already climb out with `../`. Building the address
from the record sent every row on that page to `/fatawa/works/…`. Taking
the href the card already carries needs no arithmetic about how deep the
page is — which would have been wrong again the moment `index.html` was
opened from a file system, as it must keep working. The guard **clicks**
the row, the same lesson as the cross-language link: the broken href was
perfectly well-formed and a string assertion would have had to know what
wrong looked like.

The fatāwā cards needed `data-id` for this, which the homepage's own
`.ruling` has always had. `buildFatawa` writes it and the page was
regenerated; *the fatawa page is the fatawa page in the branch* in
`test/editor.mjs` is what would have said so if it had not been.

### The kind was in a row and had to come out

**The kind was in a row and had to come out.** `recordKind` answers in the
language the record reads in, which is right — and the row's second line
is 12px, uppercase and letter-spaced, where an Urdu word has its joined
letters pulled apart. `.bio-facts dt` learned this about نام and کنیت.
Rendering it in English instead would have been a second answer to a
question `recordKind` already settles, so the line does not ask it: it
names the category, which calls a chart a chart anyway.

### Escape is two steps, and the second one is the browser's

**Escape is two steps, and the second one is the browser's.** A
`type="search"` field clears itself on Escape — measured: the first press
emptied the box and un-filtered the whole page when all the reader wanted
was the list out of the way. While the list is open Escape is prevented
and only shuts it; pressing it again, with nothing to shut, lets the
native clear through.

Eight rows, then a line saying how many more are in the library below.
Past that the **panel** scrolls, never the document. Nothing animates, so
the reduced-motion case needs no asking — this file already records that
a list re-filtering on every keystroke must not fade.

### A pointer left where it was clicked is not a bug in the page

**A pointer left where it was clicked is not a bug in the page.** The
first screenshots showed the third row highlighted with nothing marked. A
click leaves the virtual mouse where it landed, the search then anchors
and scrolls the page under it, and a row drifts beneath the stationary
pointer. The guard parks the mouse in a corner before it measures
anything; a harness artefact that looks exactly like a fault is worth the
two lines.

### A standfirst reaches a work and a fatwa too, and for months it did not

**A standfirst reaches a work and a fatwa too, and for months it did
not.** The field was built for posts and `buildPost` was taught to write
it — but the *control* is written in `buildRow`, outside any `isPost`
branch, so the editor has offered a Standfirst box on **every** record
since the day it was added, and `buildWork` threw the value away. Anybody
who typed one onto a work or a ruling watched it vanish at the next
publish with nothing to say why. Same fault as a button that does not do
what it says, and it only surfaced because a fatwa finally wanted one.

### A picture is the gallery's, not the button row's

**A picture is the gallery's, not the button row's.** `fileLinks` mapped
over every file including images, so an infographic came out twice —
once as a button reading *Read Part 1 online* and again as the thumbnail
of the same file directly underneath it. The halloween ruling has shipped
three of those for months. The gallery is the better half of the pair: it
shows the thing rather than naming it, and its thumbnail already links to
the full-size original.

Two consequences had to be handled, and the first was nearly shipped
broken. **"Not published here yet" is about having nothing, not about
having nothing with a button** — halloween is three infographics and no
PDF, so reading its files through `fileLinks` alone made its own page
claim it was unpublished with three of them sitting underneath. And
`#work-page-files` is where `common.js` mounts Share and Print, so
exactly one element must carry it whichever of the three shapes a page
is: the button row when there are buttons, the **gallery** when the
pictures are all there is (`imageGallery` takes an `id` for that case,
which also puts Share after the pictures rather than before them), and
the availability note when there is genuinely nothing.

### Taking a picture out of the button row took its Download with it

**Taking a picture out of the button row took its Download with it.**
The rule above is right and the cost of it went unnoticed for months: a
sheet had a thumbnail that *opened* it and nothing that *saved* it, while
every PDF beside it had both. The order of the two changes is the whole
explanation — images left `fileLinks` first, and "Read … online" beside
"Download" was written into `fileLinks` afterwards, so the one kind of
file on this site that exists to be forwarded was the only kind with no
way to keep it. Nobody reported it because long-pressing a picture works.

Each gallery item carries a caption now: which sheet it is, and a
`.file-download` — the same component the PDFs use, not a second one.
Offsite images get the thumbnail alone, the same decision `fileLinks`
makes, because `download` is ignored across origins and the link would
promise a copy and open a tab.

Two things that had to move with it. `.work-page-gallery a` was
unscoped, so the new link inherited the card's border, background and
hover lift and was drawn as a small empty card under every sheet; it is
`.gallery-sheet` now. And the label is `aria-hidden` — the image's own
`alt` already announces it, so without that a screen reader read the
name, then the name again, then "Download" plus the name a third time.

### A guard tuned to the size of the library stops being a guard

**A guard tuned to the size of the library stops being a guard.** Adding
a seventh ruling failed two assertions on the fatāwā grid, and neither
was about the new ruling.

*leaves no card alone on a row of its own* held while six rulings made
two clean rows of three. Measured at every width, seven give **3+3+1** at
three columns and **2+2+2+1** at two, and no column count above one
avoids an orphan for seven; the eighth moves the problem rather than
solving it. A check that refuses to publish the library as it already
stands is a check nobody can keep — the lesson `unmarkedReferences`
learned, in a second place. It asks the thing that can hold and still
catches the fault it was written for, which was a column count that
*mis-sized* a card: the lone card is the same width as its siblings and
starts on one of their column edges.

*no description runs long enough to swell its row* was a flat 60px, and
the seventh ruling hit it **exactly** — not by being long but by changing
which cards share a row, so the three shortest ended up together and the
shortest row fell to 319 against a tallest of 379. That tallest row is
driven by an Urdu title taking two lines and has been since before this
ruling existed. It is a proportion now. **Check which card is actually
driving a height before believing the assertion's name**: this one says
"its row" and compares the tallest card on the page with the shortest.

Three counts came out of the same addition — the fatāwā page's card
count, the homepage's record count, the search's — all typed in as `6`
and `> 20`. They read `content.js` now. Count what you matched, but take
the number you expect from the file that holds the answer.

### Restoring a fault only proves something if it lands in the right function

**Restoring a fault only proves something if it lands in the right
function.** `buildPost` and `buildWork` write the standfirst with
deliberately identical markup, so a patch anchored on that markup removed
**buildPost's** copy and left `buildWork` alone — the fatwa page kept its
standfirst, the test stayed green, and the fault looked guarded. The same
shape as the one-line patch that hit `.header-nav a` instead of
`.recent-track`. Anchor a restoration on something unique to the function
you mean, and assert on what you removed before writing it back.

### Adding a work by hand means editing sitemap.xml too, and its page is missing until admin.html writes it

**Adding a work by hand means editing sitemap.xml too, and its page is
missing until admin.html writes it.** `sitemap.xml` is the one file outside
`content.js` that names a work, one `<url>` per id — the homepage list is
built by JS, so a crawler that does not run scripts sees nothing there. Miss
the sitemap line and the work is published but unfindable. `admin.html`
writes `content.js`, `sitemap.xml` and every work's own page together on
every publish, so this only matters when content.js is hand-edited outside
the editor.


---

### Measure a tap target by tapping it, and that claim was withdrawn twice

**The editor's text links were reported as 24px and they are 44.**
`.text-link::after` is `inset: -13px -8px`, an invisible pad, so the box
`getBoundingClientRect` reports is nothing like the area that answers a
finger — which is the claim this file already records making and
withdrawing once, about `.file-download`, and it was made again here.
The census that said 181 of 269 controls were too small was measuring
the wrong quantity.

**Walking `elementFromPoint` out from the centre, two were short.**
`↑ Move up` at **42px** and `Remove` at **34px**, and the cause is the
same for both: a stacked pair of these links needs **26px** of clear
space or each pad reaches into its neighbour and the tap goes to
whichever one the browser hands back. `.admin-row-tools` had 14px and
`.admin-file` 8px. The **gap** is raised, never the pad — widening a pad
that is already overlapping makes the stealing worse.

**A third change was made on arithmetic and taken out again, which is
the finding.** The four Add buttons wrap onto two lines 18px apart,
inside the 26px two pads want, so the arithmetic predicts a fault.
`+ Add a fatwa` measured 44px or better before the change and after it,
and restoring the 18px gap left the guard green. **A gap smaller than
two pads is not the same as a tap being stolen**, and the measurement
outranks the inference — the same move this file records for a
`text-align: right` added "for safety".

**The probe lied twice before it was right, both times in a way that
reads as a fault in the page.** A shut `<details>` row still lays its
children out with real boxes nothing can tap, so matching a control by
its text picked an unreachable one — the census that skipped this
reported 94% of the editor "covered" and meant nothing by it, which is
the `(none)` from `getPlatformFontsForNode` lesson in a new place. And
the page scrolls smoothly, so two frames after `scrollTo` measures a
stale rectangle; it tries several offsets and asserts it could **place**
the control before concluding anything about its size.

**What the guard honestly covers, stated rather than implied.**
`↑ Move up` is the real guard and goes red when its gap is restored.
`+ Add a fatwa` is labelled a **companion**, because it has never been
red. `Remove` is deliberately **not** asserted and the comment says why:
it exists only where a record has a file, and the suite's fixture has
none by that point, so a guard there would find no subject and assert
nothing. That half is verified by the standalone census instead, and
saying so beats leaving it looking guarded.



---

### A phone turns sideways, and the fix for it was built and then thrown away

**The measurement was real and the change was wrong**, and the gap
between those two is the whole of this entry.

Every sweep in this file is about WIDTH. Turned sideways a phone is 360
to 430px TALL, and on the homepage the header and the category strip
were **142px of a 390px screen — 36% of it**, leaving 248px to read in.
Nobody had ever asked how tall the screen was. So the strip was made to
stand down below `max-height: 500px`, the header kept as the only way
out, `scroll-padding-top` followed from 152 to 92, and it was guarded
eight ways: 248px became **318**, tablets in landscape untouched,
portrait untouched.

**Then it was looked at, and two things were obvious in the picture that
no number had said.**

What you gain is **one row of the library**. What you lose is the pill
saying which of eight categories you are standing in — and on a screen
this short, where a reader sees very little at once, that cue is worth
*more* than it is on a desktop, not less. The strip is "still in the
page, at the top", which is true and useless: reaching it means
scrolling the whole library back.

**And then the premise fell over.** Measured across every page type at
844×390:

```
  index.html                    has a strip     72px of chrome
  fatawa/  author/              no strip        72px
  works/…  posts/…  apps/…      no strip        72px
```

**Only the homepage has a second bar at all.** So the 36% applies to
exactly one page — a catalogue, which is the page a reader is *least*
likely to turn sideways. The pages where landscape genuinely happens, a
chart, a PDF, a long article, have never had more than the 72px header.

So the change optimised the one page the problem is least real on, and
paid for it in the one place the cue exists. It is out.

**The lesson is not "don't measure the height".** The height measurement
was correct and is worth keeping: 142px on a 390px screen is a real
number and would be a real fault on a page a reader actually holds
sideways. The lesson is that **a percentage is not a finding until you
know which page it is on and who is standing there** — and that this
file's own rule, *a judgement needs looking at and not only measuring*,
applies to layout exactly as it applies to type. The eye and the
arithmetic disagreed; the eye won; the same ending as `pretty` beating
`balance`, and as the toolbar row-gap built on correct arithmetic and
taken out again.

Written down rather than quietly dropped, so the next person who
measures 36% does not build it a second time.

### A link to the page you are on is not a way anywhere

**At 320px, half the navigation did nothing.** Below 390 a generated
page drops the two links marked `nav-anchor`, leaving two — and on a
landing page one of those two was the page the reader was standing on:

```
  /fatawa/  at 320px      Author, Fatāwā      ← Fatāwā is this page
  /author/  at 320px      Author, Fatāwā      ← Author is this page
```

The self-link stands down now and the **Library** comes back in its
place, which is the one destination the wordmark beside it does not
already reach. CSS alone, through `:has()` — no builder changed, no page
regenerated. Every page type at 320px now shows two working links and no
self-link, with no overflow.

**No width loses a link it had**, which is this file's own rule: what
goes is a link to here.

### A guard can encode the symptom instead of the rule

*the two landing pages* asserted **"still offers Author and Fatāwā"** at
every narrow width, with a comment giving the real reason beside it —
*"the two that are pages of their own stay: nothing else on the site
links to them."*

Those two sentences are not the same, and the difference is invisible
until the day one of those pages is the page you are on. The rule is
**reachable**; the assertion said **shown**. So the change above turned
it red on three widths, which reads exactly like a regression and is
not one: standing in a room is not the same as having no way into it.

It asserts *reachable or underfoot* now, and it was **widened rather
than relaxed** — it runs over a post page as well as the fatāwā page,
so the original rule is still exercised with teeth where neither link is
current. **When an existing guard goes red, read its comment before its
assertion**: the comment here had the rule right all along.

### The current page was marked for a screen reader and not for the eye

`pageNav` writes `aria-current="page"` on the link answering to the page
being written. The stylesheet had **nothing** for it — while
`.category-nav a[aria-current]` directly above carried the full
vocabulary for the very same attribute: a warm ground, a gold-dim
border, 700 weight and an inset lapis rule.

Quieter than a pill, deliberately: the weight and the lapis rule, no
ground. A pill is a control you are about to press; these are the site's
own chrome. Lapis because it is a statement about **where you are**,
which is the one job that colour has here, and which the pill's own
comment already says.

## A file opens in the same tab; a long page has its way round at both ends
Reported from a phone: a PDF opened in a new tab and left the reader stranded — the way back was finding the old tab.
A file of this site (PDF, page, chart) now opens in the SAME tab (`sameTab()` in common.js); only a link off the
site keeps `target="_blank"`. The phone's own Back then returns to the page. The author's introduction PDF too.
And a long piece (more than three screens) gains, from common.js like Share and More in, so every page already
written has it: **Contents** at the top — its own h2/h3 headings as 44px links, in the heading's own script — when
it has two or more, and **↑ Back to top** in the foot row beside the way back (`#top`, the browser's own; a work
page with no foot of its own gets the same row). `scroll-margin-top` keeps a jumped-to heading clear of the sticky
header. Looked at on both insurance fatwas; jumps measured.
