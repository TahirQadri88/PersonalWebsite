# Lessons from this repository

This is the long memory of the project: every rule, every measurement and
every mistake that has been paid for here, kept **word for word**. It used
to be this one file, 6,290 lines long. It is now twelve files under
`docs/lessons/`, one per area, and this file is their index.

**It is a reference to search, not a document to read.** Before you change
an area of the site, search for that area and read only what comes back:

- `grep -rn "search box" docs/lessons/` finds one subject wherever it is.
- `grep -n "^### " docs/lessons/typography.md` lists one area's lessons.
- Or read the one file for the area below, which is now short enough to read.

Every lesson keeps its own `###` heading, which repeats the opening phrase of
the lesson underneath it, so each is findable by name. A comment elsewhere
that says "docs/LESSONS.md records…" means the lesson of that name, listed
below with the file it is in.

**A new lesson goes at the end of the file for its area.** If none fits, add
it to the closest and say so in its first line, rather than starting a
thirteenth file for one lesson.

The split was mechanical: the original ran in topic order, so it was cut at
the 25 places the topic changed, keeping every follow-up lesson beside the
one it continues, and the pieces reassemble the original byte for byte.

## [Content, records and pages](lessons/content-and-pages.md) — 18 lessons

Holds content.js and the records in it, ids, the generated pages for works, posts and apps, translation pairs (alsoIn) and seeAlso, and documents that carry their own design.

- One source of truth
- IDs are permanent
- Missing files are a normal state
- Escape user content
- The homepage's words live in content.js, and index.html is a rendering of them
- A post is a page, not a download
- A work or a fatwa also has its own page
- An app is a record with an app block, and its page is built from fields
- An app is opened, so its row opens it, and its page says who stands behind it
- The same piece in two languages is two records joined by alsoIn
- It is not only for posts, and three things said otherwise
- The href is '../' + ownPage, and the bare filename it replaced was a latent undefined
- x-default is the English page, on both sides
- seeAlso points one way, and that is the difference from alsoIn
- A title quoted as a reference keeps the serif, and .text-link takes it away
- A document with its own design is framed, not given the header
- A PDF's weight was its fonts, and the fonts can be cut without touching a word
- One file per record: records/ is the source, content.js is built from it

## [Typography and fonts](lessons/typography.md) — 96 lessons

Holds the faces and their coverage, Urdu and Arabic setting, justification and leading, the reading-face control, patch fonts, and the scripts a kind or a description is shown in.

- Typography is not cosmetic
- A font stack is a claim about coverage, and a claim is worth measuring
- Check a candidate by reading its cmap, not its reputation
- Prose is the serif; the chrome is the sans
- The hero costs 27px and the budget moved for it
- The suite could not have caught any of this, and still cannot see Gentium
- The same gap was in the sans all along, and nobody had re-checked it
- Order in a stack is not the same as a unicode-range, and the superscripts are where that bites
- Arabic inside an English sentence had no face at all
- And --font-arabic ended in a bare serif, which is not a typeface but a question put to the reader's machine
- Every probe in this repository had said the page was perfect
- The guard creates its own condition instead of inheriting one, and that is how the next thing was found
- open()'s context.route('https://fonts.g
- It is NOT fixed here, deliberately
- document.fonts.load() without its second argument is the subtlest trap here, and it had caught three faces
- files/cards/bustan-bani-amir.jpg was published that way
- How all of this was found, and the probe that had to be thrown away twice
- A width measured without the real font is not a width, and this cost a wrong comment before it cost anything else
- The hero name is graded, and 0.78 is a measurement not a taste
- The nav had two copies of its own words
- The chrome was reading at 0.71 of the prose on a phone
- Share and Print are drawn now, and the rule under them is 2px
- Every page asks for its fonts with one URL now
- ch is the width of the font's own zero, so a measure pegged to it moves when the face does
- English is justified from 760px up, and that bound is the gap not the fill
- own-edge had a mirror and it was missing for years
- Three things in that guard had to learn the difference, and each was caught by running it
- The group that should have caught this did not exist
- A control is not a prose block
- The share cards are not byte-identical between runs
- The mixed-script alignment was audited and is sound — and the hand-rolled probe that said otherwise was the thing that was wrong
- The cards were being drawn without their fonts
- A line can be marked inside, not only as a whole
- And the browser will make up an italic, which is the same bargain refused
- An in-prose Urdu heading is justified, like the prose under it
- text-wrap: balance elsewhere stays, and a measurement said otherwise once
- Mehr and Aslam carry Latin, and Mehr's had to be taken away
- That fallback was local(), and local() is a claim about the reader's device
- 78%, not 71%, and the number moved because the face did
- It makes the page lighter, which is the whole argument for it
- Its guard had to be moved twice, and the second move is the one that matters
- Ayn and hamza was named in --font-display and never in --font-urdu
- No Urdu paragraph on the site carries one yet
- A paragraph break has to be bigger than a line break, and in Nastaliq it was half of one
- Removing the justification was tried and is worse — keep it
- The leading was Mehr's and the face is Jameel's, and nobody moved the number
- The guard passed by 0.7% and that is a failure of the guard
- Print was left at 2.1 deliberately
- Jameel Noori is the Urdu face, and Mehr is what holds the page while it arrives
- The 3G row used to read 33.7s and that was impossible
- Nothing in the conclusion moves, and that is worth saying plainly so the correction is not read as a reversal
- Lighthouse scores these pages 55 and reports FCP as 37.4s. Ignore it
- Nobody ever waits to read
- The class is what makes that restraint real
- The negative assertion did not go away, it moved
- 'mehr' is stored, not an empty key
- The cost of the class, stated rather than hidden:
- A condition written twice came apart within a day
- Making it the default turned three assertions red in other groups, for one reason
- A seed that does nothing is the same family as a test that cannot fail
- It withholds the Latin letters, exactly as Mehr does
- That also corrects a number measured too early
- It is the whole font, not a subset, and that is the measurement too
- Offered where the reading matter is Urdu, which is not "wherever there is Urdu"
- The control that offers it was in the wrong category, and only one of its three faults was the wording
- Aa at the top of the piece, opening a panel that shows the two faces
- The one decision the whole panel is built around
- The picture is transparent, and that was found by looking
- margin-left, physical, for the same reason .own-edge-latin gives
- What the guard asserts beyond the fetch:
- The three cases hold
- The advice that prompted this was two-thirds right, and the third matters
- Gulzar was measured as the way out and is a real one, not taken
- What Amiri costs, for the record
- A class the editor writes must outrank the stylesheet's default, or the button is a lie — except where the class is the context leaking
- A kind is shown in the language the record reads in
- How a description is written, and it is not how a summary is written
- A description shown to a reader follows the piece, not the site
- A passage is set in the face its own words want, and for years the record chose instead
- scriptOf lives in common.js now, and that is the actual repair
- Mehr has no em-dash, and the patch was measured, looked at and not shipped
- That paragraph was right about the shape and wrong about the cost, and the dash is patched now
- Aslam is the face the paragraph above had costed, and it is the wrong one
- A file of its own rather than more code points on a face already here, and that was forced by measurement
- And DM Sans holds ↑ and ↓ and does not hold ← or →
- .text-link was handing Urdu to DM Sans, and the fix was already in the file for its sibling
- axe-core and Lighthouse were run over the live site and found almost nothing, which is worth recording as plainly as the faults
- A proofreading fault is not geometry either, and the suite could not see one
- Three things it had to learn, each from its own first run
- The search index is generated from a post's own words, so correcting a post leaves it disagreeing
- One claim from this round was withdrawn after checking the sources
- Lighthouse's own performance number is the one thing from this audit to ignore
- With each fault put back, one at a time:
- Urdu in a left-reading column
- Urdu and Arabic are never tracked, and an outside design skill is what made it a guard
- Quranic text is set in DigitalKhatt IndoPak, and the Madina component lost to it

## [The editor](lessons/editor.md) — 99 lessons

- A block's script may not disagree with the words in it, and "nobody chose this" is not the same as "Enter made this"
- tidy runs on every keystroke, so it has to carry the caret
- This is not a proven account of the report
- A typed space must be a space, not a no-break space — and this was the reported fault all along
- No published page was ever harmed
- What that cost, and the lesson
- Not every space that jumps is ours, though
- Every control in the bar acts on the range the box remembers, and the fix went on the thing they share rather than on the one that was reported
- And the half that is the whole complaint: four of the five ways a size could fail returned in silence
- A box you type Urdu into has to take the script too, not only what it writes out
- The editor has two addresses and only one of them can publish
- And on plain http it must not ask at all, which the paragraph above got wrong by omission
- Enforce HTTPS is on now
- The ticking of Enforce HTTPS was the other half and was not in this repository
- crypto.subtle does not exist in an insecure context, which looked like a fault in the new guard
- The guard needed a host, not a protocol, and that is why there is a resolver rule at the launch
- Signing out was impossible, and that is not a missing convenience
- What it does not do is the part worth writing down
- The lock-again assertion is a companion, not a guard, and says so
- The Worker's own header comment claimed a lock that is not deployed
- The toolbar's order is a claim about what is reached for while writing
- A control has to be able to show what it is holding
- A field the order in finish() forgets floats to the top
- The toolbar does not hide the caret, and scroll-padding-top is why
- A fatwa's answer is a numbered list, and the writing box had none
- An item is a p in the box and an li in the file, and that asymmetry is the design
- One function filled both, and teaching it the page broke the box
- display: block is what was eating the numerals
- urdu-points is declared rather than borrowed
- What this does not yet reach, said plainly
- The editor had no undo, and that is not a missing convenience
- What is remembered is the body text, not the box's HTML
- Buttons, pinned beside the rail rather than in it
- Raised, lowered, struck through, and Plain
- Three faults found by running it, not by reading it
- line-height: 0 is the whole of why the sup rule exists
- The rail is now at its limit, and that guard was re-argued rather than relaxed
- Two of the new guards could not fail, and both were caught the same way
- Two more of the new guards said nothing, and for two different reasons
- A divider and a link, which are the two of the four that a fatwa actually needs
- A divider is the box/file asymmetry a third time
- The guard found the fault that made it unusable
- A link is the one mark that carries something besides itself
- The crash-instead-of-fail lesson, in a third place
- Sub-points, and a bigger gap after a block
- An item's level is the box/file asymmetry a fourth time
- Two steps and no more
- The box needs a second counter
- Extra space is one bounded step, not a menu of sizes
- And that class was a lie until the rule above it excused it by name
- The marker guard had to measure ink, and then had to look in the right place
- A group that adds to the piece changes what a later group counts
- The file→box direction was measured by nothing, and three attempts at it failed before one worked
- And it must compare the WORDS, not the box's innerHTML
- It found a real disagreement first, though
- Not reached, and not started:
- A guard that inspects only what is marked cannot see what is not
- Every narrowing above was forced by running it over the whole library, not reasoned out
- A footnote came down a step, and the pair moved together
- Print was left where it was
- An English paragraph on an Urdu page said nothing about itself
- The group that should have caught it reads p.urdu, p.arabic
- A git checkout undid the fix while the fault was being proved
- And one assertion in test/editor.mjs failed for its own reasons
- An outside design checklist was run over the site, and most of it did not apply
- Two of its three findings did not survive being measured, and one of those was mine
- What it was worth, stated plainly:
- A standfirst is a field, not the first block of the writing
- Its own margin rule was the RTL trap again, in one more place
- A fatwa answers a situation, not only a sentence, and there was nowhere to say what the situation was
- Four things about it were wrong on the day it shipped, and a review found all four
- Above the buttons at the author's word, and it costs two screens
- The register is carried by the ink, not the size
- A record can be named in two languages at once, which the standfirst could not express
- The guard that proves it and the guard that cannot
- A new field has to be added to writeRecord or a publish drops it
- A record carries the day it was last edited, and the editor stamps it
- A row says what it would open, and nothing new was added to say it
- Share and Print are mounted, not written
- A published page keeps the marks it was written with
- Writing is kept on the device now, and bodies being a plain variable was the one outstanding item whose absence destroyed something
- localStorage, not sessionStorage, and the difference is the case being guarded
- Offered, never applied, and that is the decision the whole thing turns on
- Cleared only by a publish that really committed
- The branch that fails silently is the reason this ranked first, and it is the one the guard is built around
- With each fault put back:
- The guard gets its own context
- A publish sent the whole library every time, and the Worker threw most of it away
- Word import reads the .docx, and fonts only name a role
- A ruling with its words on the page: a post that sits among the rulings
- A ruling's evidence is one passage, and a signature is one block
- The question stands on its own ground — decided after looking at four fatwa sites
- The audit by three hands, and what it changed
- Preview as published
- A table is one block, a row to a line
- A picture is a block, its bytes wait in memory, and its size is read back off the page
- The Mark menu writes every inline mark the site can show
- A table is made and changed in the box, through the file's own model
- A fatwa's signature is fields, printed outside the writing

## [Navigation and search](lessons/navigation-and-search.md) — 43 lessons

Holds the header, the rail, the search boxes, tap targets, galleries and file links, the sitemap, and the narrow and sideways phone.

- The site has three navigational surfaces, and two of them are new
- A page in the sitemap that nothing links to is an orphan
- The header is one function now, and nav-echo is not what a generated page wants
- Two lists name what a publish writes, and a page added to one is missing from the other
- A fatwa was linked through a redirect, and so was every record in the homepage's structured data
- site.proseBlock is in common.js because it has two callers
- A button says what it will do, and one of them never had
- And making the label say more broke the row it sits in
- Two guards were green while it was plainly visible, and that is the part worth keeping
- The general rule this is the third instance of: when a change makes a string longer, measure the box
- Measure a tap target by tapping it
- scroll-padding-top has to clear both sticky bars, and it never did
- A phone never sees a hover
- A search that filters as you type must not animate
- A record page is not a dead end any more
- Two ways a new test passed while the fault was there
- A rule added "for safety" was measured and taken out again
- A search box has to say that it is one
- A placeholder that is cut off says less than a short one
- The fatāwā page has a search, and the argument for it changed
- A search that filters a page you cannot see has done nothing
- It passes no behavior, and that is the one case where the stylesheet can reach a scripted scroll
- Anchoring was not enough on its own, and the rest was furniture
- The guard measures the title, not the card's top edge
- This one could not be proved with real keystrokes
- And raising the event directly was still not enough — the browser moves the page a second way
- A count over a filtered list must count the list
- The box opens a list of what it found, and the list decides nothing
- It is handed the cards, not their ids, and the href is why
- The kind was in a row and had to come out
- Escape is two steps, and the second one is the browser's
- A pointer left where it was clicked is not a bug in the page
- A standfirst reaches a work and a fatwa too, and for months it did not
- A picture is the gallery's, not the button row's
- Taking a picture out of the button row took its Download with it
- A guard tuned to the size of the library stops being a guard
- Restoring a fault only proves something if it lands in the right function
- Adding a work by hand means editing sitemap.xml too, and its page is missing until admin.html writes it
- Measure a tap target by tapping it, and that claim was withdrawn twice
- A phone turns sideways, and the fix for it was built and then thrown away
- A link to the page you are on is not a way anywhere
- A guard can encode the symptom instead of the rule
- The current page was marked for a screen reader and not for the eye

## [Motion and decoration](lessons/motion-and-decoration.md) — 40 lessons

Holds icons, the recent strip, scroll-driven arrival, staggers, the hero ornament and the marks, and every measurement of what moves where somebody reads.

- Icons are drawings, and they live in one sprite
- Motion is allowed on a decoration, never on content
- A shelf on the way past, not a screen
- The strip is in the file; only the controls are made in the browser
- Two reports, and they are the same report
- It is a carousel, and it used to be a conveyor
- The dots cost about 40px and the budget was raised to pay for it
- It advances on its own again, and autoAdvance moves the scroll position — not a transform
- The peek is derived, not left over
- The fade was erasing the hint it was meant to soften
- The last card snaps to end, and the track carries no right padding
- A scroll written in JavaScript is motion too
- A step button is a button, drawn as one
- A shelf that walks while nobody is watching has spent its motion to say the wrong thing
- The guard that already covered this was passing because of the fault
- A title is a heading in every script it is set in, and Latin was not
- The decoration outranked the action, in the one place this was never carried back to
- Area was the wrong quantity and the run said so
- A guard that crashes on the fault it is for is worse than one that fails
- The rail marks the section you are in, and moves only itself
- The one decoration on the site is the Zakat app's own geometry
- Three decisions, each of which could have gone the other way:
- The hero's right-hand half was empty and its ornament was not the site's own
- A stagger needs something to stagger, and these icons arrived alone
- `.more-like` was set left-to-right and its sibling above it was not
- A guard that could not fail, caught by the rule that exists for it
- Scroll-driven animation arrived, and the reduced-motion block does not reach it
- The site already owned the books, the pen and the manuscript
- A mark beside the kind is larger than the words, not smaller
- A class borrowed to be found by a selector brings everything else with it
- An end-mark written as a paragraph is justified, and a lone glyph goes to the edge
- A ruled line belongs under a section, and not under every heading
- Five probes were wrong before one was right
- The animations needed nothing, and that was measured rather than assumed
- A sleep that is usually long enough, seen failing, and the fix that was worse
- The library arrives as you come to it, which is the first motion here allowed on content
- `entry 0% cover 18%` measured both safest and most visible, after two wrong readings
- A range measured in the panel moves on the screen when the panel grows
- The theme change fades, and the fade is the browser's, not ours
- "Reading in Jameel Noori" was said before it was true

## [Colour and theme](lessons/colour-and-theme.md) — 31 lessons

Holds tokens, the two golds, the night theme and its control, the four kinds of colour literal, and contrast.

- The day/night control is a pill in the FOOTER, and the footer was forced by measurement
- What that costs, said rather than hidden:
- Three states, not two
- theme.js exists for one reason and is in <head> for one reason
- Lapis has a job, and "a third colour" without one is decoration
- The pill changed the ground under itself, and the guards caught all three consequences before any of it shipped
- The tap target was 24px by the box and 49px by the finger
- Changing a builder means regenerating what it writes
- A filter: chain is the THIRD kind of colour literal, and neither earlier sweep could see one
- And the hero em reported 1.02 and the page was perfectly fine
- The pale green at night was arithmetic, and arithmetic picked the one cool note in a warm page
- The two gold-leaning candidates were the ones to refuse, and that is a rule rather than a preference
- The first comparison could not be judged and that cost a round
- The night theme was legible everywhere and the design was gone, which no contrast sweep can see
- A box-shadow is the FOURTH kind of colour literal
- It cannot be answered with fill, and that is arithmetic
- The first value for the slab was worse than what it replaced, on one of the two counts
- Two more dual-role tokens, which is the third and fourth time
- Daylight is byte-identical through all of it, and that was proved rather than asserted
- The whole night theme was unguarded in test/homepage.mjs
- A ground that does not change theme must not carry contents that do, and the hero broke that in every element it has
- The call to action is the one that mattered
- 1.02 is the same luminance as the ground behind it
- The fix for the inks is a deletion
- The guard is the general rule rather than the button
- Weight is a design decision, and the test measures it
- Space between sections is a ratio, not a number
- Colour contrast, and it had never been measured
- What reasoning about contrast missed
- Where the walk meets a gradient it stops, and says so
- 46 distinct hex literals in styles.css, 11 of them tokens

## [Share cards](lessons/share-cards.md) — 7 lessons

Holds the link-preview pictures drawn per record: their size, fill, fonts and encoding.

- A share card is sized for a thumbnail, not for the 1200×630 it is drawn at
- Fill does not bound a hole; the stretch per gap does
- Tightening that loop is dangerous in a way that is not obvious
- The guard reads the drawn card, not the code that drew it
- A card is encoded by whatever browser published it, and one of them ignores the quality
- An infographic is flat colour and sharp type, which is the one case JPEG loses twice
- The arch card: chosen from drawings, centred by its ink

## [Browsers, focus and print](lessons/browsers-focus-print.md) — 12 lessons

Holds WebKit, focus rings, print, and reviews and audits run over the site.

- The site runs on WebKit, and that had never been checked
- Nothing is broken there, which is the result worth recording
- A pixel diff was tried first and is the wrong instrument
- The reading-face control was stranded on every work with no date
- The guard asserts the structure, not the percentage
- The focus ring collapsed the two golds
- Found by tabbing the page, which nothing here had done
- The search box showed focus by swapping one gold for another
- Paper got the furniture, and this file had said twice that no printed page was ever looked at
- With each fault put back, one at a time:
- Two things were looked at and left for the author
- And one claim of mine was withdrawn before it reached him

## [Tests and CI](lessons/tests-and-ci.md) — 9 lessons

Holds the browser suites, flakes, which suite to run, and the workflows that run them and publish the site.

- An assertion that passes in every state, labelled rather than kept
- A second flake, found by running the suite rather than by reading it
- Two commands must not edit the same file at once
- The suites, and which one to run
- Put the fault back once, and watch the new test fail
- A sleep that is usually long enough is a flake with a timer on it
- They are quick, and they should stay quick
- The browser suites run in CI, and main was red until they did
- The site is published from a copy, not from the branch

## [The Worker and security](lessons/worker-and-security.md) — 25 lessons

Holds the Cloudflare Worker the editor publishes through, its locks and headers, the sign-in, the Content-Security-Policy, and version pins.

- A change to worker/ deploys itself now, and it did not always
- The passphrase latch is gone, and it was the fail-open shape this file already warns about
- Requiring the session was not enough, and the guard caught it
- It took the test suite's only way in with it, and the replacement is better than what it replaced
- Two groups need a context with nothing planted, and that is forced rather than tidy
- The hash check grepped for the word and failed on the comment explaining its own removal
- And a group that changes a served file owns putting it back
- The Worker sets the headers GitHub Pages cannot
- The pass-through was handing the sign-in to GitHub's edge
- A written error names its remedy; an unforeseen one must not describe itself
- A Content-Security-Policy rides in the page, because it has nowhere else to ride
- What it is worth, said rather than implied
- Reaching that cost four inline onload="this.media='all'" attributes, which are scripts
- admin.html deliberately carries no policy, and the guard asserts its absence so it reads as a decision
- Five copies of one policy, so the walk that guards the font URL guards this too
- The regeneration is the proof that it is faithful: 37 files, 37 insertions
- The policy's first real act was to break the test suite, and that was the proof it works
- With each fault put back, one at a time:
- Playwright is pinned, and to the version that was measured
- The deploy action that receives the key is pinned to a commit
- What the audit left for the author, and none of it is in this repository
- The Worker's two locks are both required, and one of them was not
- An error should name its own remedy
- A change to the Worker's writable list is a change to what the editor may touch
- Three version numbers, and what each one guards

## [Outstanding](lessons/outstanding.md) — 6 lessons

Holds what is still to do, in the order risk says.

- What to do next, in the order risk says rather than interest
- 1. ~~Nothing saves a draft~~ — done, 17 November 2026
- 2. A fatwa cannot be written at all
- 3. The attestation block
- 4. Dates for the twenty-two works
- 5. Only when something else needs the toolbar

## [Archive](lessons/archive.md) — 2 lessons

Holds the notes that used to sit in CLAUDE.md's Layout block, and its unabridged original front matter.

- share-card.html and share-card.png
- files/fonts/
