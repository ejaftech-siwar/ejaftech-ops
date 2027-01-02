// Girêk — Service Worker
// EJAF Technology — Operations Department
// This file MUST sit next to index.html on the server (same folder),
// alongside: theme.css, app.css, pwa-manifest.js, firebase-init.js, min/ (the
// minified modules index.html loads, v284) and fonts/ (self-hosted, v284).

const CACHE = 'ejaftech-v389';
// v389: several drawings ticked and moved to the Recycle Bin together, with one Undo (27, 69, 01, 165)
// v388: a page of a PDF looks as it was plotted, its scale is measured on the page, and each chosen page is a drawing of its own (166; 162, 164, 35, 39, 29, 80)
// v387: the window "Import PDF" rolls, and its buttons stay in sight (app.css)
// v386: Back (the swipe from the edge) closes what lies on top, then goes a page back, and leaves the app last of all (165; 01, 02, 28, 32, 62, 67, 69, 158)
// v385: a PDF plan comes in as lines that can be edited, a scan has its walls read from the picture, and what is drawn stays (162, 163, 164; 27, 28, 78, 80)
// v384: the grid of a blank sheet is the drawing area of the printed sheet (28), the plan from photos says which wall of a room has no photo (158), doors of racks to choose, front and rear (42, 34, 59, 74)
// v383: a tap on the next button or field right after typing is never lost (01), and the plan from photos is easier to fill in (158, 161)
// v382: racks and modular data centres on any plan (154), the ceiling of each room and tiles lifted out (155), heights of rooms and buildings (156), a plan from labelled photos, a video and typed measures (157, 158, 161), the systems tried from the general view (159), a calm camera, sky and colours (160): all load with the drawing editor; a long press raises no menu of the browser (01, 02)
// v381: the face of the figure made on the phone from the person's own photos (149 to 151, 153; its nets in models/face.bin, kept like the figure once they were needed); light and shade, hands, arms and sleeves of the figure (152). They load with the drawing editor
// v380: buildings with any number of data centres and power rooms (143, 144), the two sources of every rack (145), the data of a room (146), modular data centres (147), data centres in 3D (148): all load with the drawing editor; more choices for the figure (129)
// v379: a ramp onto a raised floor begins at the door itself or after a landing, and ends at a wall (137, 142); its name in 3D only while it is seen (93)
// v378: ramps for equipment onto a raised floor, beside its steps, along a wall, with a turn, outside the door or by hand (142, loads with the drawing editor); what a review of the whole app found
// v377: ramps and steps onto a raised floor made to measure, what stands on it (137), its order list (140), trenches of any width and depth (139), slots sawn in the asphalt (141). 140 and 141 load with the drawing editor
// v376: a 3D walk with solid things and floors to stand on (136); raised floors with their types (137); what lies over a ceiling, in a slab or in the ground is hidden until it is asked for, cables inside their conduits (138); trenches with their section (139). They load with the drawing editor
// v375: a sheet's code opens that drawing; rack sheets that can be read (59, 41); trays under the floor and on the wall, cables as they are fixed, fire loops, cables of each system (132 to 135, load with the drawing editor)
// v374: patch cords laid through the cable managers and down the rails, held with Velcro tape (86); the rack sheet says what is wrong (28, 41)
// v373: the buttons of the 3D bar that carried &quot; in their handler work again (93)
// v372: a lifelike figure in the 3D walk with more choices, truer vehicles and more of them (129 to 131, load with the drawing editor)
// v371: a lighter 3D view, film with motion blur, lamps and light levels, curves, smaller 3D files (120 to 128, load with the drawing editor)
// v370: the whole app reviewed, more than 110 faults corrected; wall pictures of the 3D no longer turn black
// v369: vehicles on the drawing, traffic at barriers and gates, driving in the 3D walk
// v368: the person who walks in 3D, gas cylinders sized and filled by hand
// v367: cables along the walls, gas pipes with their own switch, the Zeta Premier EX Pro panel
// v366: cars, drive-thru, lightning, earthing, manholes, fountains and pools work in the 3D walk
// v365: power, light, solar, fibre, television and nurse call work in the 3D walk
// v364: burglar alarm, public address, cooling, leaks, monitoring and BMS work in the 3D walk
// v363: fire alarm, air sampling and gas suppression work in the 3D walk
// v362: cameras, recorder, screens, PTZ, number plates and the barrier work in the 3D walk (98, loads with the drawing editor)
// v361: a steady 3D walk on phones: no shaking, no changing colours, the thumb's direction, a door's devices in sight
// v360: the systems work inside the 3D walk: doors, readers, power, networks (96) and their panels (97), load with the drawing editor
// v359: a project gets a new name and its records follow (95)
// v358: the 3D view on phones: no stripes on ceilings and ground, names that do not overlap
// v357: the 3D view: zoom, lens, light, looks, cut, map (93); cards, measuring, saved views, films, 360 pictures (94)
// v356: each account loads and may read only what is its own (rules v74); nothing is deleted without a copy in the Recycle Bin
// v355: blind spots and faults on the plan (89), handover notes, the day's work, quotation, QR on sheets (90), two revisions compared (91), a walk inside (92), load with the drawing editor
// v354: the project code on advances and expense claims, and in their reports
// v353: sizes of symbols (87), devices on their wall in 3D (88), load with the drawing editor
// v352: network points, steel tray with its real pieces, patch cords (84 to 86, load with the drawing editor)
// v351: floors of an AutoCAD building over each other by their stairs and lifts, stairs and lifts in 3D, what each floor waits for (83, loads with the drawing editor)
// v350: a building out of one AutoCAD file, its cameras and readers as devices, everything the plan shows (79 to 81, load with the drawing editor)
// v349: AutoCAD files of any size, read in pieces (77), also from a ZIP; the walls of a DXF or DWG become walls in 3D (78)
// v348: real-looking 3D models, roads round a building, sizes changed by dragging (72 to 76, load with the drawing editor), a comment under every photo
// v347: the whole of v346 read again and its faults corrected (an e-mail without a signal, the update, lost work)
// v345: plans from their length and width, buildings of several floors (68 to 71, load with the drawing editor), swipe that follows the finger
// v344: reports, QHSE documents and labels open inside the app; report.html for one on its own page; quicker look-ups in the cache
// v343: areas and sites renamed with their records; What's new, site photos, last opened, own bottom bar and Dashboard order
// v341: light update — only files that changed are downloaded, the rest move over from the previous version
// v340: one rack in 3D (pictures, PDF sheet, GLB, OBJ), drawing set PDF, material requests, sites map
// v339: DORI at the target, cable allowances, push notifications, accent and status colours, offline fixes
// v338: fast start (saved profile, checks in the background); Clients, Risks, Vehicles load on first use
// v337: phone-sized choice lists, update check reads sw.js on the server (never cached here)
// v336: rack planner build (no new shell files; only the cache name changed)
// v303: the DWG reader's own cache. Change this name only when LibreDWG's files in vendor/libredwg/
// are replaced by a new version of the reader.
const DWG_CACHE = 'girek-libredwg-0.9.11';
// v372: the figure of the 3D walk (2.5 MB) comes when somebody first shows it, and stays.
// A new models/figure.bin needs a new name here.
const FIG_CACHE = 'girek-figure-1';

// Everything needed to cold-start with no network. The Firebase SDK files are
// immutable, version-pinned URLs — caching them is what makes offline launch
// possible at all; without them the module imports fail and nothing boots.
const SHELL = [
  './', './index.html', './report.html', './manifest.json', './theme.css', './app.css', './firebase-init.js', './pwa-manifest.js',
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
  './min/27-drawings.js','./min/61-plus.js','./min/66-places.js','./min/95-project-names.js','./min/67-home.js','./min/165-back.js','./min/28-dwg-editor.js','./min/29-dwg-export.js',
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
  './min/72-dwg-real.js','./min/73-dwg-real-fx.js','./min/74-dwg-real-dev.js','./min/75-dwg-road.js','./min/76-dwg-resize.js','./min/77-dwg-bigfile.js','./min/78-dwg-wallscan.js','./min/79-dwg-cad-more.js','./min/80-dwg-sheets.js','./min/81-dwg-cad-devices.js','./min/83-dwg-cad-floors.js',
  './min/68-dwg-templates.js','./min/69-dwg-building.js','./min/70-dwg-stack.js','./min/71-dwg-stack-out.js',
  './min/84-dwg-outlets.js','./min/85-dwg-traysteel.js','./min/86-dwg-cords.js','./min/87-dwg-sizes.js','./min/88-dwg-onwall.js',
  './min/89-dwg-live.js','./min/90-dwg-field.js','./min/91-dwg-revs.js','./min/92-dwg-walk.js','./min/93-dwg-view3.js','./min/94-dwg-show3.js',
  './min/96-dwg-sim.js','./min/97-dwg-sim-panel.js','./min/98-dwg-sim-cctv.js','./min/99-dwg-sim-air.js','./min/100-dwg-sim-fire.js','./min/101-dwg-sim-ids.js','./min/102-dwg-sim-clim.js','./min/103-dwg-sim-bms.js','./min/104-dwg-sim-power.js','./min/105-dwg-sim-light.js','./min/106-dwg-sim-solar.js','./min/107-dwg-sim-signal.js','./min/108-dwg-sim-nurse.js','./min/109-dwg-sim-cars.js','./min/110-dwg-sim-drive.js','./min/111-dwg-sim-earth.js','./min/112-dwg-sim-grounds.js','./min/113-dwg-cabway.js','./min/114-dwg-sim-zeta.js','./min/115-dwg-me.js','./min/116-dwg-me-walk.js','./min/117-dwg-cars.js','./min/118-dwg-traffic.js','./min/119-dwg-drive.js','./min/120-dwg-instance.js','./min/121-dwg-frame.js','./min/122-dwg-surface.js','./min/123-dwg-groom.js','./min/124-dwg-lux.js','./min/125-dwg-light.js','./min/126-dwg-spline.js','./min/127-dwg-film3d.js','./min/128-dwg-model3d.js','./min/129-dwg-figure.js','./min/130-dwg-me-panel.js','./min/131-dwg-bodies.js','./min/132-dwg-trayplace.js', './min/133-dwg-cabwork.js','./min/134-dwg-fireloop.js','./min/135-dwg-syscable.js','./min/136-dwg-solid.js','./min/137-dwg-raised.js','./min/138-dwg-hidden.js','./min/139-dwg-trench.js','./min/140-dwg-rforder.js','./min/141-dwg-slot.js','./min/142-dwg-rframp.js','./min/143-dwg-dcsuite.js','./min/144-dwg-dcplan.js','./min/145-dwg-feeds.js','./min/146-dwg-roomdata.js','./min/147-dwg-modular.js','./min/148-dwg-dcreal.js','./min/149-dwg-facenet.js','./min/150-dwg-facefit.js','./min/151-dwg-facetex.js','./min/152-dwg-figreal.js','./min/153-dwg-facephoto.js','./min/154-dwg-dcadd.js','./min/155-dwg-ceilings.js','./min/156-dwg-heights.js','./min/157-dwg-sitegeo.js','./min/158-dwg-sitephoto.js','./min/159-dwg-try3d.js','./min/160-dwg-calm3d.js','./min/161-dwg-sitevideo.js','./min/162-dwg-pdflines.js','./min/163-dwg-scanlines.js','./min/164-dwg-pdfplan.js','./min/166-dwg-pdfpages.js',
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
  "index.html":["24c120fe03127361f040bc8d10bcab50",5715],
  "report.html":["06332f92829687c1bf5e35509453a1c5",1341],
  "manifest.json":["6f9017bcf27af3b3c234da83460ab8e0",813],
  "theme.css":["0e2fb9298c8d95e5142575042c6f5c0a",12072],
  "app.css":["cabf28546ccf8f9f3f16926a95cf112f",359095],
  "firebase-init.js":["398c8aed52ac8584ec1453ceb2d65433",8249],
  "pwa-manifest.js":["bca7a7461b977371127c2d2409d6be81",37972],
  "icons/girek-192.png":["705164768e00d8a265e9405424b375b5",6225],
  "icons/girek-512.png":["46a5cf9715354a142cde1be51a9bb1b1",20174],
  "icons/girek-maskable-192.png":["70cd74852412e7a7805ad85f80fb04af",5796],
  "icons/girek-maskable-512.png":["06108b15c882c3b84dcdd535950c1859",17448],
  "icons/girek-180.png":["0b5bb3b2bf995f2999e01f56250e9302",6501],
  "min/01-core.js":["95d66f5f3a216981b231df6d9e63445b",364673],
  "min/02-report-engine.js":["628cb6d7e6a19d435813abd951049d35",139617],
  "min/03-dashboard-logs.js":["89f116d1d517a3a00a2b5fab208610d5",228869],
  "min/04-reports.js":["5409ebaf8be78cfa958495fda3628684",64622],
  "min/05-assets.js":["4bf7e7294689d0628e7c5ee42d7e6e7e",122308],
  "min/06-database.js":["235abe182ddfb1f78f089856e2a49369",69152],
  "min/07-instructions.js":["1fb3423e6f515ecfb3672550be2e2b1e",62556],
  "min/08-clients.js":["44f0bc6744c1509f55c81ad8daa87021",41697],
  "min/09-tasks-requests.js":["865a5c4d377094753b5e6991162ca40d",65914],
  "min/10-integrations.js":["adfb1f61225f870248be31c1278b9404",61252],
  "min/11-settings.js":["cb5fa7cf770c7736ef437f90b1fae818",74033],
  "min/12-exports.js":["d6e0d3927cfe374115336ac3337f6cc6",187755],
  "min/13-fieldops.js":["7bb2ff8a629671db2daaaacb0decad23",53030],
  "min/14-finance.js":["72cb0389956bb916454275bd3b58e5e8",107615],
  "min/15-invoicing.js":["625e63449f51e30f5a3a65d6f6ed98a2",39013],
  "min/16-advances.js":["9c301a554ab593e2fa4cb37b51401e55",98691],
  "min/17-risks.js":["80b223511c0ed9c8f9571172474a8289",21261],
  "min/18-performance.js":["78273c584d2312be3e6f1b7ce6390e47",14746],
  "min/19-vehicles.js":["e5a503177304da119b4f152aa094ccf2",42579],
  "min/20-refguide.js":["33fe5a5ba9554a10fbac1bb57a0e149d",52922],
  "min/21-rte.js":["f067c147a87c34ae4e587d668505bc72",60399],
  "min/22-pmx.js":["87b73655a55e37f12318db88bff84472",48203],
  "min/23-recs.js":["1f24c518e0a2cecf533ffa5e296f6882",13457],
  "min/24-board.js":["701579cdc3facce176d80e501dec0fcf",17719],
  "min/25-screen-reports.js":["053a7b54655423326417575bbea7da2a",37807],
  "min/26-evaluations.js":["85a0a2cfa63cb8925666b262161b24f0",74615],
  "min/27-drawings.js":["bdf65ee6b876feaaa334a82d40823589",104891],
  "min/61-plus.js":["36a178e4315bdbd83637427dfe1ff452",32844],
  "min/66-places.js":["379a63efa76b66dc230bb889e8d24cee",16683],
  "min/95-project-names.js":["b5305e9ec8b250b068a1de47c2669791",14715],
  "min/67-home.js":["87584c9263cc67a1aa4af67ec5895753",78354],
  "min/165-back.js":["1adc0bb7c5709f952bf36d354974ce2e",16404],
  "min/28-dwg-editor.js":["2c25d3d4e9903617d5e6c8387d7602ef",131654],
  "min/29-dwg-export.js":["6beb3318d3d859e5c0d39551f6a5e694",83244],
  "min/30-dwg-arch.js":["1883bcb9cb7cd519bd337d2538f14b50",43784],
  "min/31-dwg-build.js":["b607fd8e4fe44c8ac33bbdf458c2d639",78213],
  "min/32-dwg-threed.js":["685832b3f8b51acdb118249495773d20",31415],
  "min/33-dwg-mep.js":["118aa920f238ebab2f140cff204c158e",85261],
  "min/34-dwg-models.js":["f38f7d3a665740b9fdf75acea632f129",24068],
  "min/35-dwg-cad.js":["fed9bab18be932b5d527fb9425861809",78253],
  "min/36-dwg-cad-tools.js":["194a130efa557f8943744f48442790d2",52492],
  "min/37-dwg-3d-export.js":["0d20742fe28484c3e921b0e87130e4b9",25706],
  "min/38-dwg-cad-objects.js":["a814969fa35de14b80711667a40467e5",26746],
  "min/39-dwg-cad-speed.js":["ea6245e9cb700d46721d0d53495e68cb",16475],
  "min/40-dwg-dwgread.js":["059765252715efd7eac095edd555c114",5165],
  "min/41-dwg-racks-elv.js":["4ec0b279fe7c29901f339eb1e7ae05cf",77217],
  "min/42-dwg-enclosures.js":["c702200a8e219cdecbdce049a4b86739",51372],
  "min/43-dwg-poles.js":["b0292f9eb1a1eab3879f9917e4d9f979",55216],
  "min/44-exports-gen.js":["e6e6e4bfb5d75783fc66b5c19670bbc4",123939],
  "min/45-dwg-cabling.js":["3907b00f3ec7bcd83c9ff183659dba83",52536],
  "min/46-dwg-fm200.js":["3d1a00eb116f606f303555d2cb05d379",31456],
  "min/47-dwg-routes.js":["b31740d59eebbc0ee238ea33eb1321d5",27959],
  "min/50-dwg-gaspipe.js":["124155c167b10ff97d7dcbdfb4ad3298",30521],
  "min/51-dwg-3dplus.js":["6038d1d310307a98ceee83a63cb5c0f0",43393],
  "min/52-dwg-calc.js":["047bb1d507b8bd3df66eb1ee46b5166e",38945],
  "min/53-dwg-halls.js":["c5afc42db1348f1f9b58c8689bd17166",25625],
  "min/54-dwg-solar.js":["82fbef2bd516befb90559b5d31a0f6eb",42145],
  "min/55-dwg-drivethru.js":["f4f37d401971815275af45b3693d87e8",31051],
  "min/56-dwg-envmon.js":["1ae7e89377d361d6797be57b68cc58f0",16153],
  "min/57-dwg-site.js":["4e9abf74ae955acc4d7a860677e79ad4",82114],
  "min/58-dwg-design.js":["cf069d305f16c6d89dc2c1f4459b07db",25420],
  "min/59-dwg-rack3d.js":["1328b69fa44b055ea51bcb23cbb522f9",57770],
  "min/60-dwg-tools.js":["ce1a81479e1310aa6724588a9087b6a3",39645],
  "min/62-dwg-eye.js":["8471cfcde2cd763df19233516fe4d719",26679],
  "min/63-dwg-onsite.js":["6603b69c8ee00fa77c6c7c2382df9fe0",19117],
  "min/64-dwg-whatif.js":["6b9937284a9280f7bf70f5c2e4fff54e",33263],
  "min/65-dwg-replay.js":["1243ee27ba0309ee555742931f15325a",18051],
  "min/72-dwg-real.js":["b0435da6fb37af9b4d78b5abca5c83d1",35091],
  "min/73-dwg-real-fx.js":["17eb54602baf981866cf36055c0adf6d",31033],
  "min/74-dwg-real-dev.js":["335958acc8b19696a96b87b0609bf4aa",97292],
  "min/75-dwg-road.js":["234064b47a98a567d5c5f69c6b53e713",53704],
  "min/76-dwg-resize.js":["d8906a69e5fe9df2d736a282202f8d5d",20227],
  "min/77-dwg-bigfile.js":["963be6fb93bc36a8656fcdbf1b652593",67030],
  "min/78-dwg-wallscan.js":["834221ee41871df2eb827e1a788fcaac",81103],
  "min/79-dwg-cad-more.js":["96c65f99eb4afa12247a05465fb2bc1c",39520],
  "min/80-dwg-sheets.js":["d771ed2d3bfc6bfb89b56c3805de317c",88916],
  "min/81-dwg-cad-devices.js":["a3d549245d76e7548f3c213444e3d177",51816],
  "min/83-dwg-cad-floors.js":["dfbec750d5d7a92fe5d52bf8a625b04a",32088],
  "min/68-dwg-templates.js":["3963e17bcd6b4970ac0bf2224fc9543d",76136],
  "min/69-dwg-building.js":["786bb2048c8d8ec9a3203b3d2dae1f88",61144],
  "min/70-dwg-stack.js":["9785be6b9107a203a36a5cfb6bd90f1f",61577],
  "min/71-dwg-stack-out.js":["25c6a9fbf3862df7f2ab2df8ea76de81",47349],
  "min/84-dwg-outlets.js":["f1bd087bb761ad7048cb123c5acfe5fb",48698],
  "min/85-dwg-traysteel.js":["e7bb2eba036c6eae57f0a477cc2e4814",52895],
  "min/86-dwg-cords.js":["6ec7c1a4c9796b58f0437ad5deb7497a",48909],
  "min/87-dwg-sizes.js":["c451deb746acc63f8137d9eecb726833",14743],
  "min/88-dwg-onwall.js":["a9b5d2851605112e38a33f9a91b979ba",6630],
  "min/89-dwg-live.js":["e04a4aaac1e737aa55e1ae3b394af914",16822],
  "min/90-dwg-field.js":["220449e7772e326441550ef5cbcd2fe4",32543],
  "min/91-dwg-revs.js":["9fa7f19ff7b217c9fa7759a2f5ea6fa8",14030],
  "min/92-dwg-walk.js":["f61f4db2c33a24aba6b62f90805c1491",19303],
  "min/93-dwg-view3.js":["1b2b698acfc9a8779c24ec52041a912f",46445],
  "min/94-dwg-show3.js":["ae92b9371abf3dd2ddb4d466029253cb",29631],
  "min/96-dwg-sim.js":["c0aef6c3e54604e704590f89c0f2fb71",37855],
  "min/97-dwg-sim-panel.js":["4c4ab225de0b085d02e3dcff5c148963",39655],
  "min/98-dwg-sim-cctv.js":["00dd6ec43acf75378c5967005d6d7014",53635],
  "min/99-dwg-sim-air.js":["594e95456a714b9bbfcdfceca5c3dbd7",22276],
  "min/100-dwg-sim-fire.js":["06e7705e321b8f2ad04ac8f2f39083a5",50223],
  "min/101-dwg-sim-ids.js":["abfa68a48cb9e6d43485b3d37497afad",38444],
  "min/102-dwg-sim-clim.js":["bcde39caddae6a2656081c55fd4ab5d1",32559],
  "min/103-dwg-sim-bms.js":["2a724688d132fc08dc0ec66f4f93902c",35107],
  "min/104-dwg-sim-power.js":["e1d0086be56e19761feace1480a0795b",42118],
  "min/105-dwg-sim-light.js":["0896f349cc1dcbc9d647e34ce0fc8e79",27546],
  "min/106-dwg-sim-solar.js":["f853b493eff42efbc013de3b33b013b7",32925],
  "min/107-dwg-sim-signal.js":["a8bab73b9f60fd1da8466684c1147f21",33340],
  "min/108-dwg-sim-nurse.js":["6d9530b43a15b98b35d8c2ffaef7c40c",13078],
  "min/109-dwg-sim-cars.js":["dcf9073287bc861ca7215b141bc079e8",36657],
  "min/110-dwg-sim-drive.js":["11a973fa2f466a5080ab412509095b36",37555],
  "min/111-dwg-sim-earth.js":["5c0145106564d6cbff8965c4918208d7",33012],
  "min/112-dwg-sim-grounds.js":["20f40e421ac9106e92f48f3ad0d54840",31576],
  "min/113-dwg-cabway.js":["e08e975e4b54be0c0df329a93b021a8e",8891],
  "min/114-dwg-sim-zeta.js":["1e8c18e09a4741edb444192d1b8cabcf",26288],
  "min/115-dwg-me.js":["98a65808a8414e1b41b72de5b529e34e",38741],
  "min/116-dwg-me-walk.js":["4e713e550f6608692c9ccc3c176bf49b",16941],
  "min/117-dwg-cars.js":["470afa049904fd97f3a8a79e244c0984",50114],
  "min/118-dwg-traffic.js":["b37423063d62af8beb7f8c631978dde5",16168],
  "min/119-dwg-drive.js":["fc90e5980bf167c77725a34a4961f171",55909],
  "min/120-dwg-instance.js":["811645c13091bab60776959a4758bacd",9393],
  "min/121-dwg-frame.js":["7f918c41cedf855e604a833e25b55295",13897],
  "min/122-dwg-surface.js":["af43dc2921769c85547c601b34416d24",11964],
  "min/123-dwg-groom.js":["d6fce854b456e76dc397e79b124d2771",8808],
  "min/124-dwg-lux.js":["b75bb1b3e2519dea5800d04fc46bb0a0",14125],
  "min/125-dwg-light.js":["d6dc2fc3778e9782d61d1e02862dc096",16392],
  "min/126-dwg-spline.js":["39d92d9f7f5b54c876bf640f43ac76f5",16383],
  "min/127-dwg-film3d.js":["10a60cdb919f3c4f9f907802ae330036",16255],
  "min/128-dwg-model3d.js":["0393befbdc722a3420c65b531ec3215e",7043],
  "min/129-dwg-figure.js":["e9f7f6ee3fbaa2cb3ec9cf095f7856d8",56766],
  "min/130-dwg-me-panel.js":["82381cff11f1a45158c15c065eadae65",12413],
  "min/131-dwg-bodies.js":["d5525caf8b5d14d55fbb6426437ec036",43676],
  "min/132-dwg-trayplace.js":["8217fc24d2f7e6bcba1486c860fe58db",22644],
  "min/133-dwg-cabwork.js":["50f31cd682759497c4735fdcbeb67464",30678],
  "min/134-dwg-fireloop.js":["278dd776276371bf66de30f89a4bb8bd",59833],
  "min/135-dwg-syscable.js":["d91be655764a39150b316a40ad5c82ed",21937],
  "min/136-dwg-solid.js":["0692ad2ef7468fe87844c7784584a3ad",27471],
  "min/137-dwg-raised.js":["b35bfbc92ed10687062b14ebc2514b39",71711],
  "min/138-dwg-hidden.js":["fc53e13e2bbff8d1944ecc098b27d45c",44694],
  "min/139-dwg-trench.js":["a350a2b8f30f1768284b4ccc10a84313",101449],
  "min/140-dwg-rforder.js":["3b425d8a149ce384d41760236fd628a6",37760],
  "min/141-dwg-slot.js":["0b929afd57738d1a77e57bf6ecda011f",9913],
  "min/142-dwg-rframp.js":["4494596fed1408a184c6d52c11591e4c",47657],
  "min/143-dwg-dcsuite.js":["662442ffd2e3d3467afa77a8792ec774",42415],
  "min/144-dwg-dcplan.js":["3bee30351435bd00ae82667c42f1dea2",32290],
  "min/145-dwg-feeds.js":["554049edbafa1d0c27ffbf76c6f06e76",17282],
  "min/146-dwg-roomdata.js":["54aa32bb8733f9611bf8b0910402faa1",15548],
  "min/147-dwg-modular.js":["56b84401e8cd6653e5e2938e09e60c07",41872],
  "min/148-dwg-dcreal.js":["c349a9d27c792304a192ce270040cc58",13071],
  "min/149-dwg-facenet.js":["765da42a709f9b60463f230ddc512e38",9613],
  "min/150-dwg-facefit.js":["bb8e88c834c96e802e3618526337041b",10626],
  "min/151-dwg-facetex.js":["a4895a77883d7da3c320608b48ec3098",16560],
  "min/152-dwg-figreal.js":["5071aa5347ed36cffcfae371d4c79c92",18355],
  "min/153-dwg-facephoto.js":["bd978a45dad35895c628ad4ccf32711c",16908],
  "min/154-dwg-dcadd.js":["9978efdf4fd6a8dd9252bd987a5ed18e",21940],
  "min/155-dwg-ceilings.js":["5b29f4a8ce75af05fa37f74979222361",29968],
  "min/156-dwg-heights.js":["821ff774da4cfc338c931fe932f0561a",20389],
  "min/157-dwg-sitegeo.js":["32673100ad5efbbfc72cb83ef909aaf1",24383],
  "min/158-dwg-sitephoto.js":["9dfb51eccc0859ff1611c6fec4513c00",75918],
  "min/159-dwg-try3d.js":["efc25d9dcd25cbd42c132fa752d67e04",14933],
  "min/160-dwg-calm3d.js":["93122f17fa563c47caf40ed288435f72",8967],
  "min/161-dwg-sitevideo.js":["d47a290b527375a4dbae32d68607cb50",22362],
  "min/162-dwg-pdflines.js":["9bb83feb68a8aa2af17f412d99ad9784",63686],
  "min/163-dwg-scanlines.js":["6f97bcc67fb674232e6810924b019f1a",23758],
  "min/164-dwg-pdfplan.js":["6da816ae500ae608796b4055e211a29a",35680],
  "min/166-dwg-pdfpages.js":["e3a13f1b9397a6302adfd134e25eb394",35744],
  "min/48-qhse.js":["1a6a90f843eef0da21c8cb7b819fe409",75883],
  "min/49-qhse-pack.js":["31f6a6ac113f2c27d0f730e0915356fd",34437],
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
async function lightInstall(refill) {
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
    if (refill || prog || (start && seen.includes(x.h))) { info.old.push(name); return; }
    await put(x.r, x.name); info.got++; info.bytes += x.size; info.other.push(name);
  }));
  const need = info.miss.filter(n => n.startsWith('min/') || START_FILES.includes('./' + n));
  // On a phone that already runs a version, a file that did not arrive also
  // stops the install (it is asked for again at the next look). A first
  // install goes on: there is nothing older to keep running.
  if (refill && (info.old.length || info.miss.length)) return;      // asked for again at the next start
  info.refused = !!(info.old.length || (need.length && olds.length));
  try { await c.put(UPD_INFO, new Response(JSON.stringify(info), {headers:{'Content-Type':'application/json'}})); } catch (_) {}
  if (info.old.length) throw new Error('server still sends the previous build');
  if (info.refused) throw new Error('some files did not arrive');
}

// v344 · "Update now", when the new version is slow to take over, and "Force
// update" empty this cache and start again from the server. Only what that
// start asked for came back into it, about forty of the hundred files: Drawings,
// QHSE and the exports then missed on a phone that went offline. The note of the
// install (UPD_INFO) goes with the rest, so when it is missing the whole set is
// brought back, a little after the start, this build's own files and no others.
let topUp = null;
function fillAgain() {
  return topUp || (topUp = (async () => {
    try {
      const c = await caches.open(CACHE);
      if (await c.match(UPD_INFO)) return;
      await new Promise(r => setTimeout(r, 3000));
      await lightInstall(true);
    } catch (_) {}
  })());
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
  // v347: "no version in charge yet" is asked of the registration. clients.matchAll()
  // names only the windows of THIS worker, which an installing one never has, so every
  // new version took over at once: an open page of the old one then got its Drawings,
  // QHSE and exports from the new, and Update now emptied the cache and downloaded
  // everything again instead of the files that changed.
  if (!(self.registration && self.registration.active)) e.waitUntil(self.skipWaiting().catch(() => {}));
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
      Promise.all(keys.filter(k => k !== CACHE && k !== 'ejaftech-sdk-mirror' && k !== DWG_CACHE && k !== FIG_CACHE)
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
    if (e.request.mode === 'navigate') e.waitUntil(fillAgain());
    e.respondWith((async () => {
      const isNav = e.request.mode === 'navigate' || e.request.destination === 'document';
      let c = null;
      try { c = await caches.open(CACHE); } catch (_) {}
      const appNav = isNav && /\/(index\.html)?$/.test(new URL(url).pathname);   // v339: other pages (offline-check.html) are not the app
      // v344: by the exact address first. A look-up that ignores what follows "?"
      // reads every entry of the cache (about a hundred files), and one was made
      // for the page and for each of its scripts at every start.
      const find = async (q) => (await c.match(q)) || (await c.match(q, {ignoreSearch:true}));
      const hit = c && (appNav ? (await find('./index.html')) || (await find('./')) : await find(e.request));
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
  // v347: other servers are left to the browser. With no signal the app's own page was
  // given as their answer, with "200 OK": an e-mail that never left read "sent ✓".
  if (!sameOrigin || e.request.method !== 'GET') return;
  // v372: the figure, from its own cache once it is here
  if (e.request.method === 'GET' && new URL(url).origin === self.location.origin && /\/models\/(figure|face)\.bin$/.test(new URL(url).pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(FIG_CACHE), hit = await c.match(e.request, {ignoreSearch:true});
      if (hit) return hit;
      try {
        const r = await fetch(e.request);
        if (r && r.status === 200) await c.put(e.request, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return new Response('', {status:504, statusText:'The figure is not on this device yet'});
      }
    })());
    return;
  }

  // CACHE-FIRST for other assets (fonts, icons)
  e.respondWith(
    caches.match(e.request).then(r =>
      r || fetch(e.request).then(resp => {
        if (resp.ok) {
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
