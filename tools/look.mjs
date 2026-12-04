/* Look at a whole page before saying it is done.

   Run with:  node tools/look.mjs posts/<id>.html [more pages] [--night] [--width 390]

   Takes the page at phone width, top to bottom, and lays it out as sheets
   of four columns, each column one stretch of the page, so the whole of it
   can be read in two or three pictures. Prints where it put them.

   Why this exists: the first fatwa imported from Word was published after
   looking at its top and its end. Arabic in the wrong face, a citation
   larger than its text and uneven sizes were all in the middle, and every
   test was green — no test reads a page. This takes a minute and finds what
   a reader finds. Not part of the website. Needs test/'s Playwright. */
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const WIDTH = Number(flag('--width', 390));
const NIGHT = args.includes('--night');
const OUT = resolve(flag('--out', join(tmpdir(), 'look')));
const pages = args.filter((a, i) => !a.startsWith('--') && !['--width', '--out'].includes(args[i - 1]));
if (!pages.length) { console.error('usage: node tools/look.mjs posts/<id>.html [--night] [--width 390] [--out dir]'); process.exit(1); }

const { chromium } = createRequire(join(ROOT, 'test', 'package.json'))('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.pdf': 'application/pdf' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = join(ROOT, path);
  if (path.includes('..') || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
await mkdir(OUT, { recursive: true });

const COLUMN = 1900, PER_SHEET = 4;
const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {});
try {
  for (const path of pages) {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: 800 }, colorScheme: NIGHT ? 'dark' : 'light' });
    await page.goto(`http://127.0.0.1:${port}/${path}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const whole = await page.screenshot({ fullPage: true });
    await page.close();
    const columns = Math.ceil(height / COLUMN);
    const name = basename(path, '.html') + (NIGHT ? '-night' : '');
    const sheet = await browser.newPage({ viewport: { width: (WIDTH + 8) * PER_SHEET, height: COLUMN } });
    const made = [];
    for (let s = 0; s * PER_SHEET < columns; s += 1) {
      const cells = [];
      for (let c = s * PER_SHEET; c < Math.min(columns, (s + 1) * PER_SHEET); c += 1) {
        cells.push(`<div style="width:${WIDTH}px;height:${COLUMN}px;overflow:hidden;margin-right:8px;flex:none">` +
          `<img src="data:image/png;base64,${whole.toString('base64')}" style="display:block;width:${WIDTH}px;margin-top:-${c * COLUMN}px"></div>`);
      }
      await sheet.setContent(`<body style="margin:0;display:flex;background:#888">${cells.join('')}</body>`);
      const file = join(OUT, `${name}-${s + 1}.png`);
      await writeFile(file, await sheet.screenshot());
      made.push(file);
    }
    await sheet.close();
    console.log(`${path}: ${height}px tall, ${columns} columns` + (overflow > 0 ? `, OVERFLOWS sideways by ${overflow}px` : '') + '\n  ' + made.join('\n  '));
  }
} finally {
  await browser.close();
  server.close();
}
