// Girêk — Service Worker
// EJAF Technology — Operations Department
// This file MUST sit next to index.html on the server (same folder),
// alongside: theme.css, app.css, pwa-manifest.js, firebase-init.js, min/ (the
// minified modules index.html loads, v284) and fonts/ (self-hosted, v284).

const CACHE = 'ejaftech-v340';
// v340: one rack in 3D (pictures, PDF sheet, GLB, OBJ), drawing set PDF, material requests, sites map
// v339: DORI at the target, cable allowances, push notifications, accent and status colours, offline fixes
// v338: fast start (saved profile, checks in the background); Clients, Risks, Vehicles load on first use
// v337: phone-sized choice lists, update check reads sw.js on the server (never cached here)
// v336: rack planner build (no new shell files; only the cache name changed)
// v303: the DWG reader's own cache. Change this name only when LibreDWG's files in vendor/libredwg/
// are replaced by a new version of the reader.
const DWG_CACHE = 'girek-libredwg-0.9.11';

// Everything needed to cold-start with no network. The Firebase SDK files are
// immutable, version-pinned URLs — caching them is what makes offline launch
// possible at all; without them the module imports fail and nothing boots.
const SHELL = [
  './', './index.html', './manifest.json', './theme.css', './app.css', './firebase-init.js', './pwa-manifest.js',
  // v335: the app icons are real files (Android app / PWABuilder need them), precached for offline
  './icons/girek-192.png', './icons/girek-512.png', './icons/girek-maskable-192.png', './icons/girek-maskable-512.png', './icons/girek-180.png',
  // v284: index.html loads the MINIFIED modules from min/ (build-min.js makes
  // them from the readable NN-name.js files beside this worker), so those are
  // what an offline launch needs.
  './min/01-core.js','./min/02-report-engine.js','./min/03-dashboard-logs.js','./min/04-reports.js',
  './min/05-assets.js','./min/06-database.js','./min/07-instructions.js','./min/08-clients.js',
  './min/09-tasks-requests.js','./min/10-integrations.js','./min/11-settings.js','./min/12-exports.js',
  './min/13-fieldops.js','./min/14-finance.js','./min/15-invoicing.js','./min/16-advances.js',
  './min/17-risks.js','./min/18-performance.js','./min/19-vehicles.js','./min/20-refguide.js',
  './min/21-rte.js','./min/22-pmx.js','./min/23-recs.js','./min/24-board.js',
  './min/25-screen-reports.js','./min/26-evaluations.js',
  // v292: ELV drawings — core, editor, export
  './min/27-drawings.js','./min/28-dwg-editor.js','./min/29-dwg-export.js',
  // v293: the building (walls, doors, rooms…), the Build tools, the 3D view
  './min/30-dwg-arch.js','./min/31-dwg-build.js','./min/32-dwg-threed.js',
  // v294: MEP — power and lighting, containment, data centre, single-line and riser
  './min/33-dwg-mep.js',
  './min/34-dwg-models.js',
  './min/35-dwg-cad.js',
  './min/36-dwg-cad-tools.js',
  './min/37-dwg-3d-export.js',
  './min/38-dwg-cad-objects.js',
  './min/39-dwg-cad-speed.js',
  './min/40-dwg-dwgread.js',
  './min/41-dwg-racks-elv.js',
  './min/42-dwg-enclosures.js',
  './min/43-dwg-poles.js',
  './min/44-exports-gen.js',
  './min/45-dwg-cabling.js',
  './min/46-dwg-fm200.js',
  './min/47-dwg-routes.js',
  './min/50-dwg-gaspipe.js',
  './min/51-dwg-3dplus.js',
  './min/52-dwg-calc.js',
  './min/53-dwg-halls.js',
  './min/54-dwg-solar.js',
  './min/55-dwg-drivethru.js',
  './min/56-dwg-envmon.js',
  './min/57-dwg-site.js',
  './min/58-dwg-design.js',
  './min/59-dwg-rack3d.js',
  './min/60-dwg-tools.js',
  // v315: QHSE / ISO records and the audit pack (load on first use)
  './min/48-qhse.js','./min/49-qhse-pack.js',
  // v304: Girêk's own DWG worker code (small; LibreDWG itself is not here)
  './vendor/libredwg/dwg-worker.js','./vendor/libredwg/dwg-tidy.js',
  // v284: the three typefaces ship with the app — precached so text looks the
  // same on a first launch with no signal (fonts.css picks the files it needs).
  './fonts/fonts.css','./fonts/inter-latin-wght-normal.woff2','./fonts/inter-latin-ext-wght-normal.woff2',
  './fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2','./fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2',
  './fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2','./fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2',
  './fonts/dm-serif-display-latin-400-normal.woff2','./fonts/dm-serif-display-latin-ext-400-normal.woff2',
  // If these exist in the repo they are precached and offline launch is
  // guaranteed; if not, the .catch() below simply skips them.
  './sdk/firebase-app.js','./sdk/firebase-auth.js','./sdk/firebase-firestore.js','./sdk/firebase-messaging.js',
  'https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/10.13.1/firebase-firestore.js',
  // On-demand libraries (loadLib in 01-core.js). They are no longer <script>
  // tags in the head, so PRECACHING THEM HERE IS WHAT KEEPS THEM OFFLINE: the
  // page asks for them the first time someone exports, scans or shares, and
  // the answer must already be on the device. Removing any line below silently
  // breaks that feature in the field.
  // jsPDF and jspdf-autotable are gone: nothing in the app ever called them.
  'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js',
  'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js',
];
self.addEventListener('install', (e) => {
  // NOTE (v90): no blanket skipWaiting — the new version waits for "Update now"
  // so nobody gets a surprise reload mid-work.
  //
  // BUT (v151): waiting also meant the PREVIOUS worker stayed in control, and
  // an older worker knows nothing about ./sdk/ — so those files were never
  // cached and the offline cold start kept failing even though the folder was
  // deployed correctly. When there is no controller yet (a genuinely fresh
  // install) there is no work to interrupt, so we take over at once.
  e.waitUntil((async () => {
    const clients = await self.clients.matchAll();
    if (!clients.length) { try { await self.skipWaiting(); } catch (_) {} }
  })());
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      // addAll is all-or-nothing, so warm them one by one: a single CDN hiccup
      // must not leave the whole shell uncached.
      //
      // cache.add() REJECTS opaque responses, which is what a cross-origin CDN
      // returns without CORS — so the SDK was silently never precached. fetch +
      //
      // v333: our OWN files are asked for with "?b=<build>" and stored under
      // their plain name. cache:'reload' only skips the phone's HTTP cache; the
      // hosting's edge cache can still hand out the previous upload for several
      // minutes, and this worker would then keep old program files under the
      // new build's name — the page and its worker drift apart and the update
      // seems not to arrive. A new query is a new address to every cache on
      // the way, so the edge has to fetch the file just uploaded.
      const bust = (u) => (u.startsWith('http') ? u : u + (u.includes('?') ? '&' : '?') + 'b=' + CACHE);
      await Promise.all(SHELL.map(async (u) => {
        try {
          const r = await fetch(bust(u), {cache:'reload'});
          if (r && r.ok && r.type !== 'opaque') { await c.put(u, r.clone()); return; }
        } catch (e) {}
        // NO no-cors fallback here: an opaque response is REJECTED by the ES
        // module loader, so caching one would guarantee the offline import
        // fails. Better an empty slot than a poisoned one.
      }));
      // v333: the program file that carries the build must BE this build. If
      // the server still handed out an older copy, try once more; if it is
      // still old, give up this install (the old version keeps running, and
      // the next check, at most 15 minutes later, tries again) rather than
      // install a mix of two versions. A file that could not be fetched at
      // all is left to the normal fetch fallback, as before.
      const want = '"' + CACHE.replace('ejaftech-', '') + '"';
      const KEY = './min/' + '12-exports.js';   // split: the audit counts './min/NN-' entries in SHELL
      const isRight = async () => {
        const hit = await c.match(KEY);
        if (!hit) return true;
        const t = await hit.text();
        return !/APP_BUILD\s*=\s*"v\d+"/.test(t) || t.includes('APP_BUILD=' + want) || t.includes('APP_BUILD = ' + want);
      };
      if (!(await isRight())) {
        try {
          const r = await fetch(KEY + '?b=' + CACHE + '-' + Date.now(), {cache:'reload'});
          if (r && r.ok) await c.put(KEY, r.clone());
        } catch (e) {}
        if (!(await isRight())) {
          await caches.delete(CACHE);
          throw new Error('server still sends the previous build');
        }
      }
    })
  );
});

self.addEventListener('activate', (e) => {
  // Delete ALL old caches so users always get the latest version
  e.waitUntil(
    caches.keys().then(keys =>
      // Keep the SDK mirror: it is version-pinned, costly to rebuild, and wiping
      // it on every upgrade would silently break offline launch all over again.
      // v303: the DWG reader (8 MB) is kept too, under its own version, so an
      // app update does not make the next DWG download it again.
      Promise.all(keys.filter(k => k !== CACHE && k !== 'ejaftech-sdk-mirror' && k !== DWG_CACHE)
                      .map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  // v337: the page reads this very file (sw.js?srv=…) to learn which build the
  // server publishes. It must reach the server every time: served from a cache
  // it would always name the build already installed, and no update would show.
  if (url.startsWith(self.location.origin) && /\/sw\.js(\?|$)/.test(url)) return;
  // LIVE data + auth endpoints: always straight to the network, never cached.
  // (Firestore has its own IndexedDB cache and handles offline itself.)
  if (url.includes('firestore.googleapis.com') || url.includes('identitytoolkit') ||
      url.includes('securetoken') || url.includes('firebaseinstallations') ||
      url.includes('google-analytics') || url.includes('firebaselogging')) {
    return;
  }
  // ── SDK PROXY ──────────────────────────────────────────────────────────
  // The page imports ./sdk-mirror/<ver>/<file>. That is same-origin, so the ES
  // module loader has no CORS requirement to fail on. We fetch the real bytes
  // from the CDN once, re-serve them under our own origin, and cache them.
  // Every previous attempt failed because the page imported the CROSS-ORIGIN
  // url directly: cached without CORS it becomes an opaque response, and the
  // module loader refuses to execute an opaque module.
  const mirror = url.match(/\/sdk-mirror\/([\d.]+)\/(firebase-[a-z]+\.js)$/);
  if (mirror) {
    e.respondWith((async () => {
      const c = await caches.open('ejaftech-sdk-mirror');
      const hit = await c.match(e.request.url);
      if (hit) return hit;
      try {
        const r = await fetch(`https://www.gstatic.com/firebasejs/${mirror[1]}/${mirror[2]}`, {mode:'cors'});
        if (!r.ok) throw new Error('cdn ' + r.status);
        let body = await r.text();
        // CRITICAL: the auth and firestore bundles import firebase-app from an
        // ABSOLUTE CDN url baked inside them. Served as-is, that pulls a SECOND
        // copy of firebase-app: auth registers itself into that copy while
        // initializeApp() uses ours, and Firebase throws
        //   "Component auth has not been registered yet".
        // Rewriting the import to a sibling path keeps every module on one
        // single firebase-app instance.
        body = body.replace(
          /((?:from|import)\s*)(["'])https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/firebase-app\.js\2/g,
          '$1$2./firebase-app.js$2');
        const resp = new Response(body, {status:200,
          headers:{'Content-Type':'text/javascript; charset=utf-8'}});
        await c.put(e.request.url, resp.clone());
        return resp;
      } catch (err) {
        // Offline with nothing cached — a clear 504 lets the page show a real
        // message instead of hanging.
        return new Response('', {status:504, statusText:'SDK unavailable offline'});
      }
    })());
    return;
  }
  // Other CDN libraries are immutable, version-pinned files. CACHE-FIRST so
  // exports keep working with no network.
  if (url.includes('gstatic.com/firebasejs') || url.includes('cdnjs.cloudflare.com') ||
      url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com') ||
      url.includes('cdn.jsdelivr.net') || url.includes('unpkg.com')) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(resp => {
        // status 0 + type 'opaque' is a valid cross-origin script response and
        // must be cached too, or the SDK is re-fetched on every single launch.
        // Only genuine CORS responses: opaque ones cannot satisfy a module import.
        if (resp && resp.status === 200 && resp.type !== 'opaque') {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        }
        return resp;
      }).catch(() => caches.match(e.request)))
    );
    return;
  }
  // Our own split JS/CSS (same-origin) — treat like the app shell
  const sameOrigin = url.startsWith(self.location.origin);
  // v303: the DWG reader is fetched only when a DWG is opened, then served
  // from its own cache for good (it changes only with its version).
  // v304: only LibreDWG's own two files live there; Girêk's worker and tidy
  // code beside them are in the app shell and update with the app.
  // v305: also when a copy uploaded by hand keeps them in vendor/ or Vendor/.
  if (sameOrigin && /\/(?:vendor|Vendor)\/(?:libredwg\/)?libredwg-web\.(js|wasm)(\?|$)/.test(url)) {
    e.respondWith((async () => {
      const c = await caches.open(DWG_CACHE);
      const hit = await c.match(e.request, {ignoreSearch:true});
      if (hit) return hit;
      try {
        const r = await fetch(e.request);
        if (r && r.ok && e.request.method === 'GET') await c.put(e.request, r.clone());
        return r;
      } catch (err) {
        return new Response('', {status:504, statusText:'DWG reader not on this device yet'});
      }
    })());
    return;
  }
  // ./sdk/ holds the Firebase engine: it must be CACHE-FIRST, never
  // network-first. Version-pinned and unchanging, and treating it like ordinary
  // app code meant an offline launch waited on a network request that could
  // never succeed.
  if (sameOrigin && url.includes('/sdk/firebase-')) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(resp => {
        if (resp && resp.ok) { const c2 = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, c2)).catch(()=>{}); }
        return resp;
      }).catch(() => caches.match(e.request)))
    );
    return;
  }
  const isAppAsset = sameOrigin && !url.includes('/sdk-mirror/') &&
                     (url.includes('.js') || url.includes('.css'));
  // v325 · CACHE-FIRST for HTML navigation AND our own JS/CSS.
  // Until v324 every launch with a connection fetched all ~30 app files again
  // (no-store) before showing anything, and fell back to the phone's copy only
  // once the network failed — slow on a weak signal, slowest on a signal that
  // half works. The files are fixed for a given build: this worker installs
  // them into its own versioned cache (SHELL, fetched with cache:'reload'), and
  // a new build arrives as a new sw.js, which the page shows as "New version
  // available". So the phone's copy is served at once.
  // Only THIS worker's cache is read (not caches.match across all caches):
  // while a newer build is installing, its files must not leak into the page
  // the older worker is still serving — that would mix two versions.
  // A file missing from the cache (a failed precache) is fetched, stored and
  // served; offline with nothing stored, navigation falls back to index.html.
  if (e.request.mode === 'navigate' ||
      e.request.destination === 'document' ||
      url.endsWith('/') ||
      url.includes('index.html') ||
      isAppAsset) {
    e.respondWith((async () => {
      const isNav = e.request.mode === 'navigate' || e.request.destination === 'document';
      let c = null;
      try { c = await caches.open(CACHE); } catch (_) {}
      const appNav = isNav && /\/(index\.html)?$/.test(new URL(url).pathname);   // v339: other pages (offline-check.html) are not the app
      const hit = c && (await c.match(e.request, {ignoreSearch:true})
                     || (appNav ? (await c.match('./index.html', {ignoreSearch:true})) || (await c.match('./', {ignoreSearch:true})) : null));
      if (hit) return hit;
      try {
        // A navigation Request may not be rebuilt with init options (v153).
        const resp = isNav ? await fetch(e.request) : await fetch(e.request, {cache:'no-store'});
        if (resp && resp.ok && c) { const copy = resp.clone(); c.put(e.request, copy).catch(()=>{}); }
        return resp;
      } catch (err) {
        return (await caches.match(e.request, {ignoreSearch:true}))
            || (isNav ? await caches.match('./index.html', {ignoreSearch:true}) : null)
            || Response.error();
      }
    })());
    return;
  }
  // CACHE-FIRST for other assets (fonts, CDN libraries)
  e.respondWith(
    caches.match(e.request).then(r =>
      r || fetch(e.request).then(resp => {
        if (sameOrigin) {
          const c = resp.clone();
          caches.open(CACHE).then(ca => ca.put(e.request, c));
        }
        return resp;
      }).catch(() => caches.match('./'))
    )
  );
});

// Activate only when the page asks (user tapped the Update banner)
self.addEventListener('message',(e)=>{
  if(e && e.data==='SKIP_WAITING') self.skipWaiting();
  // Let the page ask which build this worker is, so the update banner can tell
  // a genuinely newer version from a worker that is merely sitting in "waiting"
  // with the SAME build \u2014 which is what kept the banner on screen after an
  // update had already been applied.
  if(e && e.data==='WHICH_VERSION' && e.ports && e.ports[0]){
    try{ e.ports[0].postMessage(CACHE); }catch(err){}
  }
});

// v339 · Push (Firebase Cloud Messaging, sent by the girek-push function).
// The function sends data only, so this worker shows every message itself,
// with the notification's id as its tag: the same notice shown by the open
// app (device notifications) replaces it instead of appearing twice.
self.addEventListener('push',(e)=>{
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { try { p = {data:{body:e.data.text()}}; } catch (__) {} }
  const n = p.notification || {}, d = p.data || {};
  const title = d.title || n.title || 'Girêk';
  const opts = {body:d.body || n.body || '', icon:'./icons/girek-192.png', badge:'./icons/girek-maskable-192.png',
    tag:'girek-' + (d.nid || Date.now()), data:{nid:d.nid || ''}, vibrate:[80,40,80], renotify:false};
  e.waitUntil(self.registration.showNotification(title, opts));
});
// Tap on a system notification → focus the app (or open it) on that notice
self.addEventListener('notificationclick',(e)=>{
  e.notification.close();
  const nid = (e.notification.data && e.notification.data.nid) || '';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){ if('focus' in c){ if(nid) try{ c.postMessage({type:'girek-open-notif', id:nid}); }catch(_){} return c.focus(); } }
    return clients.openWindow('./' + (nid ? '?notif=' + encodeURIComponent(nid) : ''));
  }));
});
