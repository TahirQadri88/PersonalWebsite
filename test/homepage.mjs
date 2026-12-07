/* Tests for the library on the homepage.  Run with:  node test/homepage.mjs

   Not part of the website, the same way editor.mjs and worker/test.mjs are
   not. Needs Playwright:  npm i -D playwright

   Why this exists. Eight faults have been found here by measuring the
   rendered page, and every one of them was invisible in the source: a grid
   whose column count happened to leave a card orphaned, a label sent to
   the far edge of its block by a rule written for something else, a row
   with its title on one side and the label naming it on the other, two
   names for one category set 900px apart, a strip that took two thirds of
   the screen, the hero's Urdu line beginning 234px in from where every
   line above it began, an open library row setting its two descriptions at
   opposite edges, and a paragraph of Urdu pinned left so that every line
   began somewhere different. The sixth and seventh this file found itself;
   the eighth the author found by reading the page, and it is measured
   here now.
   None of them would fail a linter and none of them changed a single
   string. They were all geometry.

   So this asks the browser where things actually landed. Everything here
   is something a reader would notice if it broke again. */

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { existsSync, readdirSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4322);

/* Same three places editor.mjs looks, and the same reason: Playwright is a
   developer's tool, not a dependency of anything the site serves. */
const require = createRequire(import.meta.url);
let chromium;
for (const where of ['playwright', 'playwright-core',
                     '/opt/node22/lib/node_modules/playwright',
                     '/usr/lib/node_modules/playwright']) {
  try { ({ chromium } = require(where)); break; } catch { /* try the next */ }
}
if (!chromium) {
  console.error('Playwright is not installed. Run:  npm i -D playwright\n' +
    'It is only needed to run this test — the site itself has no dependencies.');
  process.exit(1);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.xml': 'application/xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };

/* Straight off the repository — nothing here needs standing in for, so
   what is tested is exactly what is deployed. */
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    if (path.includes('..')) { res.writeHead(400).end(); return; }
    const file = join(ROOT, path);
    if (!existsSync(file)) { res.writeHead(404).end('not here'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  });
  return new Promise((ok) => server.listen(PORT, () => ok(server)));
}

/* How many rulings and records there actually are, read from the one file
   that holds them. These counts were typed in as `6` and `> 20`, and the
   day a seventh fatwa was added three assertions went red for being out
   of date rather than for a fault — the same way an assertion that named
   a particular unpaired post went red once when that post was paired.
   Count what you matched, but take the expected number from the source
   of truth. */
const library = (function () {
  const box = {};
  new Function('window', readFileSync(join(ROOT, 'content.js'), 'utf8')).call(box, box);
  const c = box.siteContent;
  const every = (c.categories || []).flatMap((cat) => cat.works || []).concat(c.rulings || []);
  return {
    rulings: (c.rulings || []).length,
    records: every.length,
    record: (id) => every.find((r) => r.id === id),
    /* Every record, so a guard can ask the library a question rather
       than be told the answer — the counts here already read content.js
       for the same reason. */
    all: () => every
  };
})();

/* The faces the site may set Urdu BODY text in, named once because
   three separate assertions ask the question and all three were written
   when there was only Mehr. Making Jameel the default turned all three
   red at once, for one reason — which is the signal that the literal
   belonged in a constant rather than in each of them.

   Aslam is deliberately NOT here. A heading is told from the body under
   it by being a bold Naskh rather than by being bigger, and an assertion
   that accepted Aslam as a body face would stop saying so. */
const URDU_BODY_FACES = ['Mehr Nastaliq Web', 'Jameel Noori Nastaleeq'];

let passed = 0;
const failed = [];
function t(name, ok, detail) {
  if (ok) { passed++; console.log('  ✓ ' + name); }
  else { failed.push(name); console.log('  ✗ ' + name + (detail ? '\n      ' + detail : '')); }
}
/* How long each group takes, so a slow one can be found rather than
   guessed at. The suite runs a real browser over five pages at up to
   nine widths; without this, "the tests are slow" has no answer. */
let groupAt = Date.now();
let groupName = '';
function group(name) {
  if (groupName) console.log(`    (${((Date.now() - groupAt) / 1000).toFixed(1)}s)`);
  groupName = name;
  groupAt = Date.now();
  console.log('\n' + name);
}

const server = await serve();
const browser = await chromium.launch();
const threw = [];

/* Google's CDN is turned away, the same way editor.mjs turns it away: the
   test then needs no network at all, and everything asserted below is
   which side of a box something landed on or how many columns a grid
   resolved to — neither of which the typeface decides. Waiting on a real
   round trip to another origin would only make the run slow and its
   result dependent on someone else's uptime. */
async function open(width, path, scheme) {
  const context = await browser.newContext({ viewport: { width, height: 1000 },
    ...(scheme ? { colorScheme: scheme } : {}) });
  await context.route('https://fonts.g**', (r) => r.abort());
  const page = await context.newPage();
  page.on('pageerror', (e) => threw.push(width + 'px: ' + e.message));
  /* domcontentloaded, not networkidle. Google's CDN is turned away a few
     lines above, so networkidle has nothing to go quiet about and simply
     waits out its own settling period on every load — and this suite
     opens a page more than thirty times, at up to nine widths. The page
     is rendered by script.js at the end of <body>, so by the time the
     document has loaded the library is drawn; `fonts.ready` covers the
     two self-hosted faces, which is all that is left to wait for. Seven
     and a half minutes to about one. */
  await page.goto(`http://127.0.0.1:${PORT}${path || '/index.html'}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return { context, page };
}

/* The strip advances on its own every few seconds. Every measurement of
   where it is sitting has to take hold of it first, or the number
   depends on how long the page took to load — the sort of flake that
   passes for weeks and then fails on a slow morning. A real pointerdown
   is what a reader's finger raises, and it is what stops it for good. */
async function stopAuto(page) {
  await page.evaluate(() => {
    const section = document.getElementById('recent');
    if (section) section.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  });
}

try {
  /* ---- the fatawa grid ---- */
  group('the fatawa grid');
  {
    const { context, page } = await open(1440);
    const grid = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.ruling')].map((el) => {
        const box = el.getBoundingClientRect();
        return { x: Math.round(box.x), h: Math.round(box.height), w: Math.round(box.width) };
      });
      const edges = [...new Set(cards.map((c) => c.x))].sort((a, b) => a - b);
      const columns = edges.length;
      const last = cards[cards.length - 1];
      return { columns, count: cards.length, heights: cards.map((c) => c.h),
               widths: cards.map((c) => c.w), columnEdges: edges,
               lastX: last.x, lastWidth: last.w,
               lastRow: cards.length % columns || columns };
    });
    t('resolves to three columns inside the 1180px shell',
      grid.columns === 3, JSON.stringify(grid));
    /* This used to read `lastRow > 1` — never leave a card alone on the
       last row. It held while there were six rulings and two perfect
       rows of three, and the seventh made it unsatisfiable: measured
       across every width, 7 cards give 3+3+1 at three columns and
       2+2+2+1 at two, and no column count above one avoids an orphan for
       seven. The next ruling moves the problem rather than solving it.

       A check that refuses to publish the library as it already stands
       is a check nobody can keep — the same lesson `unmarkedReferences`
       learned. So it asks the thing that can hold and still catches the
       fault it was written for, which was a column count that mis-sized
       a card: a card alone on the last row is the same width as its
       siblings and starts on one of their column edges, rather than
       being stretched across the gap or shrunk into half a track. */
    t('a card alone on the last row is sized like its siblings',
      grid.lastRow > 1 ||
      (Math.abs(grid.lastWidth - grid.widths[0]) <= 1 && grid.columnEdges.includes(grid.lastX)),
      JSON.stringify(grid));
    t('every card on a row stands the same height',
      new Set(grid.heights).size <= Math.ceil(grid.count / grid.columns), JSON.stringify(grid.heights));
    /* The bar was a flat 60px and the seventh ruling hit it exactly — not
       by being long, but by changing which cards share a row: the three
       shortest ended up together, so the shortest row dropped to 319
       against a tallest of 379. The tallest row is driven by an Urdu
       title that takes two lines, and has been since before this ruling
       existed.

       A proportion is the stable form of the same question, and the
       fault it guards — one description so long it swells its row past
       the others — is caught far below this. Row heights are content and
       the pairing reshuffles on every addition; what must not happen is
       one row standing half again as tall as another. */
    const tallest = Math.max(...grid.heights);
    const shortest = Math.min(...grid.heights);
    t('no row stands much taller than the shortest',
      tallest <= shortest * 1.25,
      `tallest ${tallest} against shortest ${shortest} — ${Math.round(100 * (tallest / shortest - 1))}% over`);
    await context.close();
  }

  /* ---- the library rows ---- */
  group('a row reads on one axis');
  {
    const { context, page } = await open(1440);
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('.work')].map((work) => {
        const edge = (el) => {
          if (!el) return null;
          const box = el.getBoundingClientRect();
          return { l: Math.round(box.left), r: Math.round(box.right) };
        };
        const head = work.querySelector('.work-head');
        return {
          id: work.getAttribute('data-id'),
          rtl: head.classList.contains('reads-rtl'),
          title: edge(work.querySelector('.record-title')),
          kind: edge(work.querySelector('.work-kind')),
          meta: edge(work.querySelector('.record-meta'))
        };
      }));

    t('there are rows to measure', rows.length > 0, String(rows.length));
    t('a right-to-left row ends its title and its kind label on the same edge',
      rows.filter((r) => r.rtl && r.kind).every((r) => Math.abs(r.title.r - r.kind.r) < 3),
      JSON.stringify(rows.filter((r) => r.rtl && r.kind && Math.abs(r.title.r - r.kind.r) >= 3)));
    t('a left-to-right row starts its title and its kind label on the same edge',
      rows.filter((r) => !r.rtl && r.kind).every((r) => Math.abs(r.title.l - r.kind.l) < 3),
      JSON.stringify(rows.filter((r) => !r.rtl && r.kind && Math.abs(r.title.l - r.kind.l) >= 3)));
    t('nothing on a row is stranded across it from the title',
      rows.every((r) => !r.meta || (r.rtl ? r.meta.r <= r.title.r + 3 : r.meta.l >= r.title.l - 3)),
      JSON.stringify(rows.filter((r) => r.meta && (r.rtl ? r.meta.r > r.title.r + 3 : r.meta.l < r.title.l - 3))));

    /* ---- what a row says it would open ---- */
    group('a row says what it would open');
    const meta = await page.evaluate(() =>
      [...document.querySelectorAll('.work')].map((work) => ({
        id: work.getAttribute('data-id'),
        text: (work.querySelector('.record-meta') || {}).textContent || '',
        pending: work.classList.contains('work-pending')
      })));
    t('every published record carries a metadata line',
      meta.filter((m) => !m.pending).every((m) => m.text.trim()),
      JSON.stringify(meta.filter((m) => !m.pending && !m.text.trim()).map((m) => m.id)));
    t('a record still waiting for its file claims nothing',
      meta.filter((m) => m.pending).every((m) => !m.text.trim()),
      JSON.stringify(meta.filter((m) => m.pending && m.text.trim()).map((m) => m.id)));
    t('a piece that reads on the site says so, and gives its date',
      meta.some((m) => /Read here/.test(m.text) && /\d{4}/.test(m.text)),
      JSON.stringify(meta.map((m) => m.text)));
    t('a record with several files counts them',
      meta.some((m) => /^\d+ PDFs/.test(m.text.trim())),
      JSON.stringify(meta.map((m) => m.text)));
    /* An English piece is labelled in English. The kinds are catalogued
       in Urdu, so an English essay wore مضمون on its row, its page and
       its share card until site.recordKind translated it. */
    const kinds = await page.evaluate(() =>
      [...document.querySelectorAll('.work')].map((work) => {
        const label = work.querySelector('.work-kind');
        const record = window.site.findRecord(work.getAttribute('data-id'));
        return label ? {
          id: record.id,
          language: record.language,
          text: label.textContent.trim(),
          latin: label.classList.contains('latin'),
          font: getComputedStyle(label).fontFamily,
          size: Math.round(parseFloat(getComputedStyle(label).fontSize))
        } : null;
      }).filter(Boolean));
    const arabicScript = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
    t('a left-to-right record is labelled in a script it reads',
      kinds.filter((k) => k.language === 'en').every((k) => k.latin && !arabicScript.test(k.text)),
      JSON.stringify(kinds.filter((k) => k.language === 'en')));
    t('a right-to-left record keeps its own word',
      kinds.filter((k) => k.language !== 'en').every((k) => !k.latin && arabicScript.test(k.text)),
      JSON.stringify(kinds.filter((k) => k.language !== 'en' && k.latin)));
    /* The rule that sets an English title in the display serif used to
       reach the kind beside it and set "Essay" at 19px next to a 12px
       metadata line. It is scoped to .record-title now. */
    t('an english kind is not dressed as a title',
      kinds.filter((k) => k.latin).every((k) => k.size <= 14 && !/Newsreader/.test(k.font)),
      JSON.stringify(kinds.filter((k) => k.latin)));

    t('the language named is the file’s, not the title’s',
      /* An Urdu-titled article whose only file is an English PDF must say
         English. This is the whole point of the line — it describes what
         opening it would get you, which is not always what the title is
         written in. */
      meta.some((m) => /English/.test(m.text)) && meta.some((m) => /Arabic/.test(m.text)),
      JSON.stringify(meta.map((m) => m.text)));
    await context.close();
  }

  /* ---- the section labels ---- */
  group('an urdu label stays beside what it names');
  {
    const { context, page } = await open(1440);
    const labels = await page.evaluate(() =>
      [...document.querySelectorAll('.section-label.urdu, .category-urdu')].map((el) => {
        const block = el.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        return { text: el.textContent.trim().slice(0, 20), fromLeft: Math.round(text.left - block.left) };
      }));
    t('there are labels to measure', labels.length >= 8, String(labels.length));
    t('none of them has drifted to the far edge of its block',
      labels.every((l) => l.fromLeft < 4),
      JSON.stringify(labels.filter((l) => l.fromLeft >= 4)));
    await context.close();
  }

  /* ---- urdu stacked against english ----

     The rule above measures the labels, because labels are what went
     wrong. This measures the family they belong to: a block of Urdu with
     a block of English directly above or below it, on four pages at two
     widths. Two lines stacked in one column should begin on the same
     edge, whichever scripts they are in.

     This is where the fault keeps coming back, and it has now been found
     seven times. `.urdu` carries `text-align: right` along with the
     font, and an Urdu element also carries `dir="rtl"`, which turns even
     an inherited `text-align: start` into right — so the words go to the
     far edge of their own box while the English line above starts at the
     column edge. Nothing in the markup says so. Two of the seven were
     found by this check and by nothing else: the hero's Urdu line, wrong
     since the day it was written, and every open row in the library,
     where the two descriptions of one work sat at opposite edges.

     Deliberately not a sweep of every Urdu element. A block of Urdu
     among other Urdu — the bio, a post's body — is right-aligned because
     that is how the script sets, and flagging it would be flagging the
     language for being itself. It is only when the two are stacked that
     they have an edge to share. */
  group('urdu stacked against english starts on the same edge');
  {
    const PAGES = ['/index.html', '/apps/zakat-calculator.html',
                   '/posts/reservations-shariah-screening-stocks.html',
                   /* The only page carrying an Arabic footnote *and* an
                      English cross-link inside an RTL container — neither
                      arrangement had ever been measured. */
                   '/posts/log-barabar-kyun-nahin.html',
                   /* The first pages putting Arabic honorifics inside
                      English prose — an RTL run of a *third* script in a
                      left-reading paragraph, which neither the Urdu nor
                      the Latin cases above had ever covered. */
                   '/posts/the-strong-and-the-trustworthy.html',
                   '/posts/qawi-aur-ameen.html',
                   '/works/saa-ki-tahqeeq.html',
                   /* Both landing pages. The fatawa page stacks an Urdu
                      description against its English one inside every
                      card — six of them, the arrangement this group was
                      written for — and the author page is a column of
                      Urdu prose under English headings. Neither had ever
                      been measured, because neither existed. */
                   '/fatawa/index.html',
                   '/author/index.html',
                   /* An English ruling whose description pair stacks
                      English over Urdu, with a standfirst above both. */
                   '/works/vegetarianism-and-veganism.html'];
    const measure = () => {
      const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
      const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3)
        .map((n) => n.textContent).join('').trim();
      const script = (text) => {
        const rtl = (text.match(ARABIC) || []).length;
        const lat = (text.match(/[A-Za-z]/g) || []).length;
        if (!rtl && !lat) return '';
        return rtl > lat ? 'rtl' : 'ltr';
      };
      /* Where the words are, not where the box is. */
      const ink = (el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        const x = [...r.getClientRects()].filter((v) => v.width > 0.5 && v.height > 0.5);
        if (!x.length) return null;
        return { left: Math.min(...x.map((v) => v.left)), right: Math.max(...x.map((v) => v.right)),
                 top: Math.min(...x.map((v) => v.top)), bottom: Math.max(...x.map((v) => v.bottom)) };
      };
      const isBlock = (el) => {
        const d = getComputedStyle(el).display;
        return d === 'block' || d === 'flex' || d === 'grid' || d === 'list-item';
      };
      const resolved = (el) => {
        const cs = getComputedStyle(el);
        let a = cs.textAlign;
        if (a === 'start' || a === '') a = cs.direction === 'rtl' ? 'right' : 'left';
        if (a === 'end') a = cs.direction === 'rtl' ? 'left' : 'right';
        return a;
      };
      /* A box shrunk to its own longest line is *placed*, not aligned. A
         work's page does this deliberately — section 11 of styles.css
         explains why — so that the box ends at the page's margin while a
         long run of English still reads from its own left. Judge those on
         where the box sits, not on which way the text runs inside it. */
      const fits = (el) => {
        const b = el.getBoundingClientRect(), k = ink(el);
        return !!k && b.width - (k.right - k.left) < 10;
      };

      const pairs = [];
      for (const el of document.querySelectorAll('body *')) {
        if (!el.getClientRects().length) continue;
        const text = own(el);
        if (script(text) !== 'rtl' || !isBlock(el)) continue;
        /* A tag is a pill in a wrapping row, not a line of a column. A
           post's body carries the alignment its author chose block by
           block in the writing box — a decision, not a default. */
        if (el.closest('.tag-row, .post-body, .writing-canvas')) continue;

        for (const sib of [el.previousElementSibling, el.nextElementSibling]) {
          if (!sib || !sib.getClientRects().length) continue;
          /* The sibling's own words, or those of the one thing inside it
             — a paragraph holding a single link still counts. */
          const sibText = own(sib) || (sib.children.length === 1 ? sib.textContent.trim() : '');
          if (script(sibText) !== 'ltr' || !isBlock(sib)) continue;
          /* Prose against prose. A control is sized and placed by what it
             does, not by the column it sits in, so asking whether a button
             begins where the paragraph above it begins has no answer —
             "Open the app" on the app page was being paired with the Urdu
             call to action above it. It passed only because the old
             parent-direction shortcut called both of them "left"; the
             moment the edge was measured rather than assumed, three
             meaningless pairs surfaced. */
          if (sib.matches('.button, .text-link, .file-download, .document-link') ||
              sib.closest('.app-open, .page-tools, .work-page-files, .ruling-foot')) continue;
          const a = ink(el), b = ink(sib);
          if (!a || !b) continue;
          /* Stacked, not side by side. Two things on one line of a flex
             row are siblings too, and of course they do not start
             together — that is what a row is. */
          if (a.top < b.bottom - 2 && b.top < a.bottom - 2) continue;

          const ea = resolved(el), eb = resolved(sib);
          if (/center|justify/.test(ea) || /center|justify/.test(eb)) continue;

          const one = { urdu: text.replace(/\s+/g, ' ').slice(0, 24),
                        cls: String(el.className).slice(0, 34),
                        english: sibText.replace(/\s+/g, ' ').slice(0, 24) };

          const parent = el.parentElement;
          const ps = getComputedStyle(parent);

          /* A box that hugs its own longest line is placed rather than
             aligned, and that is true whether it holds one line or four —
             so this has to be asked before anything below it. */
          if (fits(el) || fits(sib)) {
            const ab = el.getBoundingClientRect(), bb = sib.getBoundingClientRect();
            const pb = parent.getBoundingClientRect();
            /* Which edge a placed box is placed *against* is a fact about
               the box, and it used to be inferred from the parent's
               direction instead. That held while the only placed box on
               the site was `own-edge` — Urdu in a left-reading panel,
               placed left, parent `ltr`. It broke the day the mirror
               arrived: `own-edge-latin` places an English box against the
               *right* of a panel whose container is still `ltr`, because
               the thing that reads right-to-left there is the record, not
               the column. The guard then compared left edges and reported
               six work rows 161 to 619px apart, all of them correct.
               So measure it: the edge a box sits nearer is the edge it
               was placed against, and the pair must agree about which.
               Disagreeing is the fault itself, as below — one block
               against the left and its sibling against the right is the
               panel pulled apart, whatever the distance. */
            /* A box that spans the column is placed against both edges
               and so cannot disagree with its sibling about which — it
               takes whichever edge the sibling was placed against. Only
               two *shrunk* boxes on opposite edges are the panel pulled
               apart. Getting this wrong the first time reported every
               LTR-record row as a fault, because the English half spans
               the column and the tie-break called that "right" while its
               `own-edge` Urdu sibling was placed left. */
            const spans = (b) =>
              Math.abs(b.left - pb.left) <= 1 && Math.abs(b.right - pb.right) <= 1;
            const sideOf = (b) => spans(b) ? null
              : (Math.abs(b.right - pb.right) <= Math.abs(b.left - pb.left) ? 'right' : 'left');
            const sa = sideOf(ab), sb = sideOf(bb);
            const side = sa || sb || 'left';
            const split = sa && sb && sa !== sb;
            pairs.push({ ...one, edge: 'box-' + (split ? sa + '/' + sb : side),
              apart: split ? 9999
                : Math.round(side === 'right' ? ab.right - bb.right : ab.left - bb.left) });
            continue;
          }

          /* Two stacked blocks in different scripts do not share an
             alignment — each sets on its own reading edge, which is what
             `own-edge` is for and what the group below measures. What
             they must share is where the *block* begins in the column.

             Which edge to compare depends on how many lines the Urdu
             takes. On one line the block hugs its words, so the ink is
             the block and comparing ink catches a line that has drifted
             — the hero's did, by 234px, and nothing else found it. On
             several lines the ink is legitimately ragged on that side,
             so the block's own edge is the honest measure. */
          const linesIn = (node) => {
            const rows = [];
            const rr = document.createRange();
            rr.selectNodeContents(node);
            for (const x of [...rr.getClientRects()].filter((v) => v.width > 0.5 && v.height > 0.5)) {
              if (!rows.some((y) => Math.abs(y - x.top) < Math.max(4, x.height * 0.5))) rows.push(x.top);
            }
            return rows.length;
          };
          /* Both blocks, not just the Urdu one. The ink comparison below
             only means something when each block hugs its own words; a
             block that wraps fills the column and its ink reaches both
             edges, so it cannot be said to sit on one of them. Asking
             only about the Urdu reported the az-Zukhruf row as pulled
             apart — one line of Urdu on the right beside four lines of
             English whose right edge reached the same pixel. */
          const lines = Math.max(linesIn(el), linesIn(sib));
          if (lines > 1) {
            /* The edge the block *begins* on, which is the right one in a
               right-reading column — not the left one always.
               Hardcoding left was wrong and said so the first time a
               title grew long enough to wrap: the Urdu title of a post
               and the date under it were reported 78px apart while their
               right edges — where the script starts, and where a reader
               looks — sat at exactly the same pixel. The 78 was on the
               far side, where Urdu *ends*, and it was there because the
               two blocks carry different max-widths, which is a layout
               fact and not a fault.
               Nothing is weakened by this: in a left-reading column,
               where every fault this group has caught actually lived,
               "begins" is still the left edge and the measure is
               unchanged. */
            const ab = el.getBoundingClientRect(), bb = sib.getBoundingClientRect();
            const side = ps.direction === 'rtl' ? 'right' : 'left';
            pairs.push({ ...one, edge: 'block-' + side, lines,
              apart: Math.round(side === 'right' ? ab.right - bb.right : ab.left - bb.left) });
            continue;
          }
          /* Pulling to opposite edges is the fault itself, not a distance
             — there is no tolerance that makes it acceptable. */
          pairs.push({ ...one, edge: ea === eb ? ea : ea + '/' + eb,
            apart: ea !== eb ? 9999 : Math.round(ea === 'right' ? a.right - b.right : a.left - b.left) });
        }
      }
      return pairs;
    };

    /* One context per width walked across the four pages, rather than a
       fresh browser for each — and domcontentloaded plus a real wait on
       the fonts rather than networkidle, which here only waits out a
       timeout because Google's CDN is already turned away. */
    let seen = 0;
    const apart = [];
    for (const width of [1440, 380]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push(width + 'px: ' + e.message));
      for (const path of PAGES) {
        await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        /* Every fold open, or half the Urdu on the site is never seen. */
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(120);
        const rows = await page.evaluate(measure);
        seen += rows.length;
        rows.filter((r) => Math.abs(r.apart) > 8).forEach((r) => apart.push({ width, path, ...r }));
      }
      await context.close();
    }
    t(`there are stacked pairs to measure — ${seen} of them`, seen >= 40, String(seen));
    t('every one of them begins on the same edge as the line it sits with',
      apart.length === 0, JSON.stringify(apart.slice(0, 6), null, 1));
  }

  /* ---- urdu sets on its own edge ----

     The check above asks whether two stacked lines *start* together. It
     is not the whole question, and the Zakat app's page proved it: the
     Urdu description passed that check while reading badly, because
     `align-left` on a paragraph of Urdu pins every line at the left —
     which means every line *begins*, on the right where the script
     begins, in a different place. The English equivalent is a paragraph
     set ragged-left.

     So this asks the other half: a block of Urdu or Arabic that takes
     more than one line must be flush on the edge its own script begins
     from. Ragged on the far side is right; ragged on the reading side is
     the fault.

     A post's body is exempt. The writing box has alignment buttons and
     an author who presses one has made a decision; this is about what
     the site does when nobody chose. */
  group('urdu sets flush on the edge it reads from');
  {
    /* The shares post is here because it is the longest run of Urdu prose
       on the site — forty-odd paragraphs and ten headings — and because
       it is where the last two faults of this kind actually landed. */
    const PAGES = ['/index.html', '/apps/zakat-calculator.html',
                   '/works/saa-ki-tahqeeq.html',
                   '/posts/reservations-shariah-screening-stocks.html',
                   '/posts/log-barabar-kyun-nahin.html',
                   '/posts/the-strong-and-the-trustworthy.html',
                   '/posts/qawi-aur-ameen.html',
                   '/fatawa/index.html',
                   '/author/index.html',
                   /* An English ruling whose description pair stacks
                      English over Urdu, with a standfirst above both. */
                   '/works/vegetarianism-and-veganism.html',
                   /* Three paragraphs of Urdu prose on a right-reading
                      page — the longest unbroken Urdu any work page has
                      carried, and the case where a line that began in a
                      different place would be most visible. */
                   '/works/vegetarianism-and-veganism-urdu.html'];
    const measure = () => {
      const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        if (!el.getClientRects().length) continue;
        /* A post's body used to be exempt whole, on the grounds that its
           author pressed the alignment buttons themselves. That was too
           broad: the site *interprets* those buttons, and for months it
           ignored them outright — every Urdu paragraph came out justified
           whatever was chosen, and when that was fixed, `align-left` read
           literally and ragged the edge four paragraphs begin from. So
           the body is measured too. Only a centred block is exempt, since
           centring rags both edges by definition, and the editor's live
           canvas, which is mid-edit and not a published page. */
        if (el.closest('.writing-canvas')) continue;
        if (el.closest('.align-center') || /\balign-center\b/.test(String(el.className))) continue;
        const text = [...el.childNodes].filter((n) => n.nodeType === 3)
          .map((n) => n.textContent).join('').trim();
        if (!text) continue;
        const rtl = (text.match(ARABIC) || []).length;
        const lat = (text.match(/[A-Za-z]/g) || []).length;
        if (rtl <= lat) continue;

        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden') continue;
        /* Blocks only. An Arabic phrase quoted inside an English
           sentence — a book title, a line of hadith — flows with the
           line it sits in and cannot be flush with anything; that is
           what `.arabic-inline` is for, and it is not this rule's
           business. */
        if (cs.display.indexOf('inline') === 0) continue;
        let align = cs.textAlign;
        if (align === 'start' || align === '') align = cs.direction === 'rtl' ? 'right' : 'left';
        if (align === 'end') align = cs.direction === 'rtl' ? 'left' : 'right';
        if (align === 'center' || align === 'justify') continue;

        /* Runs grouped into visual lines: getClientRects gives one rect
           per directional run, so a line holding a digit or a full stop
           comes back as three. */
        const r = document.createRange();
        r.selectNodeContents(el);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0.5 && x.height > 0.5);
        const lines = [];
        for (const x of rects) {
          const line = lines.find((l) => Math.abs(l.top - x.top) < Math.max(4, x.height * 0.5));
          if (line) { line.left = Math.min(line.left, x.left); line.right = Math.max(line.right, x.right); }
          else lines.push({ top: x.top, left: x.left, right: x.right });
        }
        if (lines.length < 2) continue;

        /* Flush on the reading edge — the right, for these. */
        const rights = lines.map((l) => l.right);
        const spread = Math.max(...rights) - Math.min(...rights);
        out.push({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40),
                   text: text.replace(/\s+/g, ' ').slice(0, 26),
                   align, lines: lines.length, spread: Math.round(spread) });
      }
      return out;
    };

    let seen = 0;
    const ragged = [];
    for (const width of [1440, 380]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push(width + 'px: ' + e.message));
      for (const path of PAGES) {
        await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(120);
        const rows = await page.evaluate(measure);
        seen += rows.length;
        rows.filter((x) => x.spread > 3).forEach((x) => ragged.push({ width, path, ...x }));
      }
      await context.close();
    }
    t(`there are multi-line urdu blocks to measure — ${seen} of them`, seen >= 8, String(seen));
    t('every one of them is flush where its script begins, ragged on the far side',
      ragged.length === 0, JSON.stringify(ragged.slice(0, 6), null, 1));
  }

  /* ---- and the same question asked of the english ----

     The group above measures Urdu blocks, so a ragged *English* one was
     invisible to it — "a guard that inspects only what is marked cannot
     see what is not", in one more place. `proseBlock` handed both halves
     of an Urdu record's panel a flat `align-right`, which rags the edge
     English begins from: ten lines of the falaq/nas description started
     at [511, 618, 529, 493, 526, 543, 517, 502, 575, 674]. The reader's
     word for it was that the cards looked misaligned.

     Neither of the two groups above could fail on it. The stacked-pairs
     one asks where a block *begins* and both blocks did begin on the same
     edge; this asks whether the lines *inside* one block begin together,
     which is the actual fault. Proved by restoring it. */
  group('english sets flush on the edge it reads from');
  {
    /* The same pages the Urdu group walks, plus the technology post,
       which is the longest run of English prose on the site and the one
       the reader was looking at. */
    const PAGES = ['/index.html', '/apps/zakat-calculator.html',
                   '/works/vegetarianism-and-veganism.html',
                   '/works/otherthan-falaq-nas-dam.html',
                   '/posts/technology-shapes-people.html',
                   '/posts/the-strong-and-the-trustworthy.html',
                   '/posts/reservations-shariah-screening-stocks.html',
                   '/fatawa/index.html',
                   '/author/index.html'];
    const measureLatin = () => {
      const out = [];
      for (const el of document.querySelectorAll('p, h1, h2, h3, li, blockquote, span, div')) {
        const text = [...el.childNodes]
          .filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
        if (text.length < 24) continue;
        /* Latin blocks only — the group above owns the other script. A
           passage may carry an inline Arabic phrase and still be English
           prose, so this asks what the majority of the letters are. */
        const arabic = (text.match(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g) || []).length;
        const latin = (text.match(/[A-Za-z]/g) || []).length;
        if (latin === 0 || arabic > latin) continue;
        const cs = getComputedStyle(el);
        if (cs.display.indexOf('inline') === 0) continue;
        let align = cs.textAlign;
        if (align === 'start' || align === '') align = cs.direction === 'rtl' ? 'right' : 'left';
        if (align === 'end') align = cs.direction === 'rtl' ? 'left' : 'right';
        /* Centre is a decision and justify is flush on both edges by
           definition; neither can be ragged on the side this measures. */
        if (align === 'center' || align === 'justify') continue;

        const r = document.createRange();
        r.selectNodeContents(el);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0.5 && x.height > 0.5);
        /* Grouped with a tolerance on `top`, because an inline Arabic run
           sits on its own baseline and comes back as a rect of its own.
           Without the tolerance a correct paragraph reports one line out
           of place — which is exactly how a hand-rolled probe for this
           once claimed 284 faults out of 525 blocks. */
        const lines = [];
        for (const x of rects) {
          const line = lines.find((l) => Math.abs(l.top - x.top) < Math.max(4, x.height * 0.5));
          if (line) { line.left = Math.min(line.left, x.left); line.right = Math.max(line.right, x.right); }
          else lines.push({ top: x.top, left: x.left, right: x.right });
        }
        if (lines.length < 2) continue;

        /* Flush on the reading edge — the left, for these. */
        const lefts = lines.map((l) => l.left);
        out.push({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40),
                   text: text.replace(/\s+/g, ' ').slice(0, 26), align, lines: lines.length,
                   spread: Math.round(Math.max(...lefts) - Math.min(...lefts)) });
      }
      return out;
    };

    let seenLatin = 0;
    const raggedLatin = [];
    for (const width of [1440, 380]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push(width + 'px: ' + e.message));
      for (const path of PAGES) {
        await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(120);
        const rows = await page.evaluate(measureLatin);
        seenLatin += rows.length;
        rows.filter((x) => x.spread > 3).forEach((x) => raggedLatin.push({ width, path, ...x }));
      }
      await context.close();
    }
    t(`there are multi-line english blocks to measure — ${seenLatin} of them`,
      seenLatin >= 20, String(seenLatin));
    t('every one of them begins its lines together',
      raggedLatin.length === 0, JSON.stringify(raggedLatin.slice(0, 6), null, 1));
  }

  /* ---- a category head ---- */
  group('a category is named once, in two scripts');
  {
    const { context, page } = await open(1440);
    const heads = await page.evaluate(() =>
      [...document.querySelectorAll('.work-category-head')].map((head) => {
        const left = (el) => (el ? Math.round(el.getBoundingClientRect().left) : null);
        return {
          english: left(head.querySelector('h3')),
          urdu: left(head.querySelector('.category-urdu')),
          count: (head.querySelector('.work-category-count') || {}).textContent || '',
          works: head.closest('.work-category').querySelectorAll('.work').length
        };
      }));
    t('both names start from the same edge',
      heads.every((h) => h.urdu === null || Math.abs(h.english - h.urdu) < 4),
      JSON.stringify(heads));
    t('the count matches the rows under it',
      heads.every((h) => h.count.trim() === h.works + (h.works === 1 ? ' work' : ' works')),
      JSON.stringify(heads));
    await context.close();
  }

  /* ---- search ---- */
  group('the search still works');
  {
    const { context, page } = await open(1440);
    const total = await page.evaluate(() => document.querySelectorAll('.work').length);
    await page.fill('#work-search', 'zakat');
    await page.waitForTimeout(200);
    const hit = await page.evaluate(() => ({
      count: document.getElementById('search-count').textContent,
      marks: document.querySelectorAll('.record-title mark').length,
      shownRulings: [...document.querySelectorAll('.ruling')].filter((e) => !e.hidden).length
    }));
    t('a word in a fatwa finds the fatwa', /fatwa/.test(hit.count), JSON.stringify(hit));
    t('the word typed is marked inside the title it was found in', hit.marks > 0, JSON.stringify(hit));
    t('a fatwa the search hid really is hidden', hit.shownRulings < 5, JSON.stringify(hit));

    await page.fill('#work-search', 'xyzzy');
    await page.waitForTimeout(200);
    t('nothing matching says so',
      /Nothing matches/.test(await page.evaluate(() => document.getElementById('search-count').textContent)));

    await page.fill('#work-search', '');
    await page.waitForTimeout(200);
    t('clearing it brings everything back',
      (await page.evaluate(() => [...document.querySelectorAll('.work')].filter((e) => !e.hidden).length)) === total);
    const badges = await page.evaluate(() =>
      [...document.querySelectorAll('.work-category-count')].map((b) => b.textContent));
    t('…and the category counts go back to counting the category',
      badges.length > 0 && badges.every((b) => / works?$/.test(b) && b.indexOf(' of ') === -1),
      JSON.stringify(badges));
    await context.close();
  }

  /* ---- the posts' words arrive with the first search ------------------

     content.js used to end with the full text of every post, two thirds
     of its bytes, loaded by every page to show a title. The words are in
     search-index.js now, fetched the first time the box is used. Two
     things can go wrong with that, and this watches both: the words creep
     back into content.js, or they never arrive and a search for something
     only a post's body says finds nothing. The word is chosen here, from
     the files, as one that is in a post's body and nowhere in content.js
     — so before the index arrives nothing can match it. */
  group('a word only a post\'s body says finds the post, once the words arrive');
  {
    const contentText = readFileSync(join(ROOT, 'content.js'), 'utf8');
    const box = { window: {} };
    new Function('window', readFileSync(join(ROOT, 'search-index.js'), 'utf8')).call(box, box.window);
    const words = box.window.siteSearchIndex || {};
    const lower = contentText.toLowerCase();
    let pick = null;
    for (const id of Object.keys(words)) {
      const found = (String(words[id].text).match(/\b[a-z]{9,}\b/g) || [])
        .find((w) => !lower.includes(w) && Object.keys(words).filter((other) => other !== id)
          .every((other) => !String(words[other].text).toLowerCase().includes(w)));
      if (found) { pick = { id, word: found }; break; }
    }
    t('a word only one post\'s body has was found to search for', !!pick, Object.keys(words).length + ' posts in search-index.js');
    /* The whole of each post is no longer in the file every page loads.
       Probed from the middle of each post: a post's opening line can
       rightly be its description too (alfaz-ka-intikhab's is). */
    const carried = Object.keys(words).filter((id) => {
      const text = String(words[id].text);
      return contentText.includes(text.slice(Math.floor(text.length / 2), Math.floor(text.length / 2) + 120));
    });
    t('content.js does not carry the posts\' words — ' + Object.keys(words).length + ' posts looked at',
      Object.keys(words).length > 5 && carried.length === 0 && !/searchIndex/.test(contentText),
      carried.join(', ') || 'searchIndex is still in content.js');
    if (pick) {
      const { context, page } = await open(1440);
      const asked = [];
      page.on('request', (r) => { if (/search-index\.js/.test(r.url())) asked.push(r.url()); });
      const before = await page.evaluate(() => typeof window.siteSearchIndex);
      t('  …and a page that has not searched has not loaded them', before === 'undefined' && asked.length === 0,
        before + ', ' + asked.length + ' requests');
      await page.locator('#work-search').click();
      await page.keyboard.type(pick.word);
      const shown = await page.waitForFunction((id) => {
        const row = document.querySelector('[data-id="' + id + '"]');
        return row && !row.hidden && /\d/.test(document.getElementById('search-count').textContent);
      }, pick.id, { timeout: 8000 }).then(() => true, () => false);
      const state = await page.evaluate((id) => ({
        count: document.getElementById('search-count').textContent,
        visible: [...document.querySelectorAll('.work[data-id], .ruling[data-id]')].filter((e) => !e.hidden)
          .map((e) => e.getAttribute('data-id'))
      }), pick.id);
      t('typing "' + pick.word + '" finds ' + pick.id + ', and only it',
        shown && state.visible.length === 1 && state.visible[0] === pick.id, JSON.stringify(state));
      t('  …having loaded search-index.js once', asked.length === 1, asked.join(', ') || 'never asked for');
      await context.close();
    }
  }

  /* ---- a search brings the reader to the results ----------------------

     Reported as *I search commodities it filters the page but mobile
     screens have the fatwa scrolled down*. Measured at 390px before the
     fix: the box sits 2040px down the page and a term matching one work
     and one fatwa put them at 2363 and 2734 — so the filter ran, the count
     said "1 work and 1 fatwa", and neither was anywhere on the screen.
     Nothing scrolled, so what a reader saw depended entirely on where they
     happened to be standing.

     This measures the result, not the mechanism: where the surviving cards
     land in the viewport. There are three ways to break it — never
     anchoring, anchoring to the wrong line, and letting the furniture
     between the sections grow again — and all three come out here. */
  group('a search brings the results onto the screen');
  {
    const phone = async (path) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push('search ux: ' + e.message));
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      /* The strip advances on its own; a measurement taken while it is
         moving depends on how long the load took. */
      await page.evaluate(() => {
        const s = document.getElementById('recent');
        if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      });
      return { context, page };
    };
    /* Where things are, after the smooth scroll has had time to land.
       `scroll-padding-top` is read from the page rather than written in
       here: it is 152px and 158 in the band where the wordmark wraps, and
       both numbers have moved before. */
    const settled = (page, selector) => page.evaluate((sel) => {
      const row = document.querySelector(sel);
      const vh = window.innerHeight;
      return {
        rowTop: Math.round(row.getBoundingClientRect().top),
        clear: Math.round(parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingTop) || 0),
        y: Math.round(window.scrollY),
        most: Math.round(document.documentElement.scrollHeight - vh),
        vh,
        cards: [...document.querySelectorAll('.work:not([hidden]), .ruling:not([hidden])')]
          .map((el) => {
            /* The card's own title, not the card's top edge. A card whose
               first two pixels have cleared the fold is not a result a
               reader can see — what has to be on the screen is the words
               saying what was found. It is also the better measurement:
               the title is 51px into a ruling's card, so it leaves the
               assertion failing by 61px when the furniture between the two
               sections grows back, where the card's top edge failed by 10
               and would have let half a regression through. */
            const title = el.querySelector('.record-title');
            const box = (title || el).getBoundingClientRect();
            return {
              kind: el.classList.contains('work') ? 'work' : 'ruling',
              id: el.getAttribute('data-id'),
              top: Math.round(el.getBoundingClientRect().top),
              titleEnds: Math.round(box.bottom),
              titled: !!title
            };
          })
      };
    }, selector);

    const { context, page } = await phone('/index.html');
    /* Typed, not filled: a tap scrolls the box into view the way a reader's
       tap does, and the anchoring is then the only thing left that can move
       the page. */
    await page.locator('#work-search').click();
    await page.keyboard.type('commodities');
    await page.waitForTimeout(900);
    const hit = await settled(page, '.library .search-row');

    t('typing brings the search box to the top of the screen',
      Math.abs(hit.rowTop - hit.clear) <= 12 || hit.y >= hit.most - 1,
      JSON.stringify({ rowTop: hit.rowTop, clear: hit.clear, y: hit.y, most: hit.most }));

    /* Count what was matched. "commodities" is one of the few words in the
       library that lands in both sections at once, which is the whole case
       this group is about — if an edit ever stops it doing that, this fails
       as out of date rather than quietly measuring one card. */
    t('the term still matches a work and a fatwa, which is the case measured',
      hit.cards.filter((c) => c.kind === 'work').length >= 1 &&
      hit.cards.filter((c) => c.kind === 'ruling').length >= 1,
      JSON.stringify(hit.cards));

    t('every card the search kept can be read without scrolling',
      hit.cards.length > 0 &&
      hit.cards.every((c) => c.titled && c.top > 0 && c.titleEnds < hit.vh),
      JSON.stringify({ vh: hit.vh, cards: hit.cards }));

    /* The badge over a category counts the category. Over a filtered one
       it read "2 works" above a single row, which says the library lost
       something rather than that the search hid it. */
    const badge = await page.evaluate(() => {
      const open = [...document.querySelectorAll('.work-category')].filter((c) => !c.hidden);
      return open.map((c) => ({
        said: c.querySelector('.work-category-count').textContent,
        shown: [...c.querySelectorAll('.work')].filter((w) => !w.hidden).length
      }));
    });
    t('a filtered category says how many of its works matched',
      badge.length > 0 && badge.every((b) => b.said.indexOf(b.shown + ' of ') === 0),
      JSON.stringify(badge));

    /* Only on the way in. A reader correcting a query has usually scrolled
       down into the results, and anchoring on every keystroke would haul
       them back to the box on each letter.

       This one cannot be measured with real keystrokes, which is worth
       writing down: scroll down past the box, press a key, and Chromium
       scrolls the caret back into view by itself — and it honours
       `scroll-padding-top` doing it, so it lands on 1890, within two pixels
       of where our own anchor would have put it. The first version of this
       assertion failed on exactly that and read as our fault. It is the
       browser's, it is correct (you cannot type into a box you cannot see),
       and it is not what is under test. So the input event is raised
       directly: that is all the handler ever sees. */
    await page.evaluate(() => window.scrollBy({ top: 420, behavior: 'instant' }));
    await page.waitForTimeout(120);
    /* Scroll anchoring is turned off for this one measurement, and that is
       a control rather than a convenience. A narrower term hides cards
       *above* the viewport, the document loses 300px, and Chromium moves
       the scroll position to keep what you are looking at still. Measured
       on this page: parked at 2276 the same keystroke lands at 1975, and
       the search row goes from 262px above the screen to 31px below its
       top — which reads exactly like our own anchor firing, and is not.
       With `overflow-anchor: none` the same press leaves 2300 at 2300.

       The first version of this assertion allowed 40px of drift and
       explained the rest as the browser clamping a scroll past the end of
       a shortened document, "8px here". That was wrong twice: the cause is
       anchoring, not clamping, and the number is 301. It passed for a
       fortnight on one container and failed three times out of three on
       the next. A false account of a fault is worse than none. */
    /* A constructed stylesheet, not `page.addStyleTag`, and the policy is
       why. The pages carry a meta Content-Security-Policy with
       `style-src 'self'`, and `addStyleTag` injects a `<style>` element —
       which that directive forbids, so the harness's own control was
       refused and the run died with Chromium's refusal message. The CSP
       working as intended, reported as the suite being broken.

       A `CSSStyleSheet` built in script and adopted is CSSOM rather than
       inline markup, so no policy gates it. The control is identical; only
       the route in changed. Anything else this suite ever needs to inject
       comes the same way. */
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync('*, *::before, *::after { overflow-anchor: none; }');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
    await page.waitForTimeout(60);
    const parked = await page.evaluate(() => Math.round(window.scrollY));
    await page.evaluate(() => {
      const box = document.getElementById('work-search');
      box.value = 'commodities exchange';
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      most: Math.round(document.documentElement.scrollHeight - window.innerHeight),
      rowTop: Math.round(document.querySelector('.library .search-row').getBoundingClientRect().top)
    }));
    /* Exact, now that the one thing that legitimately moves the page is
       held still. The handler either re-anchors or it does nothing, and
       there is no third amount. */
    t('correcting a query does not re-anchor the page',
      after.y === parked,
      JSON.stringify({ parked, after: after.y, most: after.most }));
    /* And the box stays off the top of the screen, which is the thing the
       reader would actually notice. It is a second quantity rather than a
       restatement: a clamp at the end of a shortened document would move
       `y` without bringing the box back, and anchoring moves both. */
    t('…and leaves the search box above the screen, where it was',
      after.rowTop < 0,
      JSON.stringify({ rowTop: after.rowTop }));
    await context.close();

    /* No `behavior` is passed, so the scroll takes the root's own
       `scroll-behavior` — smooth normally, and `auto` under the
       reduced-motion block in styles.css. That is the one way a scripted
       scroll can be reached by the stylesheet, and writing 'smooth' would
       have put it beyond it. Measured by arriving at once. */
    {
      const context2 = await browser.newContext({
        viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await context2.route('https://fonts.g**', (r) => r.abort());
      const quiet = await context2.newPage();
      await quiet.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await quiet.evaluate(() => document.fonts.ready);
      await quiet.waitForTimeout(150);
      await quiet.locator('#work-search').click();
      await quiet.keyboard.type('commodities');
      await quiet.waitForTimeout(80);
      const at = await settled(quiet, '.library .search-row');
      t('a reader who asked for less motion is there at once',
        Math.abs(at.rowTop - at.clear) <= 12 || at.y >= at.most - 1,
        JSON.stringify({ rowTop: at.rowTop, clear: at.clear, y: at.y, most: at.most }));
      await context2.close();
    }

    /* The fatawa page runs the same filter through the same helper. Its
       page is short enough today that it cannot scroll the full clearance,
       so what is asserted is that the box moved up at all. */
    {
      const { context: c3, page: p3 } = await phone('/fatawa/index.html');
      const before = await p3.evaluate(() =>
        Math.round(document.querySelector('.search-row').getBoundingClientRect().top));
      await p3.locator('#fatawa-search').click();
      await p3.keyboard.type('commodities');
      await p3.waitForTimeout(900);
      const now = await settled(p3, '.search-row');
      t('the fatawa page moves its box up too',
        now.rowTop < before - 40 &&
        (Math.abs(now.rowTop - now.clear) <= 12 || now.y >= now.most - 1),
        JSON.stringify({ before, rowTop: now.rowTop, clear: now.clear, y: now.y, most: now.most }));
      await c3.close();
    }
  }

  /* ---- the list the box opens ----------------------------------------

     Asked for as *the search bar should open a drop-down type thing
     listing things*. What matters most about it is not that it appears:
     it is that it can never say something different from the page it sits
     over, which is why it is handed the ids the filter kept rather than
     matching anything itself. So that is the first thing measured. */
  group('the search box opens a list of what it found');
  {
    const phone = async (path, width, height) => {
      const context = await browser.newContext({ viewport: { width, height: height || 844 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push('suggestions: ' + e.message));
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        const s = document.getElementById('recent');
        if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      });
      return { context, page };
    };
    /* The pointer is parked in a corner before anything is measured. A
       click leaves Playwright's mouse where it landed, the page then
       scrolls under it when the search anchors, and a row drifts beneath
       the stationary pointer — which reads in a screenshot exactly like
       the keyboard having marked the wrong row. It had, for about ten
       minutes. */
    const type = async (page, sel, term) => {
      await page.locator(sel).click();
      await page.keyboard.type(term);
      await page.mouse.move(2, 2);
      await page.waitForTimeout(700);
    };

    {
      const { context, page } = await phone('/index.html', 390);
      await type(page, '#work-search', 'commodities');
      const seen = await page.evaluate(() => {
        const panel = document.querySelector('.suggestions');
        const cards = [...document.querySelectorAll('.work:not([hidden]), .ruling:not([hidden])')]
          .map((c) => c.getAttribute('data-id'));
        const r = panel && !panel.hidden ? panel.getBoundingClientRect() : null;
        return {
          open: !!(panel && !panel.hidden),
          expanded: document.getElementById('work-search').getAttribute('aria-expanded'),
          rows: panel ? [...panel.querySelectorAll('.suggestion')]
            .map((a) => a.getAttribute('href')) : [],
          titles: panel ? [...panel.querySelectorAll('.suggestion .record-title')]
            .map((s) => s.textContent) : [],
          cards,
          /* An Urdu word in this line would be set in the Latin UI face at
             12px with letter-spacing, which pulls joined letters apart —
             the kind used to be here and that is why it is not. */
          metaHasArabic: panel ? [...panel.querySelectorAll('.suggestion-meta')]
            .some((s) => /[؀-ۿ]/.test(s.textContent)) : false,
          box: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null,
          vh: window.innerHeight
        };
      });
      t('typing opens it', seen.open && seen.expanded === 'true', JSON.stringify(seen));
      /* Each row against the card it stands for, in order. Not against a
         path built here: a post's page is `posts/<id>.html` and a work's
         is `works/<id>.html`, and a test that spelt that rule out a second
         time would be a second place for it to be wrong. */
      t('it lists exactly what the filter kept, in the same order',
        seen.rows.length > 0 && seen.rows.length === seen.cards.length &&
        seen.rows.every((href, i) => href.endsWith('/' + seen.cards[i] + '.html')),
        JSON.stringify({ rows: seen.rows, cards: seen.cards }));
      t('the whole list is on the screen', !!seen.box && seen.box.bottom <= seen.vh,
        JSON.stringify(seen.box) + ' of ' + seen.vh);
      t('no row names a record in the Latin line it cannot be read in',
        seen.metaHasArabic === false,
        'an Arabic-script word is set in the 12px tracked UI face');

      /* Clicked, never read off the href. A string assertion about a link
         has to know what wrong looks like; following it only has to know
         where right is — which is the lesson the cross-language link's own
         guard was written from, after `href="undefined"` shipped. */
      await page.locator('.suggestions .suggestion').first().click();
      await page.waitForLoadState('domcontentloaded');
      t('a row goes to the record it names',
        /\/posts\/reservations-shariah-screening-stocks\.html$/.test(page.url()),
        page.url());
      await context.close();
    }

    {
      const { context, page } = await phone('/index.html', 390);
      await type(page, '#work-search', 'a');
      const many = await page.evaluate(() => {
        const panel = document.querySelector('.suggestions');
        const r = panel.getBoundingClientRect();
        return {
          rows: panel.querySelectorAll('.suggestion').length,
          rest: (panel.querySelector('.suggestion-rest') || {}).textContent || '',
          kept: document.querySelectorAll('.work:not([hidden]), .ruling:not([hidden])').length,
          /* It scrolls itself rather than running off the screen, and the
             document is not what moves. */
          scrolls: panel.scrollHeight > panel.clientHeight + 1,
          bottom: Math.round(r.bottom),
          vh: window.innerHeight
        };
      });
      t('a term that matches most of the library still fits the screen',
        many.rows === 8 && many.scrolls && many.bottom <= many.vh, JSON.stringify(many));
      t('…and says how many it is not showing',
        many.rest.indexOf(String(many.kept - 8)) === 0, JSON.stringify(many));

      /* The keyboard. Arrowing is how this is used on a desktop, and
         `aria-activedescendant` is the half a screen reader hears. */
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(80);
      const first = await page.evaluate(() => ({
        active: document.getElementById('work-search').getAttribute('aria-activedescendant'),
        marked: [...document.querySelectorAll('.suggestion')]
          .map((a) => a.classList.contains('is-active')).indexOf(true)
      }));
      t('the first press of Down marks the first row',
        first.marked === 0 && !!first.active && first.active.endsWith('-0'),
        JSON.stringify(first));

      /* Two steps, and the second one is the browser's. A `type="search"`
         field clears itself on Escape, so the first version of this shut
         the list AND emptied the box — the reader loses the query they
         were correcting just for wanting the list out of the way. */
      const state = () => page.evaluate(() => ({
        hidden: document.querySelector('.suggestions').hidden,
        expanded: document.getElementById('work-search').getAttribute('aria-expanded'),
        value: document.getElementById('work-search').value
      }));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      const shut = await state();
      t('Escape shuts it and keeps what was typed',
        shut.hidden && shut.expanded === 'false' && shut.value === 'a', JSON.stringify(shut));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      const cleared = await state();
      t('…and Escape again clears the box, as a search field does',
        cleared.value === '', JSON.stringify(cleared));
      await context.close();
    }

    /* The fatawa page runs the same list off the same helper, and its
       cards had to learn `data-id` for it — so this is also what says the
       committed page was regenerated after that change. */
    {
      const { context, page } = await phone('/fatawa/index.html', 390);
      await type(page, '#fatawa-search', 'zakat');
      const there = await page.evaluate(() => {
        const panel = document.querySelector('.suggestions');
        return {
          rows: panel && !panel.hidden ? [...panel.querySelectorAll('.suggestion')]
            .map((a) => a.getAttribute('href')) : [],
          kept: [...document.querySelectorAll('.ruling:not([hidden])')]
            .map((c) => c.getAttribute('data-id')),
          /* The card's own href, which climbs out of /fatawa/ with `../`.
             A row that rebuilt the address from the record pointed at
             /fatawa/works/… and 404ed, which is the whole reason the list
             is handed the cards rather than their ids. */
          hrefs: [...document.querySelectorAll('.ruling:not([hidden])')]
            .map((c) => c.getAttribute('href'))
        };
      });
      t('the fatawa page opens the same list',
        there.rows.length > 0 && there.kept.every(Boolean) &&
        there.rows.join('|') === there.hrefs.join('|'),
        JSON.stringify(there));
      /* Followed, not read: the fault this replaced produced an href that
         looked perfectly well-formed. */
      await page.locator('.suggestions .suggestion').first().click();
      await page.waitForLoadState('domcontentloaded');
      t('…and its rows land on a page that exists',
        /\/works\/zakat-tax-credit\.html$/.test(page.url()) &&
        (await page.title()).length > 0 &&
        !(await page.evaluate(() => document.body.textContent.trim() === 'not here')),
        page.url());
      await context.close();
    }
  }

  /* ---- opening a row ---- */
  /* ---- the decoration must not outrank the action ----

     This codebase already records fixing exactly this at the foot of a
     post: the tag pills above carried a filled background while the only
     two things a reader could *do* were bare words. The library row was
     never carried back. Measured in an open row: the tag beside it was
     20px/500 on a filled ground with a 999px radius and real padding,
     while `Open details →` was 15px/700 with a hairline under it and no
     padding at all.

     What is asserted is the comparison, not a colour: the row's own
     action is drawn, and it is not out-drawn by a tag. A rule naming a
     hex would go stale the moment the palette moved; this one is about
     which element wins the reader's eye. */
  group('a row offers its action as a control');
  {
    const { context, page } = await open(390);
    await page.evaluate(() => {
      document.querySelectorAll('details.work').forEach((d) => { d.open = true; });
    });
    await page.waitForTimeout(300);
    const rows = await page.evaluate(() => {
      const ink = (el) => {
        const cs = getComputedStyle(el);
        const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
        const n = m ? m[1].split(/[\s,\/]+/).filter(Boolean).map(Number) : [0, 0, 0, 0];
        const r = el.getBoundingClientRect();
        return { filled: (n.length > 3 ? n[3] : 1) > 0, area: Math.round(r.width * r.height),
          padX: parseFloat(cs.paddingLeft), padY: parseFloat(cs.paddingTop),
          text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 20) };
      };
      return [...document.querySelectorAll('.work-actions')].map((box) => {
        const primary = box.querySelector('.button');
        const quiet = box.querySelector('.text-link');
        const tag = (box.closest('.work-detail') || document).querySelector('.tag');
        return { primary: primary && ink(primary), quiet: quiet && ink(quiet),
          tag: tag && ink(tag) };
      });
    });
    /* Count what you matched: an empty list would pass every `every()`
       below without looking at anything. */
    t(`${rows.length} open rows have an action row`, rows.length > 10, String(rows.length));
    const drawn = (r) => !!r.primary && r.primary.filled;
    t('every one of them draws its primary action',
      rows.every(drawn), JSON.stringify(rows.filter((r) => !drawn(r)).slice(0, 3)));
    /* Area was asserted here first and is the wrong quantity: a pill is
       as wide as its words, so the English tag `Choose Your Words Wisely`
       measured 4870 against the action's 3347 and the row read perfectly
       well. What tells a drawn control from a word is that it is *padded*
       — the ink stands off the text on every side — and that does not
       move with the label. */
    /* Null-safe, and that is not pedantry: restoring the fault put a
       `.text-link` back where the `.button` was, `primary` came back
       null, and this threw inside the page instead of failing — which
       killed the whole run and reported nothing at all. A guard that
       crashes on the fault it is for is worse than one that fails. */
    const padded = (r) => !!r.primary && r.primary.padX > 8 && r.primary.padY > 6;
    t('…each one padded on every side, the way a control is and a word is not',
      rows.every(padded), JSON.stringify(rows.filter((r) => !padded(r)).slice(0, 3)));
    /* One drawn thing, not two. A row that offers two equal controls has
       handed the choice back to the reader. */
    t('…with Share left as the quieter word beside it',
      rows.every((r) => r.quiet && !r.quiet.filled),
      JSON.stringify(rows.filter((r) => r.quiet && r.quiet.filled).slice(0, 3)));
    await context.close();
  }

  /* ---- a title is a heading in every script it is set in ----

     `.urdu` carries 500 and `.arabic` 700, each written where the face is
     chosen. Latin had neither, so it fell to 400 — paragraph weight on a
     heading — and the library row and the fatāwā grid each patched that
     locally while every other place a title is rendered was left behind.
     Measured across six pages: the recent strip drew English titles at
     16.5px/400 beside an Urdu sibling at 19px/500, and a work hero's
     cross-language title at 16px/400. Reported as the English cards
     being too light. */
  group('an english title is set as heavily as its urdu sibling');
  {
    const seen = [];
    for (const path of ['/index.html', '/fatawa/index.html',
      '/works/vegetarianism-and-veganism.html', '/works/vegetarianism-and-veganism-urdu.html']) {
      const { context, page } = await open(900, path);
      await page.evaluate(() => {
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
      });
      await page.waitForTimeout(200);
      const rows = await page.evaluate(() => [...document.querySelectorAll('.record-title')]
        .map((el) => ({
          script: el.classList.contains('urdu') ? 'urdu'
            : el.classList.contains('arabic') ? 'arabic' : 'latin',
          weight: parseInt(getComputedStyle(el).fontWeight, 10),
          size: Math.round(parseFloat(getComputedStyle(el).fontSize)),
          text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)
        })));
      rows.forEach((r) => { r.page = path; seen.push(r); });
      await context.close();
    }
    const latin = seen.filter((r) => r.script === 'latin');
    t(`${seen.length} titles measured, ${latin.length} of them Latin`,
      latin.length > 5, JSON.stringify({ all: seen.length, latin: latin.length }));
    const light = latin.filter((r) => r.weight < 600);
    t('no Latin title is left at paragraph weight',
      light.length === 0,
      light.map((r) => `${r.weight} ${r.size}px "${r.text}" ${r.page}`).join('\n      '));
    /* The weight belongs to the class, not to a third local patch. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('…because the class carries it, rather than each place that uses it',
      /\.record-title\.latin \{ font-weight: 600; \}/.test(css));
  }

  group('opening a row');
  {
    const { context, page } = await open(1440);
    await page.locator('.work').first().locator('summary').click();
    await page.waitForTimeout(250);
    const open1 = await page.evaluate(() => {
      const detail = document.querySelector('.work[open] .work-detail');
      const box = detail.getBoundingClientRect();
      const card = detail.closest('.work-category').getBoundingClientRect();
      return { rtl: detail.classList.contains('reads-rtl'),
               fromRight: Math.round(card.right - box.right),
               links: detail.querySelectorAll('a').length,
               share: detail.querySelectorAll('[data-share]').length };
    });
    t('a right-to-left detail block follows its title to the right',
      !open1.rtl || open1.fromRight < 40, JSON.stringify(open1));
    t('the detail still carries its links and its share button',
      open1.links >= 1 && open1.share === 1, JSON.stringify(open1));

    await page.locator('.work').nth(1).locator('summary').click();
    await page.waitForTimeout(250);
    t('only one work stays open at a time',
      (await page.evaluate(() => document.querySelectorAll('.work[open]').length)) === 1);
    await context.close();
  }

  /* ---- room for the script's own overhang ----

     Mehr draws up to 4.75px past the right edge of the box that lays it
     out — measured at 19px by scanning rendered pixels, on a line
     beginning with ک, where the overhang is worst. A right-aligned block
     set flush against the card therefore put the stroke through the
     card's own edge. Asking for 5px of clearance is asking for exactly
     that measurement back, so the guard means something rather than
     restating whatever the stylesheet currently says. */
  group('nastaliq has room for its own overhang');
  for (const width of [1440, 390]) {
    const { context, page } = await open(width);
    const tight = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.work').forEach((work) => { work.open = true; });
      document.querySelectorAll('.work-detail p.urdu, .work-detail p.arabic').forEach((p) => {
        const card = p.closest('.work-category');
        const style = getComputedStyle(card);
        const edge = card.getBoundingClientRect().right - parseFloat(style.paddingRight);
        /* The line boxes, not the element box. Padding is what moves the
           text, and it moves it inside a border box that has not shifted —
           so measuring the element would report the same number either
           way, which is exactly the mistake this line exists to avoid. */
        const range = document.createRange();
        range.selectNodeContents(p);
        const rects = [...range.getClientRects()];
        if (!rects.length) return;
        const clear = edge - Math.max(...rects.map((r) => r.right));
        if (clear < 5) {
          out.push({ id: p.closest('.work').getAttribute('data-id'), clear: +clear.toFixed(2) });
        }
      });
      return { tight: out, total: document.querySelectorAll('.work-detail p.urdu, .work-detail p.arabic').length };
    });
    t('at ' + width + 'px, every right-aligned line clears the card edge',
      tight.tight.length === 0 && tight.total > 0, JSON.stringify(tight));
    await context.close();
  }

  /* ---- the icons ----

     Drawn marks rather than borrowed characters. Every one is decorative:
     it sits beside a word that already says the same thing, so it must
     stay out of the accessible name entirely. */
  group('the icons');
  {
    const { context, page } = await open(1440);
    const icons = await page.evaluate(() => {
      const sprites = document.querySelectorAll('#icon-sprite');
      const all = [...document.querySelectorAll('svg.icon')];
      const heads = [...document.querySelectorAll('.work-category-head')]
        .map((h) => h.querySelectorAll('svg.icon').length);
      return {
        sprites: sprites.length,
        symbols: sprites.length ? sprites[0].querySelectorAll('symbol').length : 0,
        total: all.length,
        hidden: all.filter((s) => s.getAttribute('aria-hidden') === 'true').length,
        focusable: all.filter((s) => s.getAttribute('focusable') === 'false').length,
        resolved: all.filter((s) => {
          const id = (s.querySelector('use') || {}).getAttribute
            ? s.querySelector('use').getAttribute('href') : null;
          return id && document.querySelector(id);
        }).length,
        heads,
        search: document.querySelectorAll('.search-box svg.icon').length,
        fatawa: document.querySelectorAll('.rulings h2 svg.icon').length,
        /* Stroke, not fill, and taking its colour from the text around it —
           that is what lets one drawing serve the cream and the green. */
        strokes: all.filter((s) => {
          const cs = getComputedStyle(s);
          return cs.fill === 'none' && cs.stroke !== 'none';
        }).length
      };
    });
    t('the sprite is written in exactly once', icons.sprites === 1, JSON.stringify(icons));
    /* Counted out of common.js rather than written down here. A number in
       this file goes stale the moment a drawing is added, and what is
       being checked is that the sprite holds them all — not that there
       are eleven of them. */
    const drawings = (/var ICONS = \{([\s\S]*?)\n  \};/.exec(
      await readFile(join(ROOT, 'common.js'), 'utf8')) || [, ''])[1]
      .split('\n').filter((l) => /^    [a-z]+: \[/.test(l)).length;
    t(`it holds every drawing in the set — ${drawings} of them`,
      drawings > 0 && icons.symbols === drawings, `${icons.symbols} in the sprite, ${drawings} in ICONS`);
    t('there are icons on the page', icons.total > 10, String(icons.total));
    t('every <use> resolves to a symbol that exists',
      icons.resolved === icons.total, JSON.stringify(icons));
    t('every icon is hidden from a reader who is listening',
      icons.hidden === icons.total && icons.focusable === icons.total, JSON.stringify(icons));
    t('every icon is stroked in currentColor, not filled',
      icons.strokes === icons.total, JSON.stringify(icons));
    t('every category head carries exactly one',
      icons.heads.length > 0 && icons.heads.every((n) => n === 1), JSON.stringify(icons.heads));
    t('the search box and the fatawa heading have theirs',
      icons.search === 1 && icons.fatawa === 1, JSON.stringify(icons));

    /* An icon must add nothing to what a link is called. "Download ↓" was
       a character inside the text; a drawing must not become one. */
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('.work-category-head, .search-box, .rulings h2')]
        .map((el) => el.textContent.replace(/\s+/g, ' ').trim())
        .filter((text) => /[<>]|svg|use href/i.test(text)));
    t('no icon leaks into the text beside it', names.length === 0, JSON.stringify(names));
    await context.close();
  }

  /* ---- what the page weighs ----

     Read off the filesystem, not the browser: this is the check that would
     have caught a 518KB decorative PNG and two fonts shipped as TTF. */
  group('the page is not carrying dead weight');
  {
    const weigh = async (path) => Math.round((await stat(join(ROOT, path))).size / 1024);
    const mehr = await weigh('files/fonts/mehr-nastaliq-web.woff2');
    const aslam = await weigh('files/fonts/Aslam.woff2');
    /* The name in calligraphy is drawn inline in the page now — a path in
       an <svg>, not a picture file — so what it weighs is that markup. */
    const home = await readFile(join(ROOT, 'index.html'), 'utf8');
    const drawn = (home.match(/<svg class="bio-calligraphy"[\s\S]*?<\/svg>/) || [''])[0];
    const callig = Math.round(Buffer.byteLength(drawn) / 1024);
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('both self-hosted fonts are served as woff2 first',
      /mehr-nastaliq-web\.woff2"\) format\("woff2"\)/.test(css) &&
      /Aslam\.woff2"\) format\("woff2"\)/.test(css));
    t('…with the ttf still behind them as a fallback',
      /mehr-nastaliq-web\.ttf"\) format\("truetype"\)/.test(css) &&
      /Aslam\.ttf"\) format\("truetype"\)/.test(css));
    t(`Mehr is ${mehr}KB, under 70`, mehr < 70, String(mehr));
    t(`Aslam is ${aslam}KB, under 70`, aslam < 70, String(aslam));
    t(`the calligraphy is ${callig}KB, under 40`, callig > 0 && callig < 40, String(callig));
  }

  /* ---- the characters this library is actually written in ----

     Newsreader was here and had no glyph for eight of them — `ʿ ḍ Ḥ ḥ Ṣ
     ṣ ṭ ẓ`, 353 uses across the site — so each was drawn by whatever
     serif the reader's device had, mid-word, while `ā ī ū` beside them
     came from Newsreader. Nothing said so: its latin-ext subset
     *declares* `U+1E00-1E9F` and `U+02BD-02C5` and holds neither, so the
     CSS, the HTML and this whole suite looked right while `Ṣaḥīḥ` came
     out in two faces. A font stack is a claim about coverage, and a
     claim is worth a measurement.

     Gentium itself cannot be weighed from inside this run — Google's CDN
     is turned away at `open()`, which is stated there and is right for
     the rest of the suite. What can be checked is the half that is
     committed: Gentium's own build has no ayn or hamza either, so those
     two marks are self-hosted, which means the browser really does draw
     them here and CDP will say which face did it. Remove the patch from
     the stack, delete its file, or narrow its unicode-range, and the
     first assertion fails. */
  group('the ayn is drawn by a face that has one');
  {
    const { context, page } = await open(1280, '/works/vegetarianism-and-veganism.html');
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector',
      { nodeId: root.nodeId, selector: '.work-hero h1' });
    t('the fatwa page has a title to measure', !!nodeId, String(nodeId));
    const title = await page.evaluate(() =>
      document.querySelector('.work-hero h1').textContent);
    t('…and it carries an ayn to draw', /ʿ/.test(title), title);
    const { fonts } = nodeId
      ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
      : { fonts: [] };
    const drew = fonts.map((f) => f.familyName);
    t(`…drawn by ${drew.join(' + ') || 'nothing'}, which includes the patch`,
      drew.includes('Ayn and hamza'), JSON.stringify(fonts));
    await context.close();

    /* Two glyphs, not a whole family quietly swapped in behind the name. */
    for (const w of ['400', '700']) {
      const kb = (await stat(join(ROOT, `files/fonts/ayn-and-hamza-${w}.woff2`))).size;
      t(`the ${w} patch is ${kb} bytes, under 2048`, kb < 2048, String(kb));
    }
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    /* Order is the whole of this. The ayn patch must sit AFTER Gentium so
       it only catches what Gentium has not got; the superscript patch
       must sit BEFORE it, because Gentium does have ¹ ² ³ ⁴ and would
       otherwise keep them and leave the list in two faces. A
       unicode-range limits a face, it does not promote one. */
    const stack = (/--font-display:([^;]*);/.exec(css) || [, ''])[1];
    const at = (name) => stack.indexOf(name);
    t('the display stack names all four faces',
      ['Superscript digits', 'Gentium Book Plus', 'Ayn and hamza', 'Amiri']
        .every((n) => at(n) > -1), stack.trim());
    t('…with the ayn patch after Gentium, not before',
      at('Ayn and hamza') > at('Gentium Book Plus'), stack.trim());
    t('…and the superscript patch before it, not after',
      at('Superscript digits') < at('Gentium Book Plus'), stack.trim());
    t('…and Amiri behind the Latin faces, so it is never reached for Latin',
      at('Amiri') > at('Gentium Book Plus') && at('Amiri') > at('Ayn and hamza'),
      stack.trim());

    /* Every page asked for its fonts with a slightly different URL once —
       four variants, two of them disagreeing about a weight. One canonical
       string now, and a page that drifts off it fails here. */
    const pages = [];
    const walk = (dir) => {
      for (const name of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        if (name.isDirectory() && !/^(\.git|test|worker|node_modules|files)$/.test(name.name)) {
          walk(dir ? `${dir}/${name.name}` : name.name);
        } else if (name.isFile() && name.name.endsWith('.html')) {
          pages.push(dir ? `${dir}/${name.name}` : name.name);
        }
      }
    };
    walk('');
    const urls = new Set();
    for (const p of pages) {
      const html = await readFile(join(ROOT, p), 'utf8');
      for (const m of html.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']*/g)) {
        urls.add(m[0]);
      }
    }
    t(`${pages.length} pages ask for fonts, with ${urls.size} distinct URL`,
      urls.size === 1, [...urls].join('\n'));
    t('…and it names Gentium Book Plus',
      [...urls].every((u) => u.includes('Gentium+Book+Plus')), [...urls].join('\n'));
    t('…and no longer names Newsreader',
      [...urls].every((u) => !u.includes('Newsreader')), [...urls].join('\n'));

    /* ---- the policy every page carries ----

       GitHub Pages cannot set a response header — the live apex sends no
       nosniff, no referrer policy and no HSTS — so a Content-Security-Policy
       here has to ride in the page as a meta. It is written in five places:
       index.html, work.html and 404.html by hand, and the four page
       builders in admin.js, which share one `CSP` constant between them.
       Five copies is five chances for one to drift, which is the same walk
       the font URL above already makes for the same reason.

       What it is worth, stated rather than implied: nothing a reader types
       reaches markup unescaped today — the whole XSS pass is clean — so
       this is the backstop for the day a sink is added rather than a fix
       for one that exists. `script-src` is the point of it, and reaching
       `'self'` with no `'unsafe-inline'` cost the four inline
       `onload="this.media='all'"` attributes, which are scripts. That swap
       is in common.js now, and 404.html, which loads no script at all,
       went to `script-src 'none'`.

       admin.html deliberately carries none, and that is asserted too so it
       reads as a decision: it talks to three Google and GitHub hosts and
       hands files to a download, so its policy wants writing and measuring
       on its own rather than borrowing this one. The Worker sets real
       headers on everything it serves, which is the half of this that can
       be done properly. */
    const policies = new Map();
    for (const p of pages) {
      const html = await readFile(join(ROOT, p), 'utf8');
      const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/);
      if (m) policies.set(p, m[1]);
    }
    /* share-card.html is the source for one screenshot and is served to
       nobody; it carries a <style> block, so it would want its own policy
       for no reader's benefit. admin.html is the decision above. */
    const EXEMPT = new Set(['share-card.html', 'admin.html']);
    const wanted = pages.filter((p) => !EXEMPT.has(p));
    t(`${wanted.length} pages carry a content policy`,
      wanted.every((p) => policies.has(p)),
      wanted.filter((p) => !policies.has(p)).join(', ') || 'all of them');
    t('…and admin.html does not, which is a decision and not an oversight',
      !policies.has('admin.html'), policies.get('admin.html') || '(none)');

    const distinct = new Set([...policies.values()]);
    /* Two: the reader pages, and 404.html, which needs no script at all. */
    t(`…and there are ${distinct.size} distinct policies, the reader one and 404's`,
      distinct.size === 2, [...distinct].join('\n\n'));
    t('…every one of them forbids inline script',
      [...distinct].every((c) => /script-src '(self|none)'/.test(c) && !/unsafe-inline/.test(c)),
      [...distinct].join('\n\n'));
    t('…and 404.html, which loads no script, allows none',
      /script-src 'none'/.test(policies.get('404.html') || ''), policies.get('404.html'));
    t('…and each one still lets the font CDN serve CSS and woff2',
      [...distinct].every((c) => c.includes('style-src \'self\' https://fonts.googleapis.com') &&
        c.includes('font-src \'self\' https://fonts.gstatic.com')),
      [...distinct].join('\n\n'));

    /* The four builders write the policy from one constant; the three
       hand-written reader pages each hold their own copy. This is what
       says the copies have not parted. */
    const adminSource = await readFile(join(ROOT, 'admin.js'), 'utf8');
    const built = (adminSource.match(/var CSP = ([\s\S]*?);\n/) || [])[1] || '';
    const builtPolicy = [...built.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join('');
    t('…and the generated pages carry exactly what the hand-written ones do',
      builtPolicy === (policies.get('index.html') || ''),
      'builder: ' + builtPolicy + '\nindex.html: ' + policies.get('index.html'));

    /* The handlers the policy made impossible. Four of them, and a fifth
       would be shipped by whoever next copies a page's <head>. */
    const inlineHandlers = [];
    for (const p of pages) {
      const html = await readFile(join(ROOT, p), 'utf8');
      for (const m of html.matchAll(/\son[a-z]+="/g)) inlineHandlers.push(p + m[0].trim());
    }
    t('no page carries an inline event handler for the policy to forbid',
      inlineHandlers.length === 0, inlineHandlers.join(', '));
  }

  /* ---- the other two gaps, and why a stack is not evidence ----

     The ayn group above guards the one gap that was known. Two more were
     found the same way and only the same way — by asking the browser
     which face actually painted a character, never by reading the CSS,
     which looked right in both cases:

     - DM Sans draws the whole chrome, and the author's name sits in it
       twice (the hero, the footer). Its latin-ext DECLARES U+1E00-1E9F
       and holds none of it, so the ḥ of Muḥammad, the Ṭ of Ṭāhir and the
       ʿ of An-Naʿīmī came from the device while the ā and ī beside them
       came from DM Sans. Same fault as Newsreader's, same shape, in the
       sans nobody had re-checked.
     - Gentium has ¹ ² ³ ⁴ and not ⁰ ⁵ ⁶ ⁷ ⁸ ⁹, so a post numbering its
       references past four set the markers in two faces down one list.

     Both patches are self-hosted, which is the only reason this can be
     asserted at all: `open()` turns Google's CDN away, so DM Sans and
     Gentium are never loaded here and every other assertion in this file
     is measured on fallback faces. These two files really are fetched,
     so the browser really does draw with them and really does say so. */
  group('the marks the named faces lack are drawn by the patches');
  {
    const { context, page } = await open(1280);
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const faces = async (selector) => {
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector',
        { nodeId: root.nodeId, selector });
      if (!nodeId) return null;
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.map((f) => f.familyName);
    };

    const name = await page.evaluate(() => {
      const el = document.querySelector('.hero .eyebrow');
      return el && el.textContent.trim();
    });
    t('the hero carries the author\'s name', !!name, String(name));
    t('…spelt with the marks, not flattened to ASCII',
      /Muḥammad/.test(name) && /Ṭāhir/.test(name) &&
      /An-Naʿīmī/.test(name), String(name));
    const drewName = await faces('.hero .eyebrow');
    t(`…and its ḥ, Ṭ and ʿ drawn by ${(drewName || []).join(' + ') || 'nothing'}`,
      !!drewName && drewName.includes('Latin marks sans'), JSON.stringify(drewName));

    /* The kunya and the nisba are set a step under the name proper, which
       is what brings it onto one line at 390px. What is asserted is the
       structure, not the line count: the width that decides the wrap is
       DM Sans's, `open()` turns Google's CDN away, and a line count taken
       in the fallback face would be measuring a different name. It would
       pass or fail for a reason unrelated to the thing it names. The
       widths are in styles.css beside the step, measured with the real
       face served. */
    const graded = await page.evaluate(() => {
      const el = document.querySelector('.hero .eyebrow');
      const parts = [...el.querySelectorAll('.name-quiet')].map((s) => s.textContent);
      return { parts, whole: el.textContent.replace(/\s+/g, ' ').trim() };
    });
    t('the name is cut into a kunya and a nisba to grade',
      graded.parts.length === 2, JSON.stringify(graded.parts));
    t('…which are the two outer parts, not the middle',
      graded.whole.startsWith(graded.parts[0] || '\u0000') &&
      graded.whole.endsWith(graded.parts[1] || '\u0000'), JSON.stringify(graded));
    t('…and the step is a ratio, so it holds at both ends of the clamp',
      /\.eyebrow \.name-quiet \{ font-size: 0\.\d+em; \}/
        .test(await readFile(join(ROOT, 'styles.css'), 'utf8')));

    /* What this proves is that the file is fetched and really draws all
       ten — not that it is ordered correctly, and the difference was
       found by restoring the fault. Moved behind Gentium in the stack,
       this assertion stays green: `open()` turns Google's CDN away, so
       Gentium is not loaded here and cannot keep ¹ ² ³ ⁴ whichever side
       of it the patch sits. The ordering is guarded by reading the stack
       in the group above, which does fail. Do not read this one as
       covering it. */
    const probeStack = await page.evaluate(async () => {
      const p = document.createElement('p');
      p.id = 'superscript-probe';
      p.textContent = '⁰¹²³⁴⁵⁶⁷⁸⁹';
      document.querySelector('.hero').appendChild(p);
      /* A unicode-range'd face is fetched only when something needs it,
         and `fonts.ready` settles for what was already in flight — ask
         for it by name AND by a character inside its range, or the
         measurement below reads a face that had not arrived yet. The
         default probe string load() assumes holds no superscript. */
      await document.fonts.load('400 17px "Superscript digits"', '⁵');
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return getComputedStyle(p).fontFamily;
    });
    t('the probe inherits the display stack',
      /Superscript digits/.test(probeStack) && /Gentium/.test(probeStack), probeStack);
    const drewDigits = await faces('#superscript-probe');
    t(`the ten reference numerals are drawn by ${(drewDigits || []).join(' + ')}`,
      !!drewDigits && drewDigits.length === 1 &&
      drewDigits[0] === 'Superscript digits', JSON.stringify(drewDigits));
    await context.close();

    /* Patches, not families smuggled in behind a name. */
    const sizes = {
      'latin-marks-sans-400.woff2': 8192,
      'latin-marks-sans-700.woff2': 8192,
      'superscript-digits-400.woff2': 2048,
      /* Two glyphs each, for the same reason as the three above: a cap is
         what stops a whole family being swapped in behind a patch's
         name. The arrows are ← → cut from Figtree; the dashes are – —
         cut from Noto Sans, and that one replaces a 20,492-byte Noto
         Nastaliq fetch, which is the whole argument for it. */
      'arrow-marks-sans-400.woff2': 1536,
      'arrow-marks-sans-700.woff2': 1536,
      'urdu-dashes-400.woff2': 2048
    };
    for (const [file, cap] of Object.entries(sizes)) {
      const n = (await stat(join(ROOT, 'files/fonts/' + file))).size;
      t(`${file} is ${n} bytes, under ${cap}`, n < cap, String(n));
    }

    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('the chrome stack reaches the sans patch after DM Sans',
      /--font-ui:\s*"DM Sans",\s*"Latin marks sans"/.test(css));
    /* A range that overstates what is in the file is the fault this whole
       investigation began with, so each patch declares exactly its own. */
    t('…and each patch declares only the range its file holds',
      /font-family:\s*"Latin marks sans";[\s\S]{0,220}?unicode-range:\s*U\+02BE-02BF,\s*U\+1E00-1E9F;/.test(css) &&
      /font-family:\s*"Superscript digits";[\s\S]{0,220}?unicode-range:\s*U\+00B2-00B3,\s*U\+00B9,\s*U\+2070-2079;/.test(css));
  }

  /* ---- an English term inside an Urdu sentence ----

     The third face in the same family of faults, and the longest-lived.
     `Latin in Urdu` named DM Sans, Segoe UI, Roboto, Helvetica and Arial
     through `local()` — which is a claim about the reader's device, not
     a face. Nobody has DM Sans installed, so every reader got a
     different sans, and all of them got a *sans*, inside a page whose
     English everywhere else is a serif. Asked of the rendered page, the
     shares article had 330 glyphs drawn by Liberation Sans in the middle
     of its Urdu.

     This one can be measured here where Gentium cannot, for the reason
     the two groups above give: the replacement is self-hosted, so the
     browser really fetches it and really says which face painted the
     term. Put the `local()` list back and the first assertion reports
     the container's own sans instead. */
  group('an English term in an Urdu sentence is set in the site\'s own serif');
  {
    const POST = '/posts/reservations-shariah-screening-stocks.html';
    const { context, page } = await open(390, POST);
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const faces = async (selector) => {
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector',
        { nodeId: root.nodeId, selector });
      if (!nodeId) return null;
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.map((f) => f.familyName);
    };

    /* Mark the paragraphs rather than trust an index: a post is edited,
       and a guard that counts paragraphs goes red for the wrong reason
       the first time one is added. Each probe is put on the element that
       OWNS the text — wrapping a mark in its own span splits the shaping
       run and Chromium then reports the glyphs against the parent, which
       is the mistake that once produced 284 false faults. */
    const found = await page.evaluate(() => {
      const out = { latin: 0 };
      const body = document.querySelector('.post-body');
      let i = 0;
      for (const p of body.querySelectorAll('p')) {
        if (p.classList.contains('latin')) continue;
        const text = p.textContent;
        if (!/[؀-ۿ]/.test(text)) continue;
        if (out.latin === 0 && /[A-Za-z]{5}/.test(text)) {
          p.id = 'probe-latin'; out.latin = 1;
        }
        i++;
      }
      out.urduParagraphs = i;
      return out;
    });
    /* Count what you matched. If the post is rewritten and loses its
       English terms there is nothing here to guard, and this says so
       rather than passing on an empty set. */
    t(`the article has ${found.urduParagraphs} Urdu paragraphs to look at`,
      found.urduParagraphs > 10, JSON.stringify(found));
    t('…one of which holds an English term', found.latin === 1, JSON.stringify(found));

    const drewLatin = await faces('#probe-latin');
    t(`the English term is drawn by ${(drewLatin || []).join(' + ') || 'nothing'}`,
      !!drewLatin && drewLatin.includes('Latin in Urdu'), JSON.stringify(drewLatin));
    /* The point of the change is not only that the right face is reached
       but that no system face is: a term half in Gentium and half in the
       device's sans is the fault, not a lesser version of it. Mehr draws
       the Urdu around it, so both are expected and nothing else is. */
    /* `Ayn and hamza` belongs in this list and was only missing because
       the probed paragraph had no ayn in it when the group was written.
       It does now — `Shariah screening` was corrected to `Sharīʿah
       screening`, which is the same transliteration the rest of the post
       uses — so the patch below draws that one mark. Both are named in
       --font-urdu, which is what this assertion is really asking. The
       sibling group under it has always allowed both. */
    t('…and by nothing the site has not named',
      !!drewLatin && drewLatin.every((f) =>
        ['Latin in Urdu', 'Ayn and hamza'].concat(URDU_BODY_FACES).includes(f)),
      JSON.stringify(drewLatin));

    /* The ayn is written into the page by the guard, because there is no
       Urdu paragraph on the site that carries one yet — counted: all
       eight on this article sit in its English reference entries, which
       are `.latin` and take the display stack, where the existing ayn
       group already covers them. So the patch in --font-urdu is correct
       and latent. Putting the mark there and measuring it is what the
       background rule already does for a combination the library has not
       written; inventing a post to hold one would be the expensive way
       round. The day an Urdu sentence does carry an ayn, this says
       whether it draws.

       `fonts.load` has to be given the character as well as the family:
       a unicode-range'd face is fetched only for text that needs it, and
       the default probe string the one-argument form assumes holds no
       ayn. That trap has caught three faces in this repository. */
    const aynStack = await page.evaluate(async () => {
      const host = document.querySelector('.post-body p:not(.latin)');
      const p = document.createElement('p');
      p.id = 'probe-ayn';
      p.className = host.className;
      p.setAttribute('dir', 'rtl');
      p.textContent = 'شرعی ʿ جانچ';
      host.parentNode.insertBefore(p, host.nextSibling);
      await document.fonts.load('400 21px "Ayn and hamza"', 'ʿ');
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return getComputedStyle(p).fontFamily;
    });
    t('the probe inherits the Urdu stack',
      /Mehr/.test(aynStack) && /Ayn and hamza/.test(aynStack), aynStack);
    const drewAyn = await faces('#probe-ayn');
    t(`an ayn in Urdu prose is drawn by ${(drewAyn || []).join(' + ') || 'nothing'}`,
      !!drewAyn && drewAyn.includes('Ayn and hamza'), JSON.stringify(drewAyn));

    /* The guillemets are planted too, and they did not used to be. The
       one paragraph on the site that carried « » was the درر الحکام
       citation in this post, and the author has since remarked it
       `.arabic` — which it is, the quotation inside it being Arabic. So
       there is no Urdu-block guillemet left on the site to find, and the
       patch is correct and latent exactly as the ayn is.

       It cannot be measured on the Arabic block instead. `.arabic` sets
       Amiri, Amiri comes off Google's CDN, and `open()` turns that CDN
       away — so in this suite those marks are painted by a system face
       whatever the stylesheet says, which is the same blindness this
       repository already records about Gentium. An assertion there would
       report a fault on a page that is right.

       What is asserted is that nothing off the reader's device drew
       them. The marks cannot be told from the Latin letters by name:
       `Urdu guillemets` is a second @font-face on the SAME file, which
       is the whole point of it — one fetch — and CDP answers with the
       family name inside the font, which is `Latin in Urdu` for both.
       That they are not size-adjusted is read out of the stylesheet
       below, and neither assertion covers the other.

       Restoring the fault still fails this: without the rule the marks
       fall to Noto Nastaliq Urdu, which `open()` keeps off the network,
       so a system serif paints them and turns up in this list. */
    const guillemetStack = await page.evaluate(async () => {
      /* The `jameel` class comes off first, and that is the whole
         measurement rather than tidying. Jameel declares U+007B-00BF
         and really holds « », so on the default face the patch is never
         reached — the first version of this guard stood on a Jameel page
         and PASSED with the @font-face deleted, which is this file's own
         cardinal sin in a new place. Mehr is the configuration the patch
         exists for: a reader on Save-Data, on 2g, or who has chosen it. */
      document.documentElement.classList.remove('jameel');
      const host = document.querySelector('.post-body p:not(.latin)');
      const p = document.createElement('p');
      p.id = 'probe-guillemet';
      p.className = host.className;
      p.setAttribute('dir', 'rtl');
      p.textContent = 'جانچ «الْعِبْرَةُ» شرعی';
      host.parentNode.insertBefore(p, host.nextSibling);
      await document.fonts.load('400 21px "Urdu guillemets"', '«»');
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return getComputedStyle(p).fontFamily;
    });
    t('the guillemet probe is on Mehr, which is what the patch is for',
      /Mehr/.test(guillemetStack) && !/Jameel/.test(guillemetStack)
        && /Urdu guillemets/.test(guillemetStack),
      guillemetStack);
    const drewGuillemet = await faces('#probe-guillemet');
    t(`« and » are drawn by ${(drewGuillemet || []).join(' + ') || 'nothing'}`,
      !!drewGuillemet && drewGuillemet.length > 0 && drewGuillemet.every((f) =>
        ['Latin in Urdu', 'Ayn and hamza'].concat(URDU_BODY_FACES).includes(f)),
      JSON.stringify(drewGuillemet));
    /* Put the default face back: the rhythm measured below is in em and
       does not depend on the family, but leaving a page in a state no
       reader is in is how a later assertion gets measured in the wrong
       configuration. */
    await page.evaluate(() => document.documentElement.classList.add('jameel'));

    /* A paragraph break has to be bigger than a line break. It was half
       of one — 23.1px under a 45.15px line pitch, 0.51 — which is what
       made the article read as a single grey slab.

       The floor is 0.60 and was 0.66, and the reason is worth more than
       the number. 0.66 was set when the gap measured 0.74 of a line, so
       it had eight points of room. The leading came down to 1.95 and
       the gap with it, and the ratio is now **0.667** — which cleared
       0.66 by seven thousandths. It passed. A guard that passes by
       0.7% is the scroll-anchoring guard again: green on this
       container, red on the next, for a document that is perfectly
       correct.

       So the bar is set where it catches what it is for and nothing
       else. The fault is 0.51; the setting is 0.667; 0.60 sits between
       them with real room on both sides. Widening a floor to admit a
       change is only honest when the fault it was written for still
       fails, and this one does — by a margin of nine points. */
    const rhythm = await page.evaluate(() => {
      const body = document.querySelector('.post-body');
      const ps = [...body.querySelectorAll('p')]
        .filter((p) => !p.classList.contains('latin'));
      const gaps = [];
      for (let i = 1; i < ps.length; i++) {
        const a = ps[i - 1].getBoundingClientRect();
        const b = ps[i].getBoundingClientRect();
        if (b.top > a.bottom - 2) gaps.push(b.top - a.bottom);
      }
      gaps.sort((x, y) => x - y);
      return {
        gap: gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0,
        line: parseFloat(getComputedStyle(body).lineHeight),
        n: gaps.length
      };
    });
    t(`${rhythm.n} paragraph breaks measured`, rhythm.n > 10, JSON.stringify(rhythm));
    t(`…each ${Math.round(rhythm.gap)}px against a ${Math.round(rhythm.line)}px line, ` +
      `${(rhythm.gap / rhythm.line).toFixed(2)} of it — over 0.60, where half a line is the fault`,
      rhythm.gap >= rhythm.line * 0.60, JSON.stringify(rhythm));
    await context.close();

    /* A cut of Gentium, not Gentium entire smuggled in behind a name,
       and the whole argument for it is that the page gets LIGHTER: the
       guillemets alone were pulling a 20KB Noto Nastaliq subset over the
       wire to draw two characters. Over 20KB here and the trade is off. */
    const kb = (await stat(join(ROOT, 'files/fonts/latin-in-urdu-400.woff2'))).size;
    t(`the subset is ${Math.round(kb / 1024)}KB, under the 20KB it replaces`,
      kb < 20480, String(kb));

    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    /* Order again, and it is the same lesson as the display stack: a
       unicode-range says what a face MAY draw, never that it is
       preferred. Both patches must sit behind the face they patch and
       ahead of the fallback that would otherwise swallow them. */
    const stack = (/--font-urdu:([^;]*);/.exec(css) || [, ''])[1];
    const at = (name) => stack.indexOf(name);
    t('the Urdu stack names the serif, both patches and the fallback',
      ['Mehr', 'Latin in Urdu', 'Ayn and hamza', 'Urdu guillemets',
        'Noto Nastaliq Urdu'].every((n) => at(n) > -1), stack.trim());
    t('…with every patch ahead of Noto Nastaliq, which would swallow them',
      at('Latin in Urdu') < at('Noto Nastaliq Urdu') &&
      at('Ayn and hamza') < at('Noto Nastaliq Urdu') &&
      at('Urdu guillemets') < at('Noto Nastaliq Urdu'), stack.trim());
    /* The guillemets are a second @font-face on the same file rather than
       two more codepoints in the range above, because they are
       punctuation belonging to the Urdu clause and must not take the
       78%. Fold them in and they come out smaller than the Urdu around
       them — the same fault the brackets were deliberately left with
       Mehr to avoid. */
    t('…and the Latin face is size-adjusted while the guillemets are not',
      /font-family:\s*"Latin in Urdu";[\s\S]{0,600}?size-adjust:\s*78%/.test(css) &&
      !/font-family:\s*"Urdu guillemets";[\s\S]{0,400}?size-adjust/.test(css));
    t('…no longer claiming a face off the reader\'s own device',
      !/font-family:\s*"Latin in Urdu";[\s\S]{0,400}?local\(/.test(css));
  }
  /* ---- no made-up italic ----

     Nastaliq has no italic cut, and a browser asked for one makes it up
     by shearing the glyphs. `<i>` is one of the marks the writing box
     puts on a picked-out run, so the moment an author emphasised a run
     of Urdu the whole quotation leaned — reported from the live site and
     confirmed there, drawn by Jameel at `font-style: italic` with the
     default `font-synthesis`, which permits exactly that.

     What is measured is the shear itself, not the declaration. A
     computed `font-synthesis-style: none` would fail when the rule comes
     out, which is something — but it says nothing about whether the
     glyphs actually moved, and this repository has shipped a stack that
     *declared* coverage it did not have. So the real `<i>` is cloned,
     one copy forced back to `font-style: normal`, and the two are
     SCREENSHOTTED and compared byte for byte. Identical is the claim:
     an italic that draws nothing different is an italic the face does
     not have. With the rule taken out the two buffers differ. */
  /* ---- the Urdu on an English page ----

     `.urdu` and `.text-link` are both (0,1,0) and `.text-link` is
     declared later, so it won the font-family and handed the
     اردو میں پڑھیے link — the only Urdu on five English pages — to DM
     Sans, which holds no Arabic script at all. Measured live before the
     fix: 12 glyphs of a system Naskh, 88x26px where Mehr gives 62x33.
     Naskh, where this site's one emphatic rule is that Urdu is
     Nastaliq.

     The sibling half of that same rule, `.document-link`, has had a
     take-it-back rule since the day it was written; `.text-link` was
     simply never added to it. Measurable here for the reason the
     Latin-in-Urdu group gives: Mehr is self-hosted, so the browser
     really draws it and really says so. Take `.text-link.urdu` out of
     that block and the face assertion reports the container's serif. */
  /* ---- the Arabic title while Amiri is still coming ----

     Reported from the author's desktop: the Arabic work titles were in
     NASTALIQ. Nothing was wrong with the settled page — every probe
     that waits for `document.fonts.ready` sees Amiri, which is why it
     took a while to find. The fault is the window before Amiri lands.

     Amiri is Google's and carries `font-display: swap`, so for about
     1.2s on a 5 Mbps line the title is painted by whatever comes next
     in --font-arabic, and that used to end in a bare `serif`. On
     Windows 8 and later the machine can answer that with **Urdu
     Typesetting**, which Microsoft's font list calls "based on the
     Nastaliq style". A phone answers with Noto Naskh Arabic, a Naskh —
     which is why mobile looked right and the desktop did not.

     It opens its own context and turns Amiri away itself, rather than
     leaning on `open()` to have done it. That is not caution for its
     own sake: `open()`'s pattern stopped working at some point and this
     guard found it (see the group below), so a guard whose whole
     condition is "Amiri is missing" has to create that condition and
     not inherit it.

     Restore the bare `serif` and this reports the container's own
     answer — `DejaVu Sans + Liberation Serif`, measured — in place of
     Aslam. */
  group('an arabic title falls back to a naskh, never to the device');
  {
    /* Three of the four Arabic works, and the fourth is on the homepage
       row. The hero is the biggest Arabic type on the site, so it is
       the one a reader notices. */
    const PAGES = ['/works/bustan-bani-amir.html',
                   '/works/bay-al-hayawan.html',
                   '/works/al-ithaf-fazail-tawaf.html'];
    let seen = 0;
    for (const path of PAGES) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
      /* A real regex, not a glob. Amiri only — the rest of the page is
         left alone so nothing else about it changes. */
      await context.route(/fonts\.gstatic\.com\/s\/amiri/, (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push('arabic-fallback: ' + e.message));
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const title = await page.evaluate(() => {
        const h = document.querySelector('.work-hero h1');
        return h && /[؀-ۿ]/.test(h.textContent)
          ? { cls: h.className, stack: getComputedStyle(h).fontFamily } : null;
      });
      if (!title) { await context.close(); continue; }
      seen++;
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector',
        { nodeId: root.nodeId, selector: '.work-hero h1' });
      const { fonts } = nodeId
        ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
        : { fonts: [] };
      const drew = fonts.filter((f) => f.glyphCount > 0).map((f) => f.familyName);
      /* Aslam is the site's own Naskh and is self-hosted, so the browser
         really fetches and really draws it here. Anything else means the
         title reached the device. */
      t(`${path.split('/').pop()} falls back to ${drew.join(' + ') || 'nothing'}`,
        drew.length > 0 && drew.every((f) => f === 'Aslam'), JSON.stringify(drew));
      await context.close();
    }
    t(`${seen} arabic hero titles measured`, seen === PAGES.length, 'seen ' + seen);

    /* And the stack itself, because the two local names are the half
       this suite can never exercise: no Windows face exists in this
       container, so `Traditional Arabic` is correct and latent exactly
       as the ayn patch is. What can be asserted is that it is named,
       that Amiri still leads, and — the part that would actually hurt —
       that no Nastaliq face has been let into an Arabic stack. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    const stack = (css.match(/--font-arabic:([^;]*);/) || [])[1] || '';
    t('the arabic stack still leads with Amiri',
      /^\s*"Amiri"/.test(stack), stack.replace(/\s+/g, ' ').trim());
    t('…then names a Naskh the machine may already have',
      /"Noto Naskh Arabic"/.test(stack) && /"Traditional Arabic"/.test(stack),
      stack.replace(/\s+/g, ' ').trim());
    t('…and the site’s own Naskh behind them, so `serif` is never the answer',
      /"Aslam"\s*,\s*serif/.test(stack), stack.replace(/\s+/g, ' ').trim());
    /* Urdu Typesetting and Aldhabi are the two Windows ships that are
       not Naskh; Noto Nastaliq and Jameel are the site's own. None of
       them belongs in a stack for Arabic. */
    const nastaliq = ['Urdu Typesetting', 'Aldhabi', 'Noto Nastaliq', 'Jameel', 'Mehr', 'Gulzar']
      .filter((f) => stack.includes(f));
    t('…and no Nastaliq face is named in it at all',
      nastaliq.length === 0, nastaliq.join(', '));
  }

  group('urdu in a link is still set in an urdu face');
  {
    const PAGES = ['/posts/technology-shapes-people.html',
                   '/works/vegetarianism-and-veganism.html'];
    let checked = 0;
    for (const path of PAGES) {
      const { context, page } = await open(390, path);
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const link = await page.evaluate(() => {
        const a = document.querySelector('a.text-link.urdu, a.text-link.arabic');
        if (!a) return null;
        a.id = 'probe-alt-link';
        const cs = getComputedStyle(a);
        const r = a.getBoundingClientRect();
        return { family: cs.fontFamily, size: cs.fontSize,
                 w: Math.round(r.width), h: Math.round(r.height),
                 text: a.textContent.trim() };
      });
      t(`${path.split('/').pop()} carries a cross-language link`,
        !!link, String(link));
      if (!link) { await context.close(); continue; }
      checked++;
      /* The computed stack first, because it names the fault exactly:
         the broken state is a stack with no Urdu face anywhere in it. */
      t('…its stack names an Urdu face at all',
        /Mehr|Jameel/.test(link.family), link.family);
      /* …and then what actually painted the glyphs, which is the thing
         a declaration cannot promise. */
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector',
        { nodeId: root.nodeId, selector: '#probe-alt-link' });
      const { fonts } = nodeId
        ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
        : { fonts: [] };
      const drew = fonts.filter((f) => f.glyphCount > 0).map((f) => f.familyName);
      t(`…and is drawn by ${drew.join(' + ') || 'nothing'}`,
        drew.length > 0 && drew.every((f) => URDU_BODY_FACES.includes(f)),
        JSON.stringify(drew));
      /* The size must survive the fix. The take-it-back block carries
         15px; every such link sits inside `.post-alt`/`.work-alt`, whose
         own 17px is declared later and wins on source order. If that
         ordering is ever disturbed this is what says so. */
      t('…at the 17px its hero gives it, not the block default of 15',
        link.size === '17px', link.size);
      await context.close();
    }
    t(`${checked} cross-language links measured`, checked === PAGES.length,
      'checked ' + checked);
  }

  /* ---- the arrows ----

     Read off the file Google serves, DM Sans holds U+2191 ↑ and U+2193
     ↓ and does NOT hold U+2190 ← or U+2192 →. Two of the four, which is
     the kind of thing only a cmap read will tell you — the stack looked
     right and the suite had nothing to say. So 71 → and 33 ← across the
     repository were drawn by whatever sans the device had (122 glyphs
     of Inter, measured), and a fallback does not carry DM Sans's weight
     with it: what a reader sees is a thin pale arrow beside heavy bold
     letters.

     Measurable here because the patch is self-hosted. Take `Arrow marks
     sans` out of --font-ui and this reports the container's own sans. */
  group('an arrow is drawn by a face the site names');
  {
    const { context, page } = await open(390, '/');
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    /* Measured on the arrow the page already carries, not a planted one:
       the hero's button is the one a reader meets first. The arrow is in
       its own <span aria-hidden>, which is the element that OWNS the
       character — so no shaping run is split by asking about it. */
    const where = await page.evaluate(async () => {
      const spans = [...document.querySelectorAll('.hero span, .ruling-open, .text-link span')];
      const hit = spans.find((e) => /[←→]/.test(e.textContent));
      if (!hit) return null;
      hit.id = 'probe-arrow';
      await document.fonts.load('700 14px "Arrow marks sans"', '→');
      await document.fonts.ready;
      return { text: hit.textContent.trim(), weight: getComputedStyle(hit).fontWeight };
    });
    t('the homepage has an arrow in its chrome to measure', !!where, String(where));
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = where
      ? await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#probe-arrow' })
      : { nodeId: 0 };
    const { fonts } = nodeId
      ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
      : { fonts: [] };
    const drew = fonts.filter((f) => f.glyphCount > 0).map((f) => f.familyName);
    t(`the arrow is drawn by ${drew.join(' + ') || 'nothing'}`,
      drew.length > 0 && drew.every((f) => f === 'Arrow marks sans'),
      JSON.stringify(drew));
    /* The range must declare only what the file holds — this
       repository's own lesson, and the whole reason the fault existed
       in DM Sans. 2 of 2, which the NOTICE records reading back out of
       the woff2 after writing it. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('…and its unicode-range declares exactly those two characters',
      /font-family:\s*"Arrow marks sans";[\s\S]{0,220}?unicode-range:\s*U\+2190,\s*U\+2192;/.test(css));
    await context.close();
  }

  /* ---- the dashes ----

     This one is about weight on the wire rather than about shape, and
     docs/LESSONS.md records deciding NOT to patch it on exactly that
     confusion: a dash is a horizontal bar in every serif and nothing
     visible changed, which was true and is still true. What was never
     weighed is that Mehr holds neither dash, so both fell to Noto
     Nastaliq Urdu and the browser really fetched its 20,492-byte subset
     to draw a short line — on the homepage, the author page, the fatāwā
     page and choice-of-words, measured off the wire.

     Noto cannot be reached in this suite at all, because `open()` turns
     Google's CDN away, so the fault state here is the container's serif
     rather than Noto. That is the ayn group's argument in one more
     place: what can be asserted is that the self-hosted patch draws it
     and that nothing unnamed does. Take the rule out and this reports a
     system face. */
  group('an em-dash in urdu is drawn by a face the site names');
  {
    for (const path of ['/', '/author/index.html']) {
      const { context, page } = await open(390, path);
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const found = await page.evaluate(async () => {
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
        let n = 0, marked = false;
        for (const el of document.querySelectorAll('body *')) {
          const own = [...el.childNodes].filter((x) => x.nodeType === 3)
            .map((x) => x.textContent).join('');
          if (!/[–—]/.test(own)) continue;
          if (!/Mehr|Jameel/.test(getComputedStyle(el).fontFamily)) continue;
          n++;
          if (!marked) { el.id = 'probe-dash'; marked = true; }
        }
        /* The character as well as the family: a unicode-range'd face is
           fetched only for text that needs it, and the one-argument form
           assumes a probe string with no dash in it. */
        await document.fonts.load('400 19px "Urdu dashes"', '—');
        await document.fonts.ready;
        return { n, marked };
      });
      t(`${path} has ${found.n} em-dashes in urdu-set text`,
        found.n > 0 && found.marked, JSON.stringify(found));
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = found.marked
        ? await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#probe-dash' })
        : { nodeId: 0 };
      const { fonts } = nodeId
        ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
        : { fonts: [] };
      const drew = fonts.filter((f) => f.glyphCount > 0).map((f) => f.familyName);
      t(`…drawn by ${drew.join(' + ') || 'nothing'}`,
        drew.includes('Urdu dashes')
          && drew.every((f) => ['Urdu dashes'].concat(URDU_BODY_FACES).includes(f)),
        JSON.stringify(drew));
      await context.close();
    }
  }

  group('urdu is never sheared into an italic it has not got');
  {
    const POST = '/posts/hunar-nahin-amanat.html';
    const { context, page } = await open(390, POST);

    /* Count what was matched. There are nine italic runs across the
       posts and exactly one of them is Urdu; if that post is ever
       rewritten and loses it there is nothing here to guard, and this
       says so rather than passing on an empty set. */
    const real = await page.evaluate(() => {
      const runs = [...document.querySelectorAll('#post-body i, #post-body em')]
        .filter((el) => /[؀-ۿ]/.test(el.textContent));
      if (!runs.length) return { n: 0 };
      const el = runs[0];
      const cs = getComputedStyle(el);
      return {
        n: runs.length,
        style: cs.fontStyle,
        synth: cs.fontSynthesisStyle,
        family: cs.fontFamily
      };
    });
    t(`${real.n} Urdu italic run on the page`, real.n === 1, JSON.stringify(real));
    /* The element really is asking for an italic — without this the
       assertion below would be comparing a normal block with itself and
       could not fail. */
    t('…which really does ask for an italic', real.style === 'italic', JSON.stringify(real));
    t('…and is told not to synthesise one',
      real.synth === 'none', JSON.stringify(real));

    /* Both probes are built from the real run so they inherit everything
       it inherits — face, size, direction, the lot. They are placed in
       the flow one after the other at the same width, which keeps the
       line breaks identical; the only declared difference between them
       is the font-style. */
    await page.evaluate(() => {
      const el = [...document.querySelectorAll('#post-body i, #post-body em')]
        .filter((n) => /[؀-ۿ]/.test(n.textContent))[0];
      const host = el.closest('p') || el.parentNode;
      for (const [id, style] of [['probe-italic', 'italic'], ['probe-roman', 'normal']]) {
        const p = document.createElement('p');
        p.id = id;
        p.className = host.className;
        p.setAttribute('dir', host.getAttribute('dir') || 'rtl');
        p.style.fontStyle = style;
        p.textContent = el.textContent;
        host.parentNode.insertBefore(p, host.nextSibling);
      }
    });
    await page.evaluate(() => document.fonts.ready);
    const leaning = await page.locator('#probe-italic').screenshot();
    const upright = await page.locator('#probe-roman').screenshot();
    t(`the italic run draws in ${leaning.length} bytes, the same words upright in ${upright.length}`,
      leaning.length > 500 && upright.length > 500,
      `${leaning.length} / ${upright.length}`);
    t('…and the two are the same pixels, so nothing was sheared',
      leaning.equals(upright), `${leaning.length} vs ${upright.length} bytes`);
    await context.close();

    /* `font-synthesis-style`, never the shorthand. The shorthand would
       take the synthesised WEIGHT with it, and bold inside Urdu is
       exactly that: Mehr ships one weight and the browser's synthesised
       bold measures 0% wider, which is why it is used in place of Noto's
       real 700. Taking it away would undo that, silently, in the one
       mark an author reaches for most. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('the rule names font-synthesis-style and not the shorthand',
      /font-synthesis-style:\s*none/.test(css) &&
      !/font-synthesis:\s/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
  }

  /* ---- the reading face ----

     Jameel Noori Nastaleeq is 6.57MB — a hundred and twenty times Mehr,
     and by far the largest file in the repository. It is the Urdu face
     by default, and what makes that affordable is that `Mehr` sits
     behind it in the stack with `font-display: swap`, so the article is
     readable from the first paint while it is in flight. Measured on the
     live site, cold: 2.9s on wifi, 9.1s on 4G, 33.7s on 3G, words on
     screen at every one.

     The assertion that matters is still a NEGATIVE one, it has simply
     moved. It used to be "nobody gets it unless they ask"; it is now
     "nobody gets it who has said no, or whose browser has said no for
     them". That is the branch a future change would silently break —
     the happy path announces itself and the Save-Data path does not.

     Hence the class, rather than `:root`. On `:root` the browser would
     be away with 6.5MB before any script could say otherwise, so the
     Save-Data branch would be a comment and not a behaviour; this is
     what proves it is a behaviour.

     The last part is the same lesson as the `Latin in Urdu` group
     above, one face along. Jameel carries 196 non-Arabic codepoints of
     its own, so without a unicode-range withholding the Latin letters
     the default would quietly undo the work that put an English term
     into the site's own serif — the term would go back to being drawn at
     the Urdu's full size, by the Urdu face this time. */
  group('the reading face is Jameel, except where it must not be');
  {
    const POST = '/posts/reservations-shariah-screening-stocks.html';
    const FONT = 'jameel-noori-nastaleeq.woff2';

    /* One opener for all four readers below: an ordinary one, one who
       has turned it off, one whose browser asks us not to spend their
       data, and one with no JavaScript. `seed` runs before any of the
       page's own script, which is the only place a stored choice or a
       faked `navigator.connection` can be put. */
    const visit = async (seed, options) => {
      const context = await browser.newContext(
        Object.assign({ viewport: { width: 390, height: 900 } }, options || {}));
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push('reading face: ' + e.message));
      const fetched = [];
      page.on('response', (r) => {
        if (/\.woff2(\?|$)/.test(r.url())) fetched.push(r.url().split('/').pop());
      });
      if (seed) await page.addInitScript(seed);
      await page.goto(`http://127.0.0.1:${PORT}${POST}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(600);
      return { context, page, fetched };
    };

    /* Which face actually painted it. Self-hosted, so unlike Gentium
       this really is drawn here and CDP really can be asked. */
    const painter = async (context, page) => {
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      await page.evaluate(() => {
        const p = [...document.querySelectorAll('.post-body p:not(.latin)')]
          .filter((el) => /[A-Za-z]{5}/.test(el.textContent))[0];
        if (p) p.id = 'face-probe';
      });
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector',
        { nodeId: root.nodeId, selector: '#face-probe' });
      if (!nodeId) return null;
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.map((f) => f.familyName);
    };

    /* ---- the ordinary reader ---- */
    {
      const { context, page, fetched } = await visit(null);
      t(`${fetched.length} fonts fetched on an ordinary load`, fetched.length > 3,
        JSON.stringify(fetched));
      t('…the reading face among them, without being asked for',
        fetched.some((f) => f === FONT), JSON.stringify(fetched));
      const painted = await painter(context, page);
      t(`the Urdu is drawn by ${(painted || []).join(' + ') || 'nothing'}`,
        !!painted && painted.includes('Jameel Noori Nastaleeq'), JSON.stringify(painted));
      /* The whole point of the unicode-range. Take it off and Jameel
         draws the English term too, at the Urdu's own size. */
      t('…while the English term inside it stays in the site\'s serif',
        !!painted && painted.includes('Latin in Urdu'), JSON.stringify(painted));

      /* The control's own shape is the next group's business; what
         matters here is that the face a reader is given can be turned
         off from this page, and that the answer sticks. The mechanism
         changed — a button in the tools row became a panel at the top —
         so these reach for the panel rather than a toggle. */
      const face = page.locator('.reading-face-open');
      t('the article carries the control', await face.count() === 1);
      t('…marking the face it is actually set in',
        await page.locator('.reading-face-choice[data-face="jameel"]')
          .getAttribute('aria-pressed') === 'true');

      await face.scrollIntoViewIfNeeded();
      await face.click();
      await page.locator('.reading-face-choice[data-face="mehr"]').click();
      await page.waitForTimeout(150);
      t('turning it off puts Mehr back',
        !(await page.evaluate(() => document.documentElement.classList.contains('jameel'))));
      /* `mehr`, not an empty key. Clearing it would hand the reader back
         to the default on the next load, so a tap meant to turn the face
         off would last exactly one page. */
      t('…and stores that as an answer, not as an absence',
        await page.evaluate(() => {
          try { return localStorage.getItem('reading-face'); } catch (e) { return 'threw'; }
        }) === 'mehr');
      await context.close();
    }

    /* ---- the reader who said no ---- */
    {
      const { context, page, fetched } = await visit(() => {
        try { localStorage.setItem('reading-face', 'mehr'); } catch (e) { /* ignore */ }
      });
      t('a reader who turned it off does not fetch it again',
        !fetched.some((f) => f === FONT), JSON.stringify(fetched));
      const painted = await painter(context, page);
      t(`…and reads in ${(painted || []).join(' + ') || 'nothing'}`,
        !!painted && painted.includes('Mehr Nastaliq Web') &&
        !painted.includes('Jameel Noori Nastaleeq'), JSON.stringify(painted));
      await context.close();
    }

    /* ---- the reader whose browser asks us not to ----

       The branch that would break silently, so it is the one worth the
       most here. Both halves are asserted, because either alone answers
       the question and a change could plausibly drop one. */
    for (const [name, link] of [
      ['Save-Data is on', { saveData: true, effectiveType: '4g' }],
      ['the connection is 2g', { saveData: false, effectiveType: 'slow-2g' }]
    ]) {
      /* An IIFE, and the parentheses are the whole of it. `addInitScript`
         runs a string as a SCRIPT, so `() => { … }` is an expression
         that evaluates to a function and is never called — the override
         silently does not happen, the page sees the container's real
         connection, and the assertion fails as though the code were
         wrong. It did, once; the code was right. A seed that does
         nothing is the same family as a test that cannot fail. */
      const { context, page, fetched } = await visit(`(function () {
        Object.defineProperty(navigator, 'connection',
          { get: function () { return ${JSON.stringify(link)}; }, configurable: true });
      })();`);
      /* Proved rather than assumed, for exactly that reason. */
      const sawLink = await page.evaluate(() => {
        const c = navigator.connection;
        return c ? { saveData: !!c.saveData, effectiveType: c.effectiveType } : null;
      });
      t(`${name}: the page really sees it`,
        !!sawLink && (sawLink.saveData === link.saveData) &&
        sawLink.effectiveType === link.effectiveType, JSON.stringify(sawLink));
      t(`${name}: the 6.5MB font is not fetched`,
        !fetched.some((f) => f === FONT), JSON.stringify(fetched));
      const painted = await painter(context, page);
      t(`…and the article reads in ${(painted || []).join(' + ') || 'nothing'}`,
        !!painted && painted.includes('Mehr Nastaliq Web') &&
        !painted.includes('Jameel Noori Nastaleeq'), JSON.stringify(painted));
      /* …and it is a default, not a lock. Somebody on a metered phone
         who taps for it has answered better than we can. */
      const face = page.locator('.reading-face-open');
      await face.scrollIntoViewIfNeeded();
      await face.click();
      await page.locator('.reading-face-choice[data-face="jameel"]').click();
      await page.waitForTimeout(2500);
      t('…but asking for it anyway still works',
        fetched.some((f) => f === FONT), JSON.stringify(fetched));
      await context.close();
    }

    /* ---- a page whose reading matter is NOT Urdu ----

       Found live, a day after the default shipped: the English
       vegetarianism fatwa was fetching the whole 6.5MB. Its page carries
       the اردو میں پڑھیے link to its twin and five Urdu tag pills and
       nothing else in Urdu — fourteen characters and five labels. The
       condition for the control already excluded such a page; the
       default had its own copy and did not. One string now, read for
       both, which is why this sits in the same group. */
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      page.on('pageerror', (e) => threw.push('reading face: ' + e.message));
      const fetched = [];
      page.on('response', (r) => {
        if (/\.woff2(\?|$)/.test(r.url())) fetched.push(r.url().split('/').pop());
      });
      await page.goto(`http://127.0.0.1:${PORT}/works/vegetarianism-and-veganism.html`,
        { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(600);
      /* Count what you matched: if the page ever loses its Urdu link the
         assertion below stops meaning anything, and this says so. */
      t(`the English fatwa carries ${await page.locator('.urdu').count()} Urdu elements`,
        await page.locator('.urdu').count() > 0);
      t('…none of them reading matter, so the font is not fetched',
        !fetched.some((f) => f === FONT), JSON.stringify(fetched));
      t('…and no control is offered either',
        await page.locator('.reading-face-open').count() === 0);
      await context.close();
    }

    /* ---- a listing page is a catalogue, not reading ----

       The homepage has two dozen Urdu elements — titles, one-line
       descriptions, tags — and is the worst place on the site to spend
       6.5MB, being the first thing anybody loads. */
    {
      const { context, page } = await open(390);
      const fetched = [];
      page.on('response', (r) => {
        if (/\.woff2(\?|$)/.test(r.url())) fetched.push(r.url().split('/').pop());
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(600);
      t(`the homepage shows ${await page.locator('.urdu').count()} Urdu elements`,
        await page.locator('.urdu').count() > 10);
      t('…and still does not fetch the reading face',
        !fetched.some((f) => f === FONT), JSON.stringify(fetched));
      await context.close();
    }

    /* ---- the reader with no JavaScript ----

       Stated as a cost rather than hidden: they keep Mehr. That is a
       complete, correct page, and it is the right thing to lose, because
       the alternative spends 6.5MB with no way to decline it. */
    {
      const { context, page, fetched } = await visit(null, { javaScriptEnabled: false });
      t('with JavaScript off the article still has its words',
        (await page.locator('#post-body p').count()) > 10);
      t('…offers no control', await page.locator('.reading-face-open').count() === 0);
      t('…and fetches nothing of the 6.5MB font',
        !fetched.some((f) => f === FONT), JSON.stringify(fetched));
      await context.close();
    }

    /* It is the biggest file here by two orders of magnitude, so the cap
       is about it not growing further rather than about it being small.
       And nothing may name the family except the one rule behind the
       class — the moment a second rule does, the Save-Data branch is a
       comment rather than a behaviour. */
    const kb = (await stat(join(ROOT, 'files/fonts/' + FONT))).size;
    t(`the font is ${(kb / 1048576).toFixed(2)}MB, under 8`, kb < 8 * 1048576, String(kb));
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    /* Quoted, so the comments naming the face in prose are not counted —
       `--font-urdu-heading` explains itself by reference to Jameel, and
       so does Aslam's. THREE quoted uses now: the @font-face that
       declares it, the one rule that reaches it, and the panel's own
       sample, which has to name the face directly rather than go
       through `--font-urdu` — a chooser that drew whichever face the
       page is already in would not be a comparison. The count is here
       rather than a bare "at most" so a fourth use has to be argued
       for. */
    const names = (css.match(/"Jameel Noori Nastaleeq"/g) || []).length;
    t(`the family is named ${names} times in CSS — the face, the rule, the sample`,
      names === 3, String(names));
    t('…and that rule is behind the class, not on :root',
      /:root\.jameel\s*\{[^}]*--font-urdu:/.test(css));
    /* The load-bearing part of the default: Mehr inside that same stack
       is what `swap` draws while 6.5MB is in flight. Take it out and a
       reader on 3G gets thirty-three seconds of a system face. */
    const stack = (/:root\.jameel\s*\{([^}]*)\}/.exec(css) || [, ''])[1];
    t('…with Mehr named inside it, which is what swap falls back to',
      /"Mehr"/.test(stack), stack.trim());
    t('…and the face swapping rather than blocking',
      /font-family:\s*"Jameel Noori Nastaleeq";[\s\S]{0,400}?font-display:\s*swap/.test(css));
    t('…with the Latin letters withheld, as Mehr withholds them',
      /font-family:\s*"Jameel Noori Nastaleeq";[\s\S]{0,400}?unicode-range:[\s\S]{0,200}?U\+0600-06FF/.test(css) &&
      !/font-family:\s*"Jameel Noori Nastaleeq";[\s\S]{0,400}?unicode-range:[^;]*U\+0041-005A/.test(css));
  }

  /* ---- choosing how the Urdu is set ----

     The control used to be a button in the Share/Print row reading
     `Jameel Noori · on`, with the size in a `title` attribute. Three
     separate faults, and only one of them was the wording:

     - a `title` never appears on a phone, so the one place the cost was
       stated was invisible to exactly the readers paying it;
     - it sat 2259px down a 2970px article, offered after the piece had
       already been read in whatever face the reader got;
     - it was named after a font, which a reader who does not know what
       Jameel Noori is cannot act on.

     The first assertion below is the one that matters most. Drawing a
     live Jameel sample for a reader who has NOT got Jameel would start
     the 6.57MB download from the act of opening the panel — spending
     their data before they asked, which is the single thing this control
     exists to let them decline. So it is counted off the wire, not
     reasoned from the markup. */
  group('choosing how the Urdu is set');
  for (const start of ['mehr', 'jameel']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 1000 } });
    await context.route('https://fonts.g**', (r) => r.abort());
    const fetched = [];
    await context.route('**/*.woff2', (r) => {
      fetched.push(r.request().url().split('/').pop());
      return r.continue();
    });
    /* An IIFE, because `addInitScript` runs a string as a SCRIPT: a bare
       arrow function is an expression that evaluates to a function and
       is never called, which is how an earlier seed here silently
       no-opped and turned a green run into a lie. */
    await context.addInitScript(
      `(() => { try { localStorage.setItem('reading-face', '${start}'); } catch (e) {} })();`);
    const page = await context.newPage();
    page.on('pageerror', (e) => threw.push('face/' + start + ': ' + e.message));
    await page.goto(`http://127.0.0.1:${PORT}/posts/hunar-nahin-amanat.html`,
      { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);

    /* Assert the seed really took before asserting what the page did
       about it — a seed that silently does nothing makes the run green
       whichever way the code happens to go. */
    const seeded = await page.evaluate(() => {
      try { return localStorage.getItem('reading-face'); } catch (e) { return 'unreadable'; }
    });
    t(`${start}: the page really sees that choice`, seeded === start, String(seeded));

    const opener = page.locator('.reading-face-open');
    t(`${start}: the control is offered on an Urdu piece`,
      (await opener.count()) === 1, String(await opener.count()));

    /* Where it is, which is the whole of the second fault above. */
    const place = await page.evaluate(() => {
      const el = document.querySelector('.reading-face');
      const body = document.getElementById('post-body');
      return {
        top: Math.round(el.getBoundingClientRect().top + window.scrollY),
        bodyTop: Math.round(body.getBoundingClientRect().top + window.scrollY),
        inTools: !!document.querySelector('.page-tools .reading-face'),
        /* The site's own words about the page, in the site's own
           direction — the same decision `.record-meta` and `.more-like`
           already make. The hero around it is rtl. */
        dir: getComputedStyle(el).direction
      };
    });
    t(`${start}: it sits above the writing, not after it`,
      place.top < place.bodyTop, JSON.stringify(place));
    t(`${start}: and no longer in the Share/Print row`, !place.inTools);
    t(`${start}: set in the site's own direction`, place.dir === 'ltr', place.dir);

    fetched.length = 0;
    await opener.click();
    await page.waitForTimeout(600);

    /* THE assertion. Off the wire, not from the DOM. */
    t(`${start}: opening the panel fetched ${fetched.length ? fetched.join(', ') : 'no font'}`,
      start === 'jameel' ? true : fetched.length === 0, JSON.stringify(fetched));

    const rows = await page.evaluate(() => [...document.querySelectorAll('.reading-face-choice')]
      .map((r) => ({
        face: r.getAttribute('data-face'),
        on: r.getAttribute('aria-pressed'),
        kind: r.querySelector('img') ? 'picture' : 'live',
        cost: ((r.querySelector('.reading-face-cost') || {}).textContent || '').trim()
      })));
    t(`${start}: both faces are offered`, rows.length === 2, JSON.stringify(rows));
    /* The sample IS the label — a reader who cannot evaluate the name
       "Jameel Noori" can see which of two Urdu lines they prefer. */
    const jameel = rows.filter((r) => r.face === 'jameel')[0] || {};
    const mehr = rows.filter((r) => r.face === 'mehr')[0] || {};
    t(`${start}: the one being read in is marked`,
      (start === 'jameel' ? jameel.on : mehr.on) === 'true', JSON.stringify(rows));
    t(`${start}: Jameel's sample is ${jameel.kind}, which is what it may be here`,
      jameel.kind === (start === 'jameel' ? 'live' : 'picture'), JSON.stringify(jameel));

    /* The cost, as text a phone can see, in the order a person reads it:
       what it means, then the number for anyone on metered data. A
       `title` would pass a "does it say the size" check and still be
       invisible, so this asserts the RENDERED text. */
    t(`${start}: the cost is written where a phone can read it`,
      /first time/i.test(jameel.cost) && /6\.5\s*MB/i.test(jameel.cost), jameel.cost);
    const visible = await page.evaluate(() => {
      const el = document.querySelector('.reading-face-cost');
      const r = el.getBoundingClientRect();
      return r.width > 40 && r.height > 8 && getComputedStyle(el).visibility === 'visible';
    });
    t(`${start}: …and really drawn, not only in the markup`, visible);

    /* A thumb has to be able to hit it, and the panel has to stay on the
       screen — the lesson from Download escaping its card, applied here
       before it is reported rather than after. */
    const fit = await page.evaluate(() => {
      const b = document.querySelector('.reading-face-open').getBoundingClientRect();
      const p = document.querySelector('.reading-face-panel').getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      return { w: Math.round(b.width), h: Math.round(b.height),
               left: Math.round(p.left), right: Math.round(p.right), vw,
               scrolls: document.documentElement.scrollWidth > window.innerWidth };
    });
    t(`${start}: the control is ${fit.w}x${fit.h}, a thumb's worth`,
      fit.w >= 44 && fit.h >= 44, JSON.stringify(fit));
    t(`${start}: the panel stays on the screen`,
      fit.left >= 0 && fit.right <= fit.vw && !fit.scrolls, JSON.stringify(fit));

    /* Choosing applies it and stores it — and `'mehr'` is stored rather
       than the key cleared, because clearing would hand the reader back
       to the default, which IS Jameel, so a tap meant to turn it off
       would last exactly one page load. */
    await page.locator('.reading-face-choice[data-face="mehr"]').click();
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => ({
      jameel: document.documentElement.classList.contains('jameel'),
      stored: (function () { try { return localStorage.getItem('reading-face'); }
        catch (e) { return 'unreadable'; } }()),
      shut: document.querySelector('.reading-face-panel').hidden
    }));
    t(`${start}: choosing Mehr applies it and stores an answer`,
      after.jameel === false && after.stored === 'mehr', JSON.stringify(after));
    t(`${start}: …and shuts the panel behind it`, after.shut === true, JSON.stringify(after));
    await context.close();
  }

  /* The picture earns its place or it does not belong: it exists so a
     reader can SEE Jameel before spending 6.5MB on it, and a picture
     that cost a meaningful fraction of what it is standing in for would
     be absurd. Transparent rather than on the page's cream, which was
     found by looking at the panel and not by measuring it. */
  {
    const px = (await stat(join(ROOT, 'files/images/jameel-sample.png'))).size;
    t(`the stand-in sample is ${px} bytes, well under 6KB`, px < 6144, String(px));
  }


  /* ---- a numbered ruling is numbered by the page ----

     What a fatwa's answer is built from: the ruling in numbered points.
     The numerals belong to the LIST, never typed into the words — so a
     point inserted in the middle renumbers the ones under it, a screen
     reader announces how many there are, and the figures follow the
     script.

     No post carries a list yet, so the guard writes one into the page
     and measures that — the same move the ayn and the background rules
     already make for a combination the library has not written. A rule
     with no page to stand on is how a rule rots.

     The fault this is for was invisible in the markup:
     `.post-body .urdu { display: block }`, written so an inline
     script-marked run takes its own line, also matches `li.urdu` and
     turns the item into a plain block. A marker is only ever drawn on a
     list item. The computed `list-style-type` read `urdu-points`
     throughout and the page drew nothing — found by rendering it and
     looking. Hence the last assertion, which compares ink rather than
     declarations. */
  group('a numbered ruling is numbered by the page, not by the words');
  {
    const { context, page } = await open(390, '/posts/hunar-nahin-amanat.html');
    const made = await page.evaluate(() => {
      const body = document.getElementById('post-body');
      const list = document.createElement('ol');
      list.id = 'probe-list';
      list.className = 'urdu';
      list.setAttribute('lang', 'ur');
      list.setAttribute('dir', 'rtl');
      ['پہلی بات', 'دوسری بات', 'تیسری بات'].forEach((words) => {
        const item = document.createElement('li');
        item.className = 'urdu';
        item.setAttribute('lang', 'ur');
        item.setAttribute('dir', 'rtl');
        item.textContent = words;
        list.appendChild(item);
      });
      body.appendChild(list);
      const item = list.firstElementChild;
      const cs = getComputedStyle(item);
      return {
        display: cs.display,
        counter: cs.listStyleType,
        dir: getComputedStyle(list).direction,
        /* Room for the marker to sit in, on the side the list reads
           from — without it the numeral is drawn outside the column. */
        gutter: Math.round(parseFloat(getComputedStyle(list).paddingInlineStart))
      };
    });
    t('an item is a list item, which is the only thing that draws a marker',
      made.display === 'list-item', JSON.stringify(made));
    t('…numbered in the script it reads in',
      /urdu/.test(made.counter), made.counter);
    t('…reading right to left, so the numeral sits on the right',
      made.dir === 'rtl', made.dir);
    t(`…with ${made.gutter}px of gutter for it`, made.gutter > 20, String(made.gutter));

    /* Ink, not declarations. The same element with its marker taken away
       must look different; if it does not, nothing was being painted. */
    const numbered = await page.locator('#probe-list').screenshot();
    await page.evaluate(() => {
      document.querySelectorAll('#probe-list, #probe-list li')
        .forEach((node) => { node.style.listStyle = 'none'; });
    });
    const bare = await page.locator('#probe-list').screenshot();
    t(`…and the numeral is really painted (${numbered.length} bytes against ${bare.length})`,
      !numbered.equals(bare), `${numbered.length} vs ${bare.length}`);
    await context.close();
  }

  /* ---- the rhythm between sections ---- */
  group('the page breathes without falling apart');
  {
    /* Which of a section's elements are actually ink. A <summary> renders
       whether its <details> is open or not, so a closed row's title
       counts — but the summary of a details nested inside a closed one
       does not. Getting this wrong is what made the first two attempts at
       this measurement report gaps of -1508px. */
    const gapsAt = async (width) => {
      const { context, page } = await open(width);
      const out = await page.evaluate(() => {
        const shown = (el) => {
          if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false;
          let viaSummary = false;
          for (let n = el; n; n = n.parentElement) {
            if (n.tagName === 'SUMMARY') viaSummary = true;
            else if (n.tagName === 'DETAILS') {
              if (!n.open && !viaSummary) return false;
              viaSummary = false;
            }
          }
          return true;
        };
        const band = (sec) => {
          const leaves = [...sec.querySelectorAll('*')].filter((k) =>
            k.children.length === 0 && k.textContent.trim() && shown(k));
          if (!leaves.length) return null;
          const bx = leaves.map((k) => k.getBoundingClientRect());
          return { top: Math.min(...bx.map((b) => b.top)) + scrollY,
                   bottom: Math.max(...bx.map((b) => b.bottom)) + scrollY };
        };
        const secs = [...document.querySelectorAll('main > section')];
        const gaps = [];
        for (let i = 0; i < secs.length - 1; i++) {
          const a = band(secs[i]), z = band(secs[i + 1]);
          if (a && z) gaps.push(Math.round(z.top - a.bottom));
        }
        return { gaps, block: getComputedStyle(document.querySelector('.library')).paddingTop };
      });
      await context.close();
      return out;
    };

    const wide = await gapsAt(1440);
    const phone = await gapsAt(390);
    t('--block resolves to at most 96px on a desktop',
      parseFloat(wide.block) <= 96, wide.block);
    t('…and still to the 56px floor on a phone',
      Math.round(parseFloat(phone.block)) === 56, phone.block);
    /* 250px is about 15 body lines. Above that the sections stop reading
       as one document and start reading as separate slabs. */
    t('no gap between sections runs past 250px at 1440',
      wide.gaps.every((g) => g < 250), JSON.stringify(wide.gaps));
    t('and none has collapsed below 120px either',
      wide.gaps.every((g) => g > 120), JSON.stringify(wide.gaps));
  }

  /* ---- the icons drawing themselves ----

     The one thing that must hold however this is reached: an icon ends up
     drawn. The dash that hides a stroke is added by script, so no script,
     no observer or a reader who asked for less motion must all leave the
     drawing whole. These three cases are the entire safety argument. */
  group('an icon always ends up drawn');
  {
    const readIcons = () => {
      const all = [...document.querySelectorAll('.category-icon')];
      return {
        count: all.length,
        drawClass: all.filter((s) => s.classList.contains('icon-draw')).length,
        whole: all.filter((s) => {
          const cs = getComputedStyle(s);
          return cs.strokeDasharray === 'none' || parseFloat(cs.strokeDashoffset) === 0;
        }).length
      };
    };
    const readerScroll = async (page) => {
      await page.evaluate(async () => {
        const end = document.body.scrollHeight;
        for (let y = 0; y < end; y += 400) {
          window.scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 55));
        }
      });
      await page.waitForTimeout(1500);
    };

    {
      const { context, page } = await open(1440);
      await readerScroll(page);
      const r = await page.evaluate(readIcons);
      t('scrolling the page draws every one of them',
        r.count > 0 && r.drawClass === r.count && r.whole === r.count, JSON.stringify(r));
      await context.close();
    }
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await readerScroll(page);
      const r = await page.evaluate(readIcons);
      t('a reader who asked for less motion gets them drawn, unanimated',
        r.count > 0 && r.drawClass === 0 && r.whole === r.count, JSON.stringify(r));
      await context.close();
    }
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      /* Nothing renders without script here, so the check is that the dash
         lives only on a class no markup carries — never on .icon itself. */
      const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
      const iconRule = /\.icon\s*\{[^}]*\}/.exec(css)[0];
      t('without script, nothing is hiding: the dash is on .icon-draw alone',
        !/stroke-dash/.test(iconRule) && /\.icon-draw\s*\{[^}]*stroke-dasharray/.test(css),
        iconRule.replace(/\s+/g, ' '));
      await context.close();
    }
  }

  /* ---- recently added and updated ----

     The cards are written into index.html at publish time rather than
     drawn by script, which is the whole reason the homepage's words moved
     into content.js. So the strongest case here is the last one: with
     JavaScript turned off the cards are still on the page and still
     readable, where the library below renders nothing at all.

     How they move is the other half. It is a carousel: the browser snaps
     the track to a card, a button steps it either way, and a row of dots
     says how many there are and which is in view. Nothing is cloned and
     nothing drifts — a reader without script, and a crawler, get each
     card once, and get a track they can still swipe. */
  group('recently added and updated');
  {
    const { context, page } = await open(1440);
    await stopAuto(page);

    /* A shelf on the way past, not a screen to scroll through. It was
       575px — 64% of a 900px viewport, against an author introduction of
       591px — and it pushed the library, which is the point of the site,
       down to y=2021. A number here so it cannot creep back, the same
       way the page's weight has one.

       The budget moved once, from 400 to 430, and that is the whole of
       what the dots cost: a 44px row plus its margin, less the 8px taken
       back off the rail above it. It bought the thing the strip did not
       have — how many cards there are, and which one you are looking at
       — and it was paid for deliberately rather than crept into. 408px
       is 45% of a 900px viewport, so the sentence at the top of this
       comment is still true. Trim the margins before the tap target if
       it ever has to come down again. */
    const size = await page.evaluate(() => {
      const r = document.querySelector('.recent').getBoundingClientRect();
      const card = document.querySelector('.recent-card').getBoundingClientRect();
      const lib = document.querySelector('.library').getBoundingClientRect();
      return { section: Math.round(r.height), card: Math.round(card.height),
               share: r.height / window.innerHeight,
               libraryTop: Math.round(lib.top + window.scrollY) };
    });
    t(`the strip is ${size.section}px, and stays under 430`, size.section < 430, JSON.stringify(size));
    t(`  …under half the screen — ${Math.round(size.share * 100)}%`, size.share < 0.5, JSON.stringify(size));
    t(`  …a card is ${size.card}px, and stays under 190`, size.card < 190, JSON.stringify(size));
    /* 1940 → 1970. The strip did not move: it is still 408px, and the
       assertion above still holds it under 430. What moved is the hero,
       by 27px, and the cause is the body face rather than this section —
       Gentium Book Plus is wider than DM Sans, so the hero's paragraph
       takes four lines where it took three. Measured at 16, 16.5 and
       17px body: the hero is 752px at all three, so this is the face and
       not the size. The library sits at 1947 and this keeps the usual
       air above the worst case.

       Raised deliberately, like the strip's own budget before it. If it
       is ever reached again, check which block grew before touching the
       number — this one says "the library starts by", and three
       different sections sit above it. */
    t(`  …and the library starts by ${size.libraryTop}px, within 1970`,
      size.libraryTop < 1970, JSON.stringify(size));

    const strip = await page.evaluate(() => {
      /* The real cards only. The clones repeat them by design. */
      const cards = [...document.querySelectorAll('.recent-card')].filter((c) => !c.hasAttribute('aria-hidden'));
      return {
        cards: cards.length,
        titled: cards.filter((c) => (c.querySelector('.record-title') || {}).textContent).length,
        linked: cards.filter((c) => c.getAttribute('href')).length,
        kinds: cards.filter((c) => c.querySelector('.work-kind')).length,
        marks: cards.filter((c) => c.querySelector('svg use')).length,
        dates: cards.map((c) => (c.querySelector('.record-meta') || {}).textContent || ''),
        /* One line, not three: a card says what changed and when, and
           leaves the format and the language to the row below. */
        metaLines: cards.map((c) => {
          const m = c.querySelector('.record-meta');
          return m ? Math.round(m.getBoundingClientRect().height) : 0;
        }),
        axes: cards.map((c) => {
          const body = c.querySelector('.recent-card-body');
          const title = c.querySelector('.record-title');
          const rtl = body.getAttribute('dir') === 'rtl';
          const b = body.getBoundingClientRect(), tl = title.getBoundingClientRect();
          return rtl ? Math.abs(b.right - tl.right) < 2 : Math.abs(b.left - tl.left) < 2;
        })
      };
    });
    t('the strip lists what changed most recently', strip.cards > 0, JSON.stringify(strip));
    t('  …every card has a title, a link, a kind and a drawing',
      strip.titled === strip.cards && strip.linked === strip.cards &&
      strip.kinds === strip.cards && strip.marks === strip.cards, JSON.stringify(strip));
    t('  …and says when, on every one of them',
      strip.dates.every((d) => /\d{4}/.test(d)), JSON.stringify(strip.dates));
    t('  …on one line, not three', strip.metaLines.every((h) => h > 0 && h < 30),
      JSON.stringify(strip.metaLines));
    t('  …each reading from the side its own script starts from',
      strip.axes.every(Boolean), JSON.stringify(strip.axes));

    const order = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('.recent-card')]
        .filter((c) => !c.hasAttribute('aria-hidden'))
        .map((c) => c.getAttribute('href'));
      const by = {};
      const walk = (list) => list.forEach((r) => {
        by[r.page || ('works/' + r.id + '.html')] = r.updated || r.date || '';
      });
      (window.siteContent.categories || []).forEach((c) => walk(c.works || []));
      walk(window.siteContent.rulings || []);
      return ids.map((href) => by[href] || '');
    });
    t('  …newest first', order.every((d, i) => i === 0 || order[i - 1] >= d), JSON.stringify(order));

    /* The carousel. What was here drifted on its own and took the arrows
       away while it did — `startTicker` removed the very attributes the
       arrows are shown by — so eight cards slid past with no way to step
       back to one, and no way to stop them at all on a phone, where
       there is no hover. */
    const car = await page.evaluate(async () => {
      const track = document.getElementById('recent-track');
      const cards = [...document.querySelectorAll('.recent-card')];
      const dots = [...document.querySelectorAll('.rail-dot')];
      const shown = (el) => el && getComputedStyle(el).display !== 'none';
      const forward = document.getElementById('recent-forward');
      const first = cards[0].getBoundingClientRect();
      const style = getComputedStyle(cards[0]);
      const step = first.width + (parseFloat(style.marginRight) || 0) +
        (parseFloat(track).gap || parseFloat(getComputedStyle(track).gap) || 0);
      const before = track.scrollLeft;
      forward.click();
      await new Promise((r) => setTimeout(r, 800));
      const after = track.scrollLeft;
      return {
        ticker: !!document.querySelector('.recent-ticker'),
        clones: cards.filter((c) => c.hasAttribute('aria-hidden')).length,
        cards: cards.length,
        dots: dots.length,
        dotHeight: dots.length ? Math.round(dots[0].getBoundingClientRect().height) : 0,
        marked: dots.filter((d) => d.hasAttribute('aria-current')).length,
        at: dots.findIndex((d) => d.hasAttribute('aria-current')),
        snap: getComputedStyle(track).scrollSnapType,
        cardSnap: style.scrollSnapAlign,
        forwardShown: shown(forward),
        moved: Math.round(after - before),
        step: Math.round(step)
      };
    });
    t('there is no conveyor any more', !car.ticker && car.clones === 0, JSON.stringify(car));
    /* The whole complaint: a strip that moved by itself and offered
       nothing to move it with. */
    t('  …the step forward is there and works', car.forwardShown && car.moved > 0, JSON.stringify(car));
    t('  …moving exactly one card, not a fraction of the window',
      Math.abs(car.moved - car.step) <= 2, 'moved ' + car.moved + ' against a card of ' + car.step);
    t('  …and the track snaps, so nothing comes to rest half off the edge',
      car.snap === 'x mandatory' && car.cardSnap === 'start', JSON.stringify(car));
    /* How many there are and how far along you have got — the thing the
       strip never said. */
    t('  …with one dot per card', car.dots === car.cards, JSON.stringify(car));
    t('  …exactly one of them marked, and it moved with the press',
      car.marked === 1 && car.at === 1, JSON.stringify(car));
    t('  …each dot a 44px tap target', car.dotHeight >= 44, car.dotHeight + 'px');

    /* Scrolled to the end, the last card should sit flush against the end
       of the track. The rail carried a gutter of right padding, so it
       stopped 31px short — a strip of nothing after the last card, which
       reads as more to come when there is not.

       This assertion is written about the *gap*, and the first version
       was written about the scroll position instead — `scrollLeft`
       reaching its own maximum. That could not fail: the maximum is
       reached either way, padding or no padding, because the padding is
       part of what is scrolled. It was only by restoring the padding and
       watching the test stay green that the measurement moved onto the
       thing that actually differs. */
    {
      const { context, page } = await open(390);
      await stopAuto(page);
      const far = await page.evaluate(async () => {
        const bar = document.getElementById('recent-rail');
        const track = document.getElementById('recent-track');
        track.scrollLeft = track.scrollWidth;
        await new Promise((r) => setTimeout(r, 900));
        const cards = [...document.querySelectorAll('.recent-card')];
        const last = cards[cards.length - 1].getBoundingClientRect();
        const port = track.getBoundingClientRect();
        return {
          at: Math.round(track.scrollLeft),
          max: Math.round(track.scrollWidth - track.clientWidth),
          after: bar.getAttribute('data-more-after'),
          deadSpace: Math.round(port.right - last.right)
        };
      });
      t('  …and scrolls right to its end', far.at >= far.max - 1 && far.after === 'false',
        'stopped at ' + far.at + ' of ' + far.max + ', forward arrow still showing: ' + far.after);
      t('  …leaving no strip of nothing after the last card',
        far.deadSpace <= 2, far.deadSpace + 'px of empty track beyond the last card');
      await context.close();
    }
    await context.close();
  }

  /* Reduced motion: no clones, nothing animating, and the rail is the
     scrollable one it has always been — arrows and all. */
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    await context.route('https://fonts.g**', (r) => r.abort());
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.locator('#recent').scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.recent-card')];
      return { count: cards.length,
               clones: cards.filter((c) => c.hasAttribute('aria-hidden')).length,
               ticker: !!document.querySelector('.recent-ticker'),
               risen: cards.filter((c) => c.classList.contains('card-rise')).length,
               solid: cards.filter((c) => getComputedStyle(c).opacity === '1').length };
    });
    t('a reader who asked for less motion gets the cards, unmoving',
      r.count > 0 && !r.ticker && r.clones === 0 && r.risen === 0 && r.solid === r.count,
      JSON.stringify(r));


    /* And the rail still works by hand, which is the only way left to
       reach the far end of it. */
    const ends = await page.evaluate(() => {
      const bar = document.getElementById('recent-rail');
      const track = document.getElementById('recent-track');
      const before = bar.getAttribute('data-more-before');
      track.scrollLeft = track.scrollWidth;
      return new Promise((done) => setTimeout(() => done({
        before,
        thenBefore: bar.getAttribute('data-more-before'),
        thenAfter: bar.getAttribute('data-more-after'),
        scrolls: track.scrollWidth > track.clientWidth
      }), 900));
    });
    t('  …and can still scroll it by hand, ends and all',
      !ends.scrolls || (ends.before === 'false' && ends.thenBefore === 'true' && ends.thenAfter === 'false'),
      JSON.stringify(ends));
    /* Last in this block, deliberately: it presses the step button, and
       the check above reads the rail from a standing start. Written
       above it first, and it left `data-more-before` already true — a
       probe that quietly moved the thing the next probe was measuring.

       The carousel is still there and still steps — it is navigation, not
       decoration, and taking it away would leave this reader with less
       than everybody else. What goes is the *slide*: `scrollBy` with
       `behavior: smooth` is motion like any other, and it is the kind
       this site kept forgetting to ask about because it is written in
       JavaScript rather than CSS. */
    const quiet = await page.evaluate(async () => {
      const track = document.getElementById('recent-track');
      const forward = document.getElementById('recent-forward');
      const dots = document.querySelectorAll('.rail-dot').length;
      if (!forward || getComputedStyle(forward).display === 'none') return { skip: true, dots };
      const before = track.scrollLeft;
      forward.click();
      /* Far too soon for a smooth scroll to have finished, and no time at
         all for an instant one to need. */
      await new Promise((r) => setTimeout(r, 60));
      return { dots, jumped: Math.round(track.scrollLeft - before) };
    });
    t('  …and still gets the carousel, stepping without the slide',
      quiet.skip || (quiet.dots > 0 && quiet.jumped > 0),
      JSON.stringify(quiet));
    await context.close();
  }

  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
    await context.route('https://fonts.g**', (r) => r.abort());
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
    const r = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.recent-card')];
      return { count: cards.length,
               clones: cards.filter((c) => c.hasAttribute('aria-hidden')).length,
               solid: cards.filter((c) => {
                 const cs = getComputedStyle(c);
                 return cs.opacity === '1' && cs.visibility === 'visible' && c.getBoundingClientRect().width > 40;
               }).length,
               titles: cards.map((c) => (c.querySelector('.record-title') || {}).textContent || '') };
    });
    /* This is the argument for the whole splice. The library below is
       drawn by script and is simply not here without one; the strip is in
       the file, so it is. */
    t('with JavaScript off the cards are still on the page, and readable',
      r.count > 0 && r.solid === r.count, JSON.stringify(r).slice(0, 240));
    t('  …with their titles in them', r.titles.every((x) => x.length > 0), JSON.stringify(r.titles));
    /* The clones are made in the browser, so there are none here. Baked
       into the page they would give this reader every card twice. */
    t('  …exactly once each, with no clones baked into the file', r.clones === 0, JSON.stringify(r));
    t('  …while the library below needs script and has none',
      (await page.locator('.work-category').count()) === 0);
    await context.close();
  }

  /* ---- an app's row ----

     A row in the library is written for a document: it says what opening
     it would get you, and its link goes to the record's own page, where
     the document is. An app is not a document. Its row said "Read here"
     and offered nothing but a page about the app — you could not reach
     the app itself from the homepage at all. */
  group("an app's row opens the app");
  {
    const { context, page } = await open(1440);
    await page.evaluate(() => {
      const d = document.querySelector('.work[data-id="zakat-calculator"]');
      if (d) d.open = true;
    });
    await page.waitForTimeout(250);
    const row = await page.evaluate(() => {
      const d = document.querySelector('.work[data-id="zakat-calculator"]');
      if (!d) return null;
      const links = [...d.querySelectorAll('.work-actions a')];
      return {
        meta: (d.querySelector('.record-meta') || {}).textContent || '',
        first: links[0] ? { text: links[0].textContent.trim(), href: links[0].getAttribute('href'),
                            target: links[0].getAttribute('target'), rel: links[0].getAttribute('rel'),
                            icon: !!links[0].querySelector('svg use') } : null,
        second: links[1] ? { text: links[1].textContent.trim(), href: links[1].getAttribute('href') } : null,
        count: links.length
      };
    });
    t('the app has a row in the library', !!row, 'no row with that id');
    t('  …whose first link goes straight to the app, in its own tab',
      row && row.first && /^https?:\/\//.test(row.first.href) &&
      row.first.target === '_blank' && /noopener/.test(row.first.rel || '') && row.first.icon,
      JSON.stringify(row && row.first));
    t('  …with the page about it beside, not instead',
      row && row.second && /apps\/zakat-calculator\.html$/.test(row.second.href),
      JSON.stringify(row && row.second));
    /* "Read here" is what a post's row says. You do not read a
       calculator, and it has no one language to name: this one has two. */
    t('  …and the line under the title says it opens rather than reads',
      row && /Opens in a browser/.test(row.meta) && !/Read here/.test(row.meta), row && row.meta);
    t('  …and names no single language for an app that has two',
      row && !/English|Urdu|Arabic/.test(row.meta), row && row.meta);
    await context.close();
  }

  /* ---- the rail marking your place ---- */
  group('the rail says where you are');
  {
    const { context, page } = await open(1440);
    const marks = [];
    for (const id of ['charts', 'posts', 'rulings']) {
      await page.evaluate((id) => {
        const s = document.getElementById(id);
        window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - 140, behavior: 'instant' });
      }, id);
      await page.waitForTimeout(400);
      marks.push(await page.evaluate(() => {
        const on = [...document.querySelectorAll('.category-nav a[aria-current]')];
        return { n: on.length, href: on.map((a) => a.getAttribute('href')).join(',') };
      }));
    }
    t('exactly one link is marked at a time',
      marks.every((m) => m.n === 1), JSON.stringify(marks));
    t('and it is the section actually being read',
      marks[0].href === '#charts' && marks[1].href === '#posts' && marks[2].href === '#rulings',
      JSON.stringify(marks));

    /* The obvious call here is scrollIntoView, and it is wrong: it scrolls
       every scrollable ancestor including the document, so the rail drags
       the page back to whatever it just marked and the reader cannot get
       past the first category. */
    const drift = await page.evaluate(async () => {
      /* Land somewhere the mark has to change, then watch the page for
         half a second without touching it. Anything that moves is the
         rail moving it. */
      const s = document.getElementById('ilmi-mawad');
      window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - 140, behavior: 'instant' });
      const start = scrollY;
      let worst = 0;
      for (let i = 0; i < 25; i++) {
        await new Promise((r) => setTimeout(r, 20));
        worst = Math.max(worst, Math.abs(scrollY - start));
      }
      return worst;
    });
    t('marking a section never scrolls the page itself', drift < 4, 'drifted ' + drift + 'px');
    await context.close();
  }

  /* ---- widths ---- */
  /* ---- a footnote is quieter than the prose ----

     A footnote is the quieter register, and three times now it has been
     published louder than the piece it annotates: an in-prose heading
     took the body size that had grown for Mehr, a Latin citation inside
     an Urdu piece came out at 17px against the 15px its prose gets, and
     an Arabic reference at the foot of an Urdu piece took the size meant
     for a quoted verse — 23px against a 21px body.

     Each was fixed by naming one more script combination in a selector,
     and each time the next combination was left uncovered. So this
     asserts the rule rather than a number: whatever script a footnote is
     in, and whatever the piece around it, it is smaller than the prose it
     sits in. There is no selector list to keep current. */
  /* ---- a passage is set in the face its own words want ---------------

     The four Arabic-language works carry Urdu descriptions, and
     `proseMarkup` took the face from the record's `language` while taking
     the direction from the text. So `descriptionUr` on `bay-al-hayawan`
     was `class="arabic" lang="ar"` — Amiri at 29px where Mehr Nastaliq at
     19 was wanted — while the same sentence on the work's own page was
     `urdu`, because `buildWork` passes `'ur'` by hand. One sentence, two
     faces, depending on which page you read it on.

     Asserted on the rendered text rather than on `content.js`: a block is
     counted Urdu when it holds more of the letters Urdu added than the
     ones Arabic uses in their place, which is the same question
     `site.scriptOf` asks. That way it covers every record, including ones
     added later, and it cannot be satisfied by a field being spelt right. */
  group('a passage is set in the face its own words want');
  {
    const PAGES = ['/index.html', '/fatawa/index.html',
                   '/works/bay-al-hayawan.html', '/works/bustan-bani-amir.html',
                   '/works/al-ithaf-fazail-tawaf.html', '/works/sai-ul-ifham.html',
                   /* The first pages carrying a `background` — several
                      paragraphs of the author's own prose rather than the
                      one line a description is, and on the chart a
                      standfirst in each language at once. */
                   '/works/vegetarianism-and-veganism-urdu.html',
                   '/works/vegetarianism-infographic.html'];
    let counted = 0;
    const wrong = [];
    for (const path of PAGES) {
      const { context, page } = await open(1440, path);
      /* The library rows are shut `<details>`; a description inside a shut
         one is still in the DOM and still carries its class, which is what
         is being read — but opening them keeps this honest about what a
         reader actually meets. */
      await page.evaluate(() => {
        document.querySelectorAll('.work').forEach((w) => { w.open = true; });
      });
      const found = await page.evaluate(() => {
        const URDU = /[ٹپچڈڑژکگںھہۂۃیےۓ]/g;
        const ARAB = /[أإةكي]/g;
        return [...document.querySelectorAll('p.urdu, p.arabic')].map((p) => {
          const t = p.textContent || '';
          const u = (t.match(URDU) || []).length;
          const a = (t.match(ARAB) || []).length;
          return {
            marked: p.classList.contains('arabic') ? 'ar' : 'ur',
            lang: p.getAttribute('lang'),
            /* Silent either way — a line of ا, د and و belongs to both —
               so the record's own hint is the only answer and nothing can
               be asserted about it. */
            words: u > a ? 'ur' : a > u ? 'ar' : '',
            text: t.slice(0, 40)
          };
        });
      });
      await context.close();
      for (const block of found) {
        if (!block.words) continue;
        counted += 1;
        if (block.marked !== block.words || block.lang !== block.words) {
          wrong.push(path + ' ' + JSON.stringify(block));
        }
      }
    }
    /* Count what was matched: with the fault restored this group still
       reads the same blocks, so a count that collapsed would mean the
       selector had stopped finding them rather than that they were right. */
    t('there are prose blocks in both scripts to measure', counted >= 25, 'counted ' + counted);
    t('no passage is marked as the script it is not written in',
      wrong.length === 0, wrong.slice(0, 4).join('\n      '));

    /* The mirror, and it had to be written because the group above reads
       `p.urdu, p.arabic` — a guard that inspects only what is marked
       cannot see what is not, which is this file's own lesson and was
       exactly the hole. `proseMarkup` wrote `dir="ltr"` on an English
       paragraph and NO `lang`, so on an Urdu record every English
       description and background inherited `lang="ur"` from the page and
       announced itself to a screen reader as Urdu. Found on the Halloween
       pamphlet, whose three sheets are English end to end.

       What is asserted is the rule the function itself follows: a
       paragraph that declares its direction declares its language. Both
       are written in the same breath, so neither may be left out. */
    let ltr = 0;
    const silent = [];
    for (const path of PAGES) {
      const { context, page } = await open(1440, path);
      await page.evaluate(() => {
        document.querySelectorAll('.work').forEach((w) => { w.open = true; });
      });
      const found = await page.evaluate(() =>
        [...document.querySelectorAll('p[dir="ltr"]')].map((p) => ({
          lang: p.getAttribute('lang'),
          text: (p.textContent || '').slice(0, 40)
        })));
      await context.close();
      for (const block of found) {
        ltr += 1;
        if (!block.lang) silent.push(path + ' ' + JSON.stringify(block));
      }
    }
    t('there are left-reading prose blocks to measure', ltr >= 20, 'counted ' + ltr);
    t('every one of them says which language it is in',
      silent.length === 0, silent.slice(0, 4).join('\n      '));
  }

  /* ---- the background to the question ---------------------------------

     A fatwa answers something, and the thing it answers is often a
     situation rather than a sentence. There was nowhere for that: a
     description is one line for somebody who has *not* opened the piece,
     and a work has no writing of its own the way a post does, because a
     work's words live in its PDF. `background` / `backgroundUr` is the
     field, several paragraphs, the shape `about.bio.prose` already uses.

     What is measured here is the register — that it reads as prose rather
     than as more caption, and that its Urdu heading is set in the face
     this site keeps for an Urdu heading. Aslam and Mehr are self-hosted,
     so the browser really draws them in this suite and CDP will say which
     one did: the same reason the ayn patch can be asserted at all. */
  group('the background reads as prose, in the right faces');
  {
    const { context, page } = await open(1280, '/works/vegetarianism-and-veganism-urdu.html');
    const sizes = await page.evaluate(() => {
      const px = (s) => {
        const el = document.querySelector(s);
        return el ? parseFloat(getComputedStyle(el).fontSize) : null;
      };
      /* How dark the ink is, 0 for black and 1 for white. The register is
         carried by colour here and not by size — on an Urdu page the
         description is already at the body's 21px — so this is the
         quantity that actually separates the two. */
      const ink = (s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const m = getComputedStyle(el).color.match(/\d+(\.\d+)?/g);
        if (!m) return null;
        const [r, g, b] = m.slice(0, 3).map(Number);
        return +((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255).toFixed(3);
      };
      return {
        paras: document.querySelectorAll('.work-background-text').length,
        text: px('.work-background-text'),
        heading: px('.work-background-heading'),
        description: px('.work-page-description'),
        title: px('.work-hero h1'),
        textInk: ink('.work-background-text'),
        descriptionInk: ink('.work-page-description'),
        /* The buttons must still come after it: the author asked for the
           background above them, so this is what says the order is the one
           he asked for rather than whichever way the builder happened to
           emit the two. */
        bgTop: Math.round(document.querySelector('.work-background').getBoundingClientRect().top),
        filesTop: Math.round(document.getElementById('work-page-files').getBoundingClientRect().top)
      };
    });
    t('the background is on the page, every paragraph of it',
      sizes.paras === 3, JSON.stringify(sizes));
    /* It is prose, not another caption — and the first version of this
       asserted the wrong quantity. It said the background must be *larger*
       than the description, which is false about what was built: on an
       Urdu page the description is already 21px, the body size, so both
       are 21 and the assertion failed on a page that reads correctly.
       What separates them is the ink. The description is deliberately
       muted; a background in the same grey would read as a second
       description and nobody would get past it. */
    t('it is set in darker ink than the description it follows',
      sizes.textInk !== null && sizes.textInk < sizes.descriptionInk - 0.03,
      JSON.stringify(sizes));
    t('…and never smaller than it', sizes.text >= sizes.description, JSON.stringify(sizes));
    t('…and still under the title above it', sizes.heading < sizes.title, JSON.stringify(sizes));
    t('the buttons come after it, as asked', sizes.bgTop < sizes.filesTop,
      JSON.stringify({ bgTop: sizes.bgTop, filesTop: sizes.filesTop }));

    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const faces = async (selector) => {
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      if (!nodeId) return null;
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.map((f) => f.familyName);
    };
    const headingFace = await faces('.work-background-heading.urdu');
    const textFace = await faces('.work-background-text.urdu');
    /* Aslam over Mehr is the whole point of there being two Urdu faces
       here: Nastaliq has no bold cut of its own, so a heading is told from
       the body under it by being a bold Naskh rather than by being bigger.
       Naming only the size would pass with both set in Mehr. */
    t('the Urdu heading is drawn by the heading face',
      !!headingFace && headingFace.includes('Aslam'), JSON.stringify(headingFace));
    t('…and the prose under it by the body face',
      !!textFace && textFace.some((f) => URDU_BODY_FACES.includes(f)),
      JSON.stringify(textFace));

    /* The rule for the half in the other script has no page to stand on:
       each record carries a background in its own language only, so an
       English one inside a right-reading hero is a combination the site
       has never written. It is the combination the rule is *for*, which
       is exactly how a rule rots — so the block is put there and measured,
       which is cheaper than inventing a record to hold it.

       It shipped capped at `min(62ch, 100%)`, copied from
       `.work-page-description` beside it, where it caps a single line.
       Measured here: 731px as it stands, **507px** with the cap put back,
       against the same right edge — so the placement was never the
       problem, only the measure. 43em is the 70-character column; 507 is
       the cramped one the whole `ch`-to-`em` migration removed. */
    const placed = await page.evaluate(() => {
      const section = document.querySelector('.work-background');
      const p = document.createElement('p');
      p.className = 'work-background-text';
      p.setAttribute('dir', 'ltr');
      p.textContent = 'Vegetarianism, and veganism in particular, is spreading among ' +
        'some young Muslims educated in Western schools and colleges.';
      section.appendChild(p);
      const base = document.querySelector('.work-background-text');
      const probe = p.getBoundingClientRect();
      const own = base.getBoundingClientRect();
      p.remove();
      return { width: Math.round(probe.width), rightEdge: Math.round(probe.right),
               siblingRight: Math.round(own.right) };
    });
    t('an English background in a right-reading hero keeps the prose measure',
      placed.width > 600, JSON.stringify(placed));
    t('…and still ends where the rest of the page ends',
      Math.abs(placed.rightEdge - placed.siblingRight) <= 2, JSON.stringify(placed));
    await context.close();
  }

  /* A record can be named in two languages at once, which the standfirst
     could not express: it takes the *piece's* script by design, so the
     four-cases chart — three English sheets and three Urdu — could say
     one or the other and not both. */
  group('a record can carry a standfirst in each language');
  {
    const { context, page } = await open(390, '/works/vegetarianism-infographic.html');
    const seen = await page.evaluate(() => {
      const subs = [...document.querySelectorAll('.record-subtitle')];
      return subs.map((p) => ({
        lang: p.getAttribute('lang'),
        dir: p.getAttribute('dir'),
        urdu: p.classList.contains('urdu'),
        /* Urdu in a left-reading column needs align-left, and a block that
           can wrap needs own-edge beside it — the rule this file has
           broken eight times. */
        left: p.classList.contains('align-left'),
        ownEdge: p.classList.contains('own-edge'),
        text: p.textContent.trim(),
        start: Math.round(p.getBoundingClientRect().left)
      }));
    });
    t('both standfirsts are written', seen.length === 2, JSON.stringify(seen));
    t('one is English and one is Urdu',
      seen.some((s) => s.lang === 'en' && !s.urdu) && seen.some((s) => s.lang === 'ur' && s.urdu),
      JSON.stringify(seen));
    t('the Urdu one is not sent to the far edge of a left-reading page',
      seen.filter((s) => s.urdu).every((s) => s.left && s.ownEdge), JSON.stringify(seen));
    /* Measured rather than inferred, and the two are not interchangeable —
       which was learned by taking both classes off and watching only the
       assertion above go red. `ایک نظر میں` is eleven characters and fits
       one line, and this file already records that a one-line Urdu block
       renders identically with and without `align-left`. So the
       measurement cannot fail on *this* string however wrong the classes
       are; it is here for the day a standfirst is long enough to wrap,
       which is exactly when the classes start doing work. Neither covers
       the other, so neither comes out. */
    t('…and begins where the English one begins',
      seen.length === 2 && Math.abs(seen[0].start - seen[1].start) <= 2, JSON.stringify(seen));
    await context.close();
  }

  group('a footnote is quieter than the prose it annotates');
  {
    const PAGES = ['/posts/log-barabar-kyun-nahin.html',
                   '/posts/wisdom-behind-our-differences.html',
                   '/posts/reservations-shariah-screening-stocks.html',
                   '/posts/kitabein-mashin-ki-khurak.html',
                   /* Six Arabic references apiece, the most any page here
                      carries, and on the English one they sit inside a
                      Latin container. */
                   '/posts/the-strong-and-the-trustworthy.html',
                   '/posts/qawi-aur-ameen.html'];
    let seen = 0;
    const louder = [];
    const context = await browser.newContext({ viewport: { width: 390, height: 1000 } });
    await context.route('https://fonts.g**', (r) => r.abort());
    const page = await context.newPage();
    page.on('pageerror', (e) => threw.push('390px: ' + e.message));
    for (const path of PAGES) {
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      const rows = await page.evaluate(() => {
        const body = document.querySelector('.post-body');
        if (!body) return [];
        const base = parseFloat(getComputedStyle(body).fontSize);
        return [...document.querySelectorAll('.footnote')].map((f) => ({
          cls: String(f.className),
          size: Math.round(parseFloat(getComputedStyle(f).fontSize) * 100) / 100,
          body: base,
          text: (f.textContent || '').trim().slice(0, 26)
        }));
      });
      seen += rows.length;
      rows.filter((r) => r.size >= r.body).forEach((r) => louder.push({ path, ...r }));
    }
    await context.close();
    /* Three today: the Arabic reference on the Urdu post, and the English
       line with the Arabic one beneath it on its twin. The other two
       pages carry none — a floor, not a count, so writing a piece without
       a footnote does not turn this red. */
    t(`there are footnotes to measure — ${seen} of them`, seen >= 3, String(seen));
    t('every one is set smaller than the prose it annotates',
      louder.length === 0, JSON.stringify(louder.slice(0, 6), null, 1));
  }

  /* ---- the two landing pages ----

     They are the site's only navigational surfaces other than the
     homepage, and the three things that would quietly break them are all
     invisible in the source: a header that clips on a phone, a link the
     homepage stopped writing, and an address that goes through the old
     redirect. */
  /* ---- a ruling in two languages ----

     `alsoIn` had paired posts for months and could not pair a fatwa:
     `twinOf` would only resolve a target carrying a `page`, which a post
     and an app have and a work does not, and `buildWork` wrote no
     cross-language line at all. The vegetarianism ruling is two pages
     now, so this is the first pair that is not two posts.

     It clicks rather than reading the href, because the href is exactly
     what was wrong before — a bare filename that resolved only while
     both ends sat in one folder, and `undefined` the moment one did
     not. A string assertion would have passed on that. */
  group('a ruling in two languages can be crossed, both ways');
  {
    const PAIR = [
      ['/works/vegetarianism-and-veganism.html', '/works/vegetarianism-and-veganism-urdu.html', 'اردو میں پڑھیے'],
      ['/works/vegetarianism-and-veganism-urdu.html', '/works/vegetarianism-and-veganism.html', 'Read this in English']
    ];
    for (const [from, to, words] of PAIR) {
      const { context, page } = await open(1280, from);
      const link = await page.$('.work-alt a');
      t(from + ' offers the way across', !!link, 'no .work-alt a');
      if (link) {
        const said = (await link.textContent()).trim();
        t('  …in the language it goes to, not the one being read',
          said === words, said);
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
          link.click()
        ]);
        t('  …and clicking it lands on ' + to,
          new URL(page.url()).pathname === to, new URL(page.url()).pathname);
      }
      await context.close();
    }
    /* Both halves name each other, and a crawler is told it is one
       ruling rather than two unrelated pages. */
    for (const p of [PAIR[0][0], PAIR[0][1]]) {
      const html = await readFile(join(ROOT, p.replace(/^\//, '')), 'utf8');
      const tags = [...html.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]).sort();
      t(p + ' declares both languages and a default',
        tags.join(',') === 'en,ur,x-default', tags.join(','));
      /* The href the browser follows, not the one the id implies: this
         is the shape that was silently `undefined` for a work. */
      t('  …with the alternate pointing at a file that exists',
        [...html.matchAll(/hreflang="(?:en|ur)" href="([^"]+)"/g)]
          .every((m) => existsSync(join(ROOT, m[1].replace(/^https?:\/\/[^/]+\//, '')))),
        [...html.matchAll(/hreflang="(?:en|ur)" href="([^"]+)"/g)].map((m) => m[1]).join(' '));
    }

    /* `x-default` answers one question — where a reader whose language is
       neither should land — so the two halves have to give the SAME
       answer. Both named themselves for as long as pairing has existed,
       which is two pages each claiming to be the one fallback. Every
       pair in the library is checked, not just this one: the fault was
       never about fatāwā, it was in the helper both builders call. */
    {
      const pairs = new Map();
      for (const r of library.all()) {
        if (!r.alsoIn || pairs.has(r.alsoIn)) continue;
        pairs.set(r.id, r.alsoIn);
      }
      t(`every pair in the library is checked — ${pairs.size} of them`,
        pairs.size >= 5, String(pairs.size));
      for (const [a, b] of pairs) {
        const ra = library.record(a), rb = library.record(b);
        const read = (r) => readFileSync(
          join(ROOT, r.page || 'works/' + r.id + '.html'), 'utf8');
        const xd = (html) => (/hreflang="x-default" href="([^"]+)"/.exec(html) || [])[1];
        const one = xd(read(ra)), two = xd(read(rb));
        t(`  ${a} and ${b} name one fallback between them`,
          !!one && one === two, `${one}  vs  ${two}`);
        /* And it is the English half — the author's call, because a
           reader with neither language is likelier to cope with it. */
        const english = [ra, rb].find((r) => (r.language || 'en') === 'en');
        if (english) {
          t('    …and it is the English one',
            !!one && one.endsWith(english.page || 'works/' + english.id + '.html'),
            `${one} should end with ${english.page || 'works/' + english.id + '.html'}`);
        }
      }
    }
  }

  group('the two landing pages');
  {
    /* The header on a generated page carries four links and has no
       category strip under it to repeat any of them. Four need 207px
       beside a 141px wordmark: measured, that fits from 390px up and
       clips by 56px at 320, which is why two of them stand down below
       390. What must never happen at any width is the header clipping —
       a link half off the edge of the screen is not a link. */
    for (const width of [320, 360, 375, 390, 414, 1280]) {
      for (const path of ['/fatawa/index.html', '/posts/choice-of-words.html']) {
        const { context, page } = await open(width, path);
        const nav = await page.evaluate(() => {
          const n = document.querySelector('.header-nav');
          const all = [...n.querySelectorAll('a')];
          const shown = all.filter((a) => a.getBoundingClientRect().width > 0)
            .map((a) => a.textContent.trim());
          return { over: Math.round(n.scrollWidth - n.clientWidth), shown,
            here: (all.find((a) => a.getAttribute('aria-current')) || {}).textContent };
        });
        const where = path.split('/')[1];
        t('the header does not clip at ' + width + 'px on /' + where + '/', nav.over <= 0,
          'overflows by ' + nav.over + 'px, showing ' + nav.shown.join(', '));
        /* Whatever else is dropped, the two that are pages of their own
           stay REACHABLE: nothing else on the site links to them.

           Reachable, not shown, and the difference is the whole of what
           this assertion learned. It used to read "still offers Author
           and Fatāwā", which is the same thing on every page except the
           two where one of them IS the page — and there the link went
           nowhere while a useful one stood down for it. Standing in a
           room is not the same as having no way into it.

           Named from content.js, not from a second copy in pageNav —
           which is how this link read "Fatāwā" on the homepage and
           "Fatawa" here for as long as both existed. Matched on the
           stem, so the guard is about the link, not its spelling. */
        const reaches = (name, test) =>
          nav.shown.some(test) || (nav.here && test(nav.here.trim()));
        t('  …and Author and Fatāwā are each reachable or underfoot at ' + width + 'px on /' + where + '/',
          reaches('Author', (x) => x === 'Author') && reaches('Fatawa', (x) => /^Fat[aā]w/.test(x)),
          'showing ' + nav.shown.join(', ') + (nav.here ? '; standing on ' + nav.here.trim() : ''));
        await context.close();
      }
    }

    /* A page in the sitemap that nothing links to is an orphan, and both
       of these were built to be arrived at. The homepage is the only
       place a reader stands, so the homepage has to carry both links —
       and index.html is generated, so a builder that stopped writing one
       would take it away silently. */
    {
      const { context, page } = await open(1280);
      const links = await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
      t('the homepage links to the fatawa page', links.includes('fatawa/index.html'),
        'no link to it — it is in the sitemap and reachable from nowhere');
      t('the homepage links to the author page', links.includes('author/index.html'),
        'no link to it — it is in the sitemap and reachable from nowhere');
      await context.close();
    }

    /* Every fatwa on the homepage used to be linked as
       work.html?work=<id> — the redirect kept for addresses already
       shared — while every work beside it went straight to its own page.
       The same address was handed to a crawler as the canonical one for
       all twenty-four records, each of which redirects to a page whose
       own canonical tag says something else. Both are fixed; this is
       what says so. Asserted against the filesystem, because a href that
       resolves is not the same as a href that is the right one. */
    {
      const { context, page } = await open(1280);
      const found = await page.evaluate(() => ({
        cards: [...document.querySelectorAll('.ruling')].map((a) => a.getAttribute('href')),
        parts: (JSON.parse([...document.querySelectorAll('script[type="application/ld+json"]')]
          .map((s) => s.textContent)
          .find((text) => text.includes('CollectionPage'))).hasPart || []).map((p) => p.url)
      }));
      const redirects = found.cards.concat(found.parts).filter((u) => /work\.html\?/.test(u));
      t('there were fatawa and records to check',
        found.cards.length === library.rulings && found.parts.length === library.records,
        found.cards.length + ' cards, ' + found.parts.length + ' records');
      t('no fatwa is linked through the old redirect', redirects.length === 0,
        redirects.slice(0, 3).join(' | '));
      const missing = found.cards
        .filter((href) => !existsSync(join(ROOT, href.replace(/^\//, ''))));
      t('  …and every one of them points at a page that exists',
        missing.length === 0, missing.join(' | '));
      await context.close();
    }

    /* The same again on the fatawa page itself, whose six cards are
       generated by a different function from the homepage's six. */
    {
      const { context, page } = await open(1280, '/fatawa/index.html');
      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('.ruling')].map((a) => a.getAttribute('href')));
      t('the fatawa page carries every ruling', hrefs.length === library.rulings,
        hrefs.length + ' cards against ' + library.rulings + ' in content.js');
      const bad = hrefs.filter((h) => !existsSync(join(ROOT, h.replace(/^\.\.\//, ''))));
      t('  …each pointing at the ruling’s own page', bad.length === 0, bad.join(' | '));
      await context.close();
    }
  }

  /* ---- what a finger actually lands on ----

     Measured by tapping, not by reading a box. Three of these carry an
     invisible pad — an `::after` stretched past the text — so the box a
     bounding rect reports is nothing like the area that answers a tap.
     The first version of this measurement read the box, called four
     healthy controls broken, and missed the one that really was: the
     header links, whose pad is CLIPPED because `overflow-x: auto` on
     their container makes `overflow-y` auto as well. 46px at 620, 29 at
     390, and nothing in the source says so. */
  group('a tap lands on the thing it looks like');
  {
    const FLOOR = 44;
    const WANTED = ['.header-nav a', '.category-nav a', '.search-box input',
                    '.text-link', '.button'];
    for (const width of [390, 620]) {
      const { context, page } = await open(width);
      const found = await page.evaluate((WANTED) => {
        /* scroll-behavior is smooth here, so scrollIntoView does not
           finish before the next line reads the rect. */
        document.documentElement.style.scrollBehavior = 'auto';
        const hit = (el) => {
          el.scrollIntoView({ block: 'center', inline: 'center' });
          const r = el.getBoundingClientRect();
          const x = Math.round(r.left + r.width / 2);
          const cy = Math.round(r.top + r.height / 2);
          /* Off the edge of the window, or scrolled out of a rail that
             does not scroll far enough — nothing to probe, not a fault. */
          if (x < 1 || x > innerWidth - 2 || cy < 1 || cy > innerHeight - 2) return null;
          const owns = (n) => n && (n === el || el.contains(n));
          if (!owns(document.elementFromPoint(x, cy))) return null;
          let up = cy, down = cy;
          while (up > 0 && owns(document.elementFromPoint(x, up - 1))) up--;
          while (down < innerHeight - 1 && owns(document.elementFromPoint(x, down + 1))) down++;
          return down - up + 1;
        };
        const out = {};
        for (const sel of WANTED) {
          const hs = [...document.querySelectorAll(sel)]
            .filter((e) => e.getBoundingClientRect().width > 0)
            .map(hit).filter((h) => h !== null);
          if (hs.length) out[sel] = { n: hs.length, min: Math.min(...hs) };
        }
        return out;
      }, WANTED);
      const names = Object.keys(found);
      t('there were controls to probe at ' + width + 'px', names.length >= 4,
        'only found ' + names.join(', '));
      const short = names.filter((k) => found[k].min < FLOOR);
      t('  …and every one answers a tap ' + FLOOR + 'px tall at ' + width + 'px',
        short.length === 0,
        short.map((k) => k + ' ' + found[k].min + 'px').join(' | '));
      await context.close();
    }
  }

  /* ---- a jump to a section can be seen ----

     Two bars are sticky — the header and the category strip — and
     `scroll-padding-top` is a number typed in by hand that has to clear
     both. It did not: 128 against a 142px stack on a desktop, 116
     against 148 between 480 and 620 where the wordmark wraps and the
     header grows. So every deep link, and every tap on a category pill,
     put the heading it aimed at *underneath* the strip. Nothing about
     the source says the two are related, which is why this is measured
     on the rendered page at the widths where the stack changes height. */
  group('a jump to a section lands where it can be read');
  for (const width of [390, 480, 620, 768, 1024, 1440]) {
    const { context, page } = await open(width);
    const m = await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      const stack = Math.round(
        document.querySelector('.site-header').getBoundingClientRect().height +
        document.querySelector('.category-bar').getBoundingClientRect().height);
      location.hash = '';
      location.hash = '#rulings';
      return { stack, top: Math.round(document.getElementById('rulings').getBoundingClientRect().top) };
    });
    t('at ' + width + 'px the section clears the two sticky bars', m.top >= m.stack,
      'section top ' + m.top + 'px, bars ' + m.stack + 'px — hidden by ' + (m.stack - m.top) + 'px');
    await context.close();
  }

  /* ---- the way onward ---- */
  group('a record page offers somewhere to go next');
  {
    const PAGES = ['/works/nfts.html', '/works/otherthan-falaq-nas-dam.html',
                   '/posts/qawi-aur-ameen.html'];
    for (const path of PAGES) {
      const { context, page } = await open(390, path);
      const m = await page.evaluate(() => {
        const box = document.querySelector('.more-like');
        if (!box) return { none: true };
        const rows = [...box.querySelectorAll('li a')];
        /* A Range, not the element: getClientRects on a block returns one
           rect for the whole box, which is how an earlier check of this
           kind skipped every element it was written for. */
        const ragged = [];
        box.querySelectorAll('.record-title').forEach((e) => {
          const rng = document.createRange();
          rng.selectNodeContents(e);
          const rects = [...rng.getClientRects()].filter((r) => r.width > 1);
          if (rects.length < 2) return;
          const rtl = getComputedStyle(e).direction === 'rtl';
          const starts = rects.slice(0, -1).map((r) => Math.round(rtl ? r.right : r.left));
          if (new Set(starts).size > 1) ragged.push(e.textContent.trim().slice(0, 20) + ' [' + starts + ']');
        });
        return {
          rows: rows.map((a) => ({ href: a.getAttribute('href'), h: Math.round(a.getBoundingClientRect().height) })),
          dir: getComputedStyle(box).direction,
          /* Where the arrow LANDS, not where it sits in the markup.
             Asserting the text ended in → could not fail: textContent is
             source order, and direction changes only what is painted. A
             restored fault sailed past it. */
          arrow: (function () {
            const link = box.querySelector('.text-link');
            const mark = link.querySelector('span[aria-hidden]');
            if (!mark) return null;
            const l = link.getBoundingClientRect(), m = mark.getBoundingClientRect();
            return { past: Math.round(m.left - l.left), half: Math.round(l.width / 2) };
          })(),
          ragged
        };
      });
      t(path + ' offers more in its category', !m.none && m.rows.length > 0,
        'no .more-like block — the page is a dead end');
      if (m.none) { await context.close(); continue; }
      const missing = m.rows.filter((r) => !existsSync(join(ROOT, r.href.replace(/^\.\.\//, ''))));
      t('  …every one pointing at a page that exists', missing.length === 0,
        missing.map((r) => r.href).join(' | '));
      t('  …each a row a finger can land on', m.rows.every((r) => r.h >= 44),
        m.rows.map((r) => r.h).join(', '));
      /* The block is the site's own English words about the library, so
         it is set in Latin whatever the piece is — exactly the decision
         .record-meta already makes. Inheriting the page flipped an
         English heading flush right and mirrored the arrow to the front
         of the phrase it was meant to lead away from. */
      t('  …set in Latin whatever the piece is', m.dir === 'ltr', m.dir);
      t('  …with the arrow drawn after the words, not before',
        m.arrow && m.arrow.past > m.arrow.half,
        'arrow starts ' + (m.arrow && m.arrow.past) + 'px into a ' +
        (m.arrow && m.arrow.half * 2) + 'px link — it is in front of the phrase');
      t('  …and a title that wraps still starts on one edge',
        m.ragged.length === 0, m.ragged.join(' | '));
      await context.close();
    }
    /* One app, alone in its category. An empty "More in …" heading is
       worse than no heading, so the block is not written at all. */
    const { context, page } = await open(390, '/apps/zakat-calculator.html');
    const alone = await page.evaluate(() => !document.querySelector('.more-like'));
    t('a record alone in its category writes no empty block', alone,
      'the app page wrote a More-in block with nothing to put in it');
    await context.close();
  }

  /* ---- what a file button says it will do ---- */
  group('a file button says whether it opens or saves');
  {
    const { context, page } = await open(1280, '/works/commodity-exchange.html');
    const m = await page.evaluate(() => {
      /* The first link in each file-item is the one that opens; the
         second saves. Not `.document-link` — a work page asks fileLinks
         for the class `button` instead, so that selector found nothing
         and the two assertions under it passed over an empty list. The
         count above is the only reason that showed. */
      const open = [...document.querySelectorAll('#work-page-files .file-item')]
        .map((item) => item.querySelector('a'))
        .filter(Boolean);
      return open.map((a) => ({
        text: a.textContent.trim().replace(/\s+/g, ' '),
        name: (a.getAttribute('aria-label') || a.textContent).trim().replace(/\s+/g, ' '),
        blank: a.getAttribute('target'),
        downloads: a.hasAttribute('download')
      }));
    });
    t('the work has file buttons to read', m.length === 2, m.length + ' found');
    /* It has always opened in the browser and the one beside it has
       always saved. Nothing said so, and "Urdu PDF" next to "Download"
       reads as a name beside an action rather than two different
       offers. */
    t('  …the reading one says it reads, and online',
      m.every((f) => /^Read .* online$/.test(f.text)), m.map((f) => f.text).join(' | '));
    /* …and in the SAME tab. It used to open a new one, and on a phone
       that left the reader in a PDF with no way back but hunting for the
       old tab; the browser's own Back is the way back now. A file of this
       site never carries target="_blank" (an offsite link still may). */
    t('  …and opens in the browser rather than saving, in the same tab',
      m.every((f) => f.blank === null && !f.downloads), JSON.stringify(m));
    await context.close();
  }

  /* ---- a file row stays inside the card it is drawn in ----

     Reported from a phone, with a screenshot: on the study-material row
     the word **Download** sat outside the cream panel altogether,
     against the right-hand edge of the screen. `.work-files` was
     `grid-template-columns: max-content max-content`, which says neither
     column may shrink — so a label too long for the row does not wrap,
     it pushes its Download out of the card.

     The labels got longer because this suite's own group above asked
     them to: "Read Slides — colour print online" where it used to say
     "Slides — colour print". That group measured the WORDS and nothing
     measured the ROW, so the change passed in full while making four
     rows overflow at 390px and twelve at 360 — the worst by 80px.

     Two reasons nothing caught it, and both are worth keeping:

     - *nothing pushes the page sideways* measures the DOCUMENT's scroll
       width. The overflow here is inside a card and did not widen the
       page, so that guard was green while the thing it is named for was
       plainly visible on the author's screen.
     - every row in the library is a shut `<details>`. A guard that does
       not open them is measuring nothing at all — the same lesson as
       `(none)` from `getPlatformFontsForNode` meaning *hidden*, not
       *fallback*.

     So this opens every row and measures every file link in the library
     against the card that holds it, at the narrow widths where a label
     runs out of room. The count is asserted beside it, because a
     selector that matched nothing would otherwise pass this twice
     over. */
  group('a file row stays inside the card it is drawn in');
  for (const width of [320, 360, 390, 480]) {
    const { context, page } = await open(width);
    const out = await page.evaluate(() => {
      document.querySelectorAll('.work').forEach((d) => { d.open = true; });
      const bad = [];
      let n = 0;
      const vw = document.documentElement.clientWidth;
      for (const a of document.querySelectorAll('.file-download, .document-link')) {
        /* `.work-detail` is the opened row's own box — the cream panel a
           reader sees the link sitting inside. The viewport is checked
           as well, since the card itself could be pushed.

           Written as `.work-body` first, which is not a class this site
           has: the count assertion below went red with 0 and said so,
           while the overflow assertion beside it passed over the empty
           list exactly as this file warns. Count what you matched. */
        const host = a.closest('.work-detail');
        if (!host) continue;
        n++;
        const pr = host.getBoundingClientRect();
        const r = a.getBoundingClientRect();
        const over = Math.max(r.right - pr.right, pr.left - r.left, r.right - vw, -r.left);
        if (over > 1) bad.push(Math.round(over) + 'px past: ' +
          a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30));
      }
      return { n, bad };
    });
    t(`${width}px: ${out.n} file links in the open library`,
      out.n > 30, JSON.stringify(out.n));
    t(`  …and none of them escapes its card`,
      out.bad.length === 0, out.bad.slice(0, 4).join(' | '));
    await context.close();
  }

  /* ---- the shelf says it is a shelf ----

     Two reports, months apart, that are the same report. First the strip
     drifted for ever and could not be steered; then it could be steered
     and did not move at all, and read as a static row with no sign there
     were more. A shelf of recent things has to say it is a shelf, and a
     row says that by moving and by showing the next thing along. */
  /* ---- a shelf that walks while nobody watches ----

     `autoAdvance` paused on `document.hidden` — the tab in the
     background — and had nothing to say about the strip simply being
     scrolled past. Measured on the homepage at 390px: a reader who goes
     down to the library and reads for twenty-five seconds comes back to
     a strip that has walked to **1354 of 1792**, with the newest card no
     longer at the left edge. A shelf called *Recently added and updated*
     showing its fifth item to somebody who has just arrived at it has
     spent its motion to say the wrong thing.

     It pauses rather than rewinds, deliberately: coming back to find it
     reset would undo the reader's own position, which is the carousel
     steering them.

     This is the one place an `IntersectionObserver` is allowed here,
     because nothing depends on it — it can only ever take motion away.
     The three cases are asserted in their own group above and still
     hold. */
  group('the strip holds still while it is off screen');
  {
    const { context, page } = await open(390);
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    /* In view first: at 390px the strip is far below the fold on load,
       which is now a state it deliberately holds still in. */
    await page.evaluate(() => {
      document.getElementById('recent').scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(250);
    /* It has to be moving before standing still means anything — the
       assertion below would pass on a strip whose timer never started. */
    const moved = await page.evaluate(() => new Promise((done) => {
      const track = document.getElementById('recent-track');
      const from = track.scrollLeft;
      setTimeout(() => done(Math.round(track.scrollLeft - from)), 6000);
    }));
    t(`the strip advances on its own while it is in view (${moved}px)`,
      moved > 0, String(moved));

    /* To the end of the page, not a computed offset: the library and the
       footer are below the strip, so this is certainly behind the reader,
       and an arithmetic target can clamp against the document's end and
       quietly leave the strip on screen — which it did. */
    const parked = await page.evaluate(async () => {
      const strip = document.getElementById('recent');
      window.scrollTo(0, document.documentElement.scrollHeight);
      /* Wait for the scroll to have actually landed rather than for
         200ms, which was usually enough — and was seen, once, not to
         be, reporting the strip still on screen on a page that had
         simply not finished scrolling. A sleep that is usually long
         enough is a flake with a timer on it. */
      let last = -1;
      for (let i = 0; i < 60 && Math.round(window.scrollY) !== last; i += 1) {
        last = Math.round(window.scrollY);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      const track = document.getElementById('recent-track');
      const r = strip.getBoundingClientRect();
      return { offscreen: r.bottom < 0 || r.top > window.innerHeight,
        left: Math.round(track.scrollLeft), y: Math.round(window.scrollY) };
    });
    t('…and the reader scrolls past it', parked.offscreen, JSON.stringify(parked));
    const after = await page.evaluate((was) => new Promise((done) => {
      setTimeout(() => done(Math.round(
        document.getElementById('recent-track').scrollLeft - was)), 12000);
    }), parked.left);
    t(`…after which it moves ${after}px in twelve seconds, not a card`,
      after === 0, String(after));
    await context.close();
  }

  group('the recent strip says there is more');
  {
    /* The peek. It used to be whatever was left over after the cards —
       measured, 42px at 1280 with a 44px arrow sitting on top of it,
       which is as good as nothing. It is derived from the card width
       now, so it is the same at every width. */
    for (const width of [390, 768, 1280, 1920]) {
      const { context, page } = await open(width);
      await stopAuto(page);
      const m = await page.evaluate(() => {
        const track = document.getElementById('recent-track');
        const port = track.getBoundingClientRect();
        let peek = 0;
        [...document.querySelectorAll('.recent-card')].forEach((c) => {
          const r = c.getBoundingClientRect();
          if (r.right > port.right + 1 && r.left < port.right) {
            peek = Math.max(peek, Math.round(port.right - r.left));
          }
        });
        const fade = getComputedStyle(document.getElementById('recent-rail'), '::after');
        return { peek, fade: Math.round(parseFloat(fade.width)), shown: fade.opacity };
      });
      t('at ' + width + 'px the next card shows past the edge', m.peek >= 60,
        'only ' + m.peek + 'px of it');
      /* And is not painted out by the thing that is meant to soften it.
         The fade was written for the conveyor, where a card was supposed
         to dissolve; on a carousel it was erasing the only hint there
         was. */
      t('  …and is not swallowed by the fade over it', m.fade < m.peek,
        m.fade + 'px of gradient over ' + m.peek + 'px of card');
      await context.close();
    }

    /* It moves again — and this time the controls survive it, which is
       the whole difference from the conveyor. That animated a transform
       on a cloned track, so the arrows had to be removed; this scrolls
       the real track by the same step the buttons use. */
    {
      const { context, page } = await open(390);
      /* Bring it into view first. This guard used to measure at scroll 0,
         where at 390px the strip sits far below the fold — and it passed,
         because the strip advanced wherever it was. It does not any more:
         off the screen is now the same as off the tab. The assertion was
         right about what it wanted and wrong about where to stand. */
      await page.evaluate(() => {
        document.getElementById('recent').scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(250);
      const ran = await page.evaluate(async () => {
        const track = document.getElementById('recent-track');
        const bar = document.getElementById('recent-rail');
        const first = track.scrollLeft;
        await new Promise((r) => setTimeout(r, 5200));
        const moved = track.scrollLeft;
        /* Taking hold of it stops it — for good, not until the next tick. */
        document.getElementById('recent').dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true }));
        const held = track.scrollLeft;
        await new Promise((r) => setTimeout(r, 5200));
        return {
          marked: bar.getAttribute('data-moving'),
          advanced: Math.round(moved - first),
          afterHold: Math.round(track.scrollLeft - held),
          stillMarked: bar.getAttribute('data-moving'),
          arrowsAlive: [...document.querySelectorAll('.recent-rail .category-arrow')]
            .filter((a) => getComputedStyle(a).display !== 'none').length,
          dots: document.querySelectorAll('.rail-dot').length
        };
      });
      t('the strip moves on its own again', ran.advanced > 100, JSON.stringify(ran));
      /* The conveyor took these away. Nothing here does. */
      t('  …without taking the controls away',
        ran.arrowsAlive > 0 && ran.dots > 0, JSON.stringify(ran));
      t('  …and stops for good the moment a reader takes hold',
        ran.afterHold === 0 && ran.stillMarked === null, JSON.stringify(ran));
      await context.close();
    }

    /* Motion written in JavaScript is still motion, and the stylesheet's
       reduced-motion block cannot reach a timer. */
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      const still = await page.evaluate(async () => {
        const track = document.getElementById('recent-track');
        const first = track.scrollLeft;
        await new Promise((r) => setTimeout(r, 5200));
        return { moved: Math.round(track.scrollLeft - first),
                 marked: document.getElementById('recent-rail').getAttribute('data-moving') };
      });
      t('  …and never starts at all for a reader who asked for less motion',
        still.moved === 0 && still.marked === null, JSON.stringify(still));
      await context.close();
    }
  }

  /* ---- what a record's page offers, and offers once ---- */
  group('a record page offers each file once');
  {
    /* The fatwa on vegetarianism carries two PDFs and six infographics;
       halloween carries three infographics and nothing else; nfts carries
       no file at all. Between them they cover every branch of how files
       reach a page — buttons, pictures, and neither. */
    /* Counted off content.js, not typed in: a second PDF on the fatwa took
       the expected number from 2 to 4 the moment the English one arrived,
       and a number typed here would have gone red for being out of date
       rather than for a fault. Each file that is not a picture gets two
       buttons, one to read it and one to save it; a picture gets a
       thumbnail and no button. */
    const expected = (id) => {
      const r = library.record(id);
      const pic = (f) => /\.(png|jpe?g|gif|webp|svg)$/i.test(f.url);
      const files = r.files || [];
      return { buttons: files.filter((f) => !pic(f)).length * 2,
               thumbs: files.filter(pic).length,
               note: files.length === 0 };
    };
    const CASES = ['vegetarianism-and-veganism', 'halloween', 'nfts']
      .map((id) => ({ path: '/works/' + id + '.html', ...expected(id) }));
    for (const c of CASES) {
      const { context, page } = await open(1280, c.path);
      const m = await page.evaluate(() => ({
        buttons: [...document.querySelectorAll('.work-page-files a')].map((a) => a.textContent.trim().replace(/\s+/g, ' ')),
        thumbs: [...document.querySelectorAll('.work-page-gallery img')]
          .map((i) => ({ src: i.getAttribute('src'), loaded: i.naturalWidth > 0 })),
        /* The mount point common.js hangs Share and Print from. Exactly one
           element must carry it, whichever of the three shapes the page is. */
        mounts: document.querySelectorAll('#work-page-files').length,
        note: !!document.querySelector('.availability-note'),
        tools: document.querySelectorAll('.page-tools button').length,
        /* Read off the <li>, not off two flat selectors: what matters is
           that each sheet has its own pair, and two lists of the same
           length would say nothing about which save belongs to which
           picture. */
        sheets: [...document.querySelectorAll('.work-page-gallery li')].map((li) => {
          const open = li.querySelector('.gallery-sheet');
          const save = li.querySelector('.file-download');
          const name = li.querySelector('.gallery-label');
          return {
            open: open && open.getAttribute('href'),
            save: save && save.getAttribute('href'),
            saves: !!(save && save.hasAttribute('download')),
            label: name ? name.textContent.trim() : ''
          };
        })
      }));
      t(c.path + ' offers its ' + c.buttons + ' file button(s)', m.buttons.length === c.buttons,
        JSON.stringify(m.buttons));
      /* A picture used to come out twice — once as a button saying "Read
         Part 1 online" and again as the thumbnail of the same file right
         underneath. The gallery is the better half. */
      t('  …and no button for a picture the gallery already shows',
        !m.buttons.some((b) => /infographic|Part \d/.test(b)), JSON.stringify(m.buttons));
      t('  …showing ' + c.thumbs + ' thumbnail(s), all of them loaded',
        m.thumbs.length === c.thumbs && m.thumbs.every((x) => x.loaded),
        JSON.stringify(m.thumbs));
      /* "Not published here yet" is about having nothing, not about having
         nothing with a button. halloween has three infographics and no
         PDF, and reading its files through fileLinks alone made its own
         page say it was unpublished with three of them underneath it. */
      t('  …and does not claim to be unpublished', m.note === c.note, 'availability-note: ' + m.note);
      t('  …with exactly one mount point for Share', m.mounts === 1, m.mounts + ' found');
      t('  …which Share actually found', m.tools >= 1, m.tools + ' tools mounted');
      /* A sheet is drawn to be forwarded, so it needs the link that saves
         it as much as a PDF does. It had neither for as long as pictures
         have been the gallery's: `fileLinks` grew "Read … online" beside
         "Download" long after images had stopped going through it, so the
         one kind of file most likely to be passed on was the only kind
         with no way to keep it.

         The count first, because every assertion under it is an `every`
         over this list and `every` over nothing is true. */
      t('  …and lists ' + c.thumbs + ' sheet(s) to measure',
        m.sheets.length === c.thumbs, m.sheets.length + ' found');
      t('  …each with a link that saves it',
        m.sheets.every((s) => s.save), JSON.stringify(m.sheets));
      t('  …saving the same file the thumbnail opens',
        m.sheets.every((s) => s.save === s.open), JSON.stringify(m.sheets));
      t('  …by the download attribute, not by opening a tab',
        m.sheets.every((s) => s.saves), JSON.stringify(m.sheets));
      /* Six pictures of the same shape in two languages: which one you
         are looking at is otherwise guesswork. */
      t('  …and says which sheet it is',
        m.sheets.every((s) => s.label.length > 0), JSON.stringify(m.sheets.map((s) => s.label)));
      await context.close();
    }
  }

  /* ---- the standfirst on a work or a fatwa ---- */
  group('a fatwa can carry a standfirst');
  {
    const { context, page } = await open(1280, '/works/vegetarianism-and-veganism.html');
    const m = await page.evaluate(() => {
      const sub = document.querySelector('.record-subtitle');
      if (!sub) return { none: true };
      const title = document.querySelector('.record-title');
      const date = document.querySelector('.work-date');
      const r = sub.getBoundingClientRect();
      return {
        text: sub.textContent.trim(),
        dir: getComputedStyle(sub).direction,
        /* Under the title and above the date — the place buildPost puts it,
           and the whole argument for it being a field at all. */
        underTitle: Math.round(r.top - title.getBoundingClientRect().bottom),
        aboveDate: Math.round(date.getBoundingClientRect().top - r.bottom)
      };
    });
    /* The editor has offered a Standfirst box on every record since the
       field was added — the control is written in buildRow, outside any
       isPost branch — and buildWork threw the value away, so anybody who
       typed one onto a fatwa watched it vanish at the next publish. */
    t('the standfirst reaches the page at all', !m.none,
      'buildWork dropped it — the editor offers the field and the page ignores it');
    if (!m.none) {
      t('  …under the title', m.underTitle >= 0 && m.underTitle < 40, m.underTitle + 'px below it');
      t('  …and above the date', m.aboveDate >= 0 && m.aboveDate < 40, m.aboveDate + 'px above it');
      /* It takes the piece's own script, so an English ruling reads ltr
         even where it quotes a term in another. */
      t('  …set in the language the ruling is in', m.dir === 'ltr', m.dir);
    }
    await context.close();
  }

  /* ---- searching the fatawa ---- */
  group('the fatawa page can be searched');
  {
    const { context, page } = await open(390, '/fatawa/index.html');
    const type = (term) => page.evaluate((term) => {
      const box = document.getElementById('fatawa-search');
      box.value = term;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      return {
        shown: [...document.querySelectorAll('.ruling')].filter((c) => !c.hidden).length,
        say: document.getElementById('fatawa-count').textContent
      };
    }, term);

    const rest = await type('');
    t('all the rulings are there before a word is typed',
      rest.shown === library.rulings && library.rulings > 0,
      JSON.stringify(rest) + ' against ' + library.rulings + ' in content.js');
    const english = await type('commodity');
    t('  …an English word finds its ruling', english.shown === 1, JSON.stringify(english));
    /* The library is catalogued in Urdu, and a reader who types in it
       must be answered. This is the half a search built on English
       titles alone would have missed. */
    const urdu = await type('زکوٰۃ');
    t('  …and so does an Urdu one', urdu.shown === 1, JSON.stringify(urdu));
    /* Transliteration never agrees about vowels, so the second pass
       matches consonant skeletons — and says that it has, rather than
       passing looser results off as what was asked for. */
    const loose = await type('zakaat');
    t('  …a misspelt transliteration still finds it', loose.shown === 1, JSON.stringify(loose));
    t('  …and says so rather than pretending it matched',
      /closest/.test(loose.say), loose.say);
    const none = await type('qqqq');
    t('  …nothing matching says nothing matched', none.shown === 0 && /Nothing/.test(none.say),
      JSON.stringify(none));
    const back = await type('');
    t('  …and clearing it brings them all back', back.shown === library.rulings, JSON.stringify(back));
    await context.close();
  }

  /* ---- a control that cannot show what it is asking for ---- */
  /* ---- every word on the site is legible on what it sits on ----

     Contrast was never measured here. It was reasoned about — the two
     golds have a rule in CLAUDE.md saying they must not be collapsed —
     and reasoning is what let `.record-meta > span` ship at **1.97:1**,
     a separator nobody could see inside `4 FILES · ENGLISH · 28
     SEPTEMBER`.

     So this walks every element that OWNS text on six pages and
     composites its real background: up through the ancestors, layering
     each translucent fill, which is the only way to get the colour a
     line is actually painted on rather than the one its own rule names.

     Where that walk meets a gradient or an image the answer is not a
     flat colour and a ratio would be a fiction, so those are counted
     and skipped — the hero is the only such region, and it was measured
     separately by sampling pixels under each line. That measurement is
     not repeated here because it needs a screenshot; it is written up
     in docs/LESSONS.md with its numbers.

     The threshold is WCAG 2.1 AA: 4.5, or 3.0 for large text, which is
     24px and over or 18.66px and over at weight 700. */
  group('every word is legible on what it sits on');
  {
    const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : (((c / 255) + 0.055) / 1.055) ** 2.4);
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const ratio = (a, b) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

    const pages = ['/index.html', '/posts/reservations-shariah-screening-stocks.html',
      '/works/vegetarianism-and-veganism-urdu.html', '/fatawa/index.html',
      '/author/index.html', '/apps/zakat-calculator.html'];
    const found = [];
    let onImage = 0;
    for (const path of pages) {
      const { context, page } = await open(390, path);
      /* The library rows are shut <details>; a closed row paints nothing
         and would silently take itself out of the count. */
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await page.waitForTimeout(250);
      const rows = await page.evaluate(() => {
        const parse = (s) => {
          const m = /rgba?\(([^)]+)\)/.exec(s);
          if (!m) return null;
          const n = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
          return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 };
        };
        const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a),
          b: f.b * f.a + b.b * (1 - f.a), a: 1 });
        const backdrop = (el) => {
          let node = el; const stack = []; let imaged = false;
          while (node) {
            const cs = getComputedStyle(node);
            if (cs.backgroundImage && cs.backgroundImage !== 'none') imaged = true;
            const c = parse(cs.backgroundColor);
            if (c && c.a > 0) { stack.push(c); if (c.a === 1) break; }
            node = node.parentElement;
          }
          let base = { r: 255, g: 255, b: 255, a: 1 };
          for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
          return { colour: base, imaged };
        };
        const out = [];
        document.querySelectorAll('*').forEach((el) => {
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
          const fg = parse(cs.color); if (!fg) return;
          const bd = backdrop(el);
          const ink = over(fg, bd.colour);
          const size = parseFloat(cs.fontSize);
          const weight = parseInt(cs.fontWeight, 10) || 400;
          out.push({ fg: [ink.r, ink.g, ink.b], bg: [bd.colour.r, bd.colour.g, bd.colour.b],
            size, large: size >= 24 || (size >= 18.66 && weight >= 700), imaged: bd.imaged,
            sel: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim()
              ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''),
            text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) });
        });
        return out;
      });
      rows.forEach((r) => { r.page = path; if (r.imaged) onImage++; else found.push(r); });
      await context.close();
    }

    /* Count what you matched. A selector change or a page that stops
       rendering would otherwise empty this group and pass. */
    t(`${found.length} text elements measured on ${pages.length} pages`,
      found.length > 150, String(found.length));
    t(`${onImage} sit on a gradient or image and are measured by pixel elsewhere`,
      onImage > 0 && onImage < 40, String(onImage));

    const failed = found
      .map((r) => Object.assign(r, { ratio: ratio(r.fg, r.bg), need: r.large ? 3.0 : 4.5 }))
      .filter((r) => r.ratio < r.need)
      .sort((a, b) => a.ratio - b.ratio);
    const worst = failed[0];
    t(`nothing falls under AA${worst ? ` — worst is ${worst.ratio.toFixed(2)} on ${hex(worst.fg)}/${hex(worst.bg)}` : ''}`,
      failed.length === 0,
      failed.slice(0, 6).map((r) => `${r.ratio.toFixed(2)} ${hex(r.fg)} on ${hex(r.bg)} ${r.size}px ${r.sel} "${r.text}" ${r.page}`).join('\n      '));

    /* The two golds exist because one is unreadable where the other
       works. Collapsing them is the thing CLAUDE.md warns against, and
       until now nothing measured it. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    const token = (name) => (new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6})').exec(css) || [, ''])[1];
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const light = token('gold-on-light'); const dark = token('gold-on-dark');
    const moss = token('moss-deep'); const paper = token('paper');
    t('both golds are declared', !!light && !!dark, JSON.stringify({ light, dark }));
    t(`--gold-on-light reads on the page: ${ratio(rgb(light), rgb(paper)).toFixed(2)}`,
      ratio(rgb(light), rgb(paper)) >= 4.5);
    t(`--gold-on-dark reads on the panel: ${ratio(rgb(dark), rgb(moss)).toFixed(2)}`,
      ratio(rgb(dark), rgb(moss)) >= 4.5);
    /* And each fails on the other's ground, which is WHY there are two. */
    t(`…and neither would do the other's job (${ratio(rgb(light), rgb(moss)).toFixed(2)} and ${ratio(rgb(dark), rgb(paper)).toFixed(2)})`,
      ratio(rgb(light), rgb(moss)) < 4.5 && ratio(rgb(dark), rgb(paper)) < 4.5);
  }

  group('a search box says what it is');
  for (const [path, id] of [['/index.html', 'work-search'], ['/fatawa/index.html', 'fatawa-search']]) {
    const { context, page } = await open(390, path);
    const m = await page.evaluate((id) => {
      const input = document.getElementById(id);
      const box = input.closest('.search-box');
      const style = getComputedStyle(box);
      /* Does the placeholder fit? Measured by drawing it in the input's
         own font rather than trusting the string's length — the old one
         was "Search titles, subjects, descriptions — Urdu, Arabic or
         English" and a phone showed "…descriptio". */
      const ctx = document.createElement('canvas').getContext('2d');
      const f = getComputedStyle(input);
      ctx.font = f.fontStyle + ' ' + f.fontWeight + ' ' + f.fontSize + ' ' + f.fontFamily;
      return {
        wants: Math.ceil(ctx.measureText(input.placeholder).width),
        has: Math.floor(input.getBoundingClientRect().width),
        border: parseFloat(style.borderTopWidth),
        colour: style.borderTopColor,
        page: (function () {
          let n = box.parentElement;
          while (n) {
            const v = getComputedStyle(n).backgroundColor;
            if (v && !/rgba\(0, 0, 0, 0\)/.test(v)) return v;
            n = n.parentElement;
          }
          return '';
        })()
      };
    }, id);
    t(path + ' shows its placeholder whole', m.wants <= m.has,
      'needs ' + m.wants + 'px of ' + m.has + 'px — it is cut off');
    /* It was 1px of #b8beb5 around white on cream: three tones within
       six points of each other, and the one control on the page read as
       a faint rectangle. The author's words were "mixed with the
       website". */
    const far = (a, b) => {
      const n = (c) => (c.match(/\d+/g) || []).slice(0, 3).map(Number);
      const [x, y] = [n(a), n(b)];
      return x.length === 3 && y.length === 3 &&
        Math.max(...x.map((v, i) => Math.abs(v - y[i]))) > 40;
    };
    t('  …with an edge that stands off the page behind it',
      m.border >= 2 && far(m.colour, m.page), m.border + 'px ' + m.colour + ' on ' + m.page);
    await context.close();
  }

  /* ---- heading levels ----

     axe-core and Lighthouse both reported this and the suite had
     nothing to say about it, because it is not geometry: `/fatawa/` ran
     h1 then nine h3 cards with no h2 anywhere, and two posts put
     sub-headings before their first heading. A reader does not see it;
     a screen reader announces a missing level and a crawler reads a
     broken outline.

     The homepage is deliberately not in this list and must not be: the
     same ruling card sits under `<h2>Islamic rulings</h2>` there, so h3
     is correct on that page and wrong on the fatāwā page where the same
     words are the `<h1>`. That is why `.ruling h2` is named beside
     `.ruling h3` in styles.css rather than replacing it — the size must
     not move when the level does.

     Read off the committed files rather than the rendered page, because
     these pages are generated: what is asserted is what a publish
     wrote. */
  group('no page skips a heading level');
  {
    const pages = ['fatawa/index.html', 'author/index.html', 'index.html']
      .concat(readdirSync(join(ROOT, 'posts')).filter((f) => f.endsWith('.html'))
        .map((f) => 'posts/' + f))
      .concat(readdirSync(join(ROOT, 'works')).filter((f) => f.endsWith('.html'))
        .map((f) => 'works/' + f));
    const bad = [];
    let seen = 0;
    for (const rel of pages) {
      const html = await readFile(join(ROOT, rel), 'utf8');
      const levels = (html.match(/<h[1-6][\s>]/g) || []).map((m) => Number(m[2]));
      if (!levels.length) continue;
      seen++;
      let prev = 0;
      for (const l of levels) {
        if (prev && l > prev + 1) { bad.push(`${rel}: h${prev} -> h${l}`); break; }
        prev = l;
      }
    }
    t(`${seen} committed pages have headings to check`, seen > 30, 'seen ' + seen);
    t('none of them skips a level', bad.length === 0, bad.join('\n      '));
    /* The sizes are what make the level change safe, so they are
       asserted too: take `.ruling h2` out of styles.css and the fatāwā
       cards shrink to the default heading size while this stays green
       on the outline alone. */
    const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
    t('a ruling card is the same size at h2 as at h3',
      /\.ruling h2,\s*\n\.ruling h3 \{/.test(css)
      && /\.ruling h2\.urdu,\s*\n\.ruling h3\.urdu \{/.test(css)
      && /\.ruling h2\.arabic,\s*\n\.ruling h3\.arabic \{/.test(css));
  }

  /* ---- the words themselves ----

     Everything else in this file measures where something landed. This
     one reads the text, because a proofreading fault is not geometry
     either and nothing here could see one: an unclosed quotation mark,
     a straight apostrophe among 29 typographic ones, a space before an
     Urdu comma, the same sūrah spelt two ways in one post. All of these
     were in the published pages while every assertion above was green.

     Read off the committed source so it covers `content.js` too, which
     is where a description lives before any page is generated from it. */
  group('the words are set as this library sets words');
  {
    const files = ['content.js', 'index.html', 'fatawa/index.html', 'author/index.html']
      .concat(readdirSync(join(ROOT, 'posts')).filter((f) => f.endsWith('.html'))
        .map((f) => 'posts/' + f))
      .concat(readdirSync(join(ROOT, 'works')).filter((f) => f.endsWith('.html'))
        .map((f) => 'works/' + f));
    const text = {};
    for (const rel of files) text[rel] = await readFile(join(ROOT, rel), 'utf8');
    t(`${files.length} files read`, files.length > 30, 'files ' + files.length);

    /* The HTML attributes of a generated page are full of straight
       quotes and must not be mistaken for prose, so every check below
       looks only at what sits between tags. `content.js` is scanned as
       a whole, since its strings are the prose. */
    /* `content.js` is mostly prose, but its block comments are not —
       they document the format, and they are full of English
       contractions and of example keys in straight quotes ("A work looks
       like this: { id: \"unique-english-slug\" }"). The first run of this
       group reported eight of those as faults. A comment is not
       published, so it is not prose: strip `/* … *\/` before looking.
       Only block comments; a `//` rule would eat the `https://` inside
       a real string. */
    const prose = (rel) => rel.endsWith('.js')
      ? text[rel].replace(/\/\*[\s\S]*?\*\//g, '\u0001')
      : text[rel].replace(/<[^>]*>/g, '\u0001');

    const hits = (re, only) => {
      const out = [];
      for (const rel of files) {
        if (only && !only(rel)) continue;
        for (const m of prose(rel).matchAll(re)) {
          out.push(`${rel}: …${prose(rel).slice(Math.max(0, m.index - 40), m.index + 40)
            .replace(/[\u0001\n]+/g, ' ').trim()}…`);
        }
      }
      return out;
    };

    /* An apostrophe is typographic everywhere on this site but eight
       places, and one page used both forms. */
    const straight = hits(/[A-Za-zāīūʿḥṣṭẓḍ][''](?=[A-Za-z\s])/g);
    t('no straight apostrophe in the prose', straight.length === 0,
      straight.slice(0, 4).join('\n      '));
    /* An unclosed one is the worse half of the same fault: the post that
       carried it opened a quotation and never shut it.

       `"` cannot be looked for the way `'` can, and the first run of
       this group reported every string in `content.js` because of it: a
       double quote is the DELIMITER of a JS string and of every value
       in a JSON-LD block, so the character is structural there and
       prose only inside it. So this one reads the string CONTENTS for
       .js and drops the <script> bodies for .html.

       The apostrophe check above deliberately keeps looking inside
       those script bodies, and that is not an inconsistency: seven
       straight apostrophes were still sitting in og:description and
       JSON-LD after content.js had been corrected, which is what a
       crawler and a share sheet read. */
    /* The <script> bodies have to come off the RAW html, BEFORE the
       tags do — `prose()` has already turned every tag into \u0001 by
       then, so there is no `<script>` left to match and the JSON-LD
       survives with all its delimiters. The first run of this reported
       fatawa/index.html for exactly that. */
    const words = (rel) => rel.endsWith('.js')
      ? [...prose(rel).matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]).join('\u0001')
      : text[rel].replace(/<script[\s\S]*?<\/script>/gi, '\u0001')
                 .replace(/<[^>]*>/g, '\u0001');
    const dq = [];
    for (const rel of files) {
      const w = words(rel);
      for (const m of w.matchAll(/"/g)) {
        dq.push(`${rel}: …${w.slice(Math.max(0, m.index - 40), m.index + 40)
          .replace(/[\u0001\n]+/g, ' ').trim()}…`);
      }
    }
    t('no straight double quote in the prose', dq.length === 0,
      dq.slice(0, 4).join('\n      '));
    /* Counting the pair is what catches the unclosed one specifically: a
       straight quote changed to a curly opener and still never closed
       would pass the check above and fail this. */
    for (const rel of files) {
      const p2 = words(rel);
      const open = (p2.match(/\u201c/g) || []).length;
      const close = (p2.match(/\u201d/g) || []).length;
      if (open !== close) t(`${rel} closes every quotation it opens`, false,
        `\u201c${open} \u201d${close}`);
    }

    /* References are superscript here, and there is a font subset in the
       repository that exists to draw all ten digits. One post used
       [1]–[7] instead and its entries carried no `.footnote` either, so
       they read at the body's own size. */
    const brackets = hits(/\[[1-9]\]/g);
    t('no reference is marked with [n] instead of a superscript',
      brackets.length === 0, brackets.slice(0, 4).join('\n      '));

    /* Urdu punctuation attaches to the word before it, exactly as
       English punctuation does. */
    const beforeMark = hits(/[؀-ۿ][ \t]+[،۔]/g);
    t('no space before an urdu comma or danda', beforeMark.length === 0,
      beforeMark.slice(0, 4).join('\n      '));
    const dbl = hits(/[؀-ۿ][ \t]{2,}[؀-ۿ]/g);
    t('no double space inside urdu text', dbl.length === 0,
      dbl.slice(0, 4).join('\n      '));

    /* Qurʾān carries its madda. One post had قران, which is a different
       word. */
    const qiran = hits(/قران(?=\s|ک)/g);
    t('the Qurʾān is spelt قرآن', qiran.length === 0,
      qiran.slice(0, 3).join('\n      '));

    /* Transliteration carries its diacritics — which is the whole reason
       three font subsets are in this repository. The citations are
       excluded by name, because a published title is reproduced as
       printed: FTSE, S&P and AAOIFI all spell it Shariah on their own
       covers. */
    const bare = [];
    for (const rel of files) {
      const p2 = prose(rel);
      for (const m of p2.matchAll(/\bShariah\b/g)) {
        const around = p2.slice(Math.max(0, m.index - 90), m.index + 40);
        if (/FTSE|S&P|AAOIFI|Dow Jones|Yasaar/.test(around)) continue;
        bare.push(`${rel}: …${around.replace(/[\u0001\n]+/g, ' ').trim()}…`);
      }
    }
    t('Sharīʿah keeps its diacritics outside a cited title',
      bare.length === 0, bare.slice(0, 4).join('\n      '));
    const nisba = hits(/al-Nasafi\b|\bSūrat al-Qaṣaṣ/g);
    t('a nisba and a sūrah are spelt one way each',
      nisba.length === 0, nisba.slice(0, 4).join('\n      '));
    const hadith = hits(/\bhadith\b/g);
    t('ḥadīth keeps its diacritics', hadith.length === 0,
      hadith.slice(0, 3).join('\n      '));
  }

  /* ---- a reading setting is offered before the reading ----

     The control was placed `afterend` of `.post-date, .work-date`, with
     `postHero.appendChild` behind it when there is no date. That reads
     like a tidy fallback and is not one: the twenty-two works carry no
     date — it is on this file's own outstanding list — so the fallback
     was the path every one of them took, and it put a reading SETTING
     below the file buttons, below Share, below the tags.

     Measured before the fix: 50% down qata-taalluq, 64% down
     saa-ki-tahqeeq, **85% down halloween**, against 3-10% wherever a
     date happened to exist. That is the fault this repository already
     records fixing once, at 76% — the fix was real and simply never
     reached the pages that had nothing to hang it on.

     What is asserted is the STRUCTURE, not the percentage. A short work
     page is 1300px, so "33% down" there is a smaller distance than "10%"
     on a long post and the number says little; what has to be true is
     that the control comes before the things it must precede. */
  group('a reading setting comes before the reading');
  for (const path of ['/works/qata-taalluq.html', '/works/saa-ki-tahqeeq.html',
                      '/works/halloween.html', '/works/vegetarianism-and-veganism-urdu.html',
                      '/posts/reservations-shariah-screening-stocks.html']) {
    const { context, page } = await open(390, path);
    const r = await page.evaluate(() => {
      const box = document.querySelector('.reading-face');
      if (!box) return { none: true };
      const after = ['#work-page-files', '#post-body', '.work-page-gallery',
                     '.availability-note', '.page-tools', '.tag-row'];
      const mine = box.compareDocumentPosition.bind(box);
      const late = after.filter((sel) => {
        const el = document.querySelector(sel);
        /* DOCUMENT_POSITION_PRECEDING = 2: el comes before the control. */
        return el && (mine(el) & 2);
      });
      return { late, hasDate: !!document.querySelector('.post-date, .work-date') };
    });
    if (r.none) { t(path.split('/').pop() + ' — offers no control, nothing to place', true); }
    else t(path.split('/').pop() + ' — nothing it must precede comes before it',
      r.late.length === 0, 'these came first: ' + r.late.join(', '));
    await context.close();
  }

  /* ---- the focus ring keeps the two golds apart ----

     `:focus-visible` used `--gold-rule`, a third gold between the other
     two — and a colour between them is marginal on both grounds rather
     than right on either. Found by tabbing the page and measuring the
     ring against the ground behind it, which nothing here had done: the
     recorded contrast walk measured TEXT.

     On `--paper-warm` the old ring was 2.72 against the 3:1 that WCAG
     2.2 SC 1.4.11 asks of a focus indicator — three real stops. Else-
     where it passed by four hundredths, which this file calls a failure
     of the guard rather than a pass. */
  group('the focus ring is visible on the ground it lands on');
  for (const [name, path] of [['homepage', '/'], ['fatāwā', '/fatawa/index.html']]) {
    const { context, page } = await open(390, path);
    await page.evaluate(() => {
      window.__lum = (c) => { const f = c.map((v) => { v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      window.__rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null;
        const a = m[1].split(',').map(Number); return a.length > 3 && a[3] === 0 ? null : a.slice(0, 3); };
      window.__under = (el) => { for (let e = el; e; e = e.parentElement) {
        const c = window.__rgb(getComputedStyle(e).backgroundColor); if (c) return c; } return [255, 255, 255]; };
    });
    const seen = new Set();
    let worst = 99, worstWhat = '', measured = 0;
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        /* The ring may sit on an ancestor: the search box carries
           `outline: 0` on the input and shows focus on the wrapper. */
        let ring = null, host = el;
        for (let e = el; e && !ring; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) { ring = window.__rgb(cs.outlineColor); host = e; }
        }
        const key = el.tagName + '|' + (el.className || '') + '|' + (el.textContent || '').trim().slice(0, 18);
        if (!ring) return { key, bare: true };
        const a = window.__lum(ring) + 0.05, b = window.__lum(window.__under(host.parentElement || host)) + 0.05;
        return { key, ratio: +(Math.max(a, b) / Math.min(a, b)).toFixed(2) };
      });
      if (!r) break;
      if (seen.has(r.key)) continue;
      seen.add(r.key);
      if (r.bare) { worst = 0; worstWhat = r.key + ' has no ring at all'; continue; }
      measured += 1;
      if (r.ratio < worst) { worst = r.ratio; worstWhat = r.key.slice(0, 40) + ' at ' + r.ratio; }
    }
    t(name + ': every one of ' + measured + ' focus stops clears 3:1', worst >= 3, worstWhat);
    await context.close();
  }

  /* ---- paper gets the piece, not the furniture ----

     docs/LESSONS.md said twice that no printed page had ever been looked at.
     Rendered in print media and read: the Aa control printed — a drawn,
     gold-bordered button in the middle of a sheet of paper, which is
     this file's own argument for withholding Print from an app page —
     along with the Share/Print row, the four "More in" links, and the
     cross-language line. Header, nav, back-link and footer were already
     correctly gone, so the stylesheet was half-written rather than
     missing. */
  group('paper gets the piece, not the furniture');
  {
    const { context, page } = await open(390, '/posts/qawi-aur-ameen.html');
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(300);
    const shown = await page.evaluate(() => {
      const gone = (sel) => { const e = document.querySelector(sel);
        return !e || getComputedStyle(e).display === 'none'; };
      return {
        furniture: ['.reading-face', '.page-tools', '.more-like', '.post-alt',
                    '.site-header', '.header-nav', 'footer'].filter((s) => !gone(s)),
        body: !gone('#post-body'),
        credit: !gone('.print-credit')
      };
    });
    t('no screen furniture reaches the paper', shown.furniture.length === 0,
      'still printing: ' + shown.furniture.join(', '));
    /* The other half, and the half a careless rule would break: hiding
       things must not hide the piece. */
    t('  …and the writing itself still prints', shown.body === true);
    t('  …with the credit line that says where it came from', shown.credit === true);
    await context.close();
  }

  /* A kind label is a label, and it is the same label on every surface —
     so it must be one size, and that size must not change because the
     viewport did. `.work-kind` is (0,1,0), and so is `.urdu`, which is
     declared later and carries the Urdu BODY size: under 620px a phone
     drew the library row's kind at 20px while the desktop drew the 15px
     the stylesheet's own comment asks for. The recent card escaped that
     only by specificity accident and sat at 13px, where Nastaliq's joins
     close up.

     The assertion is the SIZE, read off the rendered element, at widths
     either side of the 620px boundary where the bleed lives. Reading the
     declaration would not do: both faults were a cascade outcome, and
     `.work-kind` says 15px in the file in both of them. */
  group('a kind label is one size wherever it is shown');
  const KIND_PX = 15;
  for (const width of [390, 620, 1280]) {
    const { context, page } = await open(width, '/index.html');
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    const kinds = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.work-kind, .more-kind').forEach(el => {
        if (!el.getBoundingClientRect().width) return;
        /* An English kind is the meta line's own 12px by deliberate rule —
           this is about the Nastaliq one. */
        if (!el.classList.contains('urdu') && !el.classList.contains('arabic')) return;
        out.push({
          where: el.closest('.recent-card') ? 'recent card'
               : el.closest('.more-like') ? 'more-in'
               : el.closest('details') ? 'library row' : 'other',
          px: parseFloat(getComputedStyle(el).fontSize),
          text: el.textContent.trim()
        });
      });
      return out;
    });
    /* Count what you matched: a selector that found nothing would pass
       every assertion below it. */
    t(`${width}: there are Nastaliq kind labels to measure`, kinds.length > 0,
      'found none — the selector stopped matching');
    const wrong = kinds.filter(k => Math.abs(k.px - KIND_PX) > 0.5);
    t(`${width}: every one of them is ${KIND_PX}px`, wrong.length === 0,
      wrong.map(w => `${w.where} "${w.text}" drawn at ${w.px}px`).join('; '));
    await context.close();
  }

  group('nothing pushes the page sideways');
  for (const width of [1920, 1440, 1280, 1024, 900, 768, 620, 420, 380]) {
    const { context, page } = await open(width);
    const over = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth
    }));
    t('at ' + width + 'px', over.scroll <= over.client, JSON.stringify(over));
    await context.close();
  }

  /* Until this group existed the whole night theme was unguarded here: every
     other assertion in this file opens a default context, which is light.

     What it measures is the thing that went wrong rather than the values that
     fixed it. The site's design is light cards floating on a deep slab, and
     in daylight a ruling card stands 13.26:1 off the panel under it. At night
     that was 1.06 — the fill carried none of it, the card has no border of
     its own, and `.ruling`'s lift was black at 16% over a near-black panel,
     which is nothing at all. Three ways of standing a card up and all three
     silent, on a page that measured perfectly for contrast throughout: every
     word on it was legible and the design was gone.

     The floors are well under what shipped (1.72 and 1.43) and well over the
     fault (1.06 and 1.16), rather than pinned to today's numbers, because a
     floor with no room either side is the scroll-anchoring lesson again. */
  group('a card stands off its ground at night too');
  {
    const { context, page } = await open(390, '/fatawa/index.html', 'dark');
    const seen = await page.evaluate(() => {
      const bg = (sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).backgroundColor : null;
      };
      const lift = () => {
        const el = document.querySelector('.ruling');
        return el ? getComputedStyle(el).boxShadow : '';
      };
      return { panel: bg('.rulings'), card: bg('.ruling'), page: bg('body'), lift: lift() };
    });
    const Y = (css) => {
      const m = (css || '').match(/[\d.]+/g);
      if (!m) return null;
      const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
    };
    const ratio = (a, b) => {
      const A = Y(a), B = Y(b);
      if (A === null || B === null) return 0;
      return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
    };
    /* The context really is dark before anything is concluded from it — the
       same rule the Save-Data seed follows. A light page would pass every
       assertion below and prove nothing. */
    t('the dark context really took', Y(seen.page) < 0.1,
      'body ' + seen.page);
    const cardOffPanel = ratio(seen.card, seen.panel);
    t('a ruling card stands off the slab it floats on', cardOffPanel >= 1.35,
      'card ' + seen.card + ' on panel ' + seen.panel + ' = ' + cardOffPanel.toFixed(3));
    /* The lift is the third way a card stands up and the one that fails
       silently: a black shadow over a near-black panel draws nothing. What
       has to be true is that something is painted which is NOT black. */
    t('the card is lifted by something that shows on a dark ground',
      /#|rgb/.test(seen.lift) && !/^rgba\(0, 0, 0/.test(seen.lift.trim()),
      seen.lift);
    await context.close();
  }
  {
    const { context, page } = await open(390, '/index.html', 'dark');
    const seen = await page.evaluate(() => ({
      card: getComputedStyle(document.querySelector('.recent-card')).backgroundColor,
      page: getComputedStyle(document.body).backgroundColor,
      field: getComputedStyle(document.querySelector('.search-box')).backgroundColor
    }));
    const Y = (css) => {
      const m = (css || '').match(/[\d.]+/g);
      if (!m) return null;
      const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
    };
    const ratio = (a, b) => (Math.max(Y(a), Y(b)) + 0.05) / (Math.min(Y(a), Y(b)) + 0.05);
    t('a recent card stands off the page', ratio(seen.card, seen.page) >= 1.25,
      'card ' + seen.card + ' on page ' + seen.page + ' = ' + ratio(seen.card, seen.page).toFixed(3));
    /* `--on-dark-bright` was ink AND the fill of four controls, so the one
       control the whole library is reached through was a cream rectangle on
       a dark page. A filled control follows the theme or it is a lamp. */
    t('the search box is not a cream rectangle at night', Y(seen.field) < 0.25,
      'search box ' + seen.field);
    await context.close();
  }

  /* The general rule, which is worth more than the button that prompted it:
     the hero is a photograph and a gradient and is DARK IN BOTH THEMES, so
     nothing drawn on it may follow the theme. It all did — ten elements out
     of ten — because the night block dimmed the whole `--on-dark*` family
     and the hero gradient together. Contrast stayed flat and every colour
     went muddier, which is what a reader calls dull and no contrast sweep
     can report.

     The button is the one that mattered: measured against the hero's own
     painted pixels it stood 7.26:1 off its surroundings by day and 1.02:1
     at night — the same luminance as the ground behind it.

     This compares the two themes element by element rather than naming any
     value, so it holds whatever the hero is next painted in. */
  {
    const read = async (scheme) => {
      const { context, page } = await open(390, '/index.html', scheme);
      const rows = await page.evaluate(() => [...document.querySelectorAll('.hero, .hero *')].map((e) => {
        const s = getComputedStyle(e);
        return [e.tagName.toLowerCase(), s.backgroundColor, s.color, s.borderColor].join(' | ');
      }));
      await context.close();
      return rows;
    };
    const day = await read('light'), night = await read('dark');
    t('the hero has something on it to measure', day.length >= 8, day.length + ' elements');
    const moved = day.filter((row, i) => row !== night[i]);
    t('nothing on the hero follows the theme, because its ground does not',
      day.length === night.length && moved.length === 0,
      moved.length + ' changed, e.g. day ' + (moved[0] || '-') + ' / night ' + (night[day.indexOf(moved[0])] || '-'));
  }

  /* ---- The hero's own figure ----

     The hero's right-hand half carries no words above about 1200px —
     44% of it empty at 1280 and 49% at 1920 — and what sat in it was a
     plain circle, on the one dark surface of the site that did not
     carry the site's own geometry. The ten-fold rosette was already in
     the stylesheet for the fatawa panel and the footer.

     What is asserted is the SWAP and the GATE, not a pixel count. The
     gate is the whole safety argument: at 390px the figure runs under
     the body copy and takes the Urdu line from 5.09 to 4.47, under the
     4.5 floor, which is why a phone must keep the circle. */
  group('the hero carries the site\'s own figure, and only where there is room for it');
  {
    const ornament = async (width) => {
      const { context, page } = await open(width);
      const seen = await page.evaluate(() => {
        const s = getComputedStyle(document.querySelector('.hero'), '::after');
        return { image: s.backgroundImage, border: parseFloat(s.borderTopWidth) || 0, width: parseFloat(s.width) || 0 };
      });
      await context.close();
      return seen;
    };
    const phone = await ornament(390), narrow = await ornament(1279), wide = await ornament(1280);

    t('a phone keeps the plain ring and is handed no pattern',
      phone.image === 'none' && phone.border > 0,
      'image ' + phone.image.slice(0, 40) + ', border ' + phone.border);
    /* 1279 and 1280 rather than 390 and 1440, because what can break is
       the gate itself: a guard that only looks at the two ends passes a
       breakpoint moved anywhere between them. */
    t('the figure is still withheld one pixel below the gate',
      narrow.image === 'none' && narrow.border > 0, 'at 1279px: ' + narrow.image.slice(0, 40));
    t('and the gate opens at 1280',
      wide.image !== 'none' && wide.border === 0 && wide.width > 600,
      'at 1280px: border ' + wide.border + ', ' + wide.width + 'px, image ' + wide.image.slice(0, 30));
    /* The same figure the rest of the site draws, not a second one
       copied in. A hand-written near-copy is how two ornaments come to
       be one hand apart, which this repository has paid for with a
       standfirst patched in one builder and not the other. */
    const { context, page } = await open(1280);
    const same = await page.evaluate(() => {
      const url = (v) => (v.match(/url\(("|')?(.*?)\1?\)/) || [])[2] || '';
      const hero = url(getComputedStyle(document.querySelector('.hero'), '::after').backgroundImage);
      const rulings = url(getComputedStyle(document.querySelector('.rulings')).backgroundImage);
      return { hero, rulings, shared: hero !== '' && hero === rulings };
    });
    await context.close();
    /* The two URLs compared whole, and that is not fussiness. The first
       version of this asked whether the panel's image CONTAINED the
       hero's, which with the figure taken out asks whether a data: URI
       contains the string `none` — and the rosette's own path carries
       `fill='none'`, so it does. The assertion passed with the hero
       bare: a test that cannot fail, caught the only way these ever
       are, by putting the fault back and watching it stay green. */
    t('and it is the same figure the fatawa panel draws, not a copy of it', same.shared,
      'hero ' + (same.hero.slice(0, 50) || '(none)') + ' / panel ' + same.rulings.slice(0, 50));
  }

  /* ---- A stagger needs something to stagger ----

     The category icons draw themselves on with a delay taken from how
     many had gone before. The comment that justified it said seven of
     them should read as one movement rather than seven — and measured
     on the page there are never seven: eight icons, at most two on a
     phone screen and three on a desktop, 270 to 1752px apart. Each
     arrives alone, so the last three were sitting at the 450ms cap, and
     `both` fill holds the from-state through a delay: a fully dashed-off
     stroke. The seventh icon was blank for 450ms after its heading
     appeared and unfinished until 1,150ms.

     This is the group that would have caught it, and the one that would
     catch a running counter being put back. */
  group('an icon that arrives alone is not made to wait for a stagger');
  {
    const delays = async (width, height) => {
      const context = await browser.newContext({ viewport: { width, height } });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      /* The page scrolls smoothly, which is asynchronous, so a probe
         that scrolls and measures two frames later reads a stale
         position. The same trap the category rail's own guard records. */
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      const tall = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < tall; y += Math.round(height * 0.6)) {
        await page.evaluate((to) => scrollTo(0, to), y);
        await page.waitForTimeout(160);
      }
      /* One wait for the thing itself at the foot, rather than trusting
         that 160ms was enough on the last step. Seen failing once in
         eight runs without it — and a sleep that is usually long enough
         is a flake with a timer on it.

         A per-step version of this was tried first and was WORSE: it
         waited for every icon currently in the viewport to have drawn,
         and an icon only half in view never qualifies under the
         observer's own threshold, so it waited out its timeout at every
         step and the run came back red every time. The whole-page
         condition is the one that is actually reachable. */
      await page.waitForFunction(
        () => [...document.querySelectorAll('.category-icon')]
          .every((e) => e.classList.contains('icon-draw')),
        undefined, { timeout: 5000 }
      ).catch(() => {});
      const read = await page.evaluate(() => ({
        icons: [...document.querySelectorAll('.category-icon')]
          .map((e) => parseFloat(e.style.getPropertyValue('--draw-delay')) || 0),
        tops: [...document.querySelectorAll('.category-icon')]
          .map((e) => e.getBoundingClientRect().top + scrollY),
        step: Math.round(innerHeight * 0.6),
        drawn: [...document.querySelectorAll('.category-icon')]
          .filter((e) => e.classList.contains('icon-draw')).length,
        together: (() => {
          const tops = [...document.querySelectorAll('.category-icon')]
            .map((e) => e.getBoundingClientRect().top + scrollY);
          let best = 0;
          for (const a of tops) best = Math.max(best, tops.filter((b) => b >= a && b < a + innerHeight).length);
          return best;
        })(),
        cards: [...document.querySelectorAll('.recent-card')]
          .map((e) => parseFloat(e.style.getPropertyValue('--rise-delay')) || 0)
      }));
      await context.close();
      return read;
    };
    const phone = await delays(390, 844), desk = await delays(1280, 900);

    /* Count what you matched: an assertion over delays says nothing if
       nothing was ever drawn. */
    t('every category icon was reached and drawn', phone.drawn === phone.icons.length && phone.drawn >= 7,
      phone.drawn + ' of ' + phone.icons.length + ' drawn');
    /* The premise the old stagger rested on, asserted so that it fails
       if the page ever does put a row of icons on one screen — at which
       point a stagger would be right again and this group should be
       re-argued rather than deleted. */
    t('the icons are spread down the page rather than sharing a screen',
      phone.together <= 3 && desk.together <= 3,
      'most on one screen: ' + phone.together + ' at 390px, ' + desk.together + ' at 1280');
    /* The rule is the group's name — an icon that arrives ALONE is not
       made to wait — and the first version of this asserted something
       stronger: that no icon ever carries a delay. That held while every
       heading was a screen from the next. Then Apps arrived holding one
       card, its icon 271px above the Posts icon on a desktop and 318px
       on a phone, the two came into view in the same scroll step, and
       the second was given 90ms: the code doing exactly what the rule
       says, and the test calling it a fault. So this asks the rule. Two
       icons can only arrive together if both enter in one scroll step,
       so an icon with no other icon less than a step above it arrived
       alone, and must have no delay; one that could have had company may
       be staggered. A whole SCREEN was tried as the window first and was
       too generous — it left two icons of eight to judge, a guard that
       inspects almost nothing. A running counter put back still fails
       it: every icon after the first that arrives alone sits at a delay. */
    const alone = (r) => r.icons
      .map((d, i) => ({ d, i, company: r.tops.some((top, j) => j !== i && top <= r.tops[i] && r.tops[i] - top < r.step) }))
      .filter((x) => !x.company);
    const phoneAlone = alone(phone), deskAlone = alone(desk);
    t('so none that arrives alone is held back before it draws',
      phoneAlone.length >= 4 && deskAlone.length >= 4 && phoneAlone.concat(deskAlone).every((x) => x.d === 0),
      'alone and delayed — 390px: ' + (phoneAlone.filter((x) => x.d).map((x) => '#' + x.i + ' ' + x.d + 'ms').join(', ') || 'none') +
      ' (' + phoneAlone.length + ' alone) | 1280px: ' + (deskAlone.filter((x) => x.d).map((x) => '#' + x.i + ' ' + x.d + 'ms').join(', ') || 'none') +
      ' (' + deskAlone.length + ' alone)');
    /* The companion half, and the reason the fix went on one function
       and not both: the recent strip's cards really do arrive together,
       so their stagger is a stagger. A change that flattened these too
       would be taking away something that works. */
    t('while the recent strip, whose cards do arrive together, keeps its stagger',
      desk.cards.length >= 5 && desk.cards[0] === 0 && desk.cards[4] === 280,
      '1280px cards: ' + desk.cards.join(', '));
  }

  /* ---- The way back is the site's own words ----

     `.more-like` is set left-to-right whatever the piece is, and the
     note on it names the tell: an arrow mirrored to the front of the
     phrase it was meant to lead away from. `.post-foot` is its sibling
     directly above and never got the same treatment, so on eight Urdu
     posts the foot read `All posts` with the arrow on its RIGHT,
     pointing into the words, above a block correctly sitting left. */
  group('the way back out of a piece reads the way the site reads');
  {
    const urdu = ['/posts/choice-of-words.html', '/posts/hunar-nahin-amanat.html'];
    const latin = ['/posts/books-that-arent-coming-back.html'];
    const look = async (path) => {
      const { context, page } = await open(390, path);
      const seen = await page.evaluate(() => {
        const a = document.querySelector('.post-foot .text-link');
        if (!a) return null;
        const link = a.getBoundingClientRect();
        /* Where the arrow LANDS, never where it sits in the source:
           textContent is source order and direction changes only what
           is painted, which this suite has already recorded as an
           assertion that could not fail. */
        const r = document.createRange();
        r.setStart(a.firstChild, 0);
        r.setEnd(a.firstChild, 1);
        const mark = r.getBoundingClientRect();
        const onward = document.querySelector('.more-like');
        return {
          dir: getComputedStyle(a).direction,
          arrowLeads: (mark.left + mark.right) / 2 < (link.left + link.right) / 2,
          startsAt: Math.round(link.left),
          onwardStartsAt: onward ? Math.round(onward.getBoundingClientRect().left) : null
        };
      });
      await context.close();
      return seen;
    };
    const rows = [];
    for (const p of urdu.concat(latin)) rows.push([p, await look(p)]);

    t('every piece has a way back to measure', rows.every(([, r]) => r), rows.length + ' pages');
    t('the arrow leads away from the words, not into them',
      rows.every(([, r]) => r && r.arrowLeads),
      rows.map(([p, r]) => p + ' ' + (r && r.arrowLeads ? 'leads' : 'points back')).join(' | '));
    /* And it agrees with the block beneath it. Direction alone settles
       both — the alignment here is inherited `start` — so this is the
       assertion that would notice the two parting again. */
    t('and it begins on the same edge as the More-in block under it',
      rows.every(([, r]) => r && r.onwardStartsAt !== null && Math.abs(r.startsAt - r.onwardStartsAt) <= 2),
      rows.map(([p, r]) => p + ' foot ' + r.startsAt + ' vs onward ' + r.onwardStartsAt).join(' | '));
  }

  /* ---- The mark beside the kind ----

     The drawings for a booklet, a manuscript, a pen and the seal have
     been in the sprite since the icons were added, and were drawn on
     the homepage's category heads only — so a reader arriving straight
     at a piece from a forwarded link never met one. Mounted from
     common.js, the decision `pageTools` and `moreLike` already make, so
     all thirty-seven pages gained it without one being rewritten. */
  group('a record page shows what kind of thing it is, not only says it');
  {
    const pages = [
      ['/works/saa-ki-tahqeeq.html', 'booklet'],
      ['/works/qata-taalluq.html', 'seal'],
      ['/posts/choice-of-words.html', 'pen'],
      ['/posts/books-that-arent-coming-back.html', 'pen'],
      ['/apps/zakat-calculator.html', 'app']
    ];
    const rows = [];
    for (const [path, want] of pages) {
      const { context, page } = await open(390, path);
      rows.push([path, want, await page.evaluate(() => {
        const label = document.querySelector('.work-hero .section-label, .post-hero .section-label');
        const svg = label && label.querySelector('svg.category-icon');
        const use = svg && svg.querySelector('use');
        const box = svg && svg.getBoundingClientRect();
        const words = label && label.textContent.trim();
        return {
          icon: use ? (use.getAttribute('href') || '').replace('#i-', '') : null,
          px: box ? Math.round(box.width) : 0,
          hidden: !!(svg && svg.closest('[aria-hidden="true"]')),
          /* It must not have pushed the title down: the slot is
             inline-flex precisely so an empty span cannot collapse and
             then shove the heading sideways when the drawing lands. */
          sameLine: !!(label && box && Math.abs(box.top - label.getBoundingClientRect().top) < box.height),
          words
        };
      })]);
      await context.close();
    }
    t('every record page has a kind to mark', rows.every(([, , r]) => r.words),
      rows.map(([p, , r]) => p + ' "' + r.words + '"').join(' | '));
    /* Named per page rather than "some icon is present": the whole
       point is that a fatwa shows the seal and an essay the pen, and an
       assertion that only counted marks would pass on all five being
       the same drawing. */
    t('and each shows its own category\'s drawing',
      rows.every(([, want, r]) => r.icon === want),
      rows.map(([p, want, r]) => p.split('/').pop() + ' wanted ' + want + ', got ' + r.icon).join(' | '));
    t('the mark is readable rather than a smudge beside the words',
      rows.every(([, , r]) => r.px >= 16),
      rows.map(([p, , r]) => p.split('/').pop() + ' ' + r.px + 'px').join(' | '));
    t('it is decorative, so it is hidden from a reader who is listening',
      rows.every(([, , r]) => r.hidden), rows.filter(([, , r]) => !r.hidden).length + ' not hidden');
    t('and it sits on the label\'s own line', rows.every(([, , r]) => r.sameLine));
  }

  /* ---- The ruled lines ----

     A manuscript marks a section with a rule. The one under an in-prose
     heading is drawn as the reader arrives, by `animation-timeline:
     view()` — no script, no observer, nothing added to any page. The
     one under a record's own title is above the fold, where there is
     nothing to scroll to, so it is simply timed.

     What is asserted is that the scroll-driven one is really driven by
     the scroll — before and after — and, far more importantly, what
     happens to a reader who asked for less motion. */
  group('a section is ruled, and the ruling is drawn as it is reached');
  {
    const piece = '/posts/reservations-shariah-screening-stocks.html';
    const scaleOf = (t) => (t && t !== 'none' ? parseFloat(t.slice(7).split(',')[0]) : 1);

    const walk = async (motion) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 },
        ...(motion ? { reducedMotion: motion } : {}) });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}${piece}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await page.waitForTimeout(400);
      const seen = { asked: await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches) };
      seen.title = await page.evaluate(() => getComputedStyle(document.querySelector('.work-hero h1, .post-hero h1'), '::after').transform);
      seen.far = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.post-body h2')[4], '::after').transform);
      await page.evaluate(() => { const h = document.querySelectorAll('.post-body h2')[4]; scrollTo(0, h.getBoundingClientRect().top + scrollY - 200); });
      await page.waitForTimeout(300);
      seen.near = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.post-body h2')[4], '::after').transform);
      seen.origin = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.post-body h2')[4], '::after').transformOrigin);
      seen.width = await page.evaluate(() => Math.round(document.querySelectorAll('.post-body h2')[4].getBoundingClientRect().width));
      await context.close();
      return seen;
    };
    const normal = await walk(null), quiet = await walk('reduce');

    t('a heading still out of reach has not drawn its rule yet',
      scaleOf(normal.far) < 0.05, 'scaleX ' + scaleOf(normal.far));
    t('and the same rule is drawn once the reader arrives at it',
      scaleOf(normal.near) > 0.95, 'scaleX ' + scaleOf(normal.near));
    /* It grows from the edge the script begins on. An Urdu piece reads
       rightwards, so a rule growing from the left would be drawn away
       from the words rather than under them. */
    t('the ruling grows from the edge the script reads from',
      Math.abs(parseFloat(normal.origin) - normal.width) < 3,
      'origin ' + normal.origin + ' against a ' + normal.width + 'px heading');

    /* The assertion this whole group exists for, and the one that found
       a real fault while it was being written.

       `prefers-reduced-motion` was handled by turning animation
       DURATION down, which does nothing to a scroll-driven animation —
       its progress is the scrollbar, not a clock. The first fix was
       `animation-timeline: none`, which detaches it from every timeline
       so it never runs at all and `both` fill pins it to its FIRST
       frame: `scaleX(0)`, an invisible rule, for ever. Measured at
       exactly that. `auto` hands it back to the document clock, where
       the duration rule finishes it at once. */
    t('the reduced-motion seed really took before anything is read from it', quiet.asked);
    t('and a reader who asked for less motion is given the rules already drawn, not withheld',
      scaleOf(quiet.far) > 0.95 && scaleOf(quiet.near) > 0.95 && scaleOf(quiet.title) > 0.95,
      'out of reach ' + scaleOf(quiet.far) + ', reached ' + scaleOf(quiet.near) + ', title ' + scaleOf(quiet.title));
  }

  /* ---- Where a piece ends ----

     The `nib` drawing shipped on every page of the site and was
     referenced nowhere at all. It is the mark at the end of a piece
     now — and only of a piece: a work is a download and an app is a
     thing to open, and neither ends in the middle of anything. */
  group('a piece says where it ends, and only a piece does');
  {
    const look = async (path) => {
      const { context, page } = await open(390, path);
      const seen = await page.evaluate(() => {
        const mark = document.querySelector('.end-rule .end-mark');
        const body = document.getElementById('post-body');
        if (!mark) return { mark: false, hasBody: !!body };
        const r = mark.getBoundingClientRect();
        const row = mark.closest('.end-rule').getBoundingClientRect();
        return {
          mark: true, hasBody: true,
          last: body.lastElementChild.classList.contains('end-rule'),
          hidden: !!mark.closest('[aria-hidden="true"]'),
          /* Centred, which is not what it got the first time: written
             as a `p` it fell under `.post-body.urdu > p:not(.latin)` at
             (0,3,1), was justified, and a lone inline mark went hard
             against the start edge. */
          offCentre: Math.abs((r.left + r.right) / 2 - (row.left + row.right) / 2)
        };
      });
      await context.close();
      return seen;
    };
    const urdu = await look('/posts/choice-of-words.html');
    const english = await look('/posts/books-that-arent-coming-back.html');
    const work = await look('/works/saa-ki-tahqeeq.html');
    const app = await look('/apps/zakat-calculator.html');

    t('a piece to read ends with the mark', urdu.mark && english.mark,
      'urdu ' + urdu.mark + ', english ' + english.mark);
    t('and it is the last thing in the writing', urdu.last && english.last);
    t('it is centred whichever way the piece reads',
      urdu.offCentre < 2 && english.offCentre < 2,
      'urdu off by ' + Math.round(urdu.offCentre) + 'px, english ' + Math.round(english.offCentre));
    t('it is decorative, so it is hidden from a reader who is listening',
      urdu.hidden && english.hidden);
    /* A work and an app have no `#post-body`, so this is not merely
       "they happen not to have one" — it says the condition is the
       right one. */
    t('a work and an app have no writing to end, and get no mark',
      !work.mark && !work.hasBody && !app.mark && !app.hasBody,
      'work ' + work.mark + '/' + work.hasBody + ', app ' + app.mark + '/' + app.hasBody);
  }

  /* ---- The reading line ----

     No script and no element in any page: `body::before`, matched by
     `:has(#post-body)` and driven by `scroll()`. The three things that
     can go wrong are the page it appears on, the edge it fills from,
     and what a reader who asked for less motion is shown. */
  group('a long piece says how far through it you are');
  {
    const scaleOf = (t) => (t && t !== 'none' ? parseFloat(t.slice(7).split(',')[0]) : null);
    const read = async (path, motion) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 },
        ...(motion ? { reducedMotion: motion } : {}) });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await page.waitForTimeout(300);
      const at = async (fraction) => {
        await page.evaluate((f) => scrollTo(0, (document.body.scrollHeight - innerHeight) * f), fraction);
        await page.waitForTimeout(160);
        return page.evaluate(() => {
          const s = getComputedStyle(document.body, '::before');
          return { transform: s.transform, display: s.display, origin: s.transformOrigin, content: s.content };
        });
      };
      const seen = { asked: await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
        top: await at(0), half: await at(0.5), end: await at(1) };
      await context.close();
      return seen;
    };
    const urdu = await read('/posts/reservations-shariah-screening-stocks.html', null);
    const english = await read('/posts/books-that-arent-coming-back.html', null);
    const work = await read('/works/saa-ki-tahqeeq.html', null);
    const quiet = await read('/posts/reservations-shariah-screening-stocks.html', 'reduce');

    t('the line is empty at the top of a piece and full at the foot',
      scaleOf(urdu.top.transform) < 0.02 && scaleOf(urdu.end.transform) > 0.98,
      'top ' + scaleOf(urdu.top.transform) + ', foot ' + scaleOf(urdu.end.transform));
    t('and it really follows the scroll rather than jumping at the end',
      Math.abs(scaleOf(urdu.half.transform) - 0.5) < 0.08,
      'half way: ' + scaleOf(urdu.half.transform));
    /* Filled from the reading edge. An Urdu piece reads rightwards, so
       a bar growing from the left would run backwards against the
       words — the same mistake as an arrow mirrored to the front of its
       phrase, which this suite already guards in another place. */
    t('it fills from the edge the piece reads from',
      parseFloat(urdu.top.origin) > 380 && parseFloat(english.top.origin) < 2,
      'urdu origin ' + urdu.top.origin + ', english ' + english.top.origin);
    /* A work page is a download. It has no position to be part way
       through, and must not claim one. */
    t('a work page, which is a download, gets no reading line',
      work.half.content === 'none' || work.half.display === 'none',
      'content ' + work.half.content + ', display ' + work.half.display);
    t('the reduced-motion seed really took before anything is read from it', quiet.asked);
    /* Hidden outright rather than handed to the clock like the ruled
       lines: `animation-timeline: auto` would finish it instantly and
       leave a permanently FULL bar, which tells a reader they have
       finished something they have not started. */
    t('and a reader who asked for less motion is shown no bar rather than a full one',
      quiet.half.display === 'none',
      'display ' + quiet.half.display + ', transform ' + quiet.half.transform);
  }

  /* ---- Which page you are on ----

     `pageNav` writes `aria-current="page"` on the link answering to the
     page being written, and the stylesheet had nothing for it — so a
     screen reader was told and a reader looking at the screen was not,
     while the category pills carried the full vocabulary for the very
     same attribute. */
  group('the header says which page you are on, to the eye as well');
  {
    const look = async (path, width) => {
      const { context, page } = await open(width || 620, path);
      const seen = await page.evaluate(() => {
        const links = [...document.querySelectorAll('.header-nav a')];
        const here = links.find((a) => a.getAttribute('aria-current'));
        const other = links.find((a) => !a.getAttribute('aria-current')
          && a.getBoundingClientRect().width > 0);
        const read = (el) => el && { weight: getComputedStyle(el).fontWeight,
          rule: getComputedStyle(el).boxShadow, text: el.textContent.trim() };
        return { here: read(here), other: read(other), count: links.filter((a) => a.getAttribute('aria-current')).length };
      });
      await context.close();
      return seen;
    };
    const fatawa = await look('/fatawa/index.html');
    const author = await look('/author/index.html');
    const post = await look('/posts/choice-of-words.html');

    t('a landing page marks exactly one link as the page you are on',
      fatawa.count === 1 && author.count === 1,
      'fatawa ' + fatawa.count + ', author ' + author.count);
    /* A record page is not one of the four, so none of them is current
       — which says the attribute means something rather than being
       sprayed everywhere. */
    t('and a record page marks none of them', post.count === 0, 'marked: ' + post.count);
    t('the marked link is heavier than its neighbours',
      Number(fatawa.here.weight) > Number(fatawa.other.weight)
        && Number(author.here.weight) > Number(author.other.weight),
      fatawa.here.text + ' ' + fatawa.here.weight + ' against ' + fatawa.other.text + ' ' + fatawa.other.weight);
    /* The rule under it, which is what makes it read as a place rather
       than as emphasis. Measured as "it has one and its neighbour does
       not" rather than by naming a colour, so the value can move. */
    t('and carries a rule its neighbours do not',
      fatawa.here.rule !== 'none' && fatawa.other.rule === 'none'
        && author.here.rule !== 'none',
      'here: ' + fatawa.here.rule + ' | neighbour: ' + fatawa.other.rule);
  }

  /* ---- A link to here is not a way anywhere ----

     Below 390px a generated page shows two links, and on a landing page
     one of the two was the page the reader was already standing on. */
  group('no width offers a link to the page you are already on');
  {
    const narrow = [];
    for (const path of ['/fatawa/index.html', '/author/index.html',
                        '/posts/choice-of-words.html', '/index.html']) {
      for (const width of [320, 360, 389]) {
        const { context, page } = await open(width, path);
        narrow.push([path, width, await page.evaluate(() => {
          const shown = [...document.querySelectorAll('.header-nav a')]
            .filter((a) => a.getBoundingClientRect().width > 0);
          return { names: shown.map((a) => a.textContent.trim()),
            self: shown.filter((a) => a.getAttribute('aria-current')).length,
            overflow: Math.round(document.documentElement.scrollWidth) - window.innerWidth };
        })]);
        await context.close();
      }
    }
    t('every narrow page still offers somewhere to go',
      narrow.every(([, , r]) => r.names.length >= 2),
      narrow.map(([p, w, r]) => p.split('/')[1] + '@' + w + ': ' + r.names.length).join(' | '));
    t('and none of what it offers is the page you are on',
      narrow.every(([, , r]) => r.self === 0),
      narrow.filter(([, , r]) => r.self).map(([p, w, r]) => p + '@' + w + ' shows ' + r.names.join('/')).join(' | '));
    /* The point of the swap: the Library is what comes back in the
       self-link's place, and it is the destination the wordmark beside
       it does not already reach. */
    t('a landing page offers the library in its place',
      narrow.filter(([p]) => p === '/fatawa/index.html' || p === '/author/index.html')
        .every(([, , r]) => r.names.includes('Library')),
      narrow.filter(([p]) => p.includes('index.html') && !p.startsWith('/index'))
        .map(([p, w, r]) => p.split('/')[1] + '@' + w + ': ' + r.names.join(', ')).join(' | '));
    t('and nothing pushes the header sideways at any of those widths',
      narrow.every(([, , r]) => r.overflow <= 0),
      narrow.filter(([, , r]) => r.overflow > 0).map(([p, w, r]) => p + '@' + w + ' +' + r.overflow).join(' | '));
  }

  /* ---- Arriving as you reach them ----

     The library's panels and the ruling cards rise as the reader comes
     to them. Measured before it was built, the homepage had NOTHING
     animated on arrival: the icons and the recent cards each wait for a
     class a script adds, and the seven category panels and twenty-seven
     rows that are the point of the page had no arrival at all.

     This is the first animation here allowed to touch CONTENT rather
     than decoration, and what makes that safe is that none of the three
     cases can leave a card invisible — plus a fourth property asserted
     below, that nothing is ever still fading where a reader is reading. */
  group('the library arrives as you come to it, and is never caught half-drawn');
  {
    /* Two frames after every scroll. A scroll-driven animation is
       recomputed by the compositor on the NEXT frame, so reading
       `getComputedStyle` in the same tick returns the value from before
       the jump. Without this the probe reported content at opacity 0 in
       the middle of the screen, and separately made the shipped range
       look invisible — both wrong, both only found by disbelieving a
       number that could not be true. */
    const settle = `await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));`;
    const walk = async (width, height, path, motion) => {
      const context = await browser.newContext({ viewport: { width, height },
        ...(motion ? { reducedMotion: motion } : {}) });
      await context.route('https://fonts.g**', (r) => r.abort());
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await page.waitForTimeout(250);
      const asked = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
      const tall = await page.evaluate(() => document.body.scrollHeight);
      let upperWorst = 1, faintest = 1, counted = 0;
      for (let y = 0; y < tall; y += 90) {
        const seen = await page.evaluate(new Function('to', `return (async () => {
          scrollTo(0, to);
          ${settle}
          const cards = [...document.querySelectorAll('.work-category, .ruling')]
            .filter((e) => { const r = e.getBoundingClientRect();
              return r.top < innerHeight && r.bottom > 0; });
          const op = (list) => list.map((e) => parseFloat(getComputedStyle(e).opacity));
          /* The upper third is where somebody is actually reading. */
          const upper = op(cards.filter((e) => { const r = e.getBoundingClientRect();
            return r.top >= 0 && r.top < innerHeight / 3; }));
          const all = op(cards);
          return { upper: upper.length ? Math.min(...upper) : 1,
            faintest: all.length ? Math.min(...all) : 1,
            /* The whole set on the page, not the handful on screen:
               the first version counted what was visible at once and
               went red on a phone for fitting only four. */
            total: document.querySelectorAll('.work-category, .ruling').length };
        })();`), y);
        upperWorst = Math.min(upperWorst, seen.upper);
        faintest = Math.min(faintest, seen.faintest);
        counted = Math.max(counted, seen.total);
      }
      await context.close();
      return { upperWorst, faintest, counted, asked };
    };

    const phone = await walk(390, 844, '/index.html');
    const sideways = await walk(844, 390, '/index.html');
    const rulings = await walk(390, 844, '/fatawa/index.html');
    const quiet = await walk(390, 844, '/index.html', 'reduce');

    /* Count what you matched: every number below is a minimum over a set,
       and a minimum over nothing is 1. */
    t('there are cards to watch arrive',
      phone.counted >= 7 && rulings.counted >= 6,
      'homepage ' + phone.counted + ', fatawa ' + rulings.counted);
    /* That it happens at all — the faintest a card ever gets while on
       screen. 0.9 would be a rule nobody could see, which is the state
       this started in by accident. */
    t('a card really does fade up rather than merely declaring it does',
      phone.faintest < 0.6 && rulings.faintest < 0.6,
      'faintest on the homepage ' + phone.faintest.toFixed(2) + ', on fatawa ' + rulings.faintest.toFixed(2));
    /* And the safety property this rule lives or dies by. */
    /* 0.75, not 0.98. The floor sits between the setting (0.84) and the
       ranges that put genuinely faded text where somebody reads (0.63
       at `cover 40%`, 0.50 at 50%). At 0.98 this assertion was scoring
       an animation nobody could see as perfect — see the stylesheet. */
    t('and nothing is badly faded in the upper third of the screen',
      phone.upperWorst > 0.75 && rulings.upperWorst > 0.75,
      'worst on the homepage ' + phone.upperWorst.toFixed(2) + ', on fatawa ' + rulings.upperWorst.toFixed(2));
    /* A phone held sideways is the case that broke the first attempt:
       `entry 100%` ends when an element has FULLY entered, and a panel
       taller than the viewport never does, so the arrival never
       finished. Asserted separately because it is a different fault
       from the one above, not a second sample of it. */
    t('including on a screen too short to hold a whole panel',
      sideways.upperWorst > 0.75,
      'worst at 844x390: ' + sideways.upperWorst.toFixed(2));

    t('the reduced-motion seed really took before anything is read from it', quiet.asked);
    /* A COMPANION, not a guard, and the comment is the point.

       It was written to catch the reduced-motion handling going wrong,
       and it cannot: measured in three states — the lever at `auto`,
       the lever at `none`, and the whole reduced-motion block reverted
       — every card reads opacity 1.00 and this assertion passes in all
       three. A test that cannot fail is worse than no test, so it is
       named for what it really is and kept only because an always-clear
       line is still worth printing.

       The property itself IS guarded, in `a section is ruled` above:
       there the same lever at `none` pins the rules at scaleX(0) and
       that group goes red. The cards differ because their animation
       carries no duration of its own, so the block's own
       `animation-duration` finishes them either way. */
    t('a reader who asked for less motion is given the cards (companion — passes either way)',
      quiet.faintest > 0.98 && quiet.upperWorst > 0.98,
      'faintest ' + quiet.faintest.toFixed(2) + ', upper third ' + quiet.upperWorst.toFixed(2));
  }

  /* ---- Urdu and Arabic are never tracked, anywhere ----

     Letter-spacing pulls the joined letters of a word apart, and the
     site's Latin labels are uppercase with tracking — so the fault is one
     new class away: a label that can hold an Urdu word, given the tracked
     face. It had been guarded in one place, the search list's meta line,
     and that guard says so. Found by running the rules of an outside
     design skill over the site (December 2026): 858 Arabic-script runs on
     nine pages, none tracked, and the probe put to work on a deliberate
     fault flagged 762 of them.

     Every text run is read, not every element marked as Urdu — a guard
     that inspects only what is marked cannot see what is not. */
  group('no Urdu or Arabic word is set with letter-spacing');
  {
    const pages = ['/index.html', '/fatawa/index.html', '/author/index.html',
      '/works/hujaj-e-fasida.html', '/works/halloween.html', '/works/otherthan-falaq-nas-dam.html',
      '/posts/talab-e-ilm.html', '/posts/qawi-aur-ameen.html', '/works/sai-ul-ifham.html'];
    let runs = 0, tracked = [], italic = 0, looked = 0;
    for (const width of [390, 1280]) {
      for (const path of pages) {
        const { context, page } = await open(width, path);
        const r = await page.evaluate(() => {
          const ARABIC = /[\u0600-\u06FF\u0750-\u077F]/;
          const out = { runs: 0, tracked: [], italic: 0 };
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const text = node.nodeValue, el = node.parentElement;
            if (!text.trim() || !el || ['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || !ARABIC.test(text)) continue;
            out.runs++;
            const ls = parseFloat(cs.letterSpacing);
            if (!isNaN(ls) && Math.abs(ls) > 0.01)
              out.tracked.push(el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') +
                ' ' + cs.letterSpacing + ' "' + text.trim().slice(0, 20) + '"');
            if (cs.fontStyle === 'italic') out.italic++;
          }
          return out;
        });
        runs += r.runs; italic += r.italic; looked++;
        r.tracked.forEach((x) => tracked.push(path + '@' + width + ' ' + x));
        await context.close();
      }
    }
    /* Count what you matched: a minimum over no runs is zero violations. */
    t('there are Urdu and Arabic words to read — ' + runs + ' runs on ' + looked + ' page loads',
      runs >= 300 && looked === 18, runs + ' runs, ' + looked + ' loads');
    t('none of them carries letter-spacing',
      tracked.length === 0, tracked.slice(0, 6).join(' | ') + (tracked.length > 6 ? ' … and ' + (tracked.length - 6) + ' more' : ''));
    t('and none is slanted — Arabic script has no italic, a browser would only fake one',
      italic === 0, italic + ' italic runs');
  }

  t('nothing threw along the way', threw.length === 0, threw.join(' | '));
} finally {
  await browser.close();
  server.close();
}

console.log('\n' + (failed.length ? 'FAIL (' + failed.length + '): ' + failed.join(', ')
                                  : 'PASS (' + passed + ')'));
process.exit(failed.length ? 1 : 0);
