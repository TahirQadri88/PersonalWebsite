/* Tests for the editor's writing box.  Run with:  node test/editor.mjs

   Not part of the website. The site is still plain static files with no
   build step; this drives a real browser over them, the way worker/test.mjs
   drives the Worker. Needs Playwright:  npm i -D playwright

   Why this exists. The check that ran before every commit for months
   loaded admin.html, measured that it did not scroll sideways at five
   widths, and ran an accessibility pass. It never typed a character into
   the writing box, never pressed a toolbar button, never exported a post
   and read it back. So it was thorough about how the editor looked and
   silent about what it did, and three bugs lived in that silence for
   weeks — the Script buttons clearing a block's language instead of
   setting it, a heading ignoring the script marked on it, and a publish
   grown larger than the Worker would accept. Each was found by the
   author, mid-sentence, in a piece they were trying to write.

   Everything here is a behaviour someone relies on to write a post. */

import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4321);

/* Playwright is a developer's tool, not a dependency of anything the site
   serves. Where it lives varies — beside this folder, or installed once
   for the whole machine — so try both, and say so plainly rather than
   throwing a module-resolution error at whoever runs this. `require`
   rather than `import`: it will resolve a package folder by its own
   package.json, which an ES import refuses to do. */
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

/* ---- the site, with one thing stood in for ---------------------------

   admin.js as shipped signs in against Firebase, which wants a real
   password from a real person. There used to be a second door: blanking
   the key dropped the editor back to a passphrase latch, and a known hash
   opened it. That latch is gone — it was a fail-open with a crackable
   hash in a public repository — so the way in here is the one the real
   editor uses once a sign-in has happened: the gate's own session
   shortcut, planted before the page runs.

   `plantSession` below is what every test comes in through. It is not a
   weaker check stood in for a stronger one; it is the state a signed-in
   author's browser is actually in, and `freshToken` reads the planted ID
   token exactly as it would a real one. What is NOT tested this way is
   the sign-in itself, which needs Google — said plainly rather than left
   to look covered.

   Served from memory rather than copied to a temp folder: the repository
   is never written to, so a test that dies half way leaves nothing
   behind to clean up or to commit by accident. */
const overlay = new Map();

async function patchedAdminJs() {
  const source = await readFile(join(ROOT, 'admin.js'), 'utf8');
  /* The one stand-in. BACKEND is only set over https on an admin.* host,
     which a test server is not, and without it the publish path goes
     straight to GitHub instead of the Worker — so the answer the Worker
     gives when nothing differs is unreachable, and that answer is exactly
     what the tests below are about. */
  const out = source.replace(/var BACKEND = [^;]+;/, "var BACKEND = '/publish';");
  if (!out.includes("var BACKEND = '/publish';")) {
    throw new Error('could not stand in for the backend — admin.js has changed shape');
  }
  return out;
}

/* The two keys the gate's shortcut reads, planted on whatever origin the
   page is about to load from. `addInitScript` rather than an `evaluate`
   after the fact, so they are there before admin.js runs and the page
   opens straight into the editor — and as an IIFE, because that script
   is run as a SCRIPT: a bare arrow function would be an expression that
   evaluates to a function and is never called, which this file has
   already been bitten by once on the Save-Data seed. */
const PLANTED_TOKEN = 'planted-id-token';
async function plantSession(target) {
  await target.addInitScript(`(() => {
    try {
      sessionStorage.setItem('editor-firebase-session', JSON.stringify({
        idToken: ${JSON.stringify(PLANTED_TOKEN)},
        refreshToken: 'planted-refresh',
        expiresAt: Date.now() + 3600000,
        email: 'tests@example.invalid'
      }));
      sessionStorage.setItem('editor-open', '1');
    } catch (error) { /* private mode */ }
  })();`);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.xml': 'application/xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };

function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    if (path.includes('..')) { res.writeHead(400).end(); return; }
    if (overlay.has(path)) {
      res.writeHead(200, { 'content-type': MIME[extname(path)] || 'text/plain', 'cache-control': 'no-store' });
      res.end(overlay.get(path));
      return;
    }
    const file = join(ROOT, path);
    if (!existsSync(file)) { res.writeHead(404).end('not here'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  });
  return new Promise((ok) => server.listen(PORT, () => ok(server)));
}

/* ---- saying what happened -------------------------------------------- */

let passed = 0;
const failed = [];
function t(name, ok, detail) {
  if (ok) { passed++; console.log('  ✓ ' + name); }
  else { failed.push(name); console.log('  ✗ ' + name + (detail ? '\n      ' + detail : '')); }
}

/* ---- reaching into the box ------------------------------------------- */

const POST = 'kitabein-mashin-ki-khurak';

/* The export dialog opens at once and fills in two stages: the pages and
   content.js are there immediately, and the link-preview cards arrive
   when thirty-odd canvases have finished drawing. Every read below used
   to sleep 800 or 900ms and hope, which failed about one run in two on a
   slower container — *its own share card is drawn for it* with no card in
   the export at all, passing on re-run.

   `#export-summary` already says which stage it is in: it reads "Drawing
   the link-preview cards…" until `buildCardFiles` settles and is then
   rewritten, either with the count or — since today — with the reason it
   could not. So the signal exists and was simply not being waited on. A
   sleep that is usually long enough is a flake with a timer on it, and
   this file's own rule is that a guard which fails for its own reasons is
   worse than none. */
async function exported(page) {
  await page.waitForSelector('#out-pages section', { timeout: 30000 });
  await page.waitForFunction(
    () => !/Drawing the link-preview cards/
      .test(document.getElementById('export-summary').textContent),
    null, { timeout: 60000 }
  );
}

/* The buttons carry their own words for the kinds and the scripts, and a
   drawing for the alignments — so the alignments are found by the label
   read out to a screen reader, which is the only text they have. */
/* Anchored, not a substring: "Heading" is inside "Sub-heading", so a
   loose match would find two of them and act on whichever came first. */
const exactly = (word) => new RegExp('^\\s*' + word + '\\s*$');

/* The toolbar is a mixture: a menu where the answer is one of several
   and worth reading back, a button where it is on or off. A test should
   say what it wants set, not which kind of control happens to set it —
   so this finds either and uses it the right way. */
async function use(page, row, word) {
  const button = row.locator('.writing-tool', { hasText: exactly(word) });
  if (await button.count()) { await button.click(); await page.waitForTimeout(110); return; }
  const menu = row.locator('.writing-menu').filter({ has: page.locator('option', { hasText: exactly(word) }) }).first();
  if (!(await menu.count())) throw new Error('no control named ' + word);
  await menu.selectOption({ label: word });
  await page.waitForTimeout(110);
}

/* What a menu is showing, for the tests that read a control back. */
async function showing(page, row, label) {
  const menu = row.locator(`.writing-menu[aria-label="${label}"]`);
  return menu.evaluate((el) => el.options[el.selectedIndex].textContent.trim());
}
const alignButton = (row, which) => row.locator(`.writing-tool[aria-label="${which}"]`);

/* Every row has a writing box; only the open one is on screen, so each
   of these reaches for the box inside the row that is open rather than
   the first in the document, which belongs to a row nobody has touched. */
const OPEN_CANVAS = '.admin-row[open] .writing-canvas';

/* The block the caret is in, described the way the file will record it. */
const CARET = () => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  const sel = window.getSelection();
  let node = sel && sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
  while (node && node.parentNode !== canvas) node = node.parentNode;
  if (!node || node.nodeType !== 1) return null;
  const style = getComputedStyle(node);
  return { tag: node.tagName, cls: node.className, dir: node.getAttribute('dir'),
           lang: node.getAttribute('lang'), font: style.fontFamily, align: style.textAlign };
};

async function openEditor(page) {
  await page.goto(`http://127.0.0.1:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(150);
  await page.waitForSelector('.admin-row');
  const row = page.locator('.admin-row').filter({ hasText: POST }).first();
  await row.locator('summary').click();
  await row.locator('.writing-canvas').waitFor();
  await page.waitForTimeout(400);
  return row;
}

/* Put the caret in a chosen line, so a test can say which one it means
   rather than trusting whatever the last Enter happened to leave behind
   — Enter carries the script of the line above onto the new one, so
   "the end of the piece" is not a known starting state. */
async function caretInto(page, within, atEnd) {
  const found = await page.evaluate(([sel, end]) => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const block = canvas.querySelector(sel);
    if (!block) return false;
    const range = document.createRange();
    range.selectNodeContents(block);
    range.collapse(!end);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    canvas.focus();
    return true;
  }, [within, !!atEnd]);
  if (!found) throw new Error('no line matching ' + within);
  await page.waitForTimeout(60);
}

/* A fresh block at the end of the piece, with the given words in it. */
async function newBlock(page, text) {
  await page.locator(OPEN_CANVAS).click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type(text);
  await page.waitForTimeout(80);
}

/* ---- the tests -------------------------------------------------------- */

const server = await serve();
overlay.set('admin.js', await patchedAdminJs());

/* One name mapped, for one group. `insecureOrigin` in admin.js asks the
   browser `isSecureContext`, which is true for https, for `file://` AND
   for http on a loopback host — that last one deliberately, since the
   editor has to be opened over http to read a post's page back and
   `python -m http.server` is the documented way. So every test here, on
   127.0.0.1, is a SECURE context, and a guard for the insecure case
   cannot be written against this server as it stands: it would pass
   whatever the code did.
   `editor.test` is a reserved TLD that resolves nowhere real, pointed at
   the same server. Same files, same port, non-loopback host — which is
   the one thing that makes the context insecure. */
const browser = await chromium.launch({
  args: [`--host-resolver-rules=MAP editor.test 127.0.0.1`]
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
/* Fonts are somebody else's server and nothing here depends on the glyphs
   arriving — only on which family the stylesheet asks for, which is
   readable whether or not the file loads. */
await context.route('https://fonts.g**', (r) => r.abort());
/* Every page in this context opens straight into the editor. See
   `plantSession` above for why this is the way in rather than a latch. */
await plantSession(context);
const page = await context.newPage();
const jsErrors = [];
page.on('pageerror', (e) => jsErrors.push(e.message));
/* The editor asks before you leave with work in hand. Dismissing that
   one cancels the navigation, which reads later as the page refusing to
   load; every other dialog is something nobody asked for.

   Except one, now: the Link control asks for an address with `prompt`,
   which is the one dialog a phone draws itself. `answerPrompt` is the
   slot a test fills just before pressing it. One handler rather than a
   `page.once` beside this one — two handlers both answer, and the
   second throws *Cannot accept dialog which is already handled*, which
   kills the run and reads like the editor misbehaving.

   The slot is cleared as it is used, so a prompt nobody expected still
   lands in `jsErrors` and still fails the run. A permanent "accept
   every prompt" would have made that impossible to see. */
let answerPrompt = null;
page.on('dialog', async (d) => {
  if (d.type() === 'beforeunload') { await d.accept(); return; }
  if (d.type() === 'prompt' && answerPrompt !== null) {
    const reply = answerPrompt;
    answerPrompt = null;
    await d.accept(reply);
    return;
  }
  jsErrors.push('unexpected dialog: ' + d.message());
  await d.dismiss();
});

let row = await openEditor(page);

/* ---- the generator agrees with the repository -----------------------

   content.js and index.html are both written by this editor, and both are
   committed. If what it writes today differs from what is in the branch,
   every publish carries files nobody edited — and worse, the reverse is
   invisible: a generator quietly drifting from the committed page is only
   found when someone reads a diff.

   So this runs first, before any test below has typed a character. Once
   they have, "unchanged" is no longer the question. */
console.log('\nwhat the editor writes, against what is committed');
{
  await page.click('#export');
  await exported(page);
  const made = await page.evaluate(() => {
    const at = (path) => {
      const s = [...document.querySelectorAll('#out-pages section')]
        .find((x) => x.querySelector('h3').textContent.trim() === path);
      return s ? s.querySelector('textarea').value : null;
    };
    return { content: document.getElementById('out-content').value,
             home: at('index.html'),
             fatawa: at('fatawa/index.html'),
             author: at('author/index.html'),
             sitemap: document.getElementById('out-sitemap').value };
  });
  const onDisk = {
    content: await readFile(join(ROOT, 'content.js'), 'utf8'),
    home: await readFile(join(ROOT, 'index.html'), 'utf8'),
    fatawa: await readFile(join(ROOT, 'fatawa/index.html'), 'utf8'),
    author: await readFile(join(ROOT, 'author/index.html'), 'utf8')
  };
  t('the content.js it writes is the content.js in the branch',
    made.content === onDisk.content,
    made.content === onDisk.content ? '' : firstDifference(onDisk.content, made.content));
  t('the index.html it writes is the index.html in the branch',
    made.home === onDisk.home,
    made.home === onDisk.home ? '' : firstDifference(onDisk.home, made.home || ''));
  /* The two landing pages, generated whole from content.js the way a
     work's page is. The same guard as the two above and for the same
     reason: the builder and the committed file are two copies of one
     thing, and nothing else would say when they parted.

     They are checked *here*, in the Files… dialog, deliberately. That
     dialog and filesToCommit are two separate lists of what a publish
     writes, and the landing pages were added to the second and not the
     first — so wherever there is no Worker to publish through, which is
     every address but one, the editor handed over everything except the
     two new pages. Reading them from the dialog is what makes that
     divergence fail rather than pass quietly. */
  t('the fatawa page is offered at all', made.fatawa !== null,
    'Files… did not offer fatawa/index.html — a publish writes it and this dialog does not');
  t('  …and is the fatawa page in the branch', made.fatawa === onDisk.fatawa,
    made.fatawa === onDisk.fatawa ? '' : firstDifference(onDisk.fatawa, made.fatawa || ''));
  t('the author page is offered at all', made.author !== null,
    'Files… did not offer author/index.html — a publish writes it and this dialog does not');
  t('  …and is the author page in the branch', made.author === onDisk.author,
    made.author === onDisk.author ? '' : firstDifference(onDisk.author, made.author || ''));
  /* Every page the editor builds, not only the four above. A record
     added to content.js by hand gets its page by hand too, and the two
     can part without anything saying so: this suite's first run in CI
     found posts written outside the editor missing the language links it
     writes, and a homepage strip a record behind. A publish would have
     rewritten all of them silently, as files nobody edited.

     Post pages are part of this. The editor builds a post's page around
     the writing it reads back from the page, so a post the editor would
     write differently is a post that has drifted. Share cards are left
     out deliberately: they are canvas JPEGs, and a newer Chromium encodes
     the same drawing to different bytes. */
  const built = await page.evaluate(() => [...document.querySelectorAll('#out-pages section')]
    .filter((x) => x.querySelector('textarea'))
    .map((x) => [x.querySelector('h3').textContent.trim(), x.querySelector('textarea').value])
    .filter(([path]) => /^(works|posts|apps)\//.test(path)));
  const drifted = [];
  for (const [path, text] of built) {
    let disk = null;
    try { disk = await readFile(join(ROOT, path), 'utf8'); } catch { /* reported below */ }
    if (disk !== text) drifted.push(path + (disk === null ? ' (not in the branch)' : ': ' + firstDifference(disk, text).split('\n')[0]));
  }
  /* Count what you matched: a comparison over no pages passes. */
  t('every work, post and app page it builds is the page in the branch — ' + built.length + ' of them',
    built.length >= 30 && drifted.length === 0,
    drifted.length ? drifted.join('\n      ') + '\n      node tools/build-pages.mjs rewrites them as a publish would' : 'only ' + built.length + ' pages offered');
  /* The library's own source files, the same way: one json per record,
     the order in records/_library.json, and the posts' words in
     search-index.js. Generated by this editor and committed, so the two
     copies are held together here as content.js is above — and counted,
     because a dialog that offered none of them would compare nothing. */
  const sources = await page.evaluate(() => [...document.querySelectorAll('#out-pages section')]
    .filter((x) => x.querySelector('textarea'))
    .map((x) => [x.querySelector('h3').textContent.trim(), x.querySelector('textarea').value])
    .filter(([path]) => /^(records\/[^/]+\.json|search-index\.js)$/.test(path)));
  const sourceDrift = [];
  for (const [path, text] of sources) {
    let disk = null;
    try { disk = await readFile(join(ROOT, path), 'utf8'); } catch { /* reported below */ }
    if (disk !== text) sourceDrift.push(path + (disk === null ? ' (not in the branch)' : ': ' + firstDifference(disk, text).split('\n')[0]));
  }
  t('records/ and search-index.js as it writes them are the ones in the branch — ' + sources.length + ' files',
    sources.length >= 30 && sources.some(([p]) => p === 'records/_library.json') &&
      sources.some(([p]) => p === 'search-index.js') && sourceDrift.length === 0,
    sourceDrift.length ? sourceDrift.join('\n      ') + '\n      node tools/build-pages.mjs --content (or --from-records) rewrites them'
      : 'only ' + sources.length + ' offered');
  /* A page in neither the sitemap nor a link from the homepage is
     published and unfindable — the one fault this file has always said
     is worse than an ugly page. */
  t('both landing pages are in the sitemap it writes',
    made.sitemap.includes('<loc>https://tahirqadri.com.pk/fatawa/</loc>') &&
    made.sitemap.includes('<loc>https://tahirqadri.com.pk/author/</loc>'),
    'a landing page is missing its sitemap line');
  /* The two language versions of one essay, joined by `alsoIn`. What
     matters is that the crossing holds from *both* ends: a reader who
     follows the link and finds no way back is worse served than one who
     was never offered it. So both pages are checked, and an unpaired post
     is checked for carrying nothing — the field is opt-in and a page
     without it must be exactly as it was. */
  const pages = await page.evaluate(() => {
    const out = {};
    [...document.querySelectorAll('#out-pages section')].forEach((x) => {
      /* Not every section holds text — a card is a picture. */
      const box = x.querySelector('textarea');
      if (box) out[x.querySelector('h3').textContent.trim()] = box.value;
    });
    return out;
  });
  const en = pages['posts/books-that-arent-coming-back.html'] || '';
  const ur = pages['posts/kitabein-mashin-ki-khurak.html'] || '';
  /* Whichever post has no `alsoIn`, found rather than named — this
     assertion first pointed at a post that was later paired, and went
     red for being out of date rather than for a fault. */
  const soloPath = await page.evaluate(() => {
    const w = (window.siteContent.categories || [])
      .flatMap((c) => c.works || [])
      .find((x) => x.page && /^posts\//.test(x.page) && !x.alsoIn);
    return w ? w.page : '';
  });
  const solo = pages[soloPath] || '';
  /* `../posts/<file>`, not the bare filename it used to be. The old form
     worked only while both ends sat in the same folder — it came off
     `twin.record.page` with `split('/').pop()`, and the moment one end
     was a fatwa, whose file is works/<id>.html derived from its id and
     which has no `page` at all, it wrote `undefined`. Both builders go
     through `site.ownPage` now. Checked by clicking: all four links,
     two posts and the two halves of the vegetarianism ruling, land on
     the page they name. */
  t('a paired post offers the way across, in the language it goes to',
    /class="post-alt"/.test(en) && /اردو میں پڑھیے/.test(en) &&
    /href="\.\.\/posts\/kitabein-mashin-ki-khurak\.html"/.test(en),
    (en.split('\n').find((l) => /post-alt/.test(l)) || 'no post-alt line'));
  t('  …and the far side offers the way back',
    /class="post-alt"/.test(ur) && /Read this in English/.test(ur) &&
    /href="\.\.\/posts\/books-that-arent-coming-back\.html"/.test(ur),
    (ur.split('\n').find((l) => /post-alt/.test(l)) || 'no post-alt line'));
  /* The trap CLAUDE.md names, in one more place: `.urdu` brings
     `text-align: right`, so an Urdu line on an English page needs
     align-left or it lands at the far edge of its own box. */
  t('  …with the Urdu link on the English page pulled to the column',
    /class="text-link urdu align-left"/.test(en),
    (en.split('\n').find((l) => /post-alt/.test(l)) || ''));
  t('  …and a crawler told they are one piece in two languages',
    /hreflang="en"/.test(en) && /hreflang="ur"/.test(en) && /hreflang="x-default"/.test(en) &&
    /hreflang="ur"/.test(ur) && /hreflang="en"/.test(ur));
  t('  …while an unpaired post carries neither the link nor the tags',
    !!solo && !/post-alt/.test(solo) && !/hreflang/.test(solo),
    solo ? soloPath + ' has post-alt or hreflang' : 'no unpaired post found in the export');

  await page.evaluate(() => document.getElementById('export-dialog').close());
  await page.waitForTimeout(150);
}

console.log('\nthe Style buttons');

for (const [word, tag, cls] of [['Heading', 'H2', ''], ['Sub-heading', 'H3', ''],
                                ['Quote', 'BLOCKQUOTE', ''], ['Footnote', 'P', 'footnote']]) {
  await newBlock(page, 'a line');
  await use(page, row, word);
  const at = await page.evaluate(CARET);
  t(`${word} makes a ${tag.toLowerCase()}${cls ? '.' + cls : ''}`,
    at.tag === tag && (!cls || at.cls.split(' ').includes(cls)), JSON.stringify(at));
  t(`  …and the Style menu says so`, await showing(page, row, 'Style') === word);
}

await newBlock(page, 'a line');
await use(page, row, 'Heading');
await use(page, row, 'Text');
t('choosing Text puts a heading back to ordinary text',
  (await page.evaluate(CARET)).tag === 'P');

console.log('\nthe Script buttons');

/* The bug this exists for. Enter carries the script of the block above
   onto the new one, so the button a hand reaches for is often already
   the one the block has. That press has to confirm the script, not take
   it off: taking it off drops the block silently to the language of the
   whole piece, which is read as the wrong line changing font by itself. */
await newBlock(page, 'ایک سطر');
await use(page, row, 'اردو');
const urduOnce = await page.evaluate(CARET);
await use(page, row, 'اردو');
const urduTwice = await page.evaluate(CARET);
t('Urdu once marks the block Urdu', urduOnce.cls.includes('urdu'), JSON.stringify(urduOnce));
t('Urdu twice leaves it Urdu — choosing a script sets, never clears',
  urduTwice.cls.includes('urdu') && urduTwice.dir === 'rtl', JSON.stringify(urduTwice));

await use(page, row, 'عربی');
const swapped = await page.evaluate(CARET);
t('another Script swaps it rather than adding to it',
  swapped.cls.includes('arabic') && !swapped.cls.includes('urdu'), JSON.stringify(swapped));

/* The other half of the same complaint: a script marked on one block
   must not reach the block beside it. */
const neighbours = await page.evaluate(() => {
  const kids = document.querySelector('.admin-row[open] .writing-canvas').children;
  const last = kids[kids.length - 1], before = kids[kids.length - 2];
  return { last: last.className, before: before.className };
});
t('the block before it is untouched',
  !neighbours.before.includes('arabic'), JSON.stringify(neighbours));

console.log('\na block’s own script beats the piece’s');

/* This piece is Urdu, so a heading with nothing marked on it is drawn in
   the Urdu heading face. One marked English has to be drawn in the Latin
   one — it was not, for as long as headings existed: a rule reached
   through the container and a bare tag outranks the block's own class. */
/* A line of the piece itself, carrying no script of its own — so what
   draws it is the piece's language and nothing else. */
await caretInto(page, 'p:not([class])');
await use(page, row, 'Heading');
const urduHeading = await page.evaluate(CARET);
await use(page, row, 'English');
const latinHeading = await page.evaluate(CARET);
t('an unmarked heading in an Urdu piece is drawn in the Urdu heading face',
  /Aslam/.test(urduHeading.font), urduHeading.font);
t('a heading marked English is drawn in the Latin face',
  !/Aslam|Nastaliq|Mehr/.test(latinHeading.font), latinHeading.font);

console.log('\nEnter');

for (const [word, carries] of [['Heading', 'P'], ['Quote', 'BLOCKQUOTE'], ['Footnote', 'P']]) {
  await newBlock(page, 'first');
  await use(page, row, word);
  await use(page, row, 'عربی');
  await page.keyboard.press('Enter');
  await page.keyboard.type('second');
  await page.waitForTimeout(80);
  const next = await page.evaluate(CARET);
  const isFootnote = word === 'Footnote';
  t(`Enter after a ${word} gives ${isFootnote ? 'another footnote' : carries === 'P' ? 'ordinary text' : 'another quote'}`,
    next.tag === carries && (isFootnote ? next.cls.includes('footnote') : !next.cls.includes('footnote')),
    JSON.stringify(next));
  t('  …keeping the script of the line above', next.cls.includes('arabic'), JSON.stringify(next));
}

console.log('\nkind, script and alignment are three separate things');

await newBlock(page, 'a verse');
await use(page, row, 'Quote');
await use(page, row, 'عربی');
await alignButton(row, 'Centre this block').click();
const three = await page.evaluate(CARET);
t('a quotation can be Arabic and centred at once',
  three.tag === 'BLOCKQUOTE' && three.cls.includes('arabic') && three.align === 'center',
  JSON.stringify(three));

console.log('\nwhat a paste is understood to mean');

for (const [pasted, tag, why] of [['*A bold line*', 'H2', 'a whole line in asterisks is a heading'],
                                  ['_An aside_', 'BLOCKQUOTE', 'a whole line in underscores is a quotation'],
                                  ['> Someone said this', 'BLOCKQUOTE', 'a line starting with > is a quotation']]) {
  await newBlock(page, 'x');
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    document.querySelector('.admin-row[open] .writing-canvas')
      .dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, pasted);
  await page.waitForTimeout(120);
  const got = await page.evaluate(() => {
    const kids = document.querySelector('.admin-row[open] .writing-canvas').children;
    return kids[kids.length - 1].tagName;
  });
  t(why, got === tag, 'got ' + got);
}

console.log('\nwhat script a paste is in');

/* The fault this section is for. At the end of a piece whose last line
   is an English citation, Enter carries "English" onto the new block —
   so an Urdu article pasted there landed inside a block marked English
   and set left to right. It rendered in DM Sans, and the space bar
   appeared to walk the caret backwards, because a space typed at the end
   of right-to-left text inside a left-to-right block belongs on the
   other side. Nothing on screen said so: an empty block shows no sign of
   the language it is holding. */

async function pasteInto(page, text) {
  await page.evaluate((t) => {
    const data = new DataTransfer();
    data.setData('text/plain', t);
    document.querySelector('.admin-row[open] .writing-canvas')
      .dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  await page.waitForTimeout(120);
}

/* An empty block that has been handed English by the line above it. */
async function emptyEnglishBlock(page) {
  await newBlock(page, 'x');
  await use(page, row, 'English');
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(60);
}

const URDU = 'اسلامی اسٹاک اسکریننگ میں عموماً مشترکہ سرمایہ کمپنی کے بنیادی کاروبار';
const ARABIC = 'ٱدْعُ إِلَىٰ سَبِيلِ رَبِّكَ بِٱلْحِكْمَةِ وَٱلْمَوْعِظَةِ ٱلْحَسَنَةِ';
const ENGLISH = 'Reservations on conventional Shariah screening of stocks.';

for (const [text, cls, dir, label] of [
  [URDU, 'urdu', 'rtl', 'Urdu pasted into a block marked English comes out Urdu, right to left'],
  [ARABIC, 'arabic', 'rtl', 'an Arabic verse comes out Arabic, not Urdu'],
  [ENGLISH, 'latin', 'ltr', 'English comes out English']]) {
  await emptyEnglishBlock(page);
  await pasteInto(page, text);
  const at = await page.evaluate(CARET);
  t(label, at.cls.split(' ').includes(cls) && at.dir === dir, JSON.stringify(at));
}

/* A whole article at once: the case actually complained about. */
await emptyEnglishBlock(page);
await pasteInto(page, [URDU, ARABIC, ENGLISH].join('\n\n'));
const pasted = await page.evaluate(() => {
  const kids = [...document.querySelector('.admin-row[open] .writing-canvas').children].slice(-3);
  /* The script only — a block may also be carrying an alignment from
     whatever it replaced, which is none of this test's business. */
  return kids.map((k) => ['urdu', 'arabic', 'latin'].find((c) => k.classList.contains(c)) + '|' + k.getAttribute('dir'));
});
t('an article that changes script part way marks each block for itself',
  pasted.join(' ') === 'urdu|rtl arabic|rtl latin|ltr', JSON.stringify(pasted));

/* And the other half of it: a block with words of its own keeps them. */
await newBlock(page, 'ایک جملہ');
await use(page, row, 'اردو');
await pasteInto(page, ' (screening criteria)');
const spliced = await page.evaluate(CARET);
t('an English term pasted into an Urdu sentence leaves the line Urdu',
  spliced.cls.split(' ').includes('urdu') && spliced.dir === 'rtl', JSON.stringify(spliced));

console.log('\nwhat script is being typed');

/* The other half of the same fault, and the one actually complained
   about twice: typing, not pasting. Enter carries the script of the line
   above onto the new block, both Urdu pieces here end in an English
   citation, and so the line after one began marked English and set left
   to right. Urdu typed into it stayed left to right — DM Sans, and a
   space at the end of right-to-left words belonging on the other side of
   them, which is the space bar appearing to go backwards. */

/* Enter at the end of a real English line in the piece, which is how the
   block gets its English marking in life — pressing the English button
   would be the author deciding, and a decision is meant to stick. */
async function typeAfterEnglishLine(page, text) {
  await caretInto(page, 'p.latin', true);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(80);
  /* Spaces between the words but not after the last: the space bar is
     the whole point of this section, and a trailing one is held as
     &nbsp; while editing and trimmed when the piece is written, which
     the round trip further down would then report as a difference this
     test had made. */
  const words = text.split(' ');
  for (let i = 0; i < words.length; i += 1) {
    if (i) await page.keyboard.press('Space');
    await page.keyboard.type(words[i]);
    await page.waitForTimeout(50);
  }
}

await typeAfterEnglishLine(page, 'ایک دو تین');
let typed = await page.evaluate(CARET);
t('Urdu typed under an English line turns the line round',
  typed.cls.split(' ').includes('urdu') && typed.dir === 'rtl', JSON.stringify(typed));
t('  …in Urdu, not Arabic — ی and ک are what tell them apart',
  /Mehr/.test(typed.font), typed.font);

await typeAfterEnglishLine(page, 'إنَّ مِنَ البَيَانِ لَسِحْرًا');
typed = await page.evaluate(CARET);
t('an Arabic sentence typed the same way comes out Arabic',
  typed.cls.split(' ').includes('arabic') && typed.dir === 'rtl', JSON.stringify(typed));

/* And it must stop the moment the author says otherwise. */
await newBlock(page, 'x');
await use(page, row, 'اردو');
await page.keyboard.press('Backspace');
await page.keyboard.type('Alsup');
await page.waitForTimeout(120);
typed = await page.evaluate(CARET);
t('a script chosen by hand is not overruled by what is typed next',
  typed.cls.split(' ').includes('urdu'), JSON.stringify(typed));

/* A line already in the piece was marked deliberately when it was
   written, so editing it must not move it either. */
/* At the end, and with no leading space: a space typed at the very start
   of a block is held as &nbsp; while it is being edited and trimmed when
   the piece is written out, so the round trip below would part over a
   character this test put there rather than anything the editor did. */
await caretInto(page, 'p.latin', true);
await page.keyboard.type('اور');
await page.waitForTimeout(120);
typed = await page.evaluate(CARET);
t('a line read in from the piece keeps the script it was saved with',
  typed.cls.split(' ').includes('latin'), JSON.stringify(typed));

/* The hole that rule left, and the one the author reported. "Keeps the
   script it was saved with" is right for editing an English line, and
   the count above is what keeps it right — three Urdu letters in a
   reference entry do not make it Urdu. But the same guard also held a
   block that had become *nothing but* Urdu left to right for good:
   Enter never made it, so it was never a guess, and no button had been
   pressed. Every Urdu piece here ends in English references, so the
   state is one tap away, and nothing on screen says which script a
   block is holding.

   What it does say is the space bar. Measured across four keystrokes in
   that state the caret went 52, 83, 52, 116 — bouncing between the
   column's left edge and the middle, because a space at the end of
   right-to-left words inside a left-to-right block belongs on the other
   side of them. Read as the space bar deleting the word.

   So the test is the pair, not the single case: mostly Urdu turns, a few
   Urdu words among English do not. */
/* Marked English by hand and then emptied, which is a block nobody made
   by Enter — so `guessed` has never held it and never will. */
await emptyEnglishBlock(page);
for (const word of 'ایک دو تین چار'.split(' ')) {
  if (word !== 'ایک') await page.keyboard.press('Space');
  await page.keyboard.type(word);
  await page.waitForTimeout(50);
}
typed = await page.evaluate(CARET);
t('a line nobody made by Enter, left holding only Urdu, turns round even so',
  typed.cls.split(' ').includes('urdu') && typed.dir === 'rtl', JSON.stringify(typed));

/* And the symptom rather than the class behind it — for which the space
   bar is the only measurement that works, which is the author's own
   report arrived at from the other end.

   Two obvious ones do not. "The first word sits to the right of the
   last" is true in the broken block too — a run of Urdu is laid out
   right to left inside itself wherever it is put — and passed with the
   fault restored, proving nothing. "The first word ends on the block's
   right edge" is confounded by alignment: the block here inherits
   `align-center` from the tests above, so it failed at 682 against 1112
   while being perfectly correct.

   What separates the two states is where a space at the end of the words
   goes. It is a neutral character, so it takes the paragraph's own
   direction: at the left end of the line in an Urdu block, and at the
   right end — past everything just typed — in a block still marked
   English. That is the caret jumping, and it is measured inside one line
   box, so nothing about alignment reaches it. The space is taken back
   off afterwards: a trailing one is held as &nbsp; while editing and
   trimmed when the piece is written, which the round trip below would
   otherwise report as a difference this test had made. */
await page.keyboard.press('Space');
await page.waitForTimeout(60);
const reads = await page.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  let block = window.getSelection().getRangeAt(0).startContainer;
  while (block && block.parentNode !== canvas) block = block.parentNode;
  const node = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null).nextNode();
  const at = (from, to) => {
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    return Math.round(range.getBoundingClientRect().left);
  };
  return { text: node.textContent, words: at(0, 3), space: at(node.length - 1, node.length) };
});
await page.keyboard.press('Backspace');
await page.waitForTimeout(60);
t('  …so a space after the words falls on the far side of them, not this one',
  reads.space < reads.words, JSON.stringify(reads));

/* ---- a typed space is a space, not a no-break space -----------------

   The reported fault, found at last, and in the stylesheet rather than
   in any of this. At `white-space: normal` a typed space is one the
   browser may collapse, so it inserts U+00A0 to protect it instead.
   Down the middle of an Urdu paragraph that leaves a run of no-break
   spaces, and the caret creeps *rightwards* — backwards, in a line that
   reads right to left — until the next letter jumps it forward.

   The assertion is on the character, because that is the cause and it is
   exact. The caret's own drift is measured after it, but a collapsed
   range's geometry is the flakier of the two and it is the character
   that decides. */
{
  await caretInto(page, 'p.urdu, p:not([class])', true);
  const typed = await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    let block = window.getSelection().getRangeAt(0).startContainer;
    while (block && block.parentNode !== canvas) block = block.parentNode;
    return { whiteSpace: getComputedStyle(block).whiteSpace,
             direction: getComputedStyle(block).direction };
  });
  t('the writing box does not let the browser collapse a typed space',
    typed.whiteSpace === 'pre-wrap', JSON.stringify(typed));

  await page.keyboard.type('ایک');
  for (let i = 0; i < 3; i += 1) { await page.keyboard.press('Space'); await page.waitForTimeout(60); }
  const put = await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    let block = window.getSelection().getRangeAt(0).startContainer;
    while (block && block.parentNode !== canvas) block = block.parentNode;
    const text = block.textContent;
    return { nbsp: (text.match(/ /g) || []).length, tail: JSON.stringify(text.slice(-5)) };
  });
  t('  …so pressing it three times leaves three spaces and no no-break space',
    put.nbsp === 0, JSON.stringify(put));
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('Backspace');
  await page.waitForTimeout(80);
}

/* ---- the caret has to survive the box tidying itself ----------------

   `tidy` turns anything that is not one of the blocks — a bare `div`, a
   run of loose text — back into a paragraph, and it runs on every
   keystroke. It replaced the node and restored nothing, so if the caret
   happened to be in that node it was thrown away and the next key landed
   wherever the browser had left the selection.

   Typing normally never reaches it: well-formed blocks leave nothing to
   tidy, which is why typing whole paragraphs a key at a time across all
   twenty-one blocks of a real post never showed it. A soft keyboard
   does reach it — Chrome on Android wraps what you type in a `div` of
   its own when it dislikes the block structure — so the state is made
   here deliberately rather than typed into being. */
for (const [kind, label] of [
  ['div', 'a div the keyboard left behind'],
  ['text', 'loose text at the box\'s own level'],
]) {
  const kept = await page.evaluate((which) => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const node = which === 'div'
      ? Object.assign(document.createElement('div'), { textContent: 'ایک دو تین' })
      : document.createTextNode('ایک دو تین');
    canvas.appendChild(node);
    /* Caret six characters in, which is inside "دو" — a place a restored
       caret can be wrong about without being obviously wrong. */
    const target = node.nodeType === 3 ? node : node.firstChild;
    const range = document.createRange();
    range.setStart(target, 6);
    range.collapse(true);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    canvas.focus();
    /* What every keystroke does, without a keystroke. */
    canvas.dispatchEvent(new InputEvent('input', { bubbles: true }));

    const now = window.getSelection();
    if (!now.rangeCount) return { where: 'nowhere', offset: -1 };
    const at = now.getRangeAt(0);
    let block = at.startContainer;
    while (block && block.parentNode !== canvas) block = block.parentNode;
    /* With the fault present there is no block to measure into — the
       selection is left outside the box entirely — so say so rather than
       throwing, which would report as a crash instead of as the fault. */
    if (!block) return { where: 'outside the box', offset: -1, inCanvas: false };
    const measure = document.createRange();
    measure.selectNodeContents(block);
    try { measure.setEnd(at.endContainer, at.endOffset); } catch (error) {
      return { where: block.nodeName, offset: -1, inCanvas: false };
    }
    return { where: block.nodeType === 1 ? block.tagName : 'loose text',
             offset: measure.toString().length,
             inCanvas: canvas.contains(at.startContainer) };
  }, kind);
  t('the caret survives the box tidying ' + label,
    kept.inCanvas && kept.where === 'P' && kept.offset === 6, JSON.stringify(kept));
}

console.log('\nmarks inside a line');

/* Until now a whole line could be a heading or a quotation and nothing
   smaller could be said, because a block was plain text with nowhere to
   put a mark on three words in the middle of it. */

/* Pick out characters from..to inside the last block, the way a hand
   would drag across them. */
async function pickOut(page, from, to) {
  await page.evaluate(([a, b]) => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const block = canvas.lastElementChild;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null);
    /* The first text node with anything in it, not simply the first.
       Wrapping a run leaves empty text nodes behind — `<b>` around the
       opening word puts one before it — and a range over an empty node
       is a COLLAPSED range. Which does not throw: `execCommand` happily
       sets a pending style on it, nothing moves on screen, and the
       press reports success. Two assertions chased that for a while as
       though the editor were at fault. */
    let node = walker.nextNode();
    while (node && !node.length) node = walker.nextNode();
    const range = document.createRange();
    /* A block with no words in it at all — which happens when
       something upstream has gone wrong and the caret never reached
       the line this was told to pick from. Selecting the block itself
       keeps the run alive so the assertion that is actually about the
       fault can report it.

       It used to throw, and a throw here takes the whole run down with
       a Playwright stack trace naming this helper rather than the
       fault: restoring the divider's caret fix reported no failures at
       all and died four assertions later. That is this file's own
       lesson about a guard that crashes being worse than one that
       fails, in a third place. */
    if (!node) {
      range.selectNodeContents(block);
    } else {
      range.setStart(node, Math.min(a, node.length));
      range.setEnd(node, Math.min(b, node.length));
    }
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    canvas.focus();
    return !!node;
  }, [from, to]);
  await page.waitForTimeout(60);
}

for (const [button, tag, label] of [['B', 'B', 'bold'], ['I', 'I', 'italic'], ['U', 'U', 'underline']]) {
  await newBlock(page, 'one two three');
  await pickOut(page, 4, 7);
  await use(page, row, button);
  await page.waitForTimeout(120);
  const html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t(label + ' marks only the words picked out',
    new RegExp('one <' + tag.toLowerCase() + '>two</' + tag.toLowerCase() + '> three', 'i').test(html), html);
}

for (const [button, cls, label] of [['Smaller', 'text-small', 'a step smaller'],
                                    ['Larger', 'text-large', 'a step larger']]) {
  await newBlock(page, 'one two three');
  await pickOut(page, 4, 7);
  await use(page, row, button);
  await page.waitForTimeout(120);
  let html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t(label + ' wraps the words picked out', html.indexOf('class="' + cls + '"') !== -1, html);
  await use(page, row, 'Normal');
  await page.waitForTimeout(120);
  html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('  …and Normal takes it off again', html.indexOf(cls) === -1, html);
}

/* The marks the site could always show and only the Word importer could
   write: each one wraps exactly the words picked out, in the element the
   published page uses, and the Mark menu reads it back — which is
   `inlineCode` recognising it, the same reading a publish does. Plain
   takes it off again. Counted, so a menu item that silently matched
   nothing cannot pass as a group of zero. */
let newMarks = 0;
for (const [word, made] of [['Gold ink', /one <span class="ink-gold">two<\/span> three/],
                            ['Green ink', /one <span class="ink-moss">two<\/span> three/],
                            ['Highlight', /one <mark>two<\/mark> three/],
                            ['Arabic phrase', /one <span class="arabic-inline" lang="ar" dir="rtl">two<\/span> three/],
                            ['Quran ayah', /one <span class="quran-text" lang="ar" dir="rtl">two<\/span> three/],
                            ['Citation', /one <span class="cite">two<\/span> three/],
                            ['Short citation', /one <span class="cite cite-short">two<\/span> three/]]) {
  await newBlock(page, 'one two three');
  await pickOut(page, 4, 7);
  await use(page, row, word);
  await page.waitForTimeout(120);
  let html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t(word + ' wraps only the words picked out', made.test(html), html);
  t('  …and the Mark menu reads it back', await showing(page, row, 'Mark') === word,
    await showing(page, row, 'Mark'));
  /* The whole line, marks and all — pickOut reaches only the first run. */
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const range = document.createRange();
    range.selectNodeContents(canvas.lastElementChild);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(range); canvas.focus();
  });
  await page.waitForTimeout(60);
  await use(page, row, 'Plain');
  await page.waitForTimeout(120);
  html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('  …and Plain takes it off', html === 'one two three', html);
  newMarks++;
}
t('all seven new marks were tried', newMarks === 7, String(newMarks));

/* A mark inside a mark: Plain over the whole phrase takes both. Unwrapping
   the outer one first collapsed the selection, and the gold inside was
   left standing while the press said done. Found in review. */
await newBlock(page, 'one two three');
await page.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  canvas.lastElementChild.innerHTML = '<mark>one <span class="ink-gold">two</span> three</mark>';
  const range = document.createRange();
  range.selectNodeContents(canvas.lastElementChild.firstChild);
  const sel = window.getSelection();
  sel.removeAllRanges(); sel.addRange(range); canvas.focus();
});
await page.waitForTimeout(60);
await use(page, row, 'Plain');
await page.waitForTimeout(120);
{
  const html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('Plain over a highlighted phrase takes the gold word inside it off too', html === 'one two three', html);
}

/* The two inks are one choice, not two layers: green over gold swaps. */
await newBlock(page, 'one two three');
await pickOut(page, 4, 7);
await use(page, row, 'Gold ink');
await page.waitForTimeout(120);
await use(page, row, 'Green ink');
await page.waitForTimeout(120);
{
  const html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('green chosen over gold swaps the ink rather than nesting it',
    /one <span class="ink-moss">two<\/span> three/.test(html) && html.indexOf('ink-gold') === -1, html);
}

/* ---- a control acts on what was picked out, whoever has focus now ----

   Reported as the Size menu not changing the size of an inline citation,
   and not reproduced here — on this container, in headless Chromium,
   opening the menu leaves the words selected and the mark lands. What is
   NOT in doubt is the asymmetry in the source that the report points at:
   a toolbar button acts on `mousedown` and calls `preventDefault`, with
   a comment saying in as many words that by the time `click` fires the
   box has lost the selection — while a `<select>` has no such defence,
   because its popup is the platform's and takes focus how it likes.

   So the box holds the last range that was inside it and every action
   restores that range before doing anything, which makes the question of
   who has focus moot rather than answered per-control. These two
   assertions measure that, by taking the selection away in a way the
   editor cannot defend against: focus is moved OUT of the canvas
   entirely before the menu is used. */
await newBlock(page, 'one two three');
await pickOut(page, 4, 7);
/* Not a click on the menu — a focus somewhere else altogether, which is
   the state the browser's own popup can leave behind. `blur()` on the
   canvas is the strongest form of the fault being guarded: with the
   range no longer held, there is nothing for the menu to act on. */
await page.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  canvas.blur();
  document.getElementById('filter').focus();
});
await page.waitForTimeout(80);
t('the words are picked out and the canvas no longer has focus',
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    return !canvas.contains(document.activeElement);
  }));
await use(page, row, 'Larger');
await page.waitForTimeout(140);
{
  const html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('  …and a size chosen from elsewhere still wraps them',
    /one <span class="text-large">two<\/span> three/.test(html), html);
}

/* The other half, and the half that is the whole complaint: a press that
   does nothing has to SAY it did nothing. Four of the five ways a size
   could fail to apply used to return in silence, which from the outside
   is indistinguishable from the control being broken — which is exactly
   how it was described.

   Collapsed caret, nothing picked out. There is nothing for a size to
   wrap and there never was; what is new is that the bar says so. */
await newBlock(page, 'nothing picked out here');
await page.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  const node = canvas.lastElementChild.firstChild;
  const range = document.createRange();
  range.setStart(node, 5);
  range.collapse(true);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  canvas.focus();
});
await page.waitForTimeout(60);
await use(page, row, 'Larger');
await page.waitForTimeout(140);
{
  const note = (await row.locator('.writing-note').first().textContent()).trim();
  const html = await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML);
  t('nothing is wrapped when nothing was picked out',
    html.indexOf('text-large') === -1, html);
  t('  …and the bar says why rather than going quiet',
    /pick out the words/i.test(note), JSON.stringify(note));
  /* One line, not two. The element was already being created, styled and
     returned by `writingBox` and written to by nobody; a second one added
     beside it would have left the sentence in whichever of them the
     closure happened to hold. */
  t('  …from the one line the bar has',
    await row.locator('.writing-note').count() === 1,
    String(await row.locator('.writing-note').count()));
}

/* And it clears itself: a sentence explaining a failed press must not
   still be sitting there after a press that worked.

   This one passes vacuously with `say` gutted — an always-empty line is
   always clear — so it is a companion to the assertion above and not a
   guard in its own right. Said rather than left for the next reader to
   discover: with both faults restored the run reports exactly two
   failures, *a size chosen from elsewhere still wraps them* and *the bar
   says why rather than going quiet*, and those two are the guard. */
await pickOut(page, 0, 7);
await use(page, row, 'Larger');
await page.waitForTimeout(140);
t('  …and takes the sentence back once a press works',
  (await row.locator('.writing-note').first().textContent()).trim() === '',
  JSON.stringify(await row.locator('.writing-note').first().textContent()));


/* ---- the bar says what the words are really in ----

   Reported as *the size menu is malfunctioning*, straight after the
   selection fix made the first press work — which is why it surfaced
   then and not before.

   `refresh()` was bound to `mouseup` and `focus`. **A phone raises
   neither.** You select with the drag handles, which fire
   `selectionchange`, so after setting one word larger the menu went on
   reading `Larger` while the caret sat in a plain one.

   The second half is the platform's and cannot be patched in the
   handler: a `<select>` fires no `change` event when you pick the value
   it already shows. So a stale `Larger` meant tapping Larger on an
   unsized word ran NOTHING — not the action, and not the note that
   exists to say why nothing happened.

   Which is why keeping the menu honest is the whole fix, and why this
   guard measures the menu rather than the mark: with the mark asserted
   instead it passes in the broken state, because Playwright's
   `selectOption` dispatches `change` whether or not the value moved. The
   harness models the API; a finger models the browser. That is this
   file's own "a test that cannot fail" in a new place, and it is how
   the first version of this guard fooled me. */
await newBlock(page, 'alpha bravo charlie');
/* Select by the words themselves: after a size is applied the block's
   text is split across nodes, so an offset into "the first text node"
   stops meaning what it did. */
async function pickWord(word) {
  await page.evaluate((w) => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const walk = document.createTreeWalker(canvas.lastElementChild, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walk.nextNode())) {
      const at = node.data.indexOf(w);
      if (at !== -1) {
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + w.length);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }
    }
    throw new Error('no such word: ' + w);
  }, word);
  await page.waitForTimeout(80);
}

await pickWord('alpha');
t('the Size menu starts on Normal for unmarked words',
  await showing(page, row, 'Size') === 'Normal', await showing(page, row, 'Size'));
await use(page, row, 'Larger');
await page.waitForTimeout(140);
t('  …applying a size marks the words',
  /<span class="text-large">alpha<\/span>/.test(await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML)));
t('  …and the menu reads back what they are in',
  await showing(page, row, 'Size') === 'Larger', await showing(page, row, 'Size'));

/* The fault. No mouse event is raised here on purpose — this is the
   phone's path, and it is the one the old binding could not see. */
await pickWord('bravo');
t('  …and moving to a plain word puts the menu back to Normal',
  await showing(page, row, 'Size') === 'Normal', await showing(page, row, 'Size'));
/* Because that is true, picking Larger is a real change of value, so a
   real <select> raises `change` and the mark lands. */
await use(page, row, 'Larger');
await page.waitForTimeout(140);
t('  …so the next word can be sized too',
  /<span class="text-large">bravo<\/span>/.test(await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML)),
  await page.evaluate(() =>
    document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML));

/* A press that is already satisfied is not a failure, and used to say
   nothing for that reason — but "nothing happened and nothing was said"
   is the whole complaint the note exists to answer. */
await use(page, row, 'Larger');
await page.waitForTimeout(140);
t('  …and a size already on says so rather than going quiet',
  /already set that way/i.test((await row.locator('.writing-note').first().textContent()).trim()),
  JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));

/* Bold inside Urdu, since Nastaliq has no bold of its own and the page
   answers with the heading face instead of a synthesised smear. */
await newBlock(page, 'ایک دو تین');
await pickOut(page, 4, 6);
await use(page, row, 'B');
await page.waitForTimeout(120);
t('bold works inside an Urdu line too', await page.evaluate(() =>
  /<b>/i.test(document.querySelector('.admin-row[open] .writing-canvas').lastElementChild.innerHTML)));

/* And the marks have to reach the published page, not just the box. */
await newBlock(page, 'published emphasis here');
await pickOut(page, 10, 18);
await use(page, row, 'B');
await page.waitForTimeout(150);


/* ---- the marks a word processor has and this box did not ----

   Raised, lowered, struck through, and the one control that takes every
   mark off again. All four are things a person coming from Word reaches
   for without thinking, and none of them existed.

   Raised is the one with a real job in this library. A post's references
   are numbered in the words themselves — the superscript digits are
   typed as characters, which is why this repository carries a font
   subset patched to draw all ten of them. A `<sup>` numbers anything.

   What is asserted is the MENU READING BACK, not just the tag landing.
   The tag landing says `execCommand` worked, which was never in doubt;
   the menu reading back says `inlineCode` knows the tag and the
   generalised look-up in `refresh()` found it. That look-up used to name
   `s` and `l` literally — with it left as it was, a second inline menu
   silently reports the SIZE of the words instead of its own mark, and
   every assertion about the tag still passes. */
{
  const canvas = OPEN_CANVAS;
  const inner = () => page.evaluate((sel) =>
    document.querySelector(sel).lastElementChild.innerHTML, canvas);

  /* Chromium's `strikeThrough` writes `<strike>`, an older spelling of
     the same thing; other engines write `<s>` and a paste from
     elsewhere can bring `<del>`. All three mean one mark to a reader,
     `inlineCode` stores all three as one, and the file is written back
     as `<s>` whichever arrived — so the box is allowed any of them and
     the PAGE is held to one, below. */
  for (const [word, tags] of [['Raised', ['sup']], ['Lowered', ['sub']],
                              ['Struck', ['s', 'strike', 'del']]]) {
    await newBlock(page, 'see note one here');
    await pickOut(page, 9, 12);
    await use(page, row, word);
    await page.waitForTimeout(140);
    const html = await inner();
    t('"' + word + '" sets the words picked out in <' + tags[0] + '>',
      tags.some((tag) => new RegExp('<' + tag + '[ >]').test(html)), html);
    t('  …and the Mark menu reads it back, so the bar is not lying about it',
      (await showing(page, row, 'Mark')) === word,
      await showing(page, row, 'Mark'));
  }

  /* Raised and lowered must REPLACE each other rather than nest.
     Chromium's `superscript` applied inside a `<sub>` nests, which draws
     a numeral both raised and lowered — and reads as the control being
     broken rather than as two marks being on. */
  await newBlock(page, 'raise then lower');
  await pickOut(page, 0, 5);
  await use(page, row, 'Raised');
  await page.waitForTimeout(120);
  await pickOut(page, 0, 5);
  await use(page, row, 'Lowered');
  await page.waitForTimeout(140);
  {
    const html = await inner();
    t('picking Lowered on a raised run swaps it rather than nesting the two',
      /<sub[ >]/.test(html) && !/<sup[ >]/.test(html), html);
  }

  /* And "Plain", which is the control a paste needs: words arrive
     carrying whatever they were set in somewhere else, and taking four
     marks off one at a time is not an answer. It has to reach the two
     SIZES as well as the tags — `removeFormat` knows nothing about a
     class of ours, so those are unwrapped by hand. */
  await newBlock(page, 'marked up heavily');
  await pickOut(page, 0, 6);
  await use(page, row, 'B');
  await page.waitForTimeout(100);
  await pickOut(page, 0, 6);
  await use(page, row, 'Larger');
  await page.waitForTimeout(100);
  await pickOut(page, 0, 6);
  await use(page, row, 'Raised');
  await page.waitForTimeout(120);
  const dressed = await inner();
  t('a run can carry a tag mark and a size mark at once',
    /<b[ >]/.test(dressed) && /text-large/.test(dressed) && /<sup[ >]/.test(dressed), dressed);
  await pickOut(page, 0, 6);
  await use(page, row, 'Plain');
  await page.waitForTimeout(160);
  {
    const html = await inner();
    t('  …and Plain takes all of them off, the sizes included',
      !/<b[ >]/.test(html) && !/text-large/.test(html) && !/<sup[ >]/.test(html), html);
  }

  /* A mark with no words in it must not reach a FILE, whatever put it
     there. The cleanup above happens in the box, where `removeFormat`
     leaves its empties; this is the second layer, in `inlineToText`,
     which is the one path every block takes on its way out.

     Restoring the fault in that layer alone failed nothing, because
     with the box cleaned there is no empty mark left for it to catch —
     so the layer was a claim with no test behind it. The answer is the
     move the ayn patch already makes for a combination this library
     has not written: put the thing into the page by hand and measure
     it, rather than inventing a way for the editor to produce one.

     The block is taken out again afterwards, and that is not tidiness:
     the round-trip group below compares the box against itself after a
     publish, and an empty mark is present on one side of that
     comparison and deliberately absent on the other. */
  await newBlock(page, 'carries an empty mark');
  await page.evaluate((sel) => {
    const block = document.querySelector(sel).lastElementChild;
    block.appendChild(document.createElement('b'));
    block.appendChild(document.createElement('sup'));
    document.querySelector(sel).dispatchEvent(new Event('input', { bubbles: true }));
  }, canvas);
  await page.waitForTimeout(160);
  t('an empty mark put into the box by hand is really there',
    /<b><\/b>|<sup><\/sup>/.test(await inner()), await inner());
  await page.click('#export');
  await page.waitForSelector('#out-pages section', { timeout: 20000 });
  await page.waitForTimeout(1200);
  {
    const written = await page.evaluate((post) => {
      const sections = Array.from(document.querySelectorAll('#out-pages section'));
      const mine = sections.find((x) => x.querySelector('h3').textContent.includes(post));
      return mine ? mine.querySelector('textarea').value : null;
    }, POST);
    t('  …and no empty mark reaches the file, whatever left it behind',
      typeof written === 'string' && !/<b><\/b>/.test(written) && !/<sup><\/sup>/.test(written),
      typeof written === 'string'
        ? (written.match(/<(\w+)><\/\1>/g) || []).join(' ') || 'none'
        : 'the piece was not written');
  }
  await page.click('#close-dialog');
  await page.waitForTimeout(200);
  await page.evaluate((sel) => {
    const canvasEl = document.querySelector(sel);
    canvasEl.removeChild(canvasEl.lastElementChild);
    canvasEl.dispatchEvent(new Event('input', { bubbles: true }));
  }, canvas);
  await page.waitForTimeout(160);

  /* And with nothing picked out it says so, rather than reporting
     success and doing nothing visible. `execCommand` on a collapsed
     caret sets a PENDING style — the next letter typed comes out
     raised and the press returns true — which from the outside is a
     control that did nothing without a word about why. That is the
     complaint the note line was built for, and a new menu is exactly
     where it comes back. */
  await newBlock(page, 'nothing picked here');
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const walker = document.createTreeWalker(canvas.lastElementChild, NodeFilter.SHOW_TEXT, null);
    let node = walker.nextNode();
    while (node && !node.length) node = walker.nextNode();
    const range = document.createRange();
    range.setStart(node, 3);
    range.collapse(true);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(range);
    canvas.focus();
  });
  await page.waitForTimeout(60);
  await use(page, row, 'Raised');
  await page.waitForTimeout(150);
  {
    const html = await inner();
    t('a mark chosen with nothing picked out wraps nothing',
      !/<sup[ >]/.test(html), html);
    t('  …and the bar says why, instead of reporting a press that did nothing',
      /pick out the words/i.test((await row.locator('.writing-note').first().textContent()).trim()),
      JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));
  }
}


/* ---- a divider and a link, round-tripped ----

   Both are what a fatwa needs and neither existed. A ruling puts a
   break between the question and the answer; a scholarly article cites
   a source that lives at an address.

   A ROUND TRIP, not a reading of the markup, for the reason the list
   guard already gives: `bodyToHtml` fills the published page AND the
   writing box, and the first version of the list work taught it one
   and forgot the other. The markup was perfect and three items came
   back as none. A divider has exactly the same two shapes — `<hr>` in
   the file, `p.rule` in the box — so it can fail exactly the same way. */
{
  const canvas = OPEN_CANVAS;
  const style = row.locator('.writing-menu[aria-label="Style"]');

  await newBlock(page, 'the question above');
  await newBlock(page, 'a line to become the rule');
  await style.selectOption({ label: 'Divider' });
  await page.waitForTimeout(170);
  /* Not `lastElementChild`: inserting a divider leaves a line under it
     to go on writing in, so the rule is the block BEFORE the last. The
     first version of this assertion read the last block and went red
     on correct behaviour — and the behaviour it went red on is the fix
     for the fault the guard below had just found. */
  t('a line can be turned into a divider',
    await page.evaluate((sel) =>
      !!document.querySelector(sel).querySelector('.rule'), canvas),
    await page.evaluate((sel) => document.querySelector(sel).innerHTML.slice(-260), canvas));

  t('  …and a line is left under it to go on writing in',
    await page.evaluate((sel) => {
      const rule = document.querySelector(sel).querySelector('.rule');
      const after = rule && rule.nextElementSibling;
      return !!after && after.getAttribute('contenteditable') !== 'false';
    }, canvas), 'nothing writable under the rule');

  /* A divider carries no words, so turning a line that had some into
     one takes them. That is allowed — undo is one press away — but it
     has to be SAID, or a paragraph vanishing under a press reads as
     the editor eating it. */
  t('  …and the bar says the words went with it, rather than letting them vanish',
    /undo brings that line back/i.test(
      (await row.locator('.writing-note').first().textContent()).trim()),
    JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));

  /* Nothing can be typed into it, because nothing it held would
     survive the file. A block that silently drops what is typed into
     it is this file's own "a button that does not do what it says". */
  t('  …and the caret is kept out of the rule, since it cannot hold words',
    await page.evaluate((sel) =>
      document.querySelector(sel).querySelector('.rule').getAttribute('contenteditable') === 'false',
      canvas), 'editable');

  await newBlock(page, 'and the answer below it');
  await pickOut(page, 4, 10);
  /* `prompt` is the one dialog a phone draws itself, so the control
     uses it — which means the harness has to answer it. One slot read
     by the one handler at the top of this file; a second handler
     registered here answers the same dialog and throws. */
  answerPrompt = 'https://example.org/ruling';
  await use(page, row, 'Link…');
  await page.waitForTimeout(200);
  t('words picked out can be linked',
    /<a [^>]*href="https:\/\/example\.org\/ruling"/.test(
      await page.evaluate((sel) =>
        document.querySelector(sel).lastElementChild.innerHTML, canvas)),
    await page.evaluate((sel) => document.querySelector(sel).lastElementChild.innerHTML, canvas));

  /* The whole piece written out and read back. A link is the one mark
     carrying something besides itself — `OPEN a <href> UNIT <words>
     CLOSE` — so it is the one that can lose half of itself in the
     body text and still look right in the box. */
  await page.click('#export');
  await page.waitForSelector('#out-pages section', { timeout: 20000 });
  await page.waitForTimeout(1200);
  const written = await page.evaluate((post) => {
    const sections = Array.from(document.querySelectorAll('#out-pages section'));
    const mine = sections.find((x) => x.querySelector('h3').textContent.includes(post));
    return mine ? mine.querySelector('textarea').value : null;
  }, POST);
  t('  …and the file carries the divider as an <hr>, not as a paragraph',
    typeof written === 'string' && /<hr>/.test(written) && !/class="rule"/.test(written),
    typeof written === 'string' ? (written.match(/<hr>|class="rule"/g) || []).join(' ') || 'neither'
      : 'the piece was not written');
  t('  …and the link with its address, opening away from the piece',
    typeof written === 'string' &&
      /<a href="https:\/\/example\.org\/ruling" target="_blank" rel="noopener noreferrer">/.test(written),
    typeof written === 'string' ? (written.match(/<a [^>]*>/g) || []).join(' ') || 'no anchor'
      : 'the piece was not written');
  await page.click('#close-dialog');
  await page.waitForTimeout(200);

  /* An address that would run code must never reach a published page.
     The editor writes straight to a file anybody can open, so this is
     the one input here where refusing is the whole job — and refusing
     has to SAY so, or a reader who typed one and saw nothing happen
     concludes the control is broken. */
  await newBlock(page, 'words offered a bad address');
  await pickOut(page, 0, 5);
  answerPrompt = 'javascript:alert(1)';
  await use(page, row, 'Link…');
  await page.waitForTimeout(200);
  {
    const html = await page.evaluate((sel) =>
      document.querySelector(sel).lastElementChild.innerHTML, canvas);
    t('an address that would run code is refused',
      !/<a[ >]/.test(html) && !/javascript:/i.test(html), html);
    t('  …and the bar says why it was refused',
      /not understood/i.test((await row.locator('.writing-note').first().textContent()).trim()),
      JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));
  }

  /* Pressing it again inside a link takes the link off — the same
     toggle Bold has, and the case this control is most often reached
     for after the first press. */
  await newBlock(page, 'linked then unlinked');
  await pickOut(page, 0, 6);
  answerPrompt = 'https://example.org/again';
  await use(page, row, 'Link…');
  await page.waitForTimeout(200);
  await pickOut(page, 0, 6);
  await use(page, row, 'Link…');
  await page.waitForTimeout(200);
  t('pressing Link inside a link takes it off again',
    !/<a[ >]/.test(await page.evaluate((sel) =>
      document.querySelector(sel).lastElementChild.innerHTML, canvas)),
    await page.evaluate((sel) => document.querySelector(sel).lastElementChild.innerHTML, canvas));
}


/* ---- sub-points, and a bigger gap after a block ----

   A ruling is built from points with sub-points under them, and the
   box held every item at one level. A ROUND TRIP again, and here it
   matters more than anywhere: the box keeps items FLAT with a class
   saying which level each is, and the file has to carry real nesting
   — which in HTML means the inner list sits INSIDE the `li` it
   belongs to, not beside it. Two shapes, one function filling both,
   which is exactly how the first list work lost three items. */
{
  const canvas = OPEN_CANVAS;
  const style = row.locator('.writing-menu[aria-label="Style"]');
  const indent = row.locator('.writing-tool[aria-label^="Indent"]');
  const outdent = row.locator('.writing-tool[aria-label^="Move this block back out"]');
  const spacer = row.locator('.writing-tool[aria-label^="Leave a bigger gap"]');

  for (const [words, deep] of [['point one', 0], ['sub point a', 1],
                               ['sub point b', 1], ['point two', 0]]) {
    await newBlock(page, words);
    await style.selectOption({ label: 'Numbered' });
    await page.waitForTimeout(110);
    for (let n = 0; n < deep; n += 1) { await indent.click(); await page.waitForTimeout(110); }
  }
  await newBlock(page, 'and a closing paragraph');

  t('a sub-point is held flat in the box, marked by its level',
    await page.evaluate((sel) => {
      const kids = [...document.querySelector(sel).children];
      const items = kids.filter((k) => k.classList.contains('list-number'));
      return items.length >= 4 &&
        items.slice(-4).map((k) => k.classList.contains('indent-1') ? 1 : 0).join('') === '0110' &&
        !document.querySelector(sel).querySelector('ol, ul');
    }, canvas),
    await page.evaluate((sel) => [...document.querySelector(sel).children]
      .slice(-5).map((k) => k.tagName + '.' + k.className).join(' | '), canvas));

  /* The box numbers its own items, and a sub-point has to start again
     at 1 under each point — one counter would run 1 2 3 4 straight
     through and tell the author their ruling is numbered in a way it
     is not.

     Measured as INK, because `getComputedStyle(el, '::before').content`
     returns the DECLARATION and not the numeral: both sub-points read
     back `counter(writing-sub, urdu) "۔"` whether they draw ۱ and ۲ or
     ۱ and ۱. The first version of this assertion compared those two
     strings, found them equal, and went red on a box that was numbered
     correctly — a test looking at the stylesheet while claiming to look
     at the page. The same lesson the list marker already cost once.

     So the two sub-points' markers are shot and compared byte for
     byte: two different numerals cannot produce the same picture. */
  {
    /* `page`, not `row`: `canvas` is already an absolute selector
       naming the open row, and nesting it under the row locator asks
       for `.admin-row … .admin-row[open] …`, which matches nothing and
       times out thirty seconds later. */
    const items = page.locator(`${canvas} > .list-number`);
    const n = await items.count();
    const shots = [];
    for (const at of [n - 3, n - 2]) {
      const item = items.nth(at);
      /* Into view before measuring: a clip is in VIEWPORT coordinates,
         so a block below the fold is shot as whatever happens to be on
         the screen at those numbers. */
      await item.scrollIntoViewIfNeeded();
      await page.waitForTimeout(80);
      const box = await item.boundingBox();
      /* The marker is the first inline thing in the CONTENT box, which
         in a right-reading block begins where the padding ends — not
         inside the padding. Clipping the padding gives a blank image,
         and two blank images are equal, so the first version of this
         reported the numerals identical on a box that was numbered
         correctly. 144 bytes each was the tell: a solid colour. */
      const pad = await item.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
      shots.push(await page.screenshot({ clip: {
        x: Math.max(0, box.x + box.width - pad - 44),
        y: box.y,
        width: 44,
        height: Math.min(box.height, 44) } }));
    }
    t('  …and the box restarts the sub-numbering under each point',
      !shots[0].equals(shots[1]),
      'the two sub-points draw the same numeral (' + shots[0].length + ' bytes each)');
  }

  /* Two steps and no more, and it says so rather than going quiet —
     a press that does nothing and says nothing cannot be told from a
     broken control. */
  await page.locator(canvas).click();
  await page.keyboard.press('Control+End');
  await page.waitForTimeout(80);
  await spacer.click();
  await page.waitForTimeout(140);
  t('a block can be given a bigger gap after it',
    await page.evaluate((sel) =>
      document.querySelector(sel).lastElementChild.classList.contains('space-below'), canvas),
    await page.evaluate((sel) => document.querySelector(sel).lastElementChild.className, canvas));
  t('  …and the gap is really drawn, not only declared',
    await page.evaluate((sel) => {
      const el = document.querySelector(sel).lastElementChild;
      const now = parseFloat(getComputedStyle(el).marginBottom);
      el.classList.remove('space-below');
      const without = parseFloat(getComputedStyle(el).marginBottom);
      el.classList.add('space-below');
      return now > without + 8;
    }, canvas),
    await page.evaluate((sel) =>
      getComputedStyle(document.querySelector(sel).lastElementChild).marginBottom, canvas));

  /* Written out, served back, opened again. The nesting exists only
     in the file, so this is the only place it can be checked at all. */
  await page.click('#export');
  await page.waitForSelector('#out-pages section', { timeout: 20000 });
  await page.waitForTimeout(1200);
  const written = await page.evaluate((post) => {
    const sections = Array.from(document.querySelectorAll('#out-pages section'));
    const mine = sections.find((x) => x.querySelector('h3').textContent.includes(post));
    return mine ? mine.querySelector('textarea').value : null;
  }, POST);
  await page.click('#close-dialog');
  await page.waitForTimeout(200);

  /* Parsed in the PAGE, not here: this file runs in node, where there
     is no DOM at all. The first version called `document.createElement`
     and the run died with `document is not defined` — which reads like
     the editor throwing and is nothing of the kind. */
  const nested = typeof written === 'string' && await page.evaluate((html) => {
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const inner = holder.querySelector('li ol, li ul');
    return !!inner && inner.querySelectorAll(':scope > li').length === 2;
  }, written);
  t('  …and the file carries the sub-points as a list inside their point',
    nested,
    typeof written === 'string'
      ? (written.match(/<li[^>]*>|<\/li>|<ol[^>]*>|<\/ol>/g) || []).slice(0, 14).join(' ')
      : 'the piece was not written');

  t('  …and the gap after a block survives into the file',
    typeof written === 'string' && /class="[^"]*space-below/.test(written),
    typeof written === 'string' ? (written.match(/class="[^"]*space-below[^"]*"/g) || ['none'])[0]
      : 'the piece was not written');

  /* ---- and back again, which is the direction that matters

     Everything above goes box → file. The other direction is the one
     this repository names as the thing worth the trouble: the author
     opens a finished piece to fix a comma and finds the verse in the
     middle of it has quietly become a paragraph. Two faults restored
     in that direction — `inlineToText` reading a sub-list into the
     words of the point above it, and the depth never written into the
     body — failed **nothing** without this.

     Two earlier attempts at it were both wrong, and both are worth
     keeping because each looks like a reasonable idea:

     - Setting the page's markup into the canvas and raising an edit
       does NOT do it. `changed()` runs `tidy` first, which rebuilds
       the `<ol>` into a paragraph before `htmlToBody` ever sees it, so
       the probe reported 0 items on an editor that was working.
     - Leaving these blocks in the piece for *the piece read back is
       the piece that was written*, near the end of this file, does not
       do it either: a later group reloads the editor, and a reload
       discards a box that was never published. Measured — `before`
       does not contain these words by the time that assertion runs.

     So the round trip is here, where the feature is: write the file,
     serve it back, and OPEN it, which is the real path — fetch, parse,
     `htmlToBody`, `setText`. */
  overlay.set(`posts/${POST}.html`, written);
  const boxBefore = await page.evaluate((sel) =>
    document.querySelector(sel).innerHTML, canvas);
  row = await openEditor(page);
  const boxAfter = await page.evaluate((sel) =>
    document.querySelector(sel).innerHTML, canvas);
  /* The WORDS of each item, not the box's whole innerHTML. That
     comparison was tried and is the wrong quantity in this group: a
     box just typed into legitimately differs from one reloaded from a
     file, and every difference it found was correct behaviour — a
     `<strike>` normalised to the `<s>` the format stores, an empty
     trailing paragraph the file rightly does not publish, and a
     `style=""` the browser leaves on a non-editable block. Three
     excuses in one assertion is the signal that it is measuring
     something other than what it is named for. (It does hold near the
     end of this file, where the box has been reloaded and carries no
     scratch — a vetted assertion in the state it was written for.)

     What this group is about is whether the points come back as the
     points that were written. With the sub-list swallowed into the
     words of the point above it, the first item reads `point one sub
     point a sub point b`. */
  t('  …and opening that page again gives back the same words',
    await page.evaluate((sel) => {
      const items = [...document.querySelector(sel).children]
        .filter((k) => k.classList.contains('list-number'))
        .map((k) => k.textContent.trim());
      return JSON.stringify(items) ===
        JSON.stringify(['point one', 'sub point a', 'sub point b', 'point two']);
    }, canvas),
    JSON.stringify(await page.evaluate((sel) => [...document.querySelector(sel).children]
      .filter((k) => k.classList.contains('list-number'))
      .map((k) => k.textContent.trim()), canvas)));
  t('  …with the points and sub-points still told apart',
    await page.evaluate((sel) => {
      const items = [...document.querySelector(sel).children]
        .filter((k) => k.classList.contains('list-number'));
      return items.length === 4 &&
        items.map((k) => (k.classList.contains('indent-1') ? 1 : 0)).join('') === '0110';
    }, canvas),
    await page.evaluate((sel) => [...document.querySelector(sel).children]
      .filter((k) => k.classList.contains('list-number'))
      .map((k) => k.className).join(' | '), canvas));

  /* Outdent steps back, and refuses past the margin with a word for
     why rather than in silence. */
  await page.locator(canvas).click();
  await page.keyboard.press('Control+End');
  await page.waitForTimeout(80);
  await outdent.click();
  await page.waitForTimeout(140);
  t('Outdent at the margin says so rather than going quiet',
    /already at the margin/i.test(
      (await row.locator('.writing-note').first().textContent()).trim()),
    JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));
  await indent.click();
  await page.waitForTimeout(120);
  await indent.click();
  await page.waitForTimeout(120);
  await indent.click();
  await page.waitForTimeout(140);
  t('  …and Indent stops at two steps, and says that too',
    /two steps in/i.test((await row.locator('.writing-note').first().textContent()).trim()),
    JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));

  /* The six blocks this group wrote come out again. A later group
     counts the lists on the published page and was written against a
     piece holding one; leaving four more items behind made it report
     `3 list of 3 items` and read as a regression in the list work,
     which it is not. A group that adds to the piece has to put the
     piece back. */
  await page.evaluate((sel) => {
    const box = document.querySelector(sel);
    for (let n = 0; n < 6; n += 1) {
      if (box.lastElementChild) box.removeChild(box.lastElementChild);
    }
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }, canvas);
  await page.waitForTimeout(160);
}


/* ---- undo and redo ----

   The box had neither, and that is not a missing convenience. Almost
   every edit in this editor is direct DOM surgery OUTSIDE the browser's
   own undo stack — `setBlockField`, `turn`, `adoptScript`, `tidy`,
   `splitBlock` and `pastePlain` all replace elements wholesale — so
   Ctrl+Z was not merely absent but unpredictable, restoring a state the
   document had never been in.

   Which is why the guard that matters is the one on a STYLE change
   rather than on typing or on Bold. Typing and Bold both go through the
   browser's own stack, so a test of either would pass with our history
   deleted and the key handler removed. Turning a paragraph into a
   heading goes through `setBlockField`, which the browser has no record
   of at all. */
{
  const canvas = OPEN_CANVAS;
  const style = row.locator('.writing-menu[aria-label="Style"]');
  const undo = row.locator('.writing-tool.is-undo');
  const redo = row.locator('.writing-tool.is-redo');
  const tagOfLast = () => page.evaluate((sel) =>
    document.querySelector(sel).lastElementChild.tagName, canvas);
  const textOfLast = () => page.evaluate((sel) =>
    document.querySelector(sel).lastElementChild.textContent.trim(), canvas);

  /* Both controls are found before anything presses one. Without this
     the group does not FAIL when they are missing — it CRASHES, on a
     30-second click timeout that takes the whole run down and reports
     nothing at all. Proved by taking the buttons out: the suite died
     mid-group with a Playwright stack trace and no account of which
     assertion had been broken.

     This repository has written that lesson down once already, about a
     guard that threw inside the page rather than going red. It is the
     same mistake in a different place: a guard that crashes on the
     fault it is for is worse than one that fails, because a crash
     looks like the harness being broken rather than the code. */
  const haveHistory = (await undo.count()) === 1 && (await redo.count()) === 1;
  t('the bar carries an Undo and a Redo at all',
    haveHistory, 'undo: ' + await undo.count() + ', redo: ' + await redo.count());
  if (!haveHistory) {
    t('  …so nothing below this can be measured', false, 'skipped: no history controls');
  } else {

  await newBlock(page, 'a line to promote');
  await page.waitForTimeout(800);          /* let the typing settle into a step */
  await style.selectOption({ label: 'Heading' });
  await page.waitForTimeout(160);
  t('a paragraph turned into a heading is a heading',
    (await tagOfLast()) === 'H2', await tagOfLast());

  await undo.click();
  await page.waitForTimeout(200);
  t('  …and Undo puts it back to a paragraph — an edit the browser never saw',
    (await tagOfLast()) === 'P', await tagOfLast());
  t('  …with the words still there, so it undid the change and not the line',
    (await textOfLast()) === 'a line to promote', await textOfLast());

  await redo.click();
  await page.waitForTimeout(200);
  t('  …and Redo makes it a heading again',
    (await tagOfLast()) === 'H2', await tagOfLast());

  /* A burst of typing is one step, not one step per key. Undoing a
     keystroke at a time would make the control useless on the very
     thing it is most needed for. */
  await style.selectOption({ label: 'Text' });
  await page.waitForTimeout(800);
  await newBlock(page, 'words typed in one go');
  await page.waitForTimeout(900);
  t('a burst of typing is in the box', (await textOfLast()) === 'words typed in one go',
    await textOfLast());
  await undo.click();
  await page.waitForTimeout(220);
  t('  …and one Undo takes the whole burst, not one letter of it',
    (await textOfLast()) !== 'words typed in one go' &&
    !/^words typed in one g/.test(await textOfLast()),
    await textOfLast());

  /* And it says when there is nothing to do, rather than going quiet —
     the same argument the note line settles for the rest of the bar. A
     control that does nothing and says nothing cannot be told from a
     broken one, which is the complaint that whole line exists to
     answer. */
  /* And the keys, which are a second path to the same two functions
     and therefore a second thing that can break on its own. Restoring
     a fault in the key handler alone left every assertion above green,
     because all of them press the buttons — which is the whole reason
     this one is here and not taken as covered.

     `preventDefault` matters as much as the action: letting Ctrl+Z
     through hands the box to the browser's own stack, which has no
     record of the element replacements this editor makes. That is not
     a smaller version of undo, it is a different document. */
  await page.locator(OPEN_CANVAS).click();
  await page.keyboard.press('Control+End');
  await page.waitForTimeout(80);
  await style.selectOption({ label: 'Quote' });
  await page.waitForTimeout(160);
  t('a block turned into a quotation is a quotation',
    (await tagOfLast()) === 'BLOCKQUOTE', await tagOfLast());
  await page.locator(OPEN_CANVAS).click();
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(220);
  t('  …and Ctrl+Z undoes it, so the keys reach the same history the buttons do',
    (await tagOfLast()) !== 'BLOCKQUOTE', await tagOfLast());
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(220);
  t('  …and Ctrl+Y brings it back',
    (await tagOfLast()) === 'BLOCKQUOTE', await tagOfLast());

  /* ---- the empty state, and why this is the LAST thing the group does

     Reaching it means winding the stack all the way back, and that
     rewinds the WHOLE piece — including the marks an earlier group put
     in and a later one reads out of the published page. So everything
     is wound forward again afterwards, and the assertion that says so
     compares the BOX against what was in it beforehand.

     It did not, at first: it asked whether Redo had greyed itself out,
     which is true the moment there is nothing left to redo — including
     when there is nothing left because the stack was thrown away. That
     is exactly what happened. An edit made while the history is wound
     back clears the redo stack, deliberately, the way every editor
     does; the key test above was sitting between the rewind and the
     wind-forward and did precisely that. The piece never came back,
     *the marks reach the published page* failed three groups later,
     and the assertion written to catch that reported success.

     A test that cannot fail is worse than no test, and this one could
     not fail in the state it was written to catch.

     The capture is taken at the TOP of the stack, which is not a
     detail: with one undo still outstanding above it, winding fully
     forward correctly replays that undo and the comparison fails on a
     document that is perfectly restored. It did, once, and reported
     `after 53 presses the box is not what it was` — eighty blocks
     compared, one differing, and that one was the test's own trailing
     keypress. Which is also what proves the restoration is exact
     rather than approximate: the other seventy-nine came back byte for
     byte through fifty-three replays. */
  const before = await page.evaluate((sel) => document.querySelector(sel).innerHTML, canvas);
  while (!(await undo.isDisabled())) { await undo.click(); await page.waitForTimeout(90); }
  t('Undo greys itself out when there is nothing left to undo',
    await undo.isDisabled(), 'disabled: ' + await undo.isDisabled());
  t('  …and the piece really did wind back, so the empty state was reached by undoing',
    (await page.evaluate((sel) => document.querySelector(sel).innerHTML, canvas)) !== before,
    'the box is unchanged after winding all the way back');
  await page.evaluate(() => {
    const b = document.querySelector('.admin-row[open] .writing-tool.is-undo');
    b.disabled = false;
    b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(140);
  t('  …and says so as well, since a phone can press a control mid-swipe',
    /nothing to undo/i.test((await row.locator('.writing-note').first().textContent()).trim()),
    JSON.stringify((await row.locator('.writing-note').first().textContent()).trim()));

  let guard = 0;
  while (!(await redo.isDisabled()) && guard < 300) { await redo.click(); await page.waitForTimeout(70); guard += 1; }
  t('  …and winding all the way forward again puts the piece back exactly',
    (await page.evaluate((sel) => document.querySelector(sel).innerHTML, canvas)) === before,
    'after ' + guard + ' presses the box is not what it was');
  }
}


/* ---- a list survives being published and opened again ----

   A fatwa's answer is a numbered list — the PDFs this library publishes
   are built that way — and the writing box had no lists at all.

   An item is a flat `p` in the BOX and an `li` in the FILE. That
   asymmetry is deliberate: every block in the box is a direct child of
   the canvas, `caretBlock` walks up to it and `tidy` rebuilds anything
   whose tag is not in BLOCK_TAG, so a real list element put in the
   canvas is torn down on the next keystroke.

   Which is the whole reason this guard is a ROUND TRIP rather than a
   reading of the markup. `bodyToHtml` fills both the page and the box,
   and the first version taught it to gather items into an `<ol>` for the
   page and forgot it also fills the box. The generated markup was
   perfect. Written, published and reopened, a three-item list came back
   as **nothing** — 0 items, the words run together into a paragraph. A
   guard that stopped at the markup would have called that correct. */
{
  const canvas = OPEN_CANVAS;
  const style = row.locator('.writing-menu[aria-label="Style"]');
  for (const words of ['پہلی بات', 'دوسری بات', 'تیسری بات']) {
    await newBlock(page, words);
    await style.selectOption({ label: 'Numbered' });
    await page.waitForTimeout(110);
  }
  await newBlock(page, 'اور یہ ایک عام پیراگراف ہے۔');
  t('three points can be set as a numbered list',
    await page.locator(canvas + ' > .list-number').count() === 3,
    String(await page.locator(canvas + ' > .list-number').count()));
  /* Flat in the box, which is what keeps the caret working. */
  t('  …held flat in the box, not nested inside a list element',
    await page.locator(canvas + ' > ol, ' + canvas + ' > ul').count() === 0);

  await page.click('#export');
  await exported(page);
  /* Matched on the section's own FILE NAME, the way the export tests
     above already do it — not on "a section mentioning this post",
     which is several of them: content.js names it, so does the sitemap,
     so does the homepage. The first version of this searched by text,
     picked one of those, and reported `0 lists, 4 items` — the four
     being a nav's `<li>`s. Count what you matched, and match on the
     thing that is unique. */
  const built = await page.evaluate((name) => {
    const section = [...document.querySelectorAll('#out-pages section')]
      .find((s) => s.querySelector('h3') &&
        s.querySelector('h3').textContent.trim() === 'posts/' + name + '.html');
    const box = section && section.querySelector('textarea');
    return box ? box.value : '';
  }, POST);
  t(`  …the generated posts/${POST}.html was found to read`,
    built.length > 500, String(built.length));
  /* ONE list, not three — a run of items is gathered, so a reader is
     told "list, three items" rather than meeting three lists of one.

     Counted inside THIS run's own list, found by the words it was
     written with. Counting every `<ol>` on the page was two lessons
     waiting to be paid for: the generated header is a nav of four
     `<li>`s, which reported seven items for a list of three; and the
     sub-point group above this one leaves a second list in the piece,
     which reported `3 lists` and read as a regression in the gathering
     — when what it actually says is that another group wrote another
     list. Count what you matched, and match on the thing that is this
     run and nothing else. */
  const run = await page.evaluate((html) => {
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const item = [...holder.querySelectorAll('li')]
      .find((li) => li.textContent.includes('پہلی بات'));
    const list = item && item.closest('ol');
    if (!list) return { found: false };
    return { found: true,
             items: list.querySelectorAll(':scope > li').length,
             nested: list.querySelectorAll(':scope > li > ol').length,
             tag: list.outerHTML.slice(0, list.outerHTML.indexOf('>') + 1) };
  }, built);
  t('  …and the published page gathers that run into one list of 3 items',
    run.found && run.items === 3 && run.nested === 0, JSON.stringify(run));
  t('  …with the script on the list as well as on its items, so the ' +
    'numeral sits on the side the words read from',
    run.found && /class="urdu" lang="ur" dir="rtl"/.test(run.tag), run.tag || 'see page');
  await page.evaluate(() => document.getElementById('export-dialog').close());
  await page.waitForTimeout(150);
}

/* ---- a table, made and changed in the box ---------------------------

   Until now a table could only arrive in a post through a Word file, and
   in the box it was held shut. Now the cells take typing and the shape
   changes through the table bar — every change made in the file's own
   model and built again, so these read the box AND the written page. */
console.log('\ntables');
{
  const tableInfo = () => page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const wraps = canvas.querySelectorAll('.table-wrap');
    const wrap = wraps[wraps.length - 1];
    const sel = getSelection();
    let at = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    if (at && at.nodeType !== 1) at = at.parentNode;
    const bar = document.querySelector('.admin-row[open] .writing-table-tools');
    return { tables: wraps.length,
             rows: wrap ? wrap.querySelector('table').rows.length : 0,
             cols: wrap ? wrap.querySelector('table').rows[0].cells.length : 0,
             heads: wrap ? wrap.querySelectorAll('th').length : 0,
             inCell: !!(at && at.closest && at.closest('.table-wrap td, .table-wrap th')),
             bar: !!bar && !bar.hidden,
             note: document.querySelector('.admin-row[open] .writing-note').textContent.trim(),
             html: wrap ? wrap.innerHTML : '' };
  });
  const press = async (action) => {
    await row.locator(`.writing-table-tools [data-table="${action}"]`).dispatchEvent('mousedown');
    await page.waitForTimeout(110);
  };
  await newBlock(page, '');
  await use(page, row, 'Table');
  await page.waitForTimeout(150);
  let now = await tableInfo();
  t('Style → Table inserts a two-by-two table with a heading row',
    now.rows === 2 && now.cols === 2 && now.heads === 2, JSON.stringify(now));
  t('  …with the caret in its first cell and the table bar showing',
    now.inCell && now.bar, JSON.stringify(now));
  t('  …and Style reads Table while the caret is in it',
    await showing(page, row, 'Style') === 'Table', await showing(page, row, 'Style'));

  await page.keyboard.type('Kitab');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Quduri');
  await page.waitForTimeout(120);
  now = await tableInfo();
  t('  …typed words land in the cell, and Enter moves to the cell below',
    /<th[^>]*>Kitab<\/th>/.test(now.html) && /<td[^>]*>Quduri<\/td>/.test(now.html) &&
    now.rows === 2, now.html);

  /* Bold on three letters inside a cell: the cell, not the box, is the
     editing area there, and focusing the box would lose the words. */
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const td = [...canvas.querySelectorAll('.table-wrap')].pop().querySelector('td');
    const range = document.createRange();
    range.setStart(td.firstChild, 0);
    range.setEnd(td.firstChild, 3);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    td.focus();
  });
  await use(page, row, 'B');
  await page.waitForTimeout(120);
  now = await tableInfo();
  t('  …Bold inside a cell marks only the letters picked out',
    /<td[^>]*><b>Qud<\/b>uri<\/td>/.test(now.html), now.html);

  await press('col+');
  now = await tableInfo();
  t('  …+ Column adds one column', now.cols === 3 && now.rows === 2, JSON.stringify(now));
  await press('row+');
  now = await tableInfo();
  t('  …+ Row adds one row', now.rows === 3 && now.cols === 3, JSON.stringify(now));
  await press('row-');
  await press('col-');
  now = await tableInfo();
  t('  …− Row and − Column take one each away again',
    now.rows === 2 && now.cols === 2 && /Kitab/.test(now.html) &&
    /Quduri/.test(now.html.replace(/<[^>]+>/g, '')), JSON.stringify(now));
  await press('head');
  now = await tableInfo();
  t('  …Heading row turns the top row into an ordinary one', now.heads === 0, JSON.stringify(now));
  await press('head');
  now = await tableInfo();
  t('  …and back', now.heads === 2, JSON.stringify(now));

  await use(page, row, 'Heading');
  await page.waitForTimeout(120);
  now = await tableInfo();
  t('  …Style → Heading on a table is refused, and the bar says why',
    now.tables >= 1 && /stays a table/.test(now.note), JSON.stringify(now));

  /* A pasted two-line text stays one line in one cell, and a | and a
     lone > survive being written and read again. */
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const th = [...canvas.querySelectorAll('.table-wrap')].pop().querySelectorAll('th')[1];
    th.focus();
    const range = document.createRange();
    range.selectNodeContents(th);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const data = new DataTransfer();
    data.setData('text/plain', 'Musannif\nul | kitab');
    th.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(150);
  now = await tableInfo();
  t('  …a two-line paste into a cell stays in that cell, as one line',
    /<th[^>]*>Musannif ul \| kitab<\/th>/.test(now.html) && now.rows === 2, now.html);

  await use(page, row, 'اردو');
  await page.waitForTimeout(120);
  {
    const wrapAttrs = await page.evaluate(() => {
      const wrap = [...document.querySelectorAll('.admin-row[open] .writing-canvas .table-wrap')].pop();
      return wrap.getAttribute('lang') + ' ' + wrap.getAttribute('dir');
    });
    t('  …Script → اردو sets the table in Urdu, right to left', wrapAttrs === 'ur rtl', wrapAttrs);
  }

  /* And the page: what the file says, read back off the export. */
  await page.click('#export');
  await exported(page);
  const written = await page.evaluate((name) => {
    const section = [...document.querySelectorAll('#out-pages section')]
      .find((x) => x.querySelector('h3') && x.querySelector('h3').textContent.trim() === 'posts/' + name + '.html');
    return section ? section.querySelector('textarea').value : '';
  }, POST);
  const tableOut = (written.match(/<div class="table-wrap[^"]*" lang="ur"[\s\S]*?<\/div>/) || [''])[0];
  t('  …and the written page has the table, its heading row and the bold',
    /<th scope="col">Kitab<\/th>/.test(tableOut) && /<td><b>Qud<\/b>uri<\/td>/.test(tableOut), tableOut || written.length);
  t('  …with the | kept as a | and no editing attribute left on it',
    /Musannif ul \| kitab/.test(tableOut) && !/contenteditable/.test(tableOut), tableOut);
  await page.evaluate(() => document.getElementById('export-dialog').close());
  await page.waitForTimeout(150);

  /* Delete, and Undo brings it back; then it goes, so the groups after
     this one find the piece as they expect it. */
  await page.evaluate(() => {
    const td = [...document.querySelectorAll('.admin-row[open] .writing-canvas .table-wrap')].pop().querySelector('td');
    td.focus();
    const range = document.createRange();
    range.selectNodeContents(td);
    range.collapse(false);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await page.waitForTimeout(80);
  const before = (await tableInfo()).tables;
  await press('delete');
  now = await tableInfo();
  t('  …Delete table takes it out, and says Undo brings it back',
    now.tables === before - 1 && /Undo brings it back/.test(now.note), JSON.stringify(now));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(160);
  t('  …and Undo does', (await tableInfo()).tables === before, JSON.stringify(await tableInfo()));
  await page.evaluate(() => {
    const td = [...document.querySelectorAll('.admin-row[open] .writing-canvas .table-wrap')].pop().querySelector('td');
    td.focus();
    const range = document.createRange();
    range.selectNodeContents(td);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await page.waitForTimeout(80);
  await press('delete');
}

/* ---- a fatwa's signature, as fields --------------------------------

   کتبہ, الجواب صحيح, the number and the Hijri date, typed into fields on a
   ruling that has a page, and printed as a block of their own under the
   writing — OUTSIDE #post-body, so it is never read back into the words
   and printed twice. A ruling that is only a PDF gets no such fields: its
   page would ignore them. */
console.log('\na fatwa\'s signature');
{
  const RULING = 'insurance-fidelity-liability-travel';
  /* A field's label holds its hint after a dash, so it is found by how
     it begins. */
  const labelled = (r, label) => r.locator('.admin-field').filter({
    has: page.locator('label', { hasText: new RegExp('^\\s*' + label + '(\\s+—|\\s*$)') }) });
  const pdfOnly = page.locator('.admin-row').filter({ hasText: 'zakat-tax-credit' }).first();
  await pdfOnly.locator('summary').click();
  await page.waitForTimeout(300);
  t('a ruling that is only a PDF offers no signature fields',
    await labelled(pdfOnly, 'Fatwa number').count() === 0);
  await pdfOnly.locator('summary').click();

  const ruling = page.locator('.admin-row').filter({ hasText: RULING }).first();
  await ruling.locator('summary').click();
  await ruling.locator('.writing-canvas').waitFor();
  await page.waitForTimeout(400);
  t('a ruling with a page offers Fatwa number, Hijri date, Written by and Endorsed by',
    await labelled(ruling, 'Fatwa number').count() === 1 &&
    await labelled(ruling, 'Hijri date').count() === 1 &&
    await labelled(ruling, 'Written by').count() === 1 &&
    await labelled(ruling, 'Endorsed by').count() === 1);

  const inputAfter = (label) => labelled(ruling, label).locator('input').first();
  await inputAfter('Fatwa number').fill('TF-9999');
  await inputAfter('Hijri date').fill('1 Rajab 1448 AH');
  await ruling.getByRole('textbox', { name: 'Name of the one who wrote it' }).fill('Test Writer');
  await labelled(ruling, 'Endorsed by')
    .getByRole('button', { name: '+ Add a name' }).click();
  await page.waitForTimeout(120);
  await labelled(ruling, 'Endorsed by')
    .getByRole('textbox', { name: 'Name', exact: true }).last().fill('المفتى الشاهد');
  await page.waitForTimeout(200);

  await page.click('#export');
  await exported(page);
  const out = await page.evaluate((name) => {
    const find = (path) => {
      const section = [...document.querySelectorAll('#out-pages section')]
        .find((x) => x.querySelector('h3') && x.querySelector('h3').textContent.trim() === path);
      return section ? section.querySelector('textarea').value : '';
    };
    return { page: find('posts/' + name + '.html'), record: find('records/' + name + '.json'),
             content: document.getElementById('out-content').value };
  }, RULING);
  const block = (out.page.match(/<section class="fatwa-attest"[\s\S]*?<\/section>/) || [''])[0];
  t('  …the page carries the signature, with both names and the number',
    /Test Writer/.test(block) && /المفتى الشاهد/.test(block) && /TF-9999/.test(block) &&
    /1 Rajab 1448 AH/.test(block), block || String(out.page.length));
  {
    const bodyStart = out.page.indexOf('id="post-body"');
    const bodyEnd = out.page.indexOf('</div>', out.page.lastIndexOf('</p>', out.page.indexOf('<section class="fatwa-attest"')));
    const at = out.page.indexOf('<section class="fatwa-attest"');
    t('  …after the writing, not inside it',
      bodyStart > 0 && at > bodyStart && at > bodyEnd && bodyEnd > 0,
      JSON.stringify({ bodyStart, bodyEnd, at }));
  }
  t('  …and the record keeps it as fields, in content.js too and not as [object Object]',
    /"fatwa"/.test(out.record) && /"TF-9999"/.test(out.record) &&
    /fatwa: \{/.test(out.content) && !/\[object Object\]/.test(out.content),
    out.record.slice(0, 400));
  await page.evaluate(() => document.getElementById('export-dialog').close());
  await page.waitForTimeout(150);

  /* Emptied again: no block, no field — the page goes back to exactly
     what is committed, which the comparison with the repository needs. */
  await inputAfter('Fatwa number').fill('');
  await inputAfter('Hijri date').fill('');
  await ruling.getByRole('textbox', { name: 'Name of the one who wrote it' }).fill('');
  await labelled(ruling, 'Endorsed by')
    .getByRole('textbox', { name: 'Name', exact: true }).last().fill('');
  await page.waitForTimeout(200);
  await page.click('#export');
  await exported(page);
  const after = await page.evaluate((name) => {
    const find = (path) => {
      const section = [...document.querySelectorAll('#out-pages section')]
        .find((x) => x.querySelector('h3') && x.querySelector('h3').textContent.trim() === path);
      return section ? section.querySelector('textarea').value : null;
    };
    return { page: find('posts/' + name + '.html'), record: find('records/' + name + '.json') };
  }, RULING);
  t('  …emptied, the block and the field are gone again',
    (after.page === null || !/fatwa-attest/.test(after.page)) &&
    (after.record === null || !/"fatwa"/.test(after.record)), JSON.stringify(after).slice(0, 300));
  await page.evaluate(() => document.getElementById('export-dialog').close());
  await page.waitForTimeout(150);
  await ruling.locator('summary').click();
  await page.waitForTimeout(200);
  /* The post the groups after this one work on is open again. */
  const back = page.locator('.admin-row').filter({ hasText: POST }).first();
  if (!(await back.evaluate((el) => el.open))) await back.locator('summary').click();
  await page.waitForTimeout(300);
}

/* ---- the Site & About panel -----------------------------------------

   The homepage's words are in content.js now, and this is the form that
   edits them. What matters is the whole way through: a word typed into a
   field reaches the generated content.js, and from there the generated
   index.html — three files and two generators between the keystroke and
   the page. Checking only that the field accepts text would prove none
   of it. */
console.log('\nthe Site & About panel');

const panel = page.locator('.admin-group').first();
t('the panel is above the library',
  (await panel.locator('h2').textContent()).startsWith('Site & About'),
  await panel.locator('h2').textContent());

const blocks = await page.locator('.admin-row-plain .admin-row-title').allTextContents();
for (const name of ['The site itself', 'Header links', 'The hero', 'The author',
                    'Contact', 'Footer', 'Categories']) {
  t(`  …with a row for ${name}`, blocks.includes(name), blocks.join(' | '));
}

/* A filter is a search for a record. Leaving the site's own words on top
   of the results would be answering a different question. */
await page.fill('#filter', 'saa-ki');
await page.waitForTimeout(120);
t('  …and it steps out of the way when the library is filtered',
  await page.locator('.admin-row-plain').count() === 0);
t('  …without the filter claiming nothing matched',
  await page.locator('.empty-state').count() === 0);
await page.fill('#filter', 'zzzznothing');
await page.waitForTimeout(120);
t('  …and a filter that really matches nothing still says so',
  await page.locator('.empty-state').count() === 1);
await page.fill('#filter', '');
await page.waitForTimeout(150);

/* Typing into the author's introduction, and following it out. */
const AUTHOR_BLOCK = '.admin-row-plain:has(.admin-row-title:text-is("The author"))';
await page.locator(AUTHOR_BLOCK + ' > summary').click();
await page.waitForTimeout(150);
const headingBox = page.locator(AUTHOR_BLOCK + ' .admin-field:has(label:text-is("Heading")) input');
const headingWas = await headingBox.inputValue();
await headingBox.fill('Abul Laith Muhammad Tahir Qadri An-Naeemi, teacher');
await page.waitForTimeout(120);

/* The Urdu fields are in Nastaleeq and read right to left while they are
   being typed, not only once published. */
const labelBox = page.locator(AUTHOR_BLOCK + ' .admin-field:has(label:text-is("Label")) input');
const script = await labelBox.evaluate((el) => ({
  dir: el.getAttribute('dir'), cls: el.className, font: getComputedStyle(el).fontFamily
}));
t('  …an Urdu field is right to left and in Nastaleeq as it is typed',
  script.dir === 'rtl' && /urdu/.test(script.cls), JSON.stringify(script));

await page.locator(AUTHOR_BLOCK + ' .admin-files button:text("+ Add a paragraph")').first().click();
await page.waitForTimeout(120);
const added = page.locator(AUTHOR_BLOCK + ' .admin-file.is-single textarea').last();
await added.fill('ایک نیا پیراگراف جو صفحے پر آنا چاہیے۔');
await page.waitForTimeout(150);
t('  …a paragraph added to the introduction is in Nastaleeq too',
  /urdu/.test(await added.getAttribute('class') || ''), await added.getAttribute('class'));

/* And out the other end. */
await page.click('#export');
await exported(page);
const reached = await page.evaluate(() => {
  const sections = Array.from(document.querySelectorAll('#out-pages section'));
  const home = sections.find((s) => s.querySelector('h3').textContent.trim() === 'index.html');
  return { content: document.getElementById('out-content').value,
           home: home ? home.querySelector('textarea').value : '' };
});
t('  …an edit reaches the generated content.js',
  reached.content.includes('Abul Laith Muhammad Tahir Qadri An-Naeemi, teacher'));
t('  …and the generated index.html',
  reached.home.includes('Abul Laith Muhammad Tahir Qadri An-Naeemi, teacher'));
t('  …a new paragraph reaches both',
  reached.content.includes('ایک نیا پیراگراف') && reached.home.includes('ایک نیا پیراگراف'));
t('  …and it lands inside the introduction, not loose on the page',
  /<div class="bio-prose[^>]*>[\s\S]*?ایک نیا پیراگراف[\s\S]*?<\/div>/.test(reached.home));
/* content.js is loaded by every visitor. A field that can put an
   apostrophe or a quote into it must not be able to break it. */
/* Editing a record stamps the day it was edited on it, which is what the
   strip on the homepage is ordered by. Stamped here rather than at
   publish time: a publish rewrites every page in the library whether or
   not anything about it changed, so stamping there would mark the whole
   library as new every time and the strip would say nothing. */
{
  const now = new Date();
  const stamp = now.getFullYear() + '-' +
    String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  t('  …and the record typed into earlier carries the day it was edited',
    reached.content.includes('updated: "' + stamp + '"'), stamp);
  /* In the author's own day, not UTC's. Karachi is five hours ahead, so
     a post written before five in the morning used to be stamped
     yesterday.

     This scanned the WHOLE of content.js for yesterday's date and failed
     the day after any real publish: the library legitimately holds
     records the author stamped yesterday, and that says nothing about
     which clock `today()` reads. It is scoped to the record this suite
     edited now.

     And it is a companion rather than a guard, which the comment has to
     say: this container runs on UTC, so a `today()` built from
     `toISOString()` and one built from local parts give the same string
     here and nothing in the run could tell them apart. What it does hold
     is that the stamp is today's at all. */
  const edited = (reached.content.split('id: "' + POST + '"')[1] || '').slice(0, 800);
  t('  …in the day where the editor is, not UTC\u2019s',
    edited.includes('updated: "' + stamp + '"'), stamp);
}

t('  …and the generated content.js still parses after all of that',
  (() => { try { const c = {}; new Function('window', reached.content).call(c, c);
    return !!(c.siteContent && c.siteContent.about); } catch { return false; } })());

/* The dialog is modal — nothing behind it can be clicked while it is
   open, and the restoring below is all behind it. */
await page.evaluate(() => document.getElementById('export-dialog').close());

/* Put back what this section typed. Everything below writes the same
   files out again and compares them with what is committed, and a
   heading left edited here would read as the generator disagreeing with
   the repository when it is only this test still holding a pen. */
await headingBox.fill(headingWas);
await page.locator(AUTHOR_BLOCK + ' .admin-file.is-single:has(textarea) .admin-danger').last().click();
await page.waitForTimeout(150);
await page.locator(AUTHOR_BLOCK + ' > summary').click();
await page.waitForTimeout(120);

/* Filtering rebuilt the library three times just now, and a rebuild
   closes every row that is not in view — the post the tests below write
   into among them. Open it again before carrying on, and only if it is
   shut: a row is a <details>, and clicking an open one closes it. */
if (!(await row.evaluate((el) => el.open))) {
  await row.locator('summary').click();
  await page.waitForTimeout(400);
}
await row.locator('.writing-canvas').waitFor();

console.log('\nwriting it out and reading it back');

/* The strongest thing here. Everything above is built out of the block
   kinds, the scripts and the alignments in combination; if writing the
   page loses any of it, opening the piece again shows something other
   than what was written, and the next publish saves the loss. So: what
   is in the box now, written out, served back, and opened again, has to
   be the same box.

   It is worth this much trouble because the reverse has a name — the
   author opening a finished piece to fix a comma and finding the verse
   in the middle of it has quietly become a paragraph. */
const before = await page.evaluate(() => document.querySelector('.admin-row[open] .writing-canvas').innerHTML);

await page.click('#export');
await page.waitForSelector('#out-pages section', { timeout: 20000 });
await page.waitForTimeout(1200);

const written = await page.evaluate((post) => {
  const sections = Array.from(document.querySelectorAll('#out-pages section'));
  const mine = sections.find((s) => s.querySelector('h3').textContent.includes(post));
  return mine ? mine.querySelector('textarea').value : null;
}, POST);
t('the piece is among the files a publish would write', typeof written === 'string' && written.length > 0);
t('  …with the marks inside its lines, not only in the box',
  /<b>emphasis<\/b>/.test(written || ''), (written || '').slice(0, 0) + 'no <b>emphasis</b> in the written page');

/* Every file the same publish would send, against what the Worker will
   take. This is the check that was missing when the library grew past
   the Worker's own ceiling and publishing stopped for a week. */
const publish = await page.evaluate(() => {
  const sections = Array.from(document.querySelectorAll('#out-pages section'));
  const texts = sections.map((s) => {
    const area = s.querySelector('textarea');
    return { path: s.querySelector('h3').textContent.trim(),
             bytes: area ? new TextEncoder().encode(area.value).length : 0 };
  });
  return { count: texts.length + 2, paths: ['content.js', 'sitemap.xml'].concat(texts.map((x) => x.path)),
           biggest: texts.reduce((a, b) => (b.bytes > a.bytes ? b : a), { bytes: 0 }) };
});
const worker = await readFile(join(ROOT, 'worker/src/index.js'), 'utf8');
const maxFiles = Number(/const MAX_FILES = (\d+)/.exec(worker)[1]);
const maxBytes = eval(/const MAX_FILE_BYTES = ([^;]+);/.exec(worker)[1]);

/* Every path a publish would send, against the list the Worker will
   actually match it with. Counting the files was not enough: one post
   had capitals in its file name and the list had none, so a publish
   carrying it was refused whole, every time, however few files it was.
   A page unwritable to the Worker cannot be found by looking at that
   page — the whole library goes or none of it does — so the check has
   to be every path, not a specimen of each shape. */
const writable = [...worker.matchAll(/^\s*(\/\^.*\$\/),?$/gm)]
  .map((m) => new RegExp(m[1].slice(1, -1)));
t('the Worker\u2019s list of writable paths was read', writable.length >= 5, String(writable.length));
const unwritable = publish.paths.filter((path) => !writable.some((allow) => allow.test(path)));
t('every file a publish sends is one the Worker will write', unwritable.length === 0,
  unwritable.join(', ') + ' \u2014 the publish is refused whole, and every other file with it');
t(`a publish sends ${publish.count} files, and the Worker takes ${maxFiles}`,
  publish.count <= maxFiles, `${publish.count} > ${maxFiles} — publishing is refused outright`);
t(`the largest file is ${Math.round(publish.biggest.bytes / 1024)}KB, and the Worker takes ${Math.round(maxBytes / 1024)}KB`,
  publish.biggest.bytes <= maxBytes, publish.biggest.path);

/* ---- the standfirst, and where it lands -----------------------------

   The line under the title is a field on the record, not the first block
   of the writing, and that is the whole point of it. Written into the
   writing it came out 82 to 95px below the title with the date and the
   cross-language link in between, and the workaround reached for instead
   was to append it to the *title* with a hyphen — which makes the title
   wrap and carries it into the share card, the library row and the tab.

   So what is asserted is the order in the hero: title, standfirst, date.
   The round trip above already proves the field survives a publish,
   which is the other half and the one this file warns about loudest. */
/* ---- no holes in a card's title ------------------------------------

   A share card's title is justified by hand, because a canvas has no
   text-align: every line but the last takes the gap that makes it
   exactly the measure. That is right for a line of seven words and
   ruinous for a line of two, where the whole remainder lands in the one
   gap between them. `Technology Shapes People` put two words on its
   first line, cleared the fill bar at 81%, and opened a gap **7.5 times
   a normal space** — a bar of empty card with a word at each end.
   `Zakat Calculator (v2)` had the same shape and had been shipping that
   way for as long as the card existed.

   Measured off the drawn card rather than off the code that drew it,
   because the code has several paths to a bad layout — the size ladder,
   the fallback when no size passes, the justification itself — and a
   test aimed at any one of them would have missed the others. This
   reads the pixels: inside the title band, find the widest run of
   columns with no ink in them. Across all thirty cards that is 7% of
   the title's own width; the two faults measured 22%.

   It does mean the committed cards are what is judged. That is the
   honest object of the test — they are the files that ship, and a
   publish redraws every one of them. */
console.log('\na card with a hole in its title');

{
  const dir = join(ROOT, 'files/cards');
  const cards = (await readdir(dir)).filter((f) => f.endsWith('.jpg'));
  const data = {};
  for (const f of cards) data[f] = (await readFile(join(dir, f))).toString('base64');
  const holes = await page.evaluate(async (cards) => {
    const out = [];
    for (const [name, b64] of Object.entries(cards)) {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      /* Inside the title band only: the eyebrow sits above it and the
         byline and the domain below, and those two are far apart by
         design — measuring their row would report a hole on every card. */
      const TOP = 170, BOT = 505;
      const d = x.getImageData(0, TOP, img.width, BOT - TOP).data;
      const W = img.width;
      const ink = new Array(W).fill(false);
      for (let yy = 0; yy < BOT - TOP; yy += 1) {
        /* Inside the arch only (x 250–950): outside it the ground is the
           deep green, which is as dark as the ink. */
        for (let xx = 250; xx < 950; xx += 1) {
          const i = (yy * W + xx) * 4;
          /* Dark ink on the cream arch. The red kind label, the gold rule
             and the gold name are all far too warm to pass this. */
          if (d[i] < 90 && d[i + 1] < 90 && d[i + 2] < 90) ink[xx] = true;
        }
      }
      const first = ink.indexOf(true), last = ink.lastIndexOf(true);
      if (first < 0) { out.push({ name, empty: true }); continue; }
      let run = 0, worst = 0;
      for (let xx = first; xx <= last; xx += 1) {
        if (ink[xx]) run = 0; else { run += 1; if (run > worst) worst = run; }
      }
      out.push({ name, pct: Math.round((100 * worst) / (last - first + 1)) });
    }
    return out;
  }, data);

  t(`there are cards to measure — ${holes.length} of them`, holes.length >= 20, String(holes.length));
  t('  …every one has its title drawn, not blank',
    holes.filter((h) => h.empty).length === 0, holes.filter((h) => h.empty).map((h) => h.name).join(', '));
  const gaping = holes.filter((h) => !h.empty && h.pct > 12);
  t('  …and none of them opens a hole in the middle of its title',
    gaping.length === 0,
    gaping.map((h) => h.name + ' ' + h.pct + '%').join(', ') +
    '  (the widest gap inside a title, as a share of the title\'s own width)');
}

console.log('\nthe standfirst');

{
  const hero = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('#out-pages section')];
    const mine = sections.find((x) => /posts\/technology-shapes-people\.html/.test(
      x.querySelector('h3').textContent));
    if (!mine) return null;
    const html = mine.querySelector('textarea').value;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const inOrder = [...doc.querySelectorAll('.work-hero > *')]
      .map((e) => e.className || e.tagName.toLowerCase());
    return { inOrder,
             text: (doc.querySelector('.record-subtitle') || {}).textContent || '',
             lang: (doc.querySelector('.record-subtitle') || {}).getAttribute
                   ? doc.querySelector('.record-subtitle').getAttribute('lang') : null,
             inBody: /record-subtitle/.test((doc.getElementById('post-body') || {}).innerHTML || '') };
  });
  t('a post page carries the standfirst', hero && /For a Muslim/.test(hero.text),
    hero ? JSON.stringify(hero.text.slice(0, 50)) : '(no page)');
  const seq = hero ? hero.inOrder.join(' > ') : '';
  t('  …directly under the title and above the date, with nothing between',
    /record-title[^>]*> record-subtitle[^>]*> work-date/.test(seq), seq);
  t('  …and it is not in the writing, which is where it used to be',
    hero && !hero.inBody, String(hero && hero.inBody));
  t('  …and it takes the language of the piece, not of its own words',
    hero && hero.lang === 'en', String(hero && hero.lang));
}

/* ---- the homepage --------------------------------------------------

   The author's introduction, the hero, the contact lines and the footer
   all live in content.js now, and index.html carries a rendering of them
   between markers the editor writes into. That is the awkward way round
   — drawing them with a script at load would have been three lines — and
   it is the right way round: the introduction is the most-read prose
   about the author on the site, and a crawler, a WhatsApp preview and a
   reader with JavaScript off never run a script.

   So what these check is that the awkward part works: the words go in,
   the marked region comes out holding them, and everything outside the
   markers is left exactly as it was. */
console.log('\nthe homepage');

const home = await page.evaluate(() => {
  const sections = Array.from(document.querySelectorAll('#out-pages section'));
  const mine = sections.find((s) => s.querySelector('h3').textContent.trim() === 'index.html');
  return mine ? mine.querySelector('textarea').value : null;
});
t('index.html is among the files a publish would write', typeof home === 'string' && home.length > 0);

for (const region of ['nav', 'hero', 'about', 'recent', 'contact', 'footer']) {
  t(`  …the ${region} region survives being written`,
    (home || '').includes(`<!-- editor:${region} -->`) &&
    (home || '').includes(`<!-- /editor:${region} -->`));
}

/* The words themselves, out of content.js and into the page — the whole
   point of the exercise. */
const words = await page.evaluate(() => {
  const c = window.siteContent;
  return { label: c.about.label, byline: c.about.bio.byline,
           fact: c.about.bio.facts[0].value, panel: c.about.bio.panels[0].title,
           item: c.about.bio.panels[0].items[0], urdu: c.hero.urdu,
           contact: c.contact.heading, credit: c.footer.credit };
});
for (const [name, text] of Object.entries(words)) {
  t(`  …the ${name} from content.js is in the page`, (home || '').includes(text), text);
}

/* Nothing outside a marker moved. The <head>, the category bar, the
   library and the fatawa panel are hand-written and stay that way. */
for (const untouched of ['<meta property="og:image"', 'id="category-bar"',
                         'id="work-library"', 'id="rulings-library"', '<script src="content.js">']) {
  t(`  …and ${untouched.slice(0, 28)}… is left alone`, (home || '').includes(untouched));
}

/* Serve back what was just written, and open it again. */
overlay.set(`posts/${POST}.html`, written);
row = await openEditor(page);
const after = await page.evaluate(() => document.querySelector('.admin-row[open] .writing-canvas').innerHTML);
t('the piece read back is the piece that was written', after === before,
  after === before ? '' : firstDifference(before, after));

function firstDifference(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return 'they part at character ' + i + ':\n      was:  …' + a.slice(Math.max(0, i - 60), i + 90) +
         '\n      now:  …' + b.slice(Math.max(0, i - 60), i + 90);
}

/* ---- an app ----------------------------------------------------------

   An app is a record with an `app` block on it. It gets a page of its own
   the way a post does, so everything that already walks the library
   reaches it untold — the sitemap line, the share card, the category
   pill, the search — but its page is built from fields rather than
   written, because an app page is a link, a version and a list of what is
   new. Written as prose it would be an essay about an app. */
console.log('\nan app');

const APP = 'zakat-calculator';
{
  const appRow = page.locator('.admin-row').filter({ hasText: APP }).first();
  await appRow.locator('summary').click();
  await page.waitForTimeout(250);
  t('an app row has no writing box — there is no writing in an app',
    await appRow.locator('.writing-canvas').count() === 0);
  t('  …it has the address the app opens at instead',
    await appRow.locator('input[placeholder="https://…"]').count() === 1);
  t('  …a version, the platforms and what is new',
    await appRow.locator('.admin-field:has(label:text-is("Version"))').count() === 1 &&
    await appRow.locator('.admin-field:has(label:text-is("Runs on"))').count() === 1 &&
    (await appRow.locator('.admin-field label').allTextContents()).some((x) => /What.s new/.test(x)));
  await appRow.locator('summary').click();
  await page.waitForTimeout(150);
}

/* ---- what a row puts first ------------------------------------------

   A row is opened to write, or to fix a title. The order in `finish()`
   says so, and a field the order forgets floats to the top instead of
   the bottom — `alsoIn` did, putting the least-used control on a post
   above its Language and Title.

   So the assertion is the rule, not a list of names: nothing a reader
   would not reach for may sit between the row's summary and the writing
   box. Measured on a phone, which is where the scrolling costs. */
console.log('\nwhat a row puts first');

{
  await page.setViewportSize({ width: 390, height: 840 });
  const postRow = page.locator('.admin-row').filter({ hasText: POST }).first();
  /* It may already be open from the tests above — clicking would shut it. */
  if (!(await postRow.evaluate((row) => row.open))) {
    await postRow.locator('summary').click();
  }
  await postRow.locator('.writing-canvas').waitFor();
  await page.waitForTimeout(800);
  const above = await page.evaluate((id) => {
    const row = [...document.querySelectorAll('.admin-row[open]')]
      .find((r) => { const c = r.querySelector('.admin-row-id'); return c && c.textContent === id; });
    const fields = row.querySelector('.admin-fields');
    /* Up to the field that HOLDS the writing box, not to the box itself —
       that field's own label sits above the canvas, so measuring to the
       canvas counts the writing field as being before the writing. */
    const kids = [...fields.children];
    const before = kids.slice(0, kids.findIndex((e) => e.querySelector('.writing-canvas')));
    return { labels: before.map((e) => (e.querySelector('label') || e).textContent.trim().split('—')[0].trim()),
             height: Math.round(before.reduce((sum, e) => sum + e.getBoundingClientRect().height, 0)) };
  }, POST);
  t('only the fields that belong with the title come before the writing box',
    above.labels.join(' | ') === 'Language | Title | Standfirst', JSON.stringify(above));
  /* A budget beside the rule, not a restatement of it. Three fields
     measure 282px — Language, Title and the Standfirst that belongs with
     it — so 300 is the ceiling a fourth cannot pass, whatever it is
     called, which is the half a list of names cannot say. Raised from 250
     deliberately and once: the Standfirst earned its place above the
     writing, where `alsoIn` had not. */
  t('  …so the writing stays within 300px of the top of the row',
    above.height < 300, above.height + 'px');

  /* ---- what the toolbar reaches without a swipe ---------------------

     On a phone the toolbar is one rail that swipes sideways, and that is
     deliberate: stacked, it stood 380px tall on an 820px screen. The
     trade only works if the controls used while writing are on the rail
     to begin with, and Bold, Italic and Underline were not — the two
     menus filled it and U ended 18px past the edge. A piece of Urdu here
     is full of English terms, so those three are reached for constantly;
     Size and Align are not, and stay a swipe away on purpose.

     Measured, not counted, because it is the pixel the rail ends at that
     decides this and no number of controls predicts it. */
  const rail = await page.evaluate(() => {
    const bar = document.querySelector('.admin-row[open] .writing-tools');
    /* The RAIL, not the bar. They were the same box until Undo and Redo
       were pinned beside the rail rather than put in it; measuring the
       bar now measures past the scroller's own right edge, which is the
       pixel that actually decides whether a control needs a swipe. */
    const scroller = bar.querySelector('.writing-rail') || bar;
    const edge = scroller.getBoundingClientRect().right;
    const reach = (sel) => {
      const e = bar.querySelector(sel);
      return e ? Math.round(e.getBoundingClientRect().right - edge) : null;
    };
    /* By name, not by position — the order of the groups is the thing
       under test, so addressing them by position would move with it. */
    const seen = (sel) => {
      const e = bar.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return Math.round(100 * Math.max(0, Math.min(r.right, edge) - r.left) / r.width);
    };
    return { bold: reach('.writing-tool.is-bold'), italic: reach('.writing-tool.is-italic'),
             underline: reach('.writing-tool.is-underline'),
             script: reach('select[aria-label="Script"]'),
             stylePast: reach('select[aria-label="Style"]'),
             styleSeen: seen('select[aria-label="Style"]'),
             /* Undo and Redo are NOT measured against the rail's edge:
                they are outside the scroller, so the question for them
                is whether they are on the SCREEN, which they are by
                construction. What is asserted below instead is that
                they did not end up inside the rail after all. */
             undoInRail: !!bar.querySelector('.writing-rail .writing-tool.is-undo'),
             undoOnScreen: (() => {
               const e = bar.querySelector('.writing-tool.is-undo');
               if (!e) return null;
               const r = e.getBoundingClientRect();
               return Math.round(r.left) >= 0 && Math.round(r.right) <= window.innerWidth;
             })() };
  });
  t('the script and all three emphasis marks are on the rail without a swipe',
    ['script', 'bold', 'italic', 'underline'].every((k) => rail[k] !== null && rail[k] <= 0),
    JSON.stringify(rail) + ' (px past the rail\'s right edge; 0 or less is on it)');

  /* Undo is reached for when something has already gone wrong, which is
     the worst moment to ask somebody to go hunting along a rail. So it
     is not on the rail at all — it sits beside it and cannot be swiped
     away. Both halves are asserted: that it is outside the scroller,
     and that it is really on the screen at 390px. */
  t('  …and Undo is pinned beside the rail, not in it, so no swipe can take it away',
    rail.undoInRail === false && rail.undoOnScreen === true,
    'in the rail: ' + rail.undoInRail + ', on screen: ' + rail.undoOnScreen);

  /* Style is once a section, not once a sentence, so it is allowed to
     want a swipe — but it must be visibly CUT at the edge, or the rail
     reads as a row that ends there and the swipe is something you have
     to already know about.

     This asked for 80% and now asks for a third, and the figure moved
     because the bar did: it carried five groups and now carries six,
     with Undo and Redo pinned ahead of all of them. Measured at 390px,
     Style is 46% visible — it was 80 before the Mark menu and the
     pinned pair, 0% with Mark placed BEFORE Style, which is how the
     ordering below was settled. A third is the floor rather than the
     measurement, with ten points of room.

     What this does NOT protect is the thing above it: a change that
     pushed Underline off the rail would be caught there, not here. This
     one protects the rail looking finished when it is not — and it is
     still named for Style specifically rather than "something is cut",
     because something is always cut and the control that has to be
     findable is this one.

     The rail is now at its limit. The next group added to it will not
     fit, and the answer then is a second row on the phone — the four-row
     stack this file records rejecting was 380px tall; two rows is about
     92 and is a different proposition. Do not buy the width by
     narrowing the buttons: they are already at the tap minimum, and
     that was tried and measured once before. */
  t('  …and Style is visibly cut at the edge, so the swipe is discoverable',
    rail.styleSeen >= 33 && rail.styleSeen < 100,
    rail.styleSeen + '% of Style visible');

  /* And a control has to be able to say what it is holding. Every option
     of every menu must fit the box it is shown in — "One step smaller"
     needed 119px of the 104 a phone gives it, so two of Size's three
     values were shown cut off. */
  const clipped = await page.evaluate(() => {
    const bar = document.querySelector('.admin-row[open] .writing-tools');
    const bad = [];
    bar.querySelectorAll('select.writing-menu').forEach((sel) => {
      const cs = getComputedStyle(sel);
      const span = document.createElement('span');
      span.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:' + cs.font;
      document.body.appendChild(span);
      /* Minus the padding, and minus 18px for the arrow the control draws
         itself — measured off Chromium at this size. */
      const room = sel.getBoundingClientRect().width
        - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 18;
      [...sel.options].forEach((option) => {
        span.textContent = option.textContent;
        const need = span.getBoundingClientRect().width;
        if (need > room) bad.push(sel.getAttribute('aria-label') + ': "' + option.textContent +
          '" needs ' + Math.round(need) + ' of ' + Math.round(room));
      });
      span.remove();
    });
    return bad;
  });
  t('  …and every value a menu can show fits the box showing it',
    clipped.length === 0, clipped.join(' | '));

  await postRow.locator('summary').click();
  await page.waitForTimeout(200);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.waitForTimeout(200);
}

await page.click('#export');
await exported(page);
const appOut = await page.evaluate((id) => {
  const sections = [...document.querySelectorAll('#out-pages section')];
  const mine = sections.find((s) => s.querySelector('h3').textContent.trim() === 'apps/' + id + '.html');
  return { page: mine ? mine.querySelector('textarea').value : null,
           paths: sections.map((s) => s.querySelector('h3').textContent.trim()),
           sitemap: document.getElementById('out-sitemap').value };
}, APP);

t('a publish writes the app its own page under apps/',
  typeof appOut.page === 'string' && appOut.page.length > 0, appOut.paths.join(', '));
t('  …and not a post page as well', !appOut.paths.includes('posts/' + APP + '.html'));
t('  …nor a works page', !appOut.paths.includes('works/' + APP + '.html'));
t('  …the sitemap names it', appOut.sitemap.includes('apps/' + APP + '.html'));
t('  …its own share card is drawn for it',
  appOut.paths.includes('files/cards/' + APP + '.jpg'), appOut.paths.join(', '));

t('  …the page opens the app, away from here',
  /<a class="button button-dark" href="https:\/\/[^"]+"[^>]*target="_blank"[^>]*rel="noopener"/.test(appOut.page || ''),
  (appOut.page || '').slice(0, 0) + 'no offsite open button');
t('  …says which version, and what runs it',
  /<dt>Version<\/dt>/.test(appOut.page || '') && /Apple/.test(appOut.page || ''));
t('  …lists what is new', /What.s new in version/.test(appOut.page || ''));
t('  …calls itself a SoftwareApplication, not an article',
  /"@type":"SoftwareApplication"/.test(appOut.page || '') &&
  !/BlogPosting/.test(appOut.page || ''));
t('  …and its description is there in both scripts',
  /<p[^>]*\burdu\b[^>]*>[^<]*[\u0600-\u06FF]/.test(appOut.page || '') &&
  /zak/.test(appOut.page || ''));
/* An Urdu line inside a left-reading column: `.urdu` sets text-align
   right, so without align-left it sits at the far edge of its own box —
   which on this page is the middle of the screen, away from the English
   line it belongs under. The trap CLAUDE.md names, in a fourth place. */
/* own-edge, not align-left alone: the block is placed at the column's
   start and its words set on their own reading edge. align-left by itself
   pins every line at the left, which means every line *begins* — on the
   right, where Urdu begins — somewhere different. */
t('  …with the Urdu placed at the column and set on its own edge',
  /class="app-tagline align-left own-edge urdu"/.test(appOut.page || '') &&
  /<p class="align-left own-edge urdu"/.test(appOut.page || ''),
  (appOut.page || '').split('\n').filter((l) => /tagline|align-left/.test(l)).join(' | '));
/* And only there. `.own-edge` is scoped to `.urdu`/`.arabic`, so on an
   English paragraph it is a class with no rule behind it — which is what
   it was, on fourteen of them, until the edge was decided per string
   rather than per record. A kind label is short by construction and does
   not take it either. */
t('  …while the English beside it carries no rule it cannot match',
  !/class="align-left own-edge"(?![^>]*\b(urdu|arabic)\b)/.test(appOut.page || '') &&
  !/section-label[^"]*own-edge/.test(appOut.page || ''),
  (appOut.page || '').split('\n').filter((l) => /own-edge/.test(l)).join(' | '));
/* An app is not a piece of writing, so its page carries no Print — the
   same reason a work's page does not. */
t('  …and nothing on it claims to be printable',
  !/id="post-body"/.test(appOut.page || ''));

/* Who stands behind it. On a page about zakāt the تصدیق is the part a
   reader most needs — a calculator two muftis have checked is a
   different thing from one nobody has — so it is fields on the record
   rather than a sentence somebody has to remember to type. */
t('  …it says who presents it, who prepared it and who verified it',
  /<dt>پیشکش<\/dt>/.test(appOut.page || '') &&
  /<dt>تیار کردہ<\/dt>/.test(appOut.page || '') &&
  /<dt>تصدیق<\/dt>/.test(appOut.page || ''));
t('  …each verifier with a name and what they hold',
  ((appOut.page || '').match(/app-attest-name/g) || []).length >= 2 &&
  ((appOut.page || '').match(/app-attest-title/g) || []).length >= 2);
/* Urdu labels set in Urdu. `.bio-facts dt` had to learn this already:
   نام and کنیت were being set in the Latin UI face at 12px with 0.08em
   of tracking, which pulls joined letters apart. */
t('  …with the whole panel marked as Urdu, so it is set in Urdu',
  /<dl class="app-credits urdu" lang="ur" dir="rtl">/.test(appOut.page || ''));
/* Said once. It was a "Built by" cell in the facts row as well until
   تیار کردہ arrived, which said it twice on one page. */
t('  …and does not also repeat who built it in the facts row',
  !/<dt>Built by<\/dt>/.test(appOut.page || ''));

await page.evaluate(() => document.getElementById('export-dialog').close());
await page.waitForTimeout(150);
/* Open only if it is not already — a row is a <details>, and clicking
   the summary of an open one shuts it. */
if (!(await row.evaluate((el) => el.open))) {
  await row.locator('summary').click();
  await row.locator('.writing-canvas').waitFor();
  await page.waitForTimeout(300);
}

/* ---- a publish that changed nothing ----------------------------------

   The Worker is handed the whole library every time and commits only the
   files that differ, so "nothing differed" is a real answer. It is a fine
   answer to a publish made without editing anything, and a bad one to a
   publish made straight after an edit — there it means the edit never
   left the browser. Both used to read as success, in the same green.

   Not hypothetical. An update to a post was published from a tab left
   open since before the site last changed; that tab rebuilt every page
   the old way, which is exactly what was already committed, so nothing
   differed and the editor said so approvingly. The author had no way to
   know the change had not gone out. */

/* The Worker answers here instead of Cloudflare. One route, and what it
   replies with is a variable, so registering it does not stack. */
let workerReply = { files: [] };
await page.route('**/publish', (route) => route.fulfill({
  status: 200, contentType: 'application/json', body: JSON.stringify(workerReply)
}));

async function publishAndRead(page) {
  await page.evaluate(() => {
    const box = document.getElementById('publish-status');
    box.textContent = '';
    box.className = 'admin-status';
  });
  await page.click('#publish');
  /* Drawing every card takes a while, and until it is done the box only
     says what it is doing. Wait for a sentence that is an outcome. */
  await page.waitForFunction(() => {
    const box = document.getElementById('publish-status');
    return box && /did not go out|Nothing had changed|Published |Nothing was published|Fix these first/.test(box.textContent);
  }, null, { timeout: 90000 });
  return page.evaluate(() => {
    const box = document.getElementById('publish-status');
    return { text: box.textContent,
             bad: box.classList.contains('is-bad'),
             good: box.classList.contains('is-good') };
  });
}

console.log('\na publish that committed nothing');

/* Every post's words are read back from its own page as the rows are
   built. Publishing before they arrive is refused, with a sentence
   saying so — which is right, and not what these two are about. */
await page.waitForFunction(
  () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });

const calm = await publishAndRead(page);
t('with nothing edited, a publish that committed nothing says so calmly',
  calm.good && !calm.bad && /Nothing had changed/.test(calm.text), JSON.stringify(calm));

await newBlock(page, 'a line that will not go out');
const lost = await publishAndRead(page);
t('  …after an edit, the same answer is a failure, not a success',
  lost.bad && !lost.good, JSON.stringify(lost));
t('  …and it says plainly that the changes did not go out',
  /did not go out/.test(lost.text), lost.text);
t('  …and names the tab, which is what it usually is',
  /[Rr]eload/.test(lost.text), lost.text);

/* ---- a tab older than the editor the site is serving ------------------

   The same failure, caught before the publish rather than after it. The
   page asks for admin.js again on load and reads the version out of the
   text; here the answer carries a version this tab is not running, which
   is what a tab left open across a deploy would get.

   Routed on the fetch only. The same URL loads the editor itself, and
   answering that with a stub would leave nothing to test. */
/* ---- references that were never marked as footnotes -----------------

   A post's references are the quieter register, and a block that loses
   the footnote mark falls through to the size an Arabic quotation gets:
   23px against a 21px Urdu body, so the references come out **louder
   than the article they annotate**. All seven on one article shipped
   that way, because pasting rich text into the writing box brings the
   words and not the marks.

   test/homepage.mjs could not catch it. It measures every `.footnote`
   against the prose around it, and with the class gone there was nothing
   left to measure — the count fell from sixteen to ten and the assertion
   passed. A guard that inspects only what is marked cannot see what is
   not, which is why this one lives in the editor, where the piece is
   still open and the author can put the mark back.

   Done through the toolbar rather than by reaching into `bodies`: the
   Style menu is how the mark comes off in life, and it is how it went. */
console.log('\nreferences that lost their footnote mark');

{
  const refRow = page.locator('.admin-row').filter({ hasText: 'qawi-aur-ameen' }).first();
  if (!(await refRow.evaluate((r) => r.open))) await refRow.locator('summary').click();
  await refRow.locator('.writing-canvas').waitFor();
  await page.waitForTimeout(900);

  const marked = await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    return [...canvas.children].filter((e) => e.classList.contains('footnote')).length;
  });
  t('the article has references marked as footnotes to begin with', marked === 7, String(marked));

  /* Take the mark off the last one, the way a paste does. */
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const last = canvas.lastElementChild;
    const range = document.createRange();
    range.selectNodeContents(last);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    canvas.focus();
  });
  await page.waitForTimeout(120);
  await use(page, refRow, 'Text');
  await page.waitForTimeout(200);

  const said = await publishAndRead(page);
  t('a reference left unmarked stops the publish',
    /Fix these first/.test(said.text) && said.bad, said.text.slice(0, 120));
  t('  …and says it would be set larger than the prose it annotates',
    /louder|larger than the prose/.test(said.text), said.text.slice(0, 200));
  t('  …and names the remedy and the line it means',
    /Style . Footnote/.test(said.text) && /الشافعي|تفسير/.test(said.text), said.text.slice(0, 260));

  /* Put it back, or every check after this one is measuring a broken post. */
  await page.evaluate(() => {
    const canvas = document.querySelector('.admin-row[open] .writing-canvas');
    const last = canvas.lastElementChild;
    const range = document.createRange();
    range.selectNodeContents(last);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    canvas.focus();
  });
  await page.waitForTimeout(120);
  await use(page, refRow, 'Footnote');
  await page.waitForTimeout(200);
  const restored = await publishAndRead(page);
  t('  …and the publish is allowed again once the mark is back',
    !/Fix these first/.test(restored.text), restored.text.slice(0, 120));
  await refRow.locator('summary').click();
  await page.waitForTimeout(150);
}

console.log('\na tab older than the site');

await page.route('**/admin.js', (route, request) => {
  if (request.resourceType() !== 'fetch') return route.fallback();
  route.fulfill({ status: 200, contentType: 'text/javascript',
    body: "var EDITOR_VERSION = 'a-later-one';" });
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.admin-row');
const staleBox = await page.evaluate(() => new Promise((done) => {
  const box = document.getElementById('worker-status');
  const started = Date.now();
  const look = () => {
    if (!box.hidden && /older copy of the editor/.test(box.textContent)) return done(box.textContent);
    if (Date.now() - started > 5000) return done(box.hidden ? '(nothing shown)' : box.textContent);
    setTimeout(look, 50);
  };
  look();
}));
t('a tab older than the served editor is told so, and told to reload',
  /older copy of the editor/.test(staleBox) && /Reload/.test(staleBox), staleBox);

/* Both checks write into that one box, and both can be true at once —
   this tab is also talking to a /version that is not a Worker. Neither
   may erase the other. */
t('  …without erasing what the Worker check had already said',
  /Worker deployed at/.test(staleBox), staleBox);

/* And when it cannot tell, it says nothing at all. A version check that
   fails must never stand in front of a publish. */
await page.unroute('**/admin.js');
await page.route('**/admin.js', (route, request) => {
  if (request.resourceType() !== 'fetch') return route.fallback();
  route.fulfill({ status: 500, contentType: 'text/plain', body: 'no' });
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.admin-row');
await page.waitForTimeout(2000);
const quietBox = await page.evaluate(() => {
  const box = document.getElementById('worker-status');
  return box.hidden ? '' : box.textContent;
});
t('  …and stays quiet when it cannot tell which version the site serves',
  !/older copy of the editor/.test(quietBox), quietBox);

/* ---- the editor opened where it cannot publish ------------------------

   admin.html is committed, so GitHub Pages serves it at the public
   address as well as the Worker doing so at admin. — and the two copies
   are identical to look at. Only one has a Worker holding the GitHub
   token behind it; the other has to ask for a token, which is how a
   publish came to ask for one nobody had on them, and was read as the
   editor malfunctioning.

   Everything above stands `BACKEND` in as '/publish', because the answer
   the Worker gives is what those tests are about. This one wants the
   opposite: the expression as shipped, which on a test server resolves
   exactly as it does on the public address — empty. */
console.log('\nthe editor opened where it cannot publish');

await page.unroute('**/admin.js');
overlay.set('admin.js', (await patchedAdminJs()).replace(
  "var BACKEND = '/publish';",
  "var BACKEND = location.protocol === 'https:' && /^admin\\./.test(location.hostname) ? '/publish' : '';"));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.admin-row');
await page.waitForTimeout(600);
const publicBox = await page.evaluate(() => {
  const box = document.getElementById('worker-status');
  return box.hidden ? '(nothing shown)' : box.textContent;
});
t('opened where no Worker is, the editor says so on load rather than at the dialog',
  /public copy of the editor/.test(publicBox), publicBox);
t('  …and names the address that needs no token',
  /admin\.tahirqadri\.com\.pk/.test(publicBox), publicBox);

/* And again where the cost actually fell: the dialog opened with an
   empty explanation, on a phone, with the remedy in a README. */
await page.evaluate(() => { document.getElementById('publish').click(); });
await page.waitForTimeout(500);
const dialogSays = await page.evaluate(() => {
  const dialog = document.getElementById('token-dialog');
  if (dialog && dialog.open) return document.getElementById('token-error').textContent || '(empty)';
  const status = document.getElementById('publish-status');
  return '(dialog did not open) ' + (status ? status.textContent : '');
});
t('  …and the token dialog says why it is asking at all',
  /public copy of the editor/.test(dialogSays), dialogSays);
await page.evaluate(() => {
  const dialog = document.getElementById('token-dialog');
  if (dialog && dialog.open) dialog.close();
});

/* ---- and on plain http it must not ask at all -------------------------

   The dialog above is correct where it appears: an https page that has no
   Worker behind it has to ask for a token, and does. Over plain http it
   is a different thing entirely. That page is one anybody on the network
   can rewrite, and the genuine version of it asks for a token that can
   write to the whole repository — so a reader cannot tell the real dialog
   from a planted one, and the real one is asking for the thing worth
   stealing. Found by reading the live site: http://tahirqadri.com.pk/
   answers 200 with no redirect, and admin.html is served at that address.

   The protocol alone is not the test, and that is the point of standing
   on `editor.test` rather than on 127.0.0.1 — see the resolver rule at
   the launch. */
console.log('\nand on plain http it must not ask at all');

await page.goto(`http://editor.test:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(150);

/* Before anything is concluded from it. A guard whose condition quietly
   failed to take is a green run that says the opposite of the truth, and
   this file has paid for that once already with an addInitScript that
   evaluated a function and never called it. If this origin is secure
   after all, every assertion below would pass on code that does nothing. */
const reallyInsecure = await page.evaluate(
  () => ({ secure: window.isSecureContext, protocol: location.protocol, host: location.hostname }));
t('the page really is on an insecure origin before anything is concluded from it',
  reallyInsecure.secure === false && reallyInsecure.protocol === 'http:',
  JSON.stringify(reallyInsecure));

/* Caught rather than left to throw. A guard that dies inside the harness
   reports nothing and reads as the harness being broken — this file has
   paid for that twice, once on a 30-second click timeout that named a
   helper instead of the fault. */
let httpOpened = true;
try {
  await page.waitForSelector('.admin-row', { timeout: 10000 });
} catch (error) {
  httpOpened = false;
}
t('  …and the editor opens there at all, so what follows is measuring something',
  httpOpened, 'the editor never unlocked on the insecure origin');
await page.waitForTimeout(600);

const httpBox = await page.evaluate(() => {
  const box = document.getElementById('worker-status');
  return box.hidden ? '(nothing shown)' : box.textContent;
});
t('it says on load that http is why it will not ask for a token',
  /over http/.test(httpBox) && /must not ask for a GitHub token/.test(httpBox), httpBox);

await page.evaluate(() => { document.getElementById('publish').click(); });
await page.waitForTimeout(600);
const httpPublish = await page.evaluate(() => ({
  dialogOpen: !!(document.getElementById('token-dialog') || {}).open,
  status: (document.getElementById('publish-status') || {}).textContent || ''
}));
t('  …and pressing Publish does not open the token dialog',
  httpPublish.dialogOpen === false, JSON.stringify(httpPublish));
/* Refusing in silence is the fault this editor has already been fixed
   for once, in the toolbar. A control that does nothing and says nothing
   is indistinguishable from a broken one. */
t('  …it says why instead of going quiet',
  /over http/.test(httpPublish.status), httpPublish.status || '(nothing said)');

await page.evaluate(() => {
  const dialog = document.getElementById('token-dialog');
  if (dialog && dialog.open) dialog.close();
});

/* ---- an editor with no sign-in configured does not open --------------

   What used to be here was a passphrase latch: the typed words hashed and
   compared against a SHA-256 constant in admin.js, taken whenever
   Firebase was not configured. It was dead code — Firebase has been
   configured for months — and a liability while it sat there. A bare,
   unsalted hash of a human-chosen phrase in a PUBLIC repository is an
   offline crack of a few minutes, and it may name a phrase used
   elsewhere. Worse, it was a fail-open: a typo in the project id, or a
   key cleared while debugging, and the latch quietly became the whole
   lock. That is the exact shape of the Worker's own EDITOR_EMAIL fault,
   which this repository has already paid for once.

   So an unconfigured editor refuses. Both halves are asserted — that it
   stays shut, and that the constant is gone from the file, since a
   deleted branch with the hash still sitting above it would have left the
   phrase readable. */
console.log('\nan editor with no sign-in configured does not open');

/* The CONSTANT, not the word. The first version of this grepped for
   `PASS_HASH` and failed on the comment that explains why the latch is
   gone — which is the same mistake the homepage suite's text audit made
   and fixed: a comment is not code. What must not be in the file is an
   assignment, or a loose 64-character hex literal, which is what a
   SHA-256 digest looks like however it is named. */
const adminSource = await readFile(join(ROOT, 'admin.js'), 'utf8');
const adminCode = adminSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const hexLiteral = adminCode.match(/['"][0-9a-f]{64}['"]/);
t('no passphrase hash is left in the file for anyone to crack',
  !/PASS_HASH\s*=/.test(adminCode) && !hexLiteral,
  hexLiteral ? 'a 64-char hex literal is still there: ' + hexLiteral[0]
             : (adminCode.match(/.*PASS_HASH.*/) || ['(absent)'])[0]);

/* ── a draft survives the tab ─────────────────────────────────────────
   `bodies` is a plain variable, so until now an hour of writing was one
   background-tab eviction from gone. These assert the three things that
   have to hold, and each is a branch that fails SILENTLY if it breaks:
   the writing is kept, a kept draft is OFFERED rather than applied, and
   a device that refuses storage SAYS so instead of pretending to save.

   Its own context, because a draft is deliberately durable: leaving one
   in localStorage would change what a later group's editor opens with,
   which is the lesson the apiKey group already paid for here. */
console.log('\nwriting survives the tab being thrown away');
const draftContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await draftContext.route('https://fonts.g**', (r) => r.abort());
await plantSession(draftContext);
overlay.set('admin.js', await patchedAdminJs());
const draftPage = await draftContext.newPage();

await openEditor(draftPage);
await draftPage.waitForFunction(
  () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });

const MARK = 'DRAFTMARKER' + Date.now();
await draftPage.evaluate((mark) => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  const block = canvas.querySelector('p');
  block.textContent = mark + ' ' + block.textContent;
  canvas.dispatchEvent(new Event('input', { bubbles: true }));
}, MARK);
/* 700ms is the debounce the editor itself uses; wait past it rather than
   guessing, since a sleep that is usually long enough is a flake. */
await draftPage.waitForFunction(
  (mark) => {
    try { return (localStorage.getItem('editor-drafts') || '').includes(mark); }
    catch (error) { return false; }
  }, MARK, { timeout: 5000 }).catch(() => {});

const kept = await draftPage.evaluate(() => {
  try { return localStorage.getItem('editor-drafts') || ''; } catch (error) { return ''; }
});
t('an edit is written to the device, not only to a variable',
  kept.includes(MARK), kept ? kept.slice(0, 160) : '(nothing stored)');

/* The real test of the whole feature: throw the page away exactly as an
   OS discarding a tab would, and come back. A reload is the honest
   stand-in — `bodies` is gone either way, which is the only thing that
   matters to the code under test. */
await draftPage.reload({ waitUntil: 'domcontentloaded' });
await draftPage.waitForSelector('.admin-row');
const row2 = draftPage.locator('.admin-row').filter({ hasText: POST }).first();
await row2.locator('summary').click();
await row2.locator('.writing-canvas').waitFor();
await draftPage.waitForFunction(
  () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });
await draftPage.waitForTimeout(600);

const afterReload = await draftPage.evaluate(() => {
  const offer = document.querySelector('.admin-row[open] .draft-offer');
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  return {
    offered: !!(offer && !offer.hidden),
    says: offer ? offer.textContent.trim() : '',
    hasRestore: !!(offer && offer.querySelector('.draft-restore')),
    inBox: canvas ? canvas.textContent : ''
  };
});
t('  …and after the tab is thrown away the editor offers it back',
  afterReload.offered && afterReload.hasRestore, JSON.stringify(afterReload).slice(0, 200));
/* Offered, NOT applied. A draft is what this device was writing; the
   committed page is what the site says. Silently preferring the draft
   would overwrite a publish made from another device. */
t('  …offered rather than applied, so the box still matches what is published',
  afterReload.offered && !afterReload.inBox.includes(MARK),
  'the box already holds the draft: ' + afterReload.inBox.slice(0, 120));

await draftPage.click('.admin-row[open] .draft-restore');
await draftPage.waitForTimeout(250);
const restored = await draftPage.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  const offer = document.querySelector('.admin-row[open] .draft-offer');
  return { text: canvas.textContent, gone: !offer || offer.hidden };
});
t('  …and Restore puts the writing back', restored.text.includes(MARK) && restored.gone,
  restored.text.slice(0, 160));

/* The branch that fails silently, and the reason this item was ranked
   first. An editor that believes it is saving while the device refuses
   must SAY so — the same rule the toolbar was already fixed for once. */
const refuseContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await refuseContext.route('https://fonts.g**', (r) => r.abort());
await plantSession(refuseContext);
await refuseContext.addInitScript(`(() => {
  const boom = () => { const e = new Error('denied'); e.name = 'SecurityError'; throw e; };
  try {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: boom });
  } catch (e) { /* some engines refuse the redefine; the assertion below says so */ }
})();`);
const refusePage = await refuseContext.newPage();
await openEditor(refusePage);
await refusePage.waitForFunction(
  () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });
/* Assert the seed really took before concluding anything from it — a
   condition that quietly fails to apply turns a green run into a lie. */
const reallyRefused = await refusePage.evaluate(() => {
  try { localStorage.getItem('x'); return false; } catch (error) { return true; }
});
t('  …(the page really cannot reach storage)', reallyRefused === true,
  'the seed did not take — everything below it would pass regardless');

await refusePage.evaluate(() => {
  const canvas = document.querySelector('.admin-row[open] .writing-canvas');
  const block = canvas.querySelector('p');
  block.textContent = 'refused-write ' + block.textContent;
  canvas.dispatchEvent(new Event('input', { bubbles: true }));
});
await refusePage.waitForTimeout(1100);
const toldThem = await refusePage.evaluate(() =>
  (document.querySelector('.admin-row[open] .writing-note') || {}).textContent || '');
t('  …a device that refuses to keep a backup says so rather than going quiet',
  /\S/.test(toldThem) && /backup/i.test(toldThem), toldThem || '(the bar said nothing)');
/* And the editor must still WORK without storage — the writing box is
   not allowed to depend on a backup it could not take. */
const stillTypes = await refusePage.evaluate(() =>
  document.querySelector('.admin-row[open] .writing-canvas').textContent.includes('refused-write'));
t('  …and the writing box still works without it', stillTypes === true);
await refuseContext.close();
await draftContext.close();

const shutContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await shutContext.route('https://fonts.g**', (r) => r.abort());
/* Planted exactly as every other page here is, which is the point: even
   with the session key present, an editor that cannot check a sign-in
   must not open. That is the corner the old condition left behind. */
await plantSession(shutContext);
const shutPage = await shutContext.newPage();
overlay.set('admin.js', (await patchedAdminJs()).replace(/apiKey: '[^']*',/, "apiKey: '',"));
await shutPage.goto(`http://127.0.0.1:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
await shutPage.waitForTimeout(800);
const shut = await shutPage.evaluate(() => ({
  locked: document.body.classList.contains('is-locked'),
  rows: document.querySelectorAll('.admin-row').length
}));
t('  …it stays shut rather than falling open on the latch that used to be there',
  shut.locked === true && shut.rows === 0, JSON.stringify(shut));

/* And it says so, rather than refusing a typed passphrase in silence. */
await shutPage.evaluate(() => {
  const pass = document.getElementById('pass');
  if (pass) pass.value = 'anything';
  document.getElementById('gate-form').dispatchEvent(
    new Event('submit', { bubbles: true, cancelable: true }));
});
await shutPage.waitForTimeout(300);
const shutSays = await shutPage.evaluate(
  () => (document.getElementById('gate-error') || {}).textContent || '');
t('  …and names what is missing instead of just saying no',
  /no sign-in configured/.test(shutSays) && /FIREBASE/.test(shutSays),
  shutSays || '(nothing said)');
await shutContext.close();
/* The blanked key goes back, or every group after this one is testing an
   editor that cannot open. Its own first run failed six assertions three
   groups later for exactly that — a group that changes a served file owns
   putting it back. */
overlay.set('admin.js', await patchedAdminJs());

/* ---- signing out puts the session down -------------------------------

   Two tokens come back from a Firebase sign-in, and the refresh token is
   the one that matters: it does not expire, and anything that can read
   this origin's storage goes on minting ID tokens with it. Until this
   button existed the only way to put the session down was to close the
   tab.

   What is asserted is that the keys are gone from the device. NOT that
   the sign-in was revoked at Google — no endpoint a web client may call
   does that, so neither the code nor this guard claims it. The remedy for
   a lost device is a password change in the Firebase console, and the
   button's own confirmation says so. */
console.log('\nsigning out puts the session down');

/* Its own context, and that is forced rather than tidy: every other page
   here is planted with a session by `addInitScript`, which runs again on
   every navigation — and signing out ends with `location.reload()`. The
   session would be put straight back, and the assertion below would
   report it still there on code that works perfectly. So this group gets
   a context with nothing planted, plants by hand once, and is closed at
   the end. */
const outContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await outContext.route('https://fonts.g**', (r) => r.abort());
const outPage = await outContext.newPage();
let outConfirmSaid = '';
let outAnswer = null;
outPage.on('dialog', async (d) => {
  if (d.type() === 'confirm' && outAnswer !== null) {
    const reply = outAnswer;
    outAnswer = null;
    outConfirmSaid = d.message();
    if (reply) await d.accept(); else await d.dismiss();
    return;
  }
  await d.accept();
});

await outPage.goto(`http://127.0.0.1:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
await outPage.waitForTimeout(200);

/* Signed in, as far as the page can tell — the gate's shortcut reads
   exactly these two keys, which is what makes this the right thing to
   plant rather than driving a real Firebase password. The GitHub token
   goes in beside them because Sign out has to take that too. */
await outPage.evaluate(() => {
  sessionStorage.setItem('editor-firebase-session', JSON.stringify({
    idToken: 'planted', refreshToken: 'planted-refresh',
    expiresAt: Date.now() + 3600000, email: 'someone@example.com'
  }));
  sessionStorage.setItem('editor-open', '1');
  localStorage.setItem('editor-github-token', 'github_pat_planted');
});
await outPage.reload({ waitUntil: 'domcontentloaded' });
await outPage.waitForSelector('.admin-row');
await outPage.waitForTimeout(400);

const signOutShown = await outPage.evaluate(() => {
  const b = document.getElementById('sign-out');
  if (!b) return { there: false };
  const box = b.getBoundingClientRect();
  return { there: true, hidden: b.hidden, width: Math.round(box.width), height: Math.round(box.height) };
});
t('a signed-in editor offers a way out of it',
  signOutShown.there && signOutShown.hidden === false && signOutShown.width > 0,
  JSON.stringify(signOutShown));
/* The one control reached for when something has already gone wrong, so
   it has to be a real target rather than a word. The 44px floor is the
   same one the reading-face control is held to. */
t('  …and it is a control a finger can hit',
  signOutShown.height >= 36, JSON.stringify(signOutShown));

/* The confirmation has to be answered, and it also has to be the right
   sentence: the one thing a reader cannot learn anywhere else is that
   this does not revoke the sign-in at Google. */
outAnswer = true;
await outPage.evaluate(() => { document.getElementById('sign-out').click(); });
await outPage.waitForTimeout(300);
t('  …having said that this does not revoke the sign-in at Google',
  /does not revoke/.test(outConfirmSaid) && /password/.test(outConfirmSaid),
  outConfirmSaid || '(nothing asked)');
await outPage.waitForTimeout(800);

const afterSignOut = await outPage.evaluate(() => ({
  session: sessionStorage.getItem('editor-firebase-session'),
  open: sessionStorage.getItem('editor-open'),
  token: localStorage.getItem('editor-github-token') ||
         sessionStorage.getItem('editor-github-token'),
  locked: document.body.classList.contains('is-locked')
}));
t('  …and it takes the sign-in with it, refresh token and all',
  afterSignOut.session === null, JSON.stringify(afterSignOut));
/* A person pressing Sign out means "this device is done". Leaving behind
   the key that writes to the repository would answer half the request. */
t('  …and the GitHub token too',
  !afterSignOut.token, JSON.stringify(afterSignOut));
/* A companion rather than a guard, and the comment says so for the
   reason this repository keeps writing it down: dropping `editor-open`
   alone relocks the page, so this stays green in the faulty state where
   the session and the token are both left behind. It is worth having —
   an editor left open on a session that has been thrown away is its own
   fault — but it is not what catches this one. The two above are. */
t('  …and the page is locked again rather than left open on an empty session',
  afterSignOut.locked === true, JSON.stringify(afterSignOut));

await outContext.close();

/* Back onto the main page and the stood-in backend for whatever follows.
   The main context was never signed out, so there is no gate to pass. */
overlay.set('admin.js', await patchedAdminJs());
await page.goto(`http://127.0.0.1:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.admin-row');
await page.waitForTimeout(400);


/* ---- a homepage the editor cannot splice ----------------------------

   index.html is the front door of the site. Writing some of its regions
   and not others would leave it half generated, so a missing marker
   writes nothing at all and stops the publish with a sentence naming it.

   Routed on the fetch only, the same way the version check above is: the
   page under test is admin.html, and index.html reaches it only through
   the one fetch the editor makes for it. */
console.log('\na homepage the editor cannot splice');

await page.unroute('**/admin.js');
await page.route('**/index.html', async (route, request) => {
  if (request.resourceType() !== 'fetch') return route.fallback();
  const real = await readFile(join(ROOT, 'index.html'), 'utf8');
  route.fulfill({ status: 200, contentType: 'text/html',
    body: real.replace('<!-- editor:about -->', '') });
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.admin-row');
await page.waitForFunction(
  () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });
await page.click('#publish');
await page.waitForFunction(() => /\S/.test(document.getElementById('publish-status').textContent),
  null, { timeout: 15000 });
const broke = await page.evaluate(() => document.getElementById('publish-status').textContent);
t('a homepage missing a marker stops the publish rather than half writing it',
  /marker/.test(broke) && /about/.test(broke), broke);
t('  …and names the marker, so it can be put back', /editor:about/.test(broke), broke);
t('  …and nothing was sent — it did not report a publish',
  !/Published /.test(broke), broke);

t('nothing threw along the way', jsErrors.length === 0, jsErrors.join(' | '));

console.log('\nevery control answers a finger');

/* Measured by walking `elementFromPoint` out from each control's centre,
   never by its box. The box says 25px for every one of these and says
   nothing useful: `.text-link::after` is `inset: -13px -8px`, so the thing
   a finger hits is nothing like the thing getBoundingClientRect reports.
   This project has already recorded a census of boxes calling four healthy
   controls broken and the claim having to be withdrawn.

   What the tapping found is that the pad only works where there is room
   for it. 26px of clear space is needed between two stacked `.text-link`s,
   and three places in the editor gave less: the four Add buttons wrap onto
   two lines 18px apart at 390px, `.admin-row-tools` had a 14px gap and
   `.admin-file` an 8px one. Each pad reached into its neighbour and
   elementFromPoint handed the tap to whatever was there. */
{
  const tapContext = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await tapContext.route('https://fonts.g**', (r) => r.abort());
  await plantSession(tapContext);
  overlay.set('admin.js', await patchedAdminJs());
  const tapPage = await tapContext.newPage();
  await openEditor(tapPage);
  /* This page scrolls smoothly, and smooth scrolling is asynchronous — two
     frames is not enough and the probe then measures a stale rectangle. */
  await tapPage.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
  /* Open rows until one of them actually carries a file block: `Remove`
     only exists where there are files, and which row that is depends on
     the library the suite is working with rather than on a fixed index. */

  const reach = async (label) => tapPage.evaluate(async (label) => {
    /* A row that is shut still LAYS ITS CHILDREN OUT here — they have real
       boxes and are not reachable — so the first match by text is often one
       nothing can tap. The control has to be in an open row, or in no row
       at all. An earlier census that skipped this reported 94% of the
       editor's controls "covered" and meant nothing by it. */
    const el = [...document.querySelectorAll('button')].find((e) => {
      if (e.textContent.trim() !== label) return false;
      if (!e.getBoundingClientRect().height) return false;
      const row = e.closest('details');
      return !row || row.open;
    });
    if (!el) return { label, found: false };
    const owns = (x, y) => {
      const h = document.elementFromPoint(x, y);
      return h && (h === el || el.contains(h) || h.contains(el));
    };
    /* Placing the control is its own problem, and getting it wrong reads
       exactly like the control being broken. A sticky bar can cover the
       middle of the screen, and a scroll near either end of the document
       is clamped, so one offset is not enough: try a few and keep the
       first that really answers at its own centre. */
    let b = null, cx = 0, cy = 0, placed = false;
    for (const share of [0.5, 0.62, 0.38, 0.75, 0.25]) {
      window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - innerHeight * share));
      await new Promise((r) => setTimeout(r, 60));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      b = el.getBoundingClientRect();
      cx = b.x + b.width / 2; cy = b.y + b.height / 2;
      if (cy > 60 && cy < innerHeight - 60 && owns(cx, cy)) { placed = true; break; }
    }
    if (!placed) return { label, found: true, placed: false, tapH: 0 };
    let up = 0, dn = 0;
    while (up < 40 && owns(cx, cy - up - 1)) up++;
    while (dn < 40 && owns(cx, cy + dn + 1)) dn++;
    return { label, found: true, placed: true, tapH: up + dn, boxH: Math.round(b.height) };
  }, label);

  /* The ones that were short, each for its own container's reason. */
  /* `Remove` is deliberately NOT in this list, and that is worth saying
     rather than leaving it looking guarded. It only exists where a record
     has a file, and by this point in the suite the fixture has none —
     opening every row and pressing "+ Add a file" was tried and the
     control still could not be reached. A guard that cannot find its
     subject asserts nothing. The `.admin-file` half of this fix is
     verified outside the suite instead, by a census that walked all 25
     reachable controls on a clean editor and found none under 44px. */
  /* `+ Add a fatwa` is a COMPANION, not a guard, and the comment says so
     because it has never been red. It was added believing the four Add
     buttons' pads collided when they wrap — 18px apart against the 26px
     two pads want — and the tapping says otherwise, before and after.
     The `.admin-toolbar` change that belief produced was taken out again.
     What it still does is notice if that control ever stops answering a
     finger at all, which is cheap to keep.

     `↑ Move up` is the real guard: restoring its 14px row gap turns it
     red. It is measured after a row is opened, which is the only state
     it exists in. */
  for (const [label, needsOpenRow] of [['+ Add a fatwa', false], ['↑ Move up', true]]) {
    if (needsOpenRow) {
      await tapPage.evaluate(async () => {
        document.querySelectorAll('.admin-row')[0].open = true;
        await new Promise((r) => setTimeout(r, 250));
      });
      await tapPage.waitForTimeout(900);
    }
    const m = await reach(label);
    /* Found first: a control this cannot locate would pass every height
       assertion below by never making one. */
    t(`the editor still has a "${label}" control`, m.found, JSON.stringify(m));
    if (m.found) {
      /* Placed first, for the same reason as found: a control the probe
         could not put on the screen must fail as a probe problem rather
         than quietly as a size one. */
      t(`"${label}" could be placed on the screen to measure`, m.placed, JSON.stringify(m));
      if (m.placed) {
        t(`"${label}" answers a finger over 44px`, m.tapH >= 44,
          `${m.tapH}px to a finger, box ${m.boxH}px`);
      }
    }
  }
  await tapContext.close();
}

console.log('\na publish sends what changed, not the whole library');

/* A publish rebuilds every page and redraws every card, because a page is
   purely derived from content.js. That is right and is unchanged. What it
   then SENT was the whole lot: measured on this library, one corrected
   typo uploaded 75 files and 2.6MB from the author's phone, 2.4MB of it
   base64 share cards redrawn one canvas at a time — and the Worker throws
   nearly all of it away, because it commits only what differs.

   This measures the thing that matters, which is what leaves the browser.
   Its own context, because the pages above have edited a great deal and
   what is under test here is precisely the difference between edited and
   not. */
{
  const sendContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  await sendContext.route('https://fonts.g**', (r) => r.abort());
  await plantSession(sendContext);
  overlay.set('admin.js', await patchedAdminJs());
  let posted = null;
  await sendContext.route('**/publish', (route) => {
    const body = route.request().postDataJSON() || {};
    posted = body.files || [];
    return route.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ sha: 'testsha', files: posted.map((f) => f.path) }) });
  });
  const sendPage = await sendContext.newPage();
  await openEditor(sendPage);
  await sendPage.waitForFunction(
    () => !/Loading the current text/.test(document.body.textContent), null, { timeout: 20000 });

  const sendAndRead = async () => {
    posted = null;
    await sendPage.click('#publish');
    await sendPage.waitForFunction(() => {
      const box = document.getElementById('publish-status');
      return box && /did not go out|Nothing had changed|Published |Nothing was published|Fix these first/.test(box.textContent);
    }, null, { timeout: 90000 });
    return posted || [];
  };

  const pages = (files) => files.filter((f) => /^(works|posts|apps)\//.test(f.path));
  const cards = (files) => files.filter((f) => f.path.startsWith('files/cards/'));

  const quiet = await sendAndRead();
  /* Count what you matched: an empty list would pass both assertions below
     and prove nothing, so the always-files are asserted first. */
  t('a publish always sends the files built from the whole library',
    quiet.length >= 3 && quiet.some((f) => f.path === 'content.js'),
    quiet.map((f) => f.path).join(', '));
  t('with nothing edited it sends no record page and no card',
    pages(quiet).length === 0 && cards(quiet).length === 0,
    `${pages(quiet).length} pages, ${cards(quiet).length} cards`);
  /* records/: one json per record, sent like its page — only when the
     record moved — beside the two files built from the whole library. */
  const jsons = (files) => files.filter((f) => /^records\/[a-z0-9-]+\.json$/.test(f.path));
  t('  …and no record\'s json, but the library\'s order and the search text',
    jsons(quiet).length === 0 && quiet.some((f) => f.path === 'records/_library.json') &&
      quiet.some((f) => f.path === 'search-index.js'),
    quiet.map((f) => f.path).join(', '));

  /* Edit exactly one record, through the form, the way a person would. */
  const edited = await sendPage.evaluate(() => {
    const row = document.querySelector('.admin-row[open]') ||
                document.querySelectorAll('.admin-row')[2];
    row.open = true;
    const input = row.querySelector('input[type=text]');
    input.value = input.value + ' ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const id = row.querySelector('code');
    return id ? id.textContent.trim() : '';
  });
  await sendPage.waitForTimeout(400);
  const one = await sendAndRead();
  t('after one edit it sends that record and no other',
    pages(one).length + cards(one).length > 0 &&
    pages(one).length <= 1 && cards(one).length <= 1,
    `edited ${edited}: ${pages(one).concat(cards(one)).map((f) => f.path).join(', ') || 'nothing'}`);
  t('  …and that one record\'s json, its own file',
    jsons(one).length === 1 && (!edited || jsons(one)[0].path === 'records/' + edited + '.json'),
    `edited ${edited}: ${jsons(one).map((f) => f.path).join(', ') || 'no json'}`);

  /* The case the whole design turns on: a change to a BUILDER reaches no
     page at all unless it is asked for, so the asking has to work. */
  await sendPage.evaluate(() => { document.getElementById('rebuild-all').checked = true; });
  const all = await sendAndRead();
  t('ticking Rebuild every page sends the whole library again',
    pages(all).length > 20 && cards(all).length > 20,
    `${pages(all).length} pages, ${cards(all).length} cards`);
  t('  …and every record\'s json',
    jsons(all).length >= pages(all).length && jsons(all).length > 20,
    `${jsons(all).length} json, ${pages(all).length} pages`);
  t('and that is more than an ordinary publish sends',
    all.length > one.length * 3, `${all.length} against ${one.length}`);

  await sendContext.close();
}

await browser.close();
server.close();

console.log('\n' + (failed.length ? `FAILED (${failed.length}):\n  ` + failed.join('\n  ') : `PASS (${passed})`));
process.exit(failed.length ? 1 : 0);
