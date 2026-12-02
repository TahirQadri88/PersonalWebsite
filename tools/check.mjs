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

import { readFileSync, existsSync } from 'node:fs';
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

console.log('\n' + (failures.length ? 'FAIL (' + failures.length + ' of ' + checks + ')' : 'PASS (' + checks + ' checks)'));
process.exit(failures.length ? 1 : 0);
