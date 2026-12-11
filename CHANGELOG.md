# Girêk — release notes

Newest first. One entry per version.

## Keeping several Claude chats in step
More than one Claude chat may work on this repository. The chats cannot see each
other, so this file and the repository itself are how they stay in step.

1. Before any work, read the newest commit on `main` and the top entry of this
   file. Build the next version on top of what is on `main`, never on a copy
   kept from an earlier chat.
2. Only one chat changes the code at a time. The next version number is the one
   after the top entry here, whichever chat builds it.
3. Every version adds its entry here in the same package: what changed, the files
   it touched, and anything known to be unfinished or unchecked.
   `node audit-package.js` fails when the current version has no entry.
4. A review that finds a problem in the version on `main` writes it down under
   that version's "Known limits" (or in the next version's entry when it is fixed).

---

## v295 — 2026-12-11
Fixes two problems found in v294 after it went live.

**What changed**
- **No empty MEP sheets in the PDF.** v294 added the Riser diagram and the Data
  centre schedule to the PDF of any drawing that had a rack, so a camera drawing
  with one NVR rack printed two pages with nothing useful on them (one only
  saying "No cooling units on the drawing").
  - The Data centre schedule now prints only when the drawing has a data-centre
    design: cooling units, a data-centre UPS, a raised floor, hot or cold
    aisles, or a rack given a design kW or PDU ratings. Generators and
    transformers alone still list in it (UPS, generators and transformers),
    without the rack and cooling sections.
  - The "No cooling units" check runs only in a data-centre design.
  - The Riser diagram prints when the project has power boards (any floor), or
    racks on more than one floor. A column nothing fills (Power, or IT/ELV) is
    left out of the sheet.
  - The same rule holds for the export panel's ticks, the editor menu and the
    Excel "Data centre" sheet.
- **Tool names are never cut** ("Meas…" in the ELV bar after Tray was added,
  "Wind…" in the Build bar since v293), on a 360 px phone with large text.
  `dwTbFit()` runs after every fill of the tool bar and on resize: all names
  step down together (to 78% at most); if a name still does not fit, the
  buttons take the width their names need and the bar scrolls sideways
  (`.dw-tools.fit-scroll`).
- **Audit section 10c** (`audit-package.js`): checks that the tool bar is refitted
  wherever it is filled and on resize, that the scroll fallback exists, and that
  an ELV drawing with only an NVR rack prints no MEP sheet while a drawing with
  cooling or a DB still gets its sheets. It also prints a width estimate of the
  names at 360 px (normal and large text). The same checks fail on v294.
- **This file**, and an audit check that the current version has an entry here.

**Files touched**
`33-dwg-mep.js`, `28-dwg-editor.js`, `app.css`, `audit-package.js`, `sw.js`,
`12-exports.js` (version), `README.md`, `CHANGELOG.md` (new), and all of `min/`
(rebuilt).

**Known limits**
- The tool-name check estimates text widths from a table; it is not a browser.
  The fix itself measures the real widths on the phone.
- Not looked at on a real phone in this version: the shrunken names and the
  scrolling bar.

## v294 — 2026-12-11
MEP in the drawings: power and lighting, containment, data centre, and the
single-line and riser sheets.

**What changed**
- **Power and lighting (system "pwr"/"lit")**: boards (MDB, SMDB, DB, MCC, ATS,
  generator, transformer, data-centre UPS, PDU, STS), sockets, isolators, fan coils,
  motors, EV chargers, lights and switches. Each device is fed from a board circuit; a board gets a
  load schedule with circuit numbers, L1/L2/L3 balance, demand, current and an
  indicative breaker and cable. "Number circuits" fills the circuits automatically.
- **Containment**: a Tray tool for cable tray, ladder, trunking, conduit and
  basket, with sizes, level, service and a divider; fill % from the cables put
  in it (and an auto-find that puts each cable in the containment it follows);
  fittings and lengths in the BOQ; trays in the 3D view.
- **Data centre**: raised floor (tile size, floor height, tile, cut-tile and
  pedestal counts), hot and cold aisles with containment, rack design kW and
  PDU A/B with checks, cooling kW with N / N+1, UPS loading.
- **New systems**: MATV / IPTV, nurse call, BMS, leak detection, earthing and
  lightning protection.
- **Sheets** (PDF, and one at a time from the editor): load schedules,
  single-line diagram, riser diagram, containment schedule, data centre schedule.
- **DXF**: an option for AIA / NCS layer names (E-POWR-PANL, E-CABL-TRAY,
  T-EQPM-AISL-HOT …). **Excel**: six MEP sheets; the Devices sheet gains
  "Board / circuit" and "Load (W)". **BOQ**: breakers, tray and fittings, raised floor.

**Files touched**
`33-dwg-mep.js` (new), `27-drawings.js`, `28-dwg-editor.js`, `29-dwg-export.js`,
`32-dwg-threed.js`, `app.css`, `index.html`, `sw.js`, `12-exports.js`,
`audit-package.js`, `build-min.js`, `README.md`, all of `min/`.
Firestore rules unchanged (v69); a drawing's trays are saved inside the drawing.

**Known limits**
- Breaker and cable sizes are indicative, not a design calculation.
- The NCS layer names were not checked against the official NCS list.
- The sheets were not looked at on a screen or on paper when v294 was built.
- Found after release, fixed in v295: two empty MEP pages in the PDF of an ELV
  drawing with a rack; "Measure" cut to "Meas…" in the tool bar on a 360 px phone
  with large text.
