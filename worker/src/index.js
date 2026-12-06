/* The editor's backend.

   One Cloudflare Worker sitting on admin.tahirqadri.com.pk. It does two
   things and refuses everything else:

     POST /publish   commits the files the editor sends, to GitHub
     anything else   fetches the same path from the public site

   The second is what makes the first simple. The editor is served through
   this Worker rather than from the public address, so the page and the
   endpoint share an origin: no CORS and no preflight.

   What guards it, exactly, because this comment used to claim more than
   the deployment delivers. It said Cloudflare Access stood in front of
   both and that a visitor who had not signed in never received admin.html
   at all. That is true of the Access configuration and FALSE of the one
   that is live: `FIREBASE_PROJECT` is set and the two `ACCESS_*` are not,
   so Access is not in the path, and an anonymous GET of this host returns
   admin.html — checked against the running Worker, not inferred.

   So the single lock is `identify()` below: the Firebase ID token's
   signature verified against Google's own JWKS, and then the one address
   in EDITOR_EMAIL. Nothing stands in front of it. That is enough, and it
   is enough for a reason worth stating rather than assuming — the page it
   hands out holds only words that are already published, and it can write
   nothing by itself. But it is ONE lock, so the comment must not read as
   though it were two. A reader who believes Access is here will weigh a
   change to `identify()` as though something else were behind it.

   Put Access in front of this host and both halves become true again;
   until then this is the honest account.

   The GitHub token lives here as a Worker secret. It is never sent to a
   browser and never stored on a phone or a laptop, which is the whole
   point of there being a Worker.

   Nothing in this folder is part of the website. The site stays plain
   static files that open from the file system; this is a separate thing
   that gets deployed separately. See README.md beside this file. */

const GITHUB = 'https://api.github.com';

/* Bumped whenever this file changes in a way the editor depends on.

   This file is deployed by hand to Cloudflare, separately from the site.
   The editor is not — it is fetched fresh from the public address on
   every load — so the two drift apart silently, and the first sign of it
   is a publish stopping half way on a path the deployed copy has never
   heard of. That is not a hypothetical: this sat a week behind, without
   works/ or files/cards/ among the paths below, so every publish was
   refused whole — checkFiles below reads every file before commitAll
   writes any, which at least means nothing lands half done. The editor
   asks /version on load now, so the drift is said before anything is
   sent rather than after. */
const WORKER_VERSION = '2026-12-06.1';

/* The token here can write to the repository, so this endpoint must not
   become a way to write anything anywhere. Only what the editor
   legitimately produces is accepted: content.js and sitemap.xml, a
   post's own page, and — since every work and fatwa got one too, so a
   shared link carries a real title and picture instead of the same
   generic preview whichever one it named — a work's own page as well.

   Capitals as well as lowercase, and that is not tidiness. An id is
   lowercase and checked for it, but a post's `page` is a separate field
   and is not checked at all: posts/Reservations-Shariah-Screening-Stocks.html
   sat in the library from August, and could not be published from here,
   because this list would not have it. It had reached the repository
   through the token path, which does not come this way. Since every
   publish rewrites every post, that one file refused every publish there
   was — the library cannot go up while any single page in it is
   unwritable, so the failure named a piece nobody was editing.

   That page has since been renamed to lowercase and the old one deleted.
   Capitals stay allowed here anyway: what let it happen is that `page`
   takes whatever it is given, and that is still true.

   Still no dot, no slash, no space inside a name: what this list is for
   is making sure a path cannot climb out of the folder it names. */
const WRITABLE = [
  /^content\.js$/,
  /^sitemap\.xml$/,
  /* The homepage. The editor does not generate it whole — it commits the
     page that is already there with its own blocks written back in
     between markers, so that the author's introduction, the hero and the
     contact lines can be edited in a form and still arrive as real HTML
     rather than being drawn by a script a crawler never runs. */
  /^index\.html$/,
  /^posts\/[A-Za-z0-9-]+\.html$/,
  /^works\/[A-Za-z0-9-]+\.html$/,
  /* An app's own page. Built from fields rather than written, so it is
     regenerated in full on every publish the way a work's page is. */
  /^apps\/[A-Za-z0-9-]+\.html$/,
  /* The two landing pages, both generated whole from content.js. Named
     exactly, not by a pattern: these are the only two files either
     folder may ever hold, and a pattern would let the editor write a
     third nobody asked for. */
  /^fatawa\/index\.html$/,
  /^author\/index\.html$/,
  /^files\/cards\/[A-Za-z0-9-]+\.jpg$/,
  /* A picture inside a post — a seal, a stamp, a signature, calligraphy.
     One folder per record, named by the editor, lowercase only: the
     editor writes these names itself, so nothing it produces needs a
     capital. Two segments exactly, and only the three raster types a
     browser shrinks to — never .svg, which is a document that can carry
     script, and never anything a server would read as a page. */
  /^files\/media\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/,
  /* One file per record, named by its id. Lowercase only, like the
     pictures above: an id is checked for exactly these characters before
     the editor will publish it, and every id in the library already is.
     Beside them the one file that is not a record — the library's order
     and the site's own words — named exactly, and the search text, which
     is a script the homepage loads on the first search. */
  /^records\/[a-z0-9-]+\.json$/,
  /^records\/_library\.json$/,
  /^search-index\.js$/
];

const MAX_FILE_BYTES = 512 * 1024;
/* Every publish regenerates content.js, sitemap.xml, every work and post's
   own page, and every record's card — the whole library, not just what
   changed, so there is never a "does this still match" question to answer
   by hand. That means the count grows with the library itself: it was
   already past 40 with 22 works and posts (2 + 22 pages + 22 cards = 46),
   which made an ordinary publish fail as "too many files." Room for the
   library to keep growing for years, not a number sized to today's count. */
const MAX_FILES = 1000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/* Headers every answer from here carries, whatever it is.

   GitHub Pages cannot set a header at all — read off the live site, the
   apex sends no `x-content-type-options`, no `referrer-policy` and no
   HSTS — so the static half of the site has to make do with a meta CSP.
   This half is a Worker and can simply set them, so it does.

   `nosniff` matters most on the pass-through, which serves whatever the
   public site serves; `no-referrer` rather than a softer value because
   nothing here has an outbound link worth a referrer, and the admin
   host's own path should not travel; `DENY` because there is no reason
   to frame the editor and every reason not to. */
const SAFE_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY'
};

function harden(headers) {
  for (const name of Object.keys(SAFE_HEADERS)) headers.set(name, SAFE_HEADERS[name]);
  return headers;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: harden(new Headers({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }))
  });
}

/* ---- Who is asking -----------------------------------------------------

   Two ways of proving it, and the Worker takes whichever is configured.

   Firebase — the editor signs in against a Firebase project and sends the
   ID token Google issues. Free, no card, and if you already run a Firebase
   project you already have the console for it.

   Cloudflare Access — Access puts a signed assertion on every request it
   lets through, and guards the page itself rather than only the publish.
   Needs a payment method on file even on the free plan.

   Either way the Worker verifies the signature itself rather than trusting
   that something upstream already did. A route can be misconfigured, and a
   Worker that assumes it is protected when it is not hands its token to
   the internet. */

function fromBase64Url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeSegment(value) {
  return JSON.parse(new TextDecoder().decode(fromBase64Url(value)));
}

/* Both issuers publish their public keys as JWKS and rotate them, so the
   set is fetched rather than pinned, and kept for an hour. */
const keyCache = new Map();

async function signingKeys(url) {
  const held = keyCache.get(url);
  if (held && Date.now() - held.at < 60 * 60 * 1000) return held.keys;
  const response = await fetch(url);
  if (!response.ok) throw new HttpError(500, 'could not read the signing keys');
  const body = await response.json();
  const keys = body.keys || [];
  keyCache.set(url, { keys, at: Date.now() });
  return keys;
}

async function verifyJwt(token, options) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new HttpError(401, 'the sign-in token is malformed');

  /* Anything at all can arrive in that header. Garbage is a refusal, not
     an error report — decoding it must not be allowed to fall through to
     the 500 handler and describe the insides of the parser. */
  let header;
  let payload;
  try {
    header = decodeSegment(parts[0]);
    payload = decodeSegment(parts[1]);
  } catch (error) {
    throw new HttpError(401, 'the sign-in token is malformed');
  }
  if (!header || !payload || typeof payload !== 'object') {
    throw new HttpError(401, 'the sign-in token is malformed');
  }
  if (header.alg !== 'RS256') throw new HttpError(401, 'the sign-in token is signed the wrong way');

  const keys = await signingKeys(options.jwksUrl);
  const key = keys.find((candidate) => candidate.kid === header.kid);
  if (!key) throw new HttpError(401, 'the sign-in token was signed by an unknown key');

  const publicKey = await crypto.subtle.importKey(
    'jwk',
    { kty: key.kty, n: key.n, e: key.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, fromBase64Url(parts[2]), signed);
  if (!ok) throw new HttpError(401, 'the sign-in token did not verify');

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) throw new HttpError(401, 'the sign-in has expired — sign in again');
  if (payload.nbf && payload.nbf > now + 60) throw new HttpError(401, 'the sign-in is not valid yet');

  const audience = [].concat(payload.aud || []);
  if (!audience.includes(options.audience)) throw new HttpError(401, 'the sign-in is for a different application');
  if (payload.iss !== options.issuer) throw new HttpError(401, 'the sign-in came from somewhere else');

  return payload;
}

async function verifyFirebase(request, env) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'not signed in — sign in and try again');
  const payload = await verifyJwt(token, {
    jwksUrl: 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
    issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT}`,
    audience: env.FIREBASE_PROJECT
  });
  if (!payload.sub) throw new HttpError(401, 'the sign-in names no one');
  return payload;
}

async function verifyAccess(request, env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) throw new HttpError(401, 'not signed in — reload the page and sign in again');
  return verifyJwt(token, {
    jwksUrl: `https://${env.ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`,
    issuer: `https://${env.ACCESS_TEAM}.cloudflareaccess.com`,
    audience: env.ACCESS_AUD
  });
}

async function identify(request, env) {
  let payload;
  if (env.FIREBASE_PROJECT) {
    payload = await verifyFirebase(request, env);
  } else if (env.ACCESS_TEAM && env.ACCESS_AUD) {
    payload = await verifyAccess(request, env);
  } else {
    /* Refusing is the only safe thing here. A Worker holding a token that
       can write to the repository must never fall open because a variable
       was left blank. */
    throw new HttpError(500, 'the Worker has no way to check who you are — set FIREBASE_PROJECT, or ACCESS_TEAM and ACCESS_AUD');
  }

  /* The second lock. Whichever service did the signing in, only this
     address may publish — so a policy widened by accident, or another
     account in the same Firebase project, still cannot.

     It used to read `if (env.EDITOR_EMAIL && …)`, which meant a blank or
     absent variable skipped the lock altogether and left every account
     in the Firebase project able to write to the repository. That is the
     same fault the check above refuses to make, in the same function,
     fourteen lines apart: a Worker holding a token that can write to the
     repository must never fall open because a variable was left blank.
     The `wrangler.toml` guard in the tests catches one half of it — a var
     set to "" — but a variable simply never added in the dashboard was
     covered by nothing. */
  if (!env.EDITOR_EMAIL) {
    throw new HttpError(500, 'the Worker has no EDITOR_EMAIL set — add it under Settings → Variables, as the one address that may publish');
  }
  if (payload.email !== env.EDITOR_EMAIL) {
    throw new HttpError(403, `${payload.email || 'that account'} may not publish`);
  }
  return payload;
}

/* ---- GitHub ---------------------------------------------------------- */

async function github(env, path, options) {
  const settings = options || {};
  const response = await fetch(GITHUB + `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}` + path, {
    method: settings.method || 'GET',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'scholarly-works-editor',
      'content-type': 'application/json'
    },
    body: settings.body ? JSON.stringify(settings.body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const reason = data && data.message ? data.message : `HTTP ${response.status}`;
    /* Naming the remedy, not just the fault. This message was read on a
       phone the morning the token was revoked, and "it may have expired"
       left nowhere to go — the fix is in the README, which is no use to
       someone looking at a status line. */
    if (response.status === 401) throw new HttpError(500, 'the stored GitHub token was refused — it may have expired. Set a new one in Cloudflare under Settings → Variables and Secrets, as GITHUB_TOKEN');
    if (response.status === 403 || response.status === 404) {
      throw new HttpError(500, 'the stored GitHub token cannot write to the repository');
    }
    throw new HttpError(502, `GitHub said: ${reason}`);
  }
  return data;
}

/* One commit holding every file, so content.js and sitemap.xml can never
   land out of step with each other. */
/* What git itself would call this file: sha1 over "blob <length>\0" and
   then the bytes. Worked out here rather than asked for — asking costs a
   request per file, and requests are the thing in short supply. */
async function blobSha(file) {
  const body = file.binary ? fromBase64Url(file.text) : new TextEncoder().encode(file.text);
  const header = new TextEncoder().encode(`blob ${body.length}\0`);
  const whole = new Uint8Array(header.length + body.length);
  whole.set(header, 0);
  whole.set(body, header.length);
  const digest = await crypto.subtle.digest('SHA-1', whole);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/* The editor rewrites the whole library on every publish — every work's
   page, every post's, every card — because nothing about a record lives
   anywhere but content.js, and regenerating all of it is what stops a
   page drifting from the entry it came from. That is right, and it is
   not a reason to send all of it.

   Sending all of it was costing a request per file. Cloudflare allows
   fifty in one go, and the library reached forty-six files, so a publish
   spent its allowance on blobs identical to the ones already there and
   died at the end with "too many subrequests" — a limit nobody had gone
   near when this was written, and one that arrives all at once.

   So: what is already in the branch is read in a single request, every
   file's sha is worked out here, and only what actually differs is sent.
   A publish that changes one post now sends one post. The pages that go
   are written straight into the tree, all of them in the one request the
   tree costs anyway; a card cannot go that way, since the tree API reads
   `content` as text and a picture is not text, so each changed card is
   still its own blob. Nothing changed at all is not an error — there is
   simply nothing to commit, and saying so is better than an empty one. */
async function commitAll(env, files, describe) {
  const branch = env.GITHUB_BRANCH || 'main';
  const ref = await github(env, `/git/ref/heads/${branch}`);
  const head = await github(env, `/git/commits/${ref.object.sha}`);

  const already = new Map();
  const current = await github(env, `/git/trees/${head.tree.sha}?recursive=1`);
  /* Truncated means the listing is incomplete, so an absent path proves
     nothing. Send everything rather than skip a file that only looks
     unchanged because its entry never arrived. */
  if (!current.truncated) {
    for (const entry of current.tree || []) {
      if (entry.type === 'blob') already.set(entry.path, entry.sha);
    }
  }

  const changed = [];
  for (const file of files) {
    if (already.get(file.path) !== await blobSha(file)) changed.push(file);
  }
  if (!changed.length) return null;

  const entries = [];
  for (const file of changed) {
    if (!file.binary) continue;
    const blob = await github(env, '/git/blobs', {
      method: 'POST',
      body: { content: file.text, encoding: 'base64' }
    });
    entries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  for (const file of changed) {
    if (file.binary) continue;
    entries.push({ path: file.path, mode: '100644', type: 'blob', content: file.text });
  }

  const tree = await github(env, '/git/trees', {
    method: 'POST',
    body: { base_tree: head.tree.sha, tree: entries }
  });
  const commit = await github(env, '/git/commits', {
    method: 'POST',
    body: { message: describe(changed.map((file) => file.path)), tree: tree.sha, parents: [ref.object.sha] }
  });
  await github(env, `/git/refs/heads/${branch}`, {
    method: 'PATCH',
    body: { sha: commit.sha }
  });
  return { commit, changed: changed.map((file) => file.path) };
}

/* ---- Publishing ------------------------------------------------------ */

function checkFiles(files) {
  if (!Array.isArray(files) || files.length === 0) throw new HttpError(400, 'no files were sent');
  if (files.length > MAX_FILES) throw new HttpError(400, 'too many files in one publish');
  return files.map((file) => {
    const path = String((file && file.path) || '');
    const text = (file && file.text) != null ? String(file.text) : null;
    if (text === null) throw new HttpError(400, `${path || 'a file'} had no contents`);
    if (!WRITABLE.some((allowed) => allowed.test(path))) {
      throw new HttpError(400, `${path} is not a file the editor may write`);
    }
    /* A card image arrives as base64 text — file.text already holds the
       encoded string, not the picture itself, so the size ceiling is
       checked on that string the same way as any other file. */
    if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) {
      throw new HttpError(400, `${path} is too large`);
    }
    /* A picture is bytes. Sent as text it would be committed as the
       base64 string itself — a file named .png that no browser can draw. */
    if (/^files\/media\//.test(path) && !(file && file.binary)) {
      throw new HttpError(400, `${path} is a picture and was not sent as one`);
    }
    return { path, text, binary: !!(file && file.binary) };
  });
}

/* content.js is loaded by every visitor's browser. If the editor ever
   sends something malformed the library goes blank for everyone, so it is
   checked before it is allowed anywhere near the repository.

   The editor has already run it through `new Function` in the browser,
   which is the stronger test. That cannot be repeated here: the Workers
   runtime forbids building code from strings, and an earlier version of
   this file tried anyway — the refusal came back as "content.js did not
   parse", blaming the author for a check that never ran.

   So this reads the text instead of executing it: it walks the file
   tracking strings and comments, and counts the brackets. That catches
   what actually goes wrong — an upload cut short, an edit that loses a
   brace — without generating any code. */
function checkContentParses(files) {
  const content = files.find((file) => file.path === 'content.js');
  if (content) {
    if (!/window\s*\.\s*siteContent\s*=/.test(content.text)) {
      throw new HttpError(400, 'content.js does not set window.siteContent, so nothing was committed');
    }
    if (!/categories\s*:/.test(content.text)) {
      throw new HttpError(400, 'content.js names no categories, so nothing was committed');
    }
    checkBrackets('content.js', content.text);
  }
  /* The search text is a script too, loaded by the homepage when somebody
     searches. Broken, it costs the search its words, not the page — but
     it is checked the same way, since it is no dearer to. */
  const index = files.find((file) => file.path === 'search-index.js');
  if (index) {
    if (!/window\s*\.\s*siteSearchIndex\s*=/.test(index.text)) {
      throw new HttpError(400, 'search-index.js does not set window.siteSearchIndex, so nothing was committed');
    }
    checkBrackets('search-index.js', index.text);
  }
  /* A record's own file and the library's order are data, and JSON.parse
     builds no code, so they get the real test. */
  files.filter((file) => /^records\//.test(file.path)).forEach((file) => {
    let value;
    try { value = JSON.parse(file.text); } catch (error) { value = undefined; }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new HttpError(400, `${file.path} is not a JSON object, so nothing was committed`);
    }
  });
}

function checkBrackets(name, text) {

  const pairs = { '}': '{', ']': '[', ')': '(' };
  const stack = [];
  let quote = '';
  let comment = '';

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (comment === 'line') {
      if (ch === '\n') comment = '';
      continue;
    }
    if (comment === 'block') {
      if (ch === '*' && next === '/') { comment = ''; i += 1; }
      continue;
    }
    if (quote) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '/') { comment = 'line'; i += 1; continue; }
    if (ch === '/' && next === '*') { comment = 'block'; i += 1; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }

    if (ch === '{' || ch === '[' || ch === '(') stack.push(ch);
    else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) {
        throw new HttpError(400, `${name} has a stray ${ch}, so nothing was committed`);
      }
    }
  }

  if (quote) throw new HttpError(400, `${name} has a quote that is never closed, so nothing was committed`);
  if (comment === 'block') throw new HttpError(400, `${name} has a comment that is never closed, so nothing was committed`);
  if (stack.length) {
    throw new HttpError(400, `${name} is missing ${stack.length} closing bracket${stack.length === 1 ? '' : 's'}, so nothing was committed`);
  }
}

async function publish(request, env) {
  const identity = await identify(request, env);

  let body;
  try {
    body = await request.json();
  } catch (error) {
    throw new HttpError(400, 'the request was not JSON');
  }

  const files = checkFiles(body && body.files);
  checkContentParses(files);

  /* The message names what actually changed, not everything that was
     offered — the history is easier to read back for it, and it is the
     honest account of what the commit did. */
  const title = (body && body.message) || 'Update from the editor';
  const result = await commitAll(env, files, (paths) =>
    `${title}\n\n${paths.join(', ')}\n\nPublished by ${identity.email || 'the editor'}`);

  if (!result) {
    return json(200, { sha: null, files: [], message: 'Nothing had changed, so nothing was published.' });
  }
  return json(200, {
    sha: result.commit.sha,
    files: result.changed,
    message: 'Published.'
  });
}

/* ---- Everything else ------------------------------------------------- */

/* The editor and its stylesheet, the content, the fonts' stylesheet link
   — all of it comes from the public site, unchanged. Serving it through
   here rather than linking to the public address is what puts the editor
   behind Access and keeps it on one origin with /publish. */
async function passThrough(request, env) {
  /* Without this the failure is `new URL` complaining about an invalid URL
     string, which tells you nothing about the variable that is missing. */
  if (!env.SITE_ORIGIN) {
    throw new HttpError(500, 'the Worker has no SITE_ORIGIN set — add it under Settings → Variables, as https://tahirqadri.com.pk');
  }
  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, env.SITE_ORIGIN);
  if (incoming.pathname === '/') target.pathname = '/admin.html';

  /* Not `request.headers` wholesale, which is what this used to send.
     The editor's own requests to this host carry
     `Authorization: Bearer <Firebase ID token>`, and under Access they
     would carry `Cf-Access-Jwt-Assertion` as well — so every fetch of a
     stylesheet or a font handed a sign-in credential to GitHub Pages'
     edge, which has no use for it and no business seeing it. Not a leak
     to a third party, since that edge serves the author's own site, and
     the token is only ever accepted by this Worker; it is simply a
     credential travelling further than it needs to, which is the whole
     of the reason to stop.

     Named rather than allowlisted: the upstream is a static file server,
     so anything it genuinely needs — the method, the range, the
     conditional headers — still goes, and only what identifies a person
     is held back. */
  const upstream = new Headers(request.headers);
  upstream.delete('authorization');
  upstream.delete('cf-access-jwt-assertion');
  upstream.delete('cookie');

  const response = await fetch(target.toString(), {
    method: request.method,
    headers: upstream,
    redirect: 'follow',
    cf: { cacheTtl: 0 }
  });
  const headers = harden(new Headers(response.headers));
  /* The editor must never be cached or indexed, wherever it is served. */
  headers.set('cache-control', 'no-store');
  headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/publish') {
        if (request.method !== 'POST') return json(405, { message: 'POST only' });
        return await publish(request, env);
      }
      /* What is actually deployed here, for the editor to hold against
         what it expects. The paths go out as well as the version: a
         version only catches drift someone remembered to record, while
         the list answers the question that actually matters — would this
         Worker accept the files the editor is about to send.

         No sign-in needed. It discloses nothing the public site does not
         already show, and a check that fails for want of a credential is
         a check that cries stale when it is not. */
      if (url.pathname === '/version') {
        return json(200, {
          version: WORKER_VERSION,
          writable: WRITABLE.map((pattern) => pattern.source),
          maxFiles: MAX_FILES,
          maxFileBytes: MAX_FILE_BYTES
        });
      }
      return await passThrough(request, env);
    } catch (error) {
      /* An `HttpError` is a sentence written for whoever is reading it,
         and several of them name the Cloudflare setting that fixes the
         thing — those go out as they are. Anything else is the runtime
         talking: a TypeError, a failed URL parse, wording nobody here
         composed and which can carry internal detail. That gets one
         fixed sentence, and the real text stays in the Worker's own logs
         where it is useful and private. */
      if (error instanceof HttpError) {
        return json(error.status, { message: error.message || 'something went wrong' });
      }
      console.error('unhandled', error && error.stack ? error.stack : error);
      return json(500, { message: 'something went wrong' });
    }
  }
};
