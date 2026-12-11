# ejaftech-ops
EjafTech Operation Department Track

Girêk — the EJAF Technology field-operations app (installable web app).

## What is in this folder
- `01-core.js` … `33-dwg-mep.js` — the readable source of every screen and report
  (27–29: ELV drawings — core and import, the editor, and the exports;
  30–32: the building — walls, doors, windows, rooms, dimensions and grid
  (30 geometry, 31 the Build tools), and the 3D view (32), since v293;
  33: MEP — power and lighting boards with load schedules, cable containment,
  data centre power and cooling, single-line and riser diagrams, since v294).
- `CHANGELOG.md` — what each version changed, the files it touched and its known limits
  (since v295). Read its top entry before changing anything; add yours with every version.
- `min/` — the same 33 modules minified. **This is what `index.html` loads** (since v284).
  The 3D view loads three.js (r149) from jsDelivr only when it is first opened.
- `fonts/` — the app's three typefaces (Inter, IBM Plex Sans Arabic, DM Serif Display;
  SIL Open Font License 1.1), precached by `sw.js` so the app looks right offline.
- `sw.js` — the service worker (offline launch, updates).
- `firestore-rules-v69.rules` — the security rules this version expects
  (paste into Firebase console › Firestore › Rules; v68 stays valid as a rollback,
  except that drawings then cannot be read or saved).

## After editing a module
1. `npm i --no-save terser@5` (once per machine)
2. `node build-min.js` — rebuilds `min/` from the readable files
3. Add the version's entry to `CHANGELOG.md` (the audit checks it is there).
4. `node audit-package.js` — must end with "Every automated check passed";
   it refuses a package whose `min/` no longer matches the readable files.
