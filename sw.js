// Girêk — Service Worker
// EJAF Technology — Operations Department
// This file MUST sit next to index.html on the server (same folder),
// alongside: theme.css, app.css, pwa-manifest.js, firebase-init.js, min/ (the
// minified modules index.html loads, v284) and fonts/ (self-hosted, v284).

const CACHE = 'ejaftech-v341';
// v341: light update — only files that changed are downloaded, the rest move over from the previous version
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
  './min/27-drawings.js','./min/61-plus.js','./min/28-dwg-editor.js','./min/29-dwg-export.js',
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
  './min/62-dwg-eye.js','./min/63-dwg-onsite.js','./min/64-dwg-whatif.js','./min/65-dwg-replay.js',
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
// ── v341 · LIGHT UPDATE ─────────────────────────────────────────────────────
// Until v340 every new build downloaded the whole app again, though a build
// usually changes a handful of files. FILES (written by build-min.js, checked
// by audit-package.js) holds the fingerprint and size of each of our own files
// in THIS build. A file already on the phone, in this cache or in the previous
// version's, with the right fingerprint is moved over; only the others are
// downloaded, and nothing is stored before its fingerprint matches.
//
// What v333 protected still holds, and more strictly:
//  · Every download asks for "?b=<build>-<fingerprint>", a new address to every
//    cache on the way, so the hosting's edge cache cannot answer with the
//    previous upload; a wrong answer is asked for once more.
//  · A program file (min/) that is not this build's, or a page, style or start
//    file the server still has in its previous form, stops the install: the
//    version on the phone keeps running, never a mix of two. The names of those
//    files are written down (UPD_INFO) and Settings › This Device shows them.
//  · The files that did arrive stay, so the next try only asks for the rest.
//  · Offline start is unchanged: an installed version is complete in its cache.
const FILES = /*files*/{
  "index.html":["e912a648a2acc7efa2eea1c14473f3a9",5084],
  "manifest.json":["6f9017bcf27af3b3c234da83460ab8e0",813],
  "theme.css":["04137d4a07a1130ec7cda0ec1246da20",11638],
  "app.css":["3a11e4709468836d6ccabcf48f328216",230240],
  "firebase-init.js":["0b58d0c857ef26b224994da120cc5d75",7938],
  "pwa-manifest.js":["bca7a7461b977371127c2d2409d6be81",37972],
  "icons/girek-192.png":["705164768e00d8a265e9405424b375b5",6225],
  "icons/girek-512.png":["46a5cf9715354a142cde1be51a9bb1b1",20174],
  "icons/girek-maskable-192.png":["70cd74852412e7a7805ad85f80fb04af",5796],
  "icons/girek-maskable-512.png":["06108b15c882c3b84dcdd535950c1859",17448],
  "icons/girek-180.png":["0b5bb3b2bf995f2999e01f56250e9302",6501],
  "min/01-core.js":["ea52193b70f313601fcf55b8fbb07801",319806],
  "min/02-report-engine.js":["c95c5b1ed7748a47b4605d9e8abef3d4",109525],
  "min/03-dashboard-logs.js":["998c47ef707f066478d1ea0e02b750f5",214215],
  "min/04-reports.js":["b5d8dfe8a0e14be626fb82b8c67ffab3",61913],
  "min/05-assets.js":["8e67eb0e4911d3a58b6d83cdee31c26e",112330],
  "min/06-database.js":["9baa861eeb0159d92a91e6a5202dc3b5",65522],
  "min/07-instructions.js":["297b13e7ed269d4f41f0def7478647ec",57476],
  "min/08-clients.js":["dacd5134093b548d73b1137ab2cb6d19",38404],
  "min/09-tasks-requests.js":["021a8b39dad2a0a2151363251944ae38",62140],
  "min/10-integrations.js":["d9e20621309a3a21fda03cf434580a35",59298],
  "min/11-settings.js":["e13c4946321cce36b011c961a22156ef",70257],
  "min/12-exports.js":["b5836869d4b5dd84d87cb31a1e92bed1",178227],
  "min/13-fieldops.js":["c385ee03ca3bfaf649cc79b5b7e0472c",49444],
  "min/14-finance.js":["f1b8227efa4236d88b13026880298ce1",95265],
  "min/15-invoicing.js":["cfa55a73abf2f3632b496fad46ea11c7",37561],
  "min/16-advances.js":["7167d86bfc51d6947c1e4917d182221a",88245],
  "min/17-risks.js":["204fac3de517af279456124efdeafc7c",21033],
  "min/18-performance.js":["b962c4a58ae83f3fa4285646bb74ea30",13679],
  "min/19-vehicles.js":["0cd02ae8434791130449eda8a534a6bc",38422],
  "min/20-refguide.js":["9d9cc8ddad3fe4f6d025f048d11a5e3e",45038],
  "min/21-rte.js":["1909b0f103072bdcf82c2bcd72e25240",58710],
  "min/22-pmx.js":["5b39f535c79d887792c79fcd64804bde",48640],
  "min/23-recs.js":["7b26ed23c190aec125ef23c88ee900ed",13199],
  "min/24-board.js":["d82729e7e2a72f6520096976b77e854f",17439],
  "min/25-screen-reports.js":["78a9d98275dac41e1d33327e2a2ea283",36701],
  "min/26-evaluations.js":["c07358fab0d014bd225b7606a6dc5eeb",71410],
  "min/27-drawings.js":["04e1723117d56ed1e10e0eb36e914424",76662],
  "min/61-plus.js":["900a63f86a18a7f3f266476bbf6edbf2",31767],
  "min/28-dwg-editor.js":["d8eb0dbbfcbdc3c5e3e4c25df0a16f2c",110834],
  "min/29-dwg-export.js":["50f5b0c9b818a27ff916cb0d62b54094",70919],
  "min/30-dwg-arch.js":["975ddca5a1c9e8922ef76898d5ae9ac3",40564],
  "min/31-dwg-build.js":["f3158282438acddb7cd0af4d0a0de0ef",71331],
  "min/32-dwg-threed.js":["75607797af1ab5a1d863b74c1ab0632f",24887],
  "min/33-dwg-mep.js":["cbec5fee5f0a60c9fc5a439d045468e2",76581],
  "min/34-dwg-models.js":["e7c61bfa926bd0b547d6b210a0c13cdf",22855],
  "min/35-dwg-cad.js":["306299d37f0e39e32ce17178091daf30",70609],
  "min/36-dwg-cad-tools.js":["ab385299e3a0418efa82bd5b23283bd9",48215],
  "min/37-dwg-3d-export.js":["04165a07afe208a099f194aa1f6b7f4e",17319],
  "min/38-dwg-cad-objects.js":["deee42a7658f82e156ea9491805d9b6c",26683],
  "min/39-dwg-cad-speed.js":["6173461c09cecc336554c415f4cf6701",8145],
  "min/40-dwg-dwgread.js":["388ecdd12a3b07905de496578b506001",5296],
  "min/41-dwg-racks-elv.js":["f108c771376b1d5d7a5ecf7b7e13b1ca",68897],
  "min/42-dwg-enclosures.js":["8d21f4382d15fc293082cea89b2f099f",39471],
  "min/43-dwg-poles.js":["7fd73c42518369beb1bd780bd358f84d",51959],
  "min/44-exports-gen.js":["97b2abdd8fcf7062a6a512ad6cf619ea",122828],
  "min/45-dwg-cabling.js":["c2cd205163ce400e7bebbc0440d3d5dc",44250],
  "min/46-dwg-fm200.js":["e7173817c248b2538366919c3b1c05d4",19318],
  "min/47-dwg-routes.js":["c6110171e9f3d036836d555ea13b460a",24372],
  "min/50-dwg-gaspipe.js":["eee39f3ab38b959f7d70677e6f68dee0",28990],
  "min/51-dwg-3dplus.js":["73797a83867d865e9413bd16f2896124",40274],
  "min/52-dwg-calc.js":["45f07b4fba1300fa85269ab7d05335f2",36725],
  "min/53-dwg-halls.js":["39518c5b0f9c75d1e783c0876a0a08c3",24858],
  "min/54-dwg-solar.js":["7dc6c1cb13c4d3dfb899ffb913a5918b",40389],
  "min/55-dwg-drivethru.js":["6bfe84d7020efd3ab106ccc831797301",28936],
  "min/56-dwg-envmon.js":["3025e2faf6508bff0ac5a2509d98bfbd",16147],
  "min/57-dwg-site.js":["7bc1ce8adda96a4ab7b0f292061e1dbe",73986],
  "min/58-dwg-design.js":["070f4e843ec8e869af1270ea780cec57",12131],
  "min/59-dwg-rack3d.js":["5d8b24c4253853ab614ac8ec569a63ab",33279],
  "min/60-dwg-tools.js":["bccf287408741a1e2239cefe4fd09ee6",37006],
  "min/62-dwg-eye.js":["31aa58923f9944449e6b7f5d295278f4",25887],
  "min/63-dwg-onsite.js":["8ffbc9d9cf6476fb8230d5a4b48a4e29",18173],
  "min/64-dwg-whatif.js":["c199c74a66a8af345fc06f3eb1268850",31833],
  "min/65-dwg-replay.js":["9067fc0b0a46844ba667c6920def1c8e",17891],
  "min/48-qhse.js":["49c4687406b4905d432813462415a5f6",72301],
  "min/49-qhse-pack.js":["9cc8960ccaa0e787d82e3a832769014b",31412],
  "vendor/libredwg/dwg-worker.js":["32b57311c08c6a5b7659dc4bd7d83749",2167],
  "vendor/libredwg/dwg-tidy.js":["20746efa66fd9da54f7647f96c24128e",4709],
  "fonts/fonts.css":["31cf9ec6ac97517b5a42f20ab4b6dca9",5561],
  "fonts/inter-latin-wght-normal.woff2":["3100e775e8616cd2611beecfa23a4263",48256],
  "fonts/inter-latin-ext-wght-normal.woff2":["34b9c504cab7a73e37b746343a449132",85068],
  "fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2":["6010e7fd0dce5d527583951750728cbe",42848],
  "fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2":["90aef64fea9794f232332e907d45810a",45296],
  "fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2":["16734a5adb27b0f363e566cbbeacec48",45688],
  "fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2":["04c730b4292731ccedadd5bd80756124",44280],
  "fonts/dm-serif-display-latin-400-normal.woff2":["fdf61e20fd2c0108e0ea28da4daca003",24744],
  "fonts/dm-serif-display-latin-ext-400-normal.woff2":["3af47815d6183efcee27a5717970acfe",10804],
  "sdk/firebase-app.js":["662310d2219ba5dc9623e83faff43ce2",100368],
  "sdk/firebase-auth.js":["67aa3350e97ca93699822029f3537b92",150531],
  "sdk/firebase-firestore.js":["b2008c9ccf6027caf6a1d182b85b4840",440170],
  "sdk/firebase-messaging.js":["da3086ea8a616a6b26a436f884181dcc",28660]
}/*end files*/;
const UPD_INFO = './girek-update.json';
const fingerprint = async (buf) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)))
  .map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
const canCheck = () => { try { return !!(self.crypto && self.crypto.subtle && Object.keys(FILES).length); } catch (_) { return false; } };
const START_FILES = ['./index.html', './theme.css', './app.css', './firebase-init.js', './pwa-manifest.js'];

// GitHub's web page may have stored the DWG folder as Vendor/, or its files one
// folder up (v305). A file is kept under the address where it really is: the
// reader looks for its folder by asking for these files.
const placesOf = (u) => !u.startsWith('./vendor/libredwg/') ? [u]
  : ['./vendor/libredwg/', './Vendor/libredwg/', './vendor/', './Vendor/'].map(d => d + u.split('/').pop());

// One of our own files from the server, checked against its fingerprint.
async function ownFile(u, want) {
  let last = null;
  for (const name of placesOf(u)) {
    for (let i = 0; i < 2; i++) {
      try {
        const r = await fetch(name + '?b=' + CACHE + '-' + (want ? want[0].slice(0, 8) : '0') + (i ? '-' + Date.now() : ''), {cache:'reload'});
        if (!r || !r.ok || r.type === 'opaque') { if (r && r.status === 404) break; continue; }
        if (!want) return {r, name, ok:true, size:0};
        const buf = await r.clone().arrayBuffer(), h = await fingerprint(buf);
        last = {r, h, name, size:buf.byteLength, ok:h === want[0]};
        if (last.ok) return last;
      } catch (_) {}
    }
    if (last) return last;
  }
  return last;
}
async function lightInstall() {
  const c = await caches.open(CACHE), check = canCheck();
  let keys = [];
  try { keys = (await caches.keys()).filter(k => /^ejaftech-v\d+$/.test(k)); } catch (_) {}
  const no = k => +(k.replace(/\D/g, '')) || 0;
  const olds = keys.filter(k => k !== CACHE).sort((a, b) => no(b) - no(a));
  const have = [c];
  for (const k of olds) { try { have.push(await caches.open(k)); } catch (_) {} }
  const info = {build:CACHE.replace('ejaftech-', ''), at:Date.now(), files:0, kept:0, got:0, bytes:0, all:0, old:[], miss:[], other:[]};
  await Promise.all(SHELL.map(async (u) => {
    if (u === './') return;                       // the same page as index.html: stored with it below
    // CDN files carry their version in the address: once on the phone they stay
    if (u.startsWith('http')) {
      for (const o of have) { const hit = await o.match(u); if (hit) { if (o !== c) await c.put(u, hit); return; } }
      try { const r = await fetch(u, {cache:'reload'}); if (r && r.ok && r.type !== 'opaque') await c.put(u, r); } catch (_) {}
      // NO no-cors fallback here: an opaque response is REJECTED by the ES
      // module loader, so caching one would guarantee the offline import
      // fails. Better an empty slot than a poisoned one.
      return;
    }
    const want = check ? FILES[u.slice(2)] : null, prog = u.startsWith('./min/'), start = START_FILES.includes(u);
    const put = async (r, at) => { if (u === './index.html') await c.put('./', r.clone()); await c.put(at || u, r); };
    info.files++; if (want) info.all += want[1];
    const seen = [];
    if (want) for (const o of have) for (const at of placesOf(u)) {
      const hit = await o.match(at); if (!hit) continue;
      const h = await fingerprint(await hit.clone().arrayBuffer());
      if (h === want[0]) { if (o !== c) await put(hit, at); info.kept++; return; }
      seen.push(h);
    }
    const x = await ownFile(u, want), name = u.slice(2);
    if (!x) { info.miss.push(name); return; }
    if (x.ok) { await put(x.r, x.name); info.got++; info.bytes += x.size; return; }
    // Not this build's file. Program files and anything still in its previous
    // form are "old"; a style or font changed by hand on the server is used.
    if (prog || (start && seen.includes(x.h))) { info.old.push(name); return; }
    await put(x.r, x.name); info.got++; info.bytes += x.size; info.other.push(name);
  }));
  const need = info.miss.filter(n => n.startsWith('min/') || START_FILES.includes('./' + n));
  // On a phone that already runs a version, a file that did not arrive also
  // stops the install (it is asked for again at the next look). A first
  // install goes on: there is nothing older to keep running.
  info.refused = !!(info.old.length || (need.length && olds.length));
  try { await c.put(UPD_INFO, new Response(JSON.stringify(info), {headers:{'Content-Type':'application/json'}})); } catch (_) {}
  if (info.old.length) throw new Error('server still sends the previous build');
  if (info.refused) throw new Error('some files did not arrive');
}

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
  e.waitUntil(lightInstall());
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
        if (resp && resp.ok && c) {
          // v341: a program file that is not this build's is asked for once more
          // past the edge cache, and never kept
          const base = new URL('./', self.location.href).href, plain = url.split(/[?#]/)[0];
          const want = canCheck() && plain.startsWith(base) ? FILES[plain.slice(base.length)] : null;
          if (want && (await fingerprint(await resp.clone().arrayBuffer())) !== want[0]) {
            const x = await ownFile('./' + plain.slice(base.length), want);
            if (x && x.ok) { c.put('./' + plain.slice(base.length), x.r.clone()).catch(()=>{}); return x.r; }
            return resp;
          }
          const copy = resp.clone(); c.put(e.request, copy).catch(()=>{});
        }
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
