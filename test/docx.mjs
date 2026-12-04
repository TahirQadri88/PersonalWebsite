/* The Word importer (docx-import.js), on a real .docx built with Urdu and
   Arabic, centre and justified lines, a list with a sub-point, a footnote,
   a merged-cell table (read as a table block), colour and a page break. Fast: no server, one page.
   Run: node test/docx.mjs */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(join(here, '/'))('playwright');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html></html>');
await page.addScriptTag({ path: join(here, '..', 'docx-import.js') });
const data = [...readFileSync(join(here, 'fixtures', 'urdu-arabic-sample.docx'))];
const out = await page.evaluate(async (d) => {
  const r = await DocxImport.convert(new Uint8Array(d).buffer);
  return { text: r.text, report: r.report.map(x => x.label) };
}, data);
await browser.close();

let failed = 0;
function check(name, ok) { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) failed += 1; }
const blocks = out.text.split(/\n\n/);
const count = (re) => (out.text.match(re) || []).length;

check('the title, vowelled Arabic words, is a centred Arabic heading', /^## \[ar\] \[c\] /.test(blocks[0]));
check('a justified paragraph keeps [j]', blocks.some(b => /^\[j\] /.test(b)));
check('Arabic is told apart from Urdu', blocks.some(b => /^\[ar\] /.test(b)));
check('bold, italic, underline, strike all come through',
  ['b', 'i', 'u', '~'].every(m => out.text.includes('\u0002' + m)));
check('sub- and superscript come through', out.text.includes('\u0002_2\u0003') && out.text.includes('\u0002^2\u0003'));
check('the footnote mark is ONE superscript, not nested', count(/\u0002\^\u0002\^/g) === 0 && out.text.includes('\u0002^1\u0003'));
check('exactly one footnote block, numbered 1', count(/^\[fn\] /gm) === 1 && /^\[fn\] 1 /m.test(out.text));
check('a numbered list of three with one sub-point', count(/^1\. /gm) === 3 && count(/\[i1\]/g) === 1);
/* A table is ONE block of rows, not a paragraph per cell. The fixture's
   has a header row and a cell merged across two columns (gridSpan=2),
   which must come in as `|>` after it — the colspan, not a lost column. */
const table = blocks.filter(b => /^(\[(ur|ar|en)\] )?\|/.test(b) && b.split('\n').every(l => /^\s*\|/.test(l)));
const rows = table.length ? table[0].split('\n') : [];
check('the table is one table block of two rows, header and body',
  table.length === 1 && rows.length === 2 && /^\|! /.test(rows[0]) && /^\| /.test(rows[1]));
check('  …and the merged cell keeps its words and spans two columns',
  rows.length === 2 && /\| اسی کی طرف منسوب \|> \|$/.test(rows[1]) && rows[1].includes('علت'));
check('red words take the red ink and a highlight is kept', out.text.includes('\u0002r') && out.text.includes('\u0002h'));
check('what was not kept is reported: cell shading, page break',
  ['shading', 'page breaks'].every(w => out.report.some(l => l.includes(w))) &&
  !out.report.some(l => /read out as one paragraph per cell/.test(l)));

if (failed) { console.log(failed + ' failed'); process.exit(1); }
console.log('all passed');
