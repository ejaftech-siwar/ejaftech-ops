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

## v299 — 2026-12-11
An imported AutoCAD drawing (DXF) can now be edited object by object, and goes
back to AutoCAD with its own layers and blocks. First of the five AutoCAD stages.

**What changed**
- **Every object kept:** a new reader (`35-dwg-cad.js`, runs in a Web Worker)
  keeps each LINE, LWPOLYLINE/POLYLINE (with arcs/bulges and width), CIRCLE, ARC,
  ELLIPSE, SPLINE, TEXT, MTEXT, POINT, SOLID/TRACE/3DFACE, LEADER, INSERT (with
  attributes and arrays), and each block's contents and base point, with its
  layer, colour (ACI and true colour), line type and text style. DIMENSION,
  HATCH, TABLE and other objects are kept as read and shown (a dimension as the
  block AutoCAD drew it).
- **Import:** the DXF import has a new tick, "Editable in CAD" (on by default).
  The objects are stored compressed in the same chunked file store as before.
  A drawing too big for this (over 20 MB compressed, or cut by the reader) falls
  back to the old outline import, and says so.
- **CAD tool bar:** a new "✎ CAD" button on the ELV and Build bars (and in the
  ⋯ menu) opens Select, Move, Copy, Rotate, Scale, Erase and Layers.
  Tap to pick, "Area" to drag a window (left→right inside, right→left touching),
  "All", Ctrl+A, Delete, Esc, Enter. Move/Copy/Rotate/Scale take a base point
  (snaps to the drawing's own points and walls) or typed X/Y, angle or factor.
  Double-tap a text to change its words. The panel changes layer, colour, text,
  height, angle and block attributes. Undo/redo work as for the rest.
- **AutoCAD layers:** show/hide, lock (seen, not pickable), colour, line type,
  rename, new layer, delete an empty layer, "Pick all" on a layer.
- **How edits are kept:** as a short list inside the drawing (`d.cad`: deleted,
  changed, added, layer changes), a few bytes per edit. When that list passes
  120 KB, Save folds it into a new copy of the file and Undo restarts from there;
  the old file is deleted once the save succeeds and no other drawing uses it.
  A background imported before v299 can be made editable once (outlines become
  polylines, texts stay texts; arcs and blocks are not recovered from those).
- **DXF export:** an editable background goes back object by object: lines,
  polylines with bulges, circles, arcs, texts with style/alignment/width factor,
  blocks with base point, attributes (ATTDEF/ATTRIB), arrays, points, solids, the
  layer table with colour, line type and lock, and the text styles. A hidden
  layer is left out, as before. Checked by reading the exported file back.
- **Fix:** background texts of an older (outline) background were written to the
  DXF at 72% of their height; they now keep their height.

**Files touched**
- New `35-dwg-cad.js`. `27-drawings.js` (import tick, loading), `28-dwg-editor.js`
  (CAD bar, pointer, panel, save, menu, layers), `29-dwg-export.js` (styles, block
  base points and flags, layer lock flag, editable background, text height fix),
  `31-dwg-build.js` (CAD button on the Build bar), `app.css` (v299 section),
  `index.html`, `sw.js`, `build-min.js`, `audit-package.js` (module list, 10g),
  `README.md`, `12-exports.js` (version), `min/` (rebuilt).

**Known limits (what this stage did not reach)**
- Dimensions, hatches and tables can be erased, re-layered and re-coloured, but
  not moved or edited yet (a hint says so); hatches are not drawn on screen and
  are not written to the DXF. Real dimension, hatch and block objects are v301.
- Trim, Extend, Offset, Mirror, Array, Fillet and typed-length drawing are v300.
- The export is DXF R12, which every CAD program opens, so: ellipses, splines and
  leaders go back as polylines; multiline text as one TEXT per line (formatting
  dropped); true colour as the nearest AutoCAD colour; a dimension as an INSERT
  of the block AutoCAD drew (its `*D` name becomes `_D…`); layer and block names
  keep only A–Z, 0–9, `_ - $` (e.g. "Défaut" becomes "D_FAUT"), up to 31 letters.
- Hide is per device (as before) and decides what the export includes.
- Big files: drawing on the phone is not yet tuned for very large drawings; that
  is v302. Reading DWG is v303 and needs William's yes on the package first.
- Tested with hand-written DXF files covering each object kind (49 checks in the
  test scenario) and the app's own checks; not yet on William's real drawings
  or on a phone.
- Includes v296, v297 and v298, which are not on `main` yet. Upload this package
  in place of those.

---

## v298 — 2026-12-11
This Device now appears once, as its own Settings tab.

**What changed**
- **Duplicate removed:** Settings → Technical Classifications no longer has a
  "This Device" pill. The same panel (app update, palette, dark mode, glare,
  notifications, offline readiness) stays in its own Settings tab, This Device,
  which every staff role already has (IT, employee, HR, support, admin, owner).
  The client portal never had either.
- **Old choice handled:** a phone that last opened the pill opens Work Types.
- **Audit:** new section 10f checks that the pill stays gone, the tab still shows
  the panel and every staff role keeps the tab.

**Files touched**
- `07-instructions.js` (pill, its branch and comments), `audit-package.js` (10f),
  `sw.js` and `12-exports.js` (version), `min/` (rebuilt).

**Known limits**
- Includes v296 and v297, which are not on `main` yet. Upload this package
  instead of those two.

## v297 — 2026-12-11
Real-size equipment in Drawings (2D, BOQ, DXF, 3D), and a review of the AutoCAD round trip.

**What changed**
- **New module `34-dwg-models.js`** (loads after `33-dwg-mep.js`; added to
  `index.html`, `sw.js`, `build-min.js`, `audit-package.js`, README).
- **Size catalogue `DW_MODEL`** with typical sizes and weights:
  - generators by kVA, 20 to 2000 kVA (canopy; 2000 kVA is a 40 ft container);
  - oil transformers, 250 to 1600 kVA;
  - UPS, 10 to 400 kVA;
  - MDB (1 to 5 sections of 800 mm), SMDB, MCC, ATS (floor or wall);
  - DB (12/24/36-way wall boxes or a 48-way floor board);
  - floor PDU and STS cabinets;
  - in-row and perimeter cooling;
  - gas suppression cylinders;
  - tripod turnstile, speed gate, full-height turnstile;
  - barriers with 3 to 6 m booms.

  A generator, transformer or UPS takes its size from its kVA rating (cooling
  from its kW) unless one is picked. Each item can also be set to a custom size
  or to "Symbol only".
  - Fields: `p.sz` (option id, "" = auto, "c" = custom, "sym" = symbol only),
    `p.mw / p.md / p.mh` (mm), `p.kg`, `p.noclr`.
- **Plan (2D).** On a scaled drawing, sized equipment is drawn at its true
  footprint:
  - the heavy edge is its front;
  - the tag and size go inside when they fit;
  - the maintenance clearance is a dashed outline, e.g. a generator has 1.5 m
    in front and 1 m behind and at the sides, and a board has 1 m in front.
    Each item can hide its clearance.
  - Wall items (DB, wall ATS), unscaled drawings, the legend and icons keep the
    symbol.
  - Hit test, selection ring and rotate handle use the footprint. New
    `dwFoot(it,d)` in `27-drawings.js` covers racks and sized equipment.
- **Properties.** A new "Size and weight" section has the size picker, custom
  L/W/H/kg fields, the clearance toggle, and a note that sizes are typical and
  the maker's data sheet decides.
- **BOQ and Excel.**
  - BOQ rows carry the size and weight, e.g. "Generator, 180 kVA — L 3,800 ×
    W 1,300 × H 2,000 mm, about 3,200 kg".
  - The device schedule gains "Size (mm)" and "Weight (kg)" columns. They are
    dropped when empty.
- **DXF.** Sized equipment is written at its footprint, not as a symbol block.
  The clearance goes on its own layer (`<layer>-CLR`, linetype `GRK_CLEARANCE`).
- **3D.** Models are drawn in code from shared geometries and materials:
  - generator: canopy, doors, louvres, silencer, stack;
  - transformer: fins, conservator, bushings;
  - UPS and board sections: doors, meters, lamps, display;
  - cooling: in-row and perimeter;
  - gas cylinder, turnstiles (three kinds), and a barrier with a striped boom;
  - rack: glass door, equipment from its elevation, A/B PDUs;
  - cameras: bullet and ANPR on brackets, dome, PTZ on an arm, fisheye;
  - readers, exit buttons, break glass, keypads, call points, maglocks and door
    contacts, including those of door sets.
- **AutoCAD round trip (review).**
  - What already worked: DXF import (ASCII, every version) as a background,
    with layers, texts, blocks (exploded), arcs, splines and dimensions; hatches are
    left out. You can hide layers, snap to the background, draw over it, and
    export PDF, picture or DXF.
  - Changed:
    - DXF export now offers "The whole drawing" by default when the background
      is a DXF. This keeps the original layer names (no `BG-` prefix) and
      coordinates, and leaves out background layers hidden in the editor. NCS
      renaming no longer touches background layers.
    - "Only what you added" is the old overlay export.
    - The notes now say how to get a DWG (Save As in AutoCAD), and the DWG
      import sheet names the free ODA File Converter.
- **Audit section 10e** checks:
  - footprint size and clearance;
  - symbols kept for wall items, unscaled drawings and the legend;
  - BOQ size, DXF layer and 3D builders present.

  Markers were added for both features.

**Files touched**
- `34-dwg-models.js` (new)
- `27-drawings.js`, `28-dwg-editor.js`, `29-dwg-export.js`, `32-dwg-threed.js`
- `index.html`, `sw.js`, `build-min.js`, `audit-package.js`, `12-exports.js`
- `README.md`, `CHANGELOG.md`, `min/`

**Known limits**
- Sizes are typical figures for planning, not any maker's data.
- DWG cannot be read or written in the app (closed format, no offline
  converter). Save as DXF in AutoCAD, or use the free ODA File Converter on a
  computer, then save the exported DXF back as DWG in AutoCAD.
- After import, the DXF is a locked background: its lines cannot be moved or
  deleted one by one, only hidden by layer. Blocks and dimensions come back as
  plain lines and texts; hatches are not carried; binary DXF is not read.
- 3D models were checked with a stub of three.js, not in a browser. Their look
  on a phone needs a real device.
- Clearance overlaps with walls or other equipment are not flagged yet.

---

## v296 — 2026-12-11
Fixes a new drawing showing twice.

**What changed**
- **One new drawing, one card.** Creating a drawing showed it twice in the
  Drawings list (two identical cards, same time). Firestore shows a write to
  this device before `fbSave()` returns, so the live listener had already put
  the new drawing in `state.drawings`, and `dwNewCreate` pushed it in again.
  The copy stayed until the next change to any drawing. Only one record was
  saved; the second card was in the list on the phone only.
  - New `dwStatePut(col, rec)` puts a saved record in its list by id. Used by
    New drawing, Duplicate drawing, and "Create devices in Assets" (devices had
    the same slip).
  - Create can no longer run twice from a double tap while the first save is
    out (`window._dwCreating`; the button is disabled meanwhile).
  - Same slip fixed in renaming an employee's entry permissions
    (`09-tasks-requests.js`).
- **Audit section 10d**: no saved record is pushed into a live-synced list
  (49 lists read from `SYNC_SUBS`), Create tapped twice saves once, and a record
  the listener already shows is not added again. These fail on v295.

**Files touched**
`27-drawings.js`, `28-dwg-editor.js`, `09-tasks-requests.js`, `audit-package.js`,
`sw.js`, `12-exports.js` (version), `CHANGELOG.md`, all of `min/` (rebuilt).

**Known limits**
- A drawing that was really saved twice before v296 (a double tap) stays as
  two records; delete one from its ⋯ menu. A card shown twice only on the
  phone is gone after the app reloads.
- Not tried on a phone in this version.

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
