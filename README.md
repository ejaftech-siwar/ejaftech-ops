# ejaftech-ops
EjafTech Operation Department Track

Girêk — the EJAF Technology field-operations app (installable web app).

## What is in this folder
- `01-core.js` … `26-evaluations.js` — the readable source of every screen and report.
- `min/` — the same 26 modules minified. **This is what `index.html` loads** (since v284).
- `fonts/` — the app's three typefaces (Inter, IBM Plex Sans Arabic, DM Serif Display;
  SIL Open Font License 1.1), precached by `sw.js` so the app looks right offline.
- `sw.js` — the service worker (offline launch, updates).
- `firestore-rules-v68.rules` — the security rules this version expects
  (paste into Firebase console › Firestore › Rules; v67 stays valid as a rollback,
  except that performance evaluations then cannot be read or saved).

## After editing a module
1. `npm i --no-save terser@5` (once per machine)
2. `node build-min.js` — rebuilds `min/` from the readable files
3. `node audit-package.js` — must end with "Every automated check passed";
   it refuses a package whose `min/` no longer matches the readable files.
