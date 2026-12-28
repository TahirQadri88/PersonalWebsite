# Lessons: Outstanding

Part of the long memory split out of `docs/LESSONS.md`, which indexes every
lesson by title. This file holds what is still to do, in the order risk says.

Kept word for word, in the order the lessons were written. Runs that
were separate in the original are divided by a rule.

## Outstanding

### What to do next, in the order risk says rather than interest

**What to do next, in the order risk says rather than interest.** The
writing box has had four rounds of work and now holds what a word
processor holds: script, bold, italic, underline, raised, lowered,
struck, plain, five block styles, two size steps, four alignments,
bullets, numbering, two levels of sub-point, a divider, a link, a
bigger gap after a block, and undo. **Almost none of it can be used on
a fatwa**, and the thing that can lose an article outright is still
unbuilt. Both of those outrank adding anything else.

### 1. ~~Nothing saves a draft~~ — done, 17 November 2026

**1. ~~Nothing saves a draft~~ — done, 17 November 2026.** Written up
above under *Writing is kept on the device now*. `bodies` is still the
live copy; every edit is also written to `localStorage`, offered back
on load when it differs from the committed page, and cleared by a
publish that really committed.

### 2. ~~A fatwa cannot be written at all~~ — done, 5 December 2026

**Done.** Decided the way the insurance fatwa proved: a ruling given `page: posts/<id>.html` is built like a post
(`buildPost` sends a record with no category back to the rulings and prints its signed PDF as buttons), so a work's
page stays purely derived. A ruling row has **Write this fatwa here**, which sets that page; the row then has the
writing box, Import a Word file, tables, pictures, preview — and keeps its Files field for the signed PDF.
The text below is the problem as it was first written.


**2. A fatwa cannot be written at all**, which is what makes items 1
and everything above it matter less than they should. `isPost` gates
the writing box on `record.page`, and a fatwa has none — so lists,
sub-points, quotations, footnotes, the divider and the link reach
**posts only**, in a library whose subject is rulings.

There is a real design decision inside this one and it should be taken
deliberately rather than discovered. A work's page is **regenerated in
full on every publish**, and this file says why: nothing about a work
lives anywhere but `content.js`, so there is no "has this changed"
question. Free-text writing on a work breaks that — the words would
have to be read back out of `works/<id>.html`, exactly as a post's are,
and a work's page stops being purely derived. Either that invariant
moves, or a fatwa's writing lives somewhere else. Decide it before
writing code.

### 3. ~~The attestation block~~ — built, 28 December 2026; the seal is not

**Built:** on a ruling with a page, the editor has Fatwa number, Hijri
date, Written by (name, what they hold, institution) and Endorsed by
(repeatable). `record.fatwa`; printed by `fatwaAttestation` in admin.js as
`.fatwa-attest` under the writing, outside `#post-body`. **Still to do:**
the seal as a picture field; moving the two insurance pages' typed
signatures into the fields (one editor publish that fills the fields and
deletes those paragraphs in the same commit); the number on the fatawa
cards.

**3. The attestation block (as first written down).** کتبہ, الجواب صحیح, the muftī's name and
title, the institution, the reference number, the two calendar dates,
the seal. **Fields, not prose** — the shape an app's `verifiedBy[]`
already has, for the reason written up there: a ruling two muftis have
signed is a different thing from one nobody has, and a page that does
not say which leaves a reader to guess. It can render on a work page
today and does not strictly wait for item 2, though it reads oddly on
a page with no ruling on it.

### 4. Dates for the twenty-two works

**4. Dates for the twenty-two works** — below, and the one item here
nobody but the author can do.

### 5. Only when something else needs the toolbar

**5. Only when something else needs the toolbar.** The rail is full at
390px: Style is 46% visible and a seventh group does not fit. The
answer is a second row on the phone, measured at about 92px against
the 380px four-row stack this file records rejecting. Not worth doing
until a control actually needs the space.

Two things deliberately **not** on this list, so they are not
rediscovered as gaps: no font-family control and no point sizes. The
face follows the script and the sizes are steps, which is this file's
own typography doctrine.

- Every work and fatwa has its files. Nothing is owed.
- The twenty-two works still carry no `date`. Not cosmetic: the
  *Recently added and updated* strip is ordered by `updated || date`, so
  a work without either can never appear there however recently it is
  added. Only the author knows these.
- There is no `/library/` page and no filter UI, deliberately. At
  twenty-four records a faceted library is overhead the corpus does not
  yet earn; the homepage catalogue is the library. Revisit when it grows.
- The bio is on two pages now — the homepage's collapsed `editor:about`
  region and `author/index.html`. Both are generated from the same
  `about` block so they cannot disagree, and `/author/` is the one
  carrying `ProfilePage`. If the duplication ever matters, the move is to
  cut the homepage's copy down to the summary and let it link on; that
  costs the front door its most-read prose, which is why it was not done
  first.
- The `apps` category holds one app, the Zakat calculator, at
  `apps/zakat-calculator.html`. Adding another is a form: **+ Add an app**
  in the editor, then the address, the version, the platforms and what is
  new. No screenshot on the page yet — the author has one.
- The `posts` category's English/Urdu pairs are joined by `alsoIn`. That
  is still the right home for the *crossing* — it belongs to the record
  and not to a sentence in it — but the claim that once sat here, that
  the block format has no way to write a link inside the writing, is no
  longer true: it has one, and `alsoIn` is kept separate on purpose
  rather than for want of a mechanism.
- Writing a post still means opening the editor. The plan is a GitHub
  Action: commit one Markdown file from the phone app, and it builds the
  page, the entry and the sitemap line.
- Publishing from the editor goes through `worker/` when it is opened at
  `admin.tahirqadri.com.pk`. The Worker checks who is asking — a Firebase
  sign-in or a Cloudflare Access one, whichever is configured — and holds
  the GitHub token itself, so no device ever does. Opened any other way
  the editor falls back to asking for a token, and `Files…` works
  everywhere. `worker/README.md` has the one-time setup.
- The address is `https://tahirqadri.com.pk/` — a PKNIC domain on Cloudflare
  DNS, served by GitHub Pages. It is written in five places: `site.baseUrl` in
  `content.js`, `robots.txt`, `sitemap.xml`, the canonical and sharing tags in
  `index.html`, and the `CNAME` file. They all change together.
