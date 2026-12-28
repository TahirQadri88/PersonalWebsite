# Lessons: The editor

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds admin.html and admin.js: the writing box and its toolbar, fields and writeRecord, drafts kept on the device, addresses and HTTPS, and what a publish sends.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

### A block's script may not disagree with the words in it, and "nobody chose this" is not the same as "Enter made this"

**A block's script may not disagree with the words in it, and "nobody
chose this" is not the same as "Enter made this".** `guessed` in
`admin.js` is the set of blocks whose script came from the line above
rather than from anybody, and `adoptScript` lets the first Urdu letter
turn such a line round. It was written for the line after an English
citation and it fixed that. What it did not cover is a block that was
never a guess — one read in from the file, or rebuilt after a paste, or
marked English by hand and then emptied. Put the caret in one, type
Urdu, and the line stays left to right for good. Every Urdu piece here
ends in English references, so it is one tap away.

The reader's word for that state is *the space bar deletes my word*. It
does not: the text is always right, measured with plain keys and with
IME composition both. What moves is the caret — a space at the end of
right-to-left words inside a left-to-right block is a neutral character
and takes the block's own direction, so it lands past everything just
typed. Measured across four keystrokes it went **52, 83, 52, 116**:
bouncing between the column's left edge and the middle. Corrected, the
same four give 315, 320, 292, 297 — marching leftwards, identical to a
block that was right all along.

`correctScript` closes it, and the narrowness is the whole design:
**Latin into Urdu or Arabic only, and only on the majority `scriptOf`
counts.** Three Urdu letters typed into an English reference entry still
leave it English — *a line read in from the piece keeps the script it
was saved with* is a real rule and still passes. A line that is
*nothing but* Urdu was never a decision. The other direction stays a
decision with a button behind it: an English term inside an Urdu
sentence is a term, not a change of language. And it reads
`state.language || prefer`, not the class alone — an unmarked block is
the piece's own language, which is what makes a marker unnecessary on
most of them; asking the element would have left every unmarked block in
an English piece out, and written a marker onto every block of every
Urdu post on first edit.

It waits for `compositionend` rather than running on `input` while a
soft keyboard is mid-word. Replacing the element an IME is composing
inside is how characters get lost, and the author writes on a phone.

### tidy runs on every keystroke, so it has to carry the caret

**`tidy` runs on every keystroke, so it has to carry the caret.** It
turns anything that is not one of the blocks — a bare `div`, loose text
at the box's level — back into a paragraph, and it replaced the node and
restored nothing. Every other place in the file that replaces an element
measures the caret in characters first and puts it back:
`setBlockField`, `adoptScript`, `turn`. This one did the surgery and
dropped the selection **out of the writing box entirely**, which is what
the test reports with the fix taken out again.

A desktop almost never reaches the replacing path — well-formed blocks
leave nothing to tidy, which is why typing whole paragraphs a key at a
time through all twenty-one blocks of the Urdu post never showed it. A
soft keyboard does: Chrome on Android wraps what you type in a `div` of
its own whenever it dislikes the block structure. Then the caret was
gone and the next key landed wherever the browser had left the
selection.

### This is not a proven account of the report

**This is not a proven account of the report**, and it should not be
written up as one. The symptom could not be reproduced with key events
anywhere in that post — every space measured a clean +5px, wraps
included. What it is, is an unambiguous defect on the path every
keystroke takes, whose failure looks exactly like the thing being
described. `caretChild` is the one helper it needed: `caretBlock`
answers only for an element, and loose text is precisely what `tidy` is
there to clear up.

### A typed space must be a space, not a no-break space — and this was the reported fault all along

**A typed space must be a space, not a no-break space — and this was
the reported fault all along.** `white-space` on `.writing-canvas.post-body`
is `pre-wrap`, and that one line is *the space bar going backwards*.

At `normal`, a typed space is one the browser is allowed to collapse,
so every browser inserts **U+00A0** instead to protect it. Measured
mid-paragraph in the Urdu post: three presses left two no-break spaces
behind, and the caret moved **+3 to +5px rightwards** — backwards, in a
line that reads right to left — creeping the wrong way until the next
letter jumped it forward. NBSP is a neutral carrying no break
opportunity, so a run of them beside an em-dash (that paragraph has
two) is a long neutral run between two RTL runs, and where a caret sits
inside one of those is exactly what browsers are unreliable about. At
`pre-wrap` the browser inserts a plain `U+0020`, no NBSP is ever made,
and the same presses move the caret **−1px each — forwards**.

Safe because `bodyToHtml` keeps every block's text on one line, so
there are no newlines inside a block for `pre-wrap` to begin honouring;
the whitespace between blocks sits at the box's own level, where `tidy`
removes it before anything is painted.

### No published page was ever harmed

**No published page was ever harmed** — something normalises the NBSPs
on the way out and all six posts hold none. It was only ever the
experience of typing, which is the part nobody had measured. Hence how
long it took: the text was always right, `selectionStart` was always at
the end, and **no assertion about the string could see it**. Three
rounds went looking in `admin.js` for something that was in
`admin.css`.

### What that cost, and the lesson

**What that cost, and the lesson.** Two other real faults were found
and fixed on the way — a block marked English holding Urdu, and `tidy`
dropping the caret — and neither was this one. Both were reported as
though they might be, which was fair at the time and wrong. When a
reader says *the caret goes the wrong way*, **measure the caret, in the
direction the script runs**, before anything else; and when a symptom
survives two plausible fixes, the next move is not a third guess but
the reader's own screenshot of the exact spot, which is what finally
placed it.

### Not every space that jumps is ours, though

**Not every space that jumps is ours, though.** In a correctly marked
Urdu block a space typed after an *English term* — `board`, `legal
entity` — still leaps to the far end of the line. That one is Unicode
bidi's L1 rule: trailing whitespace takes the paragraph's embedding
level. `unicode-bidi: isolate`, `plaintext` and wrapping the Latin run
in `<bdi>` were all measured and none of them changes it. That is a
different thing from the NBSP fault above, and it is genuinely not
fixable here.

### Every control in the bar acts on the range the box remembers, and the fix went on the thing they share rather than on the one that was reported

**Every control in the bar acts on the range the box remembers, and the
fix went on the thing they share rather than on the one that was
reported.** *The Size menu is not changing the size of an inline
citation* — and it **could not be reproduced**, which is worth writing
down as plainly as a fix: in headless Chromium here, on that exact run
inside the `<b>` of `درر الحکام`, opening the menu leaves the words
selected and the mark lands, with `selectOption`, with the select
focused first, and with a real click on it.

What is not in doubt is the asymmetry the report points at. A toolbar
**button** acts on `mousedown` and calls `preventDefault`, with a
comment beside it saying in as many words that by the time `click` fires
the box has lost the selection. A **`<select>`** has no such defence:
its popup is the platform's and takes focus how it likes, and there is
no event to prevent. Three rounds of fixes had each gone on the control
that was complained about. So the box now holds the last range that was
inside it — cloned, from `selectionchange` on the document, which is the
only event that fires for every way a selection can move, a soft
keyboard's own handles included — and `markSelection` restores it before
doing anything. Who has focus stops being a question each control
answers for itself.

### And the half that is the whole complaint: four of the five ways a size could fail returned in silence

**And the half that is the whole complaint: four of the five ways a size
could fail returned in silence.** Nothing picked out, a selection
crossing two blocks, a step already on, a range the box no longer owns —
each one did nothing and said nothing, which from the outside is
indistinguishable from a broken control. That is what *half-baked band
aids* describes, and no amount of making the happy path work would have
answered it. `markSelection` returns an outcome now and the bar says
why.

It says it in the line `writingBox` was **already creating, styling,
returning — and that nothing had ever written to**. A second element was
added beside it first, which redeclared `var note` in the same scope, so
the sentence landed in whichever of the two the closure happened to hold
by the time a handler ran, and `.writing-note` had two competing rules.
The guard counts the lines in the bar for that reason. It also holds its
height whether or not there is anything to say: on a phone, where the
box fills the screen, a line that comes and goes lurches the page under
the caret.

The two guards take the selection away in a way the editor cannot
defend against — `blur()` on the canvas and focus moved to another field
entirely, which is stronger than anything a popup does — and then assert
the mark still lands. The second presses Larger on a collapsed caret and
reads the sentence back. That second one is the guard that would have
caught the whole class, and it is the one that could not have existed
while a failed press was silent: there was nothing to assert.

Both faults were restored and the run reports **exactly two** failures —
the mark not landing, and the bar going quiet. The third assertion
beside them, *takes the sentence back once a press works*, passes
vacuously in that state: an always-empty line is always clear. It is a
companion, not a guard, and the comment beside it says so.

### A box you type Urdu into has to take the script too, not only what it writes out

**A box you type Urdu into has to take the script too, not only what it
writes out.** The tag box was the plainest case: each finished pill
already took the script it was written in — the comment above `draw()`
says why — while the input the tags are *typed into* stayed left to
right. Every tag in this library is Urdu, `سورۂ زخرف` has a space in
it, and a space at the end of RTL words inside an LTR box lands on the
far side of them and takes the caret with it. It follows the content
now, the same `follow` as `lineInput`, falling back to the *record's*
language rather than English so an empty box on an Urdu post already
reads right to left.

The boxes that stay Latin are the ones holding a path, an id, a version
or the English half of a paired description — probing every text box in
the editor turned up 317, and those are the only ones that should not
follow what is typed into them.

### The editor has two addresses and only one of them can publish

**The editor has two addresses and only one of them can publish.**
`admin.html` is committed, so GitHub Pages serves it at the public
address as well; `BACKEND` is set only over https on `admin.`, where the
Worker holding the GitHub token is. The two copies are identical to look
at, and the difference showed up at the one moment it cost most — a
Publish asking for a token nobody had on them, read as the editor
malfunctioning. `checkAddress` says so on load, and the token dialog now
says why it is asking. Same rule as the Worker's own errors: an error
should name its own remedy.

### And on plain http it must not ask at all, which the paragraph above got wrong by omission

**And on plain http it must not ask at all, which the paragraph above
got wrong by omission.** Saying *why* the public copy asks for a token
is right and was not enough: it is still asking, and over `http://` it
must not. Read off the live site at the time — `http://tahirqadri.com.pk/`
answered **200 with no redirect and no HSTS**, so "Enforce HTTPS" was
unticked in the Pages settings, and `admin.html` was served at that
address. That is a page anybody on a café or university network can
rewrite, and the genuine version of it asks for a token that can write
to the whole repository. A reader cannot tell the real dialog from a
planted one, and the real one is asking for the thing worth stealing.

### Enforce HTTPS is on now

**Enforce HTTPS is on now** — 16 November 2026, checked rather than
assumed: the apex, a deep page and `admin.html` each answer **301** to
the https address. So `insecureOrigin` should never fire on this domain
again, and it stays, because what it guards is the setting being
untoggled, a second domain, or a copy of the editor opened over http
anywhere else. A fix whose condition has stopped occurring is not a fix
to remove.

`insecureOrigin` refuses, and what it asks is **`isSecureContext`, the
browser's own answer, rather than `protocol === 'https:'`**, which would
have broken two cases that must keep working. `file://` is a secure
context — opened from the file system there is no Worker anywhere and
the token is the right and only answer. `http://localhost` is one too,
which matters more: the editor has to be opened over http to read a
post's page back, and `python -m http.server` is the documented way to
do it. http on a real host is the one case left, and the one refused.

The stored token could not have leaked this way regardless, and that is
the browser's doing rather than ours: `http://tahirqadri.com.pk` and
`https://tahirqadri.com.pk` are **separate origins with separate
storage**, so a token typed into the https copy was never readable from
the http one. This is about the token not being *asked for* in a place
it can be taken. It refuses out loud — the silent-control fault this bar
has already been fixed for once.

### The ticking of Enforce HTTPS was the other half and was not in this repository

**The ticking of Enforce HTTPS was the other half and was not in this
repository.** It is done. What it does **not** bring is HSTS: GitHub
Pages sends no `strict-transport-security` on a custom domain and there
is no way to add one, so a reader's **first** request of the day over
`http://` is still made in the clear before the 301 lands. The redirect
closes the common case and not the first-visit case. Closing that one
means proxying the domain through Cloudflare and setting the header
there — a DNS change, not a repository change, and the same answer this
file already gives for `Cache-Control` on the fonts.

### crypto.subtle does not exist in an insecure context, which looked like a fault in the new guard

**`crypto.subtle` does not exist in an insecure context, which looked
like a fault in the new guard.** The latch compares a SHA-256, so
`digest()` throws on a plaintext origin and the passphrase can never
match — the guard's first run timed out waiting for `.admin-row` and
read as the editor being broken there. It costs the real editor nothing,
since Firebase is configured and signing in is a `fetch`, but the guard
has to come in through the gate's own session shortcut instead. Which is
better anyway: it keeps the measurement off the latch, where it has no
business being.

### The guard needed a host, not a protocol, and that is why there is a resolver rule at the launch

**The guard needed a host, not a protocol, and that is why there is a
resolver rule at the launch.** Every test in `test/editor.mjs` runs on
`127.0.0.1`, which is a **secure** context, so an assertion written
against that server would pass whatever the code did — a test that
cannot fail. `--host-resolver-rules=MAP editor.test 127.0.0.1` points a
reserved TLD at the same server: same files, same port, non-loopback
host. And the group asserts `isSecureContext === false` **before
anything is concluded from it**, the same rule the Save-Data seed
already follows, because a condition that quietly fails to take turns a
green run into a lie.

### Signing out was impossible, and that is not a missing convenience

**Signing out was impossible, and that is not a missing convenience.**
Two tokens come back from a Firebase sign-in. The ID token is the one
the Worker checks, lasts an hour, and `freshToken` swaps it early. The
**refresh token** beside it does not expire, and anything that can read
that origin's storage goes on minting ID tokens with it. `sessionStorage`
is the right shelf — it goes when the tab does, unlike the GitHub
token's "keep it on this device" — but until the button existed the only
way to put the session down was to close the tab, and nobody closes a
tab to be safe.

### What it does not do is the part worth writing down

**What it does not do is the part worth writing down.** It does not
revoke the refresh token at Google, because **no endpoint a web client
may call does that** — revoking is the Admin SDK's `revokeRefreshTokens`,
which needs a service-account key, and putting one of those in the
Worker would add a secret far more dangerous than the thing it guards.
So the button removes the keys from the device, which is the whole of
what this page can honestly offer, and the remedy for a device actually
lost is a **password change in the Firebase console**, which invalidates
every refresh token the account has issued. That sentence is on the
button's own confirmation rather than in a README, for the reason the
Worker's errors already follow. The guard reads it back: a confirmation
that does not say it fails.

It takes the GitHub token too. A person pressing Sign out means *this
device is done*, and leaving behind the key that writes to the
repository would answer half the request.

### The lock-again assertion is a companion, not a guard, and says so

**The lock-again assertion is a companion, not a guard, and says so.**
Dropping `editor-open` alone relocks the page, so it stays green in the
faulty state where the session and the token are both left behind. With
the fault restored the other two report the planted
`"refreshToken":"planted-refresh"` and `github_pat_planted` still
sitting there, which is the fault in one line.

### The Worker's own header comment claimed a lock that is not deployed

**The Worker's own header comment claimed a lock that is not deployed.**
It said Cloudflare Access stood in front of both the page and `/publish`,
and that a visitor who had not signed in never received `admin.html` at
all. True of the Access configuration; **false of the live one** —
`FIREBASE_PROJECT` is set and the two `ACCESS_*` are not, and an
anonymous GET of `admin.tahirqadri.com.pk` returns the editor page.
Checked against the running Worker, not inferred. `admin.js`'s `BACKEND`
comment said the same thing about the Access cookie identifying you.

The single lock is `identify()`: the Firebase ID token verified against
Google's JWKS, then the one address in `EDITOR_EMAIL`. That is enough —
the page holds only published words and can write nothing by itself —
but it is **one** lock, and a comment claiming two gets counted twice by
whoever next changes `identify()`. Both comments now say what is
actually there. **This one has no guard and cannot have one: it is
prose, and the thing it was wrong about is not observable from inside
the code it describes.** What can be checked is the live deployment, by
hand, which is how it was found.

Verified live at the same time, and worth keeping so the posture is not
re-derived: anonymous `POST /publish` →
`401 {"message":"not signed in — sign in and try again"}`, `GET /publish`
→ `405`, and nothing written. `verifyJwt` pins `alg` to RS256, matches
on `kid`, and checks `exp`, `nbf`, `aud` and `iss`.


---

### The toolbar's order is a claim about what is reached for while writing

**The toolbar's order is a claim about what is reached for while
writing.** On a phone it is one rail that swipes sideways — deliberate,
because stacked it stood 380px tall on an 820px screen — and the rail
holds about **312px** before a swipe. So the order decides what is
usable without one.

Style led, and at the 132px "Sub-heading" genuinely needs it and Script
filled the rail between them: Underline ended **18px past the edge**, so
all three emphasis marks needed a swipe. They are reached for constantly
— this library's Urdu is full of English terms — while Style is once a
section and Size and Align rarer still. Script and Emphasis now lead,
which puts B, I and U 134–224px inside the rail with Style still 100%
in view beside them.

Shrinking the controls was the first answer and it was wrong twice:
at a 120px cap "Sub-heading" needs 88px of the 80 left after the padding
and the arrow, so the control can no longer say what the block is — and
the buttons are already narrower than a fingertip at 21–29px. **Ordering
costs nothing and takes nothing away.** The gap (6→4) and the group
separator (6+2→4+1) were kept; they are worth 12px between them and
nothing reads differently for it.

### A control has to be able to show what it is holding

**A control has to be able to show what it is holding.** Size's options
read *One step smaller* and *One step larger*, which need 119 and 109px
of the 104 a phone gives that menu — so the only value that fitted was
the one most words are *not* in, and the other two were shown cut off.
They are *Smaller* and *Larger* now; the menu's own name says Size, in
the label on a desktop and in `aria-label` everywhere, so the options do
not have to repeat it and the full sentence stays on each one's title.
`test/editor.mjs` measures every option of every menu against the box
showing it — which is what caught the 120px cap above.

### A field the order in finish() forgets floats to the top

**A field the order in `finish()` forgets floats to the top.** `alsoIn`
did: the least-used control on a post sat above its Language and Title,
81px of the 248 between the row's summary and the writing box. Same
shape as a field missing from `writeRecord`, so the same answer — the
named order first, then **anything else still in the box**, which lands
a forgotten field at the bottom where a field nobody has thought about
belongs.

### The toolbar does not hide the caret, and scroll-padding-top is why

**The toolbar does not hide the caret, and `scroll-padding-top` is why.**
It is `116px` on the root, for the 55px bar plus the 51px rail, and a
screenshot mid-scroll shows static text behind the sticky rail and looks
like a fault. Measured: **0 of 40** caret positions overlapped it. Do
not go looking for this one either.


### A fatwa's answer is a numbered list, and the writing box had none

**A fatwa's answer is a numbered list, and the writing box had none.**
Asked for as *extensive formatting options like my pdf fatawa*, and
answered by reading one rather than guessing: `zakat-tax-credit-urdu`
has an `الاستفتاء`, a named questioner, `الجواب بعون الملك الوهاب`, the
ruling **in numbered points**, Arabic quotations in Naskh with their
citations in the quieter register, `یعنی` renderings in Urdu, and a
two-column attestation with seal and date. Of those, the box already
had the quotation (`blockquote` + عربی), the citation (`.footnote`) and
the headings. What it had no way to write was the **numbering** — which
is the shape of the answer itself.

### An item is a p in the box and an li in the file, and that asymmetry is the design

**An item is a `p` in the box and an `li` in the file, and that
asymmetry is the design.** Every block in the writing box is a direct
child of the canvas: `caretBlock` walks up to it, and `tidy` rebuilds
anything whose tag is not in `BLOCK_TAG`. Real `<ul>`/`<li>` nesting
breaks both, and with them the caret handling this file has already
paid for twice. So an item is flat while it is being written, told
apart by its class exactly as a footnote is, and `bodyToHtml` gathers a
**run** of them into one real list on the way out. A reader's page gets
proper markup — "list, three items" to a screen reader, the numbering
the browser's rather than typed into the words.

### One function filled both, and teaching it the page broke the box

**One function filled both, and teaching it the page broke the box.**
`bodyToHtml` writes the published page *and* fills the canvas through
`setText`. The first version gathered items into an `<ol>` for the page
and forgot the second caller, so the canvas received a list element,
`tidy` tore it down, and the items came back as one mashed paragraph.
Written, published, reopened: **three items in, zero out.** The
generated markup was perfect throughout. Only the round trip — box →
file → box — showed it, which is why the guard does exactly that
instead of reading the markup and calling it correct. `flat` is the
parameter that separates the two jobs.

### display: block is what was eating the numerals

**`display: block` is what was eating the numerals.**
`.post-body .urdu { display: block }` exists so an inline script-marked
run takes its own line — and it matches `li.urdu` too, which turns the
item into a plain block. **A marker is only ever drawn on a list item.**
The computed `list-style-type` read back correctly the whole time and
the page drew nothing: the markup was right, the stylesheet was right
to read, and the page was wrong. Found by rendering the list and
**looking at it**. `display: list-item` is put back at (0,2,1) rather
than narrowing the rule above, which would change what an inline run
does for a reason that has nothing to do with inline runs. The guard
compares **ink** — the same element with its marker suppressed must
look different — because a declaration assertion would have passed on
the broken page.

### urdu-points is declared rather than borrowed

**`urdu-points` is declared rather than borrowed.** CSS's built-in
`urdu` counter numbers ۱ ۲ ۳ and follows them with a Latin full stop;
the fatāwā write `۱۔` with the danda. Same argument the guillemets and
the brackets already make: the punctuation belongs to the script around
it.

### What this does not yet reach, said plainly

**What this does not yet reach, said plainly.** The attestation block —
کتبہ, الجواب صحیح, the muftī's name and title, the institution, the
reference number, the two calendar dates, the seal — is a *structured*
thing and belongs in fields, the way an app's `verifiedBy[]` already
does, not in free writing. And a fatwa still has no written page at
all: `isPost` gates the writing box on `record.page`, which a fatwa
does not carry, so today these lists can only be used in a post. Both
are real next steps and neither is started.

### The editor had no undo, and that is not a missing convenience

**The editor had no undo, and that is not a missing convenience.**
Asked for as *all the working functionality of a basic word processor
— fonts size paragraphs spacing bullets alignment styles language
direction*. Measured against what the box already had — script, bold,
italic, underline, five block styles, two size steps, four alignments
and lists — the two real gaps were **undo** and the inline marks.

Almost every edit in this editor is **direct DOM surgery outside the
browser's own stack**: `setBlockField`, `turn`, `adoptScript`,
`correctScript`, `tidy`, `splitBlock` and `pastePlain` all replace
elements wholesale, and the stack a browser keeps is a record of *its*
edits, not ours. So Ctrl+Z was not merely absent — it was
**unpredictable**, undoing a keystroke from before a block was turned
round and leaving the box in a state the document had never been in.

### What is remembered is the body text, not the box's HTML

**What is remembered is the body text, not the box's HTML.** That is
the document's own representation — the thing `bodies` holds and a
file is written from — so a restored state cannot reach a shape the
format could not have stored, and `bodyToHtml(…, flat)` puts it back
exactly as opening the post would. An innerHTML stack would also carry
the browser's own scratch markup back in. The caret is kept as a block
index and a character offset, the pair every other replacement here
already measures, because the elements are rebuilt and remembering a
node would remember nothing.

A step is a **burst of typing**, not a keystroke — 700ms of quiet
closes one, and any toolbar press closes the open step first, so a
press is always its own step. Otherwise a word typed just before
pressing Bold is undone along with it. The stack is capped at 80: it
lives in a phone's tab for as long as the piece is open.

### Buttons, pinned beside the rail rather than in it

**Buttons, pinned beside the rail rather than in it.** An undo that
exists only as Ctrl+Z exists for nobody who writes on a phone, which
is who writes here. And it is the one control reached for *when
something has already gone wrong* — the worst moment to ask somebody
to go hunting along a rail — so it sits outside the scroller. That
meant splitting the bar into a pinned group and a `.writing-rail`
that is now the thing which scrolls.

### Raised, lowered, struck through, and Plain

**Raised, lowered, struck through, and Plain.** Four marks a person
coming from Word reaches for without thinking, and none existed.
Raised has a real job in this library: a post's references are
numbered **in the words themselves**, which is why this repository
carries a font subset patched to draw all ten superscript digits. A
`<sup>` numbers anything, not only the ten somebody thought to patch.
They are one menu rather than four buttons for the reason Size is a
menu — it can show what the words are already in — and because four
more buttons would push Bold off the phone's rail.

The codes stored are `~ ^ _`, the characters every markup language
already uses for these, so a stored body can be read by eye.
`inlineCode` folds `<s>`, `<strike>` and `<del>` into one mark:
Chromium's `strikeThrough` writes `<strike>`, other engines write
`<s>`, a paste can bring `<del>`, and the file is written back as
`<s>` whichever arrived.

### Three faults found by running it, not by reading it

**Three faults found by running it, not by reading it.**

- **`removeFormat` empties a tag and leaves it.** Plain left
  `marked<b></b> up heavily` — invisible, and not nothing:
  `inlineToText` reads it as a mark with no words in it and writes
  `<b></b>` into the published page. Empty marks are dropped in the box
  *and* again in `inlineToText`, which is the one path every block takes
  to a file, so whatever leaves one behind cannot get it into a page.
- **The new marks went silent on a collapsed caret.** `execCommand`
  sets a *pending* style — nothing moves, the next letter typed comes
  out raised, and the press returns success. That is precisely the
  silence this bar already had to be fixed for once. The Mark menu now
  says *Pick out the words first*; the **B/I/U buttons keep** the
  pending behaviour deliberately, because pressing bold and then typing
  is what a button is for.
- **The menu read-back named the two size codes literally.** A second
  inline menu therefore reported the *size* of the words instead of its
  own mark, with every assertion about the tag still passing. Three
  assertions go red with that one line put back.

### line-height: 0 is the whole of why the sup rule exists

**`line-height: 0` is the whole of why the `sup` rule exists.**
Without it the browser counts the raised box's own line box into the
line it sits in, so one reference numeral opens that line. Real here:
the Urdu body is 21px at 2.15 and the line pitch is 45px, where a
single grown line stands out at once. `vertical-align` does the same
thing even with the line-height taken away, so the shift is
`position: relative` and an explicit offset instead.

### The rail is now at its limit, and that guard was re-argued rather than relaxed

**The rail is now at its limit, and that guard was re-argued rather
than relaxed.** *Style is mostly in view* asked for **80%**; measured
at 390px it is **46%**, because the bar carried five groups and now
carries six with two pinned ahead of all of them. The floor is a
third, with ten points of room, and the assertion is still named for
**Style specifically** rather than "something is cut" — something is
always cut, and the control that has to be findable is that one. What
it does *not* cover is Underline being pushed off, which the assertion
above it covers and which still fails if broken.

Two numbers worth keeping: with the Mark menu placed **before** Style
the figure is **0%**, which is how the ordering was settled; and the
guard now measures against the **rail's** right edge rather than the
bar's, since those stopped being the same box. The next group added
will not fit, and the answer then is **a second row on the phone** —
the four-row stack this file records rejecting was 380px tall, and two
rows is about 92. Do not buy the width by narrowing the buttons; they
are at the tap minimum and that was tried and measured once already.

### Two of the new guards could not fail, and both were caught the same way

**Two of the new guards could not fail, and both were caught the same
way.** Restoring a fault in the **key handler alone** left every
assertion green, because all of them pressed the buttons — the keys
are a second path to the same two functions and needed a guard of
their own.

And the assertion that the stack winds forward again asked whether
Redo had greyed itself out, which is true the moment there is nothing
left to redo **including when the stack was thrown away**. That is
exactly what happened: an edit made while the history is wound back
clears the redo stack, deliberately, the way every editor does — and
the key test was sitting between the rewind and the wind-forward,
doing precisely that. The piece never came back, *the marks reach the
published page* failed three groups later, and the assertion written
to catch it reported success. It compares the **box** against what was
in it before now.

That comparison also has to be taken at the **top** of the stack. With
one undo still outstanding above it, winding fully forward correctly
replays that undo and the comparison fails on a perfectly restored
document — which it did, reporting `after 53 presses the box is not
what it was`. **Eighty blocks compared, one differing, and that one
was the test's own trailing keypress.** Which is also the measurement
that says the restoration is exact rather than approximate: the other
seventy-nine came back byte for byte through fifty-three replays.

### Two more of the new guards said nothing, and for two different reasons

**Two more of the new guards said nothing, and for two different
reasons.** Running the whole set of restorations is what found both;
neither was visible from the assertions.

Taking the history buttons out of the bar **crashed** the run — a
30-second Playwright click timeout, a stack trace, and no account of
which assertion had broken. That is this file's own lesson about a
guard that threw inside the page rather than going red, in a second
place: a crash reads as the harness being broken, not the code. Both
controls are found before anything presses one now, and the same fault
reports **four** named failures.

And the second layer that keeps an empty mark out of a file — the one
in `inlineToText` — failed nothing, because with the box cleaned there
is no empty mark left for it to catch. It was a claim with no test
behind it. The answer is the move the ayn patch already makes for a
combination this library has not written: **put the thing into the
page by hand and measure it**, rather than inventing a way for the
editor to produce one. The block is removed again afterwards, and that
is not tidiness — the round-trip group compares the box against itself
after a publish, and an empty mark is deliberately present on one side
of that comparison and absent on the other.

The whole set, with each fault put back one at a time: the menu
look-up reports 3, the keys 1, the collapsed caret 1, the box cleanup
1, the file cleanup 1, the pinned buttons 4. Before the last three
guards existed those faults reported **0, 0 and a crash**.

### A divider and a link, which are the two of the four that a fatwa actually needs

**A divider and a link, which are the two of the four that a fatwa
actually needs.** A ruling puts a break between the question and the
answer; a scholarly article cites a source that lives at an address.

### A divider is the box/file asymmetry a third time

**A divider is the box/file asymmetry a third time**: a `p.rule` in
the BOX, an `<hr>` in the FILE. An `hr` cannot be a block here at all
— it is void, so `fillEmpty` cannot give it the `br` that lets a block
hold a caret, and `tidy` keeps a child only when its *tag* is named in
`BLOCK_TAG`. A paragraph carrying the class is both things a divider
has to be: a line the caret can step over, and a rule drawn across the
column. Stored as `---`, the spelling every markup language uses and
one no sentence reaches by accident.

It is `contenteditable="false"`, because nothing typed into it would
survive — the file writes an `<hr>`, which carries no words. A block
that silently drops what is typed into it is this file's own *button
that does not do what it says*. And turning a line that **had** words
into one takes them, which is allowed now that undo exists and is one
press away — but it is **said**, because a paragraph vanishing under a
press otherwise reads as the editor eating it.

### The guard found the fault that made it unusable

**The guard found the fault that made it unusable.** With the caret
put into the rule — which cannot hold one — the next key landed
wherever the browser had last left the selection, so *you could not
type under a divider*. The caret goes to the line after it now, and
one is made when there is none: inserting a rule at the foot of a
piece has to leave somewhere to go on writing.

### A link is the one mark that carries something besides itself

**A link is the one mark that carries something besides itself.** The
others are a single letter between OPEN and the words; this one is
`OPEN a <href> UNIT <words> CLOSE`, with a third control character no
keyboard produces holding the address apart from the text. A second
table keyed by some id was the alternative, and that is a second place
for the two to drift apart.

Three things that needed saying in code rather than reasoning:

- **`withoutMarks` strips the address first.** It is the only mark
  whose opener is longer than two characters, so the general rule
  below it would take the `a` and leave the whole URL — and the search
  index would fill up with them.
- **`safeHref` refuses anything but http, https, mailto and a plain
  relative path.** The editor publishes straight to a page anybody can
  open, so a `javascript:` href is a different class of thing from a
  link that goes somewhere. Refusing **says why**, because a reader who
  typed one and saw nothing happen concludes the control is broken.
- **A body hand-edited into a state with no unit separator** would
  otherwise swallow the rest of the piece into an href. A missing one
  drops the mark instead.

It is in the **Mark menu**, not a sixth button: the rail is full —
Style is 46% visible at 390px — and a button here pushes Bold off it.
`prompt` asks for the address, which is the one dialog a phone draws
itself; a written one would have to be built, placed, dismissed and
kept above a soft keyboard, which is the Download lesson in a new
place and worth more than this control is.

`.post-body a` did not exist, because no piece could carry a link — so
one would have been drawn in the browser's blue with a hairline under
it, on a cream page whose every other link is moss over a 2px rule.
Matched to `.work-seealso a`, the only other place a link sits inside
prose, and setting no `font-family` for the same reason: the words are
the author's, not the site's.

### The crash-instead-of-fail lesson, in a third place

**The crash-instead-of-fail lesson, in a third place.** Restoring the
divider's caret fix reported **no failures** and then died four
assertions later inside `pickOut`, on a Playwright stack trace naming
the helper rather than the fault. `pickOut` threw when a block held no
text node — which is exactly the state the fault produces. It selects
the block itself now and the run survives, and the same fault reports
**ten** named failures, the first being the assertion written for it.

Two harness notes worth keeping. The suite's one dialog handler treats
every dialog as an error, which was right until a control legitimately
asked a question; it has a slot a test fills just before pressing
Link, cleared as it is used, so an **unexpected** prompt still fails
the run. A `page.once` beside it does not work — both handlers answer
and the second throws *Cannot accept dialog which is already handled*,
which kills the run and reads like the editor misbehaving.

With each fault put back: the divider written as a paragraph 1, the
divider unread on the way back in 1, the caret 10, an unchecked
address 2, the link's payload dropped 1, the link toggle 2.

### Sub-points, and a bigger gap after a block

**Sub-points, and a bigger gap after a block.** The last two of the
four. A ruling is built from points with sub-points under them, and
the box held every item at one level.

### An item's level is the box/file asymmetry a fourth time

**An item's level is the box/file asymmetry a fourth time.** Flat in
the box with a class saying which level it is; real nesting in the
file — and real nesting in HTML means the inner list sits **inside**
the `li` it belongs to, not beside it. So an item's `</li>` cannot be
written until it is known whether a deeper item follows, which is why
that is a small state machine rather than a map over the run.

`inlineToText` had to learn to **skip a nested list**. Without it
every sub-point is read into the words of the point above it, and a
ruling comes back as one run-on line.

### Two steps and no more

**Two steps and no more.** Nothing here has ever carried a
sub-sub-point, and an unbounded ladder is a column with no room left
in it on a 328px phone. Indent and Outdent **step** rather than
toggle — `setBlockField` toggles a field off when the value pressed is
the one already there, which is right for Quote and wrong here, where
pressing twice has to mean two steps. They say when they are at an end
rather than going quiet, and they carry no `aria-pressed`: a step has
no state to be in, and marking one pressed would claim the block is
indented when all it means is that the button exists.

### The box needs a second counter

**The box needs a second counter.** It numbers its own items, because
the real `<ol>` exists only in the file — and one counter runs 1 2 3 4
straight through, telling the author their ruling is numbered in a way
it is not. `counter-reset` scopes to the element *and* its following
siblings, which is what makes each run of sub-points start again.

### Extra space is one bounded step, not a menu of sizes

**Extra space is one bounded step, not a menu of sizes.** The 1.6em
between paragraphs is not a taste but a measurement — half of it
stopped reading as a paragraph break at all in Nastaliq, which this
file records — and a control offering arbitrary spacing invites a
piece to drift out of the setting the whole site is in. One step says
*a bigger break here* and cannot say anything else.

### And that class was a lie until the rule above it excused it by name

**And that class was a lie until the rule above it excused it by
name.** `.post-body.urdu > p:not(.latin)` is **(0,3,1)** against the
class's **(0,2,0)**, so the button left exactly the gap it always did:
measured **33.6px before, 67.2 after**. Exactly the pattern the
alignment defaults already use, and the reason they name their
exceptions in the selector that sets the default rather than reaching
for `!important` elsewhere.

### The marker guard had to measure ink, and then had to look in the right place

**The marker guard had to measure ink, and then had to look in the
right place.** `getComputedStyle(el, '::before').content` returns the
**declaration** — both sub-points read back
`counter(writing-sub, urdu) "۔"` whether they draw ۱ ۲ or ۱ ۱ — so the
first version compared two identical strings and went red on a box
numbered correctly. A test looking at the stylesheet while claiming to
look at the page, which is the list marker's lesson in a second place.

The screenshot that replaced it clipped the **padding** rather than
the marker: in a right-reading block the numeral is the first thing in
the *content* box, which begins where the padding ends. Two blank
images, equal, **144 bytes each** — and a solid-colour PNG at that size
is the tell.

### A group that adds to the piece changes what a later group counts

**A group that adds to the piece changes what a later group counts.**
This one writes six blocks, and a later group counted every `<ol>` on
the published page and asserted one. It reported `3 lists` and read as
a regression in the gathering, which it was not. That assertion now
finds **its own** run by the words it was written with — count what
you matched.

### The file→box direction was measured by nothing, and three attempts at it failed before one worked

**The file→box direction was measured by nothing, and three attempts
at it failed before one worked.** Everything above goes box→file; the
other direction is the one this file names as worth the trouble, and
two faults restored in it — a sub-list read into the words of the
point above it, and the depth never written into the body — failed
**nothing**.

- Setting the page's markup into the canvas and raising an edit does
  not do it. `changed()` runs `tidy` first, which rebuilds the `<ol>`
  into a paragraph before `htmlToBody` sees it: the probe reported 0
  items on an editor that was working.
- Leaving the blocks in the piece for *the piece read back is the
  piece that was written*, near the end of the suite, does not either:
  a later group reloads the editor, and a reload discards a box that
  was never published. Measured — the words are not there by then.
- So the round trip lives in the group that owns the feature: write
  the file, serve it back through the overlay, **open** it. That is
  the real path — fetch, parse, `htmlToBody`, `setText`.

### And it must compare the WORDS, not the box's innerHTML

**And it must compare the WORDS, not the box's innerHTML.** That
comparison was tried and needed three excuses in one assertion — a
`<strike>` normalised to the `<s>` the format stores, an empty
trailing paragraph the file rightly does not publish, and a `style=""`
the browser leaves on a non-editable block. **Three excuses is the
signal that an assertion is measuring something other than its name.**
The same comparison is correct near the end of the suite, where the
box has been reloaded and carries no scratch.

### It found a real disagreement first, though

**It found a real disagreement first, though.** A divider built from
an Urdu paragraph kept `urdu`, `lang` and `dir`, while the file writes
a bare `<hr>` that can carry none of them — so the box and the file
said different things about the same block. `makeBlock` builds a rule
clean now. Nothing but opening the written page again could have seen
that.

Both toolbar additions went into the **Layout** group — renamed from
Align, since it is about where the *block* sits now and not only where
its words sit — rather than into a seventh group, because a seventh is
what needs the two-row rail. Style is still visibly cut at 390px.

### Not reached, and not started:

**Not reached, and not started:** no font-family control and no point
sizes, deliberately — the face follows the script and the sizes are
steps, which is this file's own typography doctrine and not an
omission. And a fatwa still has no written page at all, since `isPost`
gates the writing box on `record.page`, so everything in these four
sections reaches posts only.

### A guard that inspects only what is marked cannot see what is not

**A guard that inspects only what is marked cannot see what is not.**
A post's references are the quieter register — `.footnote` is 17px
against a 21px Urdu body — and a block that loses that mark falls
through to the size an Arabic *quotation* gets, 23px. The references
then come out **louder than the article they annotate**. All seven on
the Urdu article shipped that way, because pasting rich text into the
writing box brings the words and not the marks.

`test/homepage.mjs` measures every `.footnote` against the prose it
sits in, and with the class gone there was **nothing left to measure**:
the count fell from sixteen to ten and the assertion passed, green.
That is the general lesson and it is worth more than the fix — a test
keyed on a class is blind to the absence of that class, and the count
it reports is the only thing that would have shown it.

So the check is `unmarkedReferences` in `admin.js`, inside `problems()`,
where a publish is refused and the piece is still open to correct. Two
signals, both deliberately narrow, because it **blocks**:

- the line opens with a reference numeral (¹ ² ³ …), which no ordinary
  sentence does, so it needs no other evidence and holds anywhere;
- the line sits in the closing run after a References heading **and is
  in the other right-to-left script** — Arabic inside an Urdu piece, or
  the reverse. That is the state that renders *upward*. This is what
  catches a reference carrying no numeral at all.

The scripts must be the RTL pair, not merely different: English inside
an Urdu piece is already quieter at 15px through `.post-body .latin`,
so the shares post's fourteen English entries read correctly whether or
not they are footnotes. Headings and quotations inside the reference
section are skipped — that post groups its entries under four of them.

### Every narrowing above was forced by running it over the whole library, not reasoned out

**Every narrowing above was forced by running it over the whole
library, not reasoned out.** The first version flagged two posts that
read perfectly well; a check that refuses to publish the library as it
already stands is a check nobody can keep, and the temptation is then
to delete it rather than narrow it.

### A footnote came down a step, and the pair moved together

**A footnote came down a step, and the pair moved together.** Reported
as clutter: at **19px** an Arabic reference in an Urdu piece is 0.90 of
the 21px body, which on a phone reads as another paragraph rather than
as a note — the Bukhari citation ran six lines directly under the
prose. It is **17/15** now (Arabic reference / own-script note) against
the 21px body, keeping the +2 the file already records for Naskh over
Nastaliq.

Settled by rendering 19/17, 18/16, 17/15 and 16/14 on the real page and
**looking at the four together**, which is how every size here has been
settled. 17/15 drops that reference to four lines and is plainly
subordinate; at 16/14 the Nastaliq line starts to close up, which is the
floor this site keeps meeting. The guard did not have to move — it asks
that a footnote be smaller than its prose, which was true before and is
true now, so it could not have caught this and is not the thing that
should.

### Print was left where it was

**Print was left where it was**, the same reasoning as the leading: no
printed page was looked at, and the report was about a phone.

### An English paragraph on an Urdu page said nothing about itself

**An English paragraph on an Urdu page said nothing about itself.**
`proseMarkup` writes `dir` on every paragraph and had a comment saying
why — *"dir is always written out, never left to be inherited"* — and
then did not apply that to `lang`. The RTL branch wrote `lang="ur"`; the
Latin branch wrote none. So on an Urdu record every English description,
blurb and background inherited `lang="ur"` from the page and announced
itself to a screen reader as Urdu. `tagMarkup`, three functions below,
has always written `lang="en"` on a Latin tag, and that asymmetry is what
says this was an omission rather than a decision.

Found on the Halloween pamphlet, which is the case that showed it: its
three sheets are English end to end while the record is `language: "ur"`,
so the whole English half of its page was mislabelled. A background was
written for it in both languages and then **taken out again at the
author's word** — the fault it exposed is in `proseMarkup` and stands
whatever that one record carries. **`buildWork` had
the same omission twice more** — `.work-date` and the *See also* line,
both the site's own English, both silent — which only turned up because
the new guard looked.

### The group that should have caught it reads p.urdu, p.arabic

**The group that should have caught it reads `p.urdu, p.arabic`.** A
guard that inspects only what is marked cannot see what is not, for the
third time in this file. The mirror asserts the rule the function itself
follows: a paragraph that declares its direction declares its language.
Restoring the one line reports the homepage's category blurbs and every
English description in an open library row.

### A git checkout undid the fix while the fault was being proved

**A `git checkout` undid the fix while the fault was being proved**, and
the suite then failed for a reason that looked like the code. The fix was
unstaged, so restoring the file restored the *fault* rather than the fix.
Stage a fix before restoring a fault on top of it, or keep the
restoration in a patch rather than in the working tree.

### And one assertion in test/editor.mjs failed for its own reasons

**And one assertion in `test/editor.mjs` failed for its own reasons.**
*in the day where the editor is, not UTC's* scanned the whole of
`content.js` for yesterday's date, so it went red the day after any real
publish — the library legitimately holds records the author stamped
yesterday, which says nothing about which clock `today()` reads. Scoped
to the record the suite itself edits now. It is also a **companion rather
than a guard** and the comment says so: this container runs on UTC, so a
`today()` built from `toISOString()` and one built from local parts
produce the same string here and nothing in the run can tell them apart.

### An outside design checklist was run over the site, and most of it did not apply

**An outside design checklist was run over the site, and most of it did
not apply.** `unslop` (heydamir, CC BY 4.0) audits for AI-looking UI —
purple gradients, glows, gradient text, emoji labels, `transition: all`,
hover scaling, looping motion, uppercase tracked labels — and then fixes
a screen in nine passes. It was **read, not installed**, and run by hand.
Measured: no gradient text, no coloured glow, no `transition: all`, no
`infinite` animation, and the four `scale()` uses are all `:active`
press feedback, which is the thing this file records adding deliberately
for touchscreens rather than the hover scaling the checklist objects to.
One emoji in the whole library, now gone.

### Two of its three findings did not survive being measured, and one of those was mine

**Two of its three findings did not survive being measured, and one of
those was mine.** Called the radii "the one real craft gap" before
checking; walking every rendered element on four pages found **exactly
one** nested radius pair on the site, because the library rows, work
panels and cards are square. A rule with one instance is not a gap. And
that one pair was then rendered both ways and the **eye preferred the
8px the site already had** over the 4px the nesting arithmetic computes
— the panel's own corner is 10px, so 8 sits closer to it than 4 does.
The measurement and the eye disagreed and the eye won, which is this
file's own recorded pattern, in the direction that ships nothing.

`.record-meta` was the second: the checklist flags uppercase tracked
labels, and that line is 12px/700/0.6px tracking. Set four ways and
looked at, the current one is right — the tracking is what says *this is
metadata, not prose*, and at 13px sentence case it competes with the
title above it. A false positive, withdrawn.

### What it was worth, stated plainly:

**What it was worth, stated plainly:** one emoji removed, and a
confirmation that the audit finds nothing else. The confirmation is the
part worth having, since the alternative was assuming. Its rules on
weight (nothing above 600) and icon size are written for Latin dashboard
UI and do not survive this library's Naskh and Nastaliq — the same
lesson as `71% → 78%`. Its motion pass would delete the
recently-added carousel's auto-advance, which the author asked for
twice. **An outside checklist is advice to weigh, not a thing to apply.**

### A standfirst is a field, not the first block of the writing

**A standfirst is a field, not the first block of the writing.**
`subtitle` on a record becomes `.record-subtitle` in the hero, directly
under the title and above the date. Written as the opening block of the
piece instead — which is where it had to go while there was no field —
it landed **82 to 95px** below the title with the date *and* the
cross-language link between it and the line it belongs to.

The workaround reached for instead is the tell: the Urdu article's
subtitle was appended to its **title** with a hyphen. That makes the
title long enough to wrap, and carries the subtitle into the share
card, the library row and the browser tab, none of which want it. It is
12px under the title now, with nothing in between, and the title is
short again.

It takes the **piece's** script, not `scriptOf` of its own words: a
standfirst is the author's sentence about their own article, so it reads
in the language the article is in even when it quotes a term in another.
And it is not the description — a description is written for somebody
who has *not* opened the piece, and is what a card and a search result
show.

### Its own margin rule was the RTL trap again, in one more place

**Its own margin rule was the RTL trap again, in one more place.**
`margin-inline-start: auto` was written on it to hold the box at the
page's margin. In a right-reading hero the inline *start* is the right —
the edge Urdu begins on — so `auto` pushed it away from exactly the edge
it had to sit on, and the stacked-pairs guard measured the standfirst
**496px** adrift of the date beside it. There is no margin rule now: a
block narrower than its container already sits on the start edge, which
is the right one in an RTL hero and the left one in an LTR hero.

### A fatwa answers a situation, not only a sentence, and there was nowhere to say what the situation was

**A fatwa answers a situation, not only a sentence, and there was
nowhere to say what the situation was.** `background` / `backgroundUr`
is several paragraphs on the record's own page, between the description
and the file buttons. It exists because neither of the two things that
were there would hold it: a description is one line written for somebody
who has **not** opened the piece, and a work has no writing of its own
the way a post does, because a work's words live in its PDF.

An array in `content.js`, the shape `about.bio.prose` already uses, and
a blank line between paragraphs in the editor. Not the writing box: that
is for a piece whose text carries marks, and this is plain prose.

### Four things about it were wrong on the day it shipped, and a review found all four

**Four things about it were wrong on the day it shipped, and a review
found all four.** They are worth keeping together, because every one is a
rule this file already states, broken within a few lines of where it is
written down.

- **The boxes were offered on a post and an app**, which nothing renders:
  only `buildWork` writes a background. Type one and `writeRecord` stores
  it in `content.js` and the page never shows it. The Urdu standfirst
  three fields above had the gate for exactly this reason, added the same
  afternoon. *A field the form offers and the page ignores is a button
  that does not do what it says* — and it was broken beside its own
  statement.
- **A hand-written string threw.** `background: "one paragraph"` is the
  obvious thing to type into a hand-edited `content.js`, and a string has
  a truthy `.length`, so every `x && x.length` guard waves it through and
  the `.join` or `.map` behind it dies — the row mid-render, the publish
  mid-build, with no sentence naming the record. Proved by writing one in
  and watching the Files… dialog never finish.

  `paragraphList` reads it as the one paragraph it plainly is, and
  `writeRecord` serialises what it was given, so **the file repairs its
  own shape on the next publish**. Refusing it in `problems()` was the
  other option and is worse: a check that refuses what it could simply
  understand makes work for the author instead of doing it.
- **The heading took its script from the field, the prose from the
  words.** `proseMarkup` asks the text; the heading asked which of the
  two fields it was sitting in. Put Urdu in `background` — nothing stops
  you, the names are a convention — and an `ltr` heading, pushed to the
  column's left by `margin-inline-start: auto`, sat above its own
  flush-right Urdu paragraphs. Measured both ways: pre-fix
  `lang="en" dir="ltr">Background` over two `dir="rtl"` paragraphs,
  after it `lang="ur" dir="rtl">پس منظر`. It is `scriptOf` of the prose
  now, with the field only as the fallback for when the letters are
  silent — and being a *majority* count, one Urdu paragraph among two
  English ones correctly leaves the heading English.
- **The measure was copied from the wrong neighbour.**
  `max-width: min(62ch, 100%)` came from `.work-page-description`, where
  it caps a single line. Measured on the combination: **731px as it
  stands, 507px with the cap put back**, against the same right edge — so
  the placement was never wrong, only the width. 43em is the
  70-character column; 507 is the cramped one the whole `ch`-to-`em`
  migration existed to remove.

  That rule has **no page to stand on**: each record carries a background
  in its own language only, so an English one inside a right-reading hero
  is a combination the site has never written — and it is the combination
  the rule is *for*, which is how a rule rots. The guard puts the block
  there itself and measures it, which is cheaper than inventing a record
  to hold it.

### Above the buttons at the author's word, and it costs two screens

**Above the buttons at the author's word, and it costs two screens.**
Measured at 390px on the Urdu ruling: the background runs 519→1269 and
the Read PDF button went from 519 to **1291**. That is the trade he
asked for — a reader meets why the question is being asked before
deciding whether to open sixteen pages — and the number is here so the
next person knows what it buys and what it costs. Moving it below the
buttons is a one-line change in `buildWork`.

### The register is carried by the ink, not the size

**The register is carried by the ink, not the size**, and the first
guard asserted the wrong one. It said the background must be *larger*
than the description, which is false about what was built: on an Urdu
page `.work-page-description.urdu` is already 21px, the body size, so
both are 21 and the assertion failed on a page that reads correctly. The
description is muted `#4b5852`; the background is in the body's ink. That
is what makes one a caption and the other prose, and it is what the guard
measures now.

### A record can be named in two languages at once, which the standfirst could not express

**A record can be named in two languages at once, which the standfirst
could not express.** It takes the **piece's** script by design — the rule
written up with the field — so the four-cases chart, three English sheets
and three Urdu, could carry one name or the other and not both.
`subtitleUr` sits beside `subtitle` exactly as `descriptionUr` sits
beside `description`, and `ایک نظر میں` is the author's own name for that
chart.

Written by `buildWork` alone. **The editor offers it only where
`buildWork` writes the page**, and that was found by measuring rather
than reasoned out: on a post the control pushed the writing box to 359px
against the 300px bar `test/editor.mjs` holds, for a field a post can
never use — a post is one language and reaches its other half through
`alsoIn`, which is a whole second page rather than a second line. A field
the form offers and the page ignores is a button that does not do what it
says, which this file already records in the other direction.

### The guard that proves it and the guard that cannot

**The guard that proves it and the guard that cannot.** Taking
`align-left own-edge` off that Urdu standfirst fails the class assertion
and **passes** the measurement, because `ایک نظر میں` is eleven
characters and fits one line — and a one-line Urdu block renders
identically with and without `align-left`, which this file says in as
many words. The measurement is there for the day a standfirst wraps,
which is exactly when the classes start doing work. Neither covers the
other, so neither comes out.

### A new field has to be added to writeRecord or a publish drops it

**A new field has to be added to `writeRecord` or a publish drops it.**
`alsoIn` was written into `content.js` first and the next regeneration
threw it away silently — `buildContent` serialises a listed set of fields
and nothing else. *The content.js it writes is the content.js in the
branch* in `test/editor.mjs` is what caught it, and is the guard for
every field added after this one.

### A record carries the day it was last edited, and the editor stamps it

**A record carries the day it was last edited, and the editor stamps
it.** `updated` is written by `touch(record)` in `admin.js`, from a
listener delegated on the row so a field added later cannot be
forgotten. The *Recently added and updated* strip is ordered by it,
newest first, `updated || date`.

Not stamped at publish time: a publish deliberately rewrites every page
whether or not it changed, so stamping there would mark all twenty-three
as new every time and the strip would say nothing. Moving a record up the
page or into another category does **not** stamp it — that changes where
it is read, not what it says.

The date is `today()`, from local date parts. `toISOString()` is UTC and
Karachi is five hours ahead, so a post written before five in the morning
was stamped with yesterday. `site.formatDate` has never had that fault —
it parses `"2026-08-04"` with a regex and never builds a `Date` — and
`recordMeta` falls back to `updated` when a record has no `date`, so the
row, the card and the page all say the same thing from one function.

### A row says what it would open, and nothing new was added to say it

**A row says what it would open, and nothing new was added to say it.**
The line under a title in the library — `PDF · Urdu`, `6 PDFs · Urdu`,
`Reads here · English · 4 August 2026` — is `site.recordMeta` in
`common.js`, derived entirely from what an entry already holds: `files[]`
gives the count and the format, the file's own label gives its language
("Urdu PDF", "English PDF"), `page` says it reads here, `date` gives the
date. No entry needs editing for its row to start saying this, and a work
still waiting for its document says nothing rather than naming a language
it cannot yet be read in. The language named is the **file's**, not the
title's: an Urdu-titled article whose only file is an English PDF says
English, because the line describes what opening it would get you. It is
set in Latin whatever the piece is, since it is 12px, uppercase and
tracked — Nastaliq at that size cannot be read.

### Share and Print are mounted, not written

**Share and Print are mounted, not written.** `common.js` adds them to any
page whose address matches a record's own page — `site.ownPage`, `record.page`
for a post or `works/<id>.html` otherwise — finding the mount point by
`#post-body` for a post and `#work-page-files` for a work. Nothing is baked
into the generated files themselves, so a change here reaches every post and
work already written without regenerating one of them. Print only ever
appears on a post — `record.page` is the same field that says a page holds
the whole piece rather than a download. The caption reads kind, title, byline
("by" / "از"), a blank line, the description, in the piece's own script —
`shareCaption` in `common.js`. `navigator.share` gets it without the link,
since every sheet appends one; a real failure (not the reader cancelling)
falls back to copying it instead of doing nothing. Printing is section 13 of
`styles.css` and needs no script.

### A published page keeps the marks it was written with

**A published page keeps the marks it was written with.** Nothing rendered
today writes a `.glyph` any more, but every work and post page committed
before the icons still carries the old `↗`/`↓` characters in its own HTML,
and will until the editor writes that page again. The rule stays in
`styles.css` for exactly that reason.


---

### Writing is kept on the device now, and bodies being a plain variable was the one outstanding item whose absence destroyed something

**Writing is kept on the device now, and `bodies` being a plain
variable was the one outstanding item whose absence destroyed
something.** An hour of writing was one background-tab eviction from
gone: `beforeunload` was the only protection and a phone's OS
discarding a tab does not reliably fire it. The author writes on a
phone, which is the device that evicts.

### localStorage, not sessionStorage, and the difference is the case being guarded

**localStorage, not sessionStorage, and the difference *is* the case
being guarded.** sessionStorage dies with the tab — the exact event
this exists to survive. The GitHub token sits in sessionStorage for the
opposite reason: it is a key to the repository and should go when the
tab does. A draft is the author's own words.

### Offered, never applied, and that is the decision the whole thing turns on

**Offered, never applied, and that is the decision the whole thing
turns on.** A draft is what *this device* was writing; the committed
page is what the *site* says. Silently preferring the draft would
overwrite a publish made from another device — so the box still holds
what a publish would send, and a line below it says the two differ and
offers Restore or Discard. A draft that matches the committed page is
dropped rather than offered: there is nothing to decide. The compare
happens in the `.then` of the fetch that reads the page back, because
"differs" cannot be known before then; when that fetch *fails* the
draft is offered against `''`, which is exactly when it is worth most,
since the box is otherwise empty.

### Cleared only by a publish that really committed

**Cleared only by a publish that really committed** — `commit.sha`,
the same signal that already tells a real publish from one that sent
46 identical files. In that second state the words still exist nowhere
but here, so throwing the backup away would be the one moment it was
needed.

### The branch that fails silently is the reason this ranked first, and it is the one the guard is built around

**The branch that fails silently is the reason this ranked first, and
it is the one the guard is built around.** Private mode, a refused
origin and a full quota all throw, and an editor that believes it is
saving while it is not is worse than one that never claimed to. Every
read and write is wrapped; a *write* failure sets `draftsBroken` and
the writing box **says** it, naming which of the two it was. That is
the silent-control rule this bar has already been fixed for once.

Debounced at **700ms**, which is the same quiet that closes an undo
step here, so the two agree about what a burst of typing is — rather
than writing to storage sixty times a sentence on a phone.

### With each fault put back:

**With each fault put back:** no save at all reports **3** (and masks
the third, since nothing is written so nothing can fail to be written);
applying the draft instead of offering it reports *offered rather than
applied, so the box still matches what is published*; and taking out
the one line that reports a refused write reports **exactly 1**, *a
device that refuses to keep a backup says so rather than going quiet* —
which had to be isolated from the first fault to be proved at all.
Suite **238 → 245**.

### The guard gets its own context

**The guard gets its own context**, because a draft is deliberately
durable: one left in `localStorage` would change what a later group's
editor opens with, which is the lesson the `apiKey` group already paid
for in this file. It asserts the storage refusal **really took** before
concluding anything from it, the same rule the Save-Data seed follows.
And it asserts the editor still works without storage at all — the
writing box may not depend on a backup it could not take.


---

### A publish sent the whole library every time, and the Worker threw most of it away

**A publish sent 75 files and 2.6MB to correct one sentence.** Every
publish built every page, every card and the whole of `content.js`,
handed the lot to the Worker, and the Worker committed only what
differed — which is correct and is why nothing was ever wrong, but it
means the 2.4MB of JPEG in that payload was drawn, encoded and uploaded
from a phone on a Karachi connection to change nothing. The cards are
the bulk of it: `buildCardFiles` ran 33 canvases on every publish, each
one re-encoded, and this file already records that an encode from WebKit
comes back at roughly q97 — so a publish from the author's device also
*churned* the binaries it did not need to send.

**What is compared is a signature, not a timestamp.** `recordSignature`
is the record's own JSON, its category title and its body text joined by
a NUL; `siteSignature` is everything in the model that is **not** a
record — the hero, the introduction, the nav, the categories' own fields
— with the record arrays emptied. A baseline of both is taken when the
editor opens, retaken after a publish that really committed, and one
record is re-signed when its body is read back from its page. A record
whose signature has not moved is skipped; any change to the site
signature rebuilds everything, because a category title or a nav word
reaches all thirty-seven pages.

**`content.js`, `sitemap.xml` and the three landing pages always go.**
They are built from the whole library by construction, so "did this
record change" is not a question that can be asked of them. 7 files and
190KB for a one-sentence edit, measured; the whole library is still one
tick of **Rebuild every page** away, and that box is on the page with
its reason written beside it rather than in a `title`, which this file
records as invisible on a phone.

**No baseline means send everything.** `recordChanged` and
`mustRebuildAll` both answer "everything" when `baseline` is null —
which is the state before the first render, and the state after any
failure that left the editor unsure. A publish that sends too much is
slow; a publish that sends too little has lost the author's words.

**The guard captures the POST rather than reading the code.** There are
three ways to skip a file wrongly — the signature, the baseline, the
card loop — and an assertion aimed at one misses the others. Its own
context routes `**/publish`, keeps the files that were really sent, and
asserts the four states: nothing edited sends no record page and no
card; one edit sends that record and no other; the tick sends the
library again; and that is more than an ordinary publish sends. The last
one is there because the first three would all pass on an editor that
sent nothing at all.


## Word import reads the .docx, and fonts only name a role
Mammoth keeps structure and drops direction, alignment, colour, borders and shading by design; docx-preview
keeps nearly all of it but draws a fixed Word page. Neither suits a responsive site, so `docx-import.js` reads
`document.xml` itself and writes the editor's own markup. It runs in the browser (the free Worker's 10 ms of CPU
is never used). A Word font name is never copied: Jameel/Mehr -> Urdu, Aslam -> the bold heading role,
Amiri/Lotus Linotype/Al Qalam Quranic -> Arabic. Al Qalam Quranic is not served by the site; the report says so.
A footnote reference run carries its own superscript style — apply `^` once, or the mark nests (`test/docx.mjs`
holds this). Not kept yet and reported, never dropped quietly: colour, highlight, tables (read out as paragraphs),
pictures (extracted, not placed).
The first real fatwa taught three things the made-up sample could not: the whole document was bold in Word
(bold is that file's ordinary line — over 60% of the letters bold means bold comes in as ordinary weight, and
the report says so); Word had cut words into as many as six runs each (neighbours wearing the same marks are
joined again); and it used Al_Mushaf and Sakkal Majalla. The base-bold and joining rules were verified on that
file outside the suite — the fixture is too short to produce either, so `test/docx.mjs` does not guard them.

## A ruling with its words on the page: a post that sits among the rulings
The first fatwa published from Word (insurance, Urdu and English, December 2024) is a record in `rulings` that
carries `page:` — so the editor treats it as writing, `buildPost` builds it, and it still lists under Fatāwā.
`buildPost` learned two things for it: a record's `files` are printed as buttons after the writing (the signed,
sealed PDF is the original and the page is its text), and a record with no category goes back to the rulings,
not to "All posts". The steps, for the next one:
`node tools/build-pages.mjs --content --docx <id>=<file.docx> [--edit <id>=tools/docx-edits/<id>.js]`,
then `node tools/build-pages.mjs` once more plainly (the import stamps `updated`, and fatawa/index.html is built
before that), then the two sitemap lines, then `node tools/check.mjs`.
What the second and third real files taught: an English fatwa kept ALL its evidence in floating text boxes —
dropped whole by the first importer — and Word stores them in an order that is not the page's; they come in as
quotations and their order is settled by a person against the PDF (the `--edit` file). Arabic typed on an Urdu
keyboard is full of ک ی ہ, so those letters cannot mean "Urdu"; Urdu is known by its own letters or its small
words, and a vowelled passage is Arabic. Jameel Noori draws ﷺ at U+FDD0, a non-character; it is rewritten to
U+FDFA. Word's red and navy become the site's gold and green (`.ink-gold`, `.ink-moss`), never new colours.
The signed PDFs are scans: nothing in them can be compared by machine, only read.
The homepage suite then read the new text and held it to the house style, which is what it is for: the importer
now curls quotes and apostrophes and closes the space before ، ۔ ؛ (marks only, and it reports how many lines);
the Fatāwā page linked every ruling to works/<id>.html whatever its `page` said; and a ruling card alone on the
last row is as tall as its own content only, so an Urdu ruling wants both descriptions like its neighbours.

## A ruling's evidence is one passage, and a signature is one block
Reported on the first fatwa page: "the quotation has a line on its side, almost everywhere". An essay's
quotation bar, repeated on thirty-four quotation paragraphs in a row, is a stripe down the page. On a ruling
(`.post-body.is-ruling`, written by buildPost when the record has no category) a run of quotations has no bar:
it is set in from both sides with a hairline where the run begins and ends, Arabic centred, in the page's ink.
Nothing is moved — the fatwa's own sequence is the sequence; that was asked for in so many words.
Then: "the name and the degrees under it — look at the spacing, look at the size". Seven paragraphs a full gap
apart is not a signature. `[st]` (`space-tight`, the opposite of `[sb]`) says a line belongs with the one under
it; the name is bold, what stands under it is a step smaller. The same for an attester and his institution.
`.space-tight` must outrank the rule that gives an Urdu paragraph its ordinary gap, which carries two `:not()`s.
The attestations on the page are the signed PDF's five, read from the scan — the Word file had kept two.

## The question stands on its own ground — decided after looking at four fatwa sites
Asked to audit by eye and compare before deciding. Looked at, as rendered at 390px: Dār al-Iftāʾ Ahl-e-Sunnat
(fatwaqa.com — Dawat-e-Islami), Faizān-e-Sharīʿat, Banūrī Town. Saylani's site showed no fatwa page to look at.
What all three share, and what this site took: the question parted from the answer by a tinted panel or card;
the basmalah and «الجواب بعون الملك الوهاب» centred; quoted Arabic in the page's ink, not in a colour; a compact
closing block of who answered, the number and the date. What it did not take: their cards-within-cards, icons,
related-fatwa lists and coloured header bars — this is a library, and one ground and one rule are its manner.
`[sq]` (`in-question`) marks a line of the question. A list among those lines needs the mark on BOTH the wrapper
(which draws the ground) and each item (which is what the file is read back from): with the wrapper alone the
tint vanished the second time the page was built. `:has()` inside `:has()` is invalid and drops the whole rule
silently — the first version of the panel CSS did nothing and looked as though it worked on the page that had
no list. In a ruling `.ink-gold` keeps its colour only on a centred line.
Then, asked for: every citation in one colour. The importer marks a citation wherever it finds one — a bracket
holding a number and a word, in a sentence or closing a passage (mark `c`, `.cite`) — and the page sets them all
in the site's green, a step smaller (more inside a large Arabic passage). A citation paragraph in a ruling takes
the same green. Centred Arabic uses `text-wrap: pretty` so its last line is not one word alone (`balance` stops
at six lines in Chromium).
Reported after that: «زيادة خالى» in Naskh and «عن العوض» beside it in Nastaliq. Word had cut the phrase into
single letters and single vowel marks, each its own run; the rule wanted four letters before calling a run Arabic,
and a run that was only a vowel mark had no letters at all, so it broke the chain. A run set in an Arabic face is
Arabic however short. Found by the author on his phone, not by me: when checking inline Arabic, read each phrase
to its END, not its first word.

## The audit by three hands, and what it changed
Three agents at once, each with its skill loaded and the pages in front of it (`tools/look.mjs`), read-only:
`typography-master`, `ui-color-palette-designer`, `apple-hig-designer`. Under three minutes each, side by side.
What they measured and what was done:
- A Qur'an reference — (البقرة 2:275), ﴿البقرة: ٢٧٥﴾ — was at the verse's own size, half Naskh and half Nastaliq,
  and broke across lines. A citation is now found even when Word spread it over three runs (`citeSpans`: the marks
  inside are dropped, the ones around it closed and reopened); a short one is `cite-short` and stays on one line.
- Night `--moss` on citations was 11:1, brighter than the body it annotates: citations have a token of their own
  (`--cite`), quieter at night. No text failed contrast anywhere.
- The question panel was 1.12 against the page by day: a hairline round it now.
- English lines ran 100+ characters on a wide screen (36em cap on a ruling); quoted blocks were set in from both
  sides for half the page (now from the reading edge only); Arabic verses at 1.65 line-height had their vowel
  marks touching (1.95); the Urdu h2 was smaller than its body; the signature stood on two edges; attesters ran
  together; underlines cut the tails of Nastaliq.
Left alone, on purpose, and said to the author: the author's own wording (unbalanced quote marks, mixed digits in
the date), and site-wide things outside a fatwa page (the back-link's 26px target, the file button's night face,
`--line`, Urdu tag sizes) — each is a change to every page and wants its own look.
One false alarm cost ten minutes: a "hang" that was a 39 MB .docx being sent to the page as a JSON array by a
scratch script. `setInputFiles` (what build-pages uses) takes a second.
Then, with the author's word ("do it"): his own text mended in the Urdu fatwa — three quotation marks that opened
or closed alone, one pair in another style, the date's Western 22 among Urdu digits, and «وعلی ہذا القیاس» set in
the Arabic face. These live in `tools/docx-edits/<id>.js`, each one required to find its place exactly once, so
a re-import cannot silently lose a correction the author approved. A citation closing an Arabic paragraph is
trimmed and kept on one line like the rest.

## Preview as published
Each open row starts with **Preview as published**: the same builder a publish uses, from the form as it stands
(unsaved writing included), opened in a new tab as a Blob URL. Two things the page's own CSP decides. The `<base>`
naming its folder must come *before* the CSP `<meta>` — `base-uri 'none'` only governs what is parsed after it.
And inline style or script is refused, so the "Preview — not published" banner is plain markup the editor then
styles and wires through the DOM (CSSOM is not governed by CSP). The click stops at the button: the row counts any
button pressed in it as an edit, and looking is not one. A blocked pop-up says so in the row.

## A table is one block, a row to a line
Word tables used to come in as one paragraph per cell. Now a table is ONE block whose lines each start with `|`:
`[ur] |! head | head |` then `| cell | cell |`; `|!` opens a header row, a cell holding only `>` widens the cell
before it (colspan), `\|` is a pipe in a cell, and a cell takes the ordinary inline marks. One mark on the row
was chosen over Markdown's `|---|` line: a row of nothing whose width must be kept is no use on a phone. It is
the one block whose single newlines mean something, so `readBlock` reads it before anything collapses them.
In the box it is the divider's answer again — a `div.table-wrap` held shut (`contenteditable="false"`), kept by
`tidy` by its class, and read back by the same `tableToText` on the box and on the page, so the round trip holds.
Its script goes on as `lang`/`dir`, never `.urdu`. A cell merged downwards in Word comes in empty, and says so.
## A picture is a block, its bytes wait in memory, and its size is read back off the page
`[c] ![caption](files/media/<id>/<name>.png)` is a block of its own: a `figure` with width and height on the page, a
non-editable `p.post-figure` in the box (the divider's shape again), tapped for its caption. Insert picture and a Word
import both shrink in the browser (1600px long side; PNG if any pixel is see-through, since a seal on a JPEG's white
card shows at night; else JPEG 0.85, stepping down until base64 ≤ 500,000) and hold it in `pendingMedia` until a
publish sends it beside the page that names it. The markup carries no size, so `mediaSizes` is filled when a picture
is added and when a published `img` is read back — without that a rebuild would drop the width and height. Not kept
on the device: a draft restored after a reload names a picture that never left the tab. EMF/WMF cannot be drawn by
a browser; the import leaves `[picture N]` where it stood and names the file. Verified by a throwaway script (insert,
Files…, publish capture, read back, export again: identical); `test/editor.mjs` has no picture guard yet.

### The Mark menu writes every inline mark the site can show

December 2026. The author stopped using the editor because what the
assistant did by hand — gold and green ink, a highlight, an Arabic phrase
inside an Urdu line, an ayah in the Indo-Pak face, the two citations —
could only reach a post through the Word importer. The site had drawn all
seven for months; the bar simply had no way to ask for them. They are in
the Mark menu now (`WRAPPED` in admin.js), each built from INLINE's own
opening tag, so the element in the box is exactly the one in the page and
`inlineCode` reads it back.

- The two inks, and the two citations, are one choice each: picking the
  other swaps them. Unwrapping the old one removes the element the
  selection sat in, which collapses the selection; the words are picked
  out again before the new one wraps them, or the press says "pick out
  the words first" about words that are visibly picked out.
- Plain takes these off too: `removeFormat` knows only the browser's own
  tags, so the marks of ours inside or around the words are unwrapped by
  hand.
- "Citation, one line" did not fit the phone's menu (100px of 92); it is
  "Short citation". The guard that measures every menu value caught it.

### A table is made and changed in the box, through the file's own model

December 2026. A table could only reach a post through a Word file, and in
the box it was held shut. Now:

- **Style → Table** inserts a heading row and one more, two columns, in the
  script of the line it goes after. It never turns a line's words into a
  table: an empty line is replaced, a line with words keeps them.
- **The cells take typing.** The wrapper stays `contenteditable="false"`
  and each `th`/`td` is `contenteditable="true"`, so `caretBlock`, `tidy`
  and Backspace still see one block that cannot be merged into the line
  beside it. Rows are joined with nothing between them in the box: the
  indentation the page carries became whitespace text nodes inside the
  table, somewhere for a caret or an undo to land that is not a cell.
- **The shape changes only through the table bar** (`tableAction`), which
  shows while the caret is in a cell: read the table as the file would
  (`tableModel`, ragged rows padded to the widest), change that, build it
  again. Never by moving cells about in the DOM.
- **A row is one line in the file**, so a cell holds no line break: Enter
  goes to the cell below (and out under the table from the last row), a
  phone's `insertParagraph` is refused, a paste becomes one line, and a
  `<br>` that gets in anyway is read as a space.
- **Inside a cell the editing host is the cell.** `markSelection` used to
  focus the box, which would throw the words picked out away; it focuses
  the cell there.
- A cell that is only `>` would read back as a merge; it is written `\>`.
- **On a phone the bar does not wrap**, so the table bar joined it and
  pushed the page to 669px of 390. While the caret is in a cell the bar
  may wrap and the table bar takes a line of its own that scrolls sideways.
- Not offered, because the file cannot say them: a cell spanning rows, a
  heading column, a cell's own script or colour.

### A fatwa's signature is fields, printed outside the writing

December 2026. کتبہ, الجواب صحیح, the number and the Hijri date are fields
on a ruling that has a page (`record.fatwa`), never prose in the body.

- **Outside `#post-body`.** `htmlToBody` reads only the body, so a block
  inside it would be copied into the writing on every open and printed
  twice on every publish.
- **Only on a ruling with a page.** A PDF-only ruling's page is a work
  page that would ignore the fields, and a field the page ignores is a
  button that does not do what it says.
- **The empty shape is made for the form; `fatwaFields` keeps none of it.**
  Opening the row must not change the record's signature, or every
  ruling opened would be sent on the next publish.
- **`writeRecord` must name the key** beside `app`, or content.js gets
  `fatwa: "[object Object]"`. A test reads for that string.
- **The Hijri date is typed, never computed.** Umm al-Qura and the
  Pakistani moon sighting can differ by a day, and a wrong date on a
  signed ruling is worse than none.
- **Each label takes its cell's side, not its own.** «كتبه» was `dir=rtl`
  of its own and sat at the right edge above an English name that starts
  at the left: seen on the render, not in any number. The cell takes the
  direction of its first name; the label inherits it.
- A title is smaller than the name above it in every script. The Arabic
  title was first set at the name's 19px and read as a second name.
