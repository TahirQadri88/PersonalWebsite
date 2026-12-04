/* docx-import.js — reads a Word file in the browser and writes the editor's
   own post markup, so what comes out can be edited like anything typed.

   Loaded by admin.html and nothing else. No library: a .docx is a zip, and
   the browser can already inflate (DecompressionStream) and parse XML
   (DOMParser). It runs here and not in the Worker, so the free plan's 10 ms
   of CPU per request is never touched.

   What it keeps: headings, paragraphs, lists and sub-points, direction and
   script (Urdu / Arabic / English), centre and justified lines, bold,
   italic, underline, strike, super- and subscript, larger and smaller words,
   the two inks (red, navy) and highlight, links, footnotes, tables. What it cannot hold yet it counts in `report` — it never
   drops something without saying so.

   The fonts a writer used in Word are never copied. They decide the ROLE
   of the words and the site's own faces draw them:
     Jameel Noori Nastaleeq, Mehr        -> Urdu body (Nastaleeq)
     Aslam                               -> the bold Naskh heading face
     Amiri, Lotus Linotype, Traditional
     Arabic, Al Qalam Quranic            -> Arabic (Amiri)
   Al Qalam Quranic is not served by the site; its words are set in Amiri
   and the report says so. */
(function (root) {
  'use strict';

  var OPEN = '\u0002', CLOSE = '\u0003', UNIT = '\u001F';
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  /* ---- the zip --------------------------------------------------------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  async function inflateRaw(bytes) {
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function unzip(buffer) {
    var b = new Uint8Array(buffer);
    var end = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 65557); i -= 1) {
      if (u32(b, i) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error('This is not a Word (.docx) file. Save it from Word as .docx and try again.');
    var count = u16(b, end + 10);
    var p = u32(b, end + 16);
    var files = {};
    for (var n = 0; n < count; n += 1) {
      if (u32(b, p) !== 0x02014b50) break;
      var method = u16(b, p + 10), csize = u32(b, p + 20);
      var nameLen = u16(b, p + 28), extra = u16(b, p + 30), comment = u16(b, p + 32);
      var local = u32(b, p + 42);
      var name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nameLen));
      var start = local + 30 + u16(b, local + 26) + u16(b, local + 28);
      files[name] = { method: method, data: b.subarray(start, start + csize) };
      p += 46 + nameLen + extra + comment;
    }
    return {
      has: function (name) { return !!files[name]; },
      names: function () { return Object.keys(files); },
      bytes: async function (name) {
        var f = files[name];
        if (!f) return null;
        return f.method === 0 ? f.data : inflateRaw(f.data);
      },
      text: async function (name) {
        var d = await this.bytes(name);
        return d ? new TextDecoder().decode(d) : null;
      }
    };
  }

  function xml(text) {
    if (!text) return null;
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    return doc.getElementsByTagName('parsererror').length ? null : doc;
  }

  /* ---- small helpers over the XML -------------------------------------- */
  function kids(el, name) {
    var out = [];
    for (var c = el && el.firstElementChild; c; c = c.nextElementSibling) {
      if (c.localName === name) out.push(c);
    }
    return out;
  }
  function kid(el, name) { return kids(el, name)[0] || null; }
  function attr(el, name) {
    if (!el) return null;
    return el.getAttributeNS(W, name) || el.getAttribute('w:' + name);
  }
  /* A toggle such as <w:b/> is on; <w:b w:val="0"/> is off. */
  function on(el) {
    if (!el) return false;
    var v = attr(el, 'val');
    return !(v === '0' || v === 'false' || v === 'off' || v === 'none');
  }

  /* ---- script and role ------------------------------------------------- */
  var FONT_ROLE = [
    [/jameel|noori|nastaleeq|nastaliq|mehr/i, 'ur'],
    [/aslam/i, 'heading'],
    [/qalam|quran|mushaf/i, 'quran'],
    [/amiri|lotus|traditional arabic|naskh|scheherazade|sakkal|majalla/i, 'ar']
  ];
  function roleOf(font) {
    for (var i = 0; i < FONT_ROLE.length; i += 1) if (FONT_ROLE[i][0].test(font || '')) return FONT_ROLE[i][1];
    return '';
  }
  /* Letters that exist in Urdu and not in Arabic: ٹ ڈ ڑ ں ے ھ ک گ چ پ ژ ہ ۃ ۓ and Urdu digits. */
  /* ک and ہ are left out on purpose: Arabic typed on an Urdu keyboard is full of them. */
  var URDU_ONLY = /[\u0679\u0688\u0691\u06BA\u06BE\u06D2\u06AF\u0686\u067E\u0698\u06D3]/;
  var URDU_WORD = / (\u06A9\u06CC|\u06A9\u06D2|\u06A9\u0627|\u06C1\u06D2|\u06C1\u06CC\u06BA|\u0645\u06CC\u06BA|\u0627\u0648\u0631|\u0633\u06D2|\u06A9\u0648|\u0646\u06D2|\u0635\u0627\u062D\u0628|\u0645\u0641\u062A\u06CC|\u06CC\u0639\u0646\u06CC|\u0627\u0633|\u06CC\u06C1|\u06A9\u06C1|\u062A\u0648|\u06C1\u0648) /;
  var HARAKAT = /[\u064B-\u0652\u0670]/g;
  var ARABIC_SCRIPT = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;
  var LATIN = /[A-Za-z]/g;

  function languageOf(text, fonts) {
    var arabic = (text.match(ARABIC_SCRIPT) || []).length;
    var latin = (text.match(LATIN) || []).length;
    if (!arabic && !latin) return '';
    if (latin > arabic) return 'en';
    /* Urdu first, by what only Urdu has: its own letters, or one of the
       small words every Urdu sentence is built on (vowel marks set aside —
       a heading may carry them). Then a vowelled or Naskh-set passage is
       Arabic, whatever keyboard typed it. */
    var bare = ' ' + text.replace(HARAKAT, '').replace(/[^\u0600-\u06FF]+/g, ' ') + ' ';
    if (URDU_ONLY.test(text) || URDU_WORD.test(bare)) return 'ur';
    if ((text.match(HARAKAT) || []).length > arabic * 0.12) return 'ar';
    if (fonts.quran && !fonts.ur) return 'ar';
    /* A Jameel/Mehr run decides a paragraph the letters alone cannot. */
    if (fonts.ur && !fonts.ar) return 'ur';
    return fonts.ar || fonts.quran ? 'ar' : 'ur';
  }

  /* ---- the converter --------------------------------------------------- */
  async function convert(buffer) {
    var zip = await unzip(buffer);
    var docXml = xml(await zip.text('word/document.xml'));
    if (!docXml) throw new Error('This file has no readable body. Re-save it from Word as .docx.');

    var rels = {};
    var relDoc = xml(await zip.text('word/_rels/document.xml.rels'));
    if (relDoc) Array.prototype.forEach.call(relDoc.getElementsByTagName('Relationship'), function (r) {
      rels[r.getAttribute('Id')] = { target: r.getAttribute('Target'), type: r.getAttribute('Type') };
    });

    var styles = {};
    var styleDoc = xml(await zip.text('word/styles.xml'));
    if (styleDoc) Array.prototype.forEach.call(styleDoc.getElementsByTagName('w:style'), function (s) {
      styles[attr(s, 'styleId')] = s;
    });

    /* numId -> level -> 'bullet' | 'number' */
    var lists = {};
    var numDoc = xml(await zip.text('word/numbering.xml'));
    if (numDoc) {
      var abstract = {};
      Array.prototype.forEach.call(numDoc.getElementsByTagName('w:abstractNum'), function (a) {
        var levels = {};
        kids(a, 'lvl').forEach(function (l) {
          var fmt = attr(kid(l, 'numFmt'), 'val');
          levels[attr(l, 'ilvl')] = fmt === 'bullet' ? 'bullet' : 'number';
        });
        abstract[attr(a, 'abstractNumId')] = levels;
      });
      Array.prototype.forEach.call(numDoc.getElementsByTagName('w:num'), function (n) {
        lists[attr(n, 'numId')] = abstract[attr(kid(n, 'abstractNumId'), 'val')] || {};
      });
    }

    var footDoc = xml(await zip.text('word/footnotes.xml'));
    var footById = {};
    if (footDoc) Array.prototype.forEach.call(footDoc.getElementsByTagName('w:footnote'), function (f) {
      var id = attr(f, 'id');
      if (Number(id) > 0) footById[id] = f;
    });

    var report = { counts: {}, notes: [], images: [] };
    function note(key, label, n) {
      n = n || 1;
      if (!report.counts[key]) { report.counts[key] = { label: label, n: 0 }; }
      report.counts[key].n += n;
    }

    var footOrder = [];     // ids in the order they were met
    var imageNo = 0;

    /* The paragraph's own properties, with its style's behind them. */
    function styleOf(p) {
      var id = attr(kid(kid(p, 'pPr'), 'pStyle'), 'val');
      return id ? styles[id] : null;
    }
    function styleName(p) {
      var s = styleOf(p);
      return s ? (attr(kid(s, 'name'), 'val') || '').toLowerCase() : '';
    }
    function pProp(p, name) {
      var own = kid(kid(p, 'pPr'), name);
      if (own) return own;
      var s = styleOf(p);
      return s ? kid(kid(s, 'pPr'), name) : null;
    }
    function rProp(r, p, name) {
      var own = kid(kid(r, 'rPr'), name);
      if (own) return own;
      var sid = attr(kid(kid(r, 'rPr'), 'rStyle'), 'val');
      if (sid && styles[sid] && kid(kid(styles[sid], 'rPr'), name)) return kid(kid(styles[sid], 'rPr'), name);
      var ps = styleOf(p);
      return ps ? kid(kid(ps, 'rPr'), name) : null;
    }

    function runFont(r, p) {
      var f = rProp(r, p, 'rFonts');
      if (!f) return '';
      return attr(f, 'cs') || attr(f, 'ascii') || attr(f, 'hAnsi') || '';
    }

    /* One run -> its words, wrapped in the editor's marks. */
    function runToText(r, p, ctx) {
      var out = '';
      Array.prototype.forEach.call(r.children, function (c) {
        var n = c.localName;
        if (n === 't') {
          /* Jameel Noori draws ﷺ at U+FDD0, which Unicode reserves as "not a
             character" — every other face shows a box there. */
          if (c.textContent.indexOf('\uFDD0') >= 0) note('salawat', 'ﷺ signs typed with a Jameel-only code (rewritten as the standard ﷺ)');
          out += c.textContent.replace(/\uFDD0/g, '\uFDFA');
        }
        else if (n === 'tab') out += '\t';
        else if (n === 'br') {
          if (attr(c, 'type') === 'page') note('pagebreak', 'page breaks (ignored)');
          else out += ' ';
        } else if (n === 'noBreakHyphen') out += '‑';
        else if (n === 'footnoteReference') {
          var id = attr(c, 'id');
          if (footById[id]) {
            if (footOrder.indexOf(id) < 0) footOrder.push(id);
            out += OPEN + '^' + (footOrder.indexOf(id) + 1) + CLOSE;
          }
        } else if (n === 'drawing' || n === 'pict') {
          imageNo += 1;
          var blip = c.getElementsByTagName('a:blip')[0];
          var rid = blip && (blip.getAttribute('r:embed'));
          var target = rid && rels[rid] ? rels[rid].target : '';
          report.images.push({ n: imageNo, path: target ? 'word/' + target.replace(/^\//, '').replace(/^word\//, '') : '' });
          /* Not reported here: the editor puts each picture where this
             placeholder stands (placeWordPictures in admin.js) and names
             only the ones a browser could not draw. */
          out += '[picture ' + imageNo + ']';
        }
      });
      if (!out) return null;

      var font = runFont(r, p);
      var role = roleOf(font);
      ctx.fonts[role || 'other'] = true;
      if (role === 'quran') note('quranfont', 'words in a Quranic font, ' + font + ' (set in Amiri — that font is not on the site)');
      if (font && !role && /[\u0600-\u06FF]/.test(out)) note('font:' + font, 'words in "' + font + '" (set in the site face for their language)');

      var marks = [];
      var bold = on(rProp(r, p, 'b')) || on(rProp(r, p, 'bCs')) || role === 'heading';
      if (bold) marks.push('b');
      if (on(rProp(r, p, 'i')) || on(rProp(r, p, 'iCs'))) marks.push('i');
      var u = rProp(r, p, 'u');
      if (u && attr(u, 'val') !== 'none') marks.push('u');
      if (on(rProp(r, p, 'strike')) || on(rProp(r, p, 'dstrike'))) marks.push('~');
      var va = attr(rProp(r, p, 'vertAlign'), 'val');
      /* A footnote's number is already a superscript mark of its own. */
      if (kid(r, 'footnoteReference')) va = null;
      if (va === 'superscript') marks.push('^');
      else if (va === 'subscript') marks.push('_');
      var sz = attr(rProp(r, p, 'szCs'), 'val') || attr(rProp(r, p, 'sz'), 'val');
      if (sz && ctx.base) {
        var step = (Number(sz) - ctx.base) / 2;      // half-points -> points
        if (step >= 3) marks.push('l');
        else if (step <= -3) marks.push('s');
      }
      var color = attr(rProp(r, p, 'color'), 'val');
      if (color && /^[0-9a-f]{6}$/i.test(color) && !/^000000$/.test(color)) {
        var cr = parseInt(color.slice(0, 2), 16), cg = parseInt(color.slice(2, 4), 16), cb = parseInt(color.slice(4, 6), 16);
        /* The site has two inks. A red-leaning colour takes the red, a
           blue-leaning one the navy; anything else is said, not guessed. */
        if (cr > cg + 40 && cr > cb + 40) marks.push('r');
        else if (cb > cr + 40 && cb >= cg) marks.push('n');
        else if (Math.max(cr, cg, cb) > 60) note('colour', 'words in a colour the site has no ink for (#' + color + ', brought in as ordinary ink)');
      }
      var hl = attr(rProp(r, p, 'highlight'), 'val');
      var shd = rProp(r, p, 'shd');
      if ((hl && hl !== 'none') || (shd && attr(shd, 'fill') && !/^auto$/i.test(attr(shd, 'fill')))) {
        marks.push('h');
      }
      ctx.chars += out.length;
      if (/^\[picture \d+\]$/.test(out) || kid(r, 'footnoteReference')) marks = [];
      if (ctx.heading) marks = marks.filter(function (m) { return m !== 'b' && m !== 'l'; });
      /* A fatwa typed wholly in bold is not emphasising anything: bold is
         its ordinary line, and it comes in as ordinary. */
      if (baseBold) marks = marks.filter(function (m) { return m !== 'b'; });
      /* An Arabic phrase inside an Urdu or English line — a verse and its
         translation in one paragraph — keeps the Arabic face. Known by its
         font, or by being vowelled; never if it has an Urdu letter or word. */
      var plain = out.replace(HARAKAT, '');
      var letters = (plain.match(ARABIC_SCRIPT) || []).length;
      var vowelled = (out.match(HARAKAT) || []).length > letters * 0.12;
      /* A run in an Arabic face is Arabic however short — Word cuts a
         vowelled phrase down to single letters and single vowel marks, and
         a rule that wanted four letters let half a phrase fall back into
         Nastaliq: «زيادة خالى» in Naskh and «عن العوض» beside it not. */
      var marksOnly = !letters && /[\u064B-\u0652\u0670]/.test(out);
      var inArabicFace = (role === 'ar' || role === 'quran') && (letters > 0 || marksOnly);
      var arabicRun = (inArabicFace || (letters >= 4 && vowelled)) &&
        !URDU_ONLY.test(out) && !URDU_WORD.test(' ' + plain.replace(/[^\u0600-\u06FF]+/g, ' ') + ' ');
      var weak = (letters > 0 || marksOnly) && !/[A-Za-z]/.test(out) && !URDU_ONLY.test(out) &&
        !URDU_WORD.test(' ' + plain.replace(/[^\u0600-\u06FF]+/g, ' ') + ' ');
      return { text: out, marks: marks, ar: arabicRun, weak: weak, letters: letters,
               arFont: role === 'ar' || role === 'quran' };
    }

    /* Word cuts one phrase into many runs — a word typed, then corrected,
       is three. Neighbours that wear the same marks are one run again, and
       a space between two marked runs belongs to them. */
    function join(segs, inlineArabic) {
      if (inlineArabic) {
        /* Word cuts a vowelled phrase into pieces too small to judge alone;
           a piece that could be Arabic and follows Arabic is Arabic. Then a
           lone vowelled word — an Urdu word with its zabar written — is not
           a quotation, and goes back to the line's own face. */
        var live = segs.filter(Boolean);
        var flag = live.map(function (g) { return !!g.ar; });
        var prev = false;
        live.forEach(function (g, i) {
          if (!/\S/.test(g.text)) return;
          if (!flag[i] && prev && g.weak) flag[i] = true;
          prev = flag[i];
        });
        var i = 0;
        while (i < live.length) {
          if (!flag[i]) { i += 1; continue; }
          var j = i, total = 0, font = false;
          while (j < live.length && (flag[j] || !/\S/.test(live[j].text))) {
            if (flag[j]) { total += live[j].letters || 0; font = font || live[j].arFont; }
            j += 1;
          }
          if (total < 8 && !font) for (var k = i; k < j; k += 1) flag[k] = false;
          i = j;
        }
        segs = live.map(function (g, n) { return { text: g.text, marks: g.marks, raw: g.raw, ar: flag[n] }; });
      }
      var merged = [];
      segs.forEach(function (g) {
        if (!g) return;
        var last = merged[merged.length - 1];
        var marks = inlineArabic && g.ar ? g.marks.concat(['A']) : g.marks;
        g = { text: g.text, marks: marks, raw: g.raw };
        var key = g.raw || g.marks.join('');
        if (last && (last.key === key || !/\S/.test(g.text))) { last.text += g.text; return; }
        merged.push({ text: g.text, key: key, marks: g.marks });
      });
      return merged.map(function (g) {
        var t = g.text;
        if (!/\S/.test(t)) return t;
        var lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
        t = t.slice(lead.length, t.length - trail.length);
        g.marks.forEach(function (m) { t = OPEN + m + t + CLOSE; });
        return lead + t + trail;
      }).join('');
    }

    function paragraphRuns(p, ctx) {
      var out = [];
      Array.prototype.forEach.call(p.children, function (c) {
        if (c.localName === 'r') out.push(runToText(c, p, ctx));
        else if (c.localName === 'hyperlink') {
          var rid = c.getAttribute('r:id');
          var href = rid && rels[rid] ? rels[rid].target : '';
          var inner = join(kids(c, 'r').map(function (r) { return runToText(r, p, ctx); }));
          out.push({ text: /^(https?:|mailto:)/i.test(href) && inner
            ? OPEN + 'a' + href + UNIT + inner + CLOSE : inner, marks: [], raw: 'link' + out.length });
        } else if (c.localName === 'ins' || c.localName === 'smartTag' || c.localName === 'sdt') {
          if (c.localName === 'ins') note('tracked', 'tracked insertions (kept as plain words)');
          Array.prototype.forEach.call(c.getElementsByTagName('w:r'), function (r) { out.push(runToText(r, p, ctx)); });
        } else if (c.localName === 'del') note('tracked', 'tracked deletions (dropped, as Word shows them accepted)');
      });
      ctx.segs = out;
      return join(out);
    }

    /* Is bold this document's ordinary line? Counted over the body. */
    var baseBold = false;
    (function () {
      var bold = 0, all = 0;
      Array.prototype.forEach.call(docXml.getElementsByTagName('w:p'), function (p) {
        if (/^(heading|title)/.test(styleName(p))) return;
        kids(p, 'r').forEach(function (r) {
          var len = (r.textContent || '').replace(/\s/g, '').length;
          all += len;
          if (on(rProp(r, p, 'b')) || on(rProp(r, p, 'bCs'))) bold += len;
        });
      });
      if (all > 200 && bold / all > 0.6) {
        baseBold = true;
        note('basebold', 'the whole document is bold in Word (brought in as ordinary weight; headings keep theirs)');
      }
    }());

    /* The most common size in the document is "the line's own size". */
    var sizes = {};
    Array.prototype.forEach.call(docXml.getElementsByTagName('w:r'), function (r) {
      var sz = attr(kid(kid(r, 'rPr'), 'szCs'), 'val') || attr(kid(kid(r, 'rPr'), 'sz'), 'val');
      var len = (r.textContent || '').length;
      if (sz && len) sizes[sz] = (sizes[sz] || 0) + len;
    });
    var base = 0, best = 0;
    Object.keys(sizes).forEach(function (s) { if (sizes[s] > best) { best = sizes[s]; base = Number(s); } });
    var defaults = styleDoc && styleDoc.getElementsByTagName('w:docDefaults')[0];
    if (!base && defaults) base = Number(attr(kid(kid(kid(defaults, 'rPrDefault'), 'rPr'), 'sz'), 'val')) || 0;

    /* A text box is where these fatawa keep their evidence — the verse,
       the hadith, the passage quoted. Word stores each box twice (a new
       form and an old one for old readers); the first is read and the copy
       left. Its paragraphs come in as quotations, after the line the box
       was anchored to. */
    function boxesOf(p) {
      var all = Array.prototype.slice.call(p.getElementsByTagName('w:txbxContent'));
      var fresh = all.filter(function (b) {
        for (var a = b.parentNode; a && a !== p; a = a.parentNode) if (a.localName === 'Fallback') return false;
        return true;
      });
      /* Not a box inside a box: the outer one reads its own paragraphs. */
      return (fresh.length ? fresh : all).filter(function (b) {
        for (var a = b.parentNode; a && a !== p; a = a.parentNode) if (a.localName === 'txbxContent') return false;
        return true;
      });
    }

    /* Citations inside a line. Word colours the surah's name, sets the
       numbers plain and opens the bracket in a third run, so a citation
       rarely sits inside one mark: (البقرة 2:275) came out half Naskh and
       half Nastaliq, at the verse's own size. So the marks inside a
       citation are dropped — it is one quiet thing — and the marks that
       were open around it are closed before it and opened again after.
       Round brackets and the Qur'anic pair both count. A short one is
       kept on one line: «(البقرة» at a line's end and «2:188)» on the
       next is a citation nobody can read. */
    function citeSpans(text) {
      var out = '', stack = [], i = 0, n = text.length;
      var CLOSERS = { '(': ')', '\uFD3F': '\uFD3E', '\uFD3E': '\uFD3F' };
      while (i < n) {
        var ch = text.charAt(i);
        if (ch === OPEN) {
          var code = text.charAt(i + 1);
          if (code === 'a') {
            var unit = text.indexOf(UNIT, i);
            if (unit < 0) { out += text.slice(i); break; }
            stack.push('a'); out += text.slice(i, unit + 1); i = unit + 1; continue;
          }
          stack.push(code); out += ch + code; i += 2; continue;
        }
        if (ch === CLOSE) { stack.pop(); out += ch; i += 1; continue; }
        var closer = CLOSERS[ch];
        if (closer && stack.indexOf('a') < 0 && stack.indexOf('c') < 0 && stack.indexOf('k') < 0) {
          var j = i + 1, inner = [], plain = '', ok = false, depth = stack.slice();
          while (j < n && j - i < 160) {
            var cj = text.charAt(j);
            if (cj === OPEN) { if (text.charAt(j + 1) === 'a') break; depth.push(text.charAt(j + 1)); j += 2; continue; }
            if (cj === CLOSE) { depth.pop(); j += 1; continue; }
            if (cj === closer) { ok = true; break; }
            if (CLOSERS[cj] || cj === ')') break;
            plain += cj; j += 1;
          }
          var words = plain.replace(/^[\s\u200E\u200F]+|[\s\u200E\u200F]+$/g, '').replace(/\s+/g, ' ');
          if (ok && words.length >= 6 && words.length <= 110 &&
              /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(words) && /[A-Za-z\u0600-\u06FF]{2}/.test(words) &&
              !/^(d\.|b\.|r\.|c\.)\s/i.test(words) && !/^(\u0645\u062A\u0648\u0641|\u0645\.)/.test(words)) {
            /* `k` is a citation short enough to stay on one line. */
            out += stack.map(function () { return CLOSE; }).join('') +
              OPEN + (words.length <= 26 ? 'k' : 'c') + ch + words + closer + CLOSE +
              depth.map(function (m) { return OPEN + m; }).join('');
            stack = depth; i = j + 1; continue;
          }
        }
        out += ch; i += 1;
      }
      /* Marks left holding nothing (opened only to be closed) are dropped. */
      var before;
      do { before = out; out = out.replace(/\u0002[^a\u0002\u0003](\s*)\u0003/g, '$1'); } while (out !== before);
      return out;
    }

    function blockFor(p, bodyOf, quote) {
      var ctx = { fonts: {}, chars: 0, base: base,
                  heading: /^(heading|title|عنوان)/.test(styleName(p)) };
      var text = bodyOf(p, ctx).replace(/\s+/g, function (m) { return m.indexOf('\t') >= 0 ? ' ' : ' '; }).trim();
      if (!text) return null;
      var name = styleName(p);
      var prefix = '';
      var lvl = attr(kid(pProp(p, 'numPr'), 'ilvl'), 'val');
      var numId = attr(kid(pProp(p, 'numPr'), 'numId'), 'val');
      var heading = /^(heading|title|عنوان)/.test(name);
      if (quote) prefix = '> ';
      else if (heading) {
        var h = Number((name.match(/\d+/) || [1])[0]);
        prefix = name.indexOf('title') === 0 || h <= 2 ? '## ' : '### ';
      } else if (numId && numId !== '0') {
        var kind = (lists[numId] || {})[lvl || '0'] === 'bullet' ? '- ' : '1. ';
        prefix = kind;
      }
      var bare = text.replace(/\u0002a[^\u001F]*\u001F/g, '').replace(/\u0002.|\u0003/g, '');
      var lang = languageOf(bare, ctx.fonts);
      if (lang && lang !== 'ar' && ctx.segs) text = join(ctx.segs, true).replace(/\s+/g, ' ').trim();
      /* A citation — a whole paragraph in brackets with a volume, a page or
         a number in it, or one that says "Reference:" — is the quiet
         register here as everywhere on this site: a footnote, or, inside a
         quoted passage, its small line. Never larger than what it cites. */
      var cite = !heading && bare.length > 20 && /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(bare) &&
        (/^\s*[(\[].*[)\]][\s.\u06D4]*$/.test(bare) || /^Reference\s*:/i.test(bare));
      if (cite) {
        text = text.replace(/\u0002[ls]/g, '\u0002b').replace(/\u0002b([^\u0002\u0003]*)\u0003/g, '$1');
        if (quote) text = OPEN + 'c' + text + CLOSE;
        else if (!numId || numId === '0') prefix = '[fn] ';
      }
      /* The same for a citation that closes an Arabic passage in its own
         paragraph — (لباب التأويل، 1/150) after the words it sources. */
      if (lang === 'ar' && !cite) {
        text = text.replace(/(\([^()\u0002\u0003\u001F]*[0-9\u0660-\u0669\u06F0-\u06F9][^()\u0002\u0003\u001F]*\))([\u0003\s]*)$/,
          function (m, ref, tail) {
            var inside = ref.slice(1, -1).replace(/^[\s\u200E\u200F]+|[\s\u200E\u200F]+$/g, '');
            return OPEN + (inside.length <= 26 ? 'k' : 'c') + '(' + inside + ')' + CLOSE + tail;
          });
      }
      /* And a citation inside a sentence — (خزائن العرفان، البقرۃ: 278) — is
         marked as one, so the page can set every citation in one quiet
         colour. Brackets holding a number and a word; a mark may sit whole
         inside them, never half. */
      if (!cite) text = citeSpans(text);
      var tokens = '';
      if (lang) tokens += '[' + lang + '] ';
      var jc = attr(pProp(p, 'jc'), 'val');
      if (jc === 'center') tokens += '[c] ';
      /* Justified English on a phone is rivers of white; Urdu keeps it. */
      else if ((jc === 'both' || jc === 'distribute') && lang !== 'en') tokens += '[j] ';
      else if (jc && jc !== 'left' && jc !== 'start' && jc !== 'right' && jc !== 'end') { /* unknown */ }
      if (prefix === '- ' || prefix === '1. ') {
        if (lvl === '1' || Number(lvl) >= 1) tokens += Number(lvl) >= 2 ? '[i2] ' : '[i1] ';
      }
      return prefix + tokens + typeset(text);
    }

    /* The house's typography, which a typewriter habit in Word does not
       have: curled quotes and apostrophes, and no space before an Urdu or
       Arabic comma, full stop or semicolon. Marks, never wording. */
    function typeset(t) {
      var before = t;
      t = t.replace(/\s+([\u0003]*)([\u060C\u06D4\u061B])/g, '$1$2');
      t = t.replace(/([A-Za-z\u00C0-\u024F])'([A-Za-z])/g, '$1\u2019$2');
      t = t.replace(/(^|[\s(\[\u0002-\u0003\u2014])"(?=\S)/g, '$1\u201C').replace(/"/g, '\u201D');
      t = t.replace(/(^|[\s(\[])'(?=\S)/g, '$1\u2018').replace(/'/g, '\u2019');
      if (t !== before) note('typeset', 'lines whose quotes or comma spacing were set in the house style (marks only, no wording)');
      return t;
    }

    /* A table is the editor's table block — a row to a line, cells
       between pipes, `|!` for a header row, `|>` for a cell merged into
       the one before (admin.js, readRows, says the whole of it). What a
       table in Word has that the block cannot hold is said, not dropped:
       a cell merged downwards comes in empty, a table inside a cell comes
       in as words in that cell, and cell shading is not kept. */
    function cellLine(head, cells) {
      return cells.map(function (cell, i) {
        return (i === 0 && head ? '|! ' : '| ') + cell.text.replace(/\|/g, '\\|') + ' ' +
          new Array(Math.max(1, cell.span)).join('|> ');
      }).join('') + '|';
    }
    /* Is every letter of a cell under a bold mark? Then a first row of
       them is a header row typed by hand. Returns the words without the
       bold, which a header cell already has. */
    function boldOnly(t) {
      var stack = [], out = '', outside = '';
      for (var i = 0; i < t.length; i += 1) {
        var ch = t.charAt(i);
        if (ch === OPEN) {
          var code = t.charAt(i + 1);
          if (code === 'a') {
            var unit = t.indexOf(UNIT, i);
            if (unit < 0) return null;
            stack.push('a'); out += t.slice(i, unit + 1); i = unit; continue;
          }
          stack.push(code); if (code !== 'b') out += ch + code; i += 1; continue;
        }
        if (ch === CLOSE) { if (stack.pop() !== 'b') out += ch; continue; }
        if (stack.indexOf('b') < 0) outside += ch;
        out += ch;
      }
      return /\S/.test(outside) || !/\S/.test(t) ? null : out;
    }
    function tableFor(tbl) {
      var fonts = {}, words = '';
      var rows = kids(tbl, 'tr').map(function (tr) {
        var head = !!kid(kid(tr, 'trPr'), 'tblHeader');
        var cells = kids(tr, 'tc').map(function (tc) {
          var pr = kid(tc, 'tcPr');
          var span = Number(attr(kid(pr, 'gridSpan'), 'val')) || 1;
          var vm = kid(pr, 'vMerge');
          var shd = kid(pr, 'shd');
          if (shd && attr(shd, 'fill') && !/^(auto|ffffff)$/i.test(attr(shd, 'fill'))) {
            note('cellshade', 'cell shading in tables (not kept)');
          }
          if (vm && attr(vm, 'val') !== 'restart') {
            note('vmerge', 'table cells merged downwards (the lower cells come in empty)');
            return { text: '', span: span };
          }
          if (tc.getElementsByTagName('w:tbl').length) note('nested', 'tables inside a table cell (their words put into the cell)');
          var parts = [];
          Array.prototype.forEach.call(tc.getElementsByTagName('w:p'), function (cp) {
            var ctx = { fonts: {}, chars: 0, base: base };
            var t = paragraphRuns(cp, ctx).replace(/\s+/g, ' ').trim();
            Object.keys(ctx.fonts).forEach(function (f) { fonts[f] = true; });
            if (t) parts.push(t);
          });
          var text = typeset(parts.join(' '));
          words += ' ' + text.replace(/\u0002a[^\u001F]*\u001F/g, '').replace(/\u0002.|\u0003/g, '');
          return { text: text, span: span };
        });
        return { head: head, cells: cells };
      }).filter(function (r) {
        return r.cells.some(function (c) { return /\S/.test(c.text); });
      });
      if (!rows.length) return null;
      /* No header row marked in Word, but a first row set wholly in bold
         over others that are not: that is a header row typed by hand. */
      if (rows.length > 1 && !rows[0].head) {
        var plain = rows[0].cells.map(function (c) { return boldOnly(c.text); });
        var filled = rows[0].cells.filter(function (c) { return /\S/.test(c.text); }).length;
        if (filled && plain.every(function (p, i) { return p !== null || !/\S/.test(rows[0].cells[i].text); })) {
          rows[0].head = true;
          rows[0].cells.forEach(function (c, i) { if (plain[i] !== null) c.text = plain[i]; });
        }
      }
      /* The table reads the way its words do; Word's right-to-left table
         flag decides only a table with no letters to go by. */
      var lang = languageOf(words, fonts);
      if (!lang && kid(kid(tbl, 'tblPr'), 'bidiVisual')) lang = 'ur';
      return (lang ? '[' + lang + '] ' : '') + rows.map(function (r) { return cellLine(r.head, r.cells); }).join('\n');
    }

    var blocks = [];
    var bodyEl = kid(docXml.documentElement, 'body');
    Array.prototype.forEach.call(bodyEl.children, function (el) {
      if (el.localName === 'p') {
        var b = blockFor(el, paragraphRuns);
        if (b) blocks.push(b);
        var found = boxesOf(el);
        if (found.length > 1) note('boxorder', 'text boxes floating beside one line (brought in as quotations in the order Word stores them — check their order against the printed page)', found.length);
        found.forEach(function (box) {
          kids(box, 'p').forEach(function (bp) {
            var q = blockFor(bp, paragraphRuns, true);
            if (q) blocks.push(q);
          });
        });
      } else if (el.localName === 'tbl') {
        var t = tableFor(el);
        if (t) blocks.push(t);
      } else if (el.localName === 'sectPr') { /* page setup */ }
      else note('other:' + el.localName, 'unsupported elements: ' + el.localName);
    });

    /* Footnotes, in the order they were referenced — the number a reader
       sees is the one the mark carries. */
    footOrder.forEach(function (id, i) {
      var parts = [];
      Array.prototype.forEach.call(footById[id].getElementsByTagName('w:p'), function (fp) {
        var ctx = { fonts: {}, chars: 0, base: base };
        var t = paragraphRuns(fp, ctx).replace(/\s+/g, ' ').trim();
        if (t) parts.push({ t: t, lang: languageOf(t.replace(/[\u0002\u0003\u001F]/g, ''), ctx.fonts) });
      });
      if (!parts.length) return;
      var text = typeset(parts.map(function (x) { return x.t; }).join(' '));
      var lang = parts[0].lang;
      blocks.push('[fn] ' + (lang ? '[' + lang + '] ' : '') + (i + 1) + ' ' + text);
    });

    if (zip.has('word/comments.xml')) note('comments', 'Word comments (not imported)');
    if (zip.has('word/header1.xml') || zip.has('word/header2.xml')) note('header', 'page headers and footers (not imported)');

    var images = [];
    for (var i = 0; i < report.images.length; i += 1) {
      var im = report.images[i];
      if (im.path && zip.has(im.path)) images.push({ n: im.n, name: im.path.split('/').pop(), bytes: await zip.bytes(im.path) });
    }
    /* The language most of the piece is in goes unmarked, as it does in
       everything typed into the editor: the page says it once. A mark on
       every paragraph set each at its "other script" size and gap — an
       English paragraph at 15px beside a list at 17. */
    var weight = { ur: 0, ar: 0, en: 0 };
    var HEAD = /^((?:## |### |> |- |\d+\. |\[fn\] )?)\[(ur|ar|en)\] /;
    blocks.forEach(function (b) { var m = b.match(HEAD); if (m) weight[m[2]] += b.length; });
    var main = Object.keys(weight).sort(function (a, b) { return weight[b] - weight[a]; })[0];
    blocks = blocks.map(function (b) { var m = b.match(HEAD); return m && m[2] === main ? b.replace(HEAD, '$1') : b; });

    return {
      language: main,
      text: blocks.join('\n\n'),
      images: images,
      report: Object.keys(report.counts).map(function (k) { return report.counts[k]; }),
      blocks: blocks.length
    };
  }

  root.DocxImport = { convert: convert, _unzip: unzip };
}(typeof window !== 'undefined' ? window : globalThis));
