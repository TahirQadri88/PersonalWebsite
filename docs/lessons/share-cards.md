# Lessons: Share cards

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds the link-preview pictures drawn per record: their size, fill, fonts and encoding.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### A share card is sized for a thumbnail, not for the 1200×630 it is drawn at

**A share card is sized for a thumbnail, not for the 1200×630 it is drawn
at.** WhatsApp renders the preview at the width of the bubble — about
265px on a phone, so roughly **0.22×**. Every size in `drawCard` has to be
divided by five before you judge it. The card once set its title at 62px,
which arrives as 13.7px against the 19px floor the site keeps for Urdu
everywhere else, and its kind label at 13px, which arrives as 2.9px.
The card is set in the site's own faces: a title in **Aslam**
(`cardTitleFont`), the same face `.record-title.urdu` uses and a Naskh,
whose counters survive the shrink where Nastaliq's hairlines close up; the
kind label in **Mehr** (`cardLabelFont`), the same Nastaliq `.work-kind`
uses. Both are self-hosted, so `ensureCardFonts` names them and the Worker
— which proxies every path through to the public site — serves them.
Two traps: DM Sans holds no Arabic at all, so a kind label handed to it is
drawn by whatever the system substitutes; and Aslam's one-pixel space
needs `--space-urdu-heading` put back, which on a canvas means placing the
words one at a time (`fillSpaced`), since `ctx.wordSpacing` is not in
every browser the editor gets opened in. The title size is **chosen by
measuring**, not from a character count — a count says nothing across
three scripts.

The title is justified, which on a canvas has to be done by hand: every
line but the last takes the gap that makes it exactly `maxWidth`. But
justification is the second move, not the first. **The size is stepped
down until every line but the last already fills `CARD_FILL` (0.72) on its
own**, and only then is the remainder handed out. At the size that merely
*fits*, `شیئرز کی شرعی` fills 59% of the measure and `اسبابِ سبعہ کی` 70%,
because the next word is long and will not go; stretching either opens
holes far worse than the short line. One step down each lands them at
about 95% and on one line respectively.

Both numbers came from drawing the cards and reading them, not from
arithmetic — a first-line-fill percentage said `pretty` beat `balance` for
the in-prose headings and it was wrong there too. **Screenshot the card.**

The trade this makes is deliberate and was the author's call: the shares
title now draws at 80px, which arrives as **17.6px** in a WhatsApp bubble,
under the 19px floor the rest of the site keeps for Urdu. A full line at
17.6px was judged to read better than a 59% line at 23.3px. If that ever
looks too small, bound the size loop — not the justification under it.

### Fill does not bound a hole; the stretch per gap does

**Fill does not bound a hole; the stretch per gap does.** The card's
title is justified by hand — every line but the last takes the gap that
makes it exactly the measure — and `CARD_FILL` (0.72) was the only bar
on it. That bar is about the *line*, and the fault is about the *gap*:
`Technology Shapes People` put **two** words on its first line, cleared
the bar at 81% fill, and handed the whole remainder to the one gap
between them — **7.5 times a normal space**, a bar of empty card with a
word at each end. `Zakat Calculator (v2)` had shipped the same way for
as long as its card existed, and nobody had reported it.

`CARD_STRETCH` is the second bar, and **2** was chosen by drawing all
thirty cards at 2, 3, 4 and 6 and measuring every one. The worst hole
on the site: 22% at the baseline, **7% at 2**, 10% at 3 and 4, 18% at
6. Not by reasoning about typography — three attempts to model
`wrapLines` in a script all got the measure wrong (it is
`CARD_W - margin*2 - 120`, not `CARD_W - margin*2`) and produced
confident numbers for the wrong card. **Draw the cards and measure the
pixels; the model is not the thing.**

### Tightening that loop is dangerous in a way that is not obvious

**Tightening that loop is dangerous in a way that is not obvious.** The
size ladder keeps the largest size that merely *fits* and only steps
down while looking for one that reads well — so a stricter bar makes
*more* titles fail every rung and fall back to the largest size, which
is the one that opens the widest holes. `ھیلو وین کا تہوار اور مسلمان`
sat on one line, gained the bar, and jumped to two stretched ones. The
fallback now keeps the size whose **worst gap is smallest** rather than
the first that fits. Any future bar added here has to fix the fallback
in the same breath.

### The guard reads the drawn card, not the code that drew it

**The guard reads the drawn card, not the code that drew it.** There
are at least three routes to a bad layout — the ladder, the fallback,
the justification — and a test aimed at one misses the others. So
`test/editor.mjs` decodes every committed card, finds the widest run of
columns with no ink inside the title band, and refuses more than 12% of
the title's own width. It names both faults at 22% when the old cards
are put back. The band matters: the byline and the domain share a row
at opposite ends of the card, so measuring their row reports a hole on
every card.

### A card is encoded by whatever browser published it, and one of them ignores the quality

**A card is encoded by whatever browser published it, and one of them
ignores the quality.** `cardBlob` asks `toBlob` for `'image/jpeg', 0.88`.
A publish from the author's phone came back with all 33 cards redrawn at
the same 1200×630 and **1,599KB → 2,802KB, +75%** — every one of them
about 40KB heavier. Reading the JPEG quantization tables says why: 0.88
gives a first row of `4 3 3 3 …`, and the published files carry
`1 1 1 1 …`, which is roughly q97. The code had not changed; WebKit has
historically ignored the quality argument to `toBlob`.

Re-encoded at q88 they are **1,737KB**, RMSE 0.63% against the published
ones, and the two are indistinguishable put side by side at the 265px
WhatsApp width — which is the only size anybody sees them at, and the
check that matters rather than the number.

Nothing is broken by the heavy ones: a reader fetches one card per link,
so it is 99KB instead of 58. It is the repository that carries the rest.
Expect it back after any publish from that device; the fix is one pass of
`convert -quality 88 -sampling-factor 2x2 -strip` over `files/cards/`.
Doing it inside the editor is not possible — the encoder is the browser's.

### An infographic is flat colour and sharp type, which is the one case JPEG loses twice

**An infographic is flat colour and sharp type, which is the one case
JPEG loses twice.** The charts in `files/social-media-posts-and-pamphlets/`
ship as **256-colour PNG at the author's native export size**, and every
part of that was measured rather than assumed:

- At 2160×2700, JPEG q86 is **436KB** against the source PNG's **325**,
  and it rings around the type. Quantised to 256 colours the same image
  is **137KB at a mean shift of 0.00/255** — the design has few distinct
  colours, so quantising costs nothing at all. Checked by eye as well, on
  the seal and on the smallest caption line, where nothing moved.
- **Downscaling makes it bigger.** Resized to the 1600px width the old
  files used, the same 256-colour PNG is **237KB** — resampling invents
  thousands of intermediate colours at every edge and PNG stops
  compressing. It costs fidelity too (0.17/255). So these do not get the
  downsample the calligraphy got; the rule there was about a photograph,
  and it does not generalise to flat artwork.

Twelve files at 1.41MB replaced eight at 2.33MB, with half as much again
in content. `IMAGE_FILE` in `common.js` already matched `png`, so the
gallery needed no telling.

### The arch card: chosen from drawings, centred by its ink

**The author chose the card from three rounds of drawn designs (30 December
2026), and the brief was his: it must be readable, visible and attractive
in a chat.** A cream arch on the deep green, the title in dark ink (#132019
on #f6efdf, about 15:1), the kind in red, the calligraphed name in
`--gold-on-light` under the title, the seal in gold low on one side and the
site's rosette faint in the opposite top corner. Dark on cream is what holds
at the fifth-size a WhatsApp bubble draws; a cream card is also the one that
stands out among dark previews and photographs.

The name SVG is drawn in the bright gold for dark grounds; on cream it all
but vanishes, so it is recoloured on a scratch canvas (`tinted`, a
`source-in` fill) — the same way the black seal PNG becomes gold.

**Centred, so balanced, not justified.** `CARD_FILL` and `CARD_STRETCH` went
with the justification. `balancedLines` finds the narrowest measure that
keeps the line count, so a title breaks into even lines instead of a full
one and a stub — a stub shows far more on a centred title.

**Centre the ink, not the baselines.** Centring the baselines put a
three-line Urdu title's last line on the name: Aslam's ے and tails fall
about 0.35 of the size below the baseline. The block is now 0.8 above the
first baseline to 0.35 below the last. The size ladder runs 104 → 54 and
allows four lines; the longest title (79 characters, Urdu) just misses the
height test at 54 and must still be drawn *balanced* in four lines — the
first fallback re-wrapped it greedily and left `کے جوابات` alone on a fifth.

The hole guard in `test/editor.mjs` now looks for dark ink, and only inside
the arch (x 250–950): outside it the green ground is as dark as the type.

The hole guard then caught the one thing balancing does badly: `روزے کے اہم
مسائل` broke into two two-word lines at 104px with the word spaces stacked
exactly above each other — a channel down the title, 13% against the 12%
bar. The fix: one line beats two at a larger size, down to 70% of it. Only
*one*: letting it also squeeze three lines into two shrank the English
fatwa titles to sizes that do not read at a fifth.
