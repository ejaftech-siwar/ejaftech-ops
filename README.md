# ejaftech-ops
EjafTech Operation Department Track

Girêk — the EJAF Technology field-operations app (installable web app).

## What is in this folder
- `01-core.js` … `40-dwg-dwgread.js` — the readable source of every screen and report. In `01`, since v383: `uiPatch(e, html)` changes in a window only what is different,
  so that the field in use keeps its cursor and the keyboard; `uiHeld(draw)` puts off the drawing while a button is pressed; and a button or field that a window drew anew
  under the finger gets its tap all the same
  (27–29: ELV drawings — core and import, the editor, and the exports;
  30–32: the building — walls, doors, windows, rooms, dimensions and grid
  (30 geometry, 31 the Build tools), and the 3D view (32), since v293;
  33: MEP — power and lighting boards with load schedules, cable containment,
  data centre power and cooling, single-line and riser diagrams, since v294).
- `CHANGELOG.md` — what each version changed, the files it touched and its known limits
  (since v295). Read its top entry before changing anything; add yours with every version.
- `min/` — the same modules minified. **This is what `index.html` loads** (since v284).
  The 3D view loads three.js (r149) from jsDelivr only when it is first opened.
- `fonts/` — the app's three typefaces (Inter, IBM Plex Sans Arabic, DM Serif Display;
  SIL Open Font License 1.1), precached by `sw.js` so the app looks right offline.
- `vendor/libredwg/` — the DWG reader (since v303): GNU LibreDWG compiled to WebAssembly,
  GPL-3.0. Loaded only when a DWG is opened. `SOURCE.md` there says where it comes from
  and where its source code is; `COPYING` is its licence. Keep both with the files.
  `dwg-worker.js` and `dwg-tidy.js` there are Girêk's own code (they run the reader and
  tidy its DXF); they are part of the app shell and update with the app.
- `sw.js` — the service worker (offline launch, updates). Since v337 the page also reads
  `sw.js` on the server to learn the published build, so **upload every changed file,
  `min/` included**: a new `sw.js` with old `min/` files cannot install, and the app says so.
- `icons/` — the app icons as files (since v335; the Android app and the manifest use them).
  `girek-maskable-*.png` keep the logo inside Android's round mask.
- `firestore-rules-v74.rules` — the security rules this version expects (since v356)
  (paste into Firebase console › Firestore › Rules, **after** every phone runs v356 and an admin
  has opened it once). An account without a profile reads nothing, a client only its own company,
  and nobody changes another person's hours, leave or approved claim. The older files stay as
  rollbacks: with v73 and v72 everything still works, less protected; with v71 only material requests stop working, with v70 push messages, with v69 the QHSE / ISO tab.
- `41-dwg-racks-elv.js` — Drawings: racks and their checks. Since v336 also front and rear
  rails, PoE, UPS backup, balance, airflow, labels to print and a catalogue of typical
  units (ideas from RackArchitect MCP, MIT licence; no code copied).
- `42-dwg-enclosures.js` — Drawings: kinds and sizes of racks and boxes, their heat check, bill and detail sheets. Since v384 their doors: `rkdOf(it)` answers
  `{f, r, set}` with the kind (`mesh`, `glass`, `solid`, `none`, `cool`) and `two` leaves; kept in `p.drf`, `p.drr`, `p.drfs`, `p.drrs`, `p.drd`, `p.drk`. `RKD_T` says what a type of rack can have
  and what it is shown with while nothing is chosen; `rkdTidy` keeps the fields in order, `rkdRow` finds the row of a rack, `rkdPickHTML` is the choice as buttons. `rkdLeaves` (34) places the leaves for every 3D view.
- `58-dwg-design.js` — Drawings: DORI check at a target, cable end allowance and rise, revision clouds by revision, black & white sheets (since v339),
- `59-dwg-rack3d.js` — Drawings: one rack on its own in 3D — PNG views, a PDF sheet with the
  front and rear elevations to scale, the 3D views, unit list and budget, GLB and OBJ (since v340).
- `60-dwg-tools.js` — Drawings: drawing set PDF, material requests from the BOQ (rules v72) and
  the map of every site with GPS (since v340). `firestore-rules-v72.rules` adds the
  `materialRequests` collection; v71 stays as the rollback.
- `61-plus.js` — loaded at start-up (since v341): Daily Log photos kept apart from the entry
  (small picture in the entry, full one in `reportAssets`), colours that follow the sun, the
  Dashboard's "You are at" card, and each project's colour and logo.
- `66-places.js` — loaded at start-up (since v343): editing the name of an area or a site. The project keeps the former
  names (`areas[].was`, `areas[].sites[].was`), every record that carries one is changed, and one that arrives later
  with a former name is given the present one as it is saved.
- `95-project-names.js` — loaded at start-up (since v359): renaming a project. The project keeps its former names (`was`) and is marked
  `moving` until every record has changed; `PRJ_COLS` lists where a project's name is kept: a new collection with a
  `project` field must be added there. `prjOnSave` gives a former name the present one on every save.
- `67-home.js` — loaded at start-up (since v343): What's new after an update (`HOME_NEWS`, add the lines of each new
  version at its top; the audit fails when the version is missing), site photos with before and after, Last opened
  in Search, the person's own bottom bar and Dashboard order. All of it is kept on the phone, nothing in Firebase.
- `report.html` — one document on a page of its own (since v344), opened with ↗ from the document viewer
  (`docOpen`, `docShow` in `02-report-engine.js`). Reports, QHSE documents and labels open inside the app: never use
  `window.open` with an empty address again, because the Android app shows Chrome's address bar over such a page.
- `62-dwg-eye.js`, `63-dwg-onsite.js`, `64-dwg-whatif.js`, `65-dwg-replay.js` — Drawings: what a
  camera sees and when the sun shines into it, a pole or rack on a site photo at true size,
  what stops when something fails, and the installation film (since v341).
- `68-dwg-templates.js`, `69-dwg-building.js`, `70-dwg-stack.js`, `71-dwg-stack-out.js` — Drawings: plans drawn from
  their length and width, and buildings of several floors (since v345). A floor is one drawing, as before; the small
  note `d.bld` on it (id, name, order, short code, height, slab, offset) ties the floors together. 68 writes the plan,
  69 holds the building's window and the floor switch, 70 draws all floors, sections, elevations, riser and quantities
  from the floors' own plans, 71 the cables between floors (`c.xf`), the building in 3D and its exports.
- Colours of the screens (since v346): never write a brand blue as it is on a screen. Write `var(--t1B3A6B,#1B3A6B)`
  (a colour), `rgba(var(--r1B3A6B,27,58,107),.2)` (with transparency) or `var(--s1565C0,#1565C0)` (a quiet one, for
  notes and links), and add a new name to `LOOK_T` in `01-core.js`. The spare after the comma is EJAF's own colour and
  shows while no other main colour is chosen. Gold is `var(--acc,#C9A84C)` and the text on it `var(--acc-on,…)`.
  Colours with a meaning (status, warnings, hours, projects, drawing systems) and everything that is printed or
  exported stay plain colours: documents are pages of their own and keep EJAF's look. The audit checks all of it.
- Heights of cameras (since v346, in `58-dwg-design.js`): `p.hw` on a camera means its height was taken from its wall.
- Light update (since v341): `build-min.js` writes the fingerprint of every program file into
  `sw.js`, and a phone downloads only the files that changed. So **always run `node build-min.js`
  last**, after any change, and upload every file it wrote: a file that does not match its
  fingerprint is refused, by name, and the phone stays on its running version.
- `57-dwg-site.js` — Drawings: site & landscape and car parks / carports (since v329),
  loaded with the other drawing modules.
- `48-qhse.js`, `49-qhse-pack.js` — QHSE / ISO records, dashboard and audit pack
  (since v315), loaded when the QHSE tab is first opened.
- `08-clients.js`, `17-risks.js`, `19-vehicles.js` — Clients (and the client portal), the
  Risk register and the Vehicle fleet. Since v338 they load on first use (and quietly in
  the background once the app is up), like the parts above.
- Start-up (since v338): a phone that signed in before opens on its saved profile and the
  data already on it; the account checks (last working day, one device, removed account)
  run in the background and still sign out at once. See CHANGELOG v338.
- `sdk/firebase-messaging.js`, `firestore-rules-v71.rules` — push notifications (since v339):
  needs rules v71, the web push key in Settings › This Device, and the Cloud Function of
  girek-push-kit.zip, deployed once. Without them the app works exactly as before.
- `.github/workflows/girek-check.yml`, `tests/browser-test.mjs` — on every push GitHub runs
  `node audit-package.js` and opens the app in Chromium (results under Actions). The test
  also runs by hand: `npm i playwright && npx playwright install chromium`, then
  `node tests/browser-test.mjs`.
- `tests/checks-v342.cjs` — one check for each fault corrected in the review of v342. `node audit-package.js`
  runs it, so upload it together with the audit. `tests/checks-v343.cjs`,
  `tests/checks-v344.cjs`, `tests/checks-v345.cjs` and `tests/checks-v346.cjs` do the same for what those versions added.
  `tests/checks-v347.cjs` has one check for each fault corrected when all of v346 was read again.
  `tests/checks-v348.cjs` checks the roads, the sizes changed by dragging and the tables of the new models.
  `tests/checks-v348-captions.cjs` checks the comment under every photo: writing it, keeping it, printing it.
  `tests/checks-v348-daily-photos.cjs` checks the Daily Log's photos in its PDF.
  `tests/checks-v349.cjs` checks the large files, the ZIP and the walls of AutoCAD plans on invented drawings.
  `tests/checks-v350.cjs` checks what an AutoCAD plan shows, the building out of one file, its devices and the texts, on invented drawings.
  `tests/checks-v351.cjs` has one check for each fault corrected in v351: floors over each other, what is no wall, stairs and lifts, access devices, printed sheets.
  `tests/checks-v352.cjs` checks the network points, the tray's fittings and the patch cords on invented drawings.
  `tests/checks-v353.cjs` checks the sizes of symbols and products, the Cat7 to Cat8 family and the devices on their wall in 3D.
  `tests/checks-v354.cjs` checks the project code on advances and expense claims, on screen, in PDF and in Excel.
  `tests/checks-v355.cjs` checks the blind spots, the faults, the day's work, the handover notes, the quotation, the code on a sheet, the comparison and the walk.
  `tests/checks-v356.cjs` checks the rules v74, what a client loads, and that nothing is deleted without a copy.
  `tests/checks-v357.cjs` checks the zoom, the cut, the lamps, measuring and the saved views of the 3D view.
  `tests/checks-v358.cjs` checks what keeps the 3D view clean on phones: depth precision, ceilings, shadows, room names.
  `tests/checks-v359.cjs` checks what a renamed project changes; `tests/rename-test.mjs` renames one in a browser on the Firebase emulator.
  `tests/checks-v360.cjs` checks doors, cards, UPS, STS, switches and the emergency power off of the 3D walk.
  `tests/checks-v361.cjs` checks a steady walk, the places of a door's devices and the words of its card.
  `tests/checks-v362.cjs` checks the recorder, screens, PTZ, number plates and the barrier of the 3D walk.
  `tests/checks-v363.cjs` checks v363 (fire alarm, aspirating detector and gas release: what each panel does, with a walk that needs no picture, `tests/sim-bench.cjs`)
  `tests/checks-v364.cjs` checks v364 (burglar alarm, public address, cooling, water and gas leaks, monitoring of rooms and racks, BMS: what each panel does and how a room warms up)
  `tests/checks-v365.cjs` checks v365 (power, light, solar, fibre, television and nurse call: what trips, what lights, what feeds what, and what each panel does)
  `tests/checks-v366.cjs` checks v366 (cars, parking, gates, drive-thru, lightning and earthing, manholes, fountains and pools: the last part, all 24 systems work)
  `tests/checks-v367.cjs` checks v367 (cables along the walls, gas pipes with their own switch, the Zeta Premier EX Pro panel)
  `tests/checks-v368.cjs` checks v368 (the person who walks in 3D and their clothes, the size and fill of gas cylinders)
  `tests/checks-v369.cjs` checks vehicles on the drawing (117), traffic at barriers and gates (118) and driving (119), on the bench of `tests/sim-bench.cjs`
  `tests/checks-v370.cjs` has one check for each fault corrected when the whole app was read again for v370.
  `tests/checks-v371.cjs` checks the ten techniques of v371: curves, lamps, rounded shapes, film, things kept once in the view and in the 3D files. Its checks of shapes need three.js (`npm i --no-save three@0.149.0`).
  `tests/checks-v372.cjs` checks the figure's file and its cache, "My character" and its code, and builds every kind of vehicle at every detail (needs three.js too).
  `tests/checks-v373.cjs` checks that what the buttons of the 3D bar do is put on them as a script and not as HTML; the browser test taps them.
  `tests/checks-v374.cjs` checks how patch cords are laid in a rack, what the rack sheet says about a unit marked red, and which words of the app can be marked.
  `tests/checks-v375.cjs` checks the code of a sheet, the rack sheets, where a run of containment is, cables and conduits in 3D (needs three.js too), fire alarm loops, the cables of each system, and that texts make way for lines.
  `tests/checks-v376.cjs` checks what stops and what carries the walker, raised floors and their types, what 3D hides and shows, that a cable lies in its conduit, how a system is installed, and trenches: depth, layers, section, quantities, digging, 3D (needs three.js too).
  `tests/checks-v377.cjs` checks what stands on a raised floor, the ways onto it by request, that its order list is what the bill counts, trenches of any width and depth, slots in the asphalt, and that no name is declared in two files (needs three.js too).
  `tests/checks-v378.cjs` checks ramps onto a raised floor, alone behind the door or beside its steps: their shapes, places, landings, handrails and quantities, those placed by hand, their window and pictures, the walk up one (needs three.js too), and what the review of v378 put right.
  `tests/checks-v379.cjs` checks where a ramp begins, at the door or after a landing, the door that opens over it, the wall that ends it, and when its name is seen in 3D (needs three.js too).
  `tests/checks-v380.cjs` checks buildings with data centres and power rooms, the feeds of the racks and their sources, the data of a room, every model of a modular data centre on the plan and in 3D (needs three.js too), and the new choices of the figure.
  `tests/checks-v381.cjs` checks the face made from photos with a face that belongs to nobody (`tests/face-v381.bin`, drawn by the app from invented measures): finding it, the shape of the head, its look, the file for another phone, and that nothing of it leaves the phone; and the hands, the light and shade, arms and sleeves of the figure (needs three.js too).
  `tests/checks-v382.cjs` checks racks on any plan, ceilings, heights, the plan from photos and video, trials from the general view, the calm camera and the long press; every room, photo and video in it is worked out from figures.
  `tests/checks-v383.cjs` checks the plan from photos as one fills it in for the first time, and that a window is not drawn anew under a finger.
  `tests/checks-v384.cjs` checks that the grid of a blank sheet is the drawing area of the printed sheet, the walls of a room in the plan from photos, a wall drawn far off by a slip, and the doors of racks on the sheets, in the bill and in 3D (needs three.js too).
  `tests/checks-v385.cjs` checks plans from PDF files and scans: lines, texts, layers, scale, walls with their doors and windows, and what stays of a drawing under which a plan is put. Its floor is invented and made by `tests/tools/plan-pdf.cjs`, which also writes real PDF files for the browser test.
  `tests/checks-v386.cjs` checks Back: the entries of the history under the rule of Chromium (played by a history that follows it), the order in which things close, the pages one came through, the questions before something is lost, and that no window, form or row of buttons was forgotten.
  `tests/checks-v387.cjs` checks that windows are built so that their buttons stay in sight, and that the tours look for it.
  `tests/checks-v388.cjs` checks pages of a PDF as they were plotted (colours, widths, what lies over what, areas, lettering, the same on a printed sheet), their scale (doors and not cameras, scale bars, a length measured on the page, sheets that show one plan) and the choice of pages. Its sheets are invented too: `sheet`, `shop` and `park` of `tests/tools/plan-pdf.cjs`, written with the habits of AutoCAD's own plotter.
  `tests/checks-v389.cjs` checks several drawings ticked and deleted together: what the question names, a building with its floors, one Undo for all, one that cannot be moved.
- `tests/back-test.mjs` — Back in a real browser: every place of `tests/tools/back-tour.js` is opened, closed by Back and by its own button, and the next Back has to go one step further. On GitHub the browser has a window
  and the mouse of the system presses its own Back button, which passes over entries that Chromium does not accept; `page.goBack()` does not, so that a run without a screen proves less.
- `CLAUDE.md` — the rules every Claude session on this repository reads first.
- `tests/tools/` — tools for whoever changes the app; the app does not load them. `tap-through.cjs` taps every panel and
  window of the drawing part in Chromium and lists what went wrong, and with `app` every tab of every role outside it
  (`tap-app.js`: a new tab needs its invented records there); with `tap`, `tob` and `apt` it types a value with a real keyboard and
  taps the next field or button with a real finger, and lists the taps that were lost; `old-drawings.cjs` reads the same drawings with an
  earlier version and with this one and lists what differs, `checks.cjs` runs single files of checks, `reach.js` says which buttons of the open windows no finger gets to (the tours use it), and
  `run-in-app.cjs` runs a script of one's own in the app and takes pictures. How to start each is in its first lines.
- `72-dwg-real.js`, `73-dwg-real-fx.js`, `74-dwg-real-dev.js` (since v348) — how the 3D views look: materials,
  reflections, light and shadows, drawn textures, and the shapes of the building's objects (73) and of the devices (74).
  A model is built with plain colours and its named finishes; `dwRlFinish` dresses it for the screen and the exports read the
  same finishes. `_dwRlDet` is the level of detail (2 full, 1 lighter, 0 the old plain shapes); `dwRlFit` lowers it when a
  drawing holds too many triangles for a phone. A new kind of device gets a function in `DW_RD`, a new fixture one in `_dwRf`.
- `75-dwg-road.js` (since v348) — roads (layer `C-ROAD`), "surroundings in one step", and what stands round a building
  in the views and elevations. `76-dwg-resize.js` — length and width by dragging: `dwRzAxes` says which sizes of
  a kind are free. 72 to 76 load before 68, so a change to 69 to 71 is made in those files, not by wrapping.
- `77-dwg-bigfile.js` (since v349) — DXF files over 24 MB and everything inside a ZIP. A worker reads the file in pieces of
  4 MB, twice: the first look counts layers, blocks and extents and leaves a sample of lines for the map; the second brings in
  what was chosen, with the readers of 27 and 35 themselves (`_dwDxfCore`, `_dwCadCore`, called with `open:1`). So a change to
  those two holds for large files too; `_dwBigSrc` lists the functions the worker takes along, add to it what they newly call.
  Limits are the constants `DW_BIG_…` at its top.
- `78-dwg-wallscan.js` (since v349) — the walls of a DXF or DWG background as walls of the drawing. `_dwWlFeed` takes the lines of the
  chosen layers, `_dwWlRead` answers walls, openings, columns and gaps in metres (no screen, so it can be tested alone),
  `_dwWlMake` turns them into the drawing's own, and mode `wlrev` with `_dwE.wl` is the look over them before Keep.
- `79-dwg-cad-more.js` (since v350) — AutoCAD objects the two readers did not know: multileaders, multilines, attributes, wide lines, wipeouts,
  picture frames, the drawn copy that other programs leave with their objects. `_dwCxDec` turns one into lines and texts; both readers and the
  worker of 77 use it. `dwMissOf` counts what cannot be shown. The end of the file places Girêk's own texts on the screen: a text
  with `lb` on its primitive never lies on another (`dwLbPlace`, no screen needed), and the plan's texts appear size by size.
- `80-dwg-sheets.js` (since v350) — several drawings in one file. `dwShFind` finds them in the first look of 77, `dwShTitles` and `dwShName` read
  floor and system from the title, `dwShAlign` lays one over another, `dwShImport` makes the building. `load` of 77 takes `areas` for that.
- `81-dwg-cad-devices.js` (since v350) — blocks of the plan as devices. `_dwDvKinds` lists the kinds of block, `_dwDvMake` finds number,
  direction and place (no screen), mode `dvrev` with `_dwE.dv` is the look over them. The symbols that became devices are listed in `d.cad.hd`
  and are not drawn; `d.cad.hv` shows them again.
- `83-dwg-cad-floors.js` (since v351; there is no number 82) — stairs, lifts and shafts of an AutoCAD plan (`_dwVtRead`, no screen; part of the
  walls' review of 78), the low walls of a roof (`dwRfWalls`), and the floors of a building that came out of a file: `dwFlPlace` moves a floor over the
  one below with all that stands on it, `dwFlWait` says what a floor still waits for (`d.bld.rv` holds "w" and "d" for what was looked at and found empty;
  `d.bld.sit` is "ok", "ask" or "hand" for its place). Floors are compared by `_dwShGeo` and `dwShFit` of 80: lifts, stairs, columns and axes first, lines last.
- `84-dwg-outlets.js` (since v352) — network points. `DW_NT` lists the kinds with their versions and sizes; a point has its ports in `p.pt`
  (`dwNtPorts`), and each wired port is an end of the patching: `D:<item>` for the first, `D:<item>:2` for the second. `dwNtParts` counts what it is
  made of. A Data point or Floor box without `p.pt` is as it was before v352 (`dwNtOn`).
- `85-dwg-traysteel.js` (since v352) — tray, ladder, basket and trunking with real fittings. `dwTsNet` turns the runs into legs and fittings; plan, 3D,
  schedule and quantities all read it. A run with `rad` has them, a run without is as it was before v352 (`dwTsOn`). `dwTsCableLines` lays the cables in it.
- `86-dwg-cords.js` (since v352) — patch cords. In the rack on the connection (`l.co` in `d.plinks`), at a point in `p.co`, the usual cord in `d.pcd`.
  `dwPcSpec` answers a cord with what was worked out for it, `dwPcList` what to order. `c.nq` is the number of cables in one drawn line.
- `87-dwg-sizes.js` (since v353) — the size of a symbol and of its number. `it.zs` and `it.zt` for one device, `d.szk = {kind:{s, t}}` for a kind, both shares of
  the drawing's `sym` and `txt`; `zs` "r" is the real size of the product. Whoever draws a device asks `dwSzD(it, d)` (27) for the drawing with that device's size,
  or `dwItR(it, d)` for its radius, never `dwSymR(d)` alone. A size typed in for a network point is `p.sz` "c" with `p.mw`, `p.md`, `p.mh` in mm (84, `dwNtV`).
- `88-dwg-onwall.js` (since v353) — devices of a wall in 3D: `dwOwFit` answers the place on the face of the wall beside which a device was drawn, `dwOwCam` the
  same for a camera, `dwOwEnd` where its cable comes down. The drawing itself keeps the place it was given.
- `89-dwg-live.js` (since v355) — `dwBlind(d, level)` answers for each room how much of its floor a camera sees, `dwBlSuggest` the camera that would see
  the rest. `dwFaults(d)` reads requests, incidents and maintenance for the devices that are linked to an asset. Neither is kept in the drawing.
- `90-dwg-field.js` (since v355) — the day's marks as a Daily Log entry (`dwDayWork`), the quantities as a quotation (`dwQuoteMake`), handover notes
  (records of `drawingMarks` with `pn:1`, so `dwMarksOf` must not count them) and the QR code of a sheet (`dwQrPaint`, read again by `dwQrRead` in 27).
- `91-dwg-revs.js` (since v355) — a copy of each issued revision in `drawingFiles` (kind "rev", its reference in `revs[].snap`) and `dwRevDiff(a, b)`.
- `92-dwg-walk.js` (since v355) — the walk inside the 3D view: `dwWkSolid` what stops one, `dwWkMove` a step, `dwWkGrid` and `dwWkTour` the way through
  the doors.
- `93-dwg-view3.js` (since v357) — how one looks at the 3D view: zoom, lens and eye height, glides, the small map, ceilings with lamps (`dvRoomsUp`), time of day
  (`dvTime`), looks (`dvLook`), straight-on views and the cut (`dvPlane`, `dvCut`). The light of the lamps is one picture of the floor
  (`dvLampPic`) that the materials read (`dvLampMat`), so it does not change with the walker; `dvPace` decides if a phone keeps the fine shade while moving. `dvS(S)` holds its state. Materials of building floors are kept
  between openings, so whatever changes one must give it back in `_dvClean`.
- `94-dwg-show3.js` (since v357) — a touched device and its card (`dvPicks`, `dvCard`), measuring, saved views (`d.v3`, for a building `bld.v3` of its street floor),
  presenting them, video and the 360° picture. CSS classes of both files begin with `v3-`;
  `dv-` belongs to the document viewer.
- `96-dwg-sim.js` (since v360) — the systems at work inside the walk: doors, readers, locks, turnstiles, mantraps, the small lights, a cable's way. While the
  model is joined (72) `dsTag` notes where the points of each moving part went, and `dsPut` moves them there. State is in `S.sm`, never in the drawing.
- `97-dwg-sim-panel.js` (since v360) — power with UPS, STS, switches and batteries (`dsRun`, on top of the model of 64) and the panels (`dsPnOf` picks one,
  `dsPn` does what a button says). A new panel gives `{nm, kind, al, led, scr, tabs}`.
- `98-dwg-sim-cctv.js` (since v362) — cameras at work: a picture from each camera's own place (`dcShot`, read back without waiting), recorder and screens, PTZ, plates, the barrier
- `99-dwg-sim-air.js` (since v363) — what the simulated systems share: `dsSys` (a system joins the walk once), smoke, heat and gas of the rooms, what one sees of them, tones, live panel screens
- `100-dwg-sim-fire.js` (since v363) — fire alarm panel, aspirating detector, gas release panel
- `101-dwg-sim-ids.js` (since v364) — burglar alarm, public address
- `102-dwg-sim-clim.js` (since v364) — cooling units, air of the floor tiles, water, gas and their detection, shut-off valves
- `103-dwg-sim-bms.js` (since v364) — environment monitoring, rack PDUs, building management system
- `104-dwg-sim-power.js` (since v365) — in the 3D walk: the generator with its control panel, the changeover switch, boards with every breaker, overload, short and leakage, sockets, motors, car chargers, the transformer
- `105-dwg-sim-light.js` (since v365) — in the 3D walk: every lamp with its own light, switches, two-way and dimmer, occupancy sensors, the lighting control panel, emergency lights with their tests
- `106-dwg-sim-solar.js` (since v365) — in the 3D walk: solar arrays by the sun and the sky, string and hybrid inverters, batteries, combiner boxes, isolators, the meter and the changeover
- `107-dwg-sim-signal.js` (since v365) — in the 3D walk: the fibre network with OLT, ONTs, power meter and OTDR, and the television network with headend, levels and pictures
- `108-dwg-sim-nurse.js` (since v365) — in the 3D walk: nurse call with its lamps over the doors, tones, station, presence and faults
- `109-dwg-sim-cars.js` (since v366) — cars on the roads, in the parking bays and through the gates of the 3D walk
- `110-dwg-sim-drive.js` (since v366) — the drive-thru of the 3D walk: loops and detectors, headsets, order screen, kitchen, timer
- `111-dwg-sim-earth.js` (since v366) — lightning protection and earthing in the 3D walk: strikes, arresters, counters, measuring earth pits
- `112-dwg-sim-grounds.js` (since v366) — manholes, fountains and pools in the 3D walk; keep it last: it answers when the drawings part has loaded
- `113-dwg-cabway.js` (since v367) — the way of a cable: in 3D along the walls and square to them, side by side where several share a way; the corner of a new cable; "Along the walls" in the panel of a cable
- `114-dwg-sim-zeta.js` (since v367) — the gas release panel as the Zeta Premier EX Pro: its lights, its 4 × 20 screen with the menu, timers, stages, abort, and its face in 3D
- `115-dwg-me.js` (since v368) — Drawings: the person who walks in 3D, a drawn figure with clothes one chooses (v368)
- `116-dwg-me-walk.js` (since v368) — Drawings: seeing that person in the walk, whole, from the waist up or from the front (v368)
- `117-dwg-cars.js` (since v369) — Vehicles: their shapes, and vehicles on the drawing with the circle they need to turn
- `118-dwg-traffic.js` (since v369) — Cars of every kind on the roads and in the bays, the placed ones that drive, barriers and gates on their way
- `119-dwg-drive.js` (since v369) — Driving a vehicle in the 3D walk: through barriers, gates, bays and the drive-thru
- `120-dwg-instance.js` (since v371) — things that repeat are kept once in the 3D view: `_dwInFind` finds them by what they are made of, `dwInLod` draws the near ones in full.
  A thing that moves by itself gets `userData.rig` or stays out while one walks.
- `121-dwg-frame.js` (since v371) — what a frame costs: sky light in nine numbers, cheaper shadow and fine shade, sharpness by the phone's speed. Another module adds to the
  shader through `DW_FX_ADD` (`{on(m), key(m), go(sh, m)}`), never by its own `onBeforeCompile`. What is done only at rest goes into `DW_FR_REST`.
- `122-dwg-surface.js` (since v371) — relief of the finishes (`DW_SF_REL`), clear coat, and `K.sub` for rounded shapes (`dwSubd`)
- `123-dwg-groom.js` (since v371) — grass blades round the eye (`dwGmLawn`, on groups with `userData.lawn`) and trimmed hedges
- `124-dwg-lux.js` (since v371) — `dwLgMap(d)` is the light of the drawing's lamps on the floor; plan, sheets, DXF, Excel and the night in 3D read the same map. `d.lux` = {on, ln, rm, pl}
- `125-dwg-light.js` (since v371) — the lamps at night from outside, beams and sun shafts, tone and brightness (`dwLt()`, on the device). `dwLtApply` runs after every `dvLight` of 93
- `126-dwg-spline.js` (since v371) — curves: an object keeps its points in `cv` and the drawn line in `pts`, so everything that reads `pts` needs no change. `dwSpSync` keeps the two together
  whatever moved the line. Areas of kind `gnd` have `gs` (surface), `kb` (kerb) and `gl` (grass); `dwSpOver(d)` says which lies in or on which
- `127-dwg-film3d.js` (since v371) — the film with motion blur, its MP4 and WebM writers, and `dwMvClock`, which lets the page's clock go by the film while the tour is filmed
- `128-dwg-model3d.js` (since v371) — the 3D files: `dwMxTris` answers what 37 writes, with `inst` for things kept once or turning on a hinge
- `129-dwg-figure.js` (since v372) — the lifelike person of the 3D walk: reads `models/figure.bin`, moves its face by what is chosen, grows hair and beard, bends it by the bones of 115
- `130-dwg-me-panel.js` (since v372) — the window "My character" with every choice, and the private code (`mpCode`, `mpRead`)
- `131-dwg-bodies.js` (since v372) — the bodies, faces, lamps, wheels, racks and lettering of the vehicles of 117
- `132-dwg-trayplace.js` (since v375) — where a tray, trunking or conduit is: `t.lv` is nothing (at the ceiling), `uf` (under the raised floor) or `wl` (on the wall). `dwTpPlace` puts it there, `dwTpAuto` finds the place
  of a new one. Its height is read with `dwTrayZ`, in words with `dwTrayAt` (33), never from `t.z` alone. A run that comes off another one takes its place and height (`dwTpJoin`, `dwTpLevel`).
- `133-dwg-cabwork.js` (since v375) — cables and conduits in 3D as they are fixed: `dwCkStart`, `dwCkTake` for each cable, `dwCkConduit`, `dwCkEnd`. `dwCkXs(d, shown)` gives the cables that go from this floor of a building to another, or come from one (71). `dwCkPath(S, id, floor)` is the way a cable has in the model that is shown (96). `userData.cw` of a material is the true radius; the shader draws it wider from far away,
  what goes into a file keeps the true size
- `134-dwg-fireloop.js` (since v375) — fire alarm loops: `dwFlPlan` lays them, `dwFlModel(d)` reads what is on the drawing, laid or drawn by hand, and everything else asks that: plan, schedule, Excel, quantities, checks.
  A cable of a loop has `fl` = {l, p, i, h}; `cd` = {m, w} is a conduit of its own, for a cable of any system
- `135-dwg-syscable.js` (since v375) — the cables and conduits of each system (`DW_SC`) and the cable of each kind of device (`DW_SC_KIND`). A run of conduit has `sys`
- `136-dwg-solid.js` (since v376) — what stops and what carries one in the 3D walk. Outlines are measured on the drawn shapes while the model is built, nothing is typed for a kind of thing. `slGround` reads what carries, `slFoot(S, x, y, z)` is the height of the foot at a point,
  `slHits` what stands nearer than a distance. `W.B` of 92 stays the walls alone; the rest is beside it in `W.sl`. A part that moves (a turnstile, a boom, a door) says itself when it is open
- `137-dwg-raised.js` (since v376) — raised floors: their types and figures (`DW_AF`), the way onto them (`dwAfWays`), what is counted, and the closed panels in 3D. The area keeps it in `z.af`. A figure that no data sheet states stays empty; `dwAfZ(d, x, y)` is the height of the floor under a point
- `138-dwg-hidden.js` (since v376) — what is seen of the installation and what lies in what. `lv` of a run or a cable: nothing (at the ceiling, over a false one), `vw` (under it, in view), `sl` (in the slab), `uf`, `wl`; `dn:"in"` comes down in the wall under plaster. `S.opt.hid`: 0 hidden, 1 shown for explaining,
  2 in its true place, for files. `dwHdWay` finds the runs a cable goes along, `dwHdLay` gives the cables as they lie in them. `d.iw` says how each system is installed, `nt` of a cable names the runs it was taken out of by hand
- `139-dwg-trench.js` (since v376) — cables in the ground. A trench is a run of `d.trays` with `t:"trench"`; `dwTnModel(d)` reads all of them once and everything else asks that: plan, section, sheets, Excel, quantities, checks, 3D. The figures of the rules stand in `DW_TN`, `DW_TN_SU` and `DW_TN_ST`, each with where it comes from.
  The picture of a section on the plan is a note with `tn`. What is typed: `w`, `dp` (depth to the bottom) or `cv` (cover), `sx` (surface cut wider), rule `own` (none is checked)
- `140-dwg-rforder.js` (since v377) — the way onto a raised floor by request, and what a raised floor needs. `z.af.wy` keeps the measures, handrails and material of each way (read with `dwAfWy`, 137), `z.af.ac` the accessories, `p.sit` of a device what it stands on.
  `dwAfOrder(z, d)` is the list; the window, the sheet `rfo`, the A4 PDF, Excel and the bill all count with it
- `141-dwg-slot.js` (since v377) — a slot sawn in the asphalt: a trench with `mk:"slot"`, with its own fit, section, quantities and checks (`dwTnSlot…`), which `139` asks for. Rules in `DW_TSL_ST`
- `142-dwg-rframp.js` (since v378) — a ramp for equipment onto a raised floor, alone or beside its steps: `dwAfPick(id, at, v)` is the choice ramp, steps or both at one door, `dwAfStart(id, key, v)` (v379) whether a ramp begins at its door or after a landing, `_rpStraight` the ramp alone behind the door, as flat as the room allows, `dwAfRampFind(z, d, o)` lays every other shape at every door and open edge and gives the best of each, `dwAfRampPlan` draws a place, `dwAfInWay` names what stands in its way; placing by hand, the names in 3D and the tap on them.
  The shapes are laid in `137` (`_afPath`): `z.af.mr` keeps the further ways, `z.af.wy` their measures with `to`, `tn`, `t1`, `tl`, `ou`; `q.sg` holds the parts of a way that is not simply straight, `p.af` of a ramp or stair of the plan leads it onto the floor.
- `143-dwg-dcsuite.js` (since v380) — a building with data centres and power rooms. `sp` is what one chose: `{src:[{id, nm, c}], rows:[{D, R:[room]}], cor, ext, wi, up …}`; `spRoom(kind, over)` a room with its defaults, `spNew(dc, pw)`, `spCount`, `spOrder` (a power room stands between data centres), `spStrips`/`spRects` where the rooms lie.
  `spFill` puts in racks, cooling, boards, UPS, batteries, trays, lights, gas and safety (`spFitDc`, `spFitPw`, `spGas`, `spSafe`), `spWire` the cables. What it makes carries `fo`, the id of its room. The battery `pw_batt` and `dwBtOf` are here too
- `144-dwg-dcplan.js` (since v380) — its window (the template `suite` of `68`), and "Fit out this room" for a room that is drawn already (`spRoomOpen`, `spFitRoom`; `spClear` takes out what was put in before)
- `145-dwg-feeds.js` (since v380) — the power sources of a drawing, `d.psrc = [{id, nm, c}]`, `p.src` on a board that nothing feeds. `dwPsOf(d, board)` the source of a board, `dwFeedRows(d)` every rack with its two feeds and what is wrong with them (`DW_FD_ST`), `dwPsLoads` what each source carries, also alone; window, sheet `feeds`, Excel, colours on the plan and in 3D
- `146-dwg-roomdata.js` (since v380) — the data of a room: `dwRoomData(d, r)` reads it from the drawing, `r.rd` keeps what is typed (`RD_F`); sheet `rdata`, Excel. `dwRmdVent` the air a battery room needs
- `147-dwg-modular.js` (since v380) — modular data centres, item `dc_mod`. `DM_M` holds the models with the figures of their makers and `src`, the document they come from: a new model needs one. `dmLay(it)` its rows, `dmSync(d)` keeps its racks, cooling units, UPS and batteries as things of the drawing (`mg` the module, `mr` the part)
- `148-dwg-dcreal.js` (since v380) — data centres in 3D: rear of racks with PDUs and cords, batteries, closed aisles, cables on the runs, sealed openings
- `149-dwg-facenet.js` (since v381) — finds a face in a photo, on the phone: runs the three networks of `models/face.bin` step by step in plain JavaScript. `fnFace(H, {w, h, d}, tick)` gives 478 marks or null, `fnPerson` which dots belong to the person. `tick` is waited for now and then so that the page stays awake
- `150-dwg-facefit.js` (since v381) — from marks to a head: `ffFit(F, mk, S, w0, tick)` finds for each photo how it was taken and for all together the shapes of the head (`face`, as `129` knows them) and a soft field on top of them (`V`, metres for each point of the head); `ffSide` takes the width of the skull and the ears from the outline
- `151-dwg-facetex.js` (since v381) — from photos to a skin: `ftMake` lays them on the picture of the head, takes the light of the room out, joins them, fills what no photo shows, and says where hair stands (`Dn`), what is known (`Kn`, `Kf`) and how the sides go on (`Df`); `ftEyes`, `ftHigh` the eyes and the height of the hair
- `152-dwg-figreal.js` (since v381) — the figure's light and shade: `FR_CP` seventeen bars that go with its bones and hold back light (`frBars` sets them, `DW_FX_ADD.fr` puts them in the shader), `frFloor` its shadow, `frNear` what lies close under a cloth; `frRest` the hands at rest; `_frArmPic`, `_frSlvPic` the pictures of arm and sleeve
- `153-dwg-facephoto.js` (since v381) — the page "My photos" of "My character", and the store of the face on this phone: IndexedDB `girek-face`, never in the drawing, the backup, the private code or the database. `fpWork` does the whole from photos to what is kept, `fpMine` opens it, `fpPack` and `fpUnpack` the file for another phone.
- `154-dwg-dcadd.js` (since v382) — the Data Center section of "Add": `_da` is what one chose, `daRack()` the fields of such a rack, `daBeside` its place at a row, `daWall` at a wall, `daPlan`/`daArea` rows in a marked space (the layout of 143). What it places are the same items as before
- `155-dwg-ceilings.js` (since v382) — the ceiling of a room: `r.cl` kind, `r.cm` [mm, mm] size of a tile, `r.cg` grid, `r.cs` underside of the slab, `r.cq` counted. `ceGrid` the tiles, `ceQty` what it takes, `ceChecks` the checks with their sources (`CE_V`), `p.sp` of a nozzle or detector its space. Tiles out for a test stand in `_ceT`, never in the drawing
- `156-dwg-heights.js` (since v382) — heights of rooms and buildings: `r.h` the ceiling, `r.hs` up to the slab, `d.bdg` names of buildings. `hgGroups(d)` the buildings of a drawing, `hgSetTop(d, r, H)` raises a room with its walls
- `157-dwg-sitegeo.js` (since v382) — the geometry of a plan from photos, without the page: `sgWall` measures a wall in a photo, `sgCorners` proposes its corners, `sgFit` puts rooms together, `sgDraw` makes walls, openings and rooms of them
- `158-dwg-sitephoto.js` (since v382) — its window. `d.svy = {v, t, te, H, ph:[photos], rm:[rooms], rot, mk}`; `mk` says what of the drawing was made from it, so that it can be drawn again. Photos are kept like other files of a drawing and go with it. Since v383 `svNameHTML` offers names to tap, `svSizeHTML` is the three fields width, length and height wherever a room is shown, `svType` leads to them; the window is drawn with `uiPatch`, and never under a finger (`uiHeld`) Since v384 `svWalls(r)` says of every wall of a room its photos (`ph`), what is on it (`op`), whether it was said to be plain (`pn`, kept in `r.pn`), and whether it is known in any of these ways (`kn`); `svStripHTML` shows them over the photos, `svUnkHTML` names in step 3 what nobody knows.
- `161-dwg-sitevideo.js` (since v382) — a video of the site: `sxLook`, `sxShift`, `sxTurn` follow the turn of the camera, `sxParts` the rooms, `sxBest` the pictures worth keeping. It lives in memory only.
- `162-dwg-pdflines.js` (since v385) — the lines of a PDF page as objects of a plan: `pdlPage` what the page draws (from the operators of pdf.js), `pdlKind` lines or a scan, `pdlTidy` puts together what a plotter took apart (in a worker), `_pdlScale` the scale and what says so, `pdlLayers`, `pdlModel` the model that `35` keeps, `pdlDxf` the same for a building out of several pages (`77`, `80`). All measures in it are millimetres on the paper, y upwards
- `163-dwg-scanlines.js` (since v385) — the lines in a picture of a plan: `sknRead` (in a worker) gives strokes, arcs, outlines of what is black, columns, and how far it is askew; `sknBg(R, f, at)` the same as a background that `78` reads walls from (`scan:1`)
- `164-dwg-pdfplan.js` (since v385) — the window "Import PDF" and the place of a plan under a drawing. `window._dwImp` is what is chosen, `dwPdPlace` where a page goes, `dwPdOwn` what a person added to the old plan, `dwPdFit` … `dwPdFitGo` a plan moved by taps (mode `pdfit`). `bg.pdf = {p, n, w, h, N, k, x, y}` the page: size in mm, scale, units of the drawing for a millimetre, lower left corner; `bg.px = {k, x, y}` a picture that lies under a drawing in its units; `bg.scan`, `bg.sk` (straightened by so many degrees). Since v388 what is chosen for a page is kept with it (`P.set`, `dwPdUse`), and `bg.pdf` also has `f` (which file), `dr` (width of its doors on the paper), `sg` (its longest lines)
- `166-dwg-pdfpages.js` (since v388) — the pages of a PDF: `dwPdPages` to choose by pictures and names, `dwPdList` what was chosen, `dwPdLook(no, 1)` a page seen closely and a length measured on it, `dwPdLike` whether two sheets show one plan and how much larger one is, `dwPdAll` each page a drawing of its own, `dwPdFloorLoad` the floors of a building straight from their pages (`80`), `dwPdCalDone` after a scale was set on the drawing. A plotted page has `pl` in its file (units of the drawing for a millimetre of the paper), and its objects `tc` (colour), `lw` (hundredths of a millimetre), `op`, `mu`, `tw`, `pf`: `39` draws them (`_dwPlTile`), `29` prints them (`dwPaintPl`). It is the last file and holds `_dwNetReady`
- `165-back.js` (since v386, loaded at start-up after `67-home.js`) — the phone's Back and the swipe from its edge. The only file that speaks to `history`: a window opens and closes, and
  Back is no concern of its own. `gbSteps` lists what is open now, the topmost first (`GB_WIN` windows by where they are drawn, `gb3d` inside the 3D view, `gbEd` inside the editor, `GB_FORM` forms opened from a list),
  `gbPlace` keeps the pages one came through (called by `renderTab`; `GB_VIEWS` are parts of a page chosen by its buttons), `gbStep` is one Back, `gbSync` keeps entries ready. **A new window goes into `GB_WIN`, a new form
  with a Cancel into `GB_FORM`, a new row of buttons into `GB_VIEWS`, and each of them as a case into `tests/tools/back-tour.js`**; the audit fails for one that is forgotten. A button in a window of a drawing that
  leads back to the list it came from has `data-gb`.
- `159-dwg-try3d.js` (since v382) — the simulation of 96 to 98 in the general view: `S.tv` stands in for the walk. `tvTry`, `tvList`, `tvAsk` (the next touch is a place)
- `160-dwg-calm3d.js` (since v382) — the camera goes softly where a finger says (`_cmFollow`, `_cmView`); `cmSky` the sky and the haze, `_cmCurve` how light becomes colour, `DW_FX_ADD.earth` the ground
- `models/figure.bin` (since v372) — the data of the figure, made by `tools/figure/bake.py` from MakeHuman's models (CC0 1.0). A new one needs a new `FIG_CACHE` in `sw.js`
- `models/face.bin` (since v381) — three networks of MediaPipe that find a face, its marks and the person in a photo (Google, Apache License 2.0, text in `models/LICENSE-face.txt`), and where the marks lie on the figure's head; made by `tools/figure/facenet.py`. Fetched only when somebody uses "My photos". A new one needs a new `FIG_CACHE` too
  and its test car. Its state is `S.sm.cc`; what happened is kept as positions (`hist`) and drawn again for playback.
  The last file of the part, whichever it is, holds `_dwNetReady` as its last function: move it on when a file is added after it.
- Copper categories (45, since v353): `DW_CB_CAT` says class, bandwidth and what an RJ45 jack makes of a category, `DW_CB_JC` the connectors GG45 ("g") and TERA ("t").
  A cable keeps its connector in `c.jc`; a category in a key or in `p.cat` may carry it: "7", "7g", "7t".
- Project code on money (since v354): an advance keeps `projectCode` / `projectCodes` as overtime and travel do (`recCodeOf`), a claim line `l.projectCode`.
  `exrTotals(r).codeRows` divides a claim by project and code. A code column prints only where a project has codes (`codeColWanted`, `exrCodesUsed`).
- What a client may read (since v356): `clientSyncPlan` in 01 asks only for its own lists, and `clientAccessSync` in 01 keeps
  `clientId` and `clientProjects` on the client's account, where the rules read them. A new list a client's screen needs goes
  into both `clientSyncPlan` and the rules. `tests/rules-test.mjs` checks the rules on the Firebase emulator (see its first lines).
- `firestore-rules-v73.rules` — optional (since v347): v72 with one rule changed, so that the list of the clients' live
  pages is for admins only (each page still opens by its own link). Publish it once the phones run v347; v72 is the rollback.

## After editing a module
1. `npm i --no-save terser@5` (once per machine)
2. `node build-min.js` — rebuilds `min/` from the readable files
3. Add the version's entry to `CHANGELOG.md` (the audit checks it is there).
4. `node audit-package.js` — must end with "Every automated check passed";
   then, where Playwright is installed, `node tests/browser-test.mjs`;
   it refuses a package whose `min/` no longer matches the readable files.
