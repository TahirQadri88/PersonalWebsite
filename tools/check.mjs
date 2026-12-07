/* The library's own consistency check.  Run with:  node tools/check.mjs

   Not part of the website, the same way test/ and worker/ are not, and it
   needs nothing installed: plain Node, no packages, under a second. It
   reads content.js the way the browser does and fails on the mistakes
   that have actually reached this repository by hand — two records with
   one id (talab-e-ilm, caught only by a git merge conflict on its share
   card), a file a record names that is not there, a page missing from the
   sitemap, the address disagreeing with itself across the five files that
   carry it, and the editor expecting a Worker version that is not the one
   in worker/.

   Every check says how many things it looked at. A check that matched
   nothing is reported as a failure, not a pass: a guard that inspects
   nothing asserts nothing.

   `--root <dir>` checks another copy of the repository, which is how its
   own faults are put back to watch it fail. */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { inflateSync, constants as zlibConstants } from 'node:zlib';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const argRoot = process.argv.indexOf('--root');
const ROOT = argRoot > -1
  ? resolve(process.argv[argRoot + 1])
  : resolve(dirname(fileURLToPath(import.meta.url)), '..');

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, decodeURIComponent(p.split(/[?#]/)[0])));
const isOffsite = (u) => /^[a-z][a-z0-9+.-]*:/i.test(u);

const failures = [];
let checks = 0;
function check(name, looked, problems) {
  checks++;
  if (!looked) problems = ['looked at nothing — the check cannot see what it was written for'].concat(problems);
  if (problems.length) {
    failures.push(name);
    console.log('  ✗ ' + name + ' (' + looked + ' looked at)');
    problems.forEach((p) => console.log('      ' + p));
  } else {
    console.log('  ✓ ' + name + ' (' + looked + ')');
  }
}

/* ---- the library, as the browser sees it --------------------------- */

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(read('content.js'), sandbox, { filename: 'content.js' });
const content = sandbox.window.siteContent;
if (!content || !Array.isArray(content.categories)) {
  console.log('  ✗ content.js did not set window.siteContent.categories');
  process.exit(1);
}

const records = [];
content.categories.forEach((c) => (c.works || []).forEach((r) => records.push({ r, where: 'category ' + c.id })));
(content.rulings || []).forEach((r) => records.push({ r, where: 'rulings' }));
const pageOf = (r) => r.page || 'works/' + r.id + '.html';

console.log('content.js: ' + content.categories.length + ' categories, ' + records.length + ' records\n');

/* ---- ids ----------------------------------------------------------- */

{
  const seen = new Map(), problems = [];
  records.forEach(({ r, where }) => {
    if (!r.id) problems.push('a record in ' + where + ' has no id: ' + JSON.stringify(r.title || ''));
    else if (seen.has(r.id)) problems.push('"' + r.id + '" is used twice — in ' + seen.get(r.id) + ' and in ' + where);
    else seen.set(r.id, where);
  });
  check('every record has an id of its own', records.length, problems);

  const cats = new Map(), cp = [];
  content.categories.forEach((c) => {
    if (cats.has(c.id)) cp.push('category "' + c.id + '" is used twice');
    cats.set(c.id, true);
  });
  check('every category has an id of its own', content.categories.length, cp);

  const links = [], lp = [];
  records.forEach(({ r }) => ['seeAlso', 'alsoIn'].forEach((k) => {
    if (r[k]) { links.push(r[k]); if (!seen.has(r[k])) lp.push(r.id + '.' + k + ' names "' + r[k] + '", which no record has'); }
  }));
  check('every seeAlso and alsoIn names a record that exists', links.length, lp);
}

/* ---- records/, content.js and search-index.js agree -----------------

   Every record is its own file, records/<id>.json, and the library's
   order and the site's own words are records/_library.json. content.js
   is generated from them — by the editor, in the same publish — so the
   two can only part by a hand edit of one side without rebuilding the
   other (node tools/build-pages.mjs --from-records). This is what makes
   that unmergeable rather than merely unwise. */

const fieldDiff = (a, b, at = '') => {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = fieldDiff(a[k], b[k], at ? at + '.' + k : k);
      if (d) return d;
    }
    return (at || 'the order of its fields') + ' is in a different order';
  }
  return (at || 'the value') + ': records/ has ' + JSON.stringify(b === undefined ? null : b).slice(0, 80) +
    ', content.js has ' + JSON.stringify(a === undefined ? null : a).slice(0, 80);
};
const readJson = (p) => { try { return JSON.parse(read(p)); } catch (e) { return { __error: e.message }; } };
{
  const problems = [];
  records.forEach(({ r }) => {
    const path = 'records/' + r.id + '.json';
    if (!exists(path)) { problems.push(path + ' does not exist — run node tools/build-pages.mjs --content'); return; }
    const json = readJson(path);
    if (json.__error) { problems.push(path + ' is not JSON: ' + json.__error); return; }
    const d = fieldDiff(r, json);
    if (d) problems.push(path + ' differs from content.js — ' + d +
      '. Edited the json? node tools/build-pages.mjs --from-records. Edited content.js? It is generated: edit records/ instead.');
  });
  check('every record has its own records/<id>.json, equal to content.js field for field', records.length, problems);
}
{
  const problems = [];
  let looked = 0;
  if (!exists('records/_library.json')) problems.push('records/_library.json does not exist');
  else {
    const lib = readJson('records/_library.json');
    if (lib.__error) problems.push('records/_library.json is not JSON: ' + lib.__error);
    else {
      const want = {};
      ['site', 'nav', 'hero', 'about', 'contact', 'footer'].forEach((k) => { want[k] = content[k]; });
      want.categories = content.categories.map((c) => ({ ...c, works: (c.works || []).map((w) => w.id) }));
      want.rulings = (content.rulings || []).map((r) => r.id);
      Object.keys(want).forEach((k) => {
        looked++;
        const d = fieldDiff(want[k], lib[k], k);
        if (d) problems.push('records/_library.json ' + d);
      });
      Object.keys(lib).forEach((k) => { if (!(k in want)) problems.push('records/_library.json has "' + k + '", which content.js does not'); });
    }
  }
  check('records/_library.json has the order, the categories and the site\'s words content.js has', looked, problems);
}
{
  /* A WARNING, not a failure. Membership is records/_library.json, so a
     json no record owns cannot come back into the library — and a publish
     from the editor cannot delete a file, so failing here would stop the
     site going live after every deletion made from a phone. It is said,
     on the run and the commit, until somebody runs git rm. */
  const owned = new Set(records.map(({ r }) => r.id + '.json').concat('_library.json'));
  const all = existsSync(join(ROOT, 'records')) ? readdirSync(join(ROOT, 'records')) : [];
  const orphans = all.filter((n) => !owned.has(n));
  console.log('  ' + (orphans.length ? '!' : '✓') + ' no file in records/ that no record owns (' + all.length + ' looked at)' +
    (orphans.length ? ' — a warning, never a failure' : ''));
  orphans.forEach((n) => {
    const msg = 'records/' + n + ' belongs to no record in records/_library.json — left by a deletion? git rm it';
    console.log('      ' + msg);
    if (process.env.GITHUB_ACTIONS) console.log('::warning file=records/' + n + '::' + msg);
  });
}
{
  const problems = [];
  const posts = records.filter(({ r }) => r.page && !r.app);
  let index = null;
  if (!exists('search-index.js')) problems.push('search-index.js does not exist — node tools/build-pages.mjs writes it');
  else {
    try {
      const box = { window: {} };
      vm.createContext(box);
      vm.runInContext(read('search-index.js'), box, { filename: 'search-index.js' });
      index = box.window.siteSearchIndex;
      if (!index || typeof index !== 'object') problems.push('search-index.js does not set window.siteSearchIndex');
    } catch (e) { problems.push('search-index.js does not run: ' + e.message); }
  }
  if (index) {
    posts.forEach(({ r }) => {
      if (!index[r.id] || !String(index[r.id].text || '').trim()) problems.push(r.id + ' has no words in search-index.js');
    });
    Object.keys(index).forEach((id) => { if (!posts.some(({ r }) => r.id === id)) problems.push('search-index.js has words for "' + id + '", which is not a post'); });
  }
  if (content.searchIndex) problems.push('content.js still carries searchIndex — the words belong in search-index.js only');
  check('search-index.js runs and holds the words of every post', posts.length, problems);
}

/* ---- files and pages ----------------------------------------------- */

{
  let looked = 0; const problems = [];
  records.forEach(({ r }) => (r.files || []).forEach((f) => {
    ['url', 'preview'].forEach((k) => {
      if (!f[k] || isOffsite(f[k])) return;
      looked++;
      if (!exists(f[k])) problems.push(r.id + ': ' + k + ' "' + f[k] + '" is not in the repository');
    });
  }));
  check('every local file a record names is in the repository', looked, problems);
}
{
  const problems = [];
  records.forEach(({ r }) => { if (!exists(pageOf(r))) problems.push(r.id + ': ' + pageOf(r) + ' does not exist'); });
  check('every record has its own page', records.length, problems);
}

/* ---- the sitemap ---------------------------------------------------- */

const base = content.site && content.site.baseUrl;
{
  const sitemap = read('sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  const listed = new Set(locs);
  const problems = [];
  records.forEach(({ r }) => {
    const want = base + pageOf(r);
    if (!listed.has(want)) problems.push(pageOf(r) + ' is not in sitemap.xml');
  });
  check('every record page is in the sitemap', records.length, problems);

  const sp = [], dup = new Set();
  locs.forEach((u) => {
    if (dup.has(u)) sp.push(u + ' is listed twice');
    dup.add(u);
    if (!u.startsWith(base)) { sp.push(u + ' is not under ' + base); return; }
    let p = u.slice(base.length) || 'index.html';
    if (p.endsWith('/')) p += 'index.html';
    if (!exists(p)) sp.push(u + ' points at ' + p + ', which does not exist');
  });
  check('every sitemap entry points at a page that exists', locs.length, sp);
}

/* ---- the address, in the five places that carry it ----------------- */

{
  const host = String(base || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const places = [
    ['content.js site.baseUrl', base === 'https://' + host + '/'],
    ['CNAME', read('CNAME').trim() === host],
    ['robots.txt Sitemap line', read('robots.txt').includes('Sitemap: https://' + host + '/sitemap.xml')],
    ['sitemap.xml', read('sitemap.xml').includes('<loc>https://' + host + '/')],
    ['index.html canonical', read('index.html').includes('rel="canonical" href="https://' + host + '/"')]
  ];
  check('the address agrees in all five places (' + host + ')', places.length,
    places.filter((p) => !p[1]).map((p) => p[0] + ' does not say ' + host));
}

/* ---- the editor and its Worker -------------------------------------- */

{
  const expects = (read('admin.js').match(/var WORKER_EXPECTS = '([^']+)'/) || [])[1];
  const version = (read('worker/src/index.js').match(/const WORKER_VERSION = '([^']+)'/) || [])[1];
  const problems = [];
  if (!expects) problems.push('WORKER_EXPECTS not found in admin.js');
  if (!version) problems.push('WORKER_VERSION not found in worker/src/index.js');
  if (expects && version && expects !== version)
    problems.push('admin.js expects ' + expects + ' but worker/src/index.js is ' + version);
  check('the editor expects the Worker version that is in worker/', expects && version ? 1 : 0, problems);
}

/* ---- files that could be smaller: WARNINGS, never failures ----------

   Every push to main publishes only once this script exits 0, and a file
   that is merely heavy must not stop the author publishing. So nothing
   below changes the exit code: it prints, and in GitHub Actions it also
   puts a warning on the run and the commit, where it is seen.

   The limit is judged by what the file IS, not by one number for every
   file. A 99-page slide deck at 5 MB is fine and a 7-page fatwa at 7 MB is
   not. Measured on this library in December 2026: nearly all the weight in
   the PDFs was a whole font embedded inside them — Jameel Noori Nastaleeq,
   6 to 8 MB a copy, more than once in some files — and a PDF says how
   large each embedded font program is in its own `/Length1`. So a PDF is
   judged by its largest embedded font first, and by its size per page
   second; an image by its size per megapixel; a page and a font by their
   own type. A file kept large on purpose is listed in KNOWN with why. */

const KNOWN = {
  'files/fonts/jameel-noori-nastaleeq.woff2':
    'the Urdu reading face, whole on purpose; fetched only by a reader who chooses it',
  'files/study-notes-for-specialization-students-of-hanafi-fiqh/hujaj-e-fasida-notes.html':
    'the author\'s lesson notes, served byte for byte as he made them, fonts embedded',
};
const LIMIT = {
  pdfFontProgram: 1024 * 1024,   // one embedded font larger than this is close to a whole font
  pdfPerPage: 400 * 1024,
  imagePerMegapixel: 300 * 1024, // the newer sheets are 50–100 KB per megapixel
  imageFloor: 250 * 1024,        // a small file is never worth a warning
  page: 1024 * 1024,             // an .html file this large is carrying base64
  font: 1024 * 1024,
  any: 5 * 1024 * 1024,
};
const kb = (n) => (n / 1024).toFixed(0) + ' KB';
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';

function pdfFacts(buf) {
  /* Pages are counted by counting the page objects themselves, not by
     reading a /Count: the first version did that and was wrong on 6 of
     30, because an outline carries a /Count of its own and a pattern that
     looks for "Pages … /Count" will happily read the next one it meets.
     Page objects in a compressed object stream are counted too, which is
     where most of these files keep them. */
  const text = buf.toString('latin1');
  const fonts = [...text.matchAll(/\/Length1\s+(\d+)/g)].map((m) => +m[1]);
  const leaves = (t) => (t.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  let pages = leaves(text);
  for (const m of text.matchAll(/\/Type\s*\/ObjStm\b[^]*?stream\r?\n/g)) {
    const start = m.index + m[0].length, end = text.indexOf('endstream', start);
    try { pages += leaves(inflateSync(buf.subarray(start, end), { finishFlush: zlibConstants.Z_SYNC_FLUSH }).toString('latin1')); }
    catch { /* not Flate — then those pages go uncounted, and the per-page limit is skipped */ }
  }
  return { pages, fonts };
}
function imageSize(buf, path) {
  if (/\.png$/i.test(path) && buf.length > 24) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (/\.jpe?g$/i.test(path)) {
    for (let i = 2; i < buf.length - 9;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  }
  return null;
}
function* walkFiles(dir) {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = dir ? dir + '/' + name : name;
    if (!dir && ['.git', '.github', 'docs', 'test', 'tools', 'worker', 'node_modules'].includes(name)) continue;
    const st = statSync(join(ROOT, rel));
    if (st.isDirectory()) yield* walkFiles(rel); else yield [rel, st.size];
  }
}

{
  const warnings = [], known = [];
  let looked = 0;
  for (const [path, size] of walkFiles('')) {
    looked++;
    const why = [];
    if (/\.pdf$/i.test(path)) {
      const { pages, fonts } = pdfFacts(readFileSync(join(ROOT, path)));
      const big = Math.max(0, ...fonts);
      if (big > LIMIT.pdfFontProgram)
        why.push('embeds a font program of ' + mb(big) + ' — nearly a whole font; export with only the characters used');
      if (pages && size / pages > LIMIT.pdfPerPage)
        why.push(kb(size / pages) + ' a page over ' + pages + ' page' + (pages > 1 ? 's' : ''));
    } else if (/\.(png|jpe?g)$/i.test(path) && size > LIMIT.imageFloor) {
      const wh = imageSize(readFileSync(join(ROOT, path)), path);
      if (wh) {
        const perMp = size / (wh[0] * wh[1] / 1e6);
        if (perMp > LIMIT.imagePerMegapixel) why.push(kb(perMp) + ' a megapixel at ' + wh[0] + '×' + wh[1] + ' — saved at a higher quality than a screen needs');
      }
    } else if (/\.html?$/i.test(path) && size > LIMIT.page) {
      why.push('a page of ' + mb(size) + ' is carrying embedded fonts or images');
    } else if (/\.(woff2?|ttf|otf)$/i.test(path) && size > LIMIT.font) {
      why.push('a font of ' + mb(size));
    }
    /* A flat ceiling only for a type with no measure of its own: a PDF is
       judged by its fonts and its size a page, an image by its size a
       megapixel. A 99-page slide deck at 7 MB is 73 KB a page, which is
       fine, and a flat 5 MB would have called it heavy. */
    if (!why.length && size > LIMIT.any && !/\.(pdf|png|jpe?g)$/i.test(path)) why.push(mb(size));
    /* The editor's Worker refuses any file over 512 KB, and the generated
       files grow with the library. Warn well before a publish is refused:
       for search-index.js the remedy is to build it in a GitHub Action
       after each publish instead of sending it from the editor. */
    if (/^(search-index\.js|content\.js|records\/_library\.json)$/.test(path) && size > 400 * 1024)
      why.push('over 400 KB of the Worker\'s 512 KB limit — ' + (path === 'search-index.js'
        ? 'move its building to a GitHub Action before a publish is refused'
        : 'slim what every page loads before a publish is refused'));
    if (!why.length) continue;
    if (KNOWN[path]) { known.push(path + ' (' + mb(size) + ') — ' + KNOWN[path]); continue; }
    warnings.push([path, mb(size) + ': ' + why.join('; ')]);
  }
  console.log('\nfiles that could be smaller — warnings, never a failure (' + looked + ' files looked at)');
  if (!looked) console.log('  ✗ looked at no files at all — this part of the check cannot see what it was written for');
  warnings.forEach(([path, msg]) => {
    console.log('  ! ' + path + '\n      ' + msg);
    if (process.env.GITHUB_ACTIONS) console.log('::warning file=' + path + '::' + msg);
  });
  known.forEach((k) => console.log('  · known: ' + k));
  if (!warnings.length) console.log('  ✓ none');
}

console.log('\n' + (failures.length ? 'FAIL (' + failures.length + ' of ' + checks + ')' : 'PASS (' + checks + ' checks)'));
process.exit(failures.length ? 1 : 0);
