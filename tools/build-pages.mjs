/* Rebuild every generated page the way a publish from admin.html would.
   Run with:  node tools/build-pages.mjs  [--cards] [--content] [--from-records]

   --from-records   after a HAND edit of records/<id>.json or
                    records/_library.json: the library is read from
                    records/ instead of content.js, handed to the editor
                    as its content.js, and everything is written from it —
                    content.js, records/, search-index.js and the pages.
                    Still one writer: Node only assembles the object, the
                    editor's own code writes every file.

   The pages under works/, posts/ and apps/, the homepage and the two
   landing pages are written by admin.js, in the browser, at publish time.
   A record added to content.js by hand therefore has no page until the
   editor is opened — or until this runs. It opens admin.html in a real
   browser, presses Files…, and writes what that dialog offers, so what
   it writes is exactly what a publish would, by the same code.

   Writes:     index.html, fatawa/, author/, works/*, posts/*, apps/*
               files/cards/<id>.jpg — only cards that do not exist yet,
               or every card with --cards. A card is a canvas JPEG and a
               different Chromium encodes the same drawing to different
               bytes, so rewriting them all is a choice, not a default.
               files/media/<id>/<name>.(jpg|png|webp) — the pictures a
               --docx import placed in a post. Offered only while they
               are new, so always written.
               search-index.js — the posts' words, built from their pages.
   Reports:    a content.js, records/<id>.json or records/_library.json
               that differs from the one the editor writes. Each is
               rewritten only with --content or --from-records (a new one
               is always written): the editor's writer keeps only the
               fields it knows (recordFields in admin.js), so a field
               added by hand would be dropped without a word.
               A records/*.json no record owns — left by a deletion,
               since a publish cannot delete a file — is named, never
               removed.
   Leaves:     sitemap.xml — the editor stamps today's date on every line.
               tools/check.mjs is what says whether it is complete.

   Needs Playwright, as the test suites do: `npm install` in test/ once.
   Not part of the website, and writes nothing the site loads at runtime.

   admin.js is altered in memory in one way, the same as test/editor.mjs:
   BACKEND points at a path nothing answers, so nothing is ever sent
   anywhere. The sign-in is the editor's own session shortcut, planted
   before the page loads — never a real token. */

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4333);
const ALL_CARDS = process.argv.includes('--cards');
const FROM_RECORDS = process.argv.includes('--from-records');
/* An import edits a record, so content.js is rewritten with it; and the
   point of --from-records is to rewrite it from records/. */
const CONTENT = process.argv.includes('--content') || process.argv.includes('--docx') || FROM_RECORDS;
/* --docx <id>=<file.docx>   import a Word file into that record's writing
                             before the pages are built — the same button
                             the editor has, pressed for you.
   --edit <id>=<file.js>     a function body `(text) => text` run on what
                             the import produced, for what only a person
                             can settle (the order of floating text boxes). */
const pairs = (flag) => process.argv.flatMap((a, i) => a === flag ? [process.argv[i + 1].split(/=(.*)/s).slice(0, 2)] : []);
const DOCX = pairs('--docx');
const EDITS = Object.fromEntries(pairs('--edit'));

const require = createRequire(join(ROOT, 'test', 'package.json'));
let chromium;
for (const where of ['playwright', 'playwright-core',
                     '/opt/node22/lib/node_modules/playwright',
                     '/usr/lib/node_modules/playwright']) {
  try { ({ chromium } = require(where)); break; } catch { /* try the next */ }
}
if (!chromium) {
  console.error('Playwright is not installed. Run:  (cd test && npm install)');
  process.exit(1);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.xml': 'application/xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };

const adminSource = await readFile(join(ROOT, 'admin.js'), 'utf8');
const admin = adminSource.replace(/var BACKEND = [^;]+;/, "var BACKEND = '/publish';");
if (admin === adminSource) { console.error('admin.js has changed shape: no BACKEND line to stand in for'); process.exit(1); }

/* The library as records/ holds it, assembled into the object content.js
   sets — membership and order from _library.json, each record's fields
   from its own file. Nothing is formatted here: the editor reads this
   and writes every file itself. */
async function libraryFromRecords() {
  const library = JSON.parse(await readFile(join(ROOT, 'records', '_library.json'), 'utf8'));
  const record = async (id) => {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error('records/_library.json names an id that is not one: ' + JSON.stringify(id));
    const file = join(ROOT, 'records', id + '.json');
    if (!existsSync(file)) throw new Error('records/_library.json names ' + id + ', and records/' + id + '.json does not exist');
    return JSON.parse(await readFile(file, 'utf8'));
  };
  const content = { site: library.site, nav: library.nav, hero: library.hero, about: library.about,
    contact: library.contact, footer: library.footer, categories: [], rulings: [] };
  for (const c of library.categories) {
    const { works, ...own } = c;
    content.categories.push({ ...own, works: await Promise.all(works.map(record)) });
  }
  content.rulings = await Promise.all(library.rulings.map(record));
  return content;
}
let servedContent = null;
if (FROM_RECORDS) {
  try {
    servedContent = '/* assembled from records/ by tools/build-pages.mjs --from-records */\n' +
      'window.siteContent = ' + JSON.stringify(await libraryFromRecords(), null, 2) + ';\n';
  } catch (error) {
    console.error('could not read the library from records/: ' + error.message);
    process.exit(1);
  }
}

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  if (path.includes('..')) { res.writeHead(400).end(); return; }
  if (path === 'admin.js') { res.writeHead(200, { 'content-type': MIME['.js'] }); res.end(admin); return; }
  if (path === 'content.js' && servedContent) { res.writeHead(200, { 'content-type': MIME['.js'] }); res.end(servedContent); return; }
  const file = join(ROOT, path);
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(file));
});
await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));

const browser = await chromium.launch();
try {
  const context = await browser.newContext();
  await context.addInitScript(`(() => { try {
    sessionStorage.setItem('editor-firebase-session', JSON.stringify({
      idToken: 'build-pages', refreshToken: 'build-pages',
      expiresAt: Date.now() + 3600000, email: 'build-pages@example.invalid' }));
    sessionStorage.setItem('editor-open', '1');
  } catch (e) {} })();`);
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/admin.html`, { waitUntil: 'load' });
  for (const [id, file] of DOCX) {
    const row = page.locator('.admin-row').filter({ has: page.locator('.word-import') });
    /* Open rows until the one for this id shows its Word button. */
    const opened = await page.evaluate((want) => {
      for (const r of document.querySelectorAll('.admin-row')) {
        r.open = true; r.dispatchEvent(new Event('toggle'));
        const idField = [...r.querySelectorAll('input')].find((i) => i.value === want);
        if (idField) { r.setAttribute('data-docx-target', '1'); return true; }
        r.open = false;
      }
      return false;
    }, id);
    if (!opened) { console.error('no record with id ' + id + ' in content.js'); process.exit(1); }
    const target = page.locator('.admin-row[data-docx-target]');
    await target.locator('.word-import').waitFor({ timeout: 10000 });
    if (EDITS[id]) {
      const source = await readFile(resolve(EDITS[id]), 'utf8');
      await page.evaluate((src) => {
        const edit = new Function('text', src);
        const real = window.DocxImport._real || window.DocxImport.convert;
        window.DocxImport._real = real;
        window.DocxImport.convert = (buf) => real(buf).then((r) => { r.text = edit(r.text); r.blocks = r.text.split(/\n\n/).length; return r; });
      }, source);
    }
    page.once('dialog', (d) => d.accept());
    await target.locator('.word-import input[type=file]').setInputFiles(resolve(file));
    await page.waitForFunction(() => /Imported|could not|no words|not a Word/.test(
      document.querySelector('.admin-row[data-docx-target] .word-report').textContent), null, { timeout: 120000 });
    console.log(id + ': ' + (await target.locator('.word-report').innerText()).replace(/\n+/g, '\n  ') + '\n');
    await page.evaluate(() => document.querySelector('.admin-row[data-docx-target]').removeAttribute('data-docx-target'));
    void row;
  }
  await page.click('#export');
  await page.waitForSelector('#out-pages section', { timeout: 30000 });
  await page.waitForFunction(
    () => !/Drawing the link-preview cards/.test(document.getElementById('export-summary').textContent),
    null, { timeout: 180000 });

  const out = await page.evaluate(() => ({
    summary: document.getElementById('export-summary').textContent.trim(),
    content: document.getElementById('out-content').value,
    pages: [...document.querySelectorAll('#out-pages section')]
      .filter((s) => s.querySelector('textarea'))
      .map((s) => [s.querySelector('h3').textContent.trim(), s.querySelector('textarea').value]),
    cards: [...document.querySelectorAll('button[data-base64]')]
      .map((b) => [b.getAttribute('data-path') || 'files/cards/' + b.getAttribute('data-download'),
                   b.getAttribute('data-base64')])
  }));
  console.log(out.summary + '\n');

  const written = [], same = [];
  const put = async (path, data) => {
    const file = join(ROOT, path);
    const before = existsSync(file) ? await readFile(file) : null;
    const next = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    if (before && before.equals(next)) { same.push(path); return; }
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, next);
    written.push(path + (before ? '' : '  (new)'));
  };

  /* The library's own files. Its sources — a record's json, the order —
     are treated as content.js is: a new one is written, a changed one only
     when asked, since the writer keeps only the fields it knows. */
  const sourcesDiffer = [];
  for (const [path, text] of out.pages) {
    if (/^records\/([a-z0-9-]+|_library)\.json$/.test(path)) {
      const file = join(ROOT, path);
      if (CONTENT || !existsSync(file)) await put(path, text);
      else if ((await readFile(file, 'utf8')) !== text) sourcesDiffer.push(path);
      else same.push(path);
      continue;
    }
    if (!/^(index\.html|search-index\.js|fatawa\/index\.html|author\/index\.html|(works|posts|apps)\/[^/]+\.html)$/.test(path)) {
      console.log('  skipped an unexpected path: ' + path);
      continue;
    }
    await put(path, text);
  }
  const offeredRecords = new Set(out.pages.map(([path]) => path).filter((path) => path.startsWith('records/')));
  const orphans = existsSync(join(ROOT, 'records'))
    ? (await readdir(join(ROOT, 'records'))).filter((name) => name.endsWith('.json'))
        .map((name) => 'records/' + name).filter((path) => !offeredRecords.has(path))
    : [];
  let cardsKept = 0;
  for (const [path, b64] of out.cards) {
    if (/^files\/media\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/.test(path)) {
      await put(path, Buffer.from(b64, 'base64'));
      continue;
    }
    if (!/^files\/cards\/[A-Za-z0-9-]+\.jpg$/.test(path)) {
      console.log('  skipped an unexpected path: ' + path);
      continue;
    }
    if (!ALL_CARDS && existsSync(join(ROOT, path))) { cardsKept++; continue; }
    await put(path, Buffer.from(b64, 'base64'));
  }

  const disk = await readFile(join(ROOT, 'content.js'), 'utf8');
  let contentNote = 'content.js is what the editor writes';
  if (disk !== out.content) {
    if (CONTENT) { await put('content.js', out.content); contentNote = 'content.js rewritten as the editor writes it'; }
    else contentNote = 'content.js DIFFERS from what the editor writes — review with --content and git diff';
  }

  console.log(written.length ? 'wrote:\n  ' + written.join('\n  ') : 'wrote nothing: every page already matches');
  console.log('\n' + same.length + ' unchanged, ' + out.pages.length + ' pages and ' + out.cards.length +
    ' cards offered, ' + cardsKept + ' existing cards kept' + (ALL_CARDS ? '' : ' (--cards to redraw them)'));
  console.log(contentNote);
  if (sourcesDiffer.length) {
    console.log('records/ DIFFERS from what the editor writes — review with --content (or, after a hand edit of records/, --from-records) and git diff:\n  ' +
      sourcesDiffer.join('\n  '));
  }
  if (orphans.length) {
    console.log('no record owns these any more — delete them with git rm if the record was meant to go:\n  ' + orphans.join('\n  '));
  }
} finally {
  await browser.close();
  server.close();
}

/* After an import, the two things that used to be done by hand and were
   forgotten once each: the sitemap line for a page that is new, and a
   second, plain build — the import stamps `updated` on the record, and
   fatawa/index.html is built before that stamp exists. */
if (DOCX.length) {
  const content = await readFile(join(ROOT, 'content.js'), 'utf8');
  let sitemap = await readFile(join(ROOT, 'sitemap.xml'), 'utf8');
  const base = (content.match(/baseUrl:\s*"([^"]+)"/) || [])[1];
  const today = new Date().toISOString().slice(0, 10);
  const added = [];
  for (const [id] of DOCX) {
    const at = content.indexOf('id: "' + id + '"');
    const page = at < 0 ? null : (content.slice(at, at + 3000).match(/\n\s+page:\s*"([^"]+)"/) || [])[1];
    if (!base || !page || sitemap.includes('/' + page + '<')) continue;
    sitemap = sitemap.replace('</urlset>', '  <url>\n    <loc>' + base.replace(/\/+$/, '') + '/' + page + '</loc>\n    <lastmod>' + today +
      '</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.8</priority>\n  </url>\n</urlset>');
    added.push(page);
  }
  if (added.length) { await writeFile(join(ROOT, 'sitemap.xml'), sitemap); console.log('\nsitemap.xml: added ' + added.join(', ')); }
  console.log('\nsecond pass, so every page is built from the record as it now stands:');
  const { spawnSync } = await import('node:child_process');
  const again = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit' });
  if (again.status) process.exit(again.status);
  console.log('\nNow READ the page:  node tools/look.mjs ' + DOCX.map(([id]) => 'posts/' + id + '.html').join(' '));
}
