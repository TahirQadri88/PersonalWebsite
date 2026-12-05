# Lessons: Colour and theme

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds tokens, the two golds, the night theme and its control, the four kinds of colour literal, and contrast.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### The day/night control is a pill in the FOOTER, and the footer was forced by measurement

**The day/night control is a pill in the FOOTER, and the footer was
forced by measurement.** It went in the header first, which is where a
theme control usually lives — and the header cannot take it. Measured:
at **320 and 360px no nav link showed at all**, and at 390 only Author
where Author and Contact both had. This file's own rule is that no width
loses a link it had, and a reading setting is not worth a way out of the
page. The footer is where the site already says how it is set — *Urdu
set in Mehr Nastaliq Web* — so a control for how it is set belongs
beside that sentence.

### What that costs, said rather than hidden:

**What that costs, said rather than hidden:** a reader who wants to
switch has to reach the foot of the page. That is affordable only
because `prefers-color-scheme` already serves everybody who has not
overridden — unlike the reading face, which had to be offered before the
writing because it spends 6.5MB of somebody's data.

### Three states, not two

**Three states, not two.** A toggle cannot say *follow the device*,
which is the state most readers should be in. Auto **clears** the key
rather than storing a third value: a stored 'auto' is a claim about the
device that stops being true the moment the device changes — and this
file already records the mirror of that, where clearing the key handed
the reader back to the default and a tap meant to turn something off
lasted one page load.

### theme.js exists for one reason and is in <head> for one reason

**`theme.js` exists for one reason and is in `<head>` for one reason.**
The stylesheet already answers everybody who has not chosen; this only
writes an override. It has to run before the first paint, because
`common.js` is one parser-blocking script at the END of `<body>` — a
reader who asked for night and gets a flash of cream has been given
exactly the thing they asked not to have. It is a FILE rather than two
inline lines because the pages carry `script-src 'self'` with no
`'unsafe-inline'`: the policy doing its job, at the cost of one small
same-origin request. **404.html is deliberately excluded** — its own
policy is `script-src 'none'` and the browser would refuse the tag
outright; it follows the device only, which is the right cost on a page
nobody should reach.

### Lapis has a job, and "a third colour" without one is decoration

**Lapis has a job, and "a third colour" without one is decoration.**
Gold stays the site's own voice — its labels, its rules, its own
actions. Lapis marks a **crossing**: this piece exists somewhere else,
here is where to go. Three call sites, which is the whole of that
register: the cross-language link, *See also*, and the mark under the
category pill you are standing on. Deliberately **not** `.more-like li
a` — that is a record's own title quoted as a reference, and this file
already records why it sets no font-family either. The words are the
author's, not the site's, and tinting them is the same mistake in
colour.

### The pill changed the ground under itself, and the guards caught all three consequences before any of it shipped

**The pill changed the ground under itself, and the guards caught all
three consequences before any of it shipped.** A light pill on the dark
footer takes the ring meant for the footer, and gold-on-dark measures
**1.36** on cream — the two-golds rule arriving exactly where this file
says it does. A **translucent** `rgba()` ground then made 18 elements
uncompositable, so the contrast walk silently skipped them and the
count assertion went from 31 to **49**: a guard that counts what it
matched is what turns that into a failure rather than a gap. And the
first fix for the ring was **wrong in a way worth keeping**: the
reasoning was "the ring is drawn on the gold fill, so it must contrast
with gold", and `outline-offset` puts the ring OUTSIDE the button, on
the pill's own ground — forcing it dark measured **1.16**. Ask what a
ring is drawn *on*, and the offset is part of the answer.

### The tap target was 24px by the box and 49px by the finger

**The tap target was 24px by the box and 49px by the finger.** Measuring
the box called a healthy control broken, which this file already records
costing a withdrawn claim once. `elementFromPoint` walked out from the
centre says 49x49, and neighbouring pads meet rather than overlap, which
is why widening the pad does nothing for the width and widening the
button does.

### Changing a builder means regenerating what it writes

**Changing a builder means regenerating what it writes.** Four builders
now emit `../theme.js`, so all 37 generated pages were out of step the
moment that landed — *the fatawa page is the fatawa page in the branch*
failed, which is the guard for exactly this. They were rebuilt through
the editor's own `Files…` rather than by a pattern, because when a
hand-edit touches a generated region the generator decides. The diff is
**37 pages, one added line each, zero removals**, which is better
evidence than any assertion that nothing else moved.

### A filter: chain is the THIRD kind of colour literal, and neither earlier sweep could see one

**A `filter:` chain is the THIRD kind of colour literal, and neither
earlier sweep could see one.** Both seals are a black-ink PNG tinted by
arithmetic — `.brand-mark` to `--gold-on-light`, `.intro-mark` to
`--moss` — so at night they kept their daytime colour and the big seal
went nearly invisible on the dark ground. Reported from a phone, which
is how the hex literals and the `rgba()`s were found too: **three kinds
of literal, three sweeps, and each one only looked for the kind the
previous fault had been.**

A chain can be a custom property, so `--mark-brand` and `--mark-intro`
follow the theme like everything else rather than needing a second rule.
The night chains were **solved by rendering and reading the pixel**, the
way the comment on the originals says the first ones were: within 6 of
765 on target. Measured after: the brand mark goes to **10.37** ink
against ground at night and the big seal to **5.41**, and the light
chains are byte-identical to what shipped, so day is untouched.

### And the hero em reported 1.02 and the page was perfectly fine

**And the hero em reported 1.02 and the page was perfectly fine.** The
pixel probe clips the element's box, and `.hero h1 em` overlaps the line
above it — so it sampled *"A library of"*, which is cream, against the
em's own cream-gold. Clipped to the em's own line it is **9.77 at night
and 7.78 by day**. This file's own rule, arriving for the third time in
one sitting: a ratio near 1.00 on text means the probe is wrong, not the
page. The night sweep is also the reason it needed checking at all — it
SKIPS the 49 elements on gradients, so the whole hero had never been
measured at night until it was done by pixel.

### The pale green at night was arithmetic, and arithmetic picked the one cool note in a warm page

**The pale green at night was arithmetic, and arithmetic picked the one
cool note in a warm page.** `--moss` is the night theme's accent ink — the
document links, the back link, a link inside prose — and through
`--mark-intro` it is also what tints the big seal on the author page. It
was solved to a lightness and left there, never looked at. The page it
sits in is a warm dark green (`#17211C`) under warm cream text
(`#E2DED5`), all of it around hue 42; `#8FB3A2` is hue 155, and beside
that ground it reads aqua rather than quiet.

Settled the way every colour here is settled, by **rendering candidates
and looking at them**. The first round varied hue alone at matched OKLCH
lightness, and picked `#A1A890` at hue 120 with the chroma *down* — which
came back as **dull**, and was. That is the finding: **warming it was
half the answer and taking the chroma out was the wrong half.** The fault
was never the hue on its own, it was a pale colour with nothing in it, and
a second round at raised chroma and lightness is what reads warm *and*
alive. `#B0C794` — hue 128, chroma 0.040 → 0.075 — was that round's
answer, and it came back **dull in its turn**. It was still a pale colour:
the chroma had gone up and the **lightness had not**. `#BBDF99` is
L 0.80 → **0.86** with chroma 0.075 → **0.100**, and that is what shipped.
Three rounds, and the lesson only arrived on the third — *warm* was one
axis, *chroma* a second, and **lightness** the one never moved. The two
yellow-leaning candidates beside it were refused again, for the reason
below.

### The two gold-leaning candidates were the ones to refuse, and that is a rule rather than a preference

**The two gold-leaning candidates were the ones to refuse, and that is a
rule rather than a preference.** `#C5C184` and `#C5CB82` look lively
beside the rest and sit a few points off `--gold-on-dark`, so they would
make a **second gold** out of a palette that keeps exactly one: gold is
the site's own voice and lapis marks a crossing, each with its own job.
A third colour that reads as gold without being gold takes a job away
from both.

### The first comparison could not be judged and that cost a round

**The first comparison could not be judged and that cost a round.** The
candidates were rendered on the author page and the only thing varying in
frame was the **seal**, which is a thin-stroke line drawing — at that
weight six greens look like one green, and the grid was sent anyway. What
settled it was a flat **swatch** beside a link and a line of prose on the
real night ground: side by side there, the dull one is obvious in a
second. Match the sample to the question — *is this colour dull* is
answered by area, not by a hairline.

Worst ground is `--paper-warm` at **6.76**, against the mint's 5.40 and
the dull sage's 5.03, so the livelier colour is also the more legible one.

The seal's `filter:` chain had to be re-solved with it — the chain **is**
the colour on that element, which is the third kind of colour literal
this file records, and a value changed without its chain leaves the seal
at the old hue with nothing saying so. Solved by rendering a black pixel
through each candidate chain and reading the result back: error 0 of 255.

### The night theme was legible everywhere and the design was gone, which no contrast sweep can see

**The night theme was legible everywhere and the design was gone, which
no contrast sweep can see.** 780 text elements measured, none below AA —
and the site still read flat, reported as *make it stand out*. Contrast
asks whether a word can be read. It says nothing about whether a card
looks like a card.

Measured on the rendered page, both themes, the same selectors:

```
                              day      night (was)   night (now)
  ruling card off its slab   13.26        1.06          1.72
  the slab off the page      12.69        1.23          1.20
  recent card off the page    1.05        1.16          1.43
```

The site's design is light cards floating on a deep green slab. At night
those were two near-identical darks, and **all three ways a card can
stand up were silent at once**: the fill carried 1.06, `.ruling` has no
border of its own (it never needed one — in daylight the bright fill is
the edge), and its lift is `rgba(0, 0, 0, 0.16)` over a near-black
panel, which draws nothing whatever.

### A box-shadow is the FOURTH kind of colour literal

**A box-shadow is the FOURTH kind of colour literal**, after the hex,
the `rgba()` and the `filter:` chain — and it is the only one that
fails by *disappearing* rather than by coming out wrong. Three sweeps
had each looked for the kind the previous fault had been; none of them
was looking for a shadow. `--lift` and `--lift-raised` are tokens now,
and at night the lift is a hairline ring rather than a shadow, because
a shadow is a thing a dark ground cannot show.

### It cannot be answered with fill, and that is arithmetic

**It cannot be answered with fill, and that is arithmetic.** The night
page sits at Y=0.0135, so even a **pure black** panel is only 1.27 off
it, and from a panel dark enough to be a panel up to a card still light
enough to carry body text is about 1.8:1 in all. 13:1 is not available
at night and chasing it would cost the text. So the slab goes to the
floor and the card comes up — and the edge does the rest.

### The first value for the slab was worse than what it replaced, on one of the two counts

**The first value for the slab was worse than what it replaced, on one
of the two counts.** `#0C1711` crossed *under* the page and landed
nearer to it than it had been above: 1.23 → **1.11**. Going darker is
not the same as going further, and a token moved past the mid-point
needs the number read again rather than assumed. `#050B08` is at the
floor, keeping a trace of green deliberately: black is the absence of a
decision and the green is the site's identity.

### Two more dual-role tokens, which is the third and fourth time

**Two more dual-role tokens, which is the third and fourth time.**
`--on-dark-bright` was **ink** on a dark ground (the footer links, the
skip link) *and* the **fill** of four controls — the search box, the
list it opens, the reading-face button and its panel. Those want
opposite things at night, so the one control the whole library is
reached through was a **cream rectangle on a dark page**, identical to
its daylight self, on the homepage and the fatāwā page both. `--field`
is the fill now. And `--moss-deep` was the deep slab *and* the fill of
four raised controls (the dark button, the skip link, the theme pill),
which at night want the opposite again — a panel recedes where a button
stands up. `--panel-deep` is the slab. **Ask of every token whether it
is ink, a ground, or a control's face; a token doing two of those
cannot have one night value.**

### Daylight is byte-identical through all of it, and that was proved rather than asserted

**Daylight is byte-identical through all of it, and that was proved
rather than asserted**: every element on five pages walked for
background, colour, shadow and border against the previous stylesheet
served from an overlay — **1895 elements, 0 differing**. That is what
says the new tokens are a split and not a change.

### The whole night theme was unguarded in test/homepage.mjs

**The whole night theme was unguarded in `test/homepage.mjs`**, because
every other assertion in that file opens a default context, which is
light. The new group opens a dark one, asserts **that the dark context
really took** before concluding anything from it — the Save-Data seed's
rule — and measures the three separations plus the lift. Its floors sit
between the fault and the setting rather than on today's numbers.

With each fault put back, one at a time: the flat surfaces **2**, the
black shadow **1** (naming the shadow it read), the cream search box
**1**. Suite **476 → 481**.

### A ground that does not change theme must not carry contents that do, and the hero broke that in every element it has

**A ground that does not change theme must not carry contents that do,
and the hero broke that in every element it has.** Reported as *hero
colors and design*. The hero is a photograph and a gradient: dark in
daylight and dark at night, the one surface on the site whose ground
genuinely never moves. The night block dimmed the whole `--on-dark*`
family — eight inks — **and** `--hero-a/b/c` beneath them, together. The
contrast between them barely moved, so **no sweep could see it**: 780
elements measured, none below AA, and every colour on the front door a
step muddier than it should be. That is what a reader means by dull, and
it is not a contrast fault.

### The call to action is the one that mattered

**The call to action is the one that mattered.** `.button` reads
`--button-face-warm`, which flips — correctly, because everywhere *else*
a button sits on cream that really does become dark at night. On the hero
it does not. Measured against the hero's own painted pixels, sampling the
fill away from its own glyphs:

```
  Browse the works, against the hero around it
    day     7.26 worst   10.46 best
    night   1.02 worst    1.22 best
```

### 1.02 is the same luminance as the ground behind it

**1.02 is the same luminance as the ground behind it.** The site's primary
action was readable at night only by its own words. The first sample
taken was `1.89`, and that number was wrong: it read the *centre* of the
button, which is its own text. Sample a fill away from its glyphs.

### The fix for the inks is a deletion

**The fix for the inks is a deletion**, which is the best kind: the
`--on-dark*` family, `--hero-a/b/c` and `--gold-pale` are simply not
redefined in the night blocks any more, so they keep the values that were
always right for a dark ground. 24 overrides removed. The button is two
tokens **pinned on `.hero` itself** rather than a second button rule —
the region states what it is, and the rule that draws the button is left
alone and cannot drift from it.

### The guard is the general rule rather than the button

**The guard is the general rule rather than the button**, and it names no
value, so it holds whatever the hero is next painted in: open the hero in
both schemes and compare every element's background, colour and border.
Ten of ten changed before; nothing changes now. Restoring either fault —
the pin removed, or two of the dimmed inks put back — reports it.

Measured after: the hero is **identical in both themes, 0 of 10 elements
differing**, and daylight across five pages is byte-identical through all
of it, **1895 elements, 0 differing**.

The footer is the same kind of surface and was the same fault in
miniature; its inks are fixed now too. Its *ground* still shifts four
points, which is left deliberately — a ground may move, and this one is
what the theme pill's pressed state is drawn against.

With each fault put back: the hero pin **1**, the dimmed inks **1**.
Suite **481 → 483**.

### Weight is a design decision, and the test measures it

**Weight is a design decision, and the test measures it.** The homepage was
961KB: a decorative 518KB PNG inside the collapsed bio, and two fonts
shipped as TTF. It is ~320KB now — the fonts are woff2 (58% smaller,
measured), and the calligraphy is written at 840px and 64 colours, which is
17.6KB against 517.8KB and costs a mean shift of 0.55/255 on flat ink.
`test/homepage.mjs` reads all three off the filesystem, so none of them can
creep back. The full-resolution `*-source.*` files are **kept**: nothing
serves them, they cost a visitor nothing, and after the downsample above
they are the only originals left.

The three patch faces are the only things added to that since, and what
each page actually fetches was **counted off the wire**, not reasoned
from the stacks — the first version of this paragraph guessed and got it
wrong. The homepage pulls `latin-marks-sans` at both weights (11.9KB, for
the hero name at 700 and the footer at 400) **and** both weights of `ayn
and hamza` (1.3KB), and does **not** pull `superscript-digits`: 13.2KB of
patch in all. A post pulls `latin-marks-sans` at 400 only, the ayn patch,
and `superscript-digits` (1.4KB) — 9.2KB. That asymmetry is the
`unicode-range` doing its job, and it is why one of these cannot be
weighed by its size on disk. Each has its own cap in `test/homepage.mjs`
beside the reason it exists.

### Space between sections is a ratio, not a number

**Space between sections is a ratio, not a number.** `--block` sets the
vertical padding on the four full-bleed sections; `--block-tight`
(`clamp(34px, 3.6vw, 54px)`) is its companion and is read by the
recently-updated strip alone. That strip is a band *between* two
sections, not a section: at `--block` its own 93.6px stacked against the
introduction's 93.6px and put 187px of nothing between the last line of
the introduction and the first card. Nothing else reads either one.

`--block` was `clamp(56px, 8vw, 118px)`, which gave 236–283px between
sections at 1440 — 15 to 18 body lines — against 30px between the
category cards inside the library. Nine to one is what made the page read
as separate slabs; three to five is the usual range. `6.5vw`/`96px` brings
a desktop to 209–240px and leaves a phone untouched, where the 56px floor
already wins. Judge any change to it against the 30px card gap, not on
its own.

### Colour contrast, and it had never been measured

**Colour contrast, and it had never been measured.** `--gold-on-light`
and `--gold-on-dark` are two different values for a reason. Do not
collapse them into one — and the numbers are here now rather than the
assertion alone: gold-on-light is **5.33** on the page and **2.38** on
the moss panel; gold-on-dark is **8.35** on the panel and **1.52** on
the page. Each fails where the other works, which is *why* there are
two, and the guard asserts that failure as well as the pass. An
assertion that only checked each one on its own ground would stay green
if somebody made them the same colour.

### What reasoning about contrast missed

**What reasoning about contrast missed.** Every colour on six pages was
walked — the element that owns the text, its real background composited
up through the ancestors — and **858 text elements** measured. One thing
failed: `.record-meta > span`, the `·` separators, at **1.97:1**. Inside
`4 FILES · ENGLISH · 28 SEPTEMBER` that is a separator nobody can see,
so the line reads as one run of words.

The obvious repair does not survive the arithmetic, and that is the part
worth keeping. Keeping the hue and saturation and lowering the
lightness, the first value clearing 4.5 on all four creams the line
lands on is `#636D63` — and `--muted` itself measures 4.88 to 5.70 on
those same four. **There is no colour at 12px that is both legible and
visibly quieter.** So the rule is gone rather than retuned, and the dots
take the colour of their own line.

### Where the walk meets a gradient it stops, and says so

**Where the walk meets a gradient it stops, and says so.** Seven
elements sit on the hero's photograph, where no declared colour
describes the ground and a composited ratio would be a fiction. Those
were measured by **hiding each line, screenshotting the backdrop and
reading three hundred pixels under it** — worst pixel, not average:
eyebrow 9.83, h1 9.42, hero copy 6.82, the Urdu line 5.33, the gold
`em` 7.87, the graded name 11.87. The guard counts them and skips them;
repeating that in the suite would need a screenshot per page.

Two of those numbers were wrong on the first pass and impossible on
their face, which is how they were caught. `h1` read **1.26** because
the heading was made transparent and its inner `<em>` keeps its own
colour, so the sample read the em's own ink. And a second script
reported the dark panel as `#15342B on #15342B`, ratio **1.00**, seven
failures — it did not walk up to the ruling cards' own light background.
**A ratio of 1.00 on text means the probe is wrong, not the page.**

### 46 distinct hex literals in styles.css, 11 of them tokens

**46 distinct hex literals in `styles.css`, 11 of them tokens.** That is
the structural finding behind the separator: the fault lived in a
one-off literal rather than in the system, which is also why nothing had
ever questioned it.

## The file button's night face is its own token
Measured by the colour audit: the "Read the PDF" button was `--moss-deep` at night, 1.23 against the page ground — a
tinted strip, not a control. `--moss-deep` is also a GROUND (the header mark, the rulings slab), so lifting it would
have moved those too. `--file-face` is the button's own token: `--moss-deep` by day, `#234534` at night (1.55).

## The seal is drawn from the author's own vector stamp
A set of SVGs of the round stamp arrived (black, gold, maroon, white, and the name without its ring):
`files/images/stamp/`. The four `logo-circle-*.png` (favicon 32, header and phone icon 180, 512, 1024) are now
rendered from `stamp-black.svg` — black ink on transparency, the circle at 92% of the square as before — so every
page and the `--mark-brand` / `--mark-intro` filter chains that turn the black into gold and green keep working with
no markup changed. Looked at in the header by day and night and in the introduction. The link-preview cards already
drawn were not redrawn; a card drawn from now on takes the new seal.
