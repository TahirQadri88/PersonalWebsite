/* The editor.

   Reads content.js into a working copy, lets you change it through forms,
   and writes the file back out as text for you to paste into GitHub. It
   never saves anything by itself — a static site has nothing to save to —
   so nothing you do here can break the live site until you choose to
   commit it.

   Fields are built with DOM methods rather than innerHTML, so a title
   containing a quote or an angle bracket is never parsed as markup. */

(function () {
  'use strict';

  /* ---- The way in ---------------------------------------------------

     One, and only one: the Firebase sign-in at the foot of this file. The
     words go to Google, what comes back is an ID token, and the Worker
     verifies its signature before it will commit anything.

     A passphrase latch stood beside it for a long time and is gone —
     `PASS_HASH`, a SHA-256 constant compared against what was typed. It
     was dead already, since the branch only ran when Firebase was not
     configured, and it was a liability while it sat here: a bare,
     unsalted hash of a human-chosen phrase, in a PUBLIC repository, which
     is an offline crack of a few minutes and may name a phrase used
     elsewhere. Worse, it was a fail-open — unconfigure Firebase by
     accident and the latch quietly became the whole lock, which is the
     exact shape of the Worker's own EDITOR_EMAIL fault.

     An editor with no sign-in configured now refuses to open at all.
     `Files…` still works and needs no sign-in: it hands over the files to
     paste in by hand, which is the right fallback because it writes
     nothing anywhere by itself. */

  /* Each set in the script it names, so the button for Urdu is written in
     Nastaleeq and the choice can be made by looking rather than by
     knowing what Nastaleeq means. */
  var LANGUAGES = [
    { value: 'ur', label: 'اردو', cls: 'urdu' },
    { value: 'ar', label: 'عربی', cls: 'arabic' },
    { value: 'en', label: 'English', cls: '' }
  ];

  var source = window.siteContent || {};
  /* Deep copy, so the page you are editing is never the page you are
     reading from. */
  var model = JSON.parse(JSON.stringify({
    site: source.site || {},
    /* The homepage's own words. They are edited here and written back
       into index.html on publish — see buildIndex — so they belong in
       the model beside the records, not in the page. */
    nav: source.nav || [],
    hero: source.hero || {},
    about: source.about || {},
    contact: source.contact || {},
    footer: source.footer || {},
    categories: source.categories || [],
    rulings: source.rulings || []
  }));

  /* Ids are permanent — they are in links already shared. Remember the
     ones we loaded so a rename can be flagged rather than silently made. */
  var originalIds = {};
  eachRecord(function (record) {
    originalIds[record.id] = true;
  });

  var dirty = false;
  var editor = document.getElementById('editor');
  var dirtyNote = document.getElementById('dirty-note');
  var filterInput = document.getElementById('filter');

  /* ---- Walking the model ---- */

  function eachRecord(fn) {
    (model.categories || []).forEach(function (category) {
      (category.works || []).forEach(function (work, index) {
        fn(work, category.works, index, category);
      });
    });
    (model.rulings || []).forEach(function (ruling, index) {
      fn(ruling, model.rulings, index, null);
    });
  }

  /* The entry an `alsoIn` or a `seeAlso` names, or null. A page is never
     written from an unresolved id: a typo, or a record since deleted,
     would cost a dead link on a published page rather than a missing one.

     There were two of these until the vegetarianism ruling was split into
     an English page and an Urdu one. `twinOf` resolved `alsoIn` and
     insisted the target carry a `page`, on the reasoning — written down,
     and wrong — that "a translation pair is only ever two posts". A
     fatwa in two languages is a translation pair and has no `page`: its
     file is `works/<id>.html`, derived from the id, which
     `site.ownPage` already knew. The requirement had never been about
     linkability at all, since every record has a page by that rule; it
     was about the one shape the field had been used in so far.

     So they are one function. If a reason ever appears to let `alsoIn`
     reach somewhere `seeAlso` may not, split them again — but on that
     reason, not on `page`. */
  function relatedOf(id) {
    var found = null;
    allRecords().forEach(function (entry) {
      if (entry.record.id === id) found = entry;
    });
    return found;
  }

  /* The cross-language pair, written once and used by both builders.

     It is a helper rather than the same markup typed into each because
     this file already records what that costs: buildPost and buildWork
     carry deliberately identical standfirst markup, and a patch anchored
     on it removed one copy and left the other, so the test went green on
     a fault that was still there. One function cannot do that.

     Both callers need `site.ownPage` rather than `twin.record.page`.
     buildPost read the field directly and took the filename off it with
     `split('/').pop()` — which works only while both ends are posts in
     the same folder, and silently writes `undefined` the moment one end
     is a fatwa, whose file is works/<id>.html derived from its id. A post
     and a work both sit one folder down, so `../` + ownPage is right from
     either. */
  function altHreflang(record, twin, base, url) {
    if (!twin) return [];
    var e = site.escapeHtml;
    var mine = { language: record.language || 'en', href: url };
    var theirs = {
      language: twin.record.language || 'en',
      href: base + site.ownPage(twin.record)
    };
    /* x-default answers one question — where a reader whose language is
       neither of these should land — so both pages have to give the same
       answer, and for months they did not. Each named *itself*: two
       pages claiming to be the one fallback for the same piece, so a
       crawler coming from the English side was sent to the English page
       and from the Urdu side to the Urdu one.

       It is the English page, the author's call: English is the
       wider-reach of the two, so a reader with neither language is
       likelier to cope with it.

       The last branch is not a shrug. For a pair with no English side —
       Urdu and Arabic, which this library has not got yet — naming "the
       page being written" would put the two sides straight back into
       disagreeing with each other, which is the whole fault. Sorting the
       two ids and taking the first is arbitrary about *which* page wins
       and exact about the thing that matters: both sides run this and
       both get the same answer. */
    var fallback = mine.language === 'en' ? mine.href
      : theirs.language === 'en' ? theirs.href
      : (String(record.id) < String(twin.record.id) ? mine.href : theirs.href);
    return [
      '    <link rel="alternate" hreflang="' + e(mine.language) + '" href="' + e(mine.href) + '" />',
      '    <link rel="alternate" hreflang="' + e(theirs.language) + '" href="' + e(theirs.href) + '" />',
      '    <link rel="alternate" hreflang="x-default" href="' + e(fallback) + '" />'
    ];
  }

  /* The visible line, in the language it goes TO — whoever wants it reads
     that language, so offering it in the one they are already reading
     helps nobody. `.urdu` carries `text-align: right`, so an Urdu line on
     an English page takes `align-left` beside it; one line, so no
     `own-edge`. */
  function altLine(twin, rtl, cls) {
    if (!twin) return null;
    var e = site.escapeHtml;
    var t = twin.record;
    var trtl = t.language === 'ur' || t.language === 'ar';
    var script = t.language === 'ur' ? 'urdu' : t.language === 'ar' ? 'arabic' : 'latin';
    var words = t.language === 'ur' ? 'اردو میں پڑھیے'
      : t.language === 'ar' ? 'العربية میں پڑھیے' : 'Read this in English';
    return '        <p class="' + (cls || 'post-alt') + '"><a class="text-link ' + script +
      (trtl && !rtl ? ' align-left' : '') + '" lang="' + e(t.language || 'en') +
      '" dir="' + (trtl ? 'rtl' : 'ltr') + '" href="' +
      e('../' + site.ownPage(t)) + '">' + e(words) + '</a></p>';
  }

  function allRecords() {
    var out = [];
    eachRecord(function (record, list, index, category) {
      out.push({ record: record, list: list, index: index, category: category });
    });
    return out;
  }

  function markDirty() {
    dirty = true;
    dirtyNote.textContent = 'Unsaved changes';
  }

  /* Today, where the person editing is — not in UTC. toISOString() gives
     UTC, and Karachi is five hours ahead of it, so a post written between
     midnight and five in the morning was stamped with yesterday. */
  function today() {
    var now = new Date();
    return now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
  }

  /* A record that was just changed is a record that was just updated, and
     the strip on the homepage reads that.

     Stamped as it is edited rather than at publish time. A publish
     rewrites every page in the library whether or not anything about it
     changed — that is deliberate, and it is why there is never a "does
     this still match" question to answer by hand — so stamping there
     would mark all twenty-three as new, every time, and the strip would
     say nothing at all. */
  function touch(record) {
    if (!record || !record.id) return;
    record.updated = today();
  }

  /* ---- What a publish actually has to send ---- */

  /* A publish rebuilds every page and redraws every share card, because a
     page is purely derived from content.js and there is therefore no "has
     this changed" question to answer about one. That invariant is right
     and is kept: the building is unchanged.

     What was wrong is that all of it was then SENT. Measured on this
     library, one corrected typo uploaded 75 files and 2.3MB from the
     author's phone, and 1.8MB of that was 35 JPEG share cards redrawn one
     canvas at a time. The Worker commits only what differs, so nearly all
     of that drawing and uploading was thrown away at the far end — paid
     for on mobile data and a phone's battery, for nothing.

     So the SENDING is narrowed: a record's page and card go only when
     that record has really changed since the editor opened or since the
     last publish. content.js, sitemap.xml and the three generated landing
     pages always go, because each is built from the whole library and
     changes whenever anything does.

     The danger this has to answer is a change to a BUILDER rather than to
     a record — a new line in buildWork, a different drawCard, the CSP
     constant — which must reach every page and would otherwise reach
     none. The editor cannot detect that, so it is not guessed at: any
     change outside the records themselves rebuilds the lot (see
     siteSignature), `Rebuild every page` beside Publish says the rest
     plainly, and `Files…` always hands over everything. */
  var baseline = null;

  function recordSignature(entry) {
    var title = entry.category ? entry.category.title
      : 'Islamic rulings';
    var body = bodies[entry.record.id];
    /* The category's title is in here because a card is drawn with it —
       renaming a category has to redraw the cards under it. */
    return JSON.stringify(entry.record) + '\u0000' + title +
      '\u0000' + (body === undefined ? '' : body);
  }

  /* Everything in the model that is NOT a record. A category renamed, a
     line changed in the author's introduction, a new header link: each
     reaches pages no single record owns, so any change here rebuilds
     everything rather than trying to work out which pages care. */
  function siteSignature() {
    var copy = JSON.parse(JSON.stringify(model));
    (copy.categories || []).forEach(function (category) { category.works = []; });
    copy.rulings = [];
    return JSON.stringify(copy);
  }

  function takeBaseline() {
    var records = {};
    allRecords().forEach(function (entry) {
      records[entry.record.id] = recordSignature(entry);
    });
    baseline = { site: siteSignature(), records: records };
  }

  /* One record is back in step with what is committed. Called when a
     post's page has just been read back and nothing has been edited —
     without it, merely opening a row would mark that post changed. */
  function rebaseRecord(id) {
    if (!baseline) return;
    allRecords().forEach(function (entry) {
      if (entry.record.id === id) baseline.records[id] = recordSignature(entry);
    });
  }

  function recordChanged(entry) {
    /* No baseline means nothing is known, so nothing is skipped. A record
       the baseline has never seen is new, which counts as changed. */
    if (!baseline) return true;
    return baseline.records[entry.record.id] !== recordSignature(entry);
  }

  function mustRebuildAll() {
    if (!baseline) return true;
    if (baseline.site !== siteSignature()) return true;
    var box = document.getElementById('rebuild-all');
    return !!(box && box.checked);
  }

  /* ---- Small builders ---- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  var fieldSerial = 0;

  /* The label was never joined to its control — a sighted mouse user
     never notices, because the text sits right above the box either way,
     but a screen reader announces the field as unlabelled, and a click on
     the words does nothing. `wrap.own(control)` closes that: it gives the
     control the id the label already points to, on whichever element in
     the field is the one a person actually types into. */
  function field(labelText, hintText) {
    var wrap = el('div', 'admin-field');
    var label = el('label', null, labelText);
    if (hintText) {
      var hint = el('span', 'hint', ' — ' + hintText);
      label.appendChild(hint);
    }
    wrap.appendChild(label);
    var id = 'field-' + (++fieldSerial);
    label.id = id + '-label';
    label.htmlFor = id;
    /* The one-control case: the field has a single input or textarea, and
       the label's `for` points straight at it. */
    wrap.own = function (control) {
      control.id = id;
      return control;
    };
    /* The several-controls case — a row of chip buttons, a tag box with
       its own input inside. `for` needs one target and there isn't one,
       so the row is a labelled group instead; each button or pill still
       carries its own text, so nothing inside goes unnamed. */
    wrap.group = function (container) {
      container.setAttribute('role', 'group');
      container.setAttribute('aria-labelledby', label.id);
      return container;
    };
    return wrap;
  }

  /* Keeps a text input in the right script, direction and font for the
     language chosen — the same rule the site itself follows. */
  function applyScript(input, language) {
    input.classList.remove('urdu', 'arabic', 'latin');
    input.classList.add(language === 'ur' ? 'urdu' : language === 'ar' ? 'arabic' : 'latin');
    input.setAttribute('dir', language === 'ur' || language === 'ar' ? 'rtl' : 'ltr');
    input.setAttribute('lang', language || 'en');
  }

  function textInput(value, onInput) {
    var input = document.createElement('input');
    input.type = 'text';
    input.value = value == null ? '' : value;
    input.addEventListener('input', function () {
      onInput(input.value);
      markDirty();
    });
    return input;
  }

  function textArea(value, onInput) {
    var area = document.createElement('textarea');
    area.value = value == null ? '' : value;
    area.addEventListener('input', function () {
      onInput(area.value);
      markDirty();
    });
    return area;
  }

  /* A row of buttons where a dropdown would have been. One is on; pressing
     it again turns it off where that is allowed, which is how the kind is
     cleared without selecting an empty option nobody can see. */
  function chipGroup(items, value, onPick, clearable) {
    var box = el('div', 'chip-group');
    var buttons = [];

    function select(chosen) {
      buttons.forEach(function (entry) {
        entry.button.setAttribute('aria-pressed', entry.value === chosen ? 'true' : 'false');
      });
    }

    items.forEach(function (item) {
      var button = el('button', 'chip' + (item.cls ? ' ' + item.cls : ''));
      button.type = 'button';
      button.textContent = item.text;
      /* A chip that names a drawing shows it. Eleven names in a row say
         nothing about which is a book and which is a pen, and the whole
         point of choosing one is what it looks like. */
      if (item.icon) button.insertAdjacentHTML('afterbegin', site.icon(item.icon, 'icon-inline'));
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', function () {
        var next = clearable && button.getAttribute('aria-pressed') === 'true' ? '' : item.value;
        select(next);
        onPick(next);
      });
      buttons.push({ button: button, value: item.value });
      box.appendChild(button);
    });

    select(value);
    box.select = select;
    return box;
  }

  /* Every kind already used in the library, so the buttons offer the
     author's own vocabulary rather than a list guessed here. */
  function kindsInUse() {
    var seen = {};
    var out = [];
    eachRecord(function (record) {
      if (record.kind && !seen[record.kind]) {
        seen[record.kind] = true;
        out.push(record.kind);
      }
    });
    return out;
  }

  /* Tags as pills, each with its own ×, and a box that takes one at a
     time. Enter or a comma commits it; backspace in an empty box takes
     the last one back, which is what every tag field anyone has used
     does. */
  function tagBox(record) {
    var box = el('div', 'tag-box');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'tag-input';
    input.placeholder = 'add a tag';
    /* The group's aria-labelledby names the box as a whole — "Tags" — not
       this input specifically, so the input still needs a name of its own
       to announce what typing into it does. */
    input.setAttribute('aria-label', 'Add a tag');

    /* And the box has to take that script too, not only the pills below
       it. This is the one that was reported as *the space bar going
       backspace*, on a Windows desktop and an iPhone alike — which is
       what said it could not be a keyboard.

       Every tag in this library is Urdu. The box was plain and so read
       left to right, and a space typed at the end of right-to-left words
       inside a left-to-right box is a neutral character: it takes the
       box's direction and lands on the far side of everything just
       typed, carrying the caret with it. `سورۂ زخرف` has a space in it,
       so it happened on most tags anybody types.

       Nothing was wrong with the text. `value` was always right and
       `selectionStart` was always at the end, which is why it survived
       three rounds of looking — the fault is only in where the box draws
       the caret, and no assertion about the string can see it.

       Same `follow` as `lineInput`, except the fallback is the record's
       own language rather than English: an empty box on an Urdu post
       should already be right to left, so the first letter typed does
       not have to turn it round. */
    var follow = function () {
      applyScript(input, scriptOf(input.value, record.language) || record.language || 'en');
    };
    follow();
    input.addEventListener('input', follow);

    function draw() {
      Array.prototype.slice.call(box.querySelectorAll('.tag-pill')).forEach(function (node) {
        box.removeChild(node);
      });
      (record.tags || []).forEach(function (tag, index) {
        /* An English tag in Nastaliq is unreadable, so each pill takes the
           script it is written in — the same test the site itself uses. */
        var pill = el('span', 'tag-pill' + (/[؀-ۿݐ-ݿ]/.test(tag) ? ' urdu' : ''));
        pill.appendChild(document.createTextNode(tag));
        var kill = el('button', 'tag-kill', '×');
        kill.type = 'button';
        kill.title = 'Remove ' + tag;
        kill.setAttribute('aria-label', 'Remove ' + tag);
        kill.addEventListener('click', function () {
          record.tags.splice(index, 1);
          if (!record.tags.length) record.tags = undefined;
          draw();
          markDirty();
        });
        pill.appendChild(kill);
        box.insertBefore(pill, input);
      });
    }

    function commit() {
      var value = input.value.trim().replace(/[,،]+$/, '').trim();
      if (!value) { input.value = ''; return; }
      if (!record.tags) record.tags = [];
      if (record.tags.indexOf(value) === -1) record.tags.push(value);
      input.value = '';
      draw();
      markDirty();
    }

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ',' || event.key === '،') {
        event.preventDefault();
        commit();
        return;
      }
      if (event.key === 'Backspace' && !input.value && (record.tags || []).length) {
        record.tags.pop();
        if (!record.tags.length) record.tags = undefined;
        draw();
        markDirty();
      }
    });
    /* Clicking away should not throw away what was typed. */
    input.addEventListener('blur', commit);

    box.appendChild(input);
    draw();

    /* The one way in besides typing: a suggestion accepted whole, still
       just a pill with the same × as one typed by hand. */
    box.addTags = function (list) {
      list.forEach(function (tag) {
        if (!record.tags) record.tags = [];
        if (record.tags.indexOf(tag) === -1) record.tags.push(tag);
      });
      draw();
      markDirty();
    };
    return box;
  }

  /* ---- Posts ----

     A post is a page of writing rather than a record of a file, so its
     words live in its own HTML file and not in content.js. The editor
     holds them here while you work, keyed by id. */

  var POSTS_CATEGORY = 'posts';
  var bodies = {};

  /* ---- Pictures inside a post ----

     A fatwa carries seals, stamps, signatures and calligraphy, and those
     are pictures, not words. One is written into the writing as a block
     of its own,

       [c] ![caption](files/media/<record-id>/<name>.png)

     and lives at that path in the repository. Until a publish has sent it
     the picture exists only here, as base64 — the same shape a card is
     sent in — keyed by the path the writing names. `mediaSizes` is what
     the page's width and height attributes are written from: known for a
     picture added here, and read back off the `img` for one already
     published, so rebuilding a page does not lose them. */
  var pendingMedia = {};
  var mediaSizes = {};
  var FIGURE_BLOCK = /^!\[([^\n]*)\]\((files\/media\/[a-z0-9-]+\/[a-z0-9-]+\.(?:jpg|png|webp))\)$/;
  var MEDIA_TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  /* The Worker refuses a file over 512KB of text, and base64 is a third
     larger than the bytes: 500,000 characters is about 375KB of picture,
     which is a seal at 1600px with room to spare. */
  var MEDIA_LIMIT = 500000;
  var MEDIA_LONG_SIDE = 1600;

  function mediaType(path) {
    return MEDIA_TYPE[String(path || '').split('.').pop()] || 'image/jpeg';
  }

  /* A caption is plain words: no marks, no line breaks, nothing that
     could close the brackets it is written between. */
  function cleanCaption(text) {
    return String(text || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function mediaSlug(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  }

  /* A name no other picture of this record is using — in memory or in
     any writing — so a second seal does not overwrite the first. */
  function freeMediaPath(recordId, base, ext) {
    var stem = 'files/media/' + recordId + '/' + (mediaSlug(base) || 'picture');
    var all = Object.keys(bodies).map(function (id) { return bodies[id] || ''; }).join('\n');
    var path = stem + '.' + ext;
    for (var n = 2; pendingMedia[path] || all.indexOf('](' + path + ')') !== -1; n += 1) {
      path = stem + '-' + n + '.' + ext;
    }
    return path;
  }

  /* Every picture path a body names. */
  function mediaInBody(text) {
    var out = [];
    String(text || '').split(/\n\s*\n/).forEach(function (raw) {
      var b = readBlock(raw);
      if (b.kind === 'figure') out.push(b.src);
    });
    return out;
  }

  /* The pictures not yet in the repository that a publish has to carry:
     only those some writing still names — one put in and taken out again
     is not sent — and, when `ids` is given, only those of the records
     whose pages are going. */
  function mediaFiles(ids) {
    var seen = {};
    var out = [];
    Object.keys(bodies).forEach(function (id) {
      if (ids && !ids[id]) return;
      mediaInBody(bodies[id]).forEach(function (path) {
        if (seen[path] || !pendingMedia[path]) return;
        seen[path] = true;
        out.push({ path: path, text: pendingMedia[path].base64, binary: true });
      });
    });
    return out;
  }

  function decodePicture(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('This browser cannot draw that picture — save it as a JPEG or PNG and try again.'));
      };
      img.src = url;
    });
  }

  function hasTransparency(ctx, w, h) {
    var data = ctx.getImageData(0, 0, w, h).data;
    for (var i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
    return false;
  }

  /* A picture made small enough to publish, in the browser. At most 1600px
     on its long side; a PNG if any of it is see-through — a seal or a
     signature on nothing, which a JPEG would put on a white card that
     shows at night — else a JPEG at 0.85. Quality, then size, step down
     until it fits under MEDIA_LIMIT. */
  function shrinkPicture(blob) {
    return decodePicture(blob).then(function (img) {
      var w0 = img.naturalWidth;
      var h0 = img.naturalHeight;
      if (!w0 || !h0) throw new Error('that picture has no size');
      var scale = Math.min(1, MEDIA_LONG_SIDE / Math.max(w0, h0));
      var quality = 0.85;
      var clear = null;
      for (var attempt = 0; attempt < 16; attempt += 1) {
        var w = Math.max(1, Math.round(w0 * scale));
        var h = Math.max(1, Math.round(h0 * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        if (clear === null) clear = !/jpe?g/i.test(blob.type || '') && hasTransparency(ctx, w, h);
        var url = clear ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
        var base64 = url.slice(url.indexOf(',') + 1);
        if (base64 && base64.length <= MEDIA_LIMIT) {
          return { base64: base64, ext: clear ? 'png' : 'jpg', width: w, height: h };
        }
        if (!clear && quality > 0.6) quality = Math.round((quality - 0.1) * 100) / 100;
        else scale *= 0.8;
      }
      throw new Error('that picture would not shrink small enough to publish');
    });
  }

  /* Shrink, name and hold one picture; resolves to the block that places
     it. Refuses a record with no id yet, since the id is its folder. */
  function addPicture(recordId, blob, base) {
    if (!/^[a-z0-9-]+$/.test(String(recordId || ''))) {
      return Promise.reject(new Error('Give this piece its id first — its pictures are kept in a folder of that name.'));
    }
    return shrinkPicture(blob).then(function (shrunk) {
      var path = freeMediaPath(recordId, base, shrunk.ext);
      pendingMedia[path] = shrunk;
      mediaSizes[path] = { width: shrunk.width, height: shrunk.height };
      return '![](' + path + ')';
    });
  }

  /* Word's pictures, each put where its `[picture N]` stood. A picture
     inside a line of words is set as its own block after that line. One a
     browser cannot draw — EMF and WMF, Word's own drawing formats, or a
     picture linked rather than kept in the file — is left as its
     `[picture N]` so the place is not lost, and named in `failed`. */
  function placeWordPictures(recordId, result) {
    var images = result.images || [];
    var byNumber = {};
    var failed = [];
    var IMAGE_TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
                       bmp: 'image/bmp', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff' };
    return images.reduce(function (chain, im) {
      return chain.then(function () {
        var ext = String(im.name || '').split('.').pop().toLowerCase();
        if (ext === 'emf' || ext === 'wmf') {
          failed.push(im.name + ' (picture ' + im.n + ': ' + ext.toUpperCase() +
            ' is Word’s own drawing format, which a browser cannot draw — save it as PNG and use Insert picture)');
          return;
        }
        var blob = new Blob([im.bytes], { type: IMAGE_TYPE[ext] || '' });
        return addPicture(recordId, blob, recordId + '-' + im.n).then(function (block) {
          byNumber[im.n] = block;
        }).catch(function (error) {
          failed.push(im.name + ' (picture ' + im.n + ': ' + (error && error.message ? error.message : 'could not be read') + ')');
        });
      });
    }, Promise.resolve()).then(function () {
      var placed = 0;
      var blocks = [];
      String(result.text || '').split(/\n\n/).forEach(function (raw) {
        var found = [];
        var rest = raw.replace(/\[picture (\d+)\]/g, function (whole, n) {
          if (!byNumber[n]) return whole;
          found.push(byNumber[n]);
          return '';
        });
        if (!found.length) { blocks.push(raw); return; }
        var b = readBlock(rest);
        /* What is left once the pictures are out. A line that held only a
           picture is gone, and its alignment goes to the picture. */
        var words = withoutMarks(b.text).replace(/[\s‎‏]+/g, '');
        var lead = b.align && b.align !== 'c' && b.align !== 'j' ? '[' + b.align + '] ' : '';
        if (words) blocks.push(rest.replace(/[ \t]{2,}/g, ' ').replace(/\s+$/, ''));
        found.forEach(function (block) { blocks.push(lead + block); placed += 1; });
      });
      var missing = [];
      String(result.text || '').replace(/\[picture (\d+)\]/g, function (whole, n) {
        if (!byNumber[n] && !images.some(function (im) { return String(im.n) === n; })) {
          missing.push('picture ' + n + ' (linked to a file outside the document, not kept in it — use Insert picture)');
        }
        return whole;
      });
      return { text: blocks.join('\n\n'), placed: placed, failed: failed.concat(missing) };
    });
  }

  /* `bodies` is a plain variable, and that is the whole problem this
     solves: a phone evicting a background tab takes an hour of writing
     with it, and `beforeunload` — the only protection there was — does
     not reliably fire when an OS discards a tab. So every edit is also
     written to the device.

     **localStorage, not sessionStorage**, and the difference is exactly
     the case being guarded: sessionStorage dies with the tab, which is
     the event we are trying to survive. The token sits in sessionStorage
     for the opposite reason — it is a key to the repository and should
     go when the tab does. A draft is the author's own words.

     **Nothing is ever restored without being offered.** A draft is what
     this device was writing; the committed page is what the site says.
     Silently preferring the draft would overwrite a publish made from
     another device, so the author is shown that the two differ and
     chooses. That is also why a draft matching the committed page is
     dropped rather than offered — there is nothing to decide. */
  var DRAFTS = 'editor-drafts';

  /* Every read and write is wrapped, because this is the branch that
     fails silently: private mode, a refused origin, or a full quota all
     throw, and an editor that believes it is saving while it is not is
     worse than one that never claimed to. `draftsBroken` carries the
     reason so the writing box can SAY so rather than go quiet — the same
     rule the toolbar had to be fixed for once. */
  var draftsBroken = '';

  function allDrafts() {
    try {
      return JSON.parse(localStorage.getItem(DRAFTS) || '{}') || {};
    } catch (error) { return {}; }
  }

  function readDraft(id) {
    var found = allDrafts()[id];
    return found && typeof found.body === 'string' ? found : null;
  }

  function writeDraft(id, body) {
    try {
      var all = allDrafts();
      all[id] = { body: body, at: Date.now() };
      localStorage.setItem(DRAFTS, JSON.stringify(all));
      draftsBroken = '';
      return true;
    } catch (error) {
      /* QuotaExceededError on a phone that is full, SecurityError in
         private mode. Either way the author must be told, because the
         thing they would otherwise assume is that their work is safe. */
      draftsBroken = (error && error.name === 'QuotaExceededError')
        ? 'This device has no room left to keep a backup of your writing — publish soon.'
        : 'This browser will not let the editor keep a backup of your writing — publish soon.';
      return false;
    }
  }

  function dropDraft(id) {
    try {
      var all = allDrafts();
      if (!Object.prototype.hasOwnProperty.call(all, id)) return;
      delete all[id];
      localStorage.setItem(DRAFTS, JSON.stringify(all));
    } catch (error) { /* nothing kept means nothing to clear */ }
  }

  /* Cleared only by a publish that really committed — `commit.sha`. A
     publish that reached the repository and wrote nothing leaves the
     drafts alone, because in that state the words are still only here. */
  function dropAllDrafts() {
    try { localStorage.removeItem(DRAFTS); } catch (error) { /* as above */ }
  }

  /* The homepage as it currently stands, read back so a publish can write
     its own blocks into it and leave every other line exactly as it is.
     The same reason a post's writing is read back before it is edited:
     the file is the store, and the editor may only rewrite the parts it
     owns.

     Over file:// there is nothing to fetch. That is not a fault of the
     page, but it does mean the homepage cannot be published from there,
     and problems() says so rather than letting an edit to the author's
     introduction quietly go nowhere. */
  var indexHtml = null;
  var indexTrouble = '';

  function loadIndex() {
    return fetch('index.html', { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.text();
      })
      .then(function (html) { indexHtml = html; indexTrouble = ''; })
      .catch(function () {
        indexHtml = null;
        indexTrouble = 'index.html could not be read, so nothing on the homepage — the ' +
          'introduction, the hero, the contact lines — can be published from here. ' +
          'Open this editor over http rather than from a file.';
      });
  }

  /* ---- The writing box ------------------------------------------------

     What the author sees is the piece, set the way the page will set it:
     Nastaliq in Nastaliq, a heading at heading size, a quotation indented
     from the reading edge. Not a box of `## ` and `[ur] ` marks with the
     result somewhere else, which is what this was, and which asked
     someone who does not write code to hold the page in their head.

     It is the same model underneath. The box is a `contenteditable`
     whose children are exactly the blocks a post page is made of — `p`,
     `h2`, `blockquote`, carrying the same `urdu`/`arabic`/`latin` and
     `align-*` classes — so the two functions that already existed do the
     reading and the writing: `bodyToHtml` fills it, `htmlToBody` reads it
     back out. Nothing can be expressed in here that the file cannot
     hold, which is why opening a post and publishing it untouched still
     gives back the same bytes.

     There was deliberately no Bold for a long time, for a good reason:
     the format had nowhere to keep it, so the button would have set
     something on screen that the file dropped without saying so. What
     the format grew was somewhere to keep it — see "Marks inside a
     line" below — and the four buttons in the Emphasis group act on the
     words picked out rather than on the block. Ctrl+B, I and U do the
     same thing now instead of explaining why they cannot. */

  /* The order here is the order on a phone's rail, and the rail holds
     about 312px before a swipe. What gets on it is therefore a statement
     about what is reached for while writing, not about what is most
     important.

     Script and the three emphasis marks are constant — this library's
     Urdu is full of English terms, and a block's script decides the font
     and the direction under the caret. Style is once a section, Size and
     Align rarely. Style used to lead, and at 132px — which "Sub-heading"
     genuinely needs — it and Script filled the rail between them, so
     Underline ended 18px past the edge and all three marks needed a
     swipe.

     Shrinking the menu was the first answer and it was wrong twice over:
     at 120px "Sub-heading" no longer fits its own box, and the buttons
     are already narrower than a fingertip. Ordering costs nothing and
     takes nothing away — Style is still the next thing on the rail,
     partly in view, one short swipe off. */
  var TOOL_GROUPS = [
    { field: 'language', label: 'Script', menu: true, items: [
      { value: 'ur', text: 'اردو', title: 'Set this block in Urdu — Nastaleeq', cls: 'urdu' },
      { value: 'ar', text: 'عربی', title: 'Set this block in Arabic — Naskh', cls: 'arabic' },
      { value: 'en', text: 'English', title: 'Set this block in English' }
    ] },
    /* These act on the words picked out, not on the whole line, so they
       are a different kind of button from the groups around them —
       `inline: true` is what tells the toolbar to leave the block alone
       and work on the selection. */
    { field: 'mark', label: 'Emphasis', inline: true, items: [
      { value: 'b', text: 'B', title: 'Bold the words picked out', cls: 'is-bold' },
      { value: 'i', text: 'I', title: 'Italicise the words picked out', cls: 'is-italic' },
      { value: 'u', text: 'U', title: 'Underline the words picked out', cls: 'is-underline' }
    ] },
    { field: 'kind', label: 'Style', menu: true, items: [
      { value: 'p', text: 'Text', title: 'Ordinary paragraph' },
      /* "Heading" and "Sub-heading" rather than "Heading 1" and
         "Heading 2". Numbered, nothing said that the first has to come
         before the second, and two pieces were written using only
         Heading 2 — which publishes a page that jumps from its title
         straight to a third-level heading, so a reader listening to it
         hears a level missing. A sub-heading is plainly something that
         sits under a heading; a Heading 2 is just a smaller one. */
      { value: 'h2', text: 'Heading', title: 'A section heading inside the piece', cls: 'is-heading' },
      { value: 'h3', text: 'Sub-heading', title: 'A heading under a Heading — use one of those first', cls: 'is-heading' },
      { value: 'blockquote', text: 'Quote', title: 'A quotation, set apart', cls: 'is-quote' },
      /* What a fatwa's answer is actually built from: the ruling in
         numbered points. The numerals are the list's own — Urdu ۱ ۲ ۳ in
         an Urdu item, Arabic-Indic in an Arabic one, 1 2 3 in English —
         so they follow the script without anyone typing one. */
      { value: 'bullet', text: 'Bullet', title: 'An item in a bulleted list' },
      { value: 'number', text: 'Numbered', title: 'An item in a numbered list' },
      /* What a fatwa puts between the question and the answer. Drawn
         across the column rather than typed as a row of hyphens, which
         is what a page without one gets instead. */
      { value: 'rule', text: 'Divider', title: 'A line across the column, between one part and the next', cls: 'is-rule' },
      { value: 'footnote', text: 'Footnote', title: 'A citation or footnote, set apart from the body', cls: 'is-footnote' },
      /* In Style rather than a button of its own: the rail is full. It
         also lets Style read "Table" with the caret in one, where it
         used to show a value it had no option for. Inserts — it never
         turns the line's words into a table. */
      { value: 'table', text: 'Table', title: 'Insert a table — a heading row and one more, two columns' }
    ] },
    /* The marks that are reached for once a page rather than once a
       sentence, and the one that takes them all off again. A menu
       rather than four more buttons for the reason Size is a menu: it
       can show what the words are already in, and four buttons at a
       fingertip's width each would push Bold off the phone's rail,
       which the ordering above exists to prevent.

       Raised is the one with a real job here. A post's references are
       numbered in the words themselves — the superscript digits are
       typed as characters, which is why this repository carries a font
       patched to draw all ten of them. A `<sup>` is what a word
       processor offers instead, and it numbers anything, not only the
       ten digits somebody thought to patch.

       "Plain" is first because it is the default state — the one most
       words are in — exactly as "Normal" leads Size. */
    { field: 'mark', label: 'Mark', inline: true, menu: true, items: [
      { value: '0', text: 'Plain', title: 'Take every mark off the words picked out' },
      /* The marks the site has always been able to show and only the Word
         importer could write: the two inks, the highlight, an Arabic
         phrase inside an Urdu or English line, an ayah in the Indo-Pak
         mushaf face, and the two citations. Here rather than as buttons
         for the reason the menu exists at all: the rail is full. Each
         one is drawn in the menu in its own look where a select can. */
      { value: 'r', text: 'Gold ink', title: 'Set the words picked out in the gold ink — headings inside a ruling, the Arabic it quotes', cls: 'is-ink-gold' },
      { value: 'n', text: 'Green ink', title: 'Set the words picked out in the green ink — names', cls: 'is-ink-moss' },
      { value: 'h', text: 'Highlight', title: 'Highlight the words picked out', cls: 'is-highlight' },
      { value: 'A', text: 'Arabic phrase', title: 'Set the words picked out as Arabic in Naskh, inside an Urdu or English line' },
      { value: 'Q', text: 'Quran ayah', title: 'Set the words picked out in the Indo-Pak mushaf face. Paste DigitalKhatt\u2019s Indo-Pak text: the face is built for it' },
      { value: 'c', text: 'Citation', title: 'Set the words picked out as a citation — the source after the words it sources' },
      { value: 'k', text: 'Short citation', title: 'A short citation that must not break across two lines, such as (البقرة:٢/ ١٨٨)' },
      { value: '^', text: 'Raised', title: 'Raise the words picked out — a reference numeral', cls: 'is-sup' },
      { value: '_', text: 'Lowered', title: 'Lower the words picked out', cls: 'is-sub' },
      { value: '~', text: 'Struck', title: 'Strike through the words picked out', cls: 'is-struck' },
      /* In the menu rather than as a sixth button on the rail: the rail
         is full — Style is 46% visible at 390px — and a button added
         here pushes Bold off it, which the ordering above exists to
         prevent. A link is reached for once a page at most. */
      { value: 'a', text: 'Link…', title: 'Link the words picked out, or take an existing link off', cls: 'is-link' }
    ] },
    /* Size gets a menu rather than two buttons, because a menu can show
       what the line already is and offer the way back to it. Two toggles
       could say "smaller" and "larger" but never "neither", which is the
       state most words are in. It is two steps rather than a number of
       pixels: a word set larger stays in proportion whether the line is
       Nastaliq, Naskh or English, which a chosen pixel size cannot be in
       all three at once.

       One word each, because the control has to be able to show what it
       is holding. "One step smaller" needs 119px of text and the menu on
       a phone gives it 104, so the state most words are *not* in was the
       only one that fitted and the other two read "One step smalle…".
       The menu's own name says Size — in the label on a desktop, in
       `aria-label` everywhere — so the options do not have to repeat it,
       and the full sentence is still on each one's title. */
    { field: 'mark', label: 'Size', inline: true, menu: true, items: [
      { value: '', text: 'Normal', title: 'The size the line is set in' },
      { value: 's', text: 'Smaller', title: 'Set the words picked out a step smaller', cls: 'is-smaller' },
      { value: 'l', text: 'Larger', title: 'Set the words picked out a step larger', cls: 'is-bigger' }
    ] },
    /* "Layout" rather than "Align": the group is about where the BLOCK
       sits now, not only where its words sit inside it. Indent is here
       rather than in a group of its own because the rail is full — a
       seventh group is what needs the two-row answer, and these two
       buttons belong with the alignments by meaning anyway. */
    { field: 'align', label: 'Layout', items: [
      { value: 'r', icon: 'r', title: 'Align this block to the right', cls: 'is-align' },
      { value: 'c', icon: 'c', title: 'Centre this block', cls: 'is-align' },
      { value: 'l', icon: 'l', title: 'Align this block to the left', cls: 'is-align' },
      { value: 'j', icon: 'j', title: 'Justify this block — both edges straight', cls: 'is-align' },
      /* Two steps and no more, and they STEP rather than toggle — which
         is why they carry `step` instead of a value for the field. A
         sub-point under a point is what a ruling is built from; inside
         a list these become real nesting in the published page. */
      { step: 1, icon: 'in', title: 'Indent this block — a sub-point under the one above',
        cls: 'is-align', press: 'in' },
      { step: -1, icon: 'out', title: 'Move this block back out a step',
        cls: 'is-align', press: 'out' },
      /* One step, and a toggle rather than a menu of sizes. The gap
         between paragraphs here is not a taste — it is 1.6em because
         the Urdu line pitch is 45px and half of that stopped reading
         as a paragraph break at all, which is measured and written
         down. A control offering arbitrary spacing invites a piece to
         drift out of the setting the whole site is in; one bounded
         step says "a bigger break here" and cannot say anything
         else. */
      { field: 'space', value: 'b', icon: 'space',
        title: 'Leave a bigger gap after this block', cls: 'is-align' }
    ] }
  ];

  /* Four lines of text, ragged on whichever side is not being aligned to.
     Drawn rather than lettered: there is no character that means "centred"
     and a word for each would need reading, in a language that is not
     necessarily the one being typed. Every word processor draws these,
     which is the point — they are already known. */
  var ALIGN_LINES = {
    l: [14, 9, 14, 9],
    r: [14, 9, 14, 9],
    c: [14, 9, 14, 9],
    j: [14, 14, 14, 14]
  };

  /* Indent and outdent: the four lines of a paragraph with the arrow
     that says which way they are going. Drawn, like the alignments
     beside them and for the same reason — every word processor draws
     these two and they need no translating into whichever of three
     languages is being typed. */
  function indentIcon(kind) {
    var rows = [14, 9, 9, 14].map(function (width, index) {
      var x = index === 0 || index === 3 ? 1 : 7;
      return '<rect x="' + x + '" y="' + (1 + index * 3) + '" width="' +
        (index === 0 || index === 3 ? width : width - 1) + '" height="1.6" rx="0.8" />';
    });
    var arrow = kind === 'in'
      ? '<path d="M1.6 5.6 4.3 7.3 1.6 9" />'
      : '<path d="M4.3 5.6 1.6 7.3 4.3 9" />';
    return '<svg viewBox="0 0 16 12.6" width="17" height="13" aria-hidden="true" ' +
      'focusable="false" fill="currentColor">' + rows.join('') +
      '<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" ' +
      'stroke-linejoin="round">' + arrow + '</g></svg>';
  }

  /* A gap: two blocks of lines with air between them, and the arrows
     that say the air is the point. */
  function spaceIcon() {
    return '<svg viewBox="0 0 16 12.6" width="17" height="13" aria-hidden="true" ' +
      'focusable="false" fill="currentColor">' +
      '<rect x="1" y="1" width="14" height="1.6" rx="0.8" />' +
      '<rect x="1" y="3.6" width="10" height="1.6" rx="0.8" />' +
      '<rect x="1" y="10" width="14" height="1.6" rx="0.8" />' +
      '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">' +
      '<path d="M8 6.4v2.2M6.9 7.9 8 8.9l1.1-1" /></g></svg>';
  }

  function alignIcon(kind) {
    var rows = ALIGN_LINES[kind].map(function (width, index) {
      var x = kind === 'r' ? 15 - width : kind === 'c' ? (16 - width) / 2 : 1;
      return '<rect x="' + x + '" y="' + (1 + index * 3) + '" width="' + width +
        '" height="1.6" rx="0.8" />';
    });
    return '<svg viewBox="0 0 16 12.6" width="17" height="13" aria-hidden="true" focusable="false" fill="currentColor">' +
      rows.join('') + '</svg>';
  }

  /* An arrow curving back on itself, mirrored for redo. Drawn rather
     than lettered for the same reason the alignment marks are: every
     editor anybody has used draws these two, so they need no reading
     and no translating into whichever of three languages the author
     happens to be typing. ↶ and ↷ exist as characters and were tried —
     they are drawn by whatever face the device has, at whatever size
     it thinks, which on a phone came out as two different weights
     beside the B that sits next to them. */
  function historyIcon(kind) {
    var flip = kind === 'redo' ? ' transform="scale(-1,1) translate(-18,0)"' : '';
    return '<svg viewBox="0 0 18 18" width="17" height="17" aria-hidden="true" focusable="false" ' +
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round"><g' + flip + '>' +
      '<path d="M3.2 7.4h7.1a4.1 4.1 0 0 1 0 8.2H6.4" />' +
      '<path d="M6.3 3.4 2.6 7.4l3.7 4" />' +
      '</g></svg>';
  }

  /* A footnote is a paragraph — a citation reads as prose, just set
     apart from the body around it — so it shares p's tag and is told
     apart by the 'footnote' class makeBlock and htmlToBody both check
     for below, the same way a block's script or alignment already is. */
  /* A list item is a `p` in the BOX and an `li` in the FILE, and that
     asymmetry is deliberate. Every block in the writing box is a direct
     child of the canvas — `caretBlock` walks up to the canvas, `tidy`
     keeps any child whose tag is named here and rebuilds anything else.
     Real `<ul>`/`<li>` nesting would break both, and with them the caret
     handling this file has already paid for twice.

     So an item is flat while it is being written, told apart by its
     class exactly as a footnote is, and `bodyToHtml` gathers a run of
     them into one real list on the way out. A reader's page gets proper
     `<ul>`/`<ol>` markup; the editor keeps the flat model it is built
     on. */
  /* A divider is the same box/file asymmetry one more time: a `p` in
     the BOX, an `<hr>` in the FILE. An `hr` cannot be a block here at
     all — it is a void element, so `fillEmpty` cannot give it the `br`
     that lets a block hold a caret, and `tidy` keeps a child only when
     its TAG is named below. A paragraph carrying the class is both
     things a divider has to be: a line the caret can step over, and a
     rule drawn across the column. */
  var BLOCK_TAG = { p: 'p', h2: 'h2', h3: 'h3', blockquote: 'blockquote', footnote: 'p',
                    bullet: 'p', number: 'p', rule: 'p' };

  /* The block the caret is in: the direct child of the box that contains
     it. Anything deeper is inside one of them. */
  function caretBlock(canvas) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).startContainer;
    if (!canvas.contains(node)) return null;
    while (node && node.parentNode !== canvas) node = node.parentNode;
    return node && node.nodeType === 1 ? node : null;
  }

  /* What one block already is, read off the element — the same three
     things the marks in the file record. */
  function blockState(node) {
    var state = { kind: 'p', language: '', align: '', indent: '', space: '' };
    if (!node) return state;
    if (node.tagName === 'H2') state.kind = 'h2';
    else if (node.tagName === 'H3') state.kind = 'h3';
    else if (node.tagName === 'BLOCKQUOTE') state.kind = 'blockquote';
    else if (node.classList.contains('list-bullet')) state.kind = 'bullet';
    else if (node.classList.contains('list-number')) state.kind = 'number';
    else if (node.classList.contains('rule')) state.kind = 'rule';
    else if (node.classList.contains('table-wrap')) state.kind = 'table';
    else if (node.classList.contains('post-figure')) {
      state.kind = 'figure';
      state.src = node.getAttribute('data-src') || '';
      state.text = node.getAttribute('data-caption') || '';
      state.language = SCRIPTS[node.getAttribute('data-lang')] ? node.getAttribute('data-lang') : '';
    }
    else if (node.classList.contains('footnote')) state.kind = 'footnote';
    else state.kind = 'p';
    Object.keys(SCRIPTS).forEach(function (key) {
      if (node.classList.contains(SCRIPTS[key].cls)) state.language = key;
    });
    Object.keys(ALIGN).forEach(function (key) {
      if (node.classList.contains('align-' + ALIGN[key])) state.align = key;
    });
    Object.keys(INDENT).forEach(function (key) {
      if (node.classList.contains(INDENT[key])) state.indent = key;
    });
    Object.keys(SPACE).forEach(function (key) {
      if (node.classList.contains(SPACE[key])) state.space = key;
    });
    return state;
  }

  /* The classes go on in the order bodyToHtml writes them — script, then
     alignment, then footnote. Nothing renders differently for it: a class
     list is a set, and CSS reads it as one. It matters because the box on
     screen and the file on disk are meant to be the same document, and
     the test that proves it compares them as text. Left disagreeing, that
     test can only be loosened to ignore the order, and a test loose
     enough to ignore this is loose enough to miss a block quietly losing
     its script. */
  function makeBlock(state, html) {
    var node = document.createElement(BLOCK_TAG[state.kind] || 'p');
    /* A divider has no script, no direction and no alignment — it is a
       rule across the column, and the file writes a bare `<hr>` that
       can carry none of them. Built from an Urdu paragraph it used to
       keep `urdu`, `lang` and `dir`, so the box and the file said
       different things about the same block. They are meant to be the
       same document: found by opening the written page again and
       comparing, which is the only check that can see a disagreement
       between the two. */
    /* A picture is rebuilt from what it is, never from its old insides:
       the box's paragraph holds an `img` and a caption, not words. */
    if (state.kind === 'figure') {
      var holder = document.createElement('div');
      holder.innerHTML = figureHtml(state, true);
      return holder.firstChild;
    }
    if (state.kind === 'rule') {
      node.className = 'rule';
      node.setAttribute('contenteditable', 'false');
      node.setAttribute('aria-label', 'Divider');
      fillEmpty(node);
      return node;
    }
    if (state.language && SCRIPTS[state.language]) {
      node.classList.add(SCRIPTS[state.language].cls);
      node.setAttribute('lang', state.language);
      node.setAttribute('dir', SCRIPTS[state.language].dir);
    }
    if (state.align && ALIGN[state.align]) node.classList.add('align-' + ALIGN[state.align]);
    if (state.indent && INDENT[state.indent]) node.classList.add(INDENT[state.indent]);
    if (state.space && SPACE[state.space]) node.classList.add(SPACE[state.space]);
    if (state.kind === 'footnote') node.classList.add('footnote');
    if (state.kind === 'bullet') node.classList.add('list-bullet');
    if (state.kind === 'number') node.classList.add('list-number');
    if (html != null) node.innerHTML = html;
    fillEmpty(node);
    return node;
  }

  /* An empty block needs a `br` inside it or it has no height, and a block
     with no height cannot hold a caret — the browser quietly moves it to
     the end of the block above instead. That is what made Enter appear to
     do nothing: the split happened, and everything typed afterwards went
     on the end of the paragraph that had just been split.

     An empty text node counts as a child but draws nothing, so it defeats
     a plain `firstChild` test. `extractContents` leaves them behind all
     the time, which is why this has to clear them first. */
  function fillEmpty(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3 && !child.textContent) node.removeChild(child);
    });
    if (!node.firstChild) node.appendChild(document.createElement('br'));
  }

  /* Replacing an element throws the caret away, so its place is measured
     in characters before and put back after. Counting characters rather
     than remembering the node survives the element being a different
     element afterwards, which is the whole point of the operation. */
  function caretOffset(block) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return 0;
    var range = selection.getRangeAt(0);
    var measure = document.createRange();
    measure.selectNodeContents(block);
    try { measure.setEnd(range.endContainer, range.endOffset); } catch (error) { return 0; }
    return measure.toString().length;
  }

  function putCaret(block, offset) {
    var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null);
    var seen = 0;
    var node;
    var range = document.createRange();
    while ((node = walker.nextNode())) {
      if (seen + node.length >= offset) {
        range.setStart(node, Math.max(0, offset - seen));
        range.collapse(true);
        select(range);
        return;
      }
      seen += node.length;
    }
    range.selectNodeContents(block);
    range.collapse(false);
    select(range);
  }

  function select(range) {
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  /* One of the three things about a block, set or taken off again,
     leaving the other two alone — a verse is a quotation and Arabic and
     centred all at once.

     Script is the one exception: Enter carries the block before's
     script onto the new one, so by the time a hand reaches for the
     Script row the block already has one — often already the one about
     to be clicked. Toggling that off, the way Quote or Centre do, would
     silently drop the block back to the piece's own base language
     instead of setting the one just clicked, which reads as the wrong
     line suddenly changing font. A click on Script always sets. */
  function setBlockField(canvas, field, value, exact) {
    var block = caretBlock(canvas) || canvas.firstElementChild;
    if (!block) return;
    /* A picture takes a script (its caption's) and an alignment, and
       nothing else: turned into a heading it would be a heading with
       no words and a lost picture. */
    if (blockState(block).kind === 'figure' && field !== 'language' && field !== 'align') return;
    var offset = caretOffset(block);
    var state = blockState(block);
    /* A table is not restyled from the bar: made into a heading it would
       be a heading holding a table's markup, which the file cannot say. */
    if (state.kind === 'table') {
      if (field === 'language') {
        var held = caretCell(canvas);
        var at = held ? cellPlace(held) : { row: 0, col: 0 };
        var shape = tableModel(block);
        shape.language = value;
        rebuildTable(canvas, block, shape, at.row, at.col);
        return 'done';
      }
      return 'table-kept';
    }
    /* A menu says what it wants and means it. A button toggles, because
       pressing the one already on is how you take it off again. */
    state[field] = !exact && field !== 'language' && state[field] === value
      ? (field === 'kind' ? 'p' : '')
      : value;
    var next = makeBlock(state, block.innerHTML);
    /* A Script press settles the language for good. Any other button
       leaves the guess standing, since making a line a Quote says
       nothing about which language it is in. */
    if (field !== 'language' && guessed.has(block)) guessed.add(next);
    block.parentNode.replaceChild(next, block);
    canvas.focus();

    /* A divider cannot hold a caret — that is the whole point of its
       being `contenteditable="false"` — so putting one there puts it
       nowhere, and the next key lands wherever the browser last left
       the selection. Found by the guard below, which tried to type the
       answer under a rule and had no text node to aim at.

       So the caret goes to the line AFTER it, and one is made when
       there is none: inserting a divider at the foot of a piece has to
       leave somewhere to go on writing, which is what every editor
       does and what the author will expect. A picture is the same. */
    if (state.kind === 'rule' || state.kind === 'figure') {
      var after = next.nextElementSibling;
      if (!after) {
        after = makeBlock({ kind: 'p', language: blockState(next).language, align: '' }, null);
        next.parentNode.insertBefore(after, next.nextSibling);
      }
      putCaret(after, 0);
      return;
    }
    putCaret(next, offset);
  }

  /* The writable line under a block that cannot hold a caret — a table —
     made when there is none, as a divider does. */
  function lineAfter(block) {
    var after = block.nextElementSibling;
    if (!after || after.getAttribute('contenteditable') === 'false') {
      var made = makeBlock({ kind: 'p', language: blockState(block).language, align: '' }, null);
      block.parentNode.insertBefore(made, block.nextSibling);
      after = made;
    }
    return after;
  }

  /* ---- Tables, edited in the box ------------------------------------

     Words are typed into the cells; the shape — rows, columns, the
     heading row — changes only through the table bar, and always through
     the file's own model: read the table as the file would, change that,
     build it again. Never by moving cells about in the DOM, which is how
     a box and its file come to disagree. */
  function caretCell(canvas) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).startContainer;
    if (node && node.nodeType !== 1) node = node.parentNode;
    var cell = node && node.closest ? node.closest('td,th') : null;
    if (!cell) return null;
    var wrap = cell.closest('.table-wrap');
    return wrap && wrap.parentNode === canvas ? cell : null;
  }
  /* Row and LOGICAL column — a cell spanning two counts as two. */
  function cellPlace(cell) {
    var tr = cell.parentNode;
    var col = 0;
    for (var i = 0; i < cell.cellIndex; i += 1) col += Math.max(1, tr.cells[i].colSpan || 1);
    return { row: tr.rowIndex, col: col };
  }
  function rowWidth(r) {
    return r.cells.reduce(function (sum, cell) { return sum + cell.span; }, 0);
  }
  /* Read as the file reads it, with ragged rows (a Word table can have
     them) filled out to the widest, so a column can be added to all. */
  function tableModel(wrap) {
    var b = readBlock(tableToText(wrap));
    if (b.kind !== 'table') b = { kind: 'table', language: '', space: '', rows: [] };
    var width = Math.max.apply(null, [1].concat(b.rows.map(rowWidth)));
    b.rows.forEach(function (r) {
      while (rowWidth(r) < width) r.cells.push({ text: '', span: 1 });
    });
    return b;
  }
  function emptyCells(n) {
    var out = [];
    for (var i = 0; i < n; i += 1) out.push({ text: '', span: 1 });
    return out;
  }
  /* The cell covering a logical column, and where it starts. */
  function cellCovering(r, col) {
    var start = 0;
    for (var i = 0; i < r.cells.length; i += 1) {
      if (col < start + r.cells[i].span) return { index: i, start: start };
      start += r.cells[i].span;
    }
    return { index: r.cells.length - 1, start: start - r.cells[r.cells.length - 1].span };
  }
  function rebuildTable(canvas, wrap, b, row, col) {
    var holder = document.createElement('div');
    holder.innerHTML = tableHtml(b, '', true);
    var next = holder.firstElementChild;
    canvas.replaceChild(next, wrap);
    var table = next.querySelector('table');
    var tr = table.rows[Math.max(0, Math.min(row, table.rows.length - 1))];
    if (tr) {
      var at = cellCovering({ cells: Array.prototype.map.call(tr.cells, function (c) {
        return { span: Math.max(1, c.colSpan || 1) };
      }) }, col).index;
      caretInCell(tr.cells[Math.max(0, at)]);
    }
    return next;
  }
  function caretInCell(cell) {
    if (!cell) return;
    cell.focus();
    var range = document.createRange();
    range.selectNodeContents(cell);
    range.collapse(false);
    select(range);
  }
  /* A new table: a heading row and one more, two columns, in the script
     of the line it is put after. An empty line is replaced; a line with
     words keeps them and the table goes under it. */
  function insertTable(canvas) {
    var block = caretBlock(canvas) || canvas.lastElementChild;
    var language = block ? blockState(block).language : '';
    var b = { kind: 'table', language: language, space: '',
              rows: [{ head: true, cells: emptyCells(2) }, { head: false, cells: emptyCells(2) }] };
    var holder = document.createElement('div');
    holder.innerHTML = tableHtml(b, '', true);
    var node = holder.firstElementChild;
    var blank = block && blockState(block).kind === 'p' && !block.textContent.trim();
    if (blank) canvas.replaceChild(node, block);
    else if (block) canvas.insertBefore(node, block.nextSibling);
    else canvas.appendChild(node);
    lineAfter(node);
    caretInCell(node.querySelector('th,td'));
    return 'done';
  }
  /* One press of the table bar. Answers the way every press here does:
     done, or a reason. */
  function tableAction(canvas, action) {
    var cell = caretCell(canvas);
    if (!cell) return 'not-in-table';
    var wrap = cell.closest('.table-wrap');
    var place = cellPlace(cell);
    var b = tableModel(wrap);
    var rows = b.rows;
    var width = rowWidth(rows[0]);
    if (action === 'delete') {
      var line = makeBlock({ kind: 'p', language: b.language || '', align: '' }, null);
      canvas.replaceChild(line, wrap);
      putCaret(line, 0);
      return 'table-deleted';
    }
    if (action === 'row+') {
      rows.splice(place.row + 1, 0, { head: false, cells: emptyCells(width) });
      rebuildTable(canvas, wrap, b, place.row + 1, place.col);
      return 'done';
    }
    if (action === 'row-') {
      if (rows.length < 2) return 'table-last-row';
      rows.splice(place.row, 1);
      rebuildTable(canvas, wrap, b, Math.min(place.row, rows.length - 1), place.col);
      return 'done';
    }
    if (action === 'col+') {
      /* After the LAST column the caret's cell covers: "after this one"
         on a merged cell means after all of it. */
      var ref = place.col + Math.max(1, cell.colSpan || 1) - 1;
      rows.forEach(function (r) {
        var hit = cellCovering(r, ref);
        var c = r.cells[hit.index];
        if (hit.start + c.span - 1 > ref) c.span += 1;
        else r.cells.splice(hit.index + 1, 0, { text: '', span: 1 });
      });
      rebuildTable(canvas, wrap, b, place.row, ref + 1);
      return 'done';
    }
    if (action === 'col-') {
      if (width < 2) return 'table-last-column';
      rows.forEach(function (r) {
        var hit = cellCovering(r, place.col);
        if (r.cells[hit.index].span > 1) r.cells[hit.index].span -= 1;
        else r.cells.splice(hit.index, 1);
      });
      rebuildTable(canvas, wrap, b, place.row, Math.max(0, place.col - 1));
      return 'done';
    }
    if (action === 'head') {
      rows[0].head = !rows[0].head;
      /* Only the top row can be a heading row; the file says nothing
         else, so any other is turned back to an ordinary row. */
      for (var i = 1; i < rows.length; i += 1) if (!rows[0].head) rows[i].head = false;
      rebuildTable(canvas, wrap, b, place.row, place.col);
      return 'done';
    }
    return '';
  }

  /* Indent steps, where every other control on this bar sets or
     toggles. `setBlockField` toggles a field back off when the value
     pressed is the one already there, which is right for Quote and
     Centre and wrong here: pressing Indent twice has to mean two
     steps, not one step and then none.

     Clamped at both ends, and it says when it is already there rather
     than going quiet — a press that does nothing and says nothing is
     indistinguishable from a broken control, which is the complaint
     the bar's note line exists to answer. */
  function stepIndent(canvas, by) {
    var block = caretBlock(canvas);
    if (!block) return 'nothing-picked';
    var now = Number(blockState(block).indent || 0);
    var next = now + by;
    if (next < 0) return by < 0 ? 'no-further-out' : 'done';
    if (!INDENT[next] && next !== 0) return 'no-further-in';
    setBlockField(canvas, 'indent', next === 0 ? '' : String(next), true);
    return 'done';
  }

  /* Which blocks hold a script they were handed rather than one anybody
     chose. A set rather than an attribute on the element: this is the
     state of an edit in progress, not part of the piece, and an
     attribute would have ridden along into the box's HTML — where the
     test that compares what was written with what is read back would
     see a difference that is not in either file. */
  var guessed = new WeakSet();

  /* A block made by Enter carries the script of the line above it, and
     that is a guess. Both Urdu pieces here end in an English citation,
     so the line after one starts marked English and set left to right —
     and Urdu typed into it came out in DM Sans with the space bar
     appearing to walk the caret backwards, because a space typed at the
     end of right-to-left words inside a left-to-right block belongs on
     the other side of them. Nothing on screen said why: an empty block
     shows no sign of the language it is holding.

     So while the script is still a guess, the words decide it — the
     first Urdu letter turns the line round, mid-sentence, with the caret
     kept where it was. Pressing a Script button settles the matter and
     this stops interfering. A block read in from a file is never a
     guess: what it was marked as was meant. */
  function adoptScript(canvas, prefer) {
    var block = caretBlock(canvas);
    if (!block || !guessed.has(block)) return false;
    var state = blockState(block);
    var found = scriptOf(block.textContent, prefer);
    /* Only ever into Urdu or Arabic, never into English. An English term
       inside an Urdu sentence — AAOIFI, a book title, a web address — is
       a term, not a change of language, and turning the line round at the
       first Latin letter and back again at the next Urdu one would make
       the direction flicker while someone is still typing the sentence.
       Writing a line that really is English is a decision, and there is a
       button for it. */
    if (found !== 'ur' && found !== 'ar') return false;
    if (found === state.language) return false;
    return turn(canvas, block, state, found);
  }

  /* The same turn, for the one state that cannot be anybody's decision: a
     block marked English holding words that are mostly Urdu or Arabic.

     `guessed` above records "made by Enter", and what it was reaching for
     is "nobody has chosen this block's script". A block read in from a
     file falls outside it — rightly, since what it was marked as was
     meant — and that left a hole with exactly the symptom reported. Every
     Urdu piece here ends in English references; put the caret in one of
     those, or in anything the box rebuilt after a paste, type Urdu, and
     the line stays left to right for good. Nothing on screen says which
     script a block is holding, and the space bar then walks the caret to
     the far end of the line, which reads as the word being eaten.
     Measured across four keystrokes, the caret went 52, 83, 52, 116 —
     bouncing, not advancing.

     Latin into Urdu or Arabic only, and only on the majority `scriptOf`
     counts, so an English term inside an Urdu sentence still says nothing
     and the other direction stays a decision with a button behind it. No
     Latin block in any published post holds a single Urdu letter, so
     there is nothing here for this to take away. */
  function correctScript(canvas, prefer) {
    var block = caretBlock(canvas);
    if (!block) return false;
    var state = blockState(block);
    /* An unmarked block is the piece's own language — that is what makes a
       marker unnecessary on most of them — so it is that, not the absent
       class, this has to read. An unmarked block in an Urdu piece is
       already Urdu and wants nothing; one in an English piece is set left
       to right and has the same fault as a marked Latin block. Asking the
       element alone would have left half the cases out and written a
       marker onto every block of every Urdu post on first edit. */
    if ((state.language || prefer) !== 'en') return false;
    var found = scriptOf(block.textContent, prefer);
    if (found !== 'ur' && found !== 'ar') return false;
    return turn(canvas, block, state, found);
  }

  /* Re-mark one block, keeping the caret where the hand left it. */
  function turn(canvas, block, state, found) {
    /* A table carries its script on the wrapper and is never re-made. */
    if (state.kind === 'table') return false;
    var offset = caretOffset(block);
    state.language = found;
    var next = makeBlock(state, block.innerHTML);
    guessed.add(next);
    block.parentNode.replaceChild(next, block);
    canvas.focus();
    putCaret(next, offset);
    return true;
  }

  /* Enter. Left to the browser this copies the element it was pressed in,
     so Enter at the end of a heading gives a second heading — which is
     never what was meant, and is what every word processor learnt not to
     do. The split is done here instead: what follows the caret moves into
     a new block, and that block is ordinary text unless a quotation or a
     footnote was being written, where carrying on as the same kind is the
     likelier want — a citation is rarely alone. Script and alignment
     carry over either way. */
  function splitBlock(canvas) {
    var block = caretBlock(canvas);
    if (!block) return false;
    /* Enter beside a table goes on writing under it; the split below
       would cut the table's rows out into a paragraph. */
    if (block.classList.contains('table-wrap')) {
      putCaret(lineAfter(block), 0);
      return true;
    }
    var selection = window.getSelection();
    if (!selection.rangeCount) return false;
    var range = selection.getRangeAt(0);

    var tail = document.createRange();
    tail.selectNodeContents(block);
    try { tail.setStart(range.endContainer, range.endOffset); } catch (error) { return false; }
    var moved = tail.extractContents();

    var state = blockState(block);
    var next = makeBlock({
      kind: (state.kind === 'blockquote' || state.kind === 'footnote') ? state.kind : 'p',
      language: state.language,
      align: state.align
    }, null);
    /* Whatever script this block has, it came from the line above rather
       than from anyone deciding. Saying so is what lets the first words
       typed here change it. */
    guessed.add(next);
    next.textContent = '';
    next.appendChild(moved);
    fillEmpty(next);
    fillEmpty(block);

    block.parentNode.insertBefore(next, block.nextSibling);
    putCaret(next, 0);
    return true;
  }

  /* Anything the browser leaves behind that is not one of the three
     blocks — a bare `div` from a paste, loose text after a delete —
     becomes a paragraph. Run after every change, so the box can never
     hold a shape the file has no way to record. */
  function tidy(canvas) {
    /* The caret has to be carried across this, and for a long time it was
       not. Every other place that replaces an element — `setBlockField`,
       `adoptScript` — measures the caret in characters first and puts it
       back after, because replacing an element throws the selection away.
       This one did the same surgery and restored nothing, and it runs on
       **every** keystroke.

       On a desktop it almost never reaches the replacing path: typing
       into well-formed blocks leaves nothing here to tidy, which is why
       typing out whole paragraphs one key at a time never showed it. A
       soft keyboard is a different matter — Chrome on Android will wrap
       what you type in a `div` of its own, or leave loose text at the
       box's level, whenever it finds the block structure not to its
       liking. Then this replaced the node the caret was in, the caret
       went nowhere, and the next key landed wherever the browser had
       decided to put the selection instead: the word you were typing
       apparently eaten by the space bar.

       Not a proven account of the report — it could not be reproduced
       with key events on any of the twenty-one blocks of that post — but
       an unambiguous defect on the path every keystroke takes, and the
       remedy is the one the rest of the file already uses. */
    var held = caretChild(canvas);
    var offset = held ? caretOffset(held) : 0;
    var restore = null;

    var children = Array.prototype.slice.call(canvas.childNodes);
    children.forEach(function (node) {
      if (node.nodeType === 1 && BLOCK_TAG[node.tagName.toLowerCase()]) return;
      /* A table is a `div`, which this would otherwise rebuild as a
         paragraph of its cells' words run together. */
      if (node.nodeType === 1 && node.classList.contains('table-wrap')) return;
      if (node.nodeType === 3 && !node.textContent.trim()) {
        /* Nothing to put a caret back into, so it goes to the end of the
           block before this one — where the words are, rather than at the
           top of the piece. */
        if (node === held) {
          var before = node.previousElementSibling;
          restore = before || node.nextElementSibling;
          offset = before ? before.textContent.length : 0;
        }
        canvas.removeChild(node);
        return;
      }
      var replacement = makeBlock(blockState(node.nodeType === 1 ? node : null), null);
      replacement.textContent = '';
      if (node.nodeType === 1) {
        while (node.firstChild) replacement.appendChild(node.firstChild);
      } else {
        replacement.appendChild(document.createTextNode(node.textContent));
      }
      fillEmpty(replacement);
      canvas.replaceChild(replacement, node);
      if (node === held) restore = replacement;
    });
    if (!canvas.firstElementChild) canvas.appendChild(makeBlock({ kind: 'p' }, null));
    if (restore && canvas.contains(restore)) putCaret(restore, offset);
  }

  /* The box's own child that the caret is inside — element or loose text.
     `caretBlock` answers only for an element, because everything that
     asks it wants a block to act on; `tidy` is the one caller that has to
     know about a bare text node too, since that is exactly what it is
     there to clear up. */
  function caretChild(canvas) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).startContainer;
    if (!canvas.contains(node)) return null;
    while (node && node.parentNode !== canvas) node = node.parentNode;
    return node && node.parentNode === canvas ? node : null;
  }

  /* Pasted text arrives as whatever the other program wrote — Word's
     markup, a WhatsApp message, a web page. Most of that can't be kept,
     but WhatsApp's own marks say something real about shape: a line that
     is nothing but *this* is meant to stand out, the way a heading does;
     one that is nothing but _this_, or every line of it starting with
     '>', is a quotation set apart. Both become the block that already
     means that here, rather than punctuation nobody asked to see in the
     finished piece. Anything else is a paragraph with the marks removed,
     since the format still has nowhere to put mid-sentence emphasis. */
  function stripInlineMarks(text) {
    return text
      .replace(/```([^`]*)```/g, '$1')
      .replace(/`([^`\n]+)`/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/_([^_\n]+)_/g, '$1')
      .replace(/~([^~\n]+)~/g, '$1');
  }

  var QUOTE_PREFIX = /^>\s?/;

  function parseWhatsAppChunk(raw) {
    var lines = String(raw || '').split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
    var joined = lines.join(' ');

    var wholeBold = /^\*([^*]+)\*$/.exec(joined);
    if (wholeBold) return { kind: 'h2', text: wholeBold[1].trim() };

    var wholeItalic = /^_([^_]+)_$/.exec(joined);
    if (wholeItalic) return { kind: 'blockquote', text: wholeItalic[1].trim() };

    if (lines.length && lines.every(function (line) { return QUOTE_PREFIX.test(line); })) {
      return {
        kind: 'blockquote',
        text: lines.map(function (line) { return line.replace(QUOTE_PREFIX, ''); }).join(' ').trim()
      };
    }

    return { kind: 'p', text: stripInlineMarks(joined).replace(/\s+/g, ' ').trim() };
  }

  /* Which script some pasted text is in, so a paste can mark its own
     blocks rather than take on whatever the caret happened to be sitting
     in. That inheritance is what made pasting an article go in
     backwards: at the end of a piece whose last line is an English
     citation, Enter carries "English" onto the new block, and an Urdu
     article pasted there arrived inside a block marked English and set
     left to right. The words rendered in DM Sans, right to left reading
     broke, and the space bar appeared to walk the caret backwards —
     with nothing on screen saying why, because the block looked empty
     when it was marked.

     It lives in `common.js` now, with the letter tables and the reasoning
     beside it. The site's own renderers needed it too — `proseMarkup`
     could tell Arabic script from Latin and had no way to tell Urdu from
     Arabic, so a description took its face from the record rather than
     from its own words. A second copy here is the drift this repository
     has already paid for twice; this is the one function, aliased.  */
  var scriptOf = site.scriptOf;

  /* ---- a background, whatever shape it is in ---------------------------

     `background` and `backgroundUr` are arrays of paragraphs. `content.js`
     is hand-edited sometimes — this file says so in as many words — and
     `background: "one paragraph"` is the obvious thing to write. A string
     has a truthy `.length`, so every guard of the form `x && x.length`
     waves it through and the `.join` or `.map` behind it throws: the row
     dies mid-render, and a publish dies mid-build with no sentence saying
     which record.

     Refusing it in `problems()` was the other option and is worse. A
     string is not ambiguous — it is one paragraph, which is exactly what
     it looks like — so reading it as one costs nothing and repairs itself:
     `writeRecord` serialises the list it was given, so the next publish
     writes the array back out. A check that refuses what it could simply
     understand makes work for the author instead of doing it. */
  function paragraphList(value) {
    if (Array.isArray(value)) {
      return value.map(function (part) { return String(part == null ? '' : part); })
        .filter(function (part) { return part.trim(); });
    }
    if (typeof value === 'string' && value.trim()) return [value];
    return [];
  }

  function joinParagraphs(value) {
    return paragraphList(value).join('\n\n');
  }

  function splitParagraphs(value) {
    return String(value || '').split(/\n\s*\n/)
      .map(function (part) { return part.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean);
  }


  /* ---- references that were never marked as footnotes -----------------

     A post's references are set apart because they are the quieter
     register — `.footnote` is 17px against a 21px Urdu body. A block
     that misses that class falls through to the size an Arabic
     quotation gets, 23px, and the references end up **louder than the
     article they annotate**. That is not hypothetical: all seven on the
     Urdu article shipped that way, because pasting rich text into the
     writing box brings the words and not the marks.

     Nothing caught it. `test/homepage.mjs` measures every `.footnote`
     against the prose it sits in, and with the class gone there was
     simply nothing to measure — the count fell from sixteen to ten and
     the assertion passed. A test that looks only at the things that are
     marked cannot see the ones that are not, so the check has to be here,
     where the author still has the piece open.

     Two signals, both deliberately narrow, because this refuses a
     publish and a false positive would be worse than the fault:

     1. The line begins with a reference numeral — ¹ ² ³ and the rest.
        Nobody opens an ordinary sentence with a superscript digit.
     2. The line comes after a heading that names the reference section,
        and everything from there to the end of the piece is a
        reference. This is what catches references with no numeral on
        them at all, which the first signal never would.

     Anything between the two is left alone. */
  var REF_NUMERAL = /[\u00b9\u00b2\u00b3\u2070\u2074-\u2079]/;
  var REF_HEADING = /^(references|bibliography|sources|notes|حوالہ\s*جات|حوالہ|مصادر|المراجع|مصادر\s*و\s*مراجع)$/i;

  function unmarkedReferences(body, language) {
    var blocks = String(body || '').split(/\n\s*\n/).filter(function (raw) { return raw.trim(); });
    var parsed = blocks.map(readBlock);
    var after = -1;
    parsed.forEach(function (b, i) {
      if ((b.kind === 'h2' || b.kind === 'h3') &&
          REF_HEADING.test(b.text.replace(/[\s:：.،,]+$/g, '').trim())) after = i;
    });

    var loud = [];
    parsed.forEach(function (b, i) {
      if (b.kind === 'footnote') return;
      var text = b.text.replace(/[\u200e\u200f\ufeff]/g, '').trim();
      if (!text) return;
      /* A heading inside the reference section groups the entries — the
         shares post has four of them — and a quotation is a quotation
         wherever it sits. Only the entries themselves are in question. */
      if (b.kind !== 'p') return;
      /* Signal one: the line opens with a reference numeral. Nobody
         begins an ordinary sentence with a superscript digit, so this
         needs no other evidence and holds anywhere in the piece. */
      if (REF_NUMERAL.test(text.charAt(0))) { loud.push(text.slice(0, 40)); return; }
      /* Signal two, and the one the Urdu article needed: an entry in the
         closing reference run written in a script the piece is not. That
         is the state that renders *louder* than the prose — `.post-body
         .urdu > .arabic` is 23px against a 21px body, where an entry in
         the piece's own script merely fails to get quieter. A reference
         with no numeral on it is invisible to signal one, and this is
         what catches it.

         The two scripts have to be the right-to-left pair, not merely
         different. English inside an Urdu piece is already quieter —
         `.post-body .latin` sets it at 15px against 21 — so a bibliography
         in English reads correctly whether or not it is a footnote, and
         the shares post has fourteen of those. It is Arabic in Urdu, and
         Urdu in Arabic, that fall *upward* to the quotation size.

         Narrow on purpose: a check that refuses to publish the library as
         it already stands is a check nobody can keep. */
      var rtl = { ur: 1, ar: 1 };
      if (after !== -1 && i > after && rtl[b.language] && rtl[language] && b.language !== language) {
        loud.push(text.slice(0, 40));
      }
    });
    return { count: loud.length, first: loud[0] || '' };
  }

  function pastePlain(canvas, text, prefer) {
    /* The three characters the body format keeps its marks with are never
       a paste's to supply. */
    var chunks = String(text || '').replace(/[\u0002\u0003\u001F]/g, '')
      .split(/\n\s*\n/)
      .map(parseWhatsAppChunk)
      .filter(function (chunk) { return chunk.text; });
    if (!chunks.length) return;

    var block = caretBlock(canvas) || canvas.firstElementChild;
    if (!block) return;
    /* A paste never lands inside a table, nor replaces one: it goes on
       the line under it. */
    if (block.classList.contains('table-wrap')) {
      block = lineAfter(block);
      putCaret(block, 0);
    }
    var state = blockState(block);

    /* A single ordinary phrase — the common case of pasting a few words
       mid-sentence — splices into the block the caret is already in and
       leaves its kind, script and alignment untouched. Anything with
       structure of its own (a detected heading or quote, or more than
       one paragraph) replaces that block instead, the way starting a new
       piece over a single empty line would. */
    /* Only when there are already words here to splice into. Dropping a
       line into an empty block goes the other way instead, so the block
       can be marked with the script that arrived rather than keep one
       it was handed by the line above. */
    if (chunks.length === 1 && chunks[0].kind === 'p' && block.textContent.trim()) {
      var selection = window.getSelection();
      if (!selection.rangeCount) return;
      var range = selection.getRangeAt(0);
      range.deleteContents();
      var head = document.createTextNode(chunks[0].text);
      range.insertNode(head);
      range.setStartAfter(head);
      range.collapse(true);
      select(range);
      return;
    }

    /* Each block takes the script of its own words. A pasted article
       that turns from Urdu to an Arabic verse and back marks all three
       correctly without anyone pressing a button; a line with no letters
       either way — a row of numbers, a rule — keeps the script of the
       block it replaced. */
    var first = makeBlock({ kind: chunks[0].kind, language: scriptOf(chunks[0].text, prefer) || state.language, align: state.align }, null);
    first.textContent = chunks[0].text;
    block.parentNode.replaceChild(first, block);

    var after = first;
    chunks.slice(1).forEach(function (chunk) {
      var next = makeBlock({ kind: chunk.kind, language: scriptOf(chunk.text, prefer) || state.language, align: state.align }, null);
      next.textContent = chunk.text;
      after.parentNode.insertBefore(next, after.nextSibling);
      after = next;
    });
    putCaret(after, after.textContent.length);
  }

  /* ---- First guesses from a paste ---------------------------------

     Not analysis — a frequency count and a length limit, the same kind
     of thing a person would do by eye on a short piece. Wrong less often
     than empty, and a wrong tag costs one click to remove, the same as
     one that was never suggested — which is the whole point of guessing
     out loud instead of asking an AI to guess quietly. */

  function truncateWords(text, limit) {
    if (text.length <= limit) return text;
    var cut = text.slice(0, limit);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > limit * 0.6) cut = cut.slice(0, lastSpace);
    return cut.replace(/[,;:—-]+$/, '').trim() + '…';
  }

  /* The first paragraph that isn't a heading or a quote — what a reader
     coming in from a search result would see first. */
  function firstPlainParagraph(text) {
    var chunks = String(text || '').split(/\n\s*\n/).map(parseWhatsAppChunk).filter(function (c) { return c.text; });
    var plain = chunks.filter(function (c) { return c.kind === 'p'; })[0];
    return (plain || chunks[0] || { text: '' }).text;
  }

  function suggestDescription(pastedText) {
    return truncateWords(firstPlainParagraph(pastedText), 160);
  }

  var STOP_EN = ['the', 'a', 'an', 'and', 'or', 'but', 'if', 'of', 'to', 'in', 'on', 'at', 'for',
    'with', 'from', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its', 'this',
    'that', 'these', 'those', 'as', 'not', 'no', 'so', 'than', 'then', 'too', 'very', 'can',
    'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall', 'do', 'does', 'did',
    'has', 'have', 'had', 'i', 'you', 'he', 'she', 'we', 'they', 'them', 'his', 'her', 'their',
    'our', 'your', 'my', 'me', 'us', 'which', 'who', 'whom', 'what', 'when', 'where', 'why',
    'how', 'all', 'each', 'other', 'some', 'such', 'only', 'own', 'same', 'because', 'about',
    'into', 'over', 'after', 'before', 'between', 'through', 'during', 'without', 'within',
    'under', 'again', 'once', 'there', 'here', 'more', 'most', 'also'];
  var STOP_UR = ['کے', 'کی', 'کا', 'کو', 'میں', 'سے', 'پر', 'ہے', 'ہیں', 'تھا', 'تھی', 'تھے',
    'اور', 'یا', 'اگر', 'بھی', 'نہیں', 'تو', 'یہ', 'وہ', 'ان', 'اس', 'ایک', 'کچھ', 'جو', 'جس',
    'کہ', 'لیے', 'لئے', 'بعد', 'پہلے', 'ساتھ', 'اپنے', 'اپنی', 'اپنا', 'گیا', 'گئی', 'گئے', 'ہو',
    'ہوں', 'ہوا', 'ہوئی', 'ہوئے', 'کر', 'کرتے', 'کرتا', 'کرتی'];
  var STOP_AR = ['في', 'من', 'إلى', 'على', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي',
    'الذين', 'هو', 'هي', 'هم', 'كان', 'كانت', 'لا', 'ما', 'إن', 'أن', 'ثم', 'أو', 'و', 'بل',
    'قد', 'لم', 'لن', 'كل', 'بعض', 'غير', 'عند', 'بين', 'قبل', 'بعد'];
  var TAG_STOP = {};
  STOP_EN.concat(STOP_UR, STOP_AR).forEach(function (word) { TAG_STOP[word] = true; });

  /* Whatever repeats is more likely to be what the piece is about than
     whatever appears once — a word seen only once could be anything.
     Arabic-range script gets a shorter minimum length since its words
     run shorter than Latin ones. */
  function suggestTags(pastedText) {
    var counts = {};
    var order = [];
    var display = {};
    var words = stripInlineMarks(String(pastedText || '')).match(/[\p{L}\p{M}]+/gu) || [];
    words.forEach(function (word) {
      var key = word.toLowerCase();
      var minLen = /[؀-ۿ]/.test(word) ? 2 : 3;
      if (word.length < minLen || TAG_STOP[key]) return;
      if (!counts[key]) { counts[key] = 0; order.push(key); display[key] = word; }
      counts[key]++;
    });

    return order
      .filter(function (key) { return counts[key] > 1; })
      .sort(function (a, b) { return counts[b] - counts[a] || order.indexOf(a) - order.indexOf(b); })
      .slice(0, 5)
      .map(function (key) { return display[key]; });
  }

  /* The box, its buttons, and the two ways in and out of it. `onPaste`,
     if given, is told the raw text of a real paste — not every
     keystroke — so the fields outside the box (description, tags) can
     take a first guess at themselves without another trip through the
     text. */
  function writingBox(record, onChange, onPaste) {
    var wrap = el('div', 'writing');
    var bar = el('div', 'writing-tools');
    var buttons = [];
    var menus = [];

    var canvas = el('div', 'writing-canvas post-body');
    canvas.contentEditable = 'true';
    canvas.spellcheck = false;
    canvas.setAttribute('role', 'textbox');
    canvas.setAttribute('aria-multiline', 'true');
    canvas.setAttribute('aria-label', 'The writing');

    /* ---- Undo and redo ---------------------------------------------

       The box had none, and that is not a missing convenience: almost
       everything in here is direct DOM surgery OUTSIDE the browser's
       own undo stack. `setBlockField`, `turn`, `adoptScript`,
       `correctScript`, `tidy`, `splitBlock` and `pastePlain` all
       replace elements wholesale, and the stack a browser keeps is a
       record of ITS edits, not ours. So Ctrl+Z was not simply absent —
       it was unpredictable, undoing a keystroke from before a block
       was turned round and leaving the page in a state nothing had
       ever been in.

       What is remembered is the BODY TEXT, not the box's HTML. That is
       the document's own representation — the thing `bodies` holds and
       a file is written from — so restoring a state cannot reach a
       shape the format could not have stored, and `bodyToHtml(…, flat)`
       puts it back exactly as opening the post would. An innerHTML
       stack would also have carried the browser's own scratch markup
       back in.

       The caret is kept as a block index and a character offset, the
       same pair every other replacement here measures, because the
       elements are rebuilt and remembering a node would remember
       nothing.

       Coalescing: a step is a burst of typing, not a keystroke. 700ms
       of quiet closes one. Any toolbar press closes the pending one
       first, so a press is always its own step — otherwise a word
       typed just before pressing Bold would be undone along with it. */
    var history = [];
    var future = [];
    var prior = null;
    var pending = null;
    var restoring = false;

    function snapshot() {
      var block = caretBlock(canvas);
      return {
        body: bodies[record.id] || '',
        at: block ? Array.prototype.indexOf.call(canvas.children, block) : -1,
        offset: block ? caretOffset(block) : 0
      };
    }

    /* Close the step that is open, if anything is in it. Called before
       every press, and before an undo — without that last one, pressing
       Ctrl+Z inside the 700ms would skip the words just typed. */
    function settleHistory() {
      if (pending) { clearTimeout(pending); pending = null; }
      if (!prior) { prior = snapshot(); return; }
      if (prior.body === (bodies[record.id] || '')) return;
      history.push(prior);
      /* Bounded, because this lives in a phone's tab for as long as the
         piece is open. Eighty steps of an article is far more than
         anybody reaches back through, and the alternative is a stack
         that grows for the length of a writing session. */
      if (history.length > 80) history.shift();
      future.length = 0;
      prior = snapshot();
    }

    function remember() {
      if (restoring) return;
      if (pending) clearTimeout(pending);
      pending = setTimeout(settleHistory, 700);
    }

    function apply(state) {
      restoring = true;
      bodies[record.id] = state.body;
      canvas.innerHTML = bodyToHtml(state.body, 0, true);
      tidy(canvas);
      var block = canvas.children[Math.min(Math.max(state.at, 0), canvas.children.length - 1)];
      if (block) { canvas.focus(); putCaret(block, state.offset); }
      prior = snapshot();
      restoring = false;
      onChange();
      refresh();
    }

    function undo() {
      settleHistory();
      if (!history.length) return false;
      future.push(snapshot());
      apply(history.pop());
      return true;
    }

    function redo() {
      if (pending) { clearTimeout(pending); pending = null; }
      if (!future.length) return false;
      history.push(snapshot());
      apply(future.pop());
      return true;
    }

    /* Drawn buttons, not a keyboard shortcut. The author writes on a
       phone, where there is no Ctrl and no menu bar — so an undo that
       exists only as Ctrl+Z exists for nobody who actually uses this.
       The keys are bound as well, below, for the desktop.

       They lead the bar and they do not scroll with it: everything
       else on a phone is one rail that swipes sideways, and a control
       reached for after every mistake must not be behind a swipe. That
       is a different claim from the ordering of the rail — this one is
       about a control you need WHEN SOMETHING HAS GONE WRONG, which is
       the worst moment to ask somebody to go looking. */
    var historyBox = el('div', 'writing-history');
    var historyRow = el('div', 'writing-group-buttons');
    var historyButtons = [];
    [{ value: 'undo', label: 'Undo the last change', act: undo, empty: 'nothing-to-undo' },
     { value: 'redo', label: 'Redo the change undone', act: redo, empty: 'nothing-to-redo' }]
      .forEach(function (item) {
        var button = el('button', 'writing-tool is-' + item.value);
        button.type = 'button';
        button.innerHTML = historyIcon(item.value);
        button.title = item.label;
        button.setAttribute('aria-label', item.label);
        button.disabled = true;
        /* mousedown and preventDefault, exactly as the marks do it: by
           the time click fires the box has lost the caret to the
           button, and the caret is what an undo has to put back. */
        button.addEventListener('mousedown', function (event) {
          event.preventDefault();
          say(item.act() ? 'done' : item.empty);
          refreshHistory();
        });
        historyButtons.push({ button: button, value: item.value });
        historyRow.appendChild(button);
      });
    historyBox.appendChild(historyRow);
    bar.appendChild(historyBox);

    /* A button that cannot do anything says so by being disabled, which
       is the one piece of state in this bar that a reader can see
       before pressing rather than after. */
    function refreshHistory() {
      historyButtons.forEach(function (entry) {
        entry.button.disabled = entry.value === 'undo'
          ? !(history.length || (prior && prior.body !== (bodies[record.id] || '')))
          : !future.length;
      });
    }

    /* The rail: everything that may be swiped. The two buttons above sit
       outside it, which is the whole point of their being in a box of
       their own. */
    var rail = el('div', 'writing-rail');

    TOOL_GROUPS.forEach(function (group) {
      var box = el('div', 'writing-group');
      var name = el('span', 'writing-group-label');
      name.textContent = group.label;
      box.appendChild(name);

      /* A menu, where the choice is one of several and the current one is
         worth reading back — the block's style, its script, the size of
         the words picked out. A native select rather than a drawn one: it
         opens as the phone's own picker, takes the keyboard for free, and
         there is no popup here to get wrong. Buttons stay buttons where
         the answer is on or off and wanted in one press. */
      if (group.menu) {
        var menu = el('select', 'writing-menu' + (group.inline ? ' is-inline' : ''));
        menu.setAttribute('aria-label', group.label);
        group.items.forEach(function (item) {
          var choice = document.createElement('option');
          choice.value = item.value;
          choice.textContent = item.text;
          choice.title = item.title;
          if (item.cls) choice.className = item.cls;
          menu.appendChild(choice);
        });
        menu.addEventListener('change', function () {
          settleHistory();
          if (group.inline) say(markSelection(canvas, menu.value, true));
          else {
            /* A divider carries no words, so turning a line that has
               some into one takes them. That is allowed — undo exists
               now and is one press away — but it must be SAID, or a
               paragraph vanishing under a press reads as the editor
               eating it. Read before the change, since afterwards
               there is nothing left to ask. */
            var losing = group.field === 'kind' && menu.value === 'rule' &&
              !!(caretBlock(canvas) || { textContent: '' }).textContent.trim();
            if (group.field === 'kind' && menu.value === 'table') {
              restoreSelection(canvas);
              say(insertTable(canvas));
            } else {
              var answer = setBlockField(canvas, group.field, menu.value, true);
              say(answer || (losing ? 'words-replaced' : 'done'));
            }
          }
          changed();
          refresh();
        });
        menus.push({ menu: menu, field: group.field, inline: !!group.inline,
                     values: group.items.map(function (item) { return item.value; }) });
        box.appendChild(menu);
        rail.appendChild(box);
        return;
      }

      var row = el('div', 'writing-group-buttons');
      group.items.forEach(function (item) {
        var button = el('button', 'writing-tool' + (item.cls ? ' ' + item.cls : ''));
        button.type = 'button';
        if (item.press) button.innerHTML = indentIcon(item.press);
        else if (item.icon === 'space') button.innerHTML = spaceIcon();
        else if (item.icon) button.innerHTML = alignIcon(item.icon);
        else button.textContent = item.text;
        button.title = item.title;
        button.setAttribute('aria-label', item.title);
        button.setAttribute('aria-pressed', 'false');
        /* mousedown, not click: by the time click fires the box has lost
           the selection to the button, and there is no block to act on. */
        button.addEventListener('mousedown', function (event) {
          event.preventDefault();
          settleHistory();
          if (item.step) say(stepIndent(canvas, item.step));
          else if (group.inline) say(markSelection(canvas, item.value));
          else { say(setBlockField(canvas, item.field || group.field, item.value) || 'done'); }
          changed();
          refresh();
        });
        /* `item.field || group.field`, because the Layout group holds
           two fields now — where the words sit and how much air is
           left after the block. Reading the group's field for both
           would light the space button whenever an alignment matched
           its letter. */
        buttons.push({ button: button, field: item.field || group.field,
                       value: item.value, inline: !!group.inline,
                       stepper: !!item.step });
        row.appendChild(button);
      });
      box.appendChild(row);
      rail.appendChild(box);
    });
    bar.appendChild(rail);

    /* The table bar: shown only while the caret is in a cell, as a row of
       its own under the rail — the rail itself is full. mousedown, as
       the rail's buttons, so the cell keeps the caret. */
    var tableBar = el('div', 'writing-table-tools');
    tableBar.hidden = true;
    var tableLabel = el('span', 'writing-group-label');
    tableLabel.textContent = 'Table';
    tableBar.appendChild(tableLabel);
    var headButton = null;
    [['row+', '+ Row', 'Add a row under this one'],
     ['row-', '− Row', 'Remove this row'],
     ['col+', '+ Column', 'Add a column after this one'],
     ['col-', '− Column', 'Remove this column'],
     ['head', 'Heading row', 'Make the top row a heading row, or an ordinary one again'],
     ['delete', 'Delete table', 'Take the whole table out — Undo brings it back']].forEach(function (item) {
      var button = el('button', 'writing-tool' + (item[0] === 'delete' ? ' is-delete' : ''));
      button.type = 'button';
      button.textContent = item[1];
      button.title = item[2];
      button.setAttribute('aria-label', item[2]);
      button.setAttribute('data-table', item[0]);
      if (item[0] === 'head') { button.setAttribute('aria-pressed', 'false'); headButton = button; }
      button.addEventListener('mousedown', function (event) {
        event.preventDefault();
        settleHistory();
        say(tableAction(canvas, item[0]));
        changed();
        refresh();
      });
      tableBar.appendChild(button);
    });
    bar.appendChild(tableBar);

    /* Why a press did nothing, in the words a reader of the bar would
       use. An empty string for `already` is deliberate: a size that was
       already on is not a failure and wants nothing said about it. The
       line itself is built below, beside the rest of the box. */
    var WHY = {
      /* The one line here that is not about a toolbar press. A backup
         that cannot be written must say so, because the thing the author
         would otherwise assume is that their work is safe — and this bar
         has already had to be fixed once for a control that failed in
         silence. Filled from `draftsBroken`, which names the reason. */
      storage: '',
      /* Not "then choose a size" any more: the same sentence is now
         reached by the Mark menu as well, and a line that names the
         wrong control is worse than one that names none. */
      'nothing-picked': 'Pick out the words first, then choose.',
      'could-not-wrap': 'That selection crosses two blocks — pick words inside one.',
      /* Not a failure, and it used to say nothing for that reason. But
         "nothing happened and nothing was said" is the complaint this
         line exists to answer, and a reader cannot tell a press that was
         already satisfied from one that broke. */
      already: 'Those words are already set that way.',
      /* Said rather than left to a greyed button alone: on a phone the
         bar can be mid-swipe, and a press that lands on a disabled
         control gives no feedback at all. */
      'words-replaced': 'A divider holds no words — Undo brings that line back.',
      /* Cancelling is not a failure and wants nothing said. A refused
         address is, and has to name why: a reader who typed one and
         watched nothing happen would reasonably conclude the control
         is broken, which is the complaint this line exists for. */
      cancelled: '',
      'bad-address': 'That address was not understood. Use one starting http://, https:// or mailto:.',
      'no-further-in': 'Two steps in is as far as a sub-point goes.',
      'no-further-out': 'That block is already at the margin.',
      'table-kept': 'A table stays a table. Delete table is in the table bar, with the caret in a cell.',
      'table-last-row': 'A table keeps at least one row. Delete table takes the whole of it.',
      'table-last-column': 'A table keeps at least one column. Delete table takes the whole of it.',
      'table-deleted': 'Table taken out — Undo brings it back.',
      'not-in-table': 'Put the caret in a cell of the table first.',
      'nothing-to-undo': 'Nothing to undo.',
      'nothing-to-redo': 'Nothing to redo.'
    };
    function say(outcome) {
      if (outcome === 'storage') { note.textContent = draftsBroken; return; }
      note.textContent = Object.prototype.hasOwnProperty.call(WHY, outcome)
        ? WHY[outcome] : '';
    }

    /* Debounced rather than per keystroke: writing to storage on a phone
       at every key is work nobody needs doing 60 times a sentence, and
       700ms is the quiet that already closes an undo step here, so the
       two agree about what "a burst of typing" is. */
    var draftTimer = null;
    function keepDraft() {
      if (draftTimer) clearTimeout(draftTimer);
      draftTimer = setTimeout(function () {
        draftTimer = null;
        writeDraft(record.id, bodies[record.id] || '');
        if (draftsBroken) say('storage');
      }, 700);
    }

    function changed() {
      tidy(canvas);
      bodies[record.id] = htmlToBody(canvas);
      keepDraft();
      remember();
      refreshHistory();
      onChange();
    }

    function refresh() {
      var state = blockState(caretBlock(canvas));
      var marks = marksAtCaret(canvas);
      var inCell = caretCell(canvas);
      tableBar.hidden = !inCell;
      bar.classList.toggle('in-table', !!inCell);
      if (inCell) {
        var top = inCell.closest('table').rows[0];
        headButton.setAttribute('aria-pressed', top && top.cells[0] && top.cells[0].tagName === 'TH' ? 'true' : 'false');
      }
      buttons.forEach(function (entry) {
        /* Indent and Outdent are steps, not states — there is no "on"
           for them to be in, and marking one pressed would say the
           block is indented when what it means is that the button
           exists. */
        if (entry.stepper) return;
        var on = entry.inline ? marks.indexOf(entry.value) !== -1
                              : state[entry.field] === entry.value;
        entry.button.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      /* Each menu shows what the caret is actually sitting in, so it can
         be read as well as used. */
      menus.forEach(function (entry) {
        /* An inline menu shows whichever of ITS OWN values the caret is
           sitting in, and falls back to its first option — which is why
           every one of them leads with the default state: "Normal" for
           Size, "Plain" for Mark. This used to name `s` and `l`
           literally, so a second inline menu would silently have read
           back the size of the words instead of its own mark. */
        var found = entry.inline
          ? entry.values.slice(1).filter(function (value) {
              return marks.indexOf(value) !== -1;
            })[0]
          : null;
        var now = entry.inline ? (found || entry.values[0]) : state[entry.field];
        entry.menu.value = entry.values.indexOf(now) === -1 ? entry.values[0] : now;
      });
    }

    /* Turning a line round means replacing its element, and replacing the
       element a soft keyboard is mid-word inside is how characters get
       lost. So while a composition is running the words are left alone and
       the turn waits for it to finish — which is one word later at worst,
       and the block is right before the next one is typed. A hardware
       keyboard never composes and so never waits. */
    function settle() {
      if (adoptScript(canvas, record.language) ||
          correctScript(canvas, record.language)) refresh();
    }

    canvas.addEventListener('input', function (event) {
      if (!event.isComposing) settle();
      changed();
    });
    canvas.addEventListener('compositionend', function () {
      settle();
      changed();
    });
    canvas.addEventListener('keyup', refresh);
    canvas.addEventListener('mouseup', refresh);
    canvas.addEventListener('focus', refresh);
    /* And on `selectionchange`, which is the only event a PHONE raises
       when the selection moves. `mouseup` and `focus` were the whole of
       it, and a finger produces neither — so dragging the handles onto
       different words left every control in the bar showing what the
       LAST words were set in.

       That is what *the size menu is malfunctioning* turned out to be,
       and the second half of it is the platform's: a `<select>` fires no
       `change` event when you pick the value it is already showing. So a
       stale "Larger" meant tapping Larger on a plain word ran no handler
       at all — not the action, not the note that says why nothing
       happened. Measured: after setting one word larger, selecting a
       different, unsized word still read `Larger`.

       Keeping the bar honest is therefore the whole fix. There is no
       second change making a repeat press act: once the menu says what
       the words are really in, picking something else always differs
       from what is shown, and picking the same thing is a genuine
       no-op that the note below now says out loud. */
    document.addEventListener('selectionchange', function () {
      var selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;
      if (canvas.contains(selection.getRangeAt(0).commonAncestorContainer)) refresh();
    });

    canvas.addEventListener('keydown', function (event) {
      /* Enter in a cell goes to the cell below — a row is one line in the
         file, so it can hold no break — and out under the table from the
         last row. With or without Shift. */
      var inCell = event.key === 'Enter' ? caretCell(canvas) : null;
      if (inCell) {
        event.preventDefault();
        var place = cellPlace(inCell);
        var table = inCell.closest('table');
        var below = table.rows[place.row + 1];
        if (below) {
          var hit = cellCovering({ cells: Array.prototype.map.call(below.cells, function (c) {
            return { span: Math.max(1, c.colSpan || 1) };
          }) }, place.col);
          caretInCell(below.cells[hit.index]);
        } else {
          var out = lineAfter(inCell.closest('.table-wrap'));
          canvas.focus();
          putCaret(out, 0);
        }
        changed();
        refresh();
        return;
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        if (splitBlock(canvas)) {
          event.preventDefault();
          changed();
          refresh();
        }
        return;
      }
      /* Undo and redo on the desktop. `preventDefault` whatever the
         outcome, including when there is nothing to undo: letting the
         key through hands the box back to the browser's own stack,
         which has no record of the replacements this editor makes and
         will cheerfully restore a state the document was never in.
         That was the behaviour before this existed, and it is worse
         than nothing happening. */
      if ((event.ctrlKey || event.metaKey) && /^[zy]$/i.test(event.key)) {
        event.preventDefault();
        var back = event.key.toLowerCase() === 'z' && !event.shiftKey;
        say((back ? undo() : redo()) ? 'done' : (back ? 'nothing-to-undo' : 'nothing-to-redo'));
        refreshHistory();
        return;
      }
      /* These used to say the format could not record them. It can now. */
      if ((event.ctrlKey || event.metaKey) && /^[biu]$/i.test(event.key)) {
        event.preventDefault();
        settleHistory();
        markSelection(canvas, event.key.toLowerCase());
        changed();
        refresh();
      }
    });

    /* A phone's keyboard can send a new line with no Enter key behind it. */
    canvas.addEventListener('beforeinput', function (event) {
      if ((event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') &&
          caretCell(canvas)) event.preventDefault();
    });

    canvas.addEventListener('paste', function (event) {
      event.preventDefault();
      var data = event.clipboardData || window.clipboardData;
      var text = data ? data.getData('text/plain') : '';
      /* Into a cell, as one line of plain words. */
      if (caretCell(canvas)) {
        settleHistory();
        document.execCommand('insertText', false,
          text.replace(/[\u0002\u0003\u001F]/g, '').replace(/\s+/g, ' ').trim());
        changed();
        refresh();
        return;
      }
      pastePlain(canvas, text, record.language);
      changed();
      refresh();
      if (onPaste && text) onPaste(text);
    });

    /* The bar's own line, which until now was created, styled, returned
       and never written to by anybody. It says why a press did nothing —
       and that silence is the whole of what "the editor is half-baked"
       describes: four of the five ways a size could fail to apply
       returned without a word.

       `role="status"` so it is announced as well as shown; the author
       writes on a phone, where the bar can be mid-swipe and the sentence
       off the side of the rail. It goes directly under the bar, beside
       the control that was pressed, rather than under the writing. */
    var note = el('p', 'writing-note');
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');

    /* A picture's caption is not typed into the box — the picture is not
       editable there, which is what keeps it whole — so a tap on it asks
       for the caption instead. Empty takes it off. */
    canvas.addEventListener('click', function (event) {
      var figure = event.target && event.target.closest && event.target.closest('.post-figure');
      if (!figure || figure.parentNode !== canvas) return;
      var state = blockState(figure);
      var answer = window.prompt('The caption under this picture (leave it empty for none):', state.text || '');
      if (answer === null) return;
      state.text = cleanCaption(answer);
      canvas.replaceChild(makeBlock(state, null), figure);
      changed();
    });

    wrap.appendChild(bar);
    wrap.appendChild(note);
    wrap.appendChild(canvas);

    return {
      node: wrap,
      note: note,
      /* The base script of the box, so an Urdu post is typed in Nastaliq
         without every block having to say so. Blocks that carry their own
         mark keep it. */
      setLanguage: function (language) {
        canvas.classList.remove('urdu', 'arabic', 'latin');
        canvas.classList.add(site.scriptClass(language));
        canvas.setAttribute('dir', site.direction(language));
        canvas.setAttribute('lang', language || 'en');
      },
      setText: function (text) {
        /* flat: the box holds list items as separate blocks — see
           bodyToHtml, where leaving this off cost a published list its
           items on the way back in. */
        canvas.innerHTML = bodyToHtml(text, 0, true);
        tidy(canvas);
        /* The piece as it was opened is the state the first undo goes
           back to, and the history starts empty rather than carrying
           the previous record's — this is called again every time a
           different row is opened. */
        history.length = 0;
        future.length = 0;
        if (pending) { clearTimeout(pending); pending = null; }
        prior = { body: bodies[record.id] || '', at: -1, offset: 0 };
        refreshHistory();
      },
      focus: function () { canvas.focus(); },
      /* The block the caret is in now, so a picture chosen in a file
         picker — which takes the focus away — can still go where the
         caret was when the button was pressed. */
      caretBlock: function () { return caretBlock(canvas); },
      /* Blocks of writing put in after `after`, or at the end; a box that
         holds only an empty line has that line replaced. Leaves a line
         after them to go on writing in, and records one undo step. */
      insertBlocks: function (text, after) {
        var holder = document.createElement('div');
        holder.innerHTML = bodyToHtml(text, 0, true);
        var nodes = Array.prototype.slice.call(holder.children);
        if (!nodes.length) return;
        var first = canvas.firstElementChild;
        var blank = canvas.children.length === 1 && first && !first.textContent.trim() &&
          blockState(first).kind === 'p';
        var at = after && after.parentNode === canvas ? after.nextSibling : null;
        nodes.forEach(function (node) { canvas.insertBefore(node, at); });
        if (blank) canvas.removeChild(first);
        var last = nodes[nodes.length - 1];
        if (!last.nextElementSibling) canvas.appendChild(makeBlock({ kind: 'p' }, null));
        changed();
      }
    };
  }

  function isPost(entry) {
    /* An app has a page of its own too, and is not a post: its page is
       built from fields, so there is no writing to read back and nothing
       to lose by regenerating it. */
    if (entry.record.app) return false;
    return !!(entry.record.page || (entry.category && entry.category.id === POSTS_CATEGORY));
  }

  /* ---- Applying a mark to what is picked out -------------------------

     execCommand is the old way and is deprecated, and it is still the
     only thing that will put a tag around a selection that starts in one
     element and ends in another without a great deal of code to get
     wrong. styleWithCSS off, so it writes <b> rather than a span with a
     style attribute — the file keeps tags, not inline CSS, and a policy
     that forbids inline styles later will not silently strip the marks.

     The two sizes have no command of their own, so they are wrapped by
     hand. Pressing the same size again takes it off, which is the only
     way back to the line's own size. */
  /* ---- the selection the toolbar acts on, remembered in one place ----

     Every control on the bar acts on whatever is picked out in the
     writing box, and until now each one had its own relationship with
     it. The buttons guard it — `mousedown` with `preventDefault`, and a
     comment above them saying why. The menus cannot: a `<select>` opens
     a popup the page does not control, and on a phone that popup is a
     system sheet. Whether it takes the selection with it is the
     browser's business, not ours.

     That asymmetry is the honest answer to why this bar has felt
     half-finished: the fix went on the control that was reported rather
     than on the thing every control shares. So the box remembers the
     last range that was inside it, and every action restores that range
     before it does anything. Then it does not matter who took focus, or
     when, or on which device.

     `selectionchange` is on the document because that is the only event
     that fires for every way a selection can move — typing, tapping,
     dragging, a soft keyboard's own handles. The range is cloned: a live
     range held across a DOM edit is a range that has moved. */
  var heldRange = null;
  var heldIn = null;
  document.addEventListener('selectionchange', function () {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    var range = selection.getRangeAt(0);
    var box = range.commonAncestorContainer;
    box = box.nodeType === 1 ? box : box.parentNode;
    var canvas = box && box.closest ? box.closest('.writing-canvas') : null;
    if (!canvas) return;
    heldRange = range.cloneRange();
    heldIn = canvas;
  });

  /* Put it back, and say whether there is anything to put back. The
     caller decides what to do about `false`; what it must not do is
     carry on silently, which is what every path here used to. */
  function restoreSelection(canvas) {
    var selection = window.getSelection();
    if (selection && selection.rangeCount &&
        canvas.contains(selection.getRangeAt(0).commonAncestorContainer)) return true;
    if (!heldRange || heldIn !== canvas || !canvas.contains(heldRange.commonAncestorContainer)) {
      return false;
    }
    canvas.focus();
    selection.removeAllRanges();
    selection.addRange(heldRange);
    return true;
  }

  function markSelection(canvas, code, exact) {
    if (!restoreSelection(canvas)) return 'nothing-picked';
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return 'nothing-picked';
    if (!canvas.contains(selection.getRangeAt(0).commonAncestorContainer)) return 'nothing-picked';
    /* Inside a table the editing host is the cell, not the box; focusing
       the box from there would throw the words picked out away. */
    var hostCell = caretCell(canvas);
    if (hostCell) { if (document.activeElement !== hostCell) hostCell.focus(); }
    else canvas.focus();

    /* "Normal size" — take off whichever step is on, and leave the words
       at whatever the line itself is set in. */
    if (exact && !code) {
      var off = enclosing(canvas, 'text-small') || enclosing(canvas, 'text-large');
      if (off) { unwrap(off); return 'done'; }
      return 'already';
    }
    /* "Plain" — every mark off the words picked out, which is the one
       control a word processor has that undoes all the others at once.
       It is what a paste from somewhere else needs: pasted words arrive
       carrying whatever they were set in, and picking through four
       buttons to take each one off again is not an answer.

       `removeFormat` handles the tags; it does not touch the two sizes,
       because those are classes of ours and the command only knows about
       its own styling. So they are unwrapped by hand afterwards — both,
       in a loop, since a phrase can be inside one and a word inside it
       inside the other. */
    if (code === '0') {
      if (selection.isCollapsed) return 'nothing-picked';
      var had = marksAtCaret(canvas).length;
      try { document.execCommand('styleWithCSS', false, false); } catch (error) { /* older browsers */ }
      document.execCommand('removeFormat');
      var size;
      while ((size = enclosing(canvas, 'text-small') || enclosing(canvas, 'text-large'))) {
        had += 1;
        unwrap(size);
      }
      /* The marks of ours that removeFormat does not know: the inks, the
         highlight, Arabic, ayah, citations — around the words, and any
         wholly or partly inside the words picked out. */
      /* The ones inside are gathered BEFORE any is unwrapped: unwrapping
         moves the text the selection ends in and collapses it, and a
         collapsed range intersects nothing — a gold word inside a
         highlighted phrase stayed gold while the press said done. */
      var picked = window.getSelection().rangeCount ? window.getSelection().getRangeAt(0) : null;
      var block0 = caretBlock(canvas);
      var inner = picked && block0
        ? Array.prototype.slice.call(block0.querySelectorAll('*')).filter(function (node) {
            return WRAPPED[inlineCode(node)] && picked.intersectsNode(node);
          })
        : [];
      var around;
      while ((around = enclosingMark(canvas, null))) { had += 1; unwrap(around); }
      inner.forEach(function (node) { if (node.parentNode) { had += 1; unwrap(node); } });
      /* `removeFormat` takes the words out of the tag and leaves the
         TAG — `marked<b></b> up heavily`. Empty, invisible, and not
         nothing: `inlineToText` would read it as a mark with no words
         in it and write `<b></b>` into the published page. Found by
         the guard below reporting the fault it was written for and
         pointing at an element nobody had noticed. */
      var host = caretBlock(canvas);
      if (host) dropEmptyMarks(host);
      return had ? 'done' : 'already';
    }

    /* A link, which is the one mark with two answers: the caret is
       either in one, in which case the press takes it off, or it is
       not, in which case it asks where to. Toggle semantics, exactly
       as Bold has them — and deliberately NOT the `exact` "already set
       that way" path the other menu values take, since a link already
       there is the case this control is most often reached for.

       The address is asked for with `prompt`, which is the one dialog
       a phone draws itself. A written one would have to be built,
       placed, dismissed and kept on the screen above a soft keyboard,
       which is the Download lesson in a new place and worth more than
       this control is. */
    if (code === 'a') {
      var inside = enclosingTag(canvas, 'A');
      if (inside) {
        try { document.execCommand('unlink'); } catch (error) { unwrap(inside); }
        return 'done';
      }
      if (selection.isCollapsed) return 'nothing-picked';
      var asked = window.prompt('Where should these words link to?', 'https://');
      if (asked === null) return 'cancelled';
      var href = safeHref(asked);
      if (!href) return 'bad-address';
      try { document.execCommand('styleWithCSS', false, false); } catch (error) { /* older browsers */ }
      document.execCommand('createLink', false, href);
      /* `createLink` writes the href and nothing else. A link in a
         published article opens away from the piece, and `noopener`
         goes with every target this site writes. */
      var made = enclosingTag(canvas, 'A');
      if (made) {
        made.setAttribute('target', '_blank');
        made.setAttribute('rel', 'noopener noreferrer');
      }
      return 'done';
    }

    if (code === 'b' || code === 'i' || code === 'u') {
      try { document.execCommand('styleWithCSS', false, false); } catch (error) { /* older browsers */ }
      document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[code]);
      return 'done';
    }

    /* Struck through, raised and lowered. execCommand for the same
       reason bold uses it — a selection that begins in one element and
       ends in another is exactly what it is good at — and with
       styleWithCSS off so the file keeps `<sup>` rather than a span
       carrying `vertical-align`.

       Raised and lowered are the two a reader can tell apart at a
       glance and the browser cannot: `superscript` applied inside a
       `<sub>` nests rather than replaces on Chromium, which draws a
       numeral both lowered and raised and reads as the control being
       broken. So the opposite one is turned off first, deliberately,
       the way picking one size step while the other is on swaps them
       rather than nesting. */
    if (code === '~' || code === '^' || code === '_') {
      /* A menu acts on the words picked out, and with none picked out
         it must say so. Left without this, `execCommand` sets a
         *pending* style — nothing changes on screen, the next letter
         typed comes out raised, and the press returns success. That is
         the silence this bar already had to be fixed for once: four of
         the five ways a size could fail used to return without a word.
         The B/I/U BUTTONS keep the pending behaviour deliberately,
         because pressing bold and then typing is what a button is for. */
      if (selection.isCollapsed) return 'nothing-picked';
      var on = marksAtCaret(canvas);
      try { document.execCommand('styleWithCSS', false, false); } catch (error) { /* older browsers */ }
      var opposite = code === '^' ? '_' : code === '_' ? '^' : '';
      if (opposite && on.indexOf(opposite) !== -1) {
        document.execCommand(opposite === '^' ? 'superscript' : 'subscript');
      }
      if (exact && on.indexOf(code) !== -1) return 'already';
      document.execCommand({ '~': 'strikeThrough', '^': 'superscript', '_': 'subscript' }[code]);
      return 'done';
    }

    /* The marks that are an element of ours rather than a browser
       command: wrapped by hand, like the sizes below. Pressing one the
       words are already in takes it off (or says so, from the menu);
       picking the other ink, or the other citation, swaps them rather
       than nesting one inside the other. */
    if (WRAPPED[code]) {
      var current = enclosingMark(canvas, code);
      if (current) { if (exact) return 'already'; unwrap(current); return 'done'; }
      /* Unwrapping the rival removes the element the selection sits in,
         which collapses it — so the words it held are picked out again. */
      var rival = WRAPPED[code].rival && enclosingMark(canvas, WRAPPED[code].rival);
      if (rival) {
        var held = Array.prototype.slice.call(rival.childNodes);
        unwrap(rival);
        if (held.length) {
          var again = document.createRange();
          again.setStartBefore(held[0]);
          again.setEndAfter(held[held.length - 1]);
          selection.removeAllRanges();
          selection.addRange(again);
        }
      }
      if (selection.isCollapsed) return 'nothing-picked';
      var wrapRange = selection.getRangeAt(0);
      var wrapper = makeMark(code);
      try {
        wrapper.appendChild(wrapRange.extractContents());
        wrapRange.insertNode(wrapper);
      } catch (error) {
        return 'could-not-wrap';
      }
      /* A mark of the same kind left INSIDE the new one says nothing
         twice; it is taken out so the file holds one run, not two. */
      Array.prototype.slice.call(wrapper.querySelectorAll('*')).forEach(function (node) {
        if (inlineCode(node) === code) unwrap(node);
      });
      var host2 = caretBlock(canvas);
      if (host2) dropEmptyMarks(host2);
      var afterWrap = document.createRange();
      afterWrap.selectNodeContents(wrapper);
      selection.removeAllRanges();
      selection.addRange(afterWrap);
      return 'done';
    }

    var className = code === 's' ? 'text-small' : 'text-large';
    var inside = enclosing(canvas, className);
    if (inside) { if (exact) return 'already'; unwrap(inside); return 'done'; }
    /* Picking one step while the other is on swaps them, rather than
       wrapping a smaller span inside a larger one. */
    var other = enclosing(canvas, code === 's' ? 'text-large' : 'text-small');
    if (other) unwrap(other);
    /* A size wraps words; with nothing picked out there are none. This
       used to return in silence, which is indistinguishable from the
       control being broken. */
    if (selection.isCollapsed) return 'nothing-picked';
    var range = selection.getRangeAt(0);
    var span = document.createElement('span');
    span.className = className;
    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
    } catch (error) {
      /* A selection that begins in one element and ends in another can
         refuse to be wrapped. Swallowing that is how a press becomes
         nothing at all with no account of why. */
      return 'could-not-wrap';
    }
    var after = document.createRange();
    after.selectNodeContents(span);
    selection.removeAllRanges();
    selection.addRange(after);
    return 'done';
  }

  /* The nearest span of this kind around the caret, if the caret is in
     one — so pressing the same size again knows what to undo. */
  function enclosing(canvas, className) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).commonAncestorContainer;
    while (node && node !== canvas) {
      if (node.nodeType === 1 && node.classList.contains(className)) return node;
      node = node.parentNode;
    }
    return null;
  }

  /* Mark elements with no words in them, taken out. Depth first, so a
     `<b>` holding nothing but an empty `<i>` goes too. */
  function dropEmptyMarks(root) {
    Array.prototype.slice.call(root.querySelectorAll('*')).reverse().forEach(function (node) {
      if (inlineCode(node) && !node.textContent) node.parentNode.removeChild(node);
    });
  }

  /* The marks wrapped by hand, each with the one it swaps with. Built from
     INLINE's own opening tag, so the element the canvas holds is exactly
     the one the page will hold and `inlineCode` reads it back. */
  var WRAPPED = {
    r: { rival: 'n' }, n: { rival: 'r' }, h: {}, A: {}, Q: {},
    c: { rival: 'k' }, k: { rival: 'c' }
  };
  function makeMark(code) {
    var holder = document.createElement('div');
    holder.innerHTML = INLINE[code].open + INLINE[code].close;
    return holder.firstChild;
  }
  /* The nearest element around the caret that is this mark — or, with no
     code, any of the wrapped marks. */
  function enclosingMark(canvas, code) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).commonAncestorContainer;
    while (node && node !== canvas) {
      if (node.nodeType === 1) {
        var found = inlineCode(node);
        if (code ? found === code : WRAPPED[found]) return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  /* The same walk as `enclosing`, asking the tag rather than a class —
     a link is an element kind, not a class of ours. */
  function enclosingTag(canvas, tag) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    var node = selection.getRangeAt(0).commonAncestorContainer;
    while (node && node !== canvas) {
      if (node.nodeType === 1 && node.tagName === tag) return node;
      node = node.parentNode;
    }
    return null;
  }

  function unwrap(node) {
    var parent = node.parentNode;
    while (node.firstChild) parent.insertBefore(node.firstChild, node);
    parent.removeChild(node);
  }

  /* Which marks the caret is sitting inside, so the buttons can show it. */
  function marksAtCaret(canvas) {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return [];
    var node = selection.getRangeAt(0).commonAncestorContainer;
    var found = [];
    while (node && node !== canvas) {
      if (node.nodeType === 1) {
        var code = inlineCode(node);
        if (code && found.indexOf(code) === -1) found.push(code);
      }
      node = node.parentNode;
    }
    return found;
  }

  /* ---- Marks inside a line ------------------------------------------

     Until now a block was plain text: a whole line was a heading or a
     quotation or nothing, and nothing smaller could be said. Bold,
     italic, underline and a size for a few words inside a sentence need
     somewhere to live.

     They live in the page itself — a post's own HTML file is the store,
     and <b>, <i>, <u> and a span are what it holds. Between reading that
     file and writing it again the text passes through `bodies`, which is
     memory and never a file, so the marks can be carried there by two
     characters that no keyboard produces: \u0002 opens a run and names
     it with one letter, \u0003 closes it. Nothing has to be escaped,
     because nothing anyone can type collides with them.

     Sizes are steps rather than numbers — one below the line's own size
     and one above, in ems, so a word set larger stays in proportion
     whether the line around it is Nastaliq at 21px or English at 15. A
     number of pixels chosen by hand would be right in one script and
     wrong in the other two. */
  var OPEN = '\u0002';
  var CLOSE = '\u0003';
  /* A link is the one mark that carries something besides itself. The
     others are a single letter between OPEN and the words; this one is
     `OPEN a <href> UNIT <words> CLOSE`, with a third control character
     no keyboard produces holding the address apart from the text. The
     alternative was a second table keyed by some id, which is a second
     place for the two to drift apart. */
  var UNIT = '\u001F';
  var INLINE = {
    b: { open: '<b>', close: '</b>' },
    i: { open: '<i>', close: '</i>' },
    u: { open: '<u>', close: '</u>' },
    s: { open: '<span class="text-small">', close: '</span>' },
    l: { open: '<span class="text-large">', close: '</span>' },
    /* Two inks and a highlight, which is what the fatawa use in Word: a
       dark red for the headings inside a ruling and the Arabic it quotes,
       a navy for names. Here they are the site's own two inks — its gold
       and its green — which already have a night value each. */
    r: { open: '<span class="ink-gold">', close: '</span>' },
    n: { open: '<span class="ink-moss">', close: '</span>' },
    h: { open: '<mark>', close: '</mark>' },
    /* An Arabic phrase inside an Urdu or English line: the verse and its
       translation in one paragraph. The class is the one common.js already
       writes for an Arabic title inside an English description. */
    A: { open: '<span class="arabic-inline" lang="ar" dir="rtl">', close: '</span>' },
    /* An ayah, in the Indo-Pak mushaf face (styles.css, .quran-text).
       Paste DigitalKhatt's Indo-Pak text: the face is built for it. */
    Q: { open: '<span class="quran-text" lang="ar" dir="rtl">', close: '</span>' },
    /* A citation: the source in brackets after the words it sources. */
    c: { open: '<span class="cite">', close: '</span>' },
    /* …and one short enough to be kept on a single line: «(البقرة» ending
       a line and «2:188)» starting the next is no citation at all. */
    k: { open: '<span class="cite cite-short">', close: '</span>' },
    /* The codes are the characters every markup language already uses
       for these three, which is the only reason to prefer one letter
       over another here: nobody has to remember an arbitrary mapping to
       read a stored body by eye. They cannot collide with a letter code
       above, and nothing anyone can type collides with OPEN or CLOSE. */
    '~': { open: '<s>', close: '</s>' },
    '^': { open: '<sup>', close: '</sup>' },
    '_': { open: '<sub>', close: '</sub>' }
  };

  function inlineCode(el) {
    var tag = el.tagName;
    if (tag === 'B' || tag === 'STRONG') return 'b';
    if (tag === 'I' || tag === 'EM') return 'i';
    if (tag === 'U') return 'u';
    /* execCommand writes STRIKE on some engines and S on others, and a
       page pasted in from elsewhere may carry DEL. All three mean the
       same thing to a reader and all three are stored as one mark. */
    if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') return '~';
    if (tag === 'SUP') return '^';
    if (tag === 'SUB') return '_';
    if (tag === 'A') return 'a';
    if (el.classList.contains('text-small')) return 's';
    if (el.classList.contains('text-large')) return 'l';
    if (el.classList.contains('ink-gold')) return 'r';
    if (el.classList.contains('ink-moss')) return 'n';
    if (tag === 'MARK') return 'h';
    if (el.classList.contains('quran-text')) return 'Q';
    if (el.classList.contains('arabic-inline')) return 'A';
    if (el.classList.contains('cite-short')) return 'k';
    if (el.classList.contains('cite')) return 'c';
    return '';
  }

  /* The words of a block with its marks kept — the inside of an element
     rather than its textContent, which is what used to be taken and is
     what threw the marks away. */
  function inlineToText(node) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (child) {
      if (child.nodeType === 3) { out += child.textContent; return; }
      if (child.nodeType !== 1) return;
      /* A sub-list sits INSIDE the `li` it belongs to — that is what
         nesting means in HTML — so without this every sub-point would
         be read into the words of the point above it and come back as
         one long run-on line. */
      if (child.tagName === 'UL' || child.tagName === 'OL') return;
      var code = inlineCode(child);
      var inner = inlineToText(child);
      if (code === 'a') {
        /* An address with no words in it is not a link, and an anchor
           with no address is not one either — both are dropped to the
           words they hold, the same rule the empty marks follow. */
        var href = safeHref(child.getAttribute('href'));
        out += href && inner ? OPEN + 'a' + href + UNIT + inner + CLOSE : inner;
        return;
      }
      /* A mark with no words in it is not a mark. This is the one place
         every block passes through on its way to a file, so stopping it
         here stops it whatever left it behind — and something always
         does: `removeFormat` empties a tag rather than removing it. */
      out += code && inner ? OPEN + code + inner + CLOSE : inner;
    });
    return out;
  }

  /* And back, escaping everything that is not a mark. A stack, so a
     phrase can be bold and larger at once; anything left open at the end
     of a line is closed rather than allowed to run on. */
  function inlineToHtml(text) {
    var body = String(text || '');
    var out = '';
    var plain = '';
    var stack = [];
    for (var i = 0; i < body.length; i += 1) {
      var ch = body.charAt(i);
      if (ch === OPEN) {
        out += site.escapeHtml(plain); plain = '';
        var letter = body.charAt(i + 1);
        if (letter === 'a') {
          /* The address runs to the unit separator. A body hand-edited
             into a state with no separator would otherwise swallow the
             rest of the piece into an href, so a missing one drops the
             mark rather than taking everything after it. */
          var end = body.indexOf(UNIT, i + 2);
          if (end === -1) { i += 1; continue; }
          var href = safeHref(body.slice(i + 2, end));
          if (href) {
            out += '<a href="' + site.escapeHtml(href) +
              '" target="_blank" rel="noopener noreferrer">';
            stack.push('</a>');
          } else {
            stack.push('');
          }
          i = end;
          continue;
        }
        var mark = INLINE[letter];
        if (mark) { out += mark.open; stack.push(mark.close); }
        i += 1;
      } else if (ch === CLOSE) {
        out += site.escapeHtml(plain); plain = '';
        if (stack.length) out += stack.pop();
      } else {
        plain += ch;
      }
    }
    out += site.escapeHtml(plain);
    while (stack.length) out += stack.pop();
    return out;
  }

  /* The same words with every mark taken out, for the search index. */
  function withoutMarks(text) {
    return String(text || '')
      /* The link's address first, since it is the one mark whose
         opener is longer than two characters — stripped as `OPEN a …
         UNIT`. Left to the rule below, the `a` would go and the whole
         address would stay, and a search index would be full of URLs. */
      .replace(new RegExp(OPEN + 'a[^' + UNIT + ']*' + UNIT, 'g'), '')
      .replace(new RegExp(OPEN + '.', 'g'), '')
      .split(CLOSE).join('');
  }

  /* What may be written into an href. The editor publishes straight to
     a page anybody can open, so the one scheme that must never get
     through is `javascript:` — a link in a published article that runs
     code is a different class of thing from a link that goes
     somewhere. Allowed: http, https, mailto, and a plain relative path
     so a piece can point at another page of this site.

     Returns '' for anything else, and every caller treats '' as "not a
     link" rather than as an empty one. */
  function safeHref(raw) {
    var href = String(raw == null ? '' : raw).trim();
    if (!href) return '';
    if (/^(https?:|mailto:)/i.test(href)) return href;
    /* A relative path, which cannot carry a scheme at all. Anything
       holding a colon before the first slash is naming one. */
    if (/^[^:]*$/.test(href.split('/')[0]) && !/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
    return '';
  }

  var SCRIPT_MARK = { arabic: '[ar] ', latin: '[en] ', urdu: '[ur] ' };

  /* The page back into the plain text the box shows. */
  /* The exact inverse, so opening a post and publishing it again without
     touching anything produces the same file. */
  function htmlToBody(article) {
    var blocks = [];

    /* The script and alignment a block carries, in the order bodyToHtml
       writes them — pulled out because an `li` needs exactly the same
       treatment as a paragraph, and two copies of this is the drift this
       repository has paid for before. */
    function marksOf(node) {
      var mark = '';
      ['arabic', 'latin', 'urdu'].forEach(function (name) {
        if (node.classList.contains(name)) mark += SCRIPT_MARK[name];
      });
      Object.keys(ALIGN).forEach(function (key) {
        if (node.classList.contains('align-' + ALIGN[key])) mark += '[' + key + '] ';
      });
      Object.keys(INDENT).forEach(function (key) {
        if (node.classList.contains(INDENT[key])) mark += '[i' + key + '] ';
      });
      Object.keys(SPACE).forEach(function (key) {
        if (node.classList.contains(SPACE[key])) mark += '[s' + key + '] ';
      });
      return mark;
    }

    function add(node, lead, depth) {
      var text = inlineToText(node).trim().replace(/\s+/g, ' ');
      if (!text) return;
      /* The depth token goes where `marksOf` would have written it —
         last — so a nested `li` in a FILE and a flat `p.indent-1` in
         the BOX come back as the same line. They have to: this one
         function reads both, and a post that changed shape between
         them would change shape every time it was opened and saved. */
      var deep = depth > 0 && INDENT[depth] ? '[i' + depth + '] ' : '';
      blocks.push(lead + marksOf(node) + deep + text);
    }

    function readList(list, depth) {
      var lead = list.tagName === 'UL' ? '- ' : '1. ';
      Array.prototype.forEach.call(list.children, function (item) {
        if (item.tagName !== 'LI') return;
        add(item, lead, depth);
        Array.prototype.forEach.call(item.children, function (child) {
          if (child.tagName === 'UL' || child.tagName === 'OL') readList(child, depth + 1);
        });
      });
    }

    Array.prototype.forEach.call(article.children, function (node) {
      /* This function is asked of BOTH the live box, where an item is a
         flat `p.list-number`, and a published page read back over http,
         where the same item is an `li` inside a real `<ol>`. Both have to
         come back as the same line or a post would change shape every
         time it was opened and saved. */
      if (node.tagName === 'UL' || node.tagName === 'OL') {
        readList(node, 0);
        return;
      }
      /* Both shapes of a divider, because this one function reads the
         live box AND a published page fetched back over http — the `p`
         there, the `hr` here. `add` would drop either: it refuses a
         block with no words in it, which is right for everything else
         and wrong for the one block whose whole meaning is that it has
         none. */
      if (node.tagName === 'HR' || node.classList.contains('rule')) {
        blocks.push('---');
        return;
      }
      /* A table is the same `div` in the box and on the page. */
      if (node.classList.contains('table-wrap')) {
        var table = tableToText(node);
        if (table) blocks.push(table);
        return;
      }
      /* A picture, in both its shapes: a `figure` on the page, and the
         paragraph the box holds it in. Neither has words `add` would keep. */
      if (node.tagName === 'FIGURE' || node.classList.contains('post-figure')) {
        var figure = readFigure(node);
        if (figure) blocks.push(figureText(figure));
        return;
      }
      add(node, node.tagName === 'H3' ? '### '
        : node.tagName === 'H2' ? '## '
        : node.tagName === 'BLOCKQUOTE' ? '> '
        : node.classList.contains('list-bullet') ? '- '
        : node.classList.contains('list-number') ? '1. '
        : node.classList.contains('footnote') ? '[fn] '
        : '');
    });
    return blocks.join('\n\n');
  }

  /* And the plain text into the page. */
  /* What a block may carry, and in what order it is written.

     A Qur'anic verse inside an Urdu piece is a quotation AND Arabic AND
     usually centred — three things about one block, so they combine
     rather than replace each other:

       > [ar] [c] ٱدْعُ إِلَىٰ سَبِيلِ رَبِّكَ

     The block kind comes first because it decides the element; the rest
     are attributes of it and may be given in any order. */
  var SCRIPTS = { ar: { cls: 'arabic', dir: 'rtl' },
                  ur: { cls: 'urdu', dir: 'rtl' },
                  en: { cls: 'latin', dir: 'ltr' } };
  var ALIGN = { l: 'left', c: 'center', r: 'right', j: 'justify' };
  /* Two steps and no more. A ruling carries sub-points under a point;
     nothing in this library has ever carried a sub-sub-point, and an
     unbounded ladder is a column of text with no room left in it on a
     328px phone. Written as `[i1]`/`[i2]`, which is why the token loop
     below had to learn a digit — every other token is two letters. */
  var INDENT = { 1: 'indent-1', 2: 'indent-2' };
  /* `t` is the opposite of `b`: this line belongs with the one under it —
     a name and the degrees beneath it, an attester and his institution —
     and a paragraph's gap between them reads as two separate things. */
  /* `q` marks a line of the QUESTION in a ruling. Every fatwa site sets
     the question apart from the answer — a tinted panel, a card — because
     they are two voices; the lines of one question share one ground. */
  var SPACE = { b: 'space-below', t: 'space-tight', q: 'in-question' };

  function readBlock(raw) {
    var block = String(raw || '').trim();
    var kind = 'p';
    /* Exactly three hyphens on their own: the same spelling every
       markup language uses, and one no sentence reaches by accident. */
    if (block === '---') return { kind: 'rule', language: '', align: '', text: '' };
    if (block.indexOf('### ') === 0) { kind = 'h3'; block = block.slice(4); }
    else if (block.indexOf('## ') === 0) { kind = 'h2'; block = block.slice(3); }
    else if (block.indexOf('> ') === 0) { kind = 'blockquote'; block = block.slice(2); }
    else if (block.indexOf('[fn] ') === 0) { kind = 'footnote'; block = block.slice(5); }
    else if (block.indexOf('- ') === 0) { kind = 'bullet'; block = block.slice(2); }
    /* Written back out as `1. ` every time, whatever the numeral was: the
       number a reader sees is the list's own counter, so storing one
       would be a second answer to a question the markup already settles.
       A paragraph that genuinely opens with a figure and a full stop —
       "2024. was the year" — reads as an item here. Markdown has the same
       ambiguity and the same remedy: it is one tap of Style to put it
       back to Text. */
    else if (/^\d+[.)]\s/.test(block)) { kind = 'number'; block = block.replace(/^\d+[.)]\s+/, ''); }

    var language = '';
    var align = '';
    var indent = '';
    var space = '';
    var token;
    while ((token = block.match(/^\[([a-z][a-z0-9]?)\]\s*/))) {
      var key = token[1];
      if (SCRIPTS[key]) language = key;
      else if (ALIGN[key]) align = key;
      else if (key.charAt(0) === 'i' && INDENT[key.charAt(1)]) indent = key.charAt(1);
      else if (key.charAt(0) === 's' && SPACE[key.charAt(1)]) space = key.charAt(1);
      else break;
      block = block.slice(token[0].length);
    }
    /* A table: after the usual tokens, every line of the block starts
       with `|`. The one block whose single newlines mean something — a
       line is a row — so it is the one block not run together into one
       line. Only the script and the spacing tokens are kept on it: a
       table has no alignment or indent of its own to give. */
    if (kind === 'p' && isTableText(block)) {
      return { kind: 'table', language: language, align: '', indent: '',
               space: space, text: block, rows: readRows(block) };
    }
    /* A picture: `![caption](files/media/<id>/<name>.png)`, after the
       same tokens any block takes. Its text is the caption, which is
       what the search index and everything else that reads `text` wants. */
    var figure = kind === 'p' && block.match(FIGURE_BLOCK);
    if (figure) {
      return { kind: 'figure', language: language, align: align, indent: '',
               space: space, text: cleanCaption(figure[1]), src: figure[2] };
    }
    return { kind: kind, language: language, align: align, indent: indent,
             space: space, text: block };
  }

  /* ---- Tables ----------------------------------------------------------

     A table is ONE block, a row to a line, cells between pipes:

       [ur] |! سرخی | سرخی |
       | خانہ | خانہ |
       | دو خانوں پر ایک |> |

     `|!` at the start of a row makes it a header row (`th`); the rows
     that open the table that way are its `thead`. A cell that holds
     nothing but `>` is not a cell: it widens the one before it by a
     column (`colspan`), so the merged cell keeps its words in one place
     and the row still counts its columns by eye. `\|` is a pipe inside a
     cell. A cell holds the same inline marks a paragraph does.

     Chosen over Markdown's `|---|` line under the header because that
     line is a row of nothing that a person has to keep the width of,
     and a table typed on a phone has no use for it; one mark on the row
     itself says the same thing and cannot fall out of step. */
  function isTableText(block) {
    return /^\|/.test(block) && block.split('\n').every(function (line) {
      return /^\s*\|/.test(line);
    });
  }

  function readRows(block) {
    return block.split('\n').map(function (line) {
      line = line.trim();
      var head = line.indexOf('|!') === 0;
      if (head) line = '|' + line.slice(2);
      var cells = [];
      var cur = '';
      for (var i = 1; i < line.length; i += 1) {
        var ch = line.charAt(i);
        if (ch === '\\' && line.charAt(i + 1) === '|') { cur += '|'; i += 1; continue; }
        if (ch === '|') { cells.push(cur); cur = ''; continue; }
        cur += ch;
      }
      /* A row whose closing pipe was left off still has its last cell. */
      if (cur.trim()) cells.push(cur);
      var out = [];
      cells.forEach(function (cell) {
        cell = cell.trim();
        if (cell === '>' && out.length) { out[out.length - 1].span += 1; return; }
        out.push({ text: cell === '>' ? '' : cell === '\\>' ? '>' : cell, span: 1 });
      });
      return { head: head, cells: out };
    }).filter(function (row) { return row.cells.length; });
  }

  /* The inverse of one line of `readRows`. docx-import.js writes the same
     shape; if one changes, so does the other. */
  function rowLine(head, cells) {
    return cells.map(function (cell, i) {
      /* A cell that is only `>` would read back as a merge; escaped. */
      var text = cell.text === '>' ? '\\>' : cell.text.replace(/\|/g, '\\|');
      return (i === 0 && head ? '|! ' : '| ') + text + ' ' +
        new Array(Math.max(1, cell.span)).join('|> ');
    }).join('') + '|';
  }

  /* The page's table — and the box's, which differs only in being held
     shut: `contenteditable="false"`, the divider's answer for the same
     reason. A cell edited in place would need the caret handling every
     block here has, inside a structure `tidy` and `caretBlock` cannot
     see into; so in the box a table is one block that is kept whole,
     moved round and deleted whole, and changed in the file's own text.
     The wrapper is what scrolls sideways on a phone, so a wide table
     never widens the page. The script goes on as `lang` and `dir`, not
     as `.urdu`: that class brings a size and an alignment of its own. */
  function tableHtml(b, pad, flat) {
    var attrs = ' class="table-wrap' + (b.space && SPACE[b.space] ? ' ' + SPACE[b.space] : '') + '"';
    if (b.language && SCRIPTS[b.language]) {
      attrs += ' lang="' + b.language + '" dir="' + SCRIPTS[b.language].dir + '"';
    }
    if (flat) attrs += ' contenteditable="false" aria-label="Table"';
    /* In the box each CELL is its own small editing area inside the
       shut wrapper: words are typed in place, while `caretBlock`, `tidy`
       and Backspace still see one block that cannot be merged into the
       line beside it. And no whitespace between the rows there, which
       would be text nodes for a caret or an undo to land in. */
    var editable = flat ? ' contenteditable="true"' : '';
    if (flat) pad = '';
    var rows = b.rows || [];
    var heads = 0;
    while (heads < rows.length && rows[heads].head) heads += 1;
    function row(r, inHead) {
      var tag = r.head ? 'th' : 'td';
      return pad + '    <tr>' + r.cells.map(function (cell) {
        return '<' + tag + (inHead ? ' scope="col"' : '') +
          (cell.span > 1 ? ' colspan="' + cell.span + '"' : '') + editable + '>' +
          inlineToHtml(cell.text) + '</' + tag + '>';
      }).join('') + '</tr>';
    }
    var out = [pad + '<div' + attrs + '>', pad + '  <table class="post-table">'];
    if (heads) {
      out.push(pad + '  <thead>');
      rows.slice(0, heads).forEach(function (r) { out.push(row(r, true)); });
      out.push(pad + '  </thead>');
    }
    if (heads < rows.length) {
      out.push(pad + '  <tbody>');
      rows.slice(heads).forEach(function (r) { out.push(row(r, false)); });
      out.push(pad + '  </tbody>');
    }
    out.push(pad + '  </table>', pad + '</div>');
    return flat ? out.map(function (line) { return line.trim(); }).join('') : out.join('\n');
  }

  /* And back, from either shape: the box's and the page's are the same
     table, so one reader serves both, as `htmlToBody` needs. */
  function tableToText(node) {
    var table = node.querySelector('table');
    if (!table) return '';
    var lead = '';
    var lang = node.getAttribute('lang');
    if (lang && SCRIPTS[lang]) lead += '[' + lang + '] ';
    Object.keys(SPACE).forEach(function (key) {
      if (node.classList.contains(SPACE[key])) lead += '[s' + key + '] ';
    });
    var lines = Array.prototype.map.call(table.rows, function (tr) {
      var cells = Array.prototype.map.call(tr.cells, function (cell) {
        /* A row is one line, so a cell cannot hold a line break: one
           typed or pasted in becomes a space rather than running two
           words together. */
        var copy = cell.cloneNode(true);
        Array.prototype.slice.call(copy.querySelectorAll('br,div,p')).forEach(function (node) {
          node.parentNode.insertBefore(document.createTextNode(' '), node);
          if (node.tagName === 'BR') node.parentNode.removeChild(node);
        });
        return { text: inlineToText(copy).trim().replace(/\s+/g, ' '), span: Math.max(1, cell.colSpan || 1) };
      });
      var head = tr.cells.length > 0 && Array.prototype.every.call(tr.cells, function (cell) {
        return cell.tagName === 'TH';
      });
      return cells.length ? rowLine(head, cells) : '';
    }).filter(Boolean);
    return lines.length ? lead + lines.join('\n') : '';
  }

  /* A picture block as the writing records it — tokens in the order
     marksOf writes them, then the picture. */
  function figureText(b) {
    var lead = '';
    if (b.language && SCRIPTS[b.language]) lead += '[' + b.language + '] ';
    if (b.align && ALIGN[b.align]) lead += '[' + b.align + '] ';
    if (b.space && SPACE[b.space]) lead += '[s' + b.space + '] ';
    return lead + '![' + cleanCaption(b.text) + '](' + b.src + ')';
  }

  /* The page's `figure`, or the box's paragraph, back into a block. */
  function readFigure(node) {
    if (node.tagName !== 'FIGURE') {
      var state = blockState(node);
      return state.src ? state : null;
    }
    var img = node.querySelector('img');
    if (!img) return null;
    var src = String(img.getAttribute('src') || '').replace(/^(\.\.\/)+/, '');
    var caption = node.querySelector('figcaption');
    var lang = caption ? caption.getAttribute('lang') : '';
    var b = { kind: 'figure', src: src, text: caption ? caption.textContent : '',
              language: SCRIPTS[lang] ? lang : '', align: '', space: '' };
    Object.keys(ALIGN).forEach(function (key) {
      if (node.classList.contains('align-' + ALIGN[key])) b.align = key;
    });
    Object.keys(SPACE).forEach(function (key) {
      if (node.classList.contains(SPACE[key])) b.space = key;
    });
    var w = Number(img.getAttribute('width'));
    var h = Number(img.getAttribute('height'));
    if (w > 0 && h > 0 && !mediaSizes[src]) mediaSizes[src] = { width: w, height: h };
    return b;
  }

  /* The picture on the page, or in the box (`flat`). On the page a real
     `figure`; its width and height are the picture's own, so the browser
     keeps its place before it arrives and a small seal is never blown up
     past the size it was drawn at. The caption's script, when the block
     names one, goes on the caption alone — `.urdu` on the figure would
     bring a size and an alignment with it.

     In the box, a paragraph like the divider's, which the caret steps
     over; the picture is the one waiting to be published if there is
     one, else the file the path names, relative to admin.html. */
  function figureHtml(b, flat) {
    var e = site.escapeHtml;
    var caption = cleanCaption(b.text);
    var size = mediaSizes[b.src];
    var dims = size ? ' width="' + Number(size.width) + '" height="' + Number(size.height) + '"' : '';
    var classes = ['post-figure'];
    if (b.align && ALIGN[b.align]) classes.push('align-' + ALIGN[b.align]);
    if (b.space && SPACE[b.space]) classes.push(SPACE[b.space]);
    var script = b.language && SCRIPTS[b.language];
    var captionAttrs = script ? ' lang="' + b.language + '" dir="' + script.dir + '"' : '';
    if (flat) {
      var pending = pendingMedia[b.src];
      var shown = pending ? 'data:' + mediaType(b.src) + ';base64,' + pending.base64 : b.src;
      return '<p class="' + classes.join(' ') + '" contenteditable="false" aria-label="Picture" data-src="' +
        e(b.src) + '" data-caption="' + e(caption) + '"' + (script ? ' data-lang="' + b.language + '"' : '') +
        '><img src="' + e(shown) + '" alt="' + e(caption) + '"' + dims + '>' +
        '<span class="figure-caption"' + captionAttrs + '>' + (caption ? e(caption) : '') + '</span></p>';
    }
    return '<figure class="' + classes.join(' ') + '"><img src="../' + e(b.src) + '" alt="' + e(caption) +
      '" loading="lazy" decoding="async"' + dims + '>' +
      (caption ? '<figcaption' + captionAttrs + '>' + e(caption) + '</figcaption>' : '') + '</figure>';
  }

  /* A post's words with every mark stripped — the same parse bodyToHtml
     uses, kept to just the text, for the search index. */
  function plainTextFromBody(text) {
    return String(text || '')
      .split(/\n\s*\n/)
      .map(function (raw) {
        var b = readBlock(raw);
        /* A table's words without its pipes: a search for a word in a
           cell should find it, and a pipe is nobody's word. */
        if (b.kind === 'table') {
          return b.rows.map(function (r) {
            return r.cells.map(function (c) { return withoutMarks(c.text); }).join(' ');
          }).join(' ');
        }
        return withoutMarks(b.text);
      })
      .filter(Boolean)
      .join(' ');
  }

  /* `flat` is for the WRITING BOX, and the distinction is load-bearing.

     A reader's page wants a real `<ul>`/`<ol>` so a screen reader
     announces how many items there are and the browser does the
     numbering. The box cannot hold one: every block there is a direct
     child of the canvas — `caretBlock` walks up to it and `tidy`
     rebuilds anything whose tag is not in BLOCK_TAG — so a list element
     put in the canvas is torn down on the next keystroke and its items
     come back as one mashed paragraph.

     That is not hypothetical. This function fills both, and the first
     version of the list work taught it to group for the page and
     forgot it also fills the box. Written, published and reopened, a
     three-item list came back as **nothing**: 0 items, the words run
     together. Only the round trip showed it — box → file → box — which
     is why the guard does exactly that rather than reading the markup
     and calling it correct. */
  function bodyToHtml(text, indent, flat) {
    var pad = ' '.repeat(indent);

    /* What one block wears. Pulled out of the map below because a list
       wrapper and its items both need it, and the ORDER matters: script,
       then alignment, then the kind's own class. The box on screen and
       the file on disk are meant to be the same document, and the test
       that proves it compares them as text — so a class list written in
       a different order would have to be met by loosening that test,
       and a test loose enough to ignore the order is loose enough to
       miss a block quietly losing its script. */
    function dress(b, extra) {
      var classes = [];
      var attrs = '';
      if (b.language) {
        var script = SCRIPTS[b.language];
        classes.push(script.cls);
        attrs += ' lang="' + b.language + '" dir="' + script.dir + '"';
      }
      /* Alignment is a class rather than a style attribute so the
         stylesheet keeps the say, and so a post page carries no inline
         CSS for a content-security policy to object to later. */
      if (b.align) classes.push('align-' + ALIGN[b.align]);
      if (b.indent && INDENT[b.indent]) classes.push(INDENT[b.indent]);
      if (b.space && SPACE[b.space]) classes.push(SPACE[b.space]);
      if (extra) classes.push(extra);
      return classes.length ? ' class="' + classes.join(' ') + '"' + attrs : attrs;
    }

    var parsed = String(text || '')
      .split(/\n\s*\n/)
      .filter(function (raw) { return raw.trim(); })
      .map(readBlock);

    var out = [];
    var i = 0;
    while (i < parsed.length) {
      var b = parsed[i];

      /* A run of items becomes ONE list. The editor holds them flat —
         see BLOCK_TAG — so this is the only place the nesting exists,
         and it is the only place it needs to: a reader's page should
         carry real `<ul>`/`<ol>` markup so a screen reader announces
         "list, three items" and the numbering is the browser's rather
         than something typed into the words. */
      if (b.kind === 'bullet' || b.kind === 'number') {
        var wrap = b.kind === 'bullet' ? 'ul' : 'ol';
        var itemClass = b.kind === 'bullet' ? 'list-bullet' : 'list-number';
        var run = [];
        while (i < parsed.length && parsed[i].kind === b.kind) { run.push(parsed[i]); i += 1; }
        if (flat) {
          /* The box: each item its own `p`, carrying the class that says
             what it is — exactly how a footnote is held. */
          run.forEach(function (item) {
            out.push(pad + '<p' + dress(item, itemClass) + '>' +
              inlineToHtml(item.text.replace(/\s+/g, ' ')) + '</p>');
          });
          continue;
        }
        /* The wrapper takes the first item's script, and it must: the
           marker sits on the side the LIST reads from, not the side the
           item does, so an `ol` left `ltr` around Urdu items puts its
           numerals on the wrong edge. */
        /* Sub-points. The box holds every item flat and says which
           level it is with a class; the FILE has to carry real
           nesting, and real nesting in HTML means the inner list sits
           INSIDE the `li` it belongs to — not beside it. So an item's
           `</li>` cannot be written until it is known whether a deeper
           item follows, which is why this is a small state machine
           rather than a map over the run.

           An item that starts at level 2 with nothing above it is a
           hand-edited state, and it opens its own list rather than
           being dropped: the words are the author's and belong on the
           page whatever the markup says about them. */
        var open = [];
        function shut(downTo) {
          while (open.length > downTo) {
            out.push(pad + '  '.repeat(open.length) + '</' + wrap + '>');
            open.pop();
            if (open.length) out.push(pad + '  '.repeat(open.length) + '</li>');
          }
        }
        run.forEach(function (item, at) {
          var depth = Number(item.indent || 0) + 1;
          if (depth > open.length + 1) depth = open.length + 1;
          if (depth < open.length) shut(depth);
          if (depth > open.length) {
            /* Opening a deeper list leaves the `li` above it open, so
               the nested list lands inside it. With nothing above —
               the hand-edited case — there is no `li` to sit in. */
            out.push(pad + '  '.repeat(open.length) +
              /* A list among the lines of a question stands on the
                 question's ground with them: the outer wrapper carries
                 that one mark, which an item on the page cannot. */
              '<' + wrap + dress({ language: run[at].language, align: '', indent: '',
                space: (!open.length && run[at].space === 'q') ? 'q' : '' }) + '>');
            open.push(true);
          } else if (at) {
            out.push(pad + '  '.repeat(open.length) + '</li>');
          }
          out.push(pad + '  '.repeat(open.length) + '<li' +
            /* The item keeps the question's mark as well as the wrapper:
               the file is read back item by item, and a mark only the
               wrapper wore was gone the next time the page was built. */
            dress({ language: item.language, align: item.align, indent: '',
              space: item.space === 'q' ? 'q' : '' }) + '>' +
            inlineToHtml(item.text.replace(/\s+/g, ' ')));
        });
        if (open.length) out.push(pad + '  '.repeat(open.length) + '</li>');
        shut(0);
        continue;
      }

      /* A divider carries no words, so it takes none of the dressing
         below — no script, no alignment, nothing to escape. The box
         gets the paragraph the caret can step over; the page gets the
         element that means a break in the reading. */
      if (b.kind === 'figure') {
        out.push(pad + figureHtml(b, flat));
        i += 1;
        continue;
      }

      if (b.kind === 'rule') {
        out.push(pad + (flat
          ? '<p class="rule" contenteditable="false" aria-label="Divider"><br></p>'
          : '<hr>'));
        i += 1;
        continue;
      }

      if (b.kind === 'table') {
        out.push(tableHtml(b, pad, flat));
        i += 1;
        continue;
      }

      /* A footnote's tag is p — BLOCK_TAG says so — so it needs the
         class that tells it apart from an ordinary paragraph, the same
         way makeBlock adds it in the live box. */
      var tag = BLOCK_TAG[b.kind] || 'p';
      out.push(pad + '<' + tag + dress(b, b.kind === 'footnote' ? 'footnote' : '') + '>' +
        inlineToHtml(b.text.replace(/\s+/g, ' ')) + '</' + tag + '>');
      i += 1;
    }
    return out.join('\n');
  }

  /* ---- The header every generated page wears -------------------------

     One copy, because there were three identical ones and Author and
     Fatawa have just stopped being anchors on the homepage and become
     pages of their own. Three copies is three chances for one of them to
     go on pointing at the old place.

     Every generated page lives one folder down — posts/, works/, apps/,
     fatawa/, author/ — so every address here climbs out with `../`.

     `nav-echo` is deliberately not written here. On the homepage it
     hides Library and Fatawa on a phone because the category strip
     underneath repeats them; no generated page has that strip, so the
     class would hide the one link that is not reachable any other way.

     What these pages use instead is `nav-anchor`, and the two it marks
     were chosen by measuring: four links need 207px beside a 141px
     wordmark, which fits from 390px up and is clipped by 56px at 320.
     Something has to go below that, and the two that go are the two that
     are *anchors on the homepage* — which the wordmark beside them
     already links to. Author and Fatawa are pages that exist nowhere
     else, so they stay at every width. A work page used to show Author
     and Contact on every phone; it now shows Author and Fatawa below
     390px and all four above, so no width loses a link it had.

     aria-current marks the page you are already on — the attribute
     rather than a class of our own, the same choice markPlace makes in
     script.js, so a screen reader is told too. */
  function pageNav(here) {
    /* The href is structure and belongs here — a generated page sits one
       folder down and climbs out with ../, which the homepage does not.
       The *text* is content and belongs in content.js, and keeping a
       second copy of it here is how the same link came to be called
       "Fatāwā" on the homepage and "Fatawa" on every generated page.
       Matched by the anchor each one answers to on the homepage; a nav
       edited down to fewer entries falls back to the word below rather
       than writing a link with no name. */
    var named = {};
    (model.nav || []).forEach(function (link) { named[link.href] = link.text; });
    var links = [
      { text: named['#about'] || 'Author', href: '../author/index.html', at: 'author' },
      { text: named['#library'] || 'Library', href: '../index.html#library', anchor: true },
      { text: named['#rulings'] || 'Fatawa', href: '../fatawa/index.html', at: 'fatawa' },
      { text: named['#contact'] || 'Contact', href: '../index.html#contact', anchor: true }
    ];
    return ['      <nav class="header-nav" aria-label="Sections">']
      .concat(links.map(function (link) {
        var current = here && link.at === here;
        return '        <a' + (link.anchor ? ' class="nav-anchor"' : '') +
          (current ? ' aria-current="page"' : '') +
          ' href="' + site.escapeHtml(link.href) + '">' + site.escapeHtml(link.text) + '</a>';
      }))
      .concat(['      </nav>'])
      .join('\n');
  }

  /* The brand, the nav and the closing header tag: the whole banner. */
  function pageHeader(here) {
    return [
      '    <header class="site-header">',
      '      <a class="brand" href="../index.html"><img class="brand-mark" ' +
        'src="../files/images/logo-circle-180.png" alt="" width="180" height="180" /> ' +
        'Scholarly Works and Research</a>',
      pageNav(here),
      '    </header>'
    ].join('\n');
  }

  /* A whole post page. Everything a reader or a crawler needs is written
     into the file — that is the point of a post having its own page
     rather than being assembled by script. */
  function buildPost(record, entry) {
    var e = site.escapeHtml;
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var url = base + record.page;
    var author = (model.site && model.site.name) || '';
    var rtl = record.language === 'ur' || record.language === 'ar';
    /* The sentence a crawler shows under the title, and the one WhatsApp
       prints beside the card. It follows the piece the same way
       site.shareCaption already does — an Urdu article had an English
       line under its Urdu title, because this only ever read
       record.description. */
    var shared = rtl
      ? record.descriptionUr || record.description
      : record.description || record.descriptionUr;
    var scriptClass = record.language === 'ur' ? 'urdu' : record.language === 'ar' ? 'arabic' : 'latin';
    var pretty = site.formatDate(record.date);
    /* A record with no category is a ruling — rulings sit beside the
       categories, not in one — and a ruling with a page is read here. */
    var categoryTitle = entry.category ? entry.category.title : 'Islamic rulings';
    var categoryId = entry.category ? entry.category.id : 'rulings';
    /* The same piece in the other language, if there is one. Two entries
       with two ids, because each is a page to be read rather than a file
       to be picked — so the only thing joining them is this field, and a
       reader who arrives on one from a forwarded link has no other way to
       learn the other exists. Resolved, not trusted: an id naming nothing
       writes nothing. */
    var twin = record.alsoIn ? relatedOf(record.alsoIn) : null;

    var jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: record.title,
      inLanguage: record.language || 'en',
      description: record.description || undefined,
      datePublished: record.date || undefined,
      keywords: (record.tags || []).join(', ') || undefined,
      url: url,
      author: {
        '@type': 'Person',
        name: author,
        alternateName: (model.site && model.site.nameUr) || undefined,
        url: base
      },
      isPartOf: { '@type': 'Collection', name: categoryTitle, url: base }
    });

    return [
      '<!doctype html>',
      '<html lang="' + e(record.language || 'en') + '">',
      '  <head>',
      '    <meta charset="UTF-8" />',
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '    <meta http-equiv="Content-Security-Policy" content="' + CSP + '" />',
      '    <title>' + e(record.title) + ' — ' + e(author) + '</title>',
      record.description ? '    <meta name="description" content="' + e(record.description) + '" />' : null,
      '    <meta name="author" content="' + e(author) + '" />',
      '    <link rel="canonical" href="' + e(url) + '" />',
      /* What a crawler reads to learn these are one piece in two
         languages rather than two unrelated pages. Both sides are named,
         this one included — the standard asks for that — and x-default
         points at the piece's own, which is where a reader with no
         language preference should land. */
      altHreflang(record, twin, base, url).join('\n') || null,
      '',
      '    <meta property="og:type" content="article" />',
      '    <meta property="og:title" content="' + e(record.title) + '" />',
      shared ? '    <meta property="og:description" content="' + e(shared) + '" />' : null,
      '    <meta property="og:url" content="' + e(url) + '" />',
      /* Its own card, not the one generic image every page used to
         share — rendered alongside this file at publish time, same id. */
      '    <meta property="og:image" content="' + e(base + 'files/cards/' + record.id + '.jpg') + '" />',
      '    <meta name="twitter:card" content="summary_large_image" />',
      record.date ? '    <meta property="article:published_time" content="' + e(record.date) + '" />' : null,
      '',
      '    <link rel="icon" type="image/png" sizes="32x32" href="../files/images/logo-circle-32.png" />',
      '    <link rel="apple-touch-icon" href="../files/images/logo-circle-180.png" />',
      '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
      '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '    <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Gentium+Book+Plus:ital,wght@0,400;0,700;1,400;1,700&family=Noto+Nastaliq+Urdu:wght@400;500;600&display=swap" rel="stylesheet" />',
      '    <link rel="stylesheet" href="../styles.css" />',
      '    <script src="../theme.js"></script>',
      '    <script type="application/ld+json">' + jsonLd + '</scr' + 'ipt>',
      '  </head>',
      '',
      '  <body class="work-page">',
      pageHeader(),
      '',
      '    <main class="work-page-main">',
      /* Without dir="rtl" here, an Urdu or Arabic post still reads right
         to left sentence by sentence — every element under it sets its
         own dir — but anything that depends on inherited direction for
         layout, not text, does not: the tag row packed its pills from
         the left instead of the right, and Share/Print stayed in their
         English order and margin instead of mirroring, because the CSS
         rules for both key off `.work-hero[dir="rtl"]` and this was the
         one piece of markup buildWork already knew to write and this
         function did not. */
      '      <article class="work-hero"' + (rtl ? ' dir="rtl"' : '') + '>',
      /* The arrow points the way back, which on an RTL page is
         rightwards — same reasoning as buildWork's own back-link. */
      '        <a class="back-link" href="../index.html#' + e(categoryId) + '"><span aria-hidden="true">' +
        (rtl ? '→' : '←') + '</span> ' + e(categoryTitle) + '</a>',
      /* Same as work.js. site.kindMarkup gives the kind in the language
         the post reads in, and the script it comes out in decides the
         font, the direction and whether align-left is needed at all. */
      record.kind
        ? '        ' + site.kindMarkup(record, 'section-label' + (rtl ? '' : ' align-left'), 'p')
        : null,
      /* record-title, not just the script class — matches site.titleMarkup,
         which builds every other title on the site and is what lets an
         Urdu title take the heading face in styles.css. */
      '        <h1 class="record-title ' + scriptClass + '" lang="' + e(record.language || 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '">' + e(record.title) + '</h1>',
      /* The standfirst belongs with the title and nowhere else. Written
         as the first block of the writing it landed 82 to 95px lower,
         with the date and the cross-language link between it and the
         line it belongs to — and the workaround reached for instead was
         to append it to the *title* with a hyphen, which makes the title
         long enough to wrap and carries it into the share card, the
         library row and the browser tab, none of which want it.

         It takes the piece's own script rather than `scriptOf` of its
         words: a standfirst is the author's sentence about their own
         article, so it reads in the language the article is in even when
         it happens to quote a term in another. */
      record.subtitle
        ? '        <p class="record-subtitle ' + scriptClass + (rtl ? '' : ' align-left') +
          '" lang="' + e(record.language || 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '">' +
          e(record.subtitle) + '</p>'
        : null,
      /* formatDate always writes the month name in English, whatever the
         post's own language — under an RTL article this paragraph would
         otherwise inherit dir="rtl" with no strong character of its own
         to anchor it, and the bidi algorithm moves the leading day number
         to the end: "3 August 2026" renders as "August 2026 3". */
      pretty ? '        <p class="work-date" lang="en" dir="ltr">' + e(pretty) + '</p>' : null,
      /* The way across, written in the language it goes *to* — whoever
         wants it reads that language, so offering it in the one they are
         already reading helps nobody. This is not the "a kind is shown in
         the language the record reads in" case: a kind describes this
         piece, this describes the other one.

         Both posts live in posts/, so the href is the bare filename and
         needs no climbing out. `.urdu` brings its own size and
         `text-align: right`, so on an English page the Urdu line takes
         `align-left` beside it — the trap CLAUDE.md names, in one more
         place. One line, so no `own-edge`. */
      altLine(twin, rtl, 'post-alt'),
      /* Through the same helper the rest of the site uses, so a description
         written in Urdu comes out in Nastaliq here too. */
      /* No summary above the writing. On a work the description says what
         is inside the download; on a post the writing is already here, so
         printing a summary of it first only makes the reader read the
         same thing twice — which is exactly what happened when a
         description was lifted verbatim from the piece.

         The descriptions still do their work where a summary belongs: the
         card on the homepage, the meta description, the sharing tags and
         the structured data above. */
      '',
      /* `is-ruling` when the piece sits among the rulings: a fatwa quotes
         its evidence passage after passage, and is set for that. */
      '        <div class="post-body ' + scriptClass + (entry.category ? '' : ' is-ruling') + '" id="post-body" lang="' + e(record.language || 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '">',
      bodyToHtml(bodies[record.id], 10),
      '        </div>',
      '',
      entry.category ? null : fatwaAttestation(record, '        '),
      /* Through the same helper the rendered pages use, so a tag takes the
         script it is actually written in. This wrote every tag lang="ur"
         dir="rtl" whatever it held, which put an English one in Nastaliq
         running the wrong way — the bug common.js had already fixed for
         the pages it builds, still here in the one place that writes a
         file. */
      /* A ruling whose words are on the page still has its signed and
         sealed original, and that is a file. Same buttons a work's page
         has, by the same helper, with the paths climbed out of posts/. */
      (function () {
        if (!(record.files || []).length) return null;
        var forPage = Object.assign({}, record, {
          files: record.files.map(function (file) {
            var next = Object.assign({}, file);
            if (!site.isOffsite(file.url)) next.url = '../' + file.url;
            if (file.preview && !site.isOffsite(file.preview)) next.preview = '../' + file.preview;
            return next;
          })
        });
        var buttons = site.fileLinks(forPage, 'button');
        return buttons
          ? '        <div class="work-page-files post-files" id="work-page-files">' + buttons + '</div>'
          : null;
      })(),
      (record.tags || []).length ? '        ' + site.tagMarkup(record) : null,
      entry.category
        ? '        <p class="post-foot"><a class="text-link" href="../index.html#' + e(categoryId) + '">← All posts</a></p>'
        : '        <p class="post-foot"><a class="text-link" href="../fatawa/index.html">← All rulings</a></p>',
      '      </article>',
      '    </main>',
      '',
      '    <footer>',
      '      <span>© <span id="year"></span> ' + e(author) + '</span>',
      '      <a href="../index.html">All works</a>',
      '    </footer>',
      '',
      '    <script src="../content.js"></scr' + 'ipt>',
      '    <script src="../common.js"></scr' + 'ipt>',
      '  </body>',
      '</html>',
      ''
    ]
      .filter(function (line) { return line !== null; })
      .join('\n');
  }

  /* ---- An app's own page ----------------------------------------------

     An app is a record with an `app` block on it, and it gets a page of
     its own the way a post does — `page` names the file, and everything
     that already walks the library reaches it without being told: the
     sitemap line, the share card, the category pill, the search.

     It does not get the writing box, though, and that is the whole
     reason for a shape of its own. An app page is a link, a version, a
     list of what is new and the platforms it runs on. Written as prose
     it would be an essay about an app; written as fields it is an app
     page, and the next one is a form to fill in rather than a page to
     compose. */
  function isApp(entry) {
    return !!(entry && entry.record && entry.record.app);
  }

  /* The signature under a fatwa, built from its fields. Outside
     #post-body, so it is never read back into the writing: inside it,
     every opening would copy it into the body and every publish print it
     twice. The labels are the Arabic the signed papers carry, on a page
     in any language; each name and title takes the script it is written
     in, by lang and dir only (a class like `.urdu` brings a size and an
     alignment of its own). The meta line is in the language the ruling
     reads in. Nothing at all when nothing is filled in. */
  function fatwaAttestation(record, pad_) {
    var f = fatwaFields(record.fatwa);
    if (!f || (!f.writtenBy && !f.endorsedBy && !f.number && !f.dateHijri)) return null;
    var e = site.escapeHtml;
    function own(cls, text) {
      var lang = site.scriptOf(text, record.language === 'en' ? 'en' : 'ur') || 'en';
      return '<p class="' + cls + '" lang="' + lang + '" dir="' + site.direction(lang) + '">' + e(text) + '</p>';
    }
    /* The label takes the side its cell reads from, not its own: كتبه
       over an English name sits where the name starts. */
    function label(text) { return '<p class="fatwa-attest-label" lang="ar">' + text + '</p>'; }
    function cellOpen(name) {
      var lang = site.scriptOf(name, record.language === 'en' ? 'en' : 'ur') || 'en';
      return '<div class="fatwa-attest-cell" dir="' + site.direction(lang) + '">';
    }
    var cells = [];
    if (f.writtenBy) {
      cells.push(pad_ + '  ' + cellOpen(f.writtenBy.name) + label('كتبه') +
        own('fatwa-attest-name', f.writtenBy.name) +
        (f.writtenBy.title ? own('fatwa-attest-title', f.writtenBy.title) : '') +
        (f.writtenBy.institution ? own('fatwa-attest-title', f.writtenBy.institution) : '') + '</div>');
    }
    if (f.endorsedBy) {
      cells.push(pad_ + '  ' + cellOpen(f.endorsedBy[0].name) + label('الجواب صحيح') +
        f.endorsedBy.map(function (one) {
          return own('fatwa-attest-name', one.name) + (one.title ? own('fatwa-attest-title', one.title) : '');
        }).join('') + '</div>');
    }
    var meta = [];
    var lang = record.language === 'ar' ? 'ar' : record.language === 'ur' ? 'ur' : 'en';
    if (f.number) {
      meta.push({ ur: 'فتویٰ نمبر: ', ar: 'رقم الفتوى: ', en: 'Fatwa no. ' }[lang] +
        '<span dir="ltr">' + e(f.number) + '</span>');
    }
    if (f.dateHijri) {
      var dl = site.scriptOf(f.dateHijri, 'ar') || 'en';
      meta.push('<span lang="' + dl + '" dir="' + site.direction(dl) + '">' + e(f.dateHijri) + '</span>');
    }
    if (meta.length) {
      cells.push(pad_ + '  <p class="fatwa-attest-meta" lang="' + lang + '" dir="' + site.direction(lang) + '">' +
        meta.join(' · ') + '</p>');
    }
    var aria = { ur: 'دستخط', ar: 'التوقيع', en: 'Signed' }[lang];
    return [pad_ + '<section class="fatwa-attest" aria-label="' + aria + '" dir="' + site.direction(lang) + '">']
      .concat(cells, [pad_ + '</section>']).join('\n');
  }

  /* Who stands behind the app: the body presenting it, the person who
     built it, and — the one that matters most on a page about zakāt —
     the muftis who checked it. A calculator nobody has attested is a
     different thing from one two of them have, and the page should say
     which it is rather than leave a reader to wonder.

     All of it is Urdu, so the labels are set in Urdu too. `.bio-facts dt`
     had to learn this already: نام and کنیت were being set in the Latin
     UI face at 12px with 0.08em of tracking, which pulls joined letters
     apart. Same shape, same fix. */
  function appCredits(app, pad_) {
    var e = site.escapeHtml;
    var attested = (app.verifiedBy || []).filter(function (one) { return one && one.name; });
    if (!app.presentedBy && !app.preparedBy && !attested.length) return null;

    var rows = [];
    if (app.presentedBy) {
      rows.push(pad_ + '  <div><dt>پیشکش</dt><dd>' + e(app.presentedBy) + '</dd></div>');
    }
    if (app.preparedBy) {
      rows.push(pad_ + '  <div><dt>تیار کردہ</dt><dd>' + e(app.preparedBy) + '</dd></div>');
    }
    if (attested.length) {
      rows.push(pad_ + '  <div class="app-attest"><dt>تصدیق</dt><dd>' +
        attested.map(function (one) {
          return '<p class="app-attest-name">' + e(one.name) + '</p>' +
            (one.title ? '<p class="app-attest-title">' + e(one.title) + '</p>' : '');
        }).join('') +
        '</dd></div>');
    }
    return [pad_ + '<dl class="app-credits urdu" lang="ur" dir="rtl">']
      .concat(rows, [pad_ + '</dl>']).join('\n');
  }

  function buildApp(record, entry) {
    var e = site.escapeHtml;
    var app = record.app || {};
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var url = base + record.page;
    var author = (model.site && model.site.name) || '';
    var rtl = record.language === 'ur' || record.language === 'ar';
    var scriptClass = record.language === 'ur' ? 'urdu' : record.language === 'ar' ? 'arabic' : 'latin';
    /* Same rule as buildPost and shareCaption: the sentence shown to a
       reader follows the piece, not the site. */
    var shared = rtl
      ? record.descriptionUr || record.description
      : record.description || record.descriptionUr;
    var categoryTitle = entry.category ? entry.category.title : 'Apps';
    var categoryId = entry.category ? entry.category.id : 'apps';
    var pretty = site.formatDate(record.date);

    /* SoftwareApplication rather than BlogPosting: it is not an article,
       and saying so is what lets a search engine show it as a thing you
       can open rather than something to read. */
    var jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: record.title,
      inLanguage: record.language || 'en',
      description: record.description || undefined,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: (app.platforms || []).join(', ') || undefined,
      softwareVersion: app.version || undefined,
      datePublished: record.date || undefined,
      url: app.url || url,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' },
      author: {
        '@type': 'Person',
        name: author,
        alternateName: (model.site && model.site.nameUr) || undefined,
        url: base
      }
    });

    /* A line of the app's own copy, in whichever script it was written
       in — the same question langAttrs asks of a homepage line. */
    function line(text, className, tag) {
      if (!text) return null;
      var element = tag || 'p';
      var script = scriptOf(String(text), 'ur');
      var cls = [className, script === 'ur' ? 'urdu' : script === 'ar' ? 'arabic' : '']
        .filter(Boolean).join(' ');
      return '<' + element + (cls ? ' class="' + cls + '"' : '') +
        langAttrs(text) + '>' + e(text) + '</' + element + '>';
    }

    var whatsNew = (app.whatsNew || []).filter(Boolean);
    var platforms = (app.platforms || []).filter(Boolean);

    return [
      '<!doctype html>',
      '<html lang="' + e(record.language || 'en') + '">',
      '  <head>',
      '    <meta charset="UTF-8" />',
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '    <meta http-equiv="Content-Security-Policy" content="' + CSP + '" />',
      '    <title>' + e(record.title) + ' — ' + e(author) + '</title>',
      record.description ? '    <meta name="description" content="' + e(record.description) + '" />' : null,
      '    <meta name="author" content="' + e(author) + '" />',
      '    <link rel="canonical" href="' + e(url) + '" />',
      '',
      '    <meta property="og:type" content="website" />',
      '    <meta property="og:title" content="' + e(record.title) + '" />',
      shared ? '    <meta property="og:description" content="' + e(shared) + '" />' : null,
      '    <meta property="og:url" content="' + e(url) + '" />',
      '    <meta property="og:image" content="' + e(base + 'files/cards/' + record.id + '.jpg') + '" />',
      '    <meta name="twitter:card" content="summary_large_image" />',
      '',
      '    <link rel="icon" type="image/png" sizes="32x32" href="../files/images/logo-circle-32.png" />',
      '    <link rel="apple-touch-icon" href="../files/images/logo-circle-180.png" />',
      '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
      '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '    <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Gentium+Book+Plus:ital,wght@0,400;0,700;1,400;1,700&family=Noto+Nastaliq+Urdu:wght@400;500;600&display=swap" rel="stylesheet" />',
      '    <link rel="stylesheet" href="../styles.css" />',
      '    <script src="../theme.js"></script>',
      '    <script type="application/ld+json">' + jsonLd + '</scr' + 'ipt>',
      '  </head>',
      '',
      '  <body class="work-page">',
      pageHeader(),
      '',
      '    <main class="work-page-main">',
      '      <article class="work-hero app-page"' + (rtl ? ' dir="rtl"' : '') + '>',
      '        <a class="back-link" href="../index.html#' + e(categoryId) + '"><span aria-hidden="true">' +
        (rtl ? '→' : '←') + '</span> ' + e(categoryTitle) + '</a>',
      record.kind
        ? '        ' + site.kindMarkup(record, 'section-label' + (rtl ? '' : ' align-left'), 'p')
        : null,
      '        <h1 class="record-title ' + scriptClass + '" lang="' + e(record.language || 'en') +
        '" dir="' + (rtl ? 'rtl' : 'ltr') + '">' + e(record.title) + '</h1>',
      /* The app's own name in Urdu, under the one in English. Not a
         translation of the title but the name it actually carries, so it
         takes .record-title like every other title the site renders —
         which is what gives it Aslam rather than the body Nastaliq. */
      app.nameUr
        ? '        <p class="app-name-ur record-title urdu' + (rtl ? '' : ' align-left') +
          '" lang="ur" dir="rtl">' + e(app.nameUr) + '</p>'
        : null,
      /* The title, the words under it and the button are one block. They
         were three things at 34px apart, so the button read as the start
         of the next thing rather than the end of this one — and it is
         the only thing on the page that matters. */
      app.tagline ? '        ' + line(app.tagline, 'app-tagline') : null,
      /* align-left on an LTR page, for the reason written into CLAUDE.md:
         `.urdu` sets text-align right, so an Urdu line inside a
         left-reading column sits at the far edge of its own box —
         which here is mid-page, away from the English line above it. */
      app.taglineUr
        ? '        ' + line(app.taglineUr, 'app-tagline' + (rtl ? '' : ' align-left own-edge'))
        : null,
      /* An app is opened, not downloaded, so it is a button and not a
         file row — and it is somewhere else, so it opens in its own tab
         and says so with the drawing every offsite link here uses. */
      app.url
        ? '        <p class="app-open"><a class="button button-dark" href="' + e(app.url) + '"' +
          (site.isOffsite(app.url) ? ' target="_blank" rel="noopener"' : '') + '>Open the app ' +
          site.icon('open', 'icon-inline') + '</a></p>'
        : '        <p class="availability-note">Not published here yet.</p>',
      /* Under the button, not above it: it is the sentence you read on
         the way to pressing it, and it has nothing to say to a reader
         who has already decided. */
      app.cta && app.url
        ? '        ' + line(app.cta, 'app-cta' + (rtl ? '' : ' align-left own-edge'))
        : null,
      '',
      (app.version || platforms.length)
        ? [
            '        <dl class="app-facts">',
            app.version
              ? '          <div><dt>Version</dt><dd>' + e(app.version) + '</dd></div>'
              : null,
            platforms.length
              ? '          <div><dt>Runs on</dt><dd>' + e(platforms.join(' · ')) + '</dd></div>'
              : null,
            pretty ? '          <div><dt>Published</dt><dd>' + e(pretty) + '</dd></div>' : null,
            /* Who built it used to be a fourth cell here. It is تیار کردہ
               in the credits below now, in the author's own name for
               himself, and saying it twice on one page said it once too
               often — so this cell is only for an app whose credits do
               not carry it. */
            app.preparedBy ? null : '          <div><dt>Built by</dt><dd>' + e(author) + '</dd></div>',
            '        </dl>'
          ].filter(function (x) { return x !== null; }).join('\n')
        : null,
      '',
      whatsNew.length
        ? [
            '        <section class="app-new">',
            '          <h2 class="app-heading">What’s new' +
              (app.version ? ' in version ' + e(app.version) : '') + '</h2>',
            '          <ul>',
            whatsNew.map(function (item) {
              return '            ' + line(item, '', 'li');
            }).join('\n'),
            '          </ul>',
            '        </section>'
          ].join('\n')
        : null,
      '',
      /* The descriptions, under the app rather than over it: a reader
         came here to open the thing, and the prose is what they read if
         they want to know more first. Both, the record's own language
         leading, through the same helper the library uses. */
      (record.description || record.descriptionUr)
        ? '        <div class="app-about">\n' +
          (rtl
            ? [record.descriptionUr, record.description]
            : [record.description, record.descriptionUr])
            .filter(Boolean)
            .map(function (text) {
              /* Per string, not per record: `.own-edge` is scoped to
                 `.urdu`/`.arabic`, so on the English half of a pair it
                 is a class with no rule behind it. */
              var lang = text === record.descriptionUr ? 'ur' : record.language;
              var edge = rtl ? '' : (site.direction(lang) === 'rtl' ? 'align-left own-edge' : 'align-left');
              return '          ' + site.proseMarkup(text, edge, lang);
            })
            .join('\n') +
          '\n        </div>'
        : null,
      '',
      appCredits(app, pad(8)),
      '',
      (record.tags || []).length ? '        ' + site.tagMarkup(record) : null,
      '        <p class="post-foot"><a class="text-link" href="../index.html#' + e(categoryId) + '">← All apps</a></p>',
      '      </article>',
      '    </main>',
      '',
      '    <footer>',
      '      <span>© <span id="year"></span> ' + e(author) + '</span>',
      '      <a href="../index.html">All works</a>',
      '    </footer>',
      '',
      '    <script src="../content.js"></scr' + 'ipt>',
      '    <script src="../common.js"></scr' + 'ipt>',
      '  </body>',
      '</html>',
      ''
    ]
      .filter(function (part) { return part !== null; })
      .join('\n');
  }

  /* ---- The card every link shares --------------------------------

     One static share-card.png used to stand in for every work, post and
     fatwa — whichever link a reader followed, the same picture came
     with it. Drawn instead, per record, at publish time: a canvas, not
     a template file, because it has to run in whatever browser is
     doing the publishing and nowhere else — there is no server here to
     render an image on request. */

  var CARD_W = 1200, CARD_H = 630;
  /* How full a line has to be before it is worth justifying, and the bar
     the title's size is chosen to clear. Measured, not picked: `شیئرز کی
     شرعی` fills 59% at the size that merely fits and looked wrong
     stretched; at the size below it fills about 95% and looks right. */
  var CARD_FILL = 0.72;
  /* How far one word space may be stretched before the line reads as a
     hole rather than as justified type. Fill alone does not bound it:
     `Technology Shapes People` put **two** words on its first line at
     81% fill, cleared CARD_FILL comfortably, and handed the whole 19%
     remainder to the single gap between them — **7.5 times a normal
     space**, a bar of empty card with a word at each end.

     Measured across every English card: the three that read well sit at
     2.7, 2.8, 2.9 and 3.2; the broken one at 7.5. Four separates them
     with room on both sides and moves none of the three. It is the
     stretch *per gap* that matters, not the slack on the line — a line
     of seven words can absorb what a line of two cannot. */
  var CARD_STRETCH = 2;

  /* The card is set in the site's own faces, not in whichever family
     happened to be nearest. A record's title takes Aslam — the same bold
     Naskh `.record-title.urdu` uses — and the kind label above it takes
     Mehr, the same Nastaliq `.work-kind` uses. Before this the card drew
     both in Noto Nastaliq Urdu, which is neither, so a card looked like
     nothing on the page it linked to.

     Aslam earns the title role twice over here. It is what the site
     already uses, and it is Naskh: its counters stay open when a phone
     shrinks this card to about a fifth of its size, where Nastaliq's
     hairlines close up and the word turns into a smudge. */
  /* The English title is Gentium Book Plus with the ayn patch behind it,
     the same pair the pages are set in — and the card is the one place
     the pair genuinely has to be named, because a canvas has no CSS
     stack to fall through. `Sharīʿah` on this card drew its ayn from
     whatever serif the browser drawing it happened to have; the card for
     the vegetarianism fatwa shipped that way. */
  function cardTitleFont(language, px) {
    if (language === 'ur') return '400 ' + px + 'px "Aslam"';
    if (language === 'ar') return '700 ' + px + 'px "Amiri"';
    return '600 ' + px + 'px "Gentium Book Plus", "Ayn and hamza"';
  }

  /* The kind label, and the byline under it. Arabic script whatever the
     record's own language is — `مضمون` sits above an English title as
     readily as an Urdu one — so this reads the text, not the record. */
  /* Its own copy without the /g — ARABIC_SCRIPT above carries the flag,
     and a global regex remembers where it stopped, so .test() on one
     answers differently every other call. */
  var CARD_ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

  function cardLabelFont(text, px) {
    return CARD_ARABIC.test(String(text || ''))
      ? '500 ' + px + 'px "Mehr"'
      /* The patch behind it for the same reason the byline carries it.
         No kind in KIND_IN_ENGLISH holds a mark today; one added later
         would be drawn by the device's own sans and baked into the PNG
         before anybody saw it. */
      : '700 ' + px + 'px "DM Sans", "Latin marks sans"';
  }

  /* Aslam draws a space one pixel wide — the trap styles.css names as
     --space-urdu-heading. A canvas has no stylesheet to inherit that
     from, and `ctx.wordSpacing` is not in every browser the editor gets
     opened in, so the words are placed one at a time instead. Letters
     never join across a space in either script, so nothing is reshaped
     by drawing them separately.

     Returns the width, so the wrap below can measure a line the same way
     it will later be drawn rather than trusting the two to agree. */
  function spacedWidth(ctx, text, gap) {
    /* No gap asked for means the face has a usable space of its own —
       Gentium, Amiri, DM Sans all do. Measure the line whole, or the
       word-by-word path below would drop the space rather than widen it,
       and an English title came out as TheBooksThatAren'tComingBack. */
    if (!gap) return ctx.measureText(text).width;
    var words = String(text || '').split(' ').filter(Boolean);
    var total = 0;
    words.forEach(function (word) { total += ctx.measureText(word).width; });
    return total + gap * Math.max(0, words.length - 1);
  }

  function fillSpaced(ctx, text, x, y, gap, rtl) {
    if (!gap) { ctx.fillText(text, x, y); return; }
    var words = String(text || '').split(' ').filter(Boolean);
    var cursor = x;
    words.forEach(function (word) {
      ctx.fillText(word, cursor, y);
      var step = ctx.measureText(word).width + gap;
      cursor += rtl ? -step : step;
    });
  }

  /* admin.html already loads all four families for the editor's own
     text; this only has to wait for the weights the card itself uses
     to finish downloading before drawing with them, or the canvas
     bakes in whatever fallback font was current at the time — a system
     serif standing in for Nastaliq is wrong in a way a page's CSS
     recovering from the same race never lets a reader see. */
  function ensureCardFonts() {
    return Promise.all([
      document.fonts.load('600 100px "Gentium Book Plus"'),
      /* The two marks Gentium has no glyph for. Self-hosted beside Aslam
         and Mehr, and named here for the same reason they are: a canvas
         draws with whatever is loaded at the moment it draws, and an
         unloaded face is silently a fallback.

         The second argument is not decoration and these two calls were
         wrong without it. `document.fonts.load` only fetches the faces
         that the text it is given actually needs, and the text it
         assumes when you leave it out is "BESbswy" — which holds no
         codepoint inside this font's `unicode-range`, so the face was
         never fetched and every card was drawn with it missing. It went
         unnoticed because `document.fonts.check` answered true, which
         this file already records as something it does for a family that
         was never loaded. Ask for the marks the font is actually for. */
      document.fonts.load('400 100px "Ayn and hamza"', 'ʿʾ'),
      document.fonts.load('700 100px "Ayn and hamza"', 'ʿʾ'),
      /* Same again for the chrome's patch, which the byline draws with:
         none of "BESbswy" is in U+1E00-1E9F either. */
      document.fonts.load('700 34px "Latin marks sans"', 'ḥṬṣʿ'),
      /* Aslam and Mehr are self-hosted, declared by the @font-face rules
         in styles.css, which admin.html loads — so naming them here is
         enough wherever the editor is opened. The Worker proxies every
         path through to the public site, so files/fonts/ resolves from
         admin.tahirqadri.com.pk as readily as from the site itself. */
      document.fonts.load('400 100px "Aslam"'),
      document.fonts.load('500 34px "Mehr"'),
      /* Amiri needs its text for the same reason the two patches above
         do, and this one had the furthest to fall. It comes from Google,
         which serves it cut into subsets by `unicode-range`, so asking
         for it with the assumed "BESbswy" fetches its **latin** file and
         nothing else — and then every Arabic title on a card is drawn
         with Amiri reported as loaded and no Arabic glyph in it. The
         three Arabic works came out in the browser's own Arabic face,
         bold and geometric where Amiri is a fine traditional Naskh, and
         it was visible only by putting the old card beside the new one.

         Aslam and Mehr directly above need no text: they are self-hosted
         as one file each, with no unicode-range to split them, so any
         load at all fetches the whole face. The difference is the
         subsetting, not the script. */
      document.fonts.load('700 100px "Amiri"', 'سعى الإفهام'),
      document.fonts.load('400 34px "Amiri"', 'سعى الإفهام'),
      document.fonts.load('700 25px "DM Sans"'),
      document.fonts.load('700 34px "DM Sans"')
    ]).then(function () { return document.fonts.ready; });
  }

  /* The author's seal, the mark the rest of the site already carries. A
     shape survives being shrunk to a thumbnail where four pixels of type
     does not, which is the whole reason it is on the card.

     Resolves to null rather than rejecting: a card without the seal is a
     card, and a publish must not fail over a decoration. */
  function loadSeal() {
    return new Promise(function (resolve) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { resolve(null); };
      image.src = 'files/images/logo-circle-512.png';
    });
  }

  /* Greedy wrap, word by word. A space still separates words in Urdu
     and Arabic even though the letters within one join right to left,
     so this needs no script-specific case — only the side the finished
     lines are drawn from does. */
  function wrapLines(ctx, text, maxWidth, maxLines, gap) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [];
    var line = '';
    words.forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (line && spacedWidth(ctx, next, gap) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/[,;:—-]+$/, '').trim() + '…';
    }
    return lines;
  }

  /* Everything on this card is sized for the one place it is actually
     looked at. WhatsApp draws a preview at the width of the bubble —
     about 265px on a phone, so roughly a fifth of the 1200 drawn here.
     At the sizes this used to use, the title landed at 13.7px against
     the 19px floor the site's own CSS keeps for Urdu, and the kind
     label at 2.9px, the byline at 6 and the address at 4.4 — three
     lines of type that could not be read at all, over a card that was
     four fifths empty with a 236px hole through the middle of it.
     Measured off the shipped JPG, not guessed at. */
  function drawCard(ctx, record, categoryTitle, seal) {
    var rtl = record.language === 'ur' || record.language === 'ar';
    var margin = 84;
    var x = rtl ? CARD_W - margin : margin;
    var away = rtl ? margin : CARD_W - margin;

    var gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    gradient.addColorStop(0, '#102f27');
    gradient.addColorStop(0.68, '#17483c');
    gradient.addColorStop(1, '#1c5346');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    /* The seal, low and on the side the words do not use. It replaces the
       faint ring this drew before, which at thumbnail size was not a ring
       — it was a smudge in the gradient. */
    if (seal) {
      var sealSize = 178;
      ctx.save();
      ctx.globalAlpha = 0.11;
      ctx.drawImage(seal, rtl ? margin - 24 : CARD_W - margin - sealSize + 24,
        CARD_H - 268, sealSize, sealSize);
      ctx.restore();
    }

    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.strokeStyle = '#b8863a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 84);
    ctx.lineTo(rtl ? x - 58 : x + 58, 84);
    ctx.stroke();

    /* The kind, in Nastaliq. It used to be handed to DM Sans, which holds
       no Arabic at all, so the browser drew it in whatever it happened to
       substitute — the same fault the arrows on the site once had. */
    var eyebrow = site.recordKind(record) || categoryTitle || 'Scholarly Works and Research';
    ctx.fillStyle = '#e8c882';
    ctx.font = cardLabelFont(eyebrow, 34);
    ctx.fillText(eyebrow, x, 140);

    /* Take the largest size the title actually fits at, rather than
       guessing from how many characters it has — a character count says
       nothing useful across three scripts, and it was picking a size that
       then had to be ellipsized or that ran up into the eyebrow. Measure
       at each step down and stop at the first that fits the band in three
       lines or fewer. */
    var TOP = 206, BOTTOM = 462;
    var maxWidth = CARD_W - margin * 2 - 120;
    var sizes = [106, 92, 80, 70, 62];
    var titlePx, titleGap, lines, lead, i;
    for (i = 0; i < sizes.length; i += 1) {
      titlePx = sizes[i];
      titleGap = record.language === 'ur' ? titlePx * 0.22 : 0;
      ctx.font = cardTitleFont(record.language, titlePx);
      lines = wrapLines(ctx, record.title, maxWidth, 99, titleGap);
      lead = titlePx * (record.language === 'ur' ? 1.28 : 1.16);
      if (lines.length <= 3 && (lines.length - 1) * lead + titlePx <= BOTTOM - TOP) break;
    }
    /* Then step down until the lines are actually full. The largest size
       that merely *fits* is not the same as the size that reads well: at
       106px `شیئرز کی شرعی` fills 59% of the measure, because the next
       word `اسکریننگ` is long and will not go, and `اسبابِ سبعہ کی` fills
       70% for the same reason. Justifying either at that size opens holes
       far worse than the short line — so the fix is the size, the way it
       was for the in-prose headings. A line comes up short because the
       type is too big for the measure, not because the break is in the
       wrong place.

       The test is every line but the last: each must fill CARD_FILL on its
       own, before any justification. A title that comes back on one line
       passes with nothing to check, which is how `اسبابِ سبعہ کی تفصیل`
       lands on one line at 92px. `شیئرز…` needs 80px, where its first line
       takes four words instead of three.

       Type this small was once the fault this card had — 80px arrives as
       17.6px in a WhatsApp bubble, under the 19px the rest of the site
       keeps for Urdu. That is a deliberate trade, made after seeing the
       three drawn side by side: a full line at 17.6px reads better here
       than a 59% line at 23.3px. If it ever looks too small, this loop is
       what to bound — not the justification below it. */
    var best = null;
    for (var j = i; j < sizes.length; j += 1) {
      var px = sizes[j];
      var gap = record.language === 'ur' ? px * 0.22 : 0;
      ctx.font = cardTitleFont(record.language, px);
      var tryLines = wrapLines(ctx, record.title, maxWidth, 99, gap);
      var full = true;
      var stretch = 0;
      tryLines.forEach(function (line, n) {
        if (n === tryLines.length - 1) return;
        var words = String(line).split(' ').filter(Boolean);
        var ink = 0;
        words.forEach(function (word) { ink += ctx.measureText(word).width; });
        if (ink < maxWidth * CARD_FILL) full = false;
        /* The hole test beside the fill test. The space to measure against
           is the one the line will actually be set with: for Urdu that is
           `gap`, since Aslam's own space is a single pixel and fillSpaced
           puts `--space-urdu-heading` back by hand. */
        if (words.length > 1) {
          var space = gap || ctx.measureText(' ').width;
          var each = space > 0 ? (maxWidth - ink) / (words.length - 1) / space : 0;
          if (each > stretch) stretch = each;
          if (each > CARD_STRETCH) full = false;
        }
      });
      var here = { px: px, gap: gap, lines: tryLines, stretch: stretch,
                   lead: px * (record.language === 'ur' ? 1.28 : 1.16) };
      if (full) { best = here; break; }
      /* Nothing has passed yet, so remember the least bad. Keeping the
         *largest* fitting size instead was the old fallback and it is
         what made this test dangerous to tighten: a stricter bar meant
         more titles fell through to it, and the largest size is the one
         that opens the widest holes. `ھیلو وین کا تہوار اور مسلمان` sat
         on one line until the bar was added, then jumped to two stretched
         ones — not because the bar was wrong but because failing it threw
         the title back to the top of the ladder.

         Strictly better: the first size to pass outright still wins, and
         a title that passes nowhere now takes the size whose worst gap is
         smallest rather than the size that merely fits first. */
      if (!best || stretch < best.stretch) best = here;
    }
    if (best) {
      titlePx = best.px; titleGap = best.gap; lines = best.lines; lead = best.lead;
    }
    /* Nothing fitted even at the smallest step: take that step and let
       wrapLines cut it, which is the one case an ellipsis is right. */
    if (i === sizes.length) {
      titlePx = sizes[sizes.length - 1];
      titleGap = record.language === 'ur' ? titlePx * 0.22 : 0;
      ctx.font = cardTitleFont(record.language, titlePx);
      lines = wrapLines(ctx, record.title, maxWidth, 3, titleGap);
      lead = titlePx * (record.language === 'ur' ? 1.28 : 1.16);
    }

    ctx.fillStyle = '#faf8f2';
    /* Centred in the band between the eyebrow and the footer rule, so a
       one-line title no longer leaves a third of the card empty under it
       and the block sits where the eye lands rather than up in a corner. */
    var middle = (TOP + BOTTOM) / 2;
    var startY = middle - ((lines.length - 1) * lead) / 2 + titlePx * 0.3;
    /* Justified, the way the prose on a work's own page is set. A canvas
       has no text-align, so the leftover width has to be handed out by
       hand: every line but the last takes the gap that makes it exactly
       maxWidth, and the last stays as it is, which is what leaves the
       tail of a title short and is correct.

       A one-word line cannot be justified — there is nowhere to put the
       space — and an Arabic or English title arrives here with titleGap
       at 0, because Amiri and Gentium have a usable space of their own
       and fillSpaced draws those lines whole. A justified line has to
       take the word-by-word path whatever the script, since the gap
       computed here replaces the natural space rather than widening it. */
    lines.forEach(function (line, n) {
      var gap = titleGap;
      var words = String(line).split(' ').filter(Boolean);
      if (n < lines.length - 1 && words.length > 1) {
        var ink = 0;
        words.forEach(function (word) { ink += ctx.measureText(word).width; });
        var spread = (maxWidth - ink) / (words.length - 1);
        /* The same bar the size step uses, and deliberately the same
           number: that step picks a size where every line but the last
           clears CARD_FILL, so this one fires on the size it chose. It is
           still checked here, because a title that never clears the bar at
           any size keeps its largest size and must not then be stretched
           into holes. */
        var space = titleGap || ctx.measureText(' ').width;
        if (spread > 0 && ink >= maxWidth * CARD_FILL &&
            !(space > 0 && spread > space * CARD_STRETCH)) gap = spread;
      }
      fillSpaced(ctx, line, x, startY + n * lead, gap, rtl);
    });

    ctx.strokeStyle = 'rgba(232, 200, 130, 0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin, CARD_H - 112);
    ctx.lineTo(CARD_W - margin, CARD_H - 112);
    ctx.stroke();

    /* One line, not two, and each half on its own edge. Two stacked lines
       of small type came out as one grey band at the size this is seen. */
    var byline = rtl
      ? (model.site && model.site.nameUr) || (model.site && model.site.name) || ''
      : (model.site && model.site.name) || '';
    ctx.fillStyle = '#faf8f2';
    /* Aslam for the name in Arabic script, whichever script the record
       itself is in — it is Naskh, and at the size a phone shrinks this to
       Naskh still has its counters where Nastaliq has closed up. The
       label face is right for the one word above the title; it is not
       right for a whole name along the foot. */
    if (CARD_ARABIC.test(byline)) {
      ctx.font = cardTitleFont('ur', 36);
      fillSpaced(ctx, byline, x, CARD_H - 52, 36 * 0.22, rtl);
    } else {
      /* The patch behind DM Sans, exactly as --font-ui names it: this
         byline is the author's name, and DM Sans has no ḥ, Ṭ or ʿ. A
         canvas bakes in what it draws, so a fallback here is permanent
         in the PNG — unlike a page, which a later stylesheet fixes. */
      ctx.font = '700 34px "DM Sans", "Latin marks sans"';
      ctx.fillText(byline, x, CARD_H - 52);
    }

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = rtl ? 'left' : 'right';
    ctx.fillStyle = 'rgba(250, 248, 242, 0.62)';
    ctx.font = '700 25px "DM Sans"';
    ctx.fillText('tahirqadri.com.pk', away, CARD_H - 56);
    ctx.restore();
  }

  /* base64 text, not raw bytes — the same shape every other file in the
     commit already has, so both publish paths (a token straight to
     GitHub, or the Worker behind admin.tahirqadri.com.pk) send this one
     JSON-serializable thing rather than two different ones. */
  function cardBlob(record, categoryTitle, seal) {
    var canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    drawCard(canvas.getContext('2d'), record, categoryTitle, seal);
    /* JPEG, not PNG — the card is a gradient and a few lines of type,
       nothing PNG's lossless compression suits, and the difference is
       an order of magnitude smaller for a picture nobody zooms into. */
    return new Promise(function (resolve, reject) {
      /* Throws rather than returns when the canvas has drawn a picture it
         may not read back, which is what happens to the seal when the
         editor is opened from the file system instead of over http. */
      try {
        canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('no blob')); },
          'image/jpeg', 0.88);
      } catch (error) {
        reject(error);
      }
    });
  }

  function renderCardBase64(record, categoryTitle) {
    return Promise.all([ensureCardFonts(), loadSeal()]).then(function (ready) {
      return cardBlob(record, categoryTitle, ready[1]).catch(function () {
        /* A card without the seal is still a card. A publish that fails
           over a decoration is not. */
        return cardBlob(record, categoryTitle, null);
      });
    }).then(function (blob) {
      return blob.arrayBuffer();
    }).then(function (buffer) {
      return bytesToBase64(new Uint8Array(buffer));
    });
  }

  /* One card per record with a page of its own — same set filesToCommit
     and the export dialog already write an HTML page for. */
  function cardTargets() {
    var out = [];
    allRecords().forEach(function (entry) {
      var post = isPost(entry);
      if (post && (!entry.record.page || bodies[entry.record.id] === undefined)) return;
      var categoryTitle = entry.category
        ? entry.category.title
        : 'Islamic rulings';
      out.push({ record: entry.record, categoryTitle: categoryTitle, entry: entry });
    });
    return out;
  }

  function buildCardFiles(onlyChanged) {
    var targets = cardTargets().filter(function (target) {
      return !onlyChanged || recordChanged(target.entry);
    });
    return Promise.all(
      targets.map(function (target) {
        return renderCardBase64(target.record, target.categoryTitle).then(function (base64) {
          return { path: 'files/cards/' + target.record.id + '.jpg', text: base64, binary: true };
        });
      })
    );
  }

  /* A work or a fatwa's own page, works/<id>.html — the same reasoning as
     buildPost above: a crawler reads whatever is in the file, and nothing
     that runs after the page loads. This used to be work.js's job, filled
     in after work.html had already reached the browser, which is exactly
     what a link-preview bot never sticks around for — WhatsApp, Facebook,
     Telegram all read the raw file and nothing else. That is why every
     one of these looked identical when shared: the raw file was always
     the same generic template, whichever work the link named.

     What follows renders the same hero work.js used to build client-side
     — same helpers, same markup — but into a file instead of the DOM. */
  function buildWork(record, entry) {
    var e = site.escapeHtml;
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var author = (model.site && model.site.name) || '';
    var authorUr = (model.site && model.site.nameUr) || undefined;

    /* A ruling carries no category of its own in this model — eachRecord
       passes null for one, same as buildPost does for a post. The site's
       own rendering (common.js, allRecords) fills in the same two
       constants for a ruling; matched here so the page this generates
       reads exactly like the one the live site already shows. */
    var isRuling = !entry.category;
    var categoryTitle = entry.category ? entry.category.title : 'Islamic rulings';
    var categoryId = entry.category ? entry.category.id : 'rulings';
    /* site.recordKind carries the fatwa default now, and gives it in the
       language the record reads in — an English ruling said فتویٰ. */
    var kind = site.recordKind(record);

    var path = 'works/' + record.id + '.html';
    var url = base + path;
    var rtl = record.language === 'ur' || record.language === 'ar';
    /* The same ruling in the other language, if there is one. A fatwa is
       a translation pair as readily as a post is — the vegetarianism
       ruling is an English page and an Urdu one — which is what `alsoIn`
       had always been able to express and `twinOf` would not resolve. */
    var twin = record.alsoIn ? relatedOf(record.alsoIn) : null;
    /* The sentence a crawler shows under the title, and the one WhatsApp
       prints beside the card. It follows the piece the same way
       site.shareCaption already does — an Urdu article had an English
       line under its Urdu title, because this only ever read
       record.description. */
    var shared = rtl
      ? record.descriptionUr || record.description
      : record.description || record.descriptionUr;
    var scriptClass = record.language === 'ur' ? 'urdu' : record.language === 'ar' ? 'arabic' : 'latin';
    var pretty = site.formatDate(record.date);
    var backHref = isRuling ? '../index.html#rulings' : '../index.html#' + categoryId;

    /* The work's own language first, then the other — same order the
       live page uses. */
    var prose = (rtl
      ? [[record.descriptionUr, 'ur'], [record.description, record.language]]
      : [[record.description, record.language], [record.descriptionUr, 'ur']])
      .filter(function (pair) { return pair[0]; })
      /* No alignment class here, deliberately. A work's page already
         solves this a better way than the homepage row does: section 11
         of styles.css shrinks the description in the other script to
         `fit-content` and pushes the box to the page's reading edge, so
         the box ends where the rest of the page ends while the words
         inside it still start where their own script starts. Forcing
         both to one edge would set a long run of English flush right,
         which is harder to read than it is tidy. */
      .map(function (pair) { return site.proseMarkup(pair[0], 'work-page-description', pair[1]); })
      .join('');

    /* A file path in content.js — "files/booklets-authored/x.pdf" — is
       right from the site root, which is where work.html always lived.
       This page lives one folder down, in works/, so the same path now
       has to climb back out with a "../" or it resolves to
       works/files/…, which does not exist. An address that already has
       a scheme — a Google Drive link — is left exactly alone; only a
       path relative to this site is adjusted. Structured data below
       still reads the untouched record: site.absoluteUrl builds a full
       address there regardless of which page is announcing it. */
    var forPage = record;
    if (record.files && record.files.length) {
      forPage = Object.assign({}, record, {
        files: record.files.map(function (file) {
          var next = Object.assign({}, file);
          if (!site.isOffsite(file.url)) next.url = '../' + file.url;
          if (file.preview && !site.isOffsite(file.preview)) next.preview = '../' + file.preview;
          return next;
        })
      });
    }
    var files = site.fileLinks(forPage, 'button');
    /* The gallery takes the mount point when there are no buttons to
       carry it — see imageGallery. */
    var gallery = site.imageGallery(forPage, files ? '' : 'work-page-files');
    /* "Not published here yet" is about having nothing, not about having
       nothing with a *button*. halloween is three infographics and no
       PDF, and reading its files through fileLinks alone made its page
       say it was unpublished while three of them sat underneath. */
    var hasFiles = (record.files || []).length > 0;
    var tags = (record.tags || []).length ? site.tagMarkup(record) : '';

    var jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: record.title,
      inLanguage: record.language || 'en',
      description: record.description || undefined,
      genre: kind || undefined,
      keywords: (record.tags || []).join(', ') || undefined,
      url: url,
      author: { '@type': 'Person', name: author, alternateName: authorUr, url: base },
      isPartOf: { '@type': 'Collection', name: categoryTitle, url: base },
      associatedMedia: (record.files || []).map(function (file) {
        return { '@type': 'MediaObject', name: file.label, contentUrl: site.absoluteUrl(file.url) };
      })
    });

    return [
      '<!doctype html>',
      '<html lang="' + e(record.language || 'en') + '">',
      '  <head>',
      '    <meta charset="UTF-8" />',
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '    <meta http-equiv="Content-Security-Policy" content="' + CSP + '" />',
      '    <title>' + e(record.title) + ' — ' + e(author) + '</title>',
      record.description ? '    <meta name="description" content="' + e(record.description) + '" />' : null,
      '    <meta name="author" content="' + e(author) + '" />',
      '    <link rel="canonical" href="' + e(url) + '" />',
      /* The half a crawler reads to see one ruling in two languages
         rather than two unrelated pages. A fatwa could not carry this
         until `alsoIn` stopped insisting its target be a post. */
      altHreflang(record, twin, base, url).join('\n') || null,
      '',
      '    <meta property="og:type" content="article" />',
      '    <meta property="og:title" content="' + e(record.title) + '" />',
      shared ? '    <meta property="og:description" content="' + e(shared) + '" />' : null,
      '    <meta property="og:url" content="' + e(url) + '" />',
      '    <meta property="og:image" content="' + e(base + 'files/cards/' + record.id + '.jpg') + '" />',
      '    <meta name="twitter:card" content="summary_large_image" />',
      '',
      '    <link rel="icon" type="image/png" sizes="32x32" href="../files/images/logo-circle-32.png" />',
      '    <link rel="apple-touch-icon" href="../files/images/logo-circle-180.png" />',
      '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
      '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '    <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Gentium+Book+Plus:ital,wght@0,400;0,700;1,400;1,700&family=Noto+Nastaliq+Urdu:wght@400;500;600&display=swap" rel="stylesheet" />',
      '    <link rel="stylesheet" href="../styles.css" />',
      '    <script src="../theme.js"></script>',
      '    <script type="application/ld+json">' + jsonLd + '</scr' + 'ipt>',
      '  </head>',
      '',
      '  <body class="work-page">',
      pageHeader(),
      '',
      '    <main class="work-page-main">',
      '      <article class="work-hero"' + (rtl ? ' dir="rtl"' : '') + '>',
      '        <a class="back-link" href="' + e(backHref) + '"><span aria-hidden="true">' +
        (rtl ? '→' : '←') + '</span> ' + e(categoryTitle) + '</a>',
      kind
        ? '        ' + site.kindMarkup(record, 'section-label' + (rtl ? '' : ' align-left'), 'p')
        : null,
      '        ' + site.titleMarkup(record, 'h1'),
      /* The standfirst, directly under the title and above the date, the
         same place buildPost puts it. The editor has offered a Standfirst
         box on **every** record since the field was added — the control is
         written in buildRow, outside any isPost branch — and this builder
         threw the value away, so anybody who typed one onto a work or a
         fatwa watched it vanish at the next publish with nothing to say
         why. A field the form offers and the page ignores is the same
         fault as a button that does not do what it says.

         It takes the piece's own script rather than scriptOf of its own
         words, for the reason written up with the field: a standfirst is
         the author's sentence about their own ruling, so it reads in the
         language the ruling is in even when it quotes a term in another.
         And an Urdu one on an English page takes align-left — the trap
         this file keeps walking into, in one more place. */
      record.subtitle
        ? '        <p class="record-subtitle ' + scriptClass + (rtl ? '' : ' align-left') +
          '" lang="' + e(record.language || 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '">' +
          e(record.subtitle) + '</p>'
        : null,
      /* The Urdu one beside it, for a record that has a name in both — the
         four-cases chart carries three English sheets and three Urdu, and
         the field above can only ever hold the piece's own language, since
         it takes the piece's script by design. Not written in buildPost:
         a post is one language and reaches its other half through
         `alsoIn`, which is a whole second page rather than a second line.

         On an English page it is Urdu in a left-reading column, so it
         takes `align-left` *and* `own-edge` — a standfirst can wrap, and a
         wrapping Urdu block pinned left begins every line in a different
         place. This file has walked into that one eight times. */
      record.subtitleUr
        ? '        <p class="record-subtitle urdu' + (rtl ? '' : ' align-left own-edge') +
          '" lang="ur" dir="rtl">' + e(record.subtitleUr) + '</p>'
        : null,
      /* Same reasoning as buildPost: formatDate's month name is always
         English, so this needs its own dir="ltr" or an RTL article
         reorders "3 August 2026" into "August 2026 3". */
      pretty ? '        <p class="work-date" lang="en" dir="ltr">' + e(pretty) + '</p>' : null,
      /* Above the descriptions, where a reader who has landed on the
         wrong language should meet it before reading a paragraph of it. */
      altLine(twin, rtl, 'work-alt'),
      prose ? '        ' + prose : null,
      /* The record this one points at. One-way, deliberately, and that is
         the difference from `alsoIn` beside it in writeRecord: `alsoIn`
         joins two translations of one piece and must be written on both,
         because the failure that matters there is the reader crossing
         over and finding no way back. This is a chart naming the ruling
         it summarises — the ruling already carries the chart's own sheets
         in its gallery, so the far side offers the thing itself rather
         than a link to it, and a return link would only send the reader
         back where they came from.

         Set in Latin whatever the record is, the same decision
         `.record-meta` and `.more-like` already make: "See also" is the
         site's own word about its own library, not the author's words in
         the piece. The title inside the link keeps its own script and
         direction, which is why it is written through titleMarkup rather
         than escaped flat.

         `../` + ownPage, not the filename alone the way buildPost does
         it: that shortcut holds only while both ends sit in the same
         folder, and this one may name a post or an app. */
      (function () {
        var target = record.seeAlso ? relatedOf(record.seeAlso) : null;
        if (!target) return null;
        /* `lang` beside `dir`, for the reason `proseMarkup` gives: both
           are written in the same breath and neither may be left out.
           "See also" is the site's own English, and on an Urdu work this
           line was inheriting `lang="ur"` from the page. The title inside
           the link carries its own script through `titleMarkup`. */
        return '        <p class="work-seealso" lang="en" dir="ltr">See also ' +
          '<a href="' + e('../' + site.ownPage(target.record)) + '">' +
          site.titleMarkup(target.record) + '</a></p>';
      })(),
      /* What the question comes out of, between the description and the
         buttons. Above them deliberately and at the author's word: a
         reader meets why the question is being asked before deciding
         whether to open sixteen pages of answer.

         Each half is written in its own script, and the heading with it —
         `پس منظر` over the Urdu, `Background` over the English. That is
         not the "a kind is shown in the language the record reads in"
         case: a kind is the site's label for a record, while this names
         the author's own prose and belongs to the language that prose is
         in. A closed pair, the same shape as KIND_IN_ENGLISH.

         `proseMarkup` sets each paragraph, and it asks the words
         themselves which face they want rather than taking it from the
         record. **The heading has to ask the same question**, and at first
         it did not: it took `lang` and `dir` from which of the two fields
         the prose was sitting in. Put Urdu in `background` — which nothing
         stops, the field names are a convention — and an `ltr` heading,
         pushed to the column's left by `margin-inline-start: auto`, sat
         above its own flush-right Urdu paragraphs. The heading is chosen
         by `scriptOf` of the prose under it now, so the two cannot part;
         the field only decides which word is used. */
      (function () {
        var halves = rtl
          ? [[paragraphList(record.backgroundUr), 'ur'], [paragraphList(record.background), 'en']]
          : [[paragraphList(record.background), 'en'], [paragraphList(record.backgroundUr), 'ur']];
        var written = halves
          .filter(function (half) { return half[0].length; })
          .map(function (half) {
            /* The prose decides, and the field is only the fallback for
               when the letters are silent — the same argument, and the
               same `prefer` argument, that `proseMarkup` itself makes. */
            var tongue = scriptOf(half[0].join(' '), half[1]) || half[1];
            var rightward = tongue === 'ur' || tongue === 'ar';
            return (
              '          <h2 class="work-background-heading' + (rightward ? ' urdu' : '') +
              '" lang="' + e(tongue) + '" dir="' + (rightward ? 'rtl' : 'ltr') +
              '">' + e(rightward ? 'پس منظر' : 'Background') + '</h2>\n' +
              half[0].map(function (para) {
                return '          ' + site.proseMarkup(para, 'work-background-text', tongue);
              }).join('\n')
            );
          });
        if (!written.length) return null;
        return '        <section class="work-background">\n' + written.join('\n') + '\n        </section>';
      })(),
      files
        ? '        <div class="work-page-files" id="work-page-files">' + files + '</div>'
        : null,
      gallery ? '        ' + gallery : null,
      !hasFiles
        ? '        <p class="availability-note" id="work-page-files">This one isn’t published here yet. Write to the author if you need it.</p>'
        : null,
      tags ? '        ' + tags : null,
      '      </article>',
      '    </main>',
      '',
      '    <footer>',
      '      <span>© <span id="year"></span> ' + e(author) + '</span>',
      '      <a href="../index.html">All works</a>',
      '    </footer>',
      '',
      '    <script src="../content.js"></scr' + 'ipt>',
      '    <script src="../common.js"></scr' + 'ipt>',
      '  </body>',
      '</html>',
      ''
    ]
      .filter(function (line) { return line !== null; })
      .join('\n');
  }

  /* ---- The two landing pages ------------------------------------------

     Everything on either page comes out of content.js — every ruling
     on one, the author's introduction on the other — so both are
     regenerated in full on every publish, the way a work's page and an
     app's page are. There is no writing to read back and therefore no
     "has this changed" question to get wrong.

     They exist because the site had exactly one navigational surface.
     Every record already had a permanent page of its own, and a sitemap
     naming all of them; what there was no way to do was ask for *the
     fatawa*, or link a reader to the author's profile on its own. Both
     were a scroll down the homepage and nothing else.

     Neither page introduces a class of its own. `.intro` and `.rulings`
     are whole sections with their own full-bleed padding, so a standalone
     page is a <main> with one of them inside it and the design is already
     right. The one thing that had to be said in CSS is the back link's
     colour on the dark panel — --gold-on-dark, the value that exists for
     exactly this and must never be collapsed into --gold-on-light. */

  /* The head every standalone page shares. `here` is the folder it sits
     in, which is also the nav entry to mark as current. */
  function landingHead(settings) {
    var e = site.escapeHtml;
    return [
      '<!doctype html>',
      '<html lang="en">',
      '  <head>',
      '    <meta charset="UTF-8" />',
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '    <meta http-equiv="Content-Security-Policy" content="' + CSP + '" />',
      '    <title>' + e(settings.title) + '</title>',
      '    <meta name="description" content="' + e(settings.description) + '" />',
      '    <meta name="author" content="' + e(settings.author) + '" />',
      '    <link rel="canonical" href="' + e(settings.url) + '" />',
      '',
      '    <meta property="og:type" content="website" />',
      '    <meta property="og:title" content="' + e(settings.ogTitle || settings.title) + '" />',
      '    <meta property="og:description" content="' + e(settings.description) + '" />',
      '    <meta property="og:url" content="' + e(settings.url) + '" />',
      '    <meta property="og:image" content="' + e(settings.base + 'share-card.png') + '" />',
      '    <meta name="twitter:card" content="summary_large_image" />',
      '',
      '    <link rel="icon" type="image/png" sizes="32x32" href="../files/images/logo-circle-32.png" />',
      '    <link rel="apple-touch-icon" href="../files/images/logo-circle-180.png" />',
      '    <link rel="preconnect" href="https://fonts.googleapis.com" />',
      '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '    <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Gentium+Book+Plus:ital,wght@0,400;0,700;1,400;1,700&family=Noto+Nastaliq+Urdu:wght@400;500;600&display=swap" rel="stylesheet" />',
      '    <link rel="stylesheet" href="../styles.css" />',
      '    <script src="../theme.js"></script>',
      '    <script type="application/ld+json">' + settings.jsonLd + '</scr' + 'ipt>',
      '  </head>'
    ].join('\n');
  }

  function landingFoot(author) {
    return [
      '',
      '    <footer>',
      '      <span>&copy; <span id="year"></span> ' + site.escapeHtml(author) + '</span>',
      '      <a href="../index.html">All works</a>',
      '    </footer>',
      '',
      '    <script src="../content.js"></scr' + 'ipt>',
      '    <script src="../common.js"></scr' + 'ipt>',
      '  </body>',
      '</html>',
      ''
    ].join('\n');
  }

  /* The sentence under the heading on the fatawa page. index.html carries
     the same one, typed into the rulings section by hand — the two are
     the same words about the same rulings and have to change
     together. It is not in content.js because `rulings` is a bare array
     with nowhere to put a heading; giving it one is a field, a form
     control and a writeRecord line, and is worth doing the day a second
     sentence needs editing rather than today. */
  var FATAWA_NOTE = 'Answers issued on questions put to Darul Ifta An Noor.';

  function buildFatawa() {
    var e = site.escapeHtml;
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var author = (model.site && model.site.name) || '';
    var rulings = model.rulings || [];
    var url = base + 'fatawa/';

    var jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Fatāwā — Islamic rulings',
      url: url,
      inLanguage: ['ur', 'ar', 'en'],
      description: FATAWA_NOTE,
      author: site.author(),
      /* The ruling's own page, not this one and not the old
         work.html?work= redirect. A crawler handed a redirect for the
         canonical address of a record follows it to find the same page
         with a different address on it, which is the confusion this
         field exists to prevent. */
      hasPart: rulings.map(function (ruling) {
        return {
          '@type': 'CreativeWork',
          name: ruling.title,
          inLanguage: ruling.language || 'en',
          genre: site.recordKind(ruling) || undefined,
          description: ruling.description || undefined,
          url: base + (ruling.page || 'works/' + ruling.id + '.html')
        };
      })
    });

    /* Every part of a card comes from the helper the homepage's own card
       uses for the same part — titleMarkup, proseBlock, metaMarkup — so
       the two cannot end up saying different things about one ruling.
       That has happened on this site before, with a kind and its English
       rendering each keeping their own copy of a default. */
    /* The words of the posts as this editor holds them, not as the page
       loaded them: content.js no longer carries them, and an edit made
       here must reach this page's search in the same publish. */
    var postWords = buildSearchIndex();
    var cards = rulings.map(function (ruling) {
      /* The same two indexes the homepage builds for its own search —
         the words of the entry, and their consonant skeletons for a
         reader who spells a transliteration differently. Written into
         the file so the filter has something to read without fetching
         anything, and so a crawler sees the words too. */
      var words = site.searchText(ruling, postWords);
      return [
        /* `data-id` for the same reason the homepage's own `.ruling`
           carries one: it is how the filter hands a matched card back to
           `site.findRecord`, which is what the list under the search box
           builds its rows from. Without it the page would have to be read
           back out of the markup, and a list built from rendered HTML is
           a second opinion about what a record says. */
        '          <a class="ruling" href="' + e('../' + (ruling.page || 'works/' + ruling.id + '.html')) + '"' +
          ' data-id="' + e(ruling.id) + '"' +
          ' data-search="' + e(words) + '" data-skeleton="' + e(site.skeleton(words)) + '">',
        '            <div class="ruling-body">',
        /* h2, not h3. On the homepage this same card sits under
           <h2>Islamic rulings</h2>, so h3 is right there and
           script.js still writes one. Here the same words are the
           page's own <h1>, so an h3 card skips a level — which axe
           and Lighthouse both report, nine times over. The size does
           not move: `.ruling h2` is named beside `.ruling h3` in
           styles.css for exactly the reason `.intro h1` is named
           beside `.intro h2` — the same block is a section of one
           page and the whole of another, and a heading must not
           change size for that. */
        '              ' + site.titleMarkup(ruling, 'h2'),
        '              ' + site.proseBlock(ruling),
        '            </div>',
        '            <div class="ruling-foot">',
        '              ' + site.metaMarkup(ruling),
        '              <span class="ruling-open">Read →</span>',
        '            </div>',
        '          </a>'
      ].join('\n');
    }).join('\n');

    return [
      landingHead({
        title: 'Fatāwā — Islamic rulings — ' + author,
        ogTitle: 'Fatāwā — Islamic rulings',
        description: FATAWA_NOTE,
        author: author, url: url, base: base, jsonLd: jsonLd
      }),
      '',
      '  <body>',
      pageHeader('fatawa'),
      '',
      '    <main>',
      '      <section class="rulings" id="rulings">',
      '        <a class="back-link" href="../index.html"><span aria-hidden="true">←</span> All works</a>',
      /* align-left for the reason written into CLAUDE.md and broken ten
         times before this one: `.urdu` sets text-align right and the
         label inherits nothing that says otherwise, so above an English
         heading it lands at the far edge of the column, away from the
         words it introduces. */
      '        <p class="section-label urdu align-left" lang="ur" dir="rtl">فتاویٰ</p>',
      '        <h1><span class="category-icon-slot" data-icon="seal" data-icon-class="category-icon" aria-hidden="true"></span>Islamic rulings</h1>',
      '        <p class="section-note-light">' + e(FATAWA_NOTE) + '</p>',
      /* More rulings are coming, which is what changed the answer here:
         six on a page is a list, and twenty is a haystack. The filter
         itself is site.mountCardSearch in common.js — the homepage's own
         matching, so the two pages cannot come to disagree about what
         a word finds. */
      '        <div class="search-row">',
      '          <label class="search-box" for="fatawa-search">',
      '            <span class="search-icon" data-icon="search" aria-hidden="true"></span>',
      '            <input id="fatawa-search" type="search" placeholder="Search the fatāwā"' +
        ' aria-label="Search the fatāwā in Urdu, Arabic or English"' +
        ' autocomplete="off" data-card-search="fatawa-list" data-card-count="fatawa-count"' +
        ' data-card-noun="fatwa" data-card-plural="fatāwā" />',
      '          </label>',
      '          <p class="search-hint">You can search in Urdu, Arabic or English.</p>',
      '          <p class="search-count" id="fatawa-count" role="status" aria-live="polite"></p>',
      '        </div>',
      '        <div class="ruling-grid" id="fatawa-list">',
      cards,
      '        </div>',
      '      </section>',
      '    </main>',
      landingFoot(author)
    ].join('\n');
  }

  function buildAuthor() {
    var e = site.escapeHtml;
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var author = (model.site && model.site.name) || '';
    var about = model.about || {};
    var bio = about.bio || {};
    var url = base + 'author/';

    var person = Object.assign({}, site.author(), {
      description: about.summary || undefined,
      mainEntityOfPage: url
    });
    var jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      name: about.heading || author,
      url: url,
      description: about.summary || undefined,
      inLanguage: ['en', 'ur'],
      mainEntity: person
    });

    var facts = (bio.facts || []).map(function (fact) {
      return '            <div><dt>' + e(fact.term) + '</dt><dd>' + e(fact.value) + '</dd></div>';
    }).join('\n');

    /* Open, every one of them. On the homepage these are an accordion
       inside an accordion — the introduction is one section of a long
       page and a reader chooses whether to expand it. This page *is* the
       introduction; somebody who has arrived here has already chosen.
       Still <details>, so the markup and every rule already written for
       it are reused exactly and a reader can still fold one away. */
    var panels = (bio.panels || []).map(function (panel) {
      var tag = panel.kind === 'ol' ? 'ol' : panel.kind === 'ul' ? 'ul' : 'div';
      var items = (panel.items || []).map(function (item) {
        return '              ' + (tag === 'div' ? '<p>' + e(item) + '</p>' : '<li>' + e(item) + '</li>');
      }).join('\n');
      return [
        '            <details open>',
        '              <summary class="urdu"' + langAttrs(panel.title) + '>' + e(panel.title) +
          ' <span class="toggle" aria-hidden="true">+</span></summary>',
        '              <' + tag + ' class="urdu"' + langAttrs(panel.title) + '>',
        items,
        '              </' + tag + '>',
        '            </details>'
      ].join('\n');
    }).join('\n\n');

    /* A path in content.js is written from the site root, and this page
       sits one folder down. Offsite addresses are left alone — the same
       rule buildWork follows for a work's files. */
    var pdfHref = bio.pdf && bio.pdf.url
      ? (site.isOffsite(bio.pdf.url) ? bio.pdf.url : '../' + bio.pdf.url)
      : '';

    return [
      landingHead({
        title: (about.heading || author) + ' — teacher of dars-e-niẓāmī, Jamia tun Noor',
        ogTitle: about.heading || author,
        description: about.summary || '',
        author: author, url: url, base: base, jsonLd: jsonLd
      }),
      '',
      '  <body>',
      pageHeader('author'),
      '',
      '    <main>',
      '      <section class="intro">',
      '        ' + introMark('../'),
      '        <div class="intro-body">',
      '          <a class="back-link" href="../index.html"><span aria-hidden="true">←</span> All works</a>',
      about.label
        ? '          <p class="section-label urdu align-left"' + langAttrs(about.label) + '>' +
          e(about.label) + '</p>'
        : null,
      '          <h1>' + e(about.heading || author) + '</h1>',
      about.summary ? '          <p' + langAttrs(about.summary) + '>' + e(about.summary) + '</p>' : null,
      '',
      /* .bio is a single border-top and nothing else, which is the rule
         between the summary above and the introduction proper. On the
         homepage it is a <details>; here there is nothing to open, so it
         is the same class on a plain element and every rule under
         `.bio > summary` simply finds no summary to match. */
      '          <div class="bio">',
      '            <div class="bio-body">',
      '              <div class="bio-heading">',
      '                ' + bioCalligraphy('../'),
      bio.nameUr
        ? '                <h2 class="urdu"' + langAttrs(bio.nameUr) + '>' + e(bio.nameUr) + '</h2>'
        : null,
      bio.byline
        ? '                <p class="bio-byline urdu"' + langAttrs(bio.byline) + '>' + e(bio.byline) + '</p>'
        : null,
      '              </div>',
      (bio.prose || []).length
        ? ['              <div class="bio-prose urdu"' + langAttrs((bio.prose || []).join(' ')) + '>',
           (bio.prose || []).map(function (line) {
             return '                <p>' + e(line) + '</p>';
           }).join('\n'),
           '              </div>'].join('\n')
        : null,
      facts
        ? ['              <dl class="bio-facts urdu"' +
             langAttrs((bio.facts || []).map(function (f) { return f.term; }).join(' ')) + '>',
           facts,
           '              </dl>'].join('\n')
        : null,
      panels ? ['              <div class="bio-panels">', panels, '              </div>'].join('\n') : null,
      pdfHref
        ? ['              <p class="bio-source">',
           '                <a class="document-link" href="' + e(pdfHref) + '">',
           '                  ' + e((bio.pdf && bio.pdf.label) || 'Open the PDF') +
             ' <span data-icon="open" aria-hidden="true"></span>',
           '                </a>',
           '              </p>'].join('\n')
        : null,
      '            </div>',
      '          </div>',
      '',
      '          <p class="author-onward">',
      '            <a class="text-link" href="../fatawa/index.html">The fatāwā <span aria-hidden="true">→</span></a>',
      '            <a class="text-link" href="../index.html#library">The library <span aria-hidden="true">→</span></a>',
      '          </p>',
      '        </div>',
      '      </section>',
      '    </main>',
      landingFoot(author)
    ].filter(function (line) { return line !== null; }).join('\n');
  }

  /* ---- The homepage ---------------------------------------------------

     index.html is a page a person wrote, and the editor owns only parts
     of it. Each part sits between a pair of markers — `editor:about` and
     `/editor:about` — and a publish replaces what is between them and
     touches nothing else in the file.

     That is what lets the author's introduction be edited in a form and
     still arrive as real HTML. Drawing it with a script instead would
     have been less work and would have cost the thing that matters: a
     crawler, a WhatsApp preview and a reader with JavaScript off would
     all have found the introduction missing, and it is the most-read
     prose about the author on the site.

     A missing marker writes nothing and stops the publish with a
     sentence saying which one. index.html is the front door; a half
     spliced one is worse than an unchanged one. */

  var INDEX_REGIONS = ['nav', 'hero', 'about', 'recent', 'contact', 'footer'];

  /* The script a line of the homepage is written in. scriptOf is the same
     function the writing box asks of a typed line, so a heading here and
     a heading in a post cannot disagree about what counts as Urdu.

     It answers with lang and dir only, never a class. `.urdu` carries a
     font size and `text-align: right` along with the font, and the hero's
     Urdu line has a size of its own and no alignment of its own — the
     class would send it to the far edge of its column. Which classes an
     element wears is written out below, element by element, the same ones
     the page already wears. */
  function langAttrs(text) {
    var script = scriptOf(String(text || ''), 'ur');
    if (script === 'ur') return ' lang="ur" dir="rtl"';
    if (script === 'ar') return ' lang="ar" dir="rtl"';
    return '';
  }

  function pad(indent) { return new Array(indent + 1).join(' '); }

  /* Drops the empty ones, so a block left blank in the form leaves no
     element behind rather than an empty one to wonder about. */
  function stack(indent, parts) {
    var p = pad(indent);
    return parts
      .filter(function (part) { return part !== null && part !== undefined && part !== ''; })
      .map(function (part) { return p + part; })
      .join('\n');
  }

  function indexNav(indent) {
    var e = site.escapeHtml;
    return stack(indent, (model.nav || []).map(function (link) {
      return '<a' + (link.echo ? ' class="nav-echo"' : '') + ' href="' + e(link.href) + '">' +
        e(link.text) + '</a>';
    }));
  }

  /* The author's name above the headline, with the kunya and the nisba
     set a step smaller than the name proper.

     Asked for as a way to get the name onto one line on a phone, and it
     does that from 390px up: the plain name is 355px at 15px against a
     328px hero column, and the graded one is 322.

     The first set of numbers said the opposite — that no step could fit
     — and they were wrong because they were taken with Google's CDN
     turned away, so every width was the fallback face's rather than DM
     Sans's. That is the same blind spot test/homepage.mjs has by
     design, and it is worth naming here: a width measured without the
     real font is not a width. Re-measured with DM Sans served, the name
     is 47px narrower than the fallback made it look.

     Below 390px it stays two lines and no step mends that: the middle
     name and its spaces are 209px alone against 302px at 360px, so the
     flanks would have to drop under 0.64em — a 9.6px name. The step is
     in styles.css, with the ladder it was chosen off.

     Written from `eyebrowParts`, which must spell `eyebrow` exactly;
     anything else and the plain string is written instead, so a name
     edited in the editor cannot publish a hero that disagrees with the
     byline, the card and the introduction. */
  function heroName(hero) {
    var e = site.escapeHtml;
    var parts = hero.eyebrowParts;
    if (!parts || parts.length !== 3 || parts.join(' ') !== hero.eyebrow) {
      return e(hero.eyebrow);
    }
    return '<span class="name-quiet">' + e(parts[0]) + '</span> ' +
      e(parts[1]) +
      ' <span class="name-quiet">' + e(parts[2]) + '</span>';
  }

  function indexHero(indent) {
    var e = site.escapeHtml;
    var hero = model.hero || {};
    return stack(indent, [
      hero.eyebrow ? '<p class="eyebrow"' + langAttrs(hero.eyebrow) + '>' + heroName(hero) + '</p>' : '',
      '<h1>' + e(hero.headline || '') +
        (hero.headlineEm ? '<em>' + e(hero.headlineEm) + '</em>' : '') + '</h1>',
      hero.copy ? '<p class="hero-copy"' + langAttrs(hero.copy) + '>' + e(hero.copy) + '</p>' : '',
      /* align-left, for the fourth time in this codebase and the first
         time anyone measured the hero. The line carries dir="rtl", which
         makes `text-align: start` resolve to right — so its words sat at
         the right edge of a 520px box and began 234px in, while the
         eyebrow, the headline and the paragraph above all began at the
         column edge. Nothing in the class list said so; only the
         rendered page did. */
      hero.urdu
        ? '<p class="hero-urdu align-left own-edge"' + langAttrs(hero.urdu) + '>' + e(hero.urdu) + '</p>'
        : '',
      hero.cta ? '<a class="button" href="#library">' + e(hero.cta) +
        ' <span aria-hidden="true">→</span></a>' : ''
    ]);
  }

  /* The seal and the calligraphed name are the two pictures inside the
     introduction. They are not words and there is nothing to edit about
     them, so they are written out as they stand. */
  /* Both take the prefix the page needs to reach files/ from where it
     sits: '' on the homepage, '../' on the author page one folder down.
     They were two constants with the site root baked into them, which is
     the quiet way a picture goes missing on the second page to use it. */
  function introMark(prefix) {
    var f = (prefix || '') + 'files/images/';
    return '<img class="intro-mark" src="' + f + 'logo-circle-180.png" ' +
      'srcset="' + f + 'logo-circle-180.png 180w, ' + f + 'logo-circle-512.png 512w, ' +
      f + 'logo-circle-1024.png 1024w" sizes="60px" ' +
      'alt="Calligraphic seal reading Abu al-Layth Muhammad Tahir al-Qadri" width="180" height="180" />';
  }
  /* The name in calligraphy, drawn inline rather than as a picture file.
     It was a PNG in navy with a white outline — the outline showed as a
     halo on the night ground. As a path filled with currentColor it takes
     the site's gold, day and night, from the stylesheet, and stays sharp at
     any size. Inline, not <img src=….svg> and not a CSS mask: either of
     those is refused on a page opened from the file system, and a refused
     mask draws NOTHING. The set it came from, in both styles and three
     colours, is in files/images/calligraphy/; this is Style 1, the one
     whose proportions the old picture had, exactly as drawn (20 KB; rounding
     its coordinates to save 4 KB merged neighbouring numbers and broke it). `prefix` is kept for the callers' sake: nothing here
     is a path any more. */
  var NAME_CALLIGRAPHY_PATH = 'M1616.5 418.69c4.04-2.35 9.48-8.48 11.77-13.28 2.85-5.97 1.01-10.67-6.34-16.2-3.25-2.45-6.9-4.53-7.96-4.54-.62 0-1.47.9-2.95 3.14-1.51 2.3-6.66 8.64-10.66 13.14-3.85 4.33-4.12 5.13-2.28 6.47 5.54 4.03 10.56 7.82 13.02 9.83 3.4 2.77 3.2 2.72 5.4 1.44m-293.39-8.41c2.93-1.54 9.08-8.15 11.63-12.51 1.9-3.23 2.51-6.09 1.77-8.21-1.48-4.23-7.18-9.75-13.37-12.96-2.61-1.35-2.63-1.34-5.31 2.47-2.39 3.39-6.14 8.11-9.33 11.76-4.39 5.02-4.5 5.17-4.5 6.13 0 1.04.39 1.47 2.85 3.09 2.55 1.69 8.21 5.84 11.4 8.37 2.88 2.28 3.56 2.55 4.86 1.86m35.08-4.69c5.75-3.76 12.12-12.5 12.72-17.47.54-4.49-4.34-10.49-12.12-14.89-3.41-1.92-3.9-1.88-5.48.44-1.36 1.99-7.89 9.99-11.26 13.78-4.89 5.5-4.9 5.61-.97 8.27 3.09 2.08 10.86 7.99 12.59 9.55 1.82 1.66 2.41 1.7 4.52.32m-1189.65-9.57c4.05-.62 11.09-2.48 13.29-3.52.55-.26 1.98-.89 3.17-1.4 26.85-11.45 49.3-41.28 58.31-77.43 1.46-5.87 2.7-14.28 2.68-18.18-.02-5.01-1.76-11.4-4.02-14.79-2.56-3.83-4.82-5.1-16.4-9.2-2.46-.87-4.63-2.49-5.54-4.14-.78-1.42-.79-1.56-.39-3.94.54-3.22 1.59-6.06 3.57-9.66.9-1.61 1.68-3.07 1.76-3.25.37-.88 7.38-10.31 9.3-12.51 9.1-10.41 16.66-16.56 22.36-18.16 4.39-1.24 6.27-.85 9.94 2.09 2.73 2.18 3.46 2.5 4.68 2.04 4.84-1.84 13.1-16.29 13.93-24.35.36-3.53-1.33-5.96-5.47-7.91-2.46-1.15-9-1.29-12.04-.25-12.31 4.2-27.38 20.01-43.87 46.04-7.57 11.94-13.7 25.58-16.25 36.17-1.34 5.54-1.65 7.95-1.68 13-.04 5.06-.02 5.2.91 6.96 2 3.81 5.93 6.94 12.78 10.2 8.62 4.09 12.42 7.85 13.6 13.45 1.37 6.51-1.93 13.18-10.98 22.22-8.4 8.39-19.21 15.72-27.51 18.66-6.78 2.4-10.53 3.28-17 4.02-24.56 2.79-43.6-8.75-48.1-29.18-1.54-7.02-1.53-18.79.04-24.1.17-.59.58-2.27.9-3.73.87-3.95 3.81-12.71 5.97-17.84 1.19-2.8 10.83-21.75 13.48-26.47 1.12-2 2.04-3.69 2.04-3.75s.74-1.44 1.64-3.07c2.17-3.91 5.01-10.13 5.56-12.17.63-2.39-.01-3.87-1.68-3.87-1.53 0-3.03 1.85-7.31 9-3.05 5.08-3.87 6.53-6.37 11.17-.69 1.28-1.6 2.93-2.02 3.67-1 1.76-7.82 15.35-7.82 15.58 0 .1-.9 2.07-2 4.39-1.1 2.31-2 4.29-2 4.4 0 .1-.21.66-.46 1.24-.5 1.15-2.35 5.7-3.06 7.55-2.81 7.27-6.44 19.37-7.46 24.83-.14.74-.41 1.94-.61 2.67-2.06 7.58-3 25.38-1.76 33.33 2.78 17.77 11.18 30.55 24.22 36.84 7.6 3.67 17.6 4.87 27.67 3.35M487 379.48c1.56-.29 3.58-.74 4.5-1 4.16-1.2 6.13-1.83 7.83-2.49 1.01-.39 2.21-.83 2.67-.98.85-.28 2.62-1.03 5.4-2.3.86-.39 1.66-.71 1.78-.71.24 0 4.99-2.38 9.27-4.64 13.81-7.29 26.45-18.61 45.95-41.2 13.58-15.72 21.61-24.02 32.77-33.89 12.21-10.79 17.15-13.1 28-13.1 6.97 0 8.65.38 16 3.59 7.54 3.3 12.52 3.46 18.33.59 4.33-2.14 8.44-6.34 15.47-15.82 7.61-10.26 10.14-15.98 10.17-23.03.03-4.21 0-4.39-.97-6.16-1.14-2.07-2.95-3.33-4.83-3.33-1.36-.01-4.35 2.85-6.54 6.24-7.87 12.19-8.81 13.42-10.28 13.42-1.6 0-5.79-1.45-8.63-2.99-4.29-2.33-6.36-2.82-11.72-2.79-4.69.03-6.84.4-11.4 1.95-1.9.64-7.41 3.14-8.1 3.67-.28.21-2.08 1.33-4 2.5-8.52 5.16-17.17 12.85-30.01 26.69-6.95 7.48-9.98 10.84-12 13.3-.98 1.19-3.22 3.74-4.98 5.67-1.75 1.92-3.85 4.25-4.66 5.16-1.6 1.8-10.12 11.02-18.2 19.67-11.67 12.51-22.52 22.09-33.99 30.02-8.07 5.58-11.17 7.36-25.33 14.53-3.67 1.85-7.37 3.88-8.23 4.51-3.99 2.9-1.38 4.23 5.73 2.92m170.98-5.87c19.1-10.44 21.14-11.71 24.59-15.37 2.39-2.53 2.71-4.57.72-4.57-1.15 0-21.97 10.81-26.72 13.87-5.87 3.79-11.89 11.46-8.99 11.46.3 0 4.97-2.42 10.4-5.39M298 367.3c7.67-1.57 12.03-3.49 17.02-7.51 4.95-3.99 8.61-10.3 6.84-11.77-.79-.66-1.46-.27-7.98 4.6-4.96 3.7-6.22 4.48-9.55 5.85-2.11.86-4.88 2.01-6.16 2.54-1.29.54-3.33 1.29-4.55 1.68s-3.32 1.26-4.67 1.93c-6.11 3.03-.62 4.65 9.05 2.68m351.17-8.35c7.33-3.57 11.83-10.77 11.83-18.89 0-3.15-.69-4.62-3.49-7.44-4.49-4.53-6.72-4.14-9.78 1.71-1.55 2.99-2.32 3.31-3.9 1.66-1.68-1.75-1.43-5.34.88-12.42.35-1.05.77-2.18.94-2.5 2.12-3.94 8.68-18.02 8.68-18.61 0-1.48-1.76.13-5.22 4.77-11.24 15.09-17.46 32.13-15.32 41.94.62 2.82 1.71 4.93 3.65 7.05 3.63 3.98 7.38 4.85 11.73 2.73m-366.25-23.81c2.15-.48 4.44-.98 5.08-1.13 1.62-.37 4.63-1.23 5.83-1.66.55-.2 2.58-.88 4.5-1.5 5.79-1.89 9.53-3.39 13.5-5.42 3.61-1.84 7.12-4.21 9.2-6.22 5.6-5.38 12.02-20.41 17.47-40.88.91-3.42 1.53-5.71 1.98-7.33.23-.82.68-2.47 1.01-3.67.54-2 .79-2.94 1.98-7.5 1.04-3.92 1.67-6.16 2.47-8.66.97-3.03 1.03-4.49.25-5.68-1.31-2-3.48-.39-5.97 4.45-1.38 2.7-4.66 10.96-5.24 13.23-1.82 7.09-8.58 23.28-12.83 30.72-5.31 9.29-13.53 16.78-32.65 29.73-10.31 6.99-14.82 10.72-14.38 11.89.3.76 3.31.61 7.8-.37m68.06.39c1.02-.26 2.75-.66 3.85-.87 1.1-.22 2.83-.67 3.84-.99 1.01-.33 3.55-1.15 5.65-1.82 7.44-2.4 13.61-5.65 17.43-9.17 6.4-5.91 15.42-20.88 19.17-31.85 2.08-6.07 2.23-6.92 2.22-12.83-.01-5.65-.3-7.4-1.97-12-3.14-8.61-11.83-19-15.89-19-1.22 0-1.31.09-2.79 2.58-1.73 2.94-7.67 14.93-8.98 18.13-.48 1.17-1 2.42-1.15 2.79-1.41 3.38-1.4 3.4 1.07 6.25 10.83 12.48 13.56 16.89 13.57 21.88.01 6.32-6.48 12.61-23.83 23.11-14.89 9.01-20.25 13.17-18.09 14.04.86.34 4.1.2 5.9-.25m105.75-.18c6.55-1.14 10.81-2.94 15.69-6.65 10.26-7.77 17.97-21.55 24.07-43.03 4.31-15.16 4.57-22.81 1.05-31.71-3.97-10.07-15.63-20.01-21.07-17.95-2.25.85-4.4 3.92-6.9 9.85-1 2.37-2.63 5.66-3.63 7.31-8.19 13.48-10.05 19.18-8.26 25.19 1.21 4.07 4.52 6.9 9.56 8.17l2.41.61 3.42-1.39c6.94-2.82 7.94-2.96 10.3-1.46 4.66 2.95 4.65 6.02-.03 10.73-5.3 5.33-11.78 7.96-19.6 7.98-17.76.02-24.94-11.69-22.26-36.33.27-2.48.73-6.9 1.02-9.84.3-2.93.69-6.61.87-8.16.18-1.56.47-4.26.65-6 .18-1.75.48-3.99.66-4.98.17-1 .32-2.42.32-3.15 0-.74.22-2.78.48-4.53s.72-5.35 1.02-8.01.75-6.56 1-8.67c.43-3.55.73-6.46 2.01-19.33 1.35-13.63 1.22-21.83-.34-21.83-.98 0-2.82 3.88-5.13 10.83-3.83 11.52-4.23 13.25-5.54 24-.3 2.47-.69 5.47-.88 6.67-.18 1.19-.46 3.21-.62 4.5-.29 2.44-1.62 11.97-2.47 17.66-.27 1.84-.74 5.06-1.03 7.17-.5 3.62-.7 5-1.98 13.17-.29 1.83-.76 4.83-1.04 6.66-.29 1.84-.73 4.61-.98 6.17s-.7 5.23-.98 8.17c-.29 2.93-.68 6.83-.86 8.66-.43 4.3-.42 13.56.01 18.48 1.65 18.74 7.78 28.49 19.5 30.98 3.91.83 5.04.84 9.56.06m285.44.14c12.28-1.47 20.89-5.25 29.67-13.03 9.03-7.99 20.04-21.48 26.43-32.37 2.31-3.94 6.23-11.68 6.71-13.26.16-.55.61-1.82 1-2.83 2.66-7.02 3.88-16.96 2.48-20.24-1.21-2.85-1.7-3.63-3.27-5.21-2.96-2.96-6.67-4.1-9.9-3.04-7.34 2.4-14.88 8.92-27.39 23.69-1.61 1.91-3.06 3.47-3.22 3.47s.24-1.47.88-3.25c.64-1.79 1.29-3.63 1.44-4.09.16-.45.61-1.65 1-2.66.4-1.01.85-2.34 1-2.95s.42-1.51.59-2c.75-2.11 3.89-13.04 4.42-15.39.14-.64.48-2.14.75-3.33s.65-2.77.85-3.5c1.44-5.34 2.61-11.38 3.89-20 .85-5.76 1.51-10.09 2-13.17.25-1.55.54-3.58.66-4.5.11-.91.34-2.41.51-3.33s.53-3.32.8-5.33c.27-2.02.72-5.32 1-7.34 1.24-9.03 1.25-9.16.86-10.35-.47-1.41-1.35-1.51-2.19-.23-3.75 5.7-15.13 32.57-15.13 35.75 0 .46-.22 2.11-.49 3.67-.61 3.52-1.34 8.34-2.03 13.33-.29 2.11-.74 5.26-.99 7-.26 1.74-.71 4.97-1 7.17s-.75 5.52-1.01 7.39c-.27 1.87-.49 3.94-.49 4.6s-.21 2.13-.47 3.27c-.27 1.14-.73 3.42-1.03 5.07-.98 5.38-1.51 7.97-2.03 10-.29 1.1-.72 2.82-.97 3.83-2.39 9.77-3.24 12.08-6.62 17.99-1.62 2.85-3.95 6.68-5.17 8.51l-2.21 3.34-1.73-.07c-4.17-.18-10.01-4.42-12.36-8.99-3.22-6.24-4.18-14.64-2.93-25.71.26-2.33.71-6.71 1.01-9.73.57-5.95 1.27-12.28 2.01-18.34.25-2.11.7-5.93.99-8.5.56-4.9 1.2-10.33 2.01-17 .27-2.2.72-6.32 1.01-9.16.28-2.84.73-7.34.99-10 1.63-16.36 1.29-24.24-.97-22.37-.42.36-2.91 6.02-3.83 8.7-.79 2.33-2.65 8.21-3.2 10.17-.32 1.1-.78 2.67-1.03 3.5-.46 1.51-.99 4.94-1.98 12.83-.73 5.83-1.42 11.01-2 14.83-.26 1.75-.71 4.89-1 7-.3 2.11-.76 5.41-1.02 7.34-1.01 7.23-1.58 11.06-2.93 19.66-.27 1.74-.73 4.74-1.03 6.67s-.75 4.85-1.01 6.5-.7 5.32-.98 8.17c-.27 2.84-.66 6.71-.84 8.59-.93 9.24.06 23.2 2.15 30.62 2.98 10.55 8.61 16.52 17.34 18.4 3.83.83 4.74.85 10 .21m161.33-.16c10.43-2.06 18.67-10.02 23.83-23 .4-1.01.86-2.08 1.02-2.39.53-1.02 1.67-4.65 2-6.35.9-4.75-2.07-7.44-8.6-7.78-12.73-.66-15.28-4.17-6.89-9.47 1.87-1.18 11.48-6.01 11.96-6.01.16 0 3.6-1.29 7.51-2.83.65-.25 2.52-.93 4.17-1.51 5.02-1.77 7.54-2.74 10.06-3.88.95-.43 1.85-.78 1.99-.78s1.76-.74 3.6-1.66c7.79-3.87 20.86-17.84 20.85-22.28-.02-3.98-3.38-6.64-9.64-7.62-3.94-.62-20.32-.17-27.94.77-2.41.29-2.26-.12.94-2.56 5.54-4.22 14.46-9.34 20.64-11.86 1.56-.63 3.13-1.29 3.5-1.45 2.69-1.22 11.51-4.23 15.5-5.3 1.38-.37 3.85-1.03 5.5-1.47 1.65-.45 4.2-1.08 5.67-1.41 18-4.01 28.22-11.63 32.31-24.08.89-2.7.62-8.66-.48-10.91-2.85-5.81-11.85-8.96-22.61-7.9-2.14.21-5.25.3-6.92.21l-3.02-.18-1.19 1.32c-3.77 4.16-13.26 20.51-13.26 22.82 0 1.23 1.93 2.57 4.92 3.4 1.46.41.89.99-2.09 2.12-25.55 9.67-50.79 29.56-62.95 49.64-1.04 1.7-1.88 3.31-1.88 3.58 0 .59 1.46.64 3.66.13.82-.19 2.47-.48 3.67-.64l4.34-.62c1.19-.18 4.04-.56 6.33-.85s6.04-.77 8.33-1.07c6.04-.79 15.83-.82 17.23-.05 1.19.65 1.69 1.73 1.12 2.41-.79.95-5.59 3.52-12.01 6.44-6.28 2.85-12.76 5.74-12.88 5.74-.52 0-11.35 5.65-13.24 6.91-6.65 4.42-13.1 12.23-17.62 21.34-1.12 2.25-2.2 4.08-2.4 4.08-.6 0-2.9-1.63-4.64-3.29-3.3-3.16-5.25-7.81-6.09-14.54-.65-5.21-.23-7.82 2.71-16.83 2.35-7.19 3.3-11.71 2.8-13.25-.53-1.59-1.5-2.01-2.5-1.07-.65.62-7.81 14.47-7.81 15.13 0 .11-1.12 2.44-2.48 5.18-6.25 12.51-11.11 20.42-15.28 24.89-5.68 6.07-17.64 14.81-33.07 24.17-14.57 8.84-18.73 12.01-18.06 13.76.71 1.85 18.08-.98 29.56-4.83 10.82-3.62 15.33-7.53 21.48-18.65 3.08-5.58 6.79-10.62 7.49-10.18.22.13.36 1.54.36 3.62 0 1.87.16 3.92.35 4.56s.48 1.86.65 2.7c.44 2.26 3.21 8.38 4.94 10.92 6.91 10.16 15.36 14.54 24.56 12.71m643-1.18c4.71-1.94 6.99-2.78 8.55-3.12.84-.19 1.89-.48 2.32-.65.44-.16 2.97-.56 5.63-.87 2.66-.32 5.76-.85 6.89-1.19 6.23-1.86 11.73-6.67 15.61-13.65 1.74-3.14 9.5-18.86 9.5-19.25 0-.57 2.54-6.18 3-6.64.27-.27 1.47-1.11 2.66-1.88 8.13-5.22 19.3-24.16 25.11-42.57 1.54-4.87 1.74-5.66 2.7-10.5 1.31-6.56 1.53-7.88 1.53-9.1 0-.72.24-3.39.54-5.93.38-3.29.49-6.13.36-9.8-.33-9.41-1.7-12.64-4.05-9.56-1.89 2.48-8.3 15.41-12.35 24.88l-1.91 4.49.22 2.85c.12 1.56.42 4.04.68 5.51.86 4.87 1.52 10.3 1.51 12.43-.01 6.64-3.59 13.17-9.39 17.1-2.83 1.92-3 1.84-3.68-1.63-.78-4.01-2.7-9.69-4.37-12.9-5.21-10.05-16.29-13.31-21.8-6.43-1.79 2.23-3.75 6.67-5.71 12.93-.71 2.28-1.89 4.72-4.21 8.72-5.22 9.03-6.27 12.8-5.03 18.02 1.81 7.55 11.8 11.42 22.59 8.76 4.32-1.07 5.27-1.09 5.25-.09-.05 2.33-4.2 7.47-9.52 11.8-5.56 4.54-7.02 5.51-18.96 12.62-19.35 11.51-22.18 13.85-19.7 16.33 1.06 1.07 2.09.95 6.03-.68m-388.17.2c11.59-.58 24.1-1.68 31-2.72 1.19-.18 3.37-.46 4.84-.62 3.5-.37 15.34-2.49 19.66-3.52 10.8-2.55 12.04-2.87 15.67-4.01.73-.24 2.91-.9 4.83-1.48 2.99-.9 7.61-2.55 14-4.99 16.39-6.26 29.84-16.68 41.61-32.23 1.16-1.53 2.29-2.78 2.51-2.78s1.45 1.06 2.73 2.36c2.99 3.04 8.83 7.97 12.65 10.68l3 2.13 2.86-.06c7.7-.16 14.95-4.77 21.92-13.94 3.22-4.23 4.76-5.91 7.06-7.65 4.82-3.67 7.41-3.53 13.85.74 1.09.72 2.99 1.8 4.22 2.39l2.24 1.08 2.26-.57c9.08-2.26 16.21-9.58 27.68-28.45.57-.94.8-.73 1.6 1.46 3.15 8.64 8.57 13.52 16.65 15 4.4.8 6.19.63 10.86-1.06 10.32-3.73 20.32-19.77 26.47-42.44.32-1.2.78-2.77 1.01-3.5.23-.74.68-2.31.99-3.5.32-1.2.77-2.84 1.02-3.67.51-1.74 1.21-4.52 1.97-7.83.3-1.29.75-3.16 1.01-4.17.45-1.74.83-3.49 1.95-8.83.26-1.29.73-3.84 1.04-5.67.3-1.83.76-4.53 1.01-6 .98-5.66 1.49-8.79 1.99-12.17 1.35-9.04 1.47-9.94 3.01-21.33.26-1.92.71-5.67 1-8.33s.74-6.64 1-8.84c.74-6.17.79-10.62.14-10.75-.43-.09-5.64 9.52-5.64 10.4 0 .08-.88 2.07-1.95 4.42-1.74 3.83-3.14 7.2-5.86 14.19-2.3 5.9-2.96 9.93-5.69 34.91-.9 8.25-2.15 18-3 23.5-.25 1.65-.71 4.65-1.01 6.67-1.51 10.17-5.94 18.24-11.38 20.73-7.54 3.45-19.07-2-23.48-11.1-2.18-4.51-2.46-5.9-2.42-12.13.04-6.51.26-8.82 2.28-23.67 1.08-7.95 1.51-11.42 2.01-16.17.29-2.75.68-6.27.87-7.83.72-5.87 1.62-18.65 1.59-22.5-.03-4.66-.23-5.63-1.17-5.77-1.2-.17-3.39 4.72-6.91 15.44-3.23 9.82-3.68 11.48-4.37 16.33-.31 2.2-.77 5.42-1.02 7.17-.25 1.74-.7 5.04-.98 7.33-.5 3.93-.91 7.19-2.01 15.83-.83 6.58-1.47 12.24-2 17.67-.91 9.38-2.16 18.79-2.98 22.33-.25 1.1-.64 2.9-.86 4-.75 3.78-2.49 8.9-3.88 11.4-2.32 4.2-6.94 8.4-10.37 9.43-.68.2-1.84.55-2.58.77-2.96.9-5.08.53-11.16-1.93-8.99-3.64-11.6-2.93-20.17 5.48-5.99 5.87-9.63 8.19-14.17 9.01-.82.15-2.4.46-3.5.68-2.92.59-13.24-.31-15.13-1.32-.36-.19-.92-.35-1.23-.35-.72 0-5.58-1.91-7.05-2.77-1.34-.78-1.34-.71.11-4.55 1.29-3.42 1.32-4.78.14-5.84-1.29-1.17-2.23-.47-8.07 6.04-2.9 3.24-7.35 7.15-10.68 9.4-2.32 1.56-9.36 5.72-9.69 5.72-.09 0-2.39 1.07-5.11 2.37-2.72 1.31-5.33 2.5-5.79 2.65-.45.15-2.1.74-3.66 1.32-5.6 2.09-9.19 3.35-10.34 3.63-1.44.36-3.97 1.06-7.66 2.13-1.56.45-3.96 1.07-5.34 1.37-2.34.52-3.62.79-9.5 2-3.91.81-7.8 1.47-12 2.03-2.2.3-5.42.75-7.16 1.01-1.75.26-5.94.71-9.34 1-3.39.29-7.74.67-9.66.84-12.15 1.11-42.46 1.19-52.47.14-25.52-2.66-47.34-8.3-56.2-14.52-4.56-3.19-7.55-9.01-7.44-14.47.02-.73.06-2.77.11-4.52.12-4.59-1.09-6.54-3.21-5.15-1.53 1-2.09 3.03-2.98 10.84-.3 2.65-.76 6.04-1.01 7.52-.26 1.48-.47 3.17-.47 3.75 0 1.07-.58 4.43-1.59 9.23-.86 4.09-.75 11.68.2 14.4 5.25 15 23.61 22.68 59.56 24.9 8.41.53 25.49.47 37.16-.12m-408.82-31.66c-.17-.28 5.37-7.66 12.76-17.02 6.97-8.82 14.32-14.73 19.32-15.53 5.31-.85 12.75 4.91 12.73 9.86-.02 6.07-14.01 16.51-27.49 20.5-1.1.33-2.66.8-3.47 1.05s-1.94.45-2.5.46c-.57 0-2.23.22-3.69.48-3.04.55-7.37.66-7.66.2m743.85-.45c.47-.41 1.25-1.27 1.72-1.91 3.39-4.63 8.74-18.62 11.4-29.83 1.58-6.67 2.08-9.1 3.01-14.5.29-1.74.75-4.29 1-5.67.61-3.32 2.04-11.81 3-17.83.29-1.83.74-4.61 1-6.17.73-4.43 1.44-9.16 2.01-13.33.28-2.11.74-5.41 1.01-7.33 1.64-11.68 2.28-22.85 1.33-23.21-1.22-.47-5.41 6.67-11.18 19.04-2.9 6.2-3.66 7.89-3.66 8.06 0 .09-.21.65-.46 1.22-1.95 4.46-3.53 9.17-3.53 10.55 0 .46-.22 2.56-.49 4.67-.86 6.73-2.8 23.4-4.03 34.67-.29 2.65-.74 6.48-.99 8.5-.26 2.01-.7 5.54-.99 7.83s-.74 5.82-1 7.83c-.27 2.02-.72 5.62-1.01 8-.3 2.39-.69 5.24-.87 6.34-.59 3.48.64 4.86 2.73 3.07m165.21-.56c1.37-1.37 4.64-7.37 6.27-11.51 1.48-3.78 3.48-9.49 4.19-12 .36-1.29.89-3.16 1.18-4.17s.74-2.81 1.01-4 .72-3.14 1-4.33c.58-2.51 1.32-6.29 1.8-9.17.18-1.1.47-2.67.64-3.5s.55-2.92.84-4.67c.29-1.74.74-4.48 1.01-6.08s.71-4.23.97-5.83c.26-1.61.71-4.27.98-5.92.82-4.93 1.47-9.11 2.03-13.17.29-2.11.74-5.25 1-7 2-13.45 3.07-27.28 2.15-27.85-1.5-.92-8.37 11.62-15.36 28.02-3.24 7.6-3.31 7.93-4.77 20.67-.3 2.56-.75 6.46-1.02 8.66-.94 7.84-1.46 12.41-1.99 17.34-.61 5.72-1.31 11.7-2 17-.26 2.01-.7 5.46-.97 7.66-1.19 9.48-1.6 12.54-2.11 15.9-.82 5.4.3 6.81 3.15 3.95M536.78 277.97c12.54-4.24 16.17-5.89 24.72-11.23 13.09-8.17 18.06-14.53 19.35-24.74.1-.83.4-2.92.66-4.67.25-1.74.71-5.45 1.01-8.25 1.72-16.2 6.54-21.35 12.35-13.21 1.81 2.54 2.32 2.6 3.37.41 1.23-2.56 1.64-5.96.95-7.76-1.12-2.93-6.42-6.52-9.63-6.52-3.31 0-6.27 3.91-8.06 10.67-.32 1.19-.77 2.84-1 3.66-.23.83-.67 3.23-.98 5.34-2.13 14.56-2.2 14.97-2.6 15.21-.53.33-1.12-.67-2.46-4.19-2.13-5.61-5.21-10.96-9.83-17.07-5.02-6.64-12.61-8.24-14.8-3.12-1.99 4.65-.2 9.58 4.34 11.91 5.5 2.84 6.67 3.14 7.89 2.04.76-.69 1.36-.2 4.31 3.48 2.81 3.5 4.38 6.42 5.61 10.4.6 1.93 1.44 4.44 1.88 5.58.44 1.13.7 2.31.59 2.61-.36.92-7.74 7.06-12.88 10.7-4.65 3.29-7.37 4.99-13.24 8.29-4.81 2.69-15.33 10.33-15.33 11.13 0 .54.43.46 3.78-.67m615.65-43.33c3.33-2.2 9.24-9.01 11.28-12.99 2.83-5.51 1.02-10.45-5.76-15.73-4.87-3.79-8.49-5.71-9.46-5-.19.13-1.23 1.52-2.31 3.08-2.1 3.02-6.79 8.9-10.37 13-4.65 5.31-4.65 5.26-.22 8.3 1.6 1.1 5.39 3.87 8.41 6.17 3.02 2.29 5.81 4.18 6.19 4.18.38.01 1.39-.45 2.24-1.01m34.03-3.98c2-1.27 6.98-6.2 8.85-8.77 3.84-5.26 4.8-9.81 2.87-13.55-1.81-3.52-6.98-8.06-12.12-10.65-2.48-1.24-3-1.16-4.24.74-1.3 1.96-7.28 9.29-11.58 14.17-3.17 3.6-3.6 4.23-3.51 5.15.11 1.14-.09.95 6.31 5.58 1.9 1.37 5.09 3.81 7.09 5.41 1.99 1.61 3.88 2.93 4.18 2.93.31 0 1.28-.46 2.15-1.01m-292.99-4.56c1.08-.34 2.13-1.03 3.06-1.98 1.62-1.67 1.71-1.69 3.47-.79 3.89 1.99 8.03-.23 9.38-5.02 1.33-4.7.07-13.03-2.18-14.47-1.05-.67-1.3.28-1.23 4.66l.07 4.2-1.16 1.15c-.87.88-1.43 1.15-2.32 1.15-1.65 0-2.35-1.04-3.06-4.57-.96-4.68-1.91-4.93-2.93-.76-.29 1.19-.63 2.91-.75 3.83-.38 2.89-1.9 4.4-5.07 5.03-2.32.47-4.08-2.3-3.58-5.62.14-.96.28-2.42.3-3.24.07-3.39-2.43-.59-3.66 4.09-2.52 9.53 1.67 14.88 9.66 12.34m-88.3-6.54c6.7-3.64 8.8-4.8 12.83-7.06 1.38-.78 3.55-1.98 4.83-2.68 7.86-4.28 12.67-8.53 12.44-10.96-.19-1.87-1.13-1.59-10.47 3.17-15.54 7.91-20.36 10.96-24.32 15.4-2.38 2.67-3.46 5.57-2.07 5.57.24 0 3.28-1.55 6.76-3.44m-646.24-8.2c11.52-3.89 20.9-9.77 24.62-15.44 1.7-2.6 3.44-9.94 3.46-14.63.01-3.37 1.72-9.4 3.08-10.87s3.92-.66 5.09 1.61c1.12 2.17 2.82.14 2.82-3.37 0-3.66-5.18-6.84-8.14-5.01-1.1.68-2.35 2.6-2.9 4.44-1 3.4-1.61 5.96-1.79 7.58-.11 1-.42 3.11-.68 4.66-.27 1.56-.52 3.25-.57 3.76-.18 1.94-.98 1-2.57-3-.78-1.96-4.19-7.53-5.92-9.67-3.81-4.72-8.89-4.88-9.57-.3-.49 3.25.47 4.79 4.27 6.88 1.66.91 2.2 1.05 3.41.88 1.44-.2 1.45-.19 3.08 1.82 2.26 2.8 4.1 6.82 5.27 11.51.3 1.24-8.81 8.45-14.72 11.65-3.28 1.77-11.16 7.22-11.17 7.72 0 .58.71.53 2.93-.22m1009.74-9.3c4.52-3.36 10.35-10.49 12-14.69.71-1.79.56-4.94-.32-6.87-1.57-3.43-8.93-9.66-13.79-11.67-1.5-.62-.78-1.29-6.85 6.34-2.19 2.75-5.56 6.8-7.51 9-4.92 5.57-4.91 5.52-.5 8.64 1.54 1.09 5.1 3.71 7.92 5.83 7.09 5.34 6.67 5.18 9.05 3.42m422.05-10.67c9.13-4.66 26.19-15.35 29.55-18.51 11.73-11.02 19.27-26.26 16.08-32.52-.76-1.48-3.43-3.95-4.59-4.24-4.72-1.19-13.95 5.77-17.96 13.55-1.31 2.54-1.42 7.77-.2 9.73 1.66 2.67 5.38 3.55 7.15 1.68 1.12-1.18 2.95-4.44 3.76-6.7l.64-1.76-1.58-1.47c-.86-.81-1.57-1.76-1.57-2.12 0-2.01 4.92-2.91 6.31-1.15 1.18 1.5.96 4.16-.56 6.79-2.78 4.78-15 15.95-25.19 23.02-13.62 9.44-20.12 14.8-19.39 15.98.54.87 2.62.24 7.55-2.28m-276.9-3.91c7.89-.94 15.82-2.82 19.18-4.54 2.22-1.14 6.49-4.76 9.03-7.65 7.83-8.93 9.21-14.66 4.14-17.14-2.24-1.09-4.09-1.58-12.34-3.29-4.11-.85-9.9-1.25-14.62-1-5.24.28-4.9.04-10.32 7.24-6.31 8.39-6.6 9.32-2.67 8.59 1.42-.27 9.9-.01 16.11.48 5.98.47 12 1.83 12 2.71 0 .3-1.22 1.06-3.08 1.93-1.7.79-5.15 2.43-7.67 3.64-2.53 1.22-5.5 2.6-6.61 3.06-2.35.99-7.44 3.3-8.6 3.91-1.18.61-1.59 1.41-1.06 2.05.54.66 1.09.66 6.51.01m-841.2-1.61c1.96-1.44 5.83-5.38 8.13-8.27 4.01-5.06 5.17-9.36 3.49-13.02-1.51-3.31-6.56-8-12.09-11.23-3.19-1.87-3.34-1.83-5.44 1.32-2.02 3.02-6.18 8.25-11.27 14.16-1.89 2.2-3.44 4.25-3.44 4.55 0 .7 1.25 1.76 6.37 5.36 2.27 1.6 5.63 4.1 7.46 5.56 3.91 3.09 4.52 3.23 6.79 1.57m34-3.88c2.34-1.69 6.3-5.63 8.2-8.15 5.67-7.53 5.76-12.4.37-18.14-2.57-2.72-10.06-7.7-11.6-7.7-.25 0-1.37 1.24-2.49 2.75-2.69 3.65-6.45 8.22-10.61 12.93-4.8 5.45-4.98 6.04-2.24 7.66 1.38.81 12.04 8.84 13.92 10.47 1.65 1.45 2.65 1.49 4.45.18m406.21-.33c.19-.13 2.14-1.18 4.34-2.33 2.2-1.16 5.35-2.86 7-3.77 1.65-.92 3.82-2.12 4.83-2.66s1.98-1.09 2.17-1.23c.18-.14 1.68-.96 3.33-1.84 10.85-5.76 17.5-11.09 17.5-14.03 0-.98-.8-1.57-1.73-1.29-2.64.78-24.95 12.47-29.28 15.33-4.57 3.03-9.54 8.38-10.18 10.95-.34 1.38.68 1.82 2.02.87m187.76-3.08c.65-.81 1.45-5.31 2.92-16.58.87-6.65 2.04-10.7 3.71-12.92 1.46-1.93 4.1-1.29 6.39 1.57 1.38 1.71 2.16 1.74 2.81.1.73-1.84 1.01-4.78.57-5.94-1.27-3.38-6.86-6.09-9.61-4.67-3.18 1.64-5.71 9.84-7.62 24.67-.37 2.8-.9 2.72-2.29-.36-4.12-9.08-7.36-13.84-11.56-16.97-5.17-3.86-8.61-2.29-8.7 3.97l-.04 2.62 1.85 1.73c1.05.97 3.01 2.28 4.49 3.01 2.59 1.26 2.66 1.27 3.62.72s.99-.55 2.13.54c2.56 2.43 4.63 6.24 6.62 12.23 1.99 5.97 3.42 7.88 4.71 6.28m-132.8-11.2c4.6-2.44 11.64-6.67 17.04-10.23 5.72-3.76 12.42-12.14 14.54-18.16 2.21-6.3-.14-11.26-4.88-10.26-4.3.91-9.46 6.11-11.04 11.13-1.06 3.37.87 6.94 3.75 6.94 1.47 0 1.93-.47 3.46-3.54 1.41-2.8 1.41-3.16.04-4.4-1.34-1.21-.35-2.86 1.71-2.86 1.62 0 2.49 1.35 2.26 3.48-.3 2.75-9.93 12.3-17.82 17.69-8.04 5.48-14.18 10.41-14.18 11.38 0 .92 2.08.44 5.12-1.17m699.71-18.02c5.78-1.08 8.16-2.33 11.85-6.26 2.01-2.13 3.86-5.27 5.35-9.1.78-1.99.61-7.79-.28-10.1-1.14-2.91-1.13-2.93 3.03-7.19 4.44-4.54 5.55-6.41 5.64-9.44.13-4.73-4.24-4.65-8.17.15-4.64 5.66-8.79 13.8-9.41 18.46-.24 1.81.17 2.97 2.07 5.85 1.65 2.48-.27 4.74-6.75 7.94-4.93 2.44-6.09 2.86-10.5 3.83-4.63 1.02-6.58 1.87-6.86 3.02-.75 2.95 6.07 4.34 14.03 2.84M475.6 135.12c5.26-2.77 7.86-4.17 8.23-4.45.19-.13 1.31-.77 2.51-1.42 1.19-.64 4.26-2.33 6.83-3.75 2.56-1.42 5.49-3.03 6.5-3.59 7.79-4.27 13.39-10.16 11.19-11.77-.85-.62-1.52-.34-11.38 4.69-16.04 8.19-19.81 10.54-24.7 15.44-2.22 2.22-3.78 4.68-3.78 5.94 0 1.16.61 1.02 4.6-1.09m929.15-24.02c2.67-.94 4.38-2.22 6.5-4.85 2.05-2.53 2.12-2.56 3.45-1.44 3.77 3.17 11.34 2.86 15.21-.63 3-2.71 4.35-6.6 4.66-13.45.45-10.09-2.35-20.73-5.45-20.73-1.75 0-2.23 2.39-1.47 7.3 1.3 8.45-1.38 13.7-7.01 13.7-2.23 0-4.63-3.35-4.64-6.48-.01-1.48-1.38-7.37-1.94-8.33-.84-1.44-1.68-1.32-2.28.31-.98 2.67-2.5 9.07-2.77 11.7-.31 3.06-1.13 4.95-2.73 6.29-2.24 1.89-6.43 3.13-8.91 2.63-3.38-.67-5.14-6.27-3.86-12.29 1.02-4.82.43-8.2-1.24-7.09-1.72 1.14-4.91 8.9-5.74 13.97-1.63 9.88.54 16.98 5.97 19.51 2.23 1.04 9.16.97 12.25-.12m-26.57-34.39c.18-.16 2.37-1.35 4.87-2.65s5.05-2.65 5.67-2.99c.61-.34 2.31-1.27 3.78-2.06s5.89-3.24 9.83-5.45c3.94-2.2 8.29-4.6 9.67-5.34 13.12-7.04 20.91-13.59 21.06-17.71.05-1.36-.39-1.83-1.76-1.84-.78 0-24.21 11.57-28.73 14.21-1.07.61-1.99 1.12-2.05 1.12-.56 0-9.4 5.39-11.86 7.23-7.36 5.51-13.44 12.91-12.54 15.26.21.55 1.55.69 2.06.22';
  function bioCalligraphy(prefix) {
    return '<svg class="bio-calligraphy" viewBox="104 26 1601 405" width="840" height="212" ' +
      'aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="' +
      NAME_CALLIGRAPHY_PATH + '"/></svg>';
  }

  function indexAbout(indent) {
    var e = site.escapeHtml;
    var about = model.about || {};
    var bio = about.bio || {};
    var i = indent;

    /* align-left on both labels, for the reason written into CLAUDE.md:
       `.urdu` sets text-align right, a label inherits it, and above an
       English heading it lands at the far edge of the block. Three of
       these went years without it. */
    var head = stack(i + 2, [
      about.label
        ? '<!-- align-left because the heading under it reads leftwards. Without\n' +
          pad(i + 2) + '     it `.urdu` sets the block right and the label lands at the far\n' +
          pad(i + 2) + '     edge of a 780px column, across from the name it introduces. -->'
        : '',
      about.label ? '<p class="section-label urdu align-left"' + langAttrs(about.label) + '>' +
        e(about.label) + '</p>' : '',
      '<h2>' + e(about.heading || '') + '</h2>',
      about.summary ? '<p' + langAttrs(about.summary) + '>' + e(about.summary) + '</p>' : ''
    ]);

    var facts = (bio.facts || []).map(function (fact) {
      return pad(i + 8) + '<div><dt>' + e(fact.term) + '</dt><dd>' + e(fact.value) + '</dd></div>';
    }).join('\n');

    var panels = (bio.panels || []).map(function (panel) {
      var tag = panel.kind === 'ol' ? 'ol' : panel.kind === 'ul' ? 'ul' : 'div';
      var items = (panel.items || []).map(function (item) {
        return pad(i + 10) + (tag === 'div' ? '<p>' + e(item) + '</p>' : '<li>' + e(item) + '</li>');
      }).join('\n');
      return [
        pad(i + 6) + '<details>',
        pad(i + 8) + '<summary class="urdu"' + langAttrs(panel.title) + '>' + e(panel.title) +
          ' <span class="toggle" aria-hidden="true">+</span></summary>',
        pad(i + 8) + '<' + tag + ' class="urdu"' + langAttrs(panel.title) + '>',
        items,
        pad(i + 8) + '</' + tag + '>',
        pad(i + 6) + '</details>'
      ].filter(Boolean).join('\n');
    }).join('\n\n');

    var pdf = bio.pdf && bio.pdf.url
      ? [
          pad(i + 4) + '<p class="bio-source">',
          pad(i + 6) + '<a class="document-link" href="' + e(bio.pdf.url) + '">',
          pad(i + 8) + e(bio.pdf.label || 'Open the PDF') +
            ' <span data-icon="open" aria-hidden="true"></span>',
          pad(i + 6) + '</a>',
          pad(i + 4) + '</p>'
        ].join('\n')
      : '';

    return [
      pad(i) + introMark(''),
      pad(i) + '<div class="intro-body">',
      head,
      '',
      pad(i + 2) + '<details class="bio" id="bio">',
      pad(i + 4) + '<summary>',
      pad(i + 6) + '<span>',
      bio.openLabelUr
        ? pad(i + 8) + '<span class="section-label urdu align-left"' + langAttrs(bio.openLabelUr) +
          '>' + e(bio.openLabelUr) + '</span>'
        : '',
      pad(i + 8) + '<strong>' + e(bio.openLabel || 'Read the full introduction') + '</strong>',
      pad(i + 6) + '</span>',
      pad(i + 6) + '<span class="toggle" aria-hidden="true">+</span>',
      pad(i + 4) + '</summary>',
      '',
      pad(i + 4) + '<div class="bio-body">',
      pad(i + 6) + '<div class="bio-heading">',
      pad(i + 8) + bioCalligraphy(''),
      bio.nameUr ? pad(i + 8) + '<h3 class="urdu"' + langAttrs(bio.nameUr) + '>' + e(bio.nameUr) + '</h3>' : '',
      bio.byline ? pad(i + 8) + '<p class="bio-byline urdu"' + langAttrs(bio.byline) + '>' + e(bio.byline) + '</p>' : '',
      pad(i + 6) + '</div>',
      '',
      (bio.prose || []).length
        ? [pad(i + 6) + '<div class="bio-prose urdu"' + langAttrs((bio.prose || []).join(' ')) + '>',
           (bio.prose || []).map(function (p) { return pad(i + 8) + '<p>' + e(p) + '</p>'; }).join('\n'),
           pad(i + 6) + '</div>', ''].join('\n')
        : '',
      facts
        ? [pad(i + 6) + '<dl class="bio-facts urdu"' +
             langAttrs((bio.facts || []).map(function (f) { return f.term; }).join(' ')) + '>',
           facts,
           pad(i + 6) + '</dl>', ''].join('\n')
        : '',
      panels ? [pad(i + 4) + '<div class="bio-panels">', panels, pad(i + 4) + '</div>', ''].join('\n') : '',
      pdf,
      pad(i + 4) + '</div>',
      pad(i + 2) + '</details>',
      /* The same introduction has a page of its own now. Without a link
         to it from here the page is an orphan — reachable from the
         sitemap and from nowhere a reader is standing. */
      pad(i + 2) + '<p class="author-onward">',
      pad(i + 4) + '<a class="text-link" href="author/index.html">The full profile ' +
        '<span aria-hidden="true">→</span></a>',
      pad(i + 2) + '</p>',
      pad(i) + '</div>'
    ].filter(function (part) { return part !== ''; }).join('\n');
  }

  function indexContact(indent) {
    var e = site.escapeHtml;
    var contact = model.contact || {};
    return [
      pad(indent) + '<div>',
      stack(indent + 2, [
        contact.label ? '<p class="section-label"' + langAttrs(contact.label) + '>' + e(contact.label) + '</p>' : '',
        '<h2>' + e(contact.heading || '') + '</h2>',
        contact.copy ? '<p' + langAttrs(contact.copy) + '>' + e(contact.copy) + '</p>' : ''
      ]),
      pad(indent) + '</div>',
      pad(indent) + '<a class="button button-dark" id="contact-email" href="#">' +
        e(contact.button || 'Email') + '</a>'
    ].join('\n');
  }

  function indexFooter(indent) {
    var e = site.escapeHtml;
    var footer = model.footer || {};
    return stack(indent, [
      '<span>© <span id="year"></span> ' + e((model.site && model.site.name) || '') + '</span>',
      footer.credit ? '<span' + langAttrs(footer.credit) + '>' + e(footer.credit) + '</span>' : '',
      '<a href="#top">Back to top ↑</a>'
    ]);
  }

  /* ---- Recently added and updated -----------------------------------

     Eight cards, newest first, on a rail that scrolls. The date they are
     ordered by is `updated` where a record has one and `date` where it
     does not — `updated` is stamped as a record is edited, not at publish
     time, because a publish rewrites every page in the library whether or
     not anything about it changed.

     Every part of a card comes from the helper the library row uses for
     the same part — titleMarkup, kindMarkup, metaMarkup, categoryIcon —
     so a card cannot end up saying something different from the row it
     mirrors. That has already happened once on this site, when the kind
     and its English rendering each kept their own copy of a default. */
  var RECENT_MAX = 8;

  /* Fatawa are not in a category, and their drawing is looked up by one.
     The stand-in is what CATEGORY_ICON has always keyed the seal on. */
  var RULINGS_CATEGORY = { id: 'rulings' };

  function recentEntries() {
    return allRecords()
      .filter(function (entry) { return entry.record.updated || entry.record.date; })
      .sort(function (a, b) {
        var x = a.record.updated || a.record.date;
        var y = b.record.updated || b.record.date;
        /* ISO dates sort as text, which is the whole reason for the
           format — no Date object, so no timezone to shift a day by. */
        return x < y ? 1 : x > y ? -1 : 0;
      })
      .slice(0, RECENT_MAX);
  }

  function indexRecent(indent) {
    var e = site.escapeHtml;
    var entries = recentEntries();
    /* Nothing dated yet is not an empty section with a heading over it —
       it is no section. */
    if (!entries.length) return '';
    var i = indent;

    var cards = entries.map(function (entry) {
      var record = entry.record;
      var dir = site.direction(record.language);
      return [
        pad(i + 6) + '<a class="recent-card" href="' + e(site.recordHref(record)) + '">',
        pad(i + 8) + site.categoryIcon(entry.category || RULINGS_CATEGORY, 'recent-mark'),
        pad(i + 8) + '<span class="recent-card-body ' +
          (dir === 'rtl' ? 'reads-rtl' : 'reads-ltr') + '" dir="' + dir + '">',
        pad(i + 10) + site.titleMarkup(record),
        /* Kind and date, on one line, and nothing else. The full meta
           line — format, language, date — wrapped to three lines in a
           280px card and was 114px of a 245px card, taller than the
           title above it. What a card is for is what changed and when;
           what it is made of is the row's job, one section down. */
        pad(i + 10) + '<span class="work-line">' + site.kindMarkup(record) +
          (site.recordWhen(record)
            ? '<span class="record-meta" dir="ltr">' + e(site.recordWhen(record)) + '</span>'
            : '') + '</span>',
        pad(i + 8) + '</span>',
        pad(i + 6) + '</a>'
      ].join('\n');
    }).join('\n');

    return [
      pad(i) + '<section class="recent" id="recent" aria-labelledby="recent-heading">',
      pad(i + 2) + '<div class="section-heading">',
      pad(i + 4) + '<div>',
      pad(i + 6) + '<p class="section-label">Lately</p>',
      pad(i + 6) + '<h2 id="recent-heading">Recently added and updated</h2>',
      pad(i + 4) + '</div>',
      pad(i + 4) + '<p class="section-note">The most recent additions and revisions.</p>',
      pad(i + 2) + '</div>',
      '',
      pad(i + 2) + '<div class="recent-rail" id="recent-rail">',
      pad(i + 4) + '<button class="category-arrow category-arrow-start" type="button" ' +
        'id="recent-back" aria-label="Scroll back" tabindex="-1">‹</button>',
      pad(i + 4) + '<div class="recent-track" id="recent-track">',
      cards,
      pad(i + 4) + '</div>',
      pad(i + 4) + '<button class="category-arrow category-arrow-end" type="button" ' +
        'id="recent-forward" aria-label="Scroll forward" tabindex="-1">›</button>',
      pad(i + 2) + '</div>',
      pad(i) + '</section>'
    ].join('\n');
  }

  var INDEX_BUILDER = {
    nav: indexNav, hero: indexHero, about: indexAbout,
    recent: indexRecent, contact: indexContact, footer: indexFooter
  };

  /* Replaces one region and leaves the rest of the file alone. The indent
     the opening marker itself sits at is given back to the closing one,
     so the block lands where a person would have typed it and the file
     stays readable to whoever opens it on GitHub. */
  function spliceRegion(html, name, build) {
    var open = '<!-- editor:' + name + ' -->';
    var close = '<!-- /editor:' + name + ' -->';
    var start = html.indexOf(open);
    if (start === -1) return null;
    var end = html.indexOf(close, start);
    if (end === -1) return null;
    var lineStart = html.lastIndexOf('\n', start) + 1;
    var indent = /^[ \t]*/.exec(html.slice(lineStart, start))[0];
    /* The body sits at the marker's own indent, not one step in: the
       marker is a comment about the block, not a container around it. */
    var body = build(indent.length);
    return html.slice(0, start + open.length) +
      (body ? '\n' + body + '\n' + indent : '') +
      html.slice(end);
  }

  /* { text } when every region was found, { missing: [names] } otherwise.
     Never both, and never a file with some regions written and some not. */
  function buildIndex(html) {
    var out = String(html);
    var missing = [];
    INDEX_REGIONS.forEach(function (name) {
      var next = spliceRegion(out, name, INDEX_BUILDER[name]);
      if (next === null) { missing.push(name); return; }
      out = next;
    });
    return missing.length ? { missing: missing } : { text: out };
  }

  /* ---- One entry ---- */

  /* ---- Preview as published --------------------------------------------

     The page a publish would write for this record, built by the same
     builder from what is in the form right now — saved or not — and opened
     in a new tab. Nothing is published, saved or marked changed.

     The page lives one folder down and reaches the site with ../ paths, so
     a <base> naming that folder on this origin goes first in <head>: first,
     because the page's own CSP says base-uri 'none', and a policy from a
     <meta> only governs what is parsed after it. The same CSP forbids
     inline style and script, so the banner is plain markup in the HTML
     (a bare line of text if nothing else happens) and this window styles
     it and wires its Dismiss through the DOM, which the CSP does not
     govern. */
  function previewControl(entry) {
    var record = entry.record;
    var wrap = el('div', 'admin-preview');
    var button = el('button', 'button', 'Preview as published');
    button.type = 'button';
    var note = el('p', 'admin-error');
    note.setAttribute('role', 'status');
    wrap.appendChild(button);
    wrap.appendChild(note);

    button.addEventListener('click', function (event) {
      /* The row counts any button pressed in it as an edit to the record.
         Looking at it is not one. */
      event.stopPropagation();
      note.textContent = '';
      var path, html;
      if (isApp(entry)) {
        if (!record.page) { note.textContent = 'This app has no page yet — give it a page path (apps/<id>.html) first.'; return; }
        path = record.page;
        html = buildApp(record, entry);
      } else if (isPost(entry)) {
        if (!record.page) { note.textContent = 'This post has no page yet — give it a page path (posts/<id>.html) first.'; return; }
        if (bodies[record.id] === undefined) {
          note.textContent = 'The writing has not loaded, so there is nothing to preview yet. Wait for it, or open the editor over http.';
          return;
        }
        path = record.page;
        html = buildPost(record, entry);
      } else {
        path = 'works/' + record.id + '.html';
        html = buildWork(record, entry);
      }
      var folder = path.replace(/[^\/]*$/, '');
      var base = new URL(folder, window.location.href).href;
      var banner = '<div id="preview-banner" role="status">Preview — not published ' +
        '<button type="button">Dismiss</button></div>';
      html = html
        .replace(/<head>/i, '<head>\n    <base href="' + site.escapeHtml(base) + '" />')
        .replace(/<title>/i, '<title>Preview · ')
        .replace(/(<body[^>]*>)/i, '$1\n    ' + banner);

      /* A picture added in this tab has no file on the server until the
         publish sends it, so the page's `../files/media/…` would be a
         broken image. The preview draws it from the bytes held here. */
      Object.keys(pendingMedia).forEach(function (mediaPath) {
        var data = 'data:' + mediaType(mediaPath) + ';base64,' + pendingMedia[mediaPath].base64;
        html = html.split('src="../' + mediaPath + '"').join('src="' + data + '"');
      });
      var url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      var win = window.open(url, '_blank');
      if (!win) {
        URL.revokeObjectURL(url);
        note.textContent = 'The browser blocked the preview’s new tab. Allow pop-ups for this page (the icon at the end of the address bar), then press Preview again.';
        return;
      }
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);

      var tries = 0;
      var timer = setInterval(function () {
        tries += 1;
        if (tries > 200) { clearInterval(timer); return; }
        var bar;
        try {
          if (win.closed) { clearInterval(timer); return; }
          if (win.location.href !== url) return;
          bar = win.document.getElementById('preview-banner');
        } catch (err) { return; }
        if (!bar) return;
        clearInterval(timer);
        bar.style.cssText =
          'position:fixed;top:0;left:0;right:0;z-index:2147483647;display:flex;' +
          'justify-content:center;align-items:center;gap:14px;padding:8px 16px;' +
          'background:#a3341f;color:#fff;font:700 14px/1.3 system-ui,sans-serif;' +
          'direction:ltr;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.3)';
        var dismiss = bar.querySelector('button');
        dismiss.style.cssText =
          'font:inherit;font-weight:400;padding:3px 10px;border:1px solid #fff;' +
          'background:transparent;color:#fff;cursor:pointer;border-radius:3px';
        dismiss.addEventListener('click', function () { bar.remove(); });
      }, 50);
    });
    return wrap;
  }

  function buildRow(entry) {
    var record = entry.record;
    var template = document.getElementById('row-template');
    var row = template.content.firstElementChild.cloneNode(true);

    var idCell = row.querySelector('.admin-row-id');
    var titleCell = row.querySelector('.admin-row-title');
    var metaCell = row.querySelector('.admin-row-meta');
    var fields = row.querySelector('.admin-fields');

    if (!originalIds[record.id]) row.classList.add('is-new');

    /* Anything typed or pressed anywhere in this row is a change to this
       record. Delegated here rather than repeated at the twenty places a
       field is built: input and change bubble, and a listener on the row
       cannot be forgotten by whoever adds the twenty-first.

       Not the row's own tools, though. Moving a record up the page or
       into another category changes where it is read, not what it says,
       and the strip is about what was written. */
    var stamp = function (event) {
      if (event.target.closest && event.target.closest('.admin-row-tools')) return;
      touch(record);
    };
    row.addEventListener('input', stamp);
    row.addEventListener('change', stamp);
    row.addEventListener('click', function (event) {
      if (!event.target.closest || !event.target.closest('button')) return;
      stamp(event);
    });

    function refreshSummary() {
      idCell.textContent = record.id || '(no id)';
      titleCell.textContent = record.title || '(no title)';
      applyScript(titleCell, record.language);
      var count = (record.files || []).length;
      metaCell.textContent =
        (entry.category ? entry.category.title : 'Fatwa') +
        ' · ' +
        (isPost(entry)
          ? site.formatDate(record.date) || 'no date'
          : count ? count + (count === 1 ? ' file' : ' files') : 'no file');
    }
    refreshSummary();

    /* id */
    var idField = field('Id', 'permanent — this is the link students have');
    var idInput = textInput(record.id, function (value) {
      record.id = value.trim();
      refreshSummary();
    });
    idField.appendChild(idField.own(idInput));
    var idWarn = el('p', 'admin-error');
    idField.appendChild(idWarn);
    idInput.addEventListener('input', function () {
      idWarn.textContent =
        originalIds[record.id] || !idInput.dataset.was
          ? ''
          : 'Renaming an id breaks every link already shared to it.';
    });
    idInput.dataset.was = record.id || '';
    fields.appendChild(idField);

    /* language — three buttons rather than a dropdown. A dropdown hides
       two of three choices behind a click and shows the chosen one as a
       word; these show all three, each set in the script it names, so the
       answer to "which is Nastaleeq" is on the screen. */
    var languageChanged = [];
    var langField = field('Language', 'sets the font and the direction of everything below');
    langField.appendChild(
      langField.group(
        chipGroup(
          LANGUAGES.map(function (option) {
            return { value: option.value, text: option.label, cls: option.cls };
          }),
          record.language || 'en',
          function (value) {
            record.language = value;
            applyScript(titleInput, record.language);
            refreshSummary();
            languageChanged.forEach(function (fn) { fn(value); });
            markDirty();
          }
        )
      )
    );
    fields.appendChild(langField);

    /* kind — the labels already in use, as buttons, and a box for a new
       one. It was a bare text field, which means knowing the vocabulary
       by heart and matching it letter for letter or ending up with two
       spellings of رسالہ in the library. */
    var kindField = field('Kind', 'the small Urdu label above the title');
    var kindInput = textInput(record.kind, function (value) {
      record.kind = value.trim() || undefined;
      kindChips.select(record.kind);
    });
    applyScript(kindInput, 'ur');
    kindInput.placeholder = 'or type another';
    var kindChips = chipGroup(
      kindsInUse().map(function (kind) { return { value: kind, text: kind, cls: 'urdu' }; }),
      record.kind,
      function (value) {
        record.kind = value || undefined;
        kindInput.value = value || '';
        markDirty();
      },
      true
    );
    kindField.appendChild(kindField.group(kindChips));
    kindField.appendChild(kindField.own(kindInput));
    fields.appendChild(kindField);

    /* title */
    var titleField = field('Title');
    var titleInput = textInput(record.title, function (value) {
      record.title = value;
      refreshSummary();
    });
    applyScript(titleInput, record.language);
    titleField.appendChild(titleField.own(titleInput));
    fields.appendChild(titleField);

    /* The line under the title, on the page and nowhere else. It is not
       the description: the description is what a share card and a search
       result show, and it is written for somebody who has not opened the
       piece. This is written for somebody who has. */
    var subtitleField = field('Standfirst',
      'the line under the title on the page — optional, and kept out of the share card and the library row');
    var subtitleInput = textInput(record.subtitle, function (value) {
      record.subtitle = value.trim() || undefined;
    });
    applyScript(subtitleInput, record.language);
    subtitleField.appendChild(subtitleField.own(subtitleInput));
    fields.appendChild(subtitleField);
    languageChanged.push(function (language) { applyScript(subtitleInput, language); });

    /* The standfirst in Urdu, beside the one above it rather than instead
       of it. A record whose language is English can still be a thing with
       an Urdu name — the four-cases chart is three English sheets and
       three Urdu ones, and `ایک نظر میں` is what the author calls it. The
       field above takes the *piece's* script and so can only ever hold
       one of the two; this is the same pair `description` and
       `descriptionUr` have always been. */
    /* Only where `buildWork` writes the page. A post is one language and
       reaches its other half through `alsoIn`, which is a whole second
       page rather than a second line, and an app's page is built by
       `buildApp`, which does not write this either — so on either of those
       the box would take a value and the page would throw it away. That is
       the fault the Standfirst box itself had for months, the other way
       round, and this file says plainly what it costs: a field the form
       offers and the page ignores is a button that does not do what it
       says.

       Keeping it off a post also keeps the writing box near the top of the
       row, which `test/editor.mjs` measures and which is how this was
       caught — 359px against a 300px bar, for a control a post can never
       use. */
    var subtitleUrField = null;
    if (!isPost(entry) && !isApp(entry)) {
      subtitleUrField = field('Standfirst (Urdu)',
        'the same line in Urdu — for a record that has a name in both');
      var subtitleUrInput = textInput(record.subtitleUr, function (value) {
        record.subtitleUr = value.trim() || undefined;
      });
      applyScript(subtitleUrInput, 'ur');
      subtitleUrField.appendChild(subtitleUrField.own(subtitleUrInput));
      fields.appendChild(subtitleUrField);
    }

    /* description — both languages; either may be left empty */
    var descField = field('Description (English)', 'one or two lines — this is what search and Google read');
    var descArea = textArea(record.description, function (value) {
      record.description = value.trim() || undefined;
    });
    descField.appendChild(descField.own(descArea));
    fields.appendChild(descField);

    var descUrField = field('Description (Urdu)', 'the same in Urdu — shown above the English on an Urdu work');
    var descUrBox = textArea(record.descriptionUr, function (value) {
      record.descriptionUr = value.trim() || undefined;
    });
    applyScript(descUrBox, 'ur');
    descUrField.appendChild(descUrField.own(descUrBox));
    fields.appendChild(descUrField);

    /* The background to the question, on the record's own page. A fatwa
       answers something, and the thing it answers is often a situation
       rather than a sentence — who is asking, and why now. That did not
       fit anywhere: a description is one line written for somebody who has
       *not* opened the piece, and a work has no writing of its own the way
       a post does, because a work's words live in its PDF.

       Several paragraphs, so it is an array in `content.js` the way
       `about.bio.prose` already is, and a blank line between them here.
       Not a rich-text box: this is the author's prose with no marks in it,
       and the writing box exists for a piece that needs them.

       Offered only where `buildWork` writes the page, the same gate the
       Urdu standfirst above it takes and for the same reason: nothing
       renders a background on a post or an app, so the box would take
       prose, `writeRecord` would store it in `content.js`, and the page
       would never show it. That shipped — the rule about a field the form
       offers and the page ignoring it, broken three fields below where it
       had just been written down. */
    var bgField = null;
    var bgUrField = null;
    if (!isPost(entry) && !isApp(entry)) {
      bgField = field('Background (English)',
        'what the question comes out of — a paragraph or more, blank line between them');
      var bgArea = textArea(joinParagraphs(record.background), function (value) {
        var list = splitParagraphs(value);
        record.background = list.length ? list : undefined;
      });
      bgField.appendChild(bgField.own(bgArea));
      fields.appendChild(bgField);

      bgUrField = field('Background (Urdu)', 'the same in Urdu');
      var bgUrArea = textArea(joinParagraphs(record.backgroundUr), function (value) {
        var list = splitParagraphs(value);
        record.backgroundUr = list.length ? list : undefined;
      });
      applyScript(bgUrArea, 'ur');
      bgUrField.appendChild(bgUrField.own(bgUrArea));
      fields.appendChild(bgUrField);
    }

    /* tags — one pill each, with its own ×. A single comma-separated line
       meant deleting one tag by counting commas, and a stray comma inside
       a tag silently made two. */
    var tagField = field('Tags', 'for browsing and for the search — press Enter after each');
    var tagsBoxEl = tagBox(record);
    tagField.appendChild(tagField.group(tagsBoxEl));
    fields.appendChild(tagField);

    /* Pasting the piece in is also the first and cheapest chance to fill
       in what search and sharing read — but only ever into what's still
       blank. A description or a tag typed by hand is never overwritten,
       pasted once or pasted again. */
    function autoFillFromPaste(pastedText) {
      var rtl = record.language === 'ur' || record.language === 'ar';
      var target = rtl ? descUrBox : descArea;
      if (!target.value.trim()) {
        var description = suggestDescription(pastedText);
        if (description) {
          target.value = description;
          target.dispatchEvent(new Event('input'));
        }
      }
      if (!(record.tags || []).length) {
        var tags = suggestTags(pastedText);
        if (tags.length) tagsBoxEl.addTags(tags);
      }
    }

    /* date — posts want one; anything else may have one */
    var dateField = field('Date', 'YYYY-MM-DD, or leave empty');
    var dateInput = textInput(record.date, function (value) {
      record.date = value.trim() || undefined;
    });
    dateInput.type = 'date';
    dateField.appendChild(dateField.own(dateInput));
    fields.appendChild(dateField);

    /* The same piece in the other language. A menu rather than a typed
       id, because an id typed twice is an id typed wrong once — and
       picking here writes the field on *both* records, so the two can
       never point at each other by halves. Clearing it clears both.

       Out here rather than inside the isPost branch, where it sat while
       the comment said "a work has its own file to download and is not a
       translation of anything". The vegetarianism ruling is a translation
       of itself in two languages, and a fatwa never saw this control at
       all — so the field it needed could not be set from the editor. Any
       record is offered now; `problems()` still refuses a pairing between
       two records in the same language, which is the mistake this opens
       the door to. */
    var altField = field('Also in', 'the same piece in another language — sets both sides');
    var altSelect = document.createElement('select');
    var altNone = document.createElement('option');
    altNone.value = ''; altNone.textContent = 'Not paired';
    altSelect.appendChild(altNone);
    allRecords().forEach(function (other) {
      if (other.record.id === record.id || !other.record.id) return;
      var option = document.createElement('option');
      option.value = other.record.id;
      option.textContent = other.record.title || other.record.id;
      altSelect.appendChild(option);
    });
    altSelect.value = record.alsoIn || '';
    altSelect.addEventListener('change', function () {
      /* Let go of whoever this record used to name, or that one is left
         pointing back at a record that no longer answers. */
      var had = record.alsoIn ? relatedOf(record.alsoIn) : null;
      if (had && had.record.alsoIn === record.id) {
        had.record.alsoIn = undefined;
        touch(had.record);
      }
      record.alsoIn = altSelect.value || undefined;
      var now = record.alsoIn ? relatedOf(record.alsoIn) : null;
      if (now) { now.record.alsoIn = record.id; touch(now.record); }
      touch(record);
      markDirty();
      render();
    });
    altField.appendChild(altField.own(altSelect));
    fields.appendChild(altField);

    /* Another record this one points at — a chart naming the ruling it
       summarises, say. Out here rather than inside the isPost branch
       where `Also in` lives, because any record can point at any other:
       that one pairs two translations of one piece and only a post is
       ever a translation of anything.

       A menu for the same reason that one is a menu — an id typed twice
       is an id typed wrong once — but it writes one side only, and the
       comment in buildWork says why that is right here rather than an
       oversight. Every other record is offered, including the one this
       record was made from, because there is no rule about which way a
       reference may run. */
    var seeField = field('See also', 'another record this one points at — one way');
    var seeSelect = document.createElement('select');
    var seeNone = document.createElement('option');
    seeNone.value = ''; seeNone.textContent = 'Nothing';
    seeSelect.appendChild(seeNone);
    allRecords().forEach(function (other) {
      if (other.record.id === record.id || !other.record.id) return;
      var option = document.createElement('option');
      option.value = other.record.id;
      option.textContent = other.record.title || other.record.id;
      seeSelect.appendChild(option);
    });
    seeSelect.value = record.seeAlso || '';
    seeSelect.addEventListener('change', function () {
      record.seeAlso = seeSelect.value || undefined;
      touch(record);
      markDirty();
      render();
    });
    seeField.appendChild(seeField.own(seeSelect));
    fields.appendChild(seeField);

    /* An app is neither a page of writing nor a record of a file: it is a
       link, a version, a list of what is new and the platforms it runs
       on. Written as prose it would be an essay about an app; as fields
       it is an app page, and the next one is a form to fill in. */
    if (isApp(entry)) {
      var app = record.app;

      var appPageField = field('Page', 'the file this app’s page lives in');
      var appPageInput = textInput(record.page, function (value) {
        record.page = value.trim() || undefined;
      });
      appPageInput.placeholder = 'apps/name-of-app.html';
      appPageField.appendChild(appPageField.own(appPageInput));
      fields.appendChild(appPageField);

      var appField = field('The app', 'where it opens, and which version this is');
      var urlInput = textInput(app.url, function (value) { app.url = value.trim(); });
      urlInput.placeholder = 'https://…';
      urlInput.setAttribute('aria-label', 'Where the app opens');
      appField.appendChild(appField.own(urlInput));
      fields.appendChild(appField);

      var versionField = field('Version');
      var versionInput = textInput(app.version, function (value) {
        app.version = value.trim() || undefined;
      });
      versionInput.placeholder = '2';
      versionField.appendChild(versionField.own(versionInput));
      fields.appendChild(versionField);

      bound(fields, app, 'nameUr', 'The app’s name in Urdu');
      bound(fields, app, 'tagline', 'The line under the title');
      bound(fields, app, 'taglineUr', 'The same line in Urdu');
      bound(fields, app, 'cta', 'The line under the button', 'what to do next — shown under Open the app');

      if (!app.platforms) app.platforms = [];
      repeatable(fields, 'Runs on', 'one per platform — Apple, Android, Windows',
        app.platforms, '+ Add a platform',
        function (line, item, index) {
          var input = textInput(app.platforms[index], function (value) {
            app.platforms[index] = value;
          });
          input.setAttribute('aria-label', 'Platform ' + (index + 1));
          line.appendChild(input);
          return true;
        },
        function () { return ''; });

      bound(fields, app, 'presentedBy', 'Presented by', 'پیشکش — the body putting it out');
      bound(fields, app, 'preparedBy', 'Prepared by', 'تیار کردہ — the person who built it');

      /* تصدیق. Who checked it, and what they hold — on a page about
         zakāt this is the part a reader most needs, so it is a field and
         not a sentence somebody has to remember to type. */
      if (!app.verifiedBy) app.verifiedBy = [];
      repeatable(fields, 'Verified by', 'تصدیق — a name, then what they hold',
        app.verifiedBy, '+ Add a name',
        function (line, one) {
          line.appendChild(lineInput(one, 'name', '', 'Name'));
          line.appendChild(lineInput(one, 'title', '', 'What they hold'));
        },
        function () { return { name: '', title: '' }; });

      if (!app.whatsNew) app.whatsNew = [];
      repeatable(fields, 'What’s new', 'one per line, in whichever script it is written in',
        app.whatsNew, '+ Add a line',
        function (line, item, index) {
          var input = textInput(app.whatsNew[index], function (value) {
            app.whatsNew[index] = value;
          });
          input.setAttribute('aria-label', 'What is new, line ' + (index + 1));
          var follow = function () { applyScript(input, scriptOf(input.value, 'ur') || 'en'); };
          follow();
          input.addEventListener('input', follow);
          line.appendChild(input);
          return true;
        },
        function () { return ''; });

      return finish();
    }

    /* A post is a page of writing. Everything else is a record of a file.
       The row shows one or the other, never both. */
    if (isPost(entry)) {
      var pageField = field('Page', 'the file this post lives in');
      var pageInput = textInput(record.page, function (value) {
        record.page = value.trim() || undefined;
      });
      pageInput.placeholder = 'posts/' + (record.id || 'slug') + '.html';
      pageField.appendChild(pageField.own(pageInput));
      fields.appendChild(pageField);

      var bodyField = field(
        'The writing',
        'type it as it should read, or paste a WhatsApp message — a *line like this* becomes a Heading, ' +
          'a _line like this_ or one starting with > becomes a Quote'
      );
      var writing = writingBox(record, markDirty, autoFillFromPaste);
      writing.setLanguage(record.language);
      writing.setText(bodies[record.id] || '');
      /* The canvas already names itself — aria-label="The writing", set in
         writingBox — so this only wraps the toolbar and the note into the
         same announced group rather than relabelling the canvas. */
      bodyField.appendChild(bodyField.group(writing.node));
      var bodyNote = el('p', 'hint');
      bodyField.appendChild(bodyNote);

      /* Import a Word file. The converter lives in docx-import.js and runs
         here, in the browser — the Worker never sees the .docx. What it
         could not keep is listed under the button, not dropped quietly. */
      var wordRow = el('div', 'word-import');
      var wordButton = el('button', 'button', 'Import a Word file');
      wordButton.type = 'button';
      var wordInput = document.createElement('input');
      wordInput.type = 'file';
      wordInput.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      wordInput.hidden = true;
      var wordReport = el('div', 'hint word-report');
      wordReport.setAttribute('role', 'status');
      wordButton.addEventListener('click', function () { wordInput.click(); });
      wordInput.addEventListener('change', function () {
        var file = wordInput.files && wordInput.files[0];
        wordInput.value = '';
        if (!file) return;
        wordReport.textContent = 'Reading ' + file.name + '…';
        if (!window.DocxImport) { wordReport.textContent = 'The Word importer did not load. Reload this page and try again.'; return; }
        file.arrayBuffer().then(window.DocxImport.convert).then(function (result) {
          if (!result.text) { wordReport.textContent = 'That file has no words in it.'; return; }
          if ((bodies[record.id] || '').trim() &&
              !window.confirm('Replace the writing in this piece with ' + file.name + '?')) {
            wordReport.textContent = ''; return;
          }
          /* Word's pictures go where they stood, shrunk and named
             <id>-<n>; what could not be drawn is said by name below. */
          if (!(result.images || []).length && !/\[picture \d+\]/.test(result.text)) return result;
          wordReport.textContent = 'Placing the pictures from ' + file.name + '…';
          return placeWordPictures(record.id, result).then(function (placed) {
            result.text = placed.text;
            result.blocks = placed.text.split(/\n\n/).length;
            result.pictures = placed;
            if (placed.failed.length) {
              result.report = result.report.concat([{ n: placed.failed.length,
                label: 'pictures that could not be placed, left as [picture N] where they stood: ' +
                  placed.failed.join('; ') }]);
            }
            return result;
          });
        }).then(function (result) {
          if (!result) return;
          bodies[record.id] = result.text;
          writing.setText(result.text);
          markDirty();
          wordReport.textContent = 'Imported ' + result.blocks + ' paragraphs from ' + file.name + '.' +
            (result.pictures && result.pictures.placed
              ? ' ' + result.pictures.placed + (result.pictures.placed === 1 ? ' picture' : ' pictures') +
                ' placed, to be published with the page.'
              : '') +
            (result.language && result.language !== (record.language || 'en')
              ? ' This file reads as ' + result.language + ' but the record’s Language is ' + (record.language || 'en') + ' — set Language to match, or its lines will take the wrong face.'
              : '') +
            (result.report.length ? ' Not kept:' : ' Everything in it was kept.');
          if (result.report.length) {
            var list = el('ul');
            result.report.forEach(function (r) { list.appendChild(el('li', '', r.n + ' × ' + r.label)); });
            wordReport.appendChild(list);
          }
        }).catch(function (error) {
          wordReport.textContent = error && error.message ? error.message : 'That file could not be read. Save it from Word as .docx and try again.';
        });
      });
      /* Insert picture: a seal, a stamp, a signature, calligraphy. Shrunk
         here (see shrinkPicture) and held until a publish carries it to
         files/media/<id>/. It goes in after the line the caret was on
         when the button was pressed, or at the end. */
      var pictureButton = el('button', 'button', 'Insert picture');
      pictureButton.type = 'button';
      var pictureInput = document.createElement('input');
      pictureInput.type = 'file';
      pictureInput.accept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
      pictureInput.hidden = true;
      pictureInput.className = 'picture-input';
      var pictureAfter = null;
      pictureButton.addEventListener('click', function () {
        pictureAfter = writing.caretBlock();
        pictureInput.click();
      });
      pictureInput.addEventListener('change', function () {
        var file = pictureInput.files && pictureInput.files[0];
        pictureInput.value = '';
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type || '') && !/\.(jpe?g|png|webp)$/i.test(file.name || '')) {
          wordReport.textContent = file.name + ' is not a JPEG, PNG or WebP picture. Save it as one of those and try again.';
          return;
        }
        wordReport.textContent = 'Shrinking ' + file.name + '…';
        addPicture(record.id, file, file.name.replace(/\.[^.]*$/, '')).then(function (block) {
          writing.insertBlocks(block, pictureAfter);
          var size = mediaSizes[block.slice(4, -1)];
          wordReport.textContent = 'Inserted ' + file.name + (size ? ' at ' + size.width + ' × ' + size.height : '') +
            '. Tap the picture to give it a caption. It is published with the page.';
        }).catch(function (error) {
          wordReport.textContent = error && error.message ? error.message
            : 'That picture could not be read. Save it as a JPEG or PNG and try again.';
        });
      });
      wordRow.appendChild(wordButton);
      wordRow.appendChild(pictureButton);
      wordRow.appendChild(wordInput);
      wordRow.appendChild(pictureInput);
      wordRow.appendChild(wordReport);
      bodyField.appendChild(wordRow);
      fields.appendChild(bodyField);

      languageChanged.push(function (language) { writing.setLanguage(language); });

      /* An existing post keeps its words in its own file, so they have to
         be read back before they can be edited. Over file:// the browser
         refuses, and the box stays empty rather than silently wiping the
         post on export. */
      /* A draft this device kept is OFFERED, never applied. It is shown
         below the writing rather than swapped into it, so what the box
         holds always matches what a publish would send until the author
         says otherwise. `offerDraft` is called once the committed text is
         known, because "differs" cannot be decided before then. */
      var draftRow = el('div', 'draft-offer');
      draftRow.hidden = true;
      bodyField.appendChild(draftRow);

      function offerDraft(committed) {
        var draft = readDraft(record.id);
        if (!draft) return;
        /* Identical to what is published is not a decision to put to
           anybody — it is just a stale copy, so it goes. */
        if (draft.body === committed) { dropDraft(record.id); return; }
        draftRow.hidden = false;
        draftRow.appendChild(el('span', 'draft-offer-text',
          'This device has unpublished writing for this piece' +
          (draft.at ? ', last edited ' + new Date(draft.at).toLocaleString() : '') + '.'));
        var restore = el('button', 'button draft-restore', 'Restore it');
        restore.type = 'button';
        restore.addEventListener('click', function () {
          bodies[record.id] = draft.body;
          writing.setText(draft.body);
          markDirty();
          draftRow.hidden = true;
        });
        var discard = el('button', 'text-link draft-discard', 'Discard it');
        discard.type = 'button';
        discard.addEventListener('click', function () {
          dropDraft(record.id);
          draftRow.hidden = true;
        });
        draftRow.appendChild(restore);
        draftRow.appendChild(discard);
      }

      if (record.page && bodies[record.id] === undefined) {
        bodyNote.textContent = 'Loading the current text…';
        fetch(record.page)
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.text();
          })
          .then(function (html) {
            var parsed = new DOMParser().parseFromString(html, 'text/html');
            var article = parsed.getElementById('post-body');
            bodies[record.id] = article ? htmlToBody(article) : '';
            /* This is the committed text arriving, not an edit. Without it,
               merely OPENING a post would mark it changed and put its page
               and its card into every later publish. */
            rebaseRecord(record.id);
            writing.setText(bodies[record.id]);
            bodyNote.textContent = '';
            offerDraft(bodies[record.id]);
          })
          .catch(function () {
            bodies[record.id] = undefined;
            bodyNote.textContent =
              'Could not read ' + record.page + ' — open this editor over http, not from a file, to edit an existing post. Leaving this empty will not change the post.';
            /* The page could not be read, so there is nothing to compare
               against — and that is exactly when a draft is worth most,
               since the box is otherwise empty. Offered against '' so any
               kept writing is offered rather than lost. */
            offerDraft('');
          });
      } else {
        offerDraft(bodies[record.id] || '');
      }
      /* A ruling written here still has its signed PDF to keep: it goes on
         to the Files field below rather than stopping at the writing. */
      if (entry.category) return finish();

      /* Its signature, as fields — printed under the writing as a block
         of its own. Only here, on a ruling with a page: a ruling that is
         only a PDF has a page that would ignore them. The empty shape is
         made for the form; `fatwaFields` keeps none of it until something
         is typed. */
      if (!record.fatwa) record.fatwa = {};
      var fatwa = record.fatwa;
      if (!fatwa.writtenBy) fatwa.writtenBy = {};
      if (!fatwa.endorsedBy) fatwa.endorsedBy = [];
      bound(fields, fatwa, 'number', 'Fatwa number', 'as on the signed paper, e.g. TF-2034');
      bound(fields, fatwa, 'dateHijri', 'Hijri date', 'typed as on the signed paper — never worked out, since the moon decides it');
      var writer = field('Written by', 'كتبه — name, what they hold, and where');
      var writerBox = el('div', 'admin-files');
      var writerLine = el('div', 'admin-file');
      writerLine.appendChild(lineInput(fatwa.writtenBy, 'name', '', 'Name of the one who wrote it'));
      writerLine.appendChild(lineInput(fatwa.writtenBy, 'title', '', 'What they hold'));
      writerLine.appendChild(lineInput(fatwa.writtenBy, 'institution', '', 'Institution'));
      writerBox.appendChild(writerLine);
      writer.appendChild(writer.group(writerBox));
      fields.appendChild(writer);
      repeatable(fields, 'Endorsed by', 'الجواب صحيح — a name, then what they hold',
        fatwa.endorsedBy, '+ Add a name',
        function (line, one) {
          line.appendChild(lineInput(one, 'name', '', 'Name'));
          line.appendChild(lineInput(one, 'title', '', 'What they hold'));
        },
        function () { return { name: '', title: '' }; });
    }

    /* A fatwa written here. A ruling is a record of its signed PDF until
       it is given a page of its own; with one it is built like a post —
       the writing box, Word import, tables, pictures — and still listed
       among the rulings (buildPost knows a record with no category is a
       ruling). This is the switch, so the author never has to type a path
       into content.js. Outstanding item 2, decided the way the insurance
       fatwa already proved: the words live in posts/<id>.html, exactly as
       a post's do, and a work's page stays purely derived. */
    var writeHere = null;
    if (!entry.category && !record.page && !record.app) {
      writeHere = el('div', 'admin-write-here');
      var writeButton = el('button', 'button', 'Write this fatwa here');
      writeButton.type = 'button';
      writeHere.appendChild(writeButton);
      writeHere.appendChild(el('p', 'hint',
        'Gives it a page of its own, with the writing box and Import a Word file. The signed PDF stays as its download.'));
      writeButton.addEventListener('click', function (event) {
        event.stopPropagation();
        if (!record.id) { window.alert('Give this fatwa an Id first — it becomes the page’s address.'); return; }
        if ((record.files || []).length && !window.confirm(
          'This fatwa is already published as works/' + record.id + '.html. Its page will move to posts/' + record.id +
          '.html; the old address keeps the last page it had. Continue?')) return;
        record.page = 'posts/' + record.id + '.html';
        bodies[record.id] = '';
        markDirty();
        render();
        revealRow(record.id);
      });
    }

    /* files */
    var filesField = field('Files', 'label, then the path under files/ — leave empty for “not published yet”');
    var filesBox = el('div', 'admin-files');
    filesField.appendChild(filesField.group(filesBox));

    function drawFiles() {
      filesBox.textContent = '';
      (record.files || []).forEach(function (file, index) {
        var line = el('div', 'admin-file');
        /* Through lineInput, so a label follows the script it is written
           in — the same as every other box in the editor. These did not:
           six chart labels written in Urdu were set in DM Sans and
           running left to right, in the oldest field here. */
        var label = lineInput(file, 'label', 'Urdu PDF', 'Label for this file');
        var url = lineInput(file, 'url', 'files/booklets-authored/name.pdf',
          'Address of this file', trimmed);
        var remove = el('button', 'text-link admin-danger', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          record.files.splice(index, 1);
          if (!record.files.length) record.files = undefined;
          drawFiles();
          refreshSummary();
          markDirty();
        });
        line.appendChild(label);
        line.appendChild(url);
        line.appendChild(remove);
        filesBox.appendChild(line);

        if (site.isImage(file.url)) {
          var previewLine = el('div', 'admin-file');
          previewLine.appendChild(el('span', 'hint', 'Preview image'));
          var preview = lineInput(file, 'preview', 'optional lighter copy to show on the page',
            'Preview image address, optional', trimmedOrGone);
          previewLine.appendChild(preview);
          previewLine.appendChild(el('span'));
          filesBox.appendChild(previewLine);
        }
      });

      var add = el('button', 'text-link', '+ Add a file');
      add.type = 'button';
      add.addEventListener('click', function () {
        if (!record.files) record.files = [];
        record.files.push({ label: '', url: '' });
        drawFiles();
        refreshSummary();
        markDirty();
      });
      filesBox.appendChild(add);
    }
    drawFiles();
    fields.appendChild(filesField);

    return finish();

    /* Shared tail: the controls every row has, whether it is a post or a
       record of a file. */
    function finish() {
    var tools = el('div', 'admin-row-tools');

    if (entry.category) {
      var moveField = field('Category');
      var moveSelect = document.createElement('select');
      (model.categories || []).forEach(function (category) {
        var option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.title;
        moveSelect.appendChild(option);
      });
      moveSelect.value = entry.category.id;
      moveSelect.addEventListener('change', function () {
        var target = model.categories.filter(function (c) { return c.id === moveSelect.value; })[0];
        if (!target) return;
        entry.list.splice(entry.index, 1);
        if (!target.works) target.works = [];
        target.works.push(record);
        markDirty();
        render();
      });
      moveField.appendChild(moveField.own(moveSelect));
      fields.appendChild(moveField);
    }

    var up = el('button', 'text-link', '↑ Move up');
    up.type = 'button';
    up.addEventListener('click', function () {
      if (entry.index === 0) return;
      entry.list.splice(entry.index - 1, 0, entry.list.splice(entry.index, 1)[0]);
      markDirty();
      render();
    });
    var down = el('button', 'text-link', '↓ Move down');
    down.type = 'button';
    down.addEventListener('click', function () {
      if (entry.index >= entry.list.length - 1) return;
      entry.list.splice(entry.index + 1, 0, entry.list.splice(entry.index, 1)[0]);
      markDirty();
      render();
    });
    var remove = el('button', 'text-link admin-danger', 'Delete this entry');
    remove.type = 'button';
    remove.addEventListener('click', function () {
      if (!window.confirm('Delete “' + (record.title || record.id) + '”?\n\nAnyone holding a link to it will see “That work isn’t here.”')) return;
      entry.list.splice(entry.index, 1);
      markDirty();
      render();
    });
    tools.appendChild(up);
    tools.appendChild(down);
    tools.appendChild(remove);
    fields.appendChild(tools);

    /* Built in one order and best met in another. A row is opened to
       write, or to fix a title — not to look at the id, which is
       permanent and set once, and was nonetheless the first thing on
       screen every time. On a phone the writing box was the tenth field
       down: nine to scroll past before reaching the thing the row was
       opened for.

       So the writing sits under the language that decides its script and
       the title it belongs to, and everything settled once — the id, the
       file it lives in, where it sits in the library — goes to the
       bottom. Re-appending an element moves it rather than copying it,
       so this is the order itself. The conditional ones are simply
       absent on a record that has none. */
    /* A field this list forgets floats to the top, and one did. `alsoIn`
       was added after the order was written, so the cross-language
       pairing menu — the least-used control on a post — sat above the
       Language and Title fields, 81px of the 248px between the row's
       summary and the writing box. Nothing was wrong with either the
       field or the list; the list simply did not know about it.

       The same shape as a new field missing from `writeRecord`, so it
       gets the same answer: the named order first, then **anything else
       still in the box**, which lands a forgotten field at the bottom
       rather than the top. The bottom is where a field nobody has
       thought about belongs. */
    var order = [langField, titleField, subtitleField, subtitleUrField, bodyField,
      altField, descField, descUrField, bgField, bgUrField, tagField, kindField,
      dateField, seeField, writeHere, filesField, pageField,
      idField, moveField, tools].filter(Boolean);
    Array.prototype.slice.call(fields.children).forEach(function (part) {
      if (order.indexOf(part) === -1) order.push(part);
    });
    order.forEach(function (part) { fields.appendChild(part); });
    /* Under the writing, where a piece is finished — not above the title:
       there it pushed the writing box past 300px from the top of a row on
       a phone, which test/editor.mjs guards. A record with no writing box
       gets it after the description fields instead. */
    var previewAfter = bodyField || descUrField || descField || titleField;
    fields.insertBefore(previewControl(entry), previewAfter ? previewAfter.nextSibling : null);

    return row;
    }
  }

  /* ---- Site & About ---------------------------------------------------

     Everything on the homepage that is not a record: the site's name and
     address, the header links, the hero, the author's introduction and
     the whole of the bio behind it, the contact lines, the footer credit,
     and each category's own name, blurb and drawing.

     All of it was typed into index.html and content.js by hand until now
     — the introduction included, which is the piece anyone would want to
     change and the one thing no form could reach. It is one panel above
     the library, built from the same three helpers a record's row is
     built from, so there is nothing new about how it behaves and a phone
     gets the same one-column stack it already gets everywhere here. */

  /* Which of these were open. render() runs again on every reorder, and
     a panel that shut itself each time would be unusable to reorder
     anything with. */
  var openBlocks = {};

  function block(title, note) {
    var row = el('details', 'admin-row admin-row-plain');
    row.open = !!openBlocks[title];
    row.addEventListener('toggle', function () { openBlocks[title] = row.open; });
    var summary = document.createElement('summary');
    summary.appendChild(el('span', 'admin-row-title', title));
    summary.appendChild(el('span', 'admin-row-meta', note || ''));
    var toggle = el('span', 'toggle', '+');
    toggle.setAttribute('aria-hidden', 'true');
    summary.appendChild(toggle);
    row.appendChild(summary);
    row.fields = el('div', 'admin-fields');
    row.appendChild(row.fields);
    return row;
  }

  /* A labelled box bound to one key of one object — which is what nearly
     every field in this panel is. The script follows what is typed, the
     same way a record's title does, so an Urdu line is in Nastaleeq and
     reading right to left while it is being written and not only after. */
  function bound(fields, object, key, label, hint, big) {
    var wrap = field(label, hint);
    var control = big
      ? textArea(object[key], function (value) { object[key] = value; })
      : textInput(object[key], function (value) { object[key] = value; });
    var follow = function () { applyScript(control, scriptOf(control.value, 'ur') || 'en'); };
    follow();
    control.addEventListener('input', follow);
    wrap.appendChild(wrap.own(control));
    fields.appendChild(wrap);
    return wrap;
  }

  /* A box of rows that can be added to and removed from. The Files field
     has worked this way since the editor was written; this is that
     pattern lifted out, so the introduction's paragraphs, its facts, a
     panel's items and the header's links all behave like it rather than
     each growing a shape of its own. */
  function repeatable(fields, label, hint, list, addLabel, drawRow, blank, onChange) {
    var wrap = field(label, hint);
    var box = el('div', 'admin-files');
    wrap.appendChild(wrap.group(box));
    fields.appendChild(wrap);

    function draw() {
      box.textContent = '';
      list.forEach(function (item, index) {
        var line = el('div', 'admin-file');
        var single = drawRow(line, item, index);
        if (single) line.classList.add('is-single');
        var remove = el('button', 'text-link admin-danger', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          list.splice(index, 1);
          draw();
          markDirty();
          if (onChange) onChange();
        });
        line.appendChild(remove);
        box.appendChild(line);
      });
      var add = el('button', 'text-link', addLabel);
      add.type = 'button';
      add.addEventListener('click', function () {
        list.push(blank());
        draw();
        markDirty();
        if (onChange) onChange();
      });
      box.appendChild(add);
    }
    draw();
    return draw;
  }

  /* One line inside a repeatable row, bound the same way `bound` binds a
     field — without the label, since the box above it carries that. */
  function lineInput(object, key, placeholder, aria, clean) {
    var input = textInput(object[key], function (value) {
      object[key] = clean ? clean(value) : value;
    });
    input.placeholder = placeholder || '';
    input.setAttribute('aria-label', aria || placeholder || '');
    var follow = function () { applyScript(input, scriptOf(input.value, 'ur') || 'en'); };
    follow();
    input.addEventListener('input', follow);
    return input;
  }

  /* A path or an address: trimmed, and gone entirely when emptied. */
  function trimmed(value) { return value.trim(); }
  function trimmedOrGone(value) { return value.trim() || undefined; }

  function siteBlock() {
    var row = block('The site itself', 'name, email, address');
    var site_ = model.site;
    bound(row.fields, site_, 'name', 'Name', 'as it is written in English — the footer and every page’s byline read this');
    bound(row.fields, site_, 'nameUr', 'Name in Urdu');
    bound(row.fields, site_, 'email', 'Email', 'the address the Contact button opens');
    bound(row.fields, site_, 'baseUrl', 'Address',
      'the site’s own domain. Changing it here is not enough on its own — robots.txt, sitemap.xml, the CNAME file and the sharing tags in index.html all name it too');
    return row;
  }

  function navBlock() {
    var row = block('Header links', 'the four across the top');
    repeatable(row.fields, 'Links',
      'the text, then where it goes — #about, #library, #rulings, #contact, or a page',
      model.nav, '+ Add a link',
      function (line, link) {
        line.appendChild(lineInput(link, 'text', 'Author', 'What this link says'));
        line.appendChild(lineInput(link, 'href', '#about', 'Where this link goes'));
        var echo = el('label', 'admin-check');
        var box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = !!link.echo;
        box.addEventListener('change', function () {
          link.echo = box.checked || undefined;
          markDirty();
        });
        echo.appendChild(box);
        echo.appendChild(document.createTextNode(' Echoed in the category strip'));
        line.appendChild(echo);
      },
      function () { return { text: '', href: '#' }; });
    return row;
  }

  function heroBlock() {
    var row = block('The hero', 'the first screen');
    var hero = model.hero;
    bound(row.fields, hero, 'eyebrow', 'Above the headline');
    bound(row.fields, hero, 'headline', 'Headline', 'the plain half, up to the words set in italic');
    bound(row.fields, hero, 'headlineEm', 'Headline, in italic', 'the tail of the same sentence, set in the display italic and gold');
    bound(row.fields, hero, 'copy', 'The paragraph under it', null, true);
    bound(row.fields, hero, 'urdu', 'The Urdu line under that');
    bound(row.fields, hero, 'cta', 'The button');
    return row;
  }

  function aboutBlock() {
    var row = block('The author', 'the introduction, and the whole of the bio behind it');
    var about = model.about;
    if (!about.bio) about.bio = {};
    var bio = about.bio;

    bound(row.fields, about, 'label', 'Label', 'the small line above the name');
    bound(row.fields, about, 'heading', 'Heading');
    bound(row.fields, about, 'summary', 'The paragraph everyone sees',
      'what is on the page before anything is opened', true);

    row.fields.appendChild(el('p', 'hint', 'Everything below is behind “' +
      (bio.openLabel || 'Read the full introduction') + '”.'));

    bound(row.fields, bio, 'openLabel', 'What the fold says');
    bound(row.fields, bio, 'openLabelUr', 'The label above it');
    bound(row.fields, bio, 'nameUr', 'The name, in Urdu');
    bound(row.fields, bio, 'byline', 'Who wrote the introduction', 'the “از قلم” line');

    if (!bio.prose) bio.prose = [];
    proseList(row.fields, bio);

    if (!bio.facts) bio.facts = [];
    repeatable(row.fields, 'The facts panel', 'نام, کنیت, مرشدِ گرامی, تدریس — the pair of columns',
      bio.facts, '+ Add a fact',
      function (line, fact) {
        line.appendChild(lineInput(fact, 'term', 'نام', 'What this fact is called'));
        line.appendChild(lineInput(fact, 'value', '', 'The fact itself'));
      },
      function () { return { term: '', value: '' }; });

    if (!bio.panels) bio.panels = [];
    panelsList(row.fields, bio);

    if (!bio.pdf) bio.pdf = {};
    bound(row.fields, bio.pdf, 'label', 'The link at the end');
    bound(row.fields, bio.pdf, 'url', 'and what it opens', 'a path under files/, or an address');
    return row;
  }

  /* Paragraphs are long, so each gets a box it can grow in rather than
     the one-line input the shorter lists use. */
  function proseList(fields, bio) {
    var wrap = field('The introduction itself', 'one box per paragraph');
    var box = el('div', 'admin-files');
    wrap.appendChild(wrap.group(box));
    fields.appendChild(wrap);

    function draw() {
      box.textContent = '';
      bio.prose.forEach(function (text, index) {
        var line = el('div', 'admin-file is-single');
        var area = textArea(text, function (value) { bio.prose[index] = value; });
        area.setAttribute('aria-label', 'Paragraph ' + (index + 1));
        var follow = function () { applyScript(area, scriptOf(area.value, 'ur') || 'en'); };
        follow();
        area.addEventListener('input', follow);
        var remove = el('button', 'text-link admin-danger', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          bio.prose.splice(index, 1);
          draw();
          markDirty();
        });
        line.appendChild(area);
        line.appendChild(remove);
        box.appendChild(line);
      });
      var add = el('button', 'text-link', '+ Add a paragraph');
      add.type = 'button';
      add.addEventListener('click', function () {
        bio.prose.push('');
        draw();
        markDirty();
      });
      box.appendChild(add);
    }
    draw();
  }

  var PANEL_KINDS = [
    { value: 'ol', text: 'Numbered' },
    { value: 'ul', text: 'Bulleted' },
    { value: 'prose', text: 'Paragraphs' }
  ];

  /* A panel holds a heading and a list, and each list is its own
     repeatable box — so this is a repeatable of repeatables, and the only
     part of the panel that needed more than one line to build. */
  function panelsList(fields, bio) {
    var wrap = field('The panels', 'each opens on the page — تعلیمی سفر, اجازات and the rest');
    var box = el('div', 'admin-files');
    box.classList.add('admin-panels');
    wrap.appendChild(wrap.group(box));
    fields.appendChild(wrap);

    function draw() {
      box.textContent = '';
      bio.panels.forEach(function (panel, index) {
        var card = el('div', 'admin-panel');
        var head = el('div', 'admin-file');
        head.appendChild(lineInput(panel, 'title', '', 'What this panel is called'));
        head.appendChild(chipGroup(PANEL_KINDS, panel.kind || 'ul', function (value) {
          panel.kind = value;
          markDirty();
        }));
        var remove = el('button', 'text-link admin-danger', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          bio.panels.splice(index, 1);
          draw();
          markDirty();
        });
        head.appendChild(remove);
        card.appendChild(head);

        if (!panel.items) panel.items = [];
        var items = el('div', 'admin-files');
        card.appendChild(items);
        drawItems(items, panel);
        box.appendChild(card);
      });
      var add = el('button', 'text-link', '+ Add a panel');
      add.type = 'button';
      add.addEventListener('click', function () {
        bio.panels.push({ title: '', kind: 'ul', items: [] });
        draw();
        markDirty();
      });
      box.appendChild(add);
    }

    function drawItems(items, panel) {
      items.textContent = '';
      panel.items.forEach(function (text, index) {
        var line = el('div', 'admin-file is-single');
        var input = textInput(text, function (value) { panel.items[index] = value; });
        input.setAttribute('aria-label', 'Item ' + (index + 1) + ' of ' + (panel.title || 'this panel'));
        var follow = function () { applyScript(input, scriptOf(input.value, 'ur') || 'en'); };
        follow();
        input.addEventListener('input', follow);
        var remove = el('button', 'text-link admin-danger', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          panel.items.splice(index, 1);
          drawItems(items, panel);
          markDirty();
        });
        line.appendChild(input);
        line.appendChild(remove);
        items.appendChild(line);
      });
      var add = el('button', 'text-link', '+ Add an item');
      add.type = 'button';
      add.addEventListener('click', function () {
        panel.items.push('');
        drawItems(items, panel);
        markDirty();
      });
      items.appendChild(add);
    }

    draw();
  }

  function contactBlock() {
    var row = block('Contact', 'the last section on the page');
    bound(row.fields, model.contact, 'label', 'Label');
    bound(row.fields, model.contact, 'heading', 'Heading');
    bound(row.fields, model.contact, 'copy', 'The paragraph', null, true);
    bound(row.fields, model.contact, 'button', 'The button');
    return row;
  }

  function footerBlock() {
    var row = block('Footer', 'the credit line');
    bound(row.fields, model.footer, 'credit', 'Credit',
      'the font Urdu is set in is licensed CC BY-SA, and the licence asks to be named');
    return row;
  }

  /* The categories themselves — their names, their blurbs, the drawing
     beside each heading, and the order they are read in. A record can be
     moved between them already; until now the category it was moved into
     could not be renamed. */
  function categoriesBlock() {
    var row = block('Categories', (model.categories || []).length + ' in the library');
    var wrap = field('Each category', 'the works inside them are edited below, in the library itself');
    var box = el('div', 'admin-files');
    box.classList.add('admin-panels');
    wrap.appendChild(wrap.group(box));
    row.fields.appendChild(wrap);

    var icons = site.iconNames().map(function (name) { return { value: name, text: name, icon: name }; });

    function draw() {
      box.textContent = '';
      (model.categories || []).forEach(function (category, index) {
        var card = el('div', 'admin-panel');
        var fields = el('div', 'admin-fields');
        card.appendChild(fields);

        bound(fields, category, 'title', 'Name');
        bound(fields, category, 'titleUr', 'Name in Urdu');
        bound(fields, category, 'blurb', 'Blurb', 'the line under the name', true);

        var iconField = field('Drawing', 'the mark beside the heading');
        iconField.appendChild(iconField.group(chipGroup(icons, category.icon || site.categoryIconName(category), function (value) {
          category.icon = value;
          markDirty();
          render();
        })));
        fields.appendChild(iconField);

        var tools = el('div', 'admin-row-tools');
        var up = el('button', 'text-link', '↑ Move up');
        up.type = 'button';
        up.addEventListener('click', function () {
          if (index === 0) return;
          model.categories.splice(index - 1, 0, model.categories.splice(index, 1)[0]);
          markDirty();
          render();
        });
        var down = el('button', 'text-link', '↓ Move down');
        down.type = 'button';
        down.addEventListener('click', function () {
          if (index >= model.categories.length - 1) return;
          model.categories.splice(index + 1, 0, model.categories.splice(index, 1)[0]);
          markDirty();
          render();
        });
        /* A category with works in it is not deleted, it is emptied
           first. Deleting it here would take every work with it and
           every link anyone holds to one of them. */
        var remove = el('button', 'text-link admin-danger', 'Delete this category');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          var count = (category.works || []).length;
          if (count) {
            window.alert('“' + (category.title || category.id) + '” still holds ' + count +
              (count === 1 ? ' work' : ' works') +
              '.\n\nMove them to another category first — each row has a Category field — ' +
              'or delete them one at a time. Deleting the category here would take them with it, ' +
              'and every link already shared to one of them.');
            return;
          }
          if (!window.confirm('Delete the empty category “' + (category.title || category.id) + '”?')) return;
          model.categories.splice(index, 1);
          markDirty();
          render();
        });
        tools.appendChild(up);
        tools.appendChild(down);
        tools.appendChild(remove);
        fields.appendChild(tools);
        box.appendChild(card);
      });

      var add = el('button', 'text-link', '+ Add a category');
      add.type = 'button';
      add.addEventListener('click', function () {
        model.categories.push({ id: freshId('category'), title: 'New category', works: [] });
        markDirty();
        render();
      });
      box.appendChild(add);
    }
    draw();
    return row;
  }

  function buildSitePanel() {
    var group = el('section', 'admin-group');
    var heading = el('h2', null, 'Site & About');
    heading.appendChild(el('span', 'admin-count', 'the homepage, and the categories'));
    group.appendChild(heading);
    [siteBlock(), navBlock(), heroBlock(), aboutBlock(),
     contactBlock(), footerBlock(), categoriesBlock()]
      .forEach(function (row) { group.appendChild(row); });
    return group;
  }

  /* ---- Drawing everything ---- */

  function matchesFilter(entry, needle) {
    if (!needle) return true;
    var hay = [
      entry.record.id,
      entry.record.title,
      entry.record.description,
      entry.record.descriptionUr,
      entry.category ? entry.category.title : 'fatwa fatawa'
    ]
      .filter(Boolean)
      .join(' ');
    return site.fold(hay).indexOf(needle) !== -1;
  }

  function render() {
    var needle = site.fold(filterInput.value);
    var openIds = {};
    editor.querySelectorAll('.admin-row[open]').forEach(function (row) {
      /* The Site & About rows are .admin-row too and have no id — they
         are not records. They remember whether they were open for
         themselves, in openBlocks. */
      var id = row.querySelector('.admin-row-id');
      if (id) openIds[id.textContent] = true;
    });

    editor.textContent = '';

    /* Above the library, and only when the whole library is showing. A
       filter is a search for a record; leaving the site's own words at
       the top of the results would be answering a different question. */
    if (!needle) editor.appendChild(buildSitePanel());

    var shown = 0;
    (model.categories || []).forEach(function (category) {
      var entries = allRecords().filter(function (entry) {
        return entry.category === category && matchesFilter(entry, needle);
      });
      if (!entries.length) return;
      var group = el('section', 'admin-group');
      var heading = el('h2', null, category.title);
      heading.appendChild(el('span', 'admin-count', entries.length + ' of ' + (category.works || []).length));
      group.appendChild(heading);
      entries.forEach(function (entry) {
        var row = buildRow(entry);
        if (openIds[entry.record.id]) row.open = true;
        group.appendChild(row);
      });
      editor.appendChild(group);
      shown += 1;
    });

    var rulings = allRecords().filter(function (entry) {
      return !entry.category && matchesFilter(entry, needle);
    });
    if (rulings.length) {
      var group = el('section', 'admin-group');
      var heading = el('h2', null, 'Fatāwā');
      heading.appendChild(el('span', 'admin-count', rulings.length + ' of ' + (model.rulings || []).length));
      group.appendChild(heading);
      rulings.forEach(function (entry) {
        var row = buildRow(entry);
        if (openIds[entry.record.id]) row.open = true;
        group.appendChild(row);
      });
      editor.appendChild(group);
      shown += 1;
    }

    /* Counted, not measured off the page: the Site & About panel is an
       .admin-group too, so asking whether anything was drawn would always
       answer yes and a filter matching nothing would say nothing. */
    if (!shown) {
      editor.appendChild(el('p', 'empty-state', 'Nothing matches that filter.'));
    }
  }

  /* ---- Adding ---- */

  function freshId(prefix) {
    var taken = {};
    eachRecord(function (record) { taken[record.id] = true; });
    var n = 1;
    while (taken[prefix + '-' + n]) n += 1;
    return prefix + '-' + n;
  }

  /* Opens and scrolls to a row by id — a new entry is not necessarily the
     first one on the page, since its category may sit further down. */
  function revealRow(id) {
    var rows = editor.querySelectorAll('.admin-row');
    for (var i = 0; i < rows.length; i += 1) {
      /* The Site and About rows are .admin-row too, and have no id. */
      var idNode = rows[i].querySelector('.admin-row-id');
      if (idNode && idNode.textContent === id) {
        rows[i].open = true;
        rows[i].scrollIntoView({ block: 'center' });
        return;
      }
    }
  }

  document.getElementById('add-work').addEventListener('click', function () {
    var category = (model.categories || [])[0];
    if (!category) return;
    if (!category.works) category.works = [];
    var newId = freshId('new-work');
    category.works.unshift({ id: newId, title: '', language: 'ur' });
    filterInput.value = '';
    markDirty();
    render();
    revealRow(newId);
  });

  var APPS_CATEGORY = 'apps';

  document.getElementById('add-app').addEventListener('click', function () {
    var category = (model.categories || []).filter(function (c) { return c.id === APPS_CATEGORY; })[0];
    if (!category) {
      window.alert('There is no “' + APPS_CATEGORY + '” category to put it in.\n\n' +
        'Add one in Site & About → Categories first, with the id “' + APPS_CATEGORY + '”.');
      return;
    }
    var id = freshId('new-app');
    if (!category.works) category.works = [];
    category.works.unshift({
      id: id,
      title: '',
      language: 'en',
      kind: 'ایپ',
      date: today(),
      page: 'apps/' + id + '.html',
      app: { url: '', version: '', platforms: [], whatsNew: [] }
    });
    filterInput.value = '';
    markDirty();
    render();
    revealRow(id);
  });

  document.getElementById('add-post').addEventListener('click', function () {
    var category = (model.categories || []).filter(function (c) { return c.id === POSTS_CATEGORY; })[0];
    if (!category) {
      window.alert('There is no “' + POSTS_CATEGORY + '” category in content.js to put it in.');
      return;
    }
    var id = freshId('new-post');
    if (!category.works) category.works = [];
    category.works.unshift({
      id: id,
      title: '',
      language: 'ur',
      date: today(),
      page: 'posts/' + id + '.html'
    });
    bodies[id] = '';
    filterInput.value = '';
    markDirty();
    render();
    revealRow(id);
  });

  document.getElementById('add-ruling').addEventListener('click', function () {
    if (!model.rulings) model.rulings = [];
    var newId = freshId('new-fatwa');
    model.rulings.unshift({ id: newId, title: '', language: 'ur' });
    filterInput.value = '';
    markDirty();
    render();
    revealRow(newId);
  });

  filterInput.addEventListener('input', render);

  /* ---- Checking before writing ---- */

  /* "a, b and c" rather than "a and b and c". Three or more names read
     as one list only with the commas in. */
  function andList(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  function problems() {
    var found = [];
    var seen = {};
    eachRecord(function (record, list, index, category) {
      var where = (category ? category.title : 'Fatāwā') + ' → ' + (record.title || record.id || 'untitled');
      if (!record.id) found.push(where + ': needs an id.');
      else if (!/^[a-z0-9-]+$/.test(record.id)) found.push(where + ': the id "' + record.id + '" may use only lowercase letters, numbers and hyphens.');
      else if (seen[record.id]) found.push('Two entries share the id "' + record.id + '". Ids must be unique.');
      seen[record.id] = true;

      if (!record.title) found.push(where + ': needs a title.');
      if (['ur', 'ar', 'en'].indexOf(record.language) === -1) found.push(where + ': needs a language.');
      (record.files || []).forEach(function (file) {
        if (!file.url) found.push(where + ': a file row has no path.');
      });
      if (category && category.id === POSTS_CATEGORY && !record.page) {
        found.push(where + ': a post needs a page, e.g. posts/' + (record.id || 'slug') + '.html');
      }
      /* A pairing has to hold from both ends. The menu writes both sides,
         so this only catches a content.js edited by hand — but a one-sided
         link is the failure that matters: the reader crosses over and the
         far page offers no way back. */
      if (record.alsoIn) {
        var mate = relatedOf(record.alsoIn);
        if (!mate) {
          found.push(where + ': is paired with "' + record.alsoIn +
            '", which is not a record with a page of its own.');
        } else if (mate.record.alsoIn !== record.id) {
          found.push(where + ': is paired with "' + record.alsoIn +
            '", but that one does not point back — pick it again under Also in, which sets both sides.');
        } else if (mate.record.language === record.language) {
          found.push(where + ': is paired with "' + record.alsoIn +
            '", which is in the same language. Also in is for the same piece in another language.');
        }
      }
      /* Unlike the pairing above there is nothing to check at the far
         end, because this one is deliberately one-way. What is left to
         get wrong is the id itself, and a record naming itself — both of
         which only a hand-edited content.js can produce, and both of
         which would otherwise reach a published page as a dead link or a
         link to the page you are already on. */
      if (record.seeAlso) {
        if (record.seeAlso === record.id) {
          found.push(where + ': its See also points at itself.');
        } else if (!relatedOf(record.seeAlso)) {
          found.push(where + ': its See also names "' + record.seeAlso +
            '", which is not a record.');
        }
      }
      if (record.app) {
        if (!record.page) {
          found.push(where + ': an app needs a page, e.g. apps/' + (record.id || 'slug') + '.html');
        }
        /* Without an address the page has nothing to open, which is the
           one thing an app page is for. */
        if (!record.app.url) found.push(where + ': needs the address the app opens at.');
      }

      /* A post is its writing. Publishing the entry without it puts a
         link to nothing on the homepage and hands the sitemap a 404 —
         which is exactly what happened once: the page had never been
         written, the editor could not read it back, and it went out
         anyway with only the entry and the sitemap line.

         Empty counts as missing. There is no such thing as a post with
         no words in it. */
      /* An app has a page too, and no writing at all: its page is built
         from the fields beside this one and regenerated whole on every
         publish, so there is nothing to read back and nothing to lose. */
      if (record.page && !record.app) {
        var body = bodies[record.id];
        if (body === undefined) {
          found.push(where + ': its writing is not loaded, so publishing would link to a page that does not exist — open its row first.');
        } else if (!body.trim()) {
          found.push(where + ': has no writing in it yet.');
        } else {
          var loud = unmarkedReferences(body, record.language);
          if (loud.count) {
            found.push(where + ': ' + (loud.count === 1 ? 'a reference line is' : loud.count + ' reference lines are') +
              ' not marked as a footnote, so ' + (loud.count === 1 ? 'it is' : 'they are') +
              ' set at quotation size — larger than the prose ' + (loud.count === 1 ? 'it annotates' : 'they annotate') +
              '. Put the caret in ' + (loud.count === 1 ? 'it' : 'each') + ' and choose Style → Footnote. First one: “' +
              loud.first + '”.');
          }
        }
      }
    });
    /* The homepage is written into index.html between markers. If the
       markers are gone the region cannot be found, and writing some
       regions and not others would leave the front door of the site half
       generated — so nothing is written and this says which are missing. */
    if (indexTrouble) {
      found.push(indexTrouble);
    } else if (indexHtml) {
      var home = buildIndex(indexHtml);
      if (home.missing) {
        found.push('index.html has lost the ' + andList(home.missing) + ' marker' +
          (home.missing.length === 1 ? '' : 's') + ' the editor writes between, so the ' +
          'homepage cannot be published. Put the pair back — the comment ' +
          'editor:' + home.missing[0] + ' and its closing half — and try again.');
      }
    }

    return found;
  }

  /* ---- Writing the files ---- */

  /* content.js is generated now, from records/ — see buildRecordFiles.
     The header says so first, because the one thing a person opening it
     must not do is edit it: the next publish writes it again from the
     records, and anything typed here by hand is gone. */
  var HEADER = [
    '/* ============================================================',
    '   GENERATED FILE — DO NOT EDIT BY HAND.',
    '',
    '   Every work, post, fatwa and app is its own file in records/,',
    '   named by its id: records/<id>.json. The order of the library,',
    '   its categories, and the site\'s own words (header, hero, the',
    '   author\'s introduction, contact, footer) are records/_library.json.',
    '   This file is built from those by the editor (admin.html), so',
    '   every page can read the whole library with one <script> tag.',
    '',
    '   To change something: use admin.html, or edit the record\'s json',
    '   and run   node tools/build-pages.mjs --from-records',
    '   which rebuilds this file and every page from records/.',
    '   tools/check.mjs fails if this file and records/ disagree.',
    '',
    '   The full text of the posts, for search, is in search-index.js,',
    '   loaded only when somebody searches.',
    '   ============================================================ */',
    ''
  ].join('\n');

  var HOME_HEADER = [
    '  /* ---- The homepage\'s own words ------------------------------------',
    '',
    '     index.html holds a *rendering* of what is below, not the original:',
    '     admin.html writes the blocks between its `editor:` markers back on',
    '     every publish, exactly the way it writes works/<id>.html from a',
    '     record. So this is the one place to edit them — anything typed',
    '     into index.html between those markers is overwritten by the next',
    '     publish. Open admin.html and use the "Site & About" panel, or edit',
    '     here by hand and publish once.',
    '',
    '     No string here says which script it is in. The generator asks the',
    '     same question the writing box asks of a typed line — see scriptOf —',
    '     and writes the lang and dir out itself. */',
    '',
    ''
  ].join('\n');

  /* JSON.stringify is the escaping. It produces valid JavaScript for any
     string, keeps Urdu and Arabic readable rather than turning them into
     \u escapes, and cannot be tricked by a quote inside a title. */
  function str(value) {
    return JSON.stringify(String(value));
  }

  /* The homepage's blocks are plain data — strings, arrays of strings,
     small objects — so one writer serves all of them rather than a
     hand-written serialiser each. Unquoted keys and double-quoted values,
     to match the rest of the file; str() is still the escaping, the same
     as everywhere else here. */
  var BARE_KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  function writeValue(value, indent) {
    var p = ' '.repeat(indent);
    if (Array.isArray(value)) {
      if (!value.length) return '[]';
      /* A short list of short strings reads better on one line than as
         five lines of one word each — a nav link's two fields, say. */
      var flat = value.every(function (v) { return typeof v === 'string'; }) &&
        value.join('').length < 56;
      if (flat) return '[' + value.map(str).join(', ') + ']';
      return '[\n' + value.map(function (v) {
        return p + '  ' + writeValue(v, indent + 2);
      }).join(',\n') + '\n' + p + ']';
    }
    if (value && typeof value === 'object') {
      var keys = Object.keys(value).filter(function (key) { return value[key] !== undefined; });
      if (!keys.length) return '{}';
      var short = keys.every(function (key) { return typeof value[key] !== 'object'; }) &&
        keys.map(function (key) { return String(value[key]); }).join('').length < 56;
      var pairs = keys.map(function (key) {
        return (BARE_KEY.test(key) ? key : str(key)) + ': ' + writeValue(value[key], indent + 2);
      });
      if (short) return '{ ' + pairs.join(', ') + ' }';
      return '{\n' + pairs.map(function (pair) { return p + '  ' + pair; }).join(',\n') +
        '\n' + p + '}';
    }
    if (typeof value === 'boolean' || typeof value === 'number') return String(value);
    return str(value);
  }

  function writeFiles(files, indent) {
    var pad = ' '.repeat(indent);
    return (
      'files: [\n' +
      files
        .map(function (file) {
          var parts = ['label: ' + str(file.label || 'Open'), 'url: ' + str(file.url)];
          if (file.preview) parts.push('preview: ' + str(file.preview));
          return pad + '  { ' + parts.join(', ') + ' }';
        })
        .join(',\n') +
      '\n' + pad + ']'
    );
  }

  /* A value as the writer keeps it: undefined keys dropped, booleans and
     numbers as they are, everything else a string — exactly what
     writeValue writes, so a record's json and its entry in content.js
     cannot disagree about a field's type. */
  function plainValue(value) {
    if (Array.isArray(value)) return value.map(plainValue);
    if (value && typeof value === 'object') {
      var out = {};
      Object.keys(value).forEach(function (key) {
        if (value[key] !== undefined) out[key] = plainValue(value[key]);
      });
      return out;
    }
    if (typeof value === 'boolean' || typeof value === 'number') return value;
    return String(value);
  }

  /* The whole of what a publish keeps of a record, in the order it is
     written. Every field a record can hold has to be listed here or a
     publish quietly drops it. It is the one list: writeRecord formats it
     into content.js, and records/<id>.json is this object as JSON — so
     the two files cannot carry different fields, and the json's key order
     is stable from one publish to the next. */
  function recordFields(record) {
    var out = { id: String(record.id), title: String(record.title), language: String(record.language) };
    if (record.subtitle) out.subtitle = String(record.subtitle);
    if (record.subtitleUr) out.subtitleUr = String(record.subtitleUr);
    if (record.kind) out.kind = String(record.kind);
    if (record.date) out.date = String(record.date);
    if (record.updated) out.updated = String(record.updated);
    if (record.description) out.description = String(record.description);
    if (record.descriptionUr) out.descriptionUr = String(record.descriptionUr);
    /* Several paragraphs, so an array — the shape `about.bio.prose`
       already uses. Read through `paragraphList`, so a hand-written
       string is serialised back as the one-element array it means — the
       file repairs its own shape on the next publish rather than being
       refused for it. */
    if (paragraphList(record.background).length) out.background = paragraphList(record.background);
    if (paragraphList(record.backgroundUr).length) out.backgroundUr = paragraphList(record.backgroundUr);
    if (record.tags && record.tags.length) out.tags = record.tags.map(String);
    if (record.page) out.page = String(record.page);
    /* Beside `page`, because it names another record's page. This one was
       written straight into content.js first and the next regeneration
       threw it away, which is exactly the failure this list makes
       possible. */
    if (record.alsoIn) out.alsoIn = String(record.alsoIn);
    /* Beside alsoIn because it is the other field naming another record.
       Left out of this list, a seeAlso written by hand survives exactly
       until the next regeneration. */
    if (record.seeAlso) out.seeAlso = String(record.seeAlso);
    if (record.app) out.app = plainValue(record.app);
    /* A fatwa's signature: who wrote it, who endorsed it, its number and
       its Hijri date. Only what has words in it is kept, so opening a
       ruling's row — which makes the empty shape for the form — changes
       nothing in the file. */
    var signed = fatwaFields(record.fatwa);
    if (signed) out.fatwa = signed;
    if (record.files && record.files.length) {
      out.files = record.files.map(function (file) {
        var f = { label: String(file.label || 'Open'), url: String(file.url) };
        if (file.preview) f.preview = String(file.preview);
        return f;
      });
    }
    return out;
  }

  function fatwaFields(f) {
    if (!f || typeof f !== 'object') return null;
    var clean = function (v) { return String(v == null ? '' : v).trim(); };
    var out = {};
    if (clean(f.number)) out.number = clean(f.number);
    if (clean(f.dateHijri)) out.dateHijri = clean(f.dateHijri);
    var by = f.writtenBy || {};
    if (clean(by.name)) {
      out.writtenBy = { name: clean(by.name) };
      if (clean(by.title)) out.writtenBy.title = clean(by.title);
      if (clean(by.institution)) out.writtenBy.institution = clean(by.institution);
    }
    var endorsed = (f.endorsedBy || []).filter(function (one) { return one && clean(one.name); })
      .map(function (one) {
        var e = { name: clean(one.name) };
        if (clean(one.title)) e.title = clean(one.title);
        return e;
      });
    if (endorsed.length) out.endorsedBy = endorsed;
    return Object.keys(out).length ? out : null;
  }

  function writeRecord(record, indent) {
    var pad = ' '.repeat(indent);
    var fields = recordFields(record);
    var lines = Object.keys(fields).map(function (key) {
      var value = fields[key];
      if (key === 'files') return pad + writeFiles(value, indent);
      if (key === 'tags') return pad + 'tags: [' + value.map(str).join(', ') + ']';
      if (key === 'background' || key === 'backgroundUr' || key === 'app' || key === 'fatwa') {
        return pad + key + ': ' + writeValue(value, indent);
      }
      return pad + key + ': ' + str(value);
    });
    return ' '.repeat(indent - 2) + '{\n' + lines.join(',\n') + '\n' + ' '.repeat(indent - 2) + '}';
  }

  /* ---- records/ -------------------------------------------------------

     One file per record, so a change to one fatwa is a change to one
     file in the repository's history, and everything that is not a
     record — the order of the library, its categories, the site's own
     words — in one small file beside them. content.js is built from the
     same model in the same publish, so all three always agree, and
     tools/check.mjs fails if they ever do not. */
  function jsonText(value) {
    return JSON.stringify(value, null, 2) + '\n';
  }

  function buildRecordFile(record) {
    return jsonText(recordFields(record));
  }

  function buildLibrary() {
    var site_ = model.site || {};
    return jsonText({
      site: { name: String(site_.name || ''), nameUr: String(site_.nameUr || ''),
              email: String(site_.email || ''), baseUrl: String(site_.baseUrl || '') },
      nav: plainValue(model.nav || []),
      hero: plainValue(model.hero || {}),
      about: plainValue(model.about || {}),
      contact: plainValue(model.contact || {}),
      footer: plainValue(model.footer || {}),
      categories: (model.categories || []).map(function (category) {
        var c = { id: String(category.id), title: String(category.title) };
        if (category.titleUr) c.titleUr = String(category.titleUr);
        if (category.icon) c.icon = String(category.icon);
        if (category.blurb) c.blurb = String(category.blurb);
        c.works = (category.works || []).map(function (work) { return String(work.id); });
        return c;
      }),
      rulings: (model.rulings || []).map(function (ruling) { return String(ruling.id); })
    });
  }

  function recordPath(record) {
    return 'records/' + record.id + '.json';
  }

  function buildContent() {
    var site_ = model.site || {};
    var out = HEADER + '\nwindow.siteContent = {\n  site: {\n';
    out += '    name: ' + str(site_.name || '') + ',\n';
    out += '    nameUr: ' + str(site_.nameUr || '') + ',\n';
    out += '    email: ' + str(site_.email || '') + ',\n';
    out += '    // Used for sharing previews, canonical links and structured data.\n';
    out += '    // Change this if the site later moves to its own domain — and change\n';
    out += '    // robots.txt and sitemap.xml with it.\n';
    out += '    baseUrl: ' + str(site_.baseUrl || '') + '\n';
    out += '  },\n\n';
    out += HOME_HEADER;
    out += '  nav: ' + writeValue(model.nav || [], 2) + ',\n\n';
    out += '  hero: ' + writeValue(model.hero || {}, 2) + ',\n\n';
    out += '  about: ' + writeValue(model.about || {}, 2) + ',\n\n';
    out += '  contact: ' + writeValue(model.contact || {}, 2) + ',\n\n';
    out += '  footer: ' + writeValue(model.footer || {}, 2) + ',\n\n';
    out += '  categories: [\n';

    out += (model.categories || [])
      .map(function (category) {
        var head =
          '    {\n' +
          '      id: ' + str(category.id) + ',\n' +
          '      title: ' + str(category.title) + ',\n' +
          (category.titleUr ? '      titleUr: ' + str(category.titleUr) + ',\n' : '') +
          (category.icon ? '      icon: ' + str(category.icon) + ',\n' : '') +
          (category.blurb ? '      blurb: ' + str(category.blurb) + ',\n' : '') +
          '      works: [\n';
        var works = (category.works || [])
          .map(function (work) { return writeRecord(work, 10); })
          .join(',\n');
        return head + works + '\n      ]\n    }';
      })
      .join(',\n\n');

    out += '\n  ],\n\n';
    out += '  /* Fatāwā. Same fields as a work — id, title, language, description, files. */\n';
    out += '  rulings: [\n';
    out += (model.rulings || []).map(function (ruling) { return writeRecord(ruling, 6); }).join(',\n');
    out += '\n  ]\n};\n';
    return out;
  }

  /* Every post's words, keyed by id, so site.searchText can find a piece
     by what it actually says and not only its title and description. */
  function buildSearchIndex() {
    var index = {};
    allRecords().forEach(function (entry) {
      if (!isPost(entry)) return;
      var body = bodies[entry.record.id];
      if (body === undefined) return;
      var text = plainTextFromBody(body);
      if (text) index[entry.record.id] = { text: text };
    });
    return index;
  }

  /* The index as a file of its own. It was the last part of content.js,
     and two thirds of its bytes: every page in the library loaded the
     full text of every post to show a title. Now it is fetched only by a
     page that searches, the first time somebody does — see
     site.loadSearchIndex. A <script>, not JSON, so it loads from the file
     system too, where a fetch is refused. */
  function buildSearchIndexFile() {
    return '/* GENERATED by the editor (admin.html) from the posts\' own pages — do\n' +
      '   not edit by hand. The full words of every post, keyed by id, for the\n' +
      '   search box: loaded only when somebody searches, so a reader who does\n' +
      '   not search never downloads it. Only posts get an entry: a work or a\n' +
      '   fatwa\'s content is inside a PDF, which this cannot read into. */\n' +
      'window.siteSearchIndex = ' + JSON.stringify(buildSearchIndex(), null, 2) + ';\n';
  }

  function buildSitemap() {
    var base = String((model.site && model.site.baseUrl) || '').replace(/\/+$/, '') + '/';
    var today = new Date().toISOString().slice(0, 10);
    /* A post has its own page at record.page; a work or a fatwa has its
       own page too now, works/<id>.html — work.html?work=<id> is a
       redirect kept only for links already shared, and offering that
       address to a crawler instead of the real page would just have it
       follow a redirect to find the same thing, for no benefit. */
    /* The two landing pages first, then one line per record. Miss a page
       out here and it is published but unfindable — which is the whole
       reason this file is generated beside content.js rather than kept
       by hand. */
    var paths = [];
    eachRecord(function (record) {
      paths.push(record.page ? record.page : 'works/' + record.id + '.html');
    });
    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<!-- The homepage, the two landing pages, and one entry per work and fatwa.\n\n' +
      '     THIS LIST IS THE ONE PLACE OUTSIDE content.js THAT NAMES A WORK.\n' +
      '     When you add or remove an entry in content.js, add or remove its line\n' +
      '     here too, or the new work will not be offered to search engines.\n' +
      '     admin.html writes both files together, which is the safe way to do it.\n\n' +
      '     Change the domain here, in robots.txt and in site.baseUrl in\n' +
      '     content.js together if the site ever moves. -->\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      '  <url>\n    <loc>' + base + '</loc>\n    <lastmod>' + today + '</lastmod>\n' +
      '    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n' +
      /* The two landing pages sit with the homepage rather than with the
         records: each one changes whenever a record under it does, which
         is what changefreq is asking about. */
      ['fatawa/', 'author/'].map(function (path) {
        return '  <url>\n    <loc>' + base + path + '</loc>\n' +
          '    <lastmod>' + today + '</lastmod>\n' +
          '    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>\n';
      }).join('') +
      paths
        .map(function (path) {
          return (
            '  <url>\n    <loc>' + base + path + '</loc>\n' +
            '    <lastmod>' + today + '</lastmod>\n' +
            '    <changefreq>yearly</changefreq>\n    <priority>0.8</priority>\n  </url>'
          );
        })
        .join('\n') +
      '\n</urlset>\n'
    );
  }

  /* ---- Export dialog ---- */

  var dialog = document.getElementById('export-dialog');

  document.getElementById('export').addEventListener('click', function () {
    var found = problems();
    if (found.length) {
      window.alert('Fix these first:\n\n• ' + found.join('\n• '));
      return;
    }
    var content = buildContent();

    /* Parse what we are about to hand over, in this page, before offering
       it. If it will not run, the site would go blank — better to know
       now than after committing. */
    try {
      var check = {};
      new Function('window', content).call(check, check);
      if (!check.siteContent || !check.siteContent.categories) throw new Error('no categories');
    } catch (error) {
      window.alert('The generated file did not parse: ' + error.message + '\n\nNothing has been changed. Please report this.');
      return;
    }

    document.getElementById('out-content').value = content;
    document.getElementById('out-sitemap').value = buildSitemap();

    /* One more file per record with a page of its own: a post's, if its
       words are in hand — a post whose page could not be read is left
       alone rather than overwritten with an empty one — and a work or a
       fatwa's, always, since nothing about one lives anywhere but this
       form and there is never a reason not to regenerate it. */
    var extra = document.getElementById('out-pages');
    extra.textContent = '';
    var writtenPosts = 0;
    var writtenWorks = 0;
    var offered = 0;

    function offerFile(path, text) {
      var id = 'out-file-' + (offered += 1);
      var section = document.createElement('section');
      var head = document.createElement('div');
      head.className = 'admin-file-head';
      var title = document.createElement('h3');
      title.textContent = path;
      var buttons = document.createElement('span');
      buttons.innerHTML =
        '<button class="text-link" type="button" data-copy="' + id + '">Copy</button> ' +
        '<button class="text-link" type="button" data-download="' + path.split('/').pop() +
        '" data-source="' + id + '">Download</button>';
      head.appendChild(title);
      head.appendChild(buttons);
      var area = document.createElement('textarea');
      area.id = id;
      area.readOnly = true;
      area.spellcheck = false;
      area.value = text;
      section.appendChild(head);
      section.appendChild(area);
      extra.appendChild(section);
    }

    /* A card has nothing to copy as text and no textarea to read a
       download from — the base64 sits on the button itself instead. */
    function offerImageFile(path, base64) {
      var section = document.createElement('section');
      var head = document.createElement('div');
      head.className = 'admin-file-head';
      var title = document.createElement('h3');
      title.textContent = path;
      var button = document.createElement('button');
      button.className = 'text-link';
      button.type = 'button';
      button.textContent = 'Download';
      button.setAttribute('data-download', path.split('/').pop());
      button.setAttribute('data-base64', base64);
      /* Where it goes in the repository — a card and a picture in a post
         share a file name's shape but not a folder. */
      button.setAttribute('data-path', path);
      head.appendChild(title);
      head.appendChild(button);
      var img = document.createElement('img');
      img.className = 'admin-card-preview';
      img.alt = path;
      img.src = 'data:' + mediaType(path) + ';base64,' + base64;
      section.appendChild(head);
      section.appendChild(img);
      extra.appendChild(section);
    }

    /* The homepage, first, because it is the one file here that is not
       generated whole — it is the committed page with the editor's own
       blocks written back into it. */
    if (indexHtml) {
      var home = buildIndex(indexHtml);
      if (home.text) offerFile('index.html', home.text);
    }

    /* The two landing pages. This list and the one filesToCommit builds
       have to name the same files: Files… is what the editor falls back
       to wherever there is no Worker to publish through, and a page
       missing from here is a page that never reaches the repository at
       all when it is used. test/editor.mjs holds the two against each
       other rather than trusting that whoever adds the next page
       remembers both. */
    offerFile('fatawa/index.html', buildFatawa());
    offerFile('author/index.html', buildAuthor());

    allRecords().forEach(function (entry) {
      if (isApp(entry)) {
        if (!entry.record.page) return;
        writtenPosts += 1;
        offerFile(entry.record.page, buildApp(entry.record, entry));
      } else if (isPost(entry)) {
        if (!entry.record.page || bodies[entry.record.id] === undefined) return;
        writtenPosts += 1;
        offerFile(entry.record.page, buildPost(entry.record, entry));
      } else {
        writtenWorks += 1;
        offerFile('works/' + entry.record.id + '.html', buildWork(entry.record, entry));
      }
    });

    /* The library's own files: its order and the site's words, the
       search text, and one json per record — every record, always, the
       same as a publish with no baseline sends. Same list as
       filesToCommit, for the same reason as the landing pages above.
       After the pages, so a record's page is still the first section
       that names its id. */
    offerFile('records/_library.json', buildLibrary());
    offerFile('search-index.js', buildSearchIndexFile());
    allRecords().forEach(function (entry) {
      offerFile(recordPath(entry.record), buildRecordFile(entry.record));
    });

    var works = 0;
    var rulings = (model.rulings || []).length;
    (model.categories || []).forEach(function (c) { works += (c.works || []).length; });
    document.getElementById('export-summary').textContent = 'Drawing the link-preview cards…';
    dialog.showModal();

    /* The pictures inside posts that have not been published yet. */
    var pictures = mediaFiles(null);
    pictures.forEach(function (picture) { offerImageFile(picture.path, picture.text); });

    buildCardFiles().then(function (cards) {
      cards.forEach(function (card) { offerImageFile(card.path, card.text); });
      document.getElementById('export-summary').textContent =
        works + ' works and ' + rulings + ' fatawa, in ' + (model.categories || []).length +
        ' categories. Checked — the file parses. ' +
        writtenWorks + (writtenWorks === 1 ? ' work page' : ' work pages') +
        (writtenPosts ? ' and ' + writtenPosts + (writtenPosts === 1 ? ' post page' : ' post pages') : '') +
        (pictures.length ? ', ' + pictures.length + (pictures.length === 1 ? ' picture' : ' pictures') : '') +
        ', and ' + cards.length + (cards.length === 1 ? ' card' : ' cards') + ', below.';
    }).catch(function (error) {
      /* Without this the dialog sat on "Drawing the link-preview cards…"
         for ever with no cards under it and nothing saying why — a canvas
         that failed looked exactly like one still working. Everything
         above the cards is already offered by this point, so the sentence
         says what is missing rather than pretending the publish is whole:
         the same rule as the Worker's errors, which name their own
         remedy. */
      document.getElementById('export-summary').textContent =
        'The pages and content.js below are ready, but the link-preview ' +
        'cards could not be drawn: ' + (error && error.message ? error.message : error) +
        '. Publish without them and the committed cards stay as they are.';
    });
  });

  document.getElementById('close-dialog').addEventListener('click', function () { dialog.close(); });

  dialog.addEventListener('click', function (event) {
    var copyTarget = event.target.getAttribute('data-copy');
    if (copyTarget) {
      var area = document.getElementById(copyTarget);
      area.select();
      try {
        document.execCommand('copy');
        event.target.textContent = 'Copied';
        setTimeout(function () { event.target.textContent = 'Copy'; }, 1600);
      } catch (error) {
        window.alert('Could not copy automatically. The text is selected — press Ctrl/Cmd+C.');
      }
      return;
    }
    var name = event.target.getAttribute('data-download');
    if (name) {
      var link = document.createElement('a');
      if (event.target.hasAttribute('data-base64')) {
        link.href = 'data:' + mediaType(name) + ';base64,' + event.target.getAttribute('data-base64');
        link.download = name;
        link.click();
      } else {
        var text = document.getElementById(event.target.getAttribute('data-source')).value;
        link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        link.download = name;
        link.click();
        URL.revokeObjectURL(link.href);
      }
    }
  });

  window.addEventListener('beforeunload', function (event) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = '';
  });


  /* ---- Publishing -----------------------------------------------------

     Commits straight to GitHub so a short note does not cost three visits
     to the website. Everything changed goes into ONE commit through the
     git data API — blobs, then a tree, then a commit, then move the
     branch — so the library and its sitemap can never land half updated.

     The token is a key to the repository. It is held in sessionStorage by
     default, which the browser drops when it closes; "keep it on this
     device" moves it to localStorage, which is convenient and less safe.
     It is never written into the page or the URL. */

  var REPO = { owner: 'TahirQadri88', name: 'PersonalWebsite', branch: 'main' };

  /* ---- Where a publish goes ------------------------------------------

     Served from admin.tahirqadri.com.pk, the editor has a Worker on its
     own origin. Publishing then means posting the files to /publish and
     letting the Worker commit them: the GitHub token lives there as a
     secret and never touches this device. The sign-in is what identifies
     you, so there is nothing to type and nothing to keep.

     This used to say the page was sitting behind Cloudflare Access and
     that the Access cookie identified you. Neither is true of what is
     deployed — the Worker is on its Firebase path, Access is not
     configured, and that host serves this page to anyone who asks. What
     checks who you are is the Firebase ID token this page sends and the
     Worker verifies. Said here as well as in the Worker because this is
     the end that decides whether to ask for a token at all.

     Opened any other way — from the file system, or from the public
     address — there is no Worker to call, so it falls back to asking for
     a GitHub token as before, unless the page is on plain http, where it
     refuses to ask at all; see `insecureOrigin`. `Files…` works
     everywhere regardless. */
  var BACKEND = location.protocol === 'https:' && /^admin\./.test(location.hostname)
    ? '/publish'
    : '';

  /* ---- Is the deployed Worker the one this editor expects? ------------

     The Worker is deployed by hand, on its own. This page is not: the
     Worker fetches it from the public address every time, so the editor
     is always current and the Worker may be anything. Nothing said so
     until a publish had already sent half the library and stopped on the
     rest — the Worker was a week old, and did not count works/ or
     files/cards/ among the paths it would write.

     Two questions, then, asked before anything is written rather than
     during. The version catches a Worker somebody changed and recorded.
     The paths catch one they changed and did not: whatever the version
     claims, a Worker that will not take a work page cannot publish this
     library, and it is better to hear that on load. */
  var WORKER_EXPECTS = '2026-12-06.1';

  /* This editor's own version, bumped whenever admin.js changes in a way
     a publish depends on. It exists because a tab left open goes on
     running the code it loaded with, however long ago that was, and the
     result is not an error — it is worse. The old code rebuilds every
     page exactly as it already stands, the Worker finds nothing
     differing, and the publish reports success while the edit sits in a
     browser nobody reloads. That is not a hypothetical: an update to a
     post was lost to it. */
  var EDITOR_VERSION = '2026-12-06.1';

  /* The policy every generated page carries, as one string rather than
     four copies of it. Four builders each keep their own <head>, which is
     exactly the drift this file records paying for once — a standfirst
     patched in one builder and left in the other while the test went
     green. GitHub Pages cannot set a response header, so a meta policy is
     the only kind these pages can have; `frame-ancestors` cannot ride in
     one and is therefore absent. It must stay identical to the policy in
     index.html, work.html and 404.html, and there is a guard that says so. */
  var CSP = "default-src 'none'; script-src 'self'; " +
    "style-src 'self' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data:; connect-src 'self'; " +
    "base-uri 'none'; form-action 'none'";

  /* One of each kind of file a publish sends, as a specimen to test the
     Worker's own list against — not real names, just shapes. */
  var WRITES = ['content.js', 'sitemap.xml', 'index.html', 'posts/a.html', 'works/a.html',
                'apps/a.html', 'files/cards/a.jpg', 'files/media/a/a.jpg',
                'records/a.json', 'records/_library.json', 'search-index.js'];

  function workerTrouble(report) {
    var patterns = [];
    (report.writable || []).forEach(function (source) {
      try { patterns.push(new RegExp(source)); } catch (error) { /* not one we can read */ }
    });
    var refused = WRITES.filter(function (path) {
      return !patterns.some(function (pattern) { return pattern.test(path); });
    });
    if (refused.length) {
      return 'The Worker deployed at ' + location.hostname + ' will not write ' +
        refused.join(' or ') + ', which this editor publishes.';
    }
    if (report.version !== WORKER_EXPECTS) {
      return 'The Worker deployed at ' + location.hostname + ' is version ' +
        (report.version || 'unknown') + '; this editor expects ' + WORKER_EXPECTS + '.';
    }
    return '';
  }

  /* Two things check on load whether this page can publish what it thinks
     it can — the Worker's version and the editor's own — and both say so
     in the same box. Each adds a line rather than replacing what is
     there: they are independent faults, a tab old enough to matter can be
     pointed at a Worker old enough to matter, and writing textContent
     meant whichever answer came back second was the only one seen. */
  function warnOnLoad(text) {
    var box = document.getElementById('worker-status');
    if (!box) return;
    var line = document.createElement('span');
    line.className = 'admin-status-line';
    line.textContent = text;
    box.appendChild(line);
    box.hidden = false;
  }

  function sayWorkerIsOld(what) {
    /* Refused outright, not half done: the Worker checks every file
       before it writes any of them, so a publish it will not accept
       leaves the repository exactly as it was. Worth saying — the
       question on reading this is whether something is now half
       published. */
    warnOnLoad(what +
      ' Publishing will be refused, and nothing committed, until it is brought up to date:' +
      ' in Cloudflare open the Worker → Edit code, replace all of it with' +
      ' worker/src/index.js from the repository, and Deploy.');
  }

  /* Is this tab running the editor the site is currently serving?

     Asks for admin.js again, past the cache, and reads the version out of
     the text rather than trusting a header — a tab that has been open for
     hours has the old file in memory, not in any cache a header governs.
     Behind the Worker this resolves the same way, since it proxies every
     path through to the public site.

     Silent when it cannot tell. A check that fails must never block a
     publish or claim something is wrong: opened from the file system
     there is nothing to fetch, and that is not a fault. */
  function checkEditor() {
    fetch('admin.js', { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('no admin.js');
        return response.text();
      })
      .then(function (source) {
        var match = /var EDITOR_VERSION = '([^']+)'/.exec(source);
        if (!match || match[1] === EDITOR_VERSION) return;
        warnOnLoad(
          'This tab is running an older copy of the editor — version ' + EDITOR_VERSION +
          ', where the site is now serving ' + match[1] + '. Reload before publishing.' +
          ' An old tab rebuilds every page the way it used to be, which is what is' +
          ' already published, so a publish from here can report success and commit' +
          ' nothing at all.');
      })
      .catch(function () { /* cannot tell, so says nothing */ });
  }

  /* The publishing address, and why saying nothing about it was wrong.

     `admin.html` is committed, so GitHub Pages serves it at the public
     address too — and opened there `BACKEND` is empty, because the Worker
     that holds the GitHub token is only on `admin.`. Everything about the
     page looks identical; the difference shows up at the one moment it is
     most expensive, when Publish asks for a token nobody has on them.
     That was read as the editor malfunctioning, and it is the editor
     keeping a fact to itself: the same rule as the Worker's own errors —
     an error should name its own remedy. Said on load, so there is time
     to move, and again where the dialog used to open with no explanation.

     Only over http(s): opened from the file system there is no Worker
     anywhere and the token is the right and only answer. */
  var EDITOR_HOME = 'https://admin.tahirqadri.com.pk/';

  function wrongAddress() {
    return !BACKEND && /^https?:$/.test(location.protocol);
  }

  /* A page served over plain http is a page anybody on the network can
     rewrite, and this one legitimately asks for a token that can write to
     the repository. The two together are the whole of the danger: a
     reader on a café or university network cannot tell the real dialog
     from one an attacker put there, and the real one is asking for
     exactly the thing worth stealing.

     `isSecureContext` is the browser's own answer rather than our guess
     at one, and it is the answer we want in all four cases. https is
     secure. `file://` is secure — opened from the file system there is no
     Worker anywhere and the token is the right and only answer, which is
     why this is not simply "refuse unless https". `http://localhost` is
     secure too, which matters: the editor has to be opened over http to
     read a post's page back, and `python -m http.server` is the
     documented way to do it. http on a real host is the one case left,
     and it is the one case refused.

     The stored token cannot leak this way either, and that is the
     browser's doing rather than ours: http://tahirqadri.com.pk and
     https://tahirqadri.com.pk are separate origins, so they hold
     separate storage, and a token typed into the https copy was never
     readable from the http one. This is about the token not being asked
     for in a place it can be taken. */
  function insecureOrigin() {
    return location.protocol === 'http:' && !window.isSecureContext;
  }

  var INSECURE_WHY = 'This page is being served over http, which anyone on' +
    ' the same network can read and rewrite — so it must not ask for a' +
    ' GitHub token. Open ' + EDITOR_HOME + ' and publishing needs no token' +
    ' at all. Files… still works here.';

  function checkAddress() {
    if (insecureOrigin()) {
      warnOnLoad(INSECURE_WHY);
      return;
    }
    if (!wrongAddress()) return;
    warnOnLoad('This is the public copy of the editor, at ' + location.host +
      '. Publishing from here has to ask for a GitHub token, because the' +
      ' Worker that holds one is only at admin.tahirqadri.com.pk. Open' +
      ' ' + EDITOR_HOME + ' instead and there is nothing to type.' +
      ' Files… works either way.');
  }

  function checkWorker() {
    if (!BACKEND) return;
    fetch('/version')
      .then(function (response) {
        /* A Worker older than this check has no /version to answer with.
           The request falls through to its pass-through instead and comes
           back as the public site's own 404 — HTML, not JSON. Either way
           it is not a Worker that can say, which is itself the answer. */
        if (!response.ok) throw new Error('no /version');
        return response.json();
      })
      .then(function (report) {
        var trouble = workerTrouble(report);
        if (trouble) sayWorkerIsOld(trouble);
      })
      .catch(function () {
        sayWorkerIsOld('The Worker deployed at ' + location.hostname +
          ' is too old to say which version it is.');
      });
  }

  /* ---- Signing in ----------------------------------------------------

     Fill these two in and the passphrase box becomes a real login: the
     editor signs in against your Firebase project and sends the ID token
     Google issues, which the Worker verifies before it commits anything.
     Leave them empty and the passphrase latch below is all there is.

     `apiKey` is not a secret. Firebase web keys identify a project, they
     do not authorise anything — what authorises is the signed-in user,
     and the Worker checks that. It is meant to be in the page. */
  var FIREBASE = {
    apiKey: 'AIzaSyAqRt1iipb_cJXg2kmB3sN16faagl39Ibo',
    project: 'tahirqadri-website'
  };

  var SIGNED_IN = 'editor-firebase-session';

  function firebaseConfigured() {
    return Boolean(FIREBASE.apiKey && FIREBASE.project);
  }

  function readSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SIGNED_IN) || 'null');
    } catch (error) {
      return null;
    }
  }

  function writeSession(session) {
    try {
      sessionStorage.setItem(SIGNED_IN, JSON.stringify(session));
    } catch (error) { /* private mode */ }
  }

  /* What the session holds, and why there has to be a way to put it down.

     Two tokens come back from a sign-in. The ID token is the one the
     Worker checks, it lasts an hour, and `freshToken` below swaps it
     early rather than late. The refresh token beside it is the one that
     matters here: it does not expire, and anything that can read this
     origin's storage can go on minting ID tokens with it — a borrowed
     laptop left open, an extension, a fault in this page. `sessionStorage`
     is the right shelf for it (it goes when the tab does, unlike the
     GitHub token's "keep it on this device"), but until this function
     existed the only way to put the session down was to close the tab,
     and nobody closes a tab to be safe.

     What this CANNOT do, said plainly rather than implied: it does not
     revoke the refresh token at Google. There is no endpoint for that a
     web client may call — revoking is the Admin SDK's `revokeRefreshTokens`,
     which needs a service-account key, and putting one of those in the
     Worker would add a secret far more dangerous than the thing it
     guards. So this removes the token from the device, which is the whole
     of what this page can honestly offer. If a device is actually lost,
     the remedy is to change the password in the Firebase console: that
     invalidates every refresh token the account has issued. It is written
     on the button's own confirmation rather than in a README, for the
     reason the Worker's errors already follow — the fix is no use where
     nobody looks for it. */
  function signOut() {
    try { sessionStorage.removeItem(SIGNED_IN); } catch (error) { /* private mode */ }
    try { sessionStorage.removeItem('editor-open'); } catch (error) { /* private mode */ }
    /* The GitHub token too. It is a different key to a different thing,
       but a person pressing Sign out means "this device is done", and
       leaving the one that writes to the repository behind would answer
       half the request. */
    forgetToken();
    location.reload();
  }

  function identityCall(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().then(function (data) {
        if (response.ok) return data;
        var reason = (data && data.error && data.error.message) || ('HTTP ' + response.status);
        /* Google's wording is for developers. These three are the ones a
           person actually hits. */
        if (/EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_LOGIN_CREDENTIALS/.test(reason)) {
          reason = 'That email and password do not match.';
        }
        if (/TOO_MANY_ATTEMPTS/.test(reason)) reason = 'Too many tries. Wait a few minutes.';
        throw new Error(reason);
      });
    });
  }

  function signIn(email, password) {
    return identityCall(
      'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(FIREBASE.apiKey),
      { email: email, password: password, returnSecureToken: true }
    ).then(function (data) {
      writeSession({
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + (Number(data.expiresIn || 3600) - 120) * 1000,
        email: data.email
      });
      return data;
    });
  }

  /* An ID token lasts an hour. A long editing session outlives it, so it
     is exchanged for a fresh one before it goes rather than after — a
     publish that fails on an expired token is a publish you have to think
     about. */
  function freshToken() {
    var session = readSession();
    if (!session) return Promise.reject(new Error('not signed in'));
    if (Date.now() < session.expiresAt) return Promise.resolve(session.idToken);
    return identityCall(
      'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(FIREBASE.apiKey),
      { grant_type: 'refresh_token', refresh_token: session.refreshToken }
    ).then(function (data) {
      session.idToken = data.id_token;
      session.refreshToken = data.refresh_token;
      session.expiresAt = Date.now() + (Number(data.expires_in || 3600) - 120) * 1000;
      writeSession(session);
      return session.idToken;
    });
  }
  var TOKEN_KEY = 'editor-github-token';

  function readToken() {
    try {
      return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
    } catch (error) {
      return '';
    }
  }

  function writeToken(value, remember) {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
      (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, value);
    } catch (error) { /* private mode */ }
  }

  function forgetToken() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
    } catch (error) { /* private mode */ }
  }

  /* UTF-8 to base64, in chunks so a long file does not blow the argument
     limit of String.fromCharCode. */
  function toBase64(text) {
    return bytesToBase64(new TextEncoder().encode(text));
  }

  /* The same chunking, but for bytes already raw — a card image, not
     text re-encoded as UTF-8, which would corrupt it. */
  function bytesToBase64(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }

  var status = document.getElementById('publish-status');
  var publishButton = document.getElementById('publish');

  /* The Publish button rides in the bar at the top; this line does not.
     On a phone, part way down a long piece, that meant pressing Publish
     and seeing nothing happen at all — the answer was on screen, several
     screens away. So the button says what it is doing while it does it,
     and anything final brings the line into view rather than waiting to
     be found. */
  function say(message, kind, items) {
    status.className = 'admin-status' + (kind ? ' is-' + kind : '');
    status.textContent = message;
    if (items && items.length) {
      var list = document.createElement('ul');
      list.className = 'admin-status-list';
      items.forEach(function (item) {
        var line = document.createElement('li');
        line.textContent = item;
        list.appendChild(line);
      });
      status.appendChild(list);
    }
    if (kind) bring(status);
  }

  /* Only when it is not already there — scrolling a page that is already
     showing the thing is a jolt with nothing gained. */
  function bring(node) {
    var box = node.getBoundingClientRect();
    if (box.top >= 60 && box.bottom <= window.innerHeight) return;
    node.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function busy(on, label) {
    publishButton.disabled = on;
    publishButton.textContent = on ? (label || 'Publishing…') : 'Publish';
  }

  function api(path, token, options) {
    var settings = options || {};
    return fetch('https://api.github.com/repos/' + REPO.owner + '/' + REPO.name + path, {
      method: settings.method || 'GET',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: settings.body ? JSON.stringify(settings.body) : undefined
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          var reason = data && data.message ? data.message : 'HTTP ' + response.status;
          if (response.status === 401) reason = 'the token was refused — it may be wrong or expired';
          if (response.status === 403 || response.status === 404) {
            reason = 'the token cannot write to ' + REPO.owner + '/' + REPO.name +
              ' — check it has Contents: Read and write on this repository';
          }
          throw new Error(reason);
        }
        return data;
      });
    });
  }

  /* Everything the current state of the editor should write. */
  /* A Promise, not a plain array — rendering every card is the one part
     of a publish that can't happen synchronously, since it waits on
     fonts and on the canvas itself. */
  function filesToCommit(onlyChanged) {
    var out = [{ path: 'content.js', text: buildContent() }, { path: 'sitemap.xml', text: buildSitemap() }];
    /* problems() has already refused a publish that could not splice this,
       so reaching here with no text means there was nothing to write. */
    if (indexHtml) {
      var home = buildIndex(indexHtml);
      if (home.text) out.push({ path: 'index.html', text: home.text });
    }
    /* The two landing pages. Written whole from content.js every time,
       like a work's page — nothing about either lives anywhere else, so
       there is never a reason not to regenerate one. Unlike index.html
       they need nothing read back first, which is why they are not
       conditional on anything. */
    out.push({ path: 'fatawa/index.html', text: buildFatawa() });
    out.push({ path: 'author/index.html', text: buildAuthor() });
    /* Small and built from the whole library, so they always go: the
       order and the site's words, and the search text of every post. */
    out.push({ path: 'records/_library.json', text: buildLibrary() });
    out.push({ path: 'search-index.js', text: buildSearchIndexFile() });
    var sending = {};
    allRecords().forEach(function (entry) {
      /* The one line this whole change turns on. Everything above is built
         from the whole library and always goes; a record's own page, card
         and json are its author's words and go only when those have moved. */
      if (onlyChanged && !recordChanged(entry)) return;
      sending[entry.record.id] = true;
      /* Before anything below can return: a post whose page is not in
         hand still has a record, and the record is what this file is. */
      out.push({ path: recordPath(entry.record), text: buildRecordFile(entry.record) });
      if (isApp(entry)) {
        /* Regenerated in full every publish, like a work's own page:
           nothing about an app lives anywhere but content.js, so there is
           no "has the writing changed" question to answer for it. */
        if (entry.record.page) out.push({ path: entry.record.page, text: buildApp(entry.record, entry) });
      } else if (isPost(entry)) {
        if (!entry.record.page || bodies[entry.record.id] === undefined) return;
        out.push({ path: entry.record.page, text: buildPost(entry.record, entry) });
      } else {
        out.push({ path: 'works/' + entry.record.id + '.html', text: buildWork(entry.record, entry) });
      }
    });
    /* The pictures inside the posts going out, that are not in the
       repository yet — a picture lands with the page that shows it. */
    out = out.concat(mediaFiles(sending));
    return buildCardFiles(onlyChanged).then(function (cards) { return out.concat(cards); });
  }

  function commitAll(token, files, message) {
    var head;
    return api('/git/ref/heads/' + REPO.branch, token)
      .then(function (ref) {
        head = ref.object.sha;
        return api('/git/commits/' + head, token);
      })
      .then(function (commit) {
        var baseTree = commit.tree.sha;
        return Promise.all(
          files.map(function (file) {
            /* A card image's `text` is already base64 — see buildCardFiles
               — everything else is UTF-8 that still needs encoding. */
            var content = file.binary ? file.text : toBase64(file.text);
            return api('/git/blobs', token, {
              method: 'POST',
              body: { content: content, encoding: 'base64' }
            }).then(function (blob) {
              return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha };
            });
          })
        ).then(function (tree) {
          return api('/git/trees', token, { method: 'POST', body: { base_tree: baseTree, tree: tree } });
        });
      })
      .then(function (tree) {
        return api('/git/commits', token, {
          method: 'POST',
          body: { message: message, tree: tree.sha, parents: [head] }
        });
      })
      .then(function (commit) {
        return api('/git/refs/heads/' + REPO.branch, token, {
          method: 'PATCH',
          body: { sha: commit.sha }
        }).then(function () {
          return commit;
        });
      });
  }

  var tokenDialog = document.getElementById('token-dialog');
  var tokenInput = document.getElementById('token');
  var tokenRemember = document.getElementById('token-remember');
  var tokenError = document.getElementById('token-error');
  var publishing = false;

  /* The Worker does the same work commitAll does, on the other side of
     the wire. It answers with the commit it made, or with a sentence
     saying why it made none. */
  function commitViaBackend(files, message) {
    /* Firebase proves who you are with a token in the header. Cloudflare
       Access proves it with a cookie the browser sends by itself. */
    var withToken = firebaseConfigured() ? freshToken() : Promise.resolve('');
    return withToken.then(function (token) {
      var headers = { 'content-type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      return fetch(BACKEND, {
        method: 'POST',
        credentials: 'include',
        headers: headers,
        body: JSON.stringify({ files: files, message: message })
      });
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok) return data;
        if (response.status === 401 || response.status === 403) {
          throw new Error((data.message || 'you are not signed in') + ' Reload the page and sign in again.');
        }
        throw new Error(data.message || 'HTTP ' + response.status);
      });
    });
  }

  function publish(token) {
    if (publishing) return;
    var found = problems();
    if (found.length) {
      say('Fix these first:', 'bad', found);
      return;
    }

    publishing = true;
    busy(true, 'Drawing…');
    say('Drawing this publish’s cards…');

    var everything = mustRebuildAll();
    say(everything
      ? 'Rebuilding every page and card…'
      : 'Drawing the cards for what you changed…');

    filesToCommit(!everything)
      .then(function (files) {
        var content = files[0].text;
        try {
          var check = {};
          new Function('window', content).call(check, check);
          if (!check.siteContent || !check.siteContent.categories) throw new Error('no categories');
        } catch (error) {
          var wrapped = new Error('The generated content.js did not parse, so nothing was sent: ' + error.message);
          wrapped.silent = true;
          throw wrapped;
        }

        busy(true, 'Publishing…');
        say('Publishing ' + files.length + (files.length === 1 ? ' file…' : ' files…'));
        var titles = files.map(function (file) { return file.path; }).join(', ');
        return BACKEND
          ? commitViaBackend(files, 'Update from the editor')
          : commitAll(token, files, 'Update from the editor\n\n' + titles);
      })
      .then(function (commit) {
        publishing = false;
        busy(false);
        /* Read before it is cleared, three lines down. Whether anything
           was edited is the difference between the two readings of an
           empty commit below. */
        var hadEdits = dirty;
        dirty = false;
        dirtyNote.textContent = '';
        /* Only a publish that really committed clears the kept drafts.
           `commit.sha` is the same signal the block below reads to tell a
           real publish from one that sent 46 identical files — and in
           that second state the words still exist nowhere but here, so
           throwing the backup away would be the one moment it was needed. */
        if (commit.sha) dropAllDrafts();
        /* What is on the branch now is what the editor holds, so the next
           publish measures against this. Only after a real commit: a
           publish that failed changed nothing, and moving the baseline
           there would make the next one skip the files that never went. */
        if (commit.sha) takeBaseline();
        /* The Worker sends back what it actually wrote, which is not what
           it was handed: the whole library goes over, and only the files
           that differ from the branch are committed. Saying "3 files"
           after offering 46 is the truthful number, and the one that
           makes it obvious when a change did not take. */
        var wrote = (commit.files || []).length;
        if (!commit.sha) {
          /* Nothing differing is a fine answer to a publish you made
             without changing anything. It is the opposite of fine when
             you just edited something, and this used to say so in the
             same green as a real publish — so an edit that never left the
             browser read as an edit that went out. It happened: an update
             to a post was published from a tab left open since before the
             site last changed, that tab regenerated every page exactly as
             it already stood, and the editor called it success. */
          if (!hadEdits) {
            say(commit.message || 'Nothing had changed, so nothing was published.', 'good');
            return;
          }
          say('Your changes did not go out. The publish reached the repository, ' +
            'but every file it sent was identical to what is already there — so ' +
            'nothing was committed and the site is unchanged.', 'bad', [
              'The usual cause is this tab: left open since before the site last ' +
                'changed, it rebuilds every page the old way, and the old way is ' +
                'what is already published. Reload the editor and try again.',
              'If you were editing a post, open its row after reloading so its ' +
                'writing is read back before you publish.'
            ]);
          return;
        }
        say('Published ' + wrote + (wrote === 1 ? ' file' : ' files') +
          '. The site rebuilds in about a minute. Commit ' + commit.sha.slice(0, 7) + '.', 'good');
      })
      .catch(function (error) {
        publishing = false;
        busy(false);
        say(error && error.silent ? error.message : 'Nothing was published: ' + error.message, 'bad');
        /* This dialog asks for a personal GitHub token, which only means
           anything in the no-backend path — behind the Worker there is
           nothing to type into it, and re-opening it there sends the
           same request again with the same result, which reads as the
           editor being stuck. It used to open on the word "token"
           appearing anywhere in the error, which also matched two
           messages that have nothing to do with a token this device
           could supply: the Worker's own stored GitHub secret expiring,
           and a sign-in that has lapsed. Both are real, both are already
           said plainly on the line above — reload and sign in again for
           the second, a new `wrangler secret put GITHUB_TOKEN` for the
           first, worker/README.md has both. */
        if (!BACKEND && !insecureOrigin() && !(error && error.silent) && /token/.test(error.message)) {
          tokenError.textContent = error.message;
          tokenDialog.showModal();
        }
      });
  }

  document.getElementById('publish').addEventListener('click', function () {
    /* Check before asking for anything. Handing over a token and only
       then being told a post has no writing in it is the wrong order to
       find that out in. */
    var found = problems();
    if (found.length) {
      say('Fix these first:', 'bad', found);
      return;
    }

    /* Behind the backend there is nothing to ask for — the Worker holds
       the token, and the sign-in says who you are. */
    if (BACKEND) {
      publish('');
      return;
    }
    /* Before the token is read as well as before it is asked for. A
       token stored by the https copy is not readable here — separate
       origins, separate storage — but refusing early means there is one
       answer to "may this page use a token" rather than two. */
    if (insecureOrigin()) {
      say(INSECURE_WHY, 'bad');
      return;
    }

    var token = readToken();
    if (token) {
      publish(token);
      return;
    }
    tokenError.textContent = wrongAddress()
      ? 'This is the public copy of the editor. Open ' + EDITOR_HOME +
        ' and Publish needs no token at all.'
      : '';
    tokenInput.value = '';
    tokenDialog.showModal();
  });

  document.getElementById('token-form').addEventListener('submit', function () {
    var value = tokenInput.value.trim();
    if (!value) return;
    writeToken(value, tokenRemember.checked);
    tokenInput.value = '';
    publish(value);
  });

  document.getElementById('token-forget').addEventListener('click', function () {
    forgetToken();
    tokenError.textContent = 'Forgotten. You will be asked again next time you publish.';
  });

  /* ---- Unlocking ---- */

  function unlock() {
    document.body.classList.remove('is-locked');
    try { sessionStorage.setItem('editor-open', '1'); } catch (error) { /* private mode */ }
    render();
    /* After render, so every record is in the model, and before anything
       can have been edited. */
    takeBaseline();
    loadIndex();
    checkWorker();
    checkEditor();
    checkAddress();
  }

  var gateForm = document.getElementById('gate-form');
  var gateError = document.getElementById('gate-error');
  var emailInput = document.getElementById('email');
  var passInput = document.getElementById('pass');

  /* With Firebase configured the gate is a real sign-in rather than a
     latch: the email and password go to Google, and what comes back is a
     token the Worker can check. The passphrase, which only ever hid the
     page from passers-by, is not asked for at all. */
  var signOutButton = document.getElementById('sign-out');
  if (signOutButton && firebaseConfigured()) {
    signOutButton.hidden = false;
    signOutButton.addEventListener('click', function () {
      /* The one dialog a phone draws itself, the same argument the Link
         control already makes. What it says is the part that cannot go in
         a README: removing the session here does not revoke it at Google. */
      var ok = window.confirm(
        'Sign out of this device?\n\n' +
        'This removes the sign-in and any stored GitHub token from this ' +
        'browser. It does not revoke the sign-in at Google — if this ' +
        'device is lost, change the password in the Firebase console, ' +
        'which invalidates every session the account has issued.');
      if (ok) signOut();
    });
  }

  if (firebaseConfigured()) {
    document.getElementById('email-label').hidden = false;
    emailInput.hidden = false;
    document.getElementById('pass-label').textContent = 'Password';
    passInput.autocomplete = 'current-password';
    emailInput.focus();
    document.querySelector('.gate-note').textContent =
      'Signing in is what lets you publish. The words you type go to Firebase, ' +
      'never into this page, and nothing that can write to GitHub is kept on this device.';
  }

  gateForm.addEventListener('submit', function (event) {
    event.preventDefault();
    gateError.textContent = '';

    if (firebaseConfigured()) {
      var email = emailInput.value.trim();
      if (!email || !passInput.value) {
        gateError.textContent = 'Both, please.';
        return;
      }
      gateError.textContent = 'Signing in…';
      signIn(email, passInput.value).then(function () {
        passInput.value = '';
        gateError.textContent = '';
        unlock();
      }).catch(function (error) {
        gateError.textContent = error.message;
        passInput.select();
      });
      return;
    }

    /* There is no second way in, and that is the point.

       What stood here was a passphrase latch: the typed words hashed and
       compared against a SHA-256 constant in this file. Its own comment
       was honest about it — a static site has no server, so anyone who
       opens the developer tools reads straight past it — and it was
       already dead code, since Firebase has been configured for months
       and `firebaseConfigured()` takes the branch above.

       Two reasons it is gone rather than left harmlessly sitting there.
       The constant was a bare, unsalted hash of a human-chosen phrase in
       a PUBLIC repository, which is cracked offline in minutes and tells
       anyone who does so a phrase the author may have used elsewhere. And
       if Firebase were ever unconfigured — a typo in the project id, a
       key cleared while debugging — the latch would silently become the
       only gate again, which is the fail-open shape this codebase has
       already been bitten by once in the Worker's EDITOR_EMAIL.

       So an unconfigured editor refuses instead. `Files…` is unaffected
       and needs no sign-in at all, which is the honest fallback: it hands
       over the files to paste in by hand. */
    gateError.textContent = 'This editor has no sign-in configured, so it cannot be' +
      ' opened. Set FIREBASE in admin.js. Files… needs no sign-in.';
  });

  /* Stays open for the rest of the browser session, so a reload while
     writing does not ask again — but only while there is a session to go
     with it. Otherwise the page would open and the first publish would
     fail on a token it never had.

     The condition used to read `firebaseConfigured() && !readSession()`,
     which was right while the passphrase latch existed: with no Firebase
     there was no session to want, and the latch was what had opened the
     page. With the latch gone a sign-in is the only way in, so BOTH have
     to hold — a sign-in configured, and a session to go with it.

     Requiring only the session was tried first and the guard caught it:
     with Firebase unconfigured, a session left in storage still opened
     the editor, 42 rows and all. A session is a thing that is merely
     *there*; whether it can be checked at all is a separate question, and
     that is the one the latch used to answer wrongly. */
  var alreadyOpen = false;
  try { alreadyOpen = sessionStorage.getItem('editor-open') === '1'; } catch (error) { /* private mode */ }
  if (!firebaseConfigured() || !readSession()) alreadyOpen = false;
  if (alreadyOpen) unlock();
})();
