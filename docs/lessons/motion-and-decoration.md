# Lessons: Motion and decoration

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds icons, the recent strip, scroll-driven arrival, staggers, the hero ornament and the marks, and every measurement of what moves where somebody reads.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### Icons are drawings, and they live in one sprite

**Icons are drawings, and they live in one sprite.** `ICONS` in
`common.js` holds twelve line drawings on a 24×24 grid — no fill, stroke in
`currentColor` at 1.5, round caps. `injectSprite` writes them into the page
once as hidden `<symbol>`s and `site.icon(name)` emits ~55 bytes of `<use>`
wherever one is wanted, so the whole set costs about 1.3KB and **no extra
request**. Do not reach for an icon font or a `.svg` per icon: both are
requests, and both are dependencies this site does not take.
`currentColor` is what makes one drawing serve the cream and the dark
fatawa panel alike — which is also why `.rulings .category-icon` has to
name `--gold-on-dark`. A category gets its drawing from `CATEGORY_ICON`,
keyed on the category's `id`, the same closed-table pattern as
`KIND_IN_ENGLISH`; a mark written by hand into `index.html` asks for one
with `data-icon`. Every icon is decorative — it sits beside a word that
already says the same thing — so all of them carry `aria-hidden`.
`→` and `+` are deliberately still characters: `+` is rotated into `×` by
CSS, and `→` reads as punctuation inside a sentence.

### Motion is allowed on a decoration, never on content

**Motion is allowed on a decoration, never on content.** Two things move
as you scroll — the category icons and the recently-added cards — and
both are built so that not moving costs nothing. **The three cases are
the whole safety argument, and everything that moves here must pass all
three: no JavaScript, no `IntersectionObserver`, and
`prefers-reduced-motion` must each leave the thing exactly as it should
look.** Nothing on this site may start invisible waiting for a script to
reveal it.

The icons draw themselves on: `pathLength="1"` on every path in
`iconSprite` normalises each stroke, so one dash figure suits them all,
and `stroke-dasharray`/`stroke-dashoffset` being *inherited* is the only
reason they reach inside `<use>`'s shadow tree at all. Crucially the dash
lives on `.icon-draw`, a class `drawIconsOnEntry` adds — never on `.icon`
— so all three cases leave the icon simply drawn. `test/homepage.mjs`
checks all three, because that is the whole argument.

### A shelf on the way past, not a screen

**A shelf on the way past, not a screen.** The recently-added strip went
up at 575px — 64% of a 900px viewport, against an author introduction of
591px — and pushed the library, which is the point of the site, to
y=2021. It is 368px now, 41%, with the library at 1814. Most of that was
one thing: a card's meta line was **114px**, taller than its own title,
because `Read here · Urdu · 8 August 2026` wrapped to three lines in a
280px card. A card says kind and date and nothing else —
`site.recordWhen`, which `recordMeta` also calls, so "when" still has one
answer. Format and language are the library row's job, one section down.
Its heading is sized well under a section's too: at 48px it looked like a
peer of the library it sits above. `test/homepage.mjs` holds all of it to
numbers so it cannot creep back.

### The strip is in the file; only the controls are made in the browser

**The strip is in the file; only the controls are made in the browser.**
It is generated into `index.html` by `indexRecent` at publish time like
every other marked region, which is why `test/homepage.mjs` can turn
JavaScript off and still find the cards with their titles in them — where
the library below it renders nothing at all. Every part of a card comes
from the helper the library row uses for the same part — `titleMarkup`,
`kindMarkup`, `metaMarkup`, `categoryIcon` — so a card cannot end up
saying something different from the row it mirrors.

### Two reports, and they are the same report

**Two reports, and they are the same report.** First the strip drifted
for ever and could not be steered — *overloaded*. Then it could be
steered and did not move at all, and read as a static row with no sign
there was more — *weird, not moving, no hint it contains more*. Both say
the same thing: **a shelf of recent things has to say it is a shelf**,
and a row says that by moving and by showing the next thing along. The
first version had movement and no controls; the second had controls and
no movement; it needs both, and they are not in tension once the right
thing is moved.

### It is a carousel, and it used to be a conveyor

**It is a carousel, and it used to be a conveyor.** What was here drifted
leftwards for ever: `startTicker` cloned the whole set, translated the
pair by −50%, and — this is the part that mattered — **removed the very
attributes the arrows are shown by**, because a drag and an animation
cannot share one track. So the strip could not be scrolled, could not be
stepped through, and could not be stopped at all on a phone, where the
hover that paused it does not exist.

What replaced it is smaller and does more. `scroll-snap-type: x
mandatory` on the track with `scroll-snap-align: start` on the cards, so
nothing ever comes to rest half off the edge; `rail()` steps by **one
card**, measured off the card itself rather than 70% of the window, so
the button and the snapping agree about what a step is; and `dots()`
writes one dot per card under it, marked with `aria-current`, saying how
many there are and how far along you are — the question the strip never
answered. The dot follows the card nearest the track's **left edge**, not
its middle: the cards snap on `start`, and measuring from the middle put
the mark on the third card after a single press on a desktop.

Everything added is a *control*, not content, so a reader without
JavaScript loses none of the cards — they are in the file — and keeps the
one thing that needs no script: a track they can still swipe.

### The dots cost about 40px and the budget was raised to pay for it

**The dots cost about 40px and the budget was raised to pay for it**,
from 400 to 430, deliberately rather than by drift. Trim the margins
before the 44px tap target if it ever has to come down again.

### It advances on its own again, and autoAdvance moves the scroll position — not a transform

**It advances on its own again, and `autoAdvance` moves the scroll
position — not a transform.** That is the whole difference from the
conveyor, and it is why nothing has to be taken away for it to run: one
card every 4.5s by the same `step()` the buttons use, so the arrows, the
dots, the snapping and a finger on the track all keep working while it
goes. At the end it comes round to the start rather than reversing; a
shelf that walks backwards reads as a fault.

It gives way at once. Hovering or tabbing in pauses it; **taking hold of
it at all stops it for good** — a `pointerdown` anywhere in the section,
a key, a wheel over the track — because someone steering does not want to
be steered. The listeners are on the *section*, not the rail, since the
dots are written in beside the rail and a tap on one is a reader taking
hold as surely as a tap on an arrow. It never starts under
`prefers-reduced-motion`, never when everything already fits, and pauses
while the tab is in the background.

### The peek is derived, not left over

**The peek is derived, not left over.** `.recent-card`'s comment said all
along that it was "narrow enough that a second card is always showing —
which is what says the rail scrolls before any arrow does", and
`min(268px, 74vw)` only delivered that on a phone. Everywhere else the
peek was the remainder after the cards: measured, **42px at 1280 with a
44px arrow sitting exactly on it**. The width is now whatever makes
`--per` cards and one `--peek` fit the track, so the same 88px of the
next card shows at every width from 390 to 1920, and the cards stay
255–293px — within a few pixels of the 268 they have always been. Only
`--per` moves with the breakpoints.

### The fade was erasing the hint it was meant to soften

**The fade was erasing the hint it was meant to soften.** 64px wide with
its outer 40% solid page colour — written for the conveyor, where a card
was *supposed* to dissolve as it drifted off. On a carousel the peeking
card is the whole signal, and the gradient was wider than the peek at
every width. It is 28px now with no solid run. The guard is `fade <
peek`, and note what proving it took: with the peek fixed at 88px a 64px
fade no longer swallows it, so the two faults only fail the test
**together**. Restoring one at a time is how that was found.

### The last card snaps to end, and the track carries no right padding

**The last card snaps to `end`, and the track carries no right padding.**
The padding was a gutter meant to let the last card clear the fade; what
it left was a gutter of *nothing* after the last card — scrolled fully
right at 390px, the card ended at 359 against an edge of 390. The fade is
only shown while there is more that way, so at the end there is nothing
to be clear of.

Two warnings about how that was written up. The first version of both
comments said the **end could not be reached**. It can, and could before
— that state was one the change passed *through*, padding kept and the
last card aligned to `end` together, which does strand the maximum 31px
away. And the assertion written about it could not fail, because the
maximum is reached either way: the padding is part of what is scrolled.
Only restoring the padding and watching the test stay green moved the
measurement onto the **gap after the last card**, which is the thing that
actually differs. A false account of a fault is worse than none, because
the next reader believes it.

The cards rise as they arrive, and `card-rise` carries the movement
**and** the state it moves from, together. Putting `opacity: 0` on `.recent-card`
itself was tried and the tests caught it — the three cases again.

### A scroll written in JavaScript is motion too

**A scroll written in JavaScript is motion too.** `scrollBy` and
`scrollTo` with `behavior: 'smooth'` are animation like any other, and
they are the kind this site kept forgetting to ask about because they are
not in the stylesheet: the reduced-motion block cannot reach them, and
neither can it reach a `setInterval`. The step buttons and the dots ask
`matchMedia` themselves and fall back to `'auto'`, which keeps the
navigation and drops the slide; `autoAdvance` asks the same question and
simply never starts. Taking the *carousel* away from that reader would
have left them with less than everybody else, which is not what the
preference asks for — taking the **unasked-for movement** away is exactly
what it asks for. The two are different, and the line between them is
whether the reader chose it.

`rail()` in `script.js` is the category strip's own scrolling behaviour,
extracted and used twice. It scrolls the *track*, never `scrollIntoView`
— same reason as the rail that marks your place. It hands back
`{ ends, step, gently }` rather than the bare `refreshEnds` it used to,
so the timer above steps by exactly what the buttons step by. **The
category strip reads that return value too** — changing its shape threw
on every page load until the second call site was updated, and the
"nothing threw along the way" assertion is the only thing that said so.

The `app` icon is the twelfth drawing. A card's mark in the strip
deliberately does **not** carry `.category-icon`: those draw themselves
on as you reach them, and a mark sitting off the right-hand end of a rail
would never come into view to be drawn.

### A step button is a button, drawn as one

**A step button is a button, drawn as one.** `.category-arrow` was a bare
character on no background, 34px wide: at the edge of a rail it read as
part of whichever card sat under it, and on the strip it was taken away
altogether while the cards drifted. It is a 44px circle with a border, a
background and a shadow now — a control that moves the thing beside it
has to look like one.

### A shelf that walks while nobody is watching has spent its motion to say the wrong thing

**A shelf that walks while nobody is watching has spent its motion to
say the wrong thing.** `autoAdvance` paused on `document.hidden` — the
tab in the background — and had nothing to say about the strip simply
being scrolled past. Measured at 390px: a reader who goes down to the
library and reads for twenty-five seconds comes back to a strip that has
walked to **1354 of 1792**, with the newest card no longer at the left
edge. The section is called *Recently added and updated*; showing its
fifth item to somebody who has just arrived at it is worse than not
moving at all.

It **pauses, and does not rewind.** Coming back to find it reset would
undo the reader's own position — the carousel steering them, which is
the thing every other listener in that function exists to prevent.

This is the one place an `IntersectionObserver` is allowed here, and the
reason is the three cases rather than an exception to them: **nothing
depends on it.** Without JavaScript there is no motion at all and the
cards are in the file; without `IntersectionObserver` — there is a
`typeof` guard — it runs exactly as it did; under
`prefers-reduced-motion` it never starts. The observer can only ever
take motion away.

### The guard that already covered this was passing because of the fault

**The guard that already covered this was passing because of the
fault.** *the strip moves on its own again* measured at scroll 0, and at
390px the strip sits far below the fold there — so it was asserting
motion in a state the strip now deliberately holds still in. It was
right about what it wanted and wrong about where to stand; it scrolls
the strip into view first now. A guard written against the old behaviour
is the quietest way for a change like this to look like a regression.

### A title is a heading in every script it is set in, and Latin was not

**A title is a heading in every script it is set in, and Latin was not.**
`.urdu` carries 500 and `.arabic` 700, each written where the face is
chosen. Latin had neither, so it fell to **400** — paragraph weight on a
heading — and the library row and the fatāwā grid each patched that
locally with a `font-weight: 600` of their own while every other place a
title is rendered was left behind. Measured across six pages: the recent
strip drew its English titles at **16.5px/400** beside an Urdu sibling at
19px/500, and a work hero's cross-language title at **16px/400**.
Reported as the English cards being too light.

One rule on `.record-title.latin`, not a third local patch — the same
shape as `Ayn and hamza` being named in one stack and not the other. The
places that set a *size* still set it; none of them restates the weight,
and the library row's duplicate came out. Proved by diffing every title
on six pages before and after: **three lines moved, all 400 → 600**, and
nothing else — which is what says the removed duplicate was redundant
rather than load-bearing.

### The decoration outranked the action, in the one place this was never carried back to

**The decoration outranked the action, in the one place this was never
carried back to.** This file already records fixing exactly that at the
foot of a post: the tag pills carried a filled background while the only
two things a reader could *do* were bare words. The library row kept the
fault. Measured in an open row: the tag beside it was 20px/500 on a
filled ground with a 999px radius and real padding, while
`Open details →` was 15px/700 with a hairline under it and **no padding
at all**.

The primary action is `.button` now — **the component the file links
already use**, not a second one invented for this row; `.work-actions
.button` only tightens the padding, because a library row is compact
where a work page has the whole column. Share stays a word on purpose: a
row offers one thing to do and one thing to do with it, and drawing both
would hand the choice back to the reader.

### Area was the wrong quantity and the run said so

**Area was the wrong quantity and the run said so.** The first assertion
compared the action's area against a tag's, and the English tag
`Choose Your Words Wisely` measured **4870 against the action's 3347** on
a row that reads perfectly well — a pill is as wide as its words. What
tells a drawn control from a word is that it is *padded*, which does not
move with the label. That is what is asserted.

### A guard that crashes on the fault it is for is worse than one that fails

**A guard that crashes on the fault it is for is worse than one that
fails.** Restoring the bare word put `primary` back to null, and the
padding assertion threw inside the page rather than failing — which
killed the whole run and reported nothing at all. Null-safe now, and the
restored fault reports `padX: 0, padY: 0, filled: false` beside a tag at
`padX: 11, filled: true`, which is the fault in one line.

### The rail marks the section you are in, and moves only itself

**The rail marks the section you are in, and moves only itself.**
`markPlace` in `script.js` sets `aria-current` on the matching pill —
the attribute, not a class of our own, so a screen reader is told too.
It reads live geometry on every scroll rather than remembering tops from
the observer: a stored top goes stale immediately, and sorting them
picked a section long scrolled past. It also must not use
`scrollIntoView` to bring the pill into the strip — that scrolls every
scrollable ancestor, the document included, so the rail dragged the page
back to whatever it had just marked and a reader could not get past the
first category. It scrolls `nav` itself. Both faults are guarded.


---

### The one decoration on the site is the Zakat app's own geometry

**The one decoration on the site is the Zakat app's own geometry.** The
app at `zakathisab.web.app` draws a **ten-fold rosette** — a hexagon
ringed by ten petals — faintly in its header band, and the site now
carries the same path. Not a new ornament drawn to match: the literal
`d` attribute, read off the running app, so the two carry one hand
rather than two that resemble each other.

It is an inline `data:` URI in `styles.css` — **843 bytes, no extra
request** — which is the argument `ICONS` already makes against an icon
font, and `img-src 'self' data:` was already in the policy, so nothing
had to be widened for it.

### Three decisions, each of which could have gone the other way:

**Three decisions, each of which could have gone the other way:**

- **On the dark surfaces only**, `.rulings` and the footer. The stroke
  is white at the app's own 8%, which on cream is invisible; darkening
  it to show up there would put a pattern behind reading matter, which
  is what this site's whole typography argument is against.
- **Placed, not tiled.** `background-repeat: no-repeat`, off the corner,
  so what shows is an arc of the figure rather than a stamp sitting in
  the margin. A repeat at this scale reads as wallpaper, and the fatāwā
  panel has to stay a page of rulings.
- **Measured before shipping, not after.** An 8% white stroke lightens
  the ground under it, so every text colour on both surfaces was
  computed against the stroke as well as the plain ground: footer body
  **8.48 → 6.71**, footer link 15.61 → 12.35, the rulings' own text
  12.15 → 9.55. The pattern costs contrast and nothing comes near the
  4.5 floor. Worth doing because the footer's rosette sits **behind** the
  copyright line on a phone, which a screenshot shows and arithmetic
  settles.

The three cases need no asking here and that is the point: it is a
static background, so no JavaScript, no observer and
`prefers-reduced-motion` all leave it exactly as it should look.


---

### The hero's right-hand half was empty and its ornament was not the site's own

**Half the hero carried nothing, and the one thing in it was a generic
circle.** Measured: the widest hero ink ends at 713px at 1280 and 981 at
1920, so **44% of the hero is empty at 1280 and 49% at 1920** — and
`.hero::after` was a 380px ring at 1px, `rgba(255,255,255,0.14)`, a
shape with no relation to anything else on the site.

Meanwhile the **ten-fold rosette** — the Zakat calculator's own
geometry, read off the running app, already in `styles.css` as an 843-byte
inline `data:` URI — was drawn on `.rulings` and the footer and **not on
the hero**, which is the third dark surface and the front door. The
figure costs no request and needed no new colour: it is the site's own
hand in the one place it was missing, not an ornament invented to fill
a gap.

**The gate is 1280px and that number is a measurement.** The figure's
left edge sits at `width - 520px`; the widest hero ink ends at 710px at
1240 and 713 at 1280, so **1240 clears by ten pixels and 1280 by
forty-seven**, growing from there. Ten pixels is the margin this file
already records passing on one container and failing on the next.

**It must not reach a phone, and that is measured rather than taken on
the rule alone.** `.rulings`' own note says a pattern must not go behind
reading matter; here the arithmetic agrees with the rule. At 390px the
720px figure runs under the body copy and the Urdu line, and the worst
pixel under that line goes **5.09 → 4.47 — under the 4.5 floor**, on the
smallest and most fragile text in the hero. Below the gate nothing
changes and the ring stays exactly as it was.

**Above the gate it costs nothing at all**, and that had to be measured
twice because the first probe was wrong. Sampling each line's **element
box** reported the h1 falling 9.28 → 7.46 at 1280 — which is the
`.hero h1 em` lesson again: `.hero h1` is capped at `10.5em`, so its box
runs to 882px while "A library of" is 713px of ink, and the sampler was
reading empty box. Sampling the **ink rectangles** off a Range instead:

```
            eyebrow   headline   English copy   Urdu line
  1280px     11.09      10.09        7.76          9.28     ring and rosette alike
  1440px     11.23      10.23        8.08          9.31     identical
  1920px     10.95      10.23        8.08          9.17     identical
```

Identical to two decimal places at every width. **A ratio that moves on
a line the figure cannot reach means the probe is measuring the wrong
rectangle.**

### A stagger needs something to stagger, and these icons arrived alone

**The category icons were each held back before drawing, for a group
that does not exist.** `drawIconsOnEntry` set `--draw-delay` from a
counter running for the life of the page, capped at `5 × 90ms`, on the
reasoning written in its own comment: *"a short stagger so seven of them
read as one movement rather than seven."*

Measured on the rendered page, **there are never seven**: eight icons —
one per category head plus the rulings' — sitting **270 to 1752px
apart**, with at most **two on a phone screen and three on a desktop**.
Every one of them arrives by itself, and was taking its delay from how
many had gone before, so the last three sat at the 450ms cap.

`animation-fill-mode: both` holds the *from* state through a delay, and
the from state here is `stroke-dashoffset: 1` — a fully dashed-off
stroke. So the seventh category's icon was measured **blank for 450ms**
after its heading entered view and not finished drawing until
**1,150ms**, sampled directly:

```
  t+0ms    dashoffset 1          t+450ms   dashoffset 0.96
  t+100ms  dashoffset 1          t+700ms   dashoffset 0.45
  t+250ms  dashoffset 1          t+1200ms  dashoffset 0
```

A heading with a missing icon beside it reads as a page still loading,
which is the opposite of what an arrival animation is for.

**Counted per arrival now** — the entries in one observer callback are
the ones that really came together — so an icon arriving alone draws at
once, and a batch still staggers.

**`revealOnEntry` keeps its running counter deliberately.** The recent
strip's cards are a row and were measured arriving in **one batch of
five on a desktop and two on a phone**, with delays `0, 70, 140, 210,
280`. That is a stagger with something to stagger, and changing code
that measures correct, to match code that did not, would be a change
with nothing behind it. The guard asserts the cards' delays beside the
icons' for exactly that reason.

### `.more-like` was set left-to-right and its sibling above it was not

**Eight Urdu posts ended with the way out pointing the wrong way.**
`.post-foot` holds one thing — `← All posts`, or `← All apps` — written
by two builders, and it inherited the piece's direction. On an Urdu post
that is `rtl`, so the `←` that is first in the source painted
**rightmost**: the foot read `All posts ←` with the arrow on the right,
pointing into the words rather than away from them, flush to the right
edge — directly above `.more-like`, correctly `ltr` and sitting left.

This is the fault `.more-like`'s own comment describes being fixed for:
*"the arrow in 'All of Islamic rulings →' mirrored to the front of the
phrase, pointing back at the words it was meant to lead away from."* The
fix went on one block and not on its sibling — the shape this file keeps
recording, `Ayn and hamza` named in one stack and not the other,
`.text-link` beside `.document-link`.

**`direction` alone, with no `text-align` beside it.** Both were
rendered and the screenshots are **byte-identical**: the alignment here
is inherited `start`, and `start` follows the direction. A second
declaration that changes nothing would read as load-bearing to whoever
touches it next.

**Not fixed in the builders.** Writing `→` for an Urdu page is what the
*back-link at the top* of a work page correctly does, and that mirror is
right there — "back" really is to the right in a right-reading page. The
foot is a different thing: it is the site's own way into its own index,
in the site's own English, which is the argument `.more-like` and
`.record-meta` already make. One CSS declaration, no page regenerated.

**It was found by checking an outside suggestion rather than by a
report**, and the probe written to check it was wrong twice over. A
sweep of 62 arrows across eight pages reported five faults: **four were
the builder doing it right** (an Urdu page's back-link is written `→`,
and a right-reading line paints it rightmost, which is correct), and
**one was the probe comparing an element's centre with its own centre**
when the arrow is the whole of the link's text. The real count was the
eight above, and none of them was among the five.

### A guard that could not fail, caught by the rule that exists for it

The rosette group's fourth assertion asked whether the fatāwā panel's
`background-image` **contained** the hero's. With the figure taken back
out the hero's reads `none` — and the rosette's own path carries
`fill='none'`, so the containment held and **the assertion passed on a
bare hero**. It compares the two `url()` values whole now. Nothing but
putting the fault back and watching the test stay green would have shown
it; the assertion read perfectly well.


### Scroll-driven animation arrived, and the reduced-motion block does not reach it

**The whole premium-motion question changed, and it changed in the
browser rather than here.** Motion on this site has always meant an
`IntersectionObserver` adding a class, because that was the only way to
start something when a reader reached it. Both engines now support
`animation-timeline: view()` and `scroll()` — checked in the container,
Safari's WebKit included, along with `:has()` and `scroll(root block)` —
so a thing can be driven by the scroll position **in CSS, with no script
at all, nothing added to any page and `common.js` not involved**.

That is strictly better by this file's own standards: no observer to
guard, nothing mounted, and a page that works with JavaScript off.

**But the reduced-motion block at the foot of `styles.css` does not stop
one, and that had to be measured to be believed.** It sets
`animation-duration: 0.01ms`, and a scroll-driven animation **has no
duration** — its progress is the scrollbar. Measured with `reduce` set:
a `view()` rule drew itself exactly as it did without, and sat at
`scaleX(0)` — invisible — while it waited. The reader who asked for less
motion got the motion *and* the hidden state.

**`auto` is the lever and `none` is the trap sitting next to it.** The
first fix was `animation-timeline: none !important`, which reads
correctly and is wrong: `none` detaches the animation from **every**
timeline, so it never runs at all, and `both` fill then pins it to its
**first** frame for ever. Measured at `matrix(0, 0, 0, 1, 0, 0)` — an
invisible rule, permanently, for exactly the reader who should be given
the plain page. `animation-timeline: auto` hands it back to the document
clock, where the duration line above finishes it at once.

```
                              out of reach    once reached    title
  reduce, with `none`           scaleX 0        scaleX 0      scaleX 0
  reduce, with `auto`           scaleX 1        scaleX 1      scaleX 1
```

**A progress bar is the exception and needs hiding, not finishing.**
`auto` completes a scroll-driven animation instantly, which is right for
a rule and a lie for a reading line: it would sit permanently **full**,
telling a reader they had finished something they had not started. That
one is `display: none` under `reduce` instead, and the comment says why
rather than leaving the inconsistency to be found.

**The same argument settles the unsupported engine, in the other
direction.** Where `animation-timeline` is not understood the
declaration is simply dropped, leaving a time-based animation of zero
duration filling `both` — so the element computes to its **end** state.
Checked by deleting the line and reading the transform back: `scaleX(1)`,
fully drawn. That is right for a rule, which is why the rules need no
`@supports`; and wrong for the reading line, which is why the reading
line is inside one. **A rule that fails to animate is a rule. A progress
bar that fails to animate is a false statement.**

### The site already owned the books, the pen and the manuscript

**The request was for book, pen and manuscript animations, and seven of
those drawings were already in the sprite.** `booklet`, `manuscript`,
`books`, `pen`, `nib`, `document` and `seal`, about 4KB for all fifteen
icons, no extra request — and they were drawn in exactly **one** place,
the homepage's category heads. A reader arriving straight at a piece from
a forwarded link never met one.

**`nib` and `document` were referenced nowhere at all**, shipped on every
page of the site and used by nothing. That is the same waste as a font
subset carrying glyphs no page holds, and the answer was the same: use it
or drop it. The nib is the mark at the end of a piece now.

**So nothing was drawn, imported or added.** No animation library — every
one of them costs more than this site's entire icon set — and no new
file. What was missing was not assets; it was the drawings being used
anywhere but the front page.

### A mark beside the kind is larger than the words, not smaller

`.category-icon` is `0.82em` and held under the cap height **on purpose**,
so that beside a heading it reads as a mark rather than a second heading.
Beside `.section-label` on a record page the same rule is wrong: the label
is 15 to 16px, so 0.82em is a **13px line drawing at 1.4 stroke**, and
rendered at the real size the booklet closes into a smudge — this file's
standing complaint about Nastaliq at 13px, arriving in a drawing instead.

0.82, 1.25 and 1.5em were drawn and **read together**. 1.5em is where a
booklet is plainly a booklet and the seal a seal. Same drawing, opposite
rule, because the thing beside it is a label and not a heading.

### A class borrowed to be found by a selector brings everything else with it

The end-mark was given `.category-icon` for one reason: `drawIconsOnEntry`
queried that class, and the mark had to be found. It arrived carrying a
size, a colour and a `margin-inline-end` of **8.82px** — which in a
right-reading article resolved to `margin-left` and put a mark meant to be
centred **4px off centre**, in both scripts, which is what said it was a
margin and not a direction fault.

This is the `.urdu` rule — *never put a class on something that has a size
or an alignment of its own; it brings both* — in a drawing rather than a
word. The fix is not to zero the margin: the dash belongs to `.icon-draw`
and never belonged to `.category-icon`, so the helper takes a **selector**
now and the mark keeps only its own class.

### An end-mark written as a paragraph is justified, and a lone glyph goes to the edge

Written first as `<p class="end-rule">`, which put it inside
`.post-body.urdu > p:not(.latin)` — **(0,3,1)** against the class's
(0,1,0) — so `text-align: justify` won and a single inline mark was driven
hard against the start edge of its line. It came out tight against the
right margin instead of centred, and it was **looked at** rather than
inferred.

It is a `div`. The end-mark is not a paragraph, the selector stops
matching, and nothing has to outrank anything. Same shape as the
alignment-class faults this file already records, with the cheaper fix
available because the element was ours to choose.

### A ruled line belongs under a section, and not under every heading

A rule under each **in-prose** heading is the manuscript's own way of
marking a section, and on the stocks article — 56 paragraphs, nine
headings — it gives a slab of Nastaliq some architecture. Rendered with
and without and read side by side before it was kept.

**The homepage's section headings were tried and refused.** Rendered, the
gold rule under *Scholarly works and research* sits a few centimetres
above the search box's own **2px gold edge**, which this file records
adding deliberately as the one drawn gold control on that page. Two gold
rules competing, in a page already separated into full-bleed colour
blocks. The idea was right and the placement was not, and only rendering
it said so.

**The title's rule is timed, not scrolled, and that is the one place two
mechanisms are right.** A record's title is above the fold, so `view()`
resolves to *already arrived* and would draw nothing. It gets a 0.9s
animation on load instead — where the reduced-motion block's duration
line does reach it correctly, which is exactly the difference from the
one below it.



---

### Five probes were wrong before one was right

Every suspicion raised in this sweep except three was the measurement,
not the page. Written down together because the rate is the point:

- **The strip marks the section above the one you are in.** `markPlace`
  counts a section as reached at `LINE = 150`, and the probe had parked
  the heading at 160 — **ten pixels short**. From a fair position all
  eight sections mark correctly, and the pill scrolls into view every
  time.
- **`.category-arrow` is 42px, under the 44 minimum.** The box is 44.
  The prober steps one pixel inside each edge, so it can only ever
  report 42 for a 44px control.
- **The recent strip's arrow cannot be tapped at all.** It was below the
  fold when `elementFromPoint` was asked.
- **`min-height: calc(100vh - 190px)` is the classic mobile trap.** It
  resolves to 654px and the shortest work page is 1,167px, so it never
  binds. A real trap in general; not one here.
- **The carousel's peek is 432px in landscape and 905px on a desktop**,
  against a documented constant 88. The formula measured the gap after
  the *second* card instead of the sliver of the first one that does not
  fit. Measured properly it is **88px at 320, 390, 620, 844, 1280 and
  1920** — the design holds exactly as written.

Three were real: the sticky bars in landscape, the self-link, and the
unmarked current page.

### The animations needed nothing, and that was measured rather than assumed

Asked of the whole set at four sizes and in both engines, after the
sticky change: the carousel advances on its own at 320, 390, 844×390 and
1280; the cards rise; **all eight category icons draw at every size**;
the section rulings go 0 → 1 as they are reached in portrait and in
landscape alike; the reading line fills; the end-mark and the kind mark
are present. Under `prefers-reduced-motion` the rulings are already
drawn and the reading line is hidden, in Chromium and in WebKit.

Worth recording as plainly as a fault: the answer to "what about the
animations on mobile" is **nothing**, and it is only worth saying
because it was measured.


### A sleep that is usually long enough, seen failing, and the fix that was worse

The icon-stagger guard scrolled the page in steps with a 160ms wait on
each, and was seen going red **once in eight runs** — in the group
*below* the one whose fault was being restored, which is the worst way
for a flake to show: it reads as the change under test having broken
something unrelated.

**The first fix made it fail every time.** It waited, at each step, for
every icon currently in the viewport to have drawn — and an icon only
half in view never qualifies, because `drawIconsOnEntry` observes at
`threshold: 0.5` with a `-12%` margin. So the condition was unreachable
at most steps, every one of them waited out its timeout, and the run
came back red three times out of three. Worse than the flake it
replaced, and shipped nowhere.

What works is one wait at the **foot** of the scroll, for a condition
that is actually reachable: every icon drawn. Three clean runs after,
against one failure in eight before.

Two things worth keeping. **A fix for a flake has to be run more than
once** — a single green run proves nothing about a fault that appears
one time in eight. And when a test change makes things worse, it goes
back out: the bar for a guard is not "it passed this time".


### The library arrives as you come to it, which is the first motion here allowed on content

**The homepage had nothing animated on arrival, and that is what the
request was about.** Asked for as *I want scroll animations in mobile*,
and measured before anything was written: the icons and the recent cards
each wait for a class a script adds as you reach them, and the **seven
category panels and twenty-seven rows that are the point of the page**
had no arrival at all. The fatāwā page's eight cards had none either.

So the panels and the ruling cards rise 12px and fade up as the reader
comes to them, through `animation-timeline: view()` — **no script,
nothing mounted, nothing observed, `common.js` not involved.** That is
what makes it safe to put on CONTENT rather than on decoration, which is
the line this file otherwise draws: none of the three cases can leave a
card invisible, because the no-JS case is CSS, the no-support case fills
to the END state, and `prefers-reduced-motion` hands it to the clock.

**A fourth property had to be asserted, and it is the one this rule
lives or dies by**: nothing is ever still fading where a reader is
reading. Measured as the worst opacity of any card whose top is in the
upper third of the screen, swept across the whole page at four sizes.

### `entry 0% cover 18%` measured both safest and most visible, after two wrong readings

```
  range                 worst in the upper third   faintest seen
  entry 0% cover 18%            1.00                   0.21
  entry 0% cover 30%            0.63                   0.12
  entry 0% entry 100%           0.86                   0.11
```

The shipped range is the one that never lets a card be faded where
anybody is reading **and** has the most visible arrival. Both halves
matter: the author asked for motion he could see, and a safe animation
nobody notices is not an answer to that.

**A view-timeline cannot be measured without waiting two frames, and
this cost two false accounts.** A scroll-driven animation is recomputed
by the compositor on the NEXT frame, so a probe that jumps the scroll
and reads `getComputedStyle` in the same tick gets the value from
*before* the jump. That probe reported:

- **content at opacity 0 in the middle of the screen** — a fault that
  would have been serious and was not real; and
- **`cover 18%` as invisible, bottoming out at 0.84** — which sent the
  rule to `entry 100%` for an hour on a number that was never true.

Two `requestAnimationFrame`s after each scroll is the whole fix. A
number that cannot be true — content at zero opacity in the reading
area, on a page that looks right in a screenshot — is the signal.

**`entry 100%` is wrong for a second reason worth keeping.** It ends
when the element has FULLY entered the viewport, and a panel taller than
the viewport never does — so on a phone held sideways, where every panel
is taller than the screen, the arrival would never finish. That is a
real fault the guard now catches, asserted separately from the
upper-third one because it is a different failure and not a second
sample of the same one.


---

### A range measured in the panel moves on the screen when the panel grows

**A range measured in the panel moves on the screen when the panel
grows.** The library's cards faded in over `entry 0% cover 30%`, tuned
so the fade finished about a quarter of the way down a phone. `cover` is
a percentage of the panel, and the panels grew: Posts reached 1,932px on
a phone, and `cover 30%` then finished its fade above the top of the
screen and left a card at 0.68 in the upper third of a phone held
sideways. The same number meant a fade still running 17% down the screen
for Posts and only 66% down for a short ruling. `entry 0% entry 75vh` is a
distance on the screen, which is what the rule was always about: still
fading no higher than 30% down on every page and size, 0.89 or better
wherever somebody reads.

The same week the icon stagger's guard went red for the opposite reason.
It asserted that no category icon ever carries a delay, which held while
every heading was a screen from the next. Then Apps arrived with one card,
its icon 271px above the next, both entered in one scroll step, and the
second was given 90ms — the code following its rule, "an icon that arrives
alone is not made to wait", and the assertion calling it a fault. It now
asks the rule: an icon with no other icon less than one scroll step above
it arrived alone and must have no delay. A whole screen was tried as the
window first and left two icons of eight to judge.

Both are the lesson "a guard tuned to the size of the library stops being
a guard" arriving twice more. The library grows; a test that names its
current shape will go red for growing.

### The theme change fades, and the fade is the browser's, not ours

20 December 2026, from a login design whose best idea was a soft change
from day to night. Here the Day/Night pill snapped: a reader at night
pressing Night got a flash of the whole light page first, and a reader
pressing Day got the reverse. Now the click runs inside
`document.startViewTransition`, a 0.4s cross-fade of the whole page
(`::view-transition-old/new(root)` in styles.css).

Why this way and not a `transition` on colours: a transition on every
token-coloured element is hundreds of animations, each finishing at its
own moment, and would touch every rule in the file. The view transition
is two pictures: the old one shown until the new one is drawn, so
nothing is ever invisible. Without the API, or with
`prefers-reduced-motion: reduce`, the change is instant as before.
Measured: under `reduce` the attribute is set in the same tick and no
`::view-transition` animation exists; without it the attribute is set a
frame later and the fade runs.

What was NOT taken from that design, on purpose: its soft raised-and-
sunken surfaces (grey on grey, low contrast, the card that does not look
like a card), and its progress dots, which belong to a form of steps,
and this site has none.

### "Reading in Jameel Noori" was said before it was true

20 December 2026, same review. Choosing Jameel in the `Aa` panel said
"Reading in Jameel Noori." at once, while the 6.5MB face was still on
its way and the page still in Mehr: seconds on a phone, and for ever
when the download failed, with no word of it. The line now says
"Downloading Jameel Noori, about 6.5 MB…", then which face the reader
actually has, or that it did not download and the page is still in
Mehr (`document.fonts.load`, skipped when `fonts.check` says it is
already here). A late answer is dropped if the reader has since chosen
Mehr. Measured with the font held back 2s, with it refused, and with a
change of mind mid-download; the failure line fits in two lines at 320px.
A control that is working must say so, as much as one that fails.
