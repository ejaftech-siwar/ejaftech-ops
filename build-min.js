#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════
   GIRÊK MINIFIED BUILD  (v284, light update v341)
   Run from inside the package folder:   node build-min.js
   Needs terser once:                    npm i --no-save terser@5

   v341: a module whose source did not change since its min file was made keeps
   that file, byte for byte (its banner names the build that made it), so the
   phones do not download it again. Then the fingerprint and size of every file
   the app keeps offline are written into sw.js (FILES): run this script LAST,
   after any change to index.html, the styles, sdk/, fonts/ or icons/ too.
   node build-min.js --all  makes every min file again (after a change here).

   The modules are written to be read: long comments explain why each
   decision was made. That text is for the people who maintain the app, not
   for the phones that run it, so index.html loads min/NN-name.js — the same
   code with comments and spacing removed and local names shortened.

   THE READABLE FILES STAY THE SOURCE OF TRUTH. Edit 01-core.js, never
   min/01-core.js; then run this script. Each min file starts with a hash of
   the source it came from, and audit-package.js refuses a package whose min
   files no longer match their sources, so a forgotten rebuild cannot ship.

   What is NOT changed: every global name (functions, top-level let/const) is
   kept exactly, because onclick="..." strings and the other modules call them
   by name; function names are kept for readable error reports; firebase-init.js
   stays as it is (an ES module whose imports are relative to its own folder).
   ═══════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

let terser;
try { terser = require("terser"); }
catch (e) { console.error("terser is not installed — run:  npm i --no-save terser@5"); process.exit(1); }

const MODULES = ["01-core.js","02-report-engine.js","03-dashboard-logs.js","04-reports.js",
 "05-assets.js","06-database.js","07-instructions.js","08-clients.js","09-tasks-requests.js",
 "10-integrations.js","11-settings.js","12-exports.js","13-fieldops.js","14-finance.js",
 "15-invoicing.js","16-advances.js","17-risks.js","18-performance.js","19-vehicles.js",
 "20-refguide.js","21-rte.js","22-pmx.js","23-recs.js","24-board.js","25-screen-reports.js","26-evaluations.js",
 "27-drawings.js","61-plus.js","66-places.js","95-project-names.js","67-home.js","165-back.js","28-dwg-editor.js","29-dwg-export.js","30-dwg-arch.js","31-dwg-build.js","32-dwg-threed.js","33-dwg-mep.js","34-dwg-models.js","35-dwg-cad.js","36-dwg-cad-tools.js","37-dwg-3d-export.js","38-dwg-cad-objects.js","39-dwg-cad-speed.js","40-dwg-dwgread.js","41-dwg-racks-elv.js","42-dwg-enclosures.js","43-dwg-poles.js","45-dwg-cabling.js","46-dwg-fm200.js","47-dwg-routes.js","50-dwg-gaspipe.js","51-dwg-3dplus.js","52-dwg-calc.js","53-dwg-halls.js","54-dwg-solar.js","55-dwg-drivethru.js","56-dwg-envmon.js","57-dwg-site.js","58-dwg-design.js","59-dwg-rack3d.js","60-dwg-tools.js","62-dwg-eye.js","63-dwg-onsite.js","64-dwg-whatif.js","65-dwg-replay.js","72-dwg-real.js","73-dwg-real-fx.js","74-dwg-real-dev.js","75-dwg-road.js","76-dwg-resize.js","77-dwg-bigfile.js","78-dwg-wallscan.js","79-dwg-cad-more.js","80-dwg-sheets.js","81-dwg-cad-devices.js","83-dwg-cad-floors.js","68-dwg-templates.js","69-dwg-building.js","70-dwg-stack.js","71-dwg-stack-out.js","84-dwg-outlets.js","85-dwg-traysteel.js","86-dwg-cords.js","87-dwg-sizes.js","88-dwg-onwall.js","89-dwg-live.js","90-dwg-field.js","91-dwg-revs.js","92-dwg-walk.js","93-dwg-view3.js","94-dwg-show3.js","96-dwg-sim.js","97-dwg-sim-panel.js","98-dwg-sim-cctv.js","99-dwg-sim-air.js","100-dwg-sim-fire.js","101-dwg-sim-ids.js","102-dwg-sim-clim.js","103-dwg-sim-bms.js","104-dwg-sim-power.js","105-dwg-sim-light.js","106-dwg-sim-solar.js","107-dwg-sim-signal.js","108-dwg-sim-nurse.js","109-dwg-sim-cars.js","110-dwg-sim-drive.js","111-dwg-sim-earth.js","112-dwg-sim-grounds.js","113-dwg-cabway.js","114-dwg-sim-zeta.js","115-dwg-me.js","116-dwg-me-walk.js","117-dwg-cars.js","118-dwg-traffic.js","119-dwg-drive.js","120-dwg-instance.js","121-dwg-frame.js","122-dwg-surface.js","123-dwg-groom.js","124-dwg-lux.js","125-dwg-light.js","126-dwg-spline.js","127-dwg-film3d.js","128-dwg-model3d.js","129-dwg-figure.js","130-dwg-me-panel.js","131-dwg-bodies.js","132-dwg-trayplace.js","133-dwg-cabwork.js","134-dwg-fireloop.js","135-dwg-syscable.js","136-dwg-solid.js","137-dwg-raised.js","138-dwg-hidden.js","139-dwg-trench.js","140-dwg-rforder.js","141-dwg-slot.js","142-dwg-rframp.js","143-dwg-dcsuite.js","144-dwg-dcplan.js","145-dwg-feeds.js","146-dwg-roomdata.js","147-dwg-modular.js","148-dwg-dcreal.js","149-dwg-facenet.js","150-dwg-facefit.js","151-dwg-facetex.js","152-dwg-figreal.js","153-dwg-facephoto.js","154-dwg-dcadd.js","155-dwg-ceilings.js","156-dwg-heights.js","157-dwg-sitegeo.js","158-dwg-sitephoto.js","159-dwg-try3d.js","160-dwg-calm3d.js","161-dwg-sitevideo.js","162-dwg-pdflines.js","163-dwg-scanlines.js","164-dwg-pdfplan.js","166-dwg-pdfpages.js","44-exports-gen.js","48-qhse.js","49-qhse-pack.js"];

const srcHash = (src) => crypto.createHash("sha256").update(src, "utf8").digest("hex").slice(0, 16);
const ALL = process.argv.includes("--all");
const VERSION = (/const APP_BUILD = "(v\d+)"/.exec(fs.readFileSync("12-exports.js", "utf8")) || [])[1] || "v?";

(async () => {
  fs.mkdirSync("min", { recursive: true });
  // Nothing stale may linger: a module that was renamed or removed must not
  // keep a minified twin that some old index.html could still load.
  fs.readdirSync("min").filter(f => f.endsWith(".js") && !MODULES.includes(f))
    .forEach(f => { fs.unlinkSync(path.join("min", f)); console.log(`  removed stale min/${f}`); });

  let inBytes = 0, outBytes = 0, made = 0, kept = 0;
  for (const f of MODULES) {
    const src = fs.readFileSync(f, "utf8"), twin = path.join("min", f);
    if (!ALL && fs.existsSync(twin)) {
      const now = fs.readFileSync(twin, "utf8"), b = /^\/\*! Gir\u00eak v\d+ \u00b7 (\S+) \u00b7 src sha256:([0-9a-f]{16}) /.exec(now);
      if (b && b[1] === f && b[2] === srcHash(src) && now.length > src.length / 20) {
        kept++; inBytes += Buffer.byteLength(src, "utf8"); outBytes += Buffer.byteLength(now, "utf8"); continue;
      }
    }
    made++;
    const r = await terser.minify({ [f]: src }, {
      ecma: 2020,
      module: false,
      toplevel: false,                  // globals keep their names
      compress: { passes: 1, keep_fnames: true, keep_fargs: true },
      mangle: { keep_fnames: true },
      format: {
        comments: false,
        preamble: `/*! Girêk ${VERSION} · ${f} · src sha256:${srcHash(src)} · built by build-min.js from ../${f} — edit that file, then rebuild */`,
      },
    });
    if (!r || typeof r.code !== "string" || !r.code.length) throw new Error(`terser returned nothing for ${f}`);
    const out = r.code + "\n";
    fs.writeFileSync(path.join("min", f), out, "utf8");
    inBytes += Buffer.byteLength(src, "utf8"); outBytes += Buffer.byteLength(out, "utf8");
    console.log(`  ${f.padEnd(24)} ${(Buffer.byteLength(src) / 1024).toFixed(0).padStart(5)} KB → ${(Buffer.byteLength(out) / 1024).toFixed(0).padStart(5)} KB`);
  }
  // ── sw.js: the fingerprints of the files the app keeps offline (v341) ──
  let sw = fs.readFileSync("sw.js", "utf8");
  const shell = (sw.match(/const SHELL = \[[\s\S]*?\n\];/) || [""])[0];
  const own = [...shell.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]).filter((x, i, a) => a.indexOf(x) === i);
  // v354: a repository filled by hand holds the DWG reader in Vendor/ (as sw.js and the audit know); the build stopped there.
  const at = f => !f.startsWith("vendor/libredwg/") ? f
    : ["vendor/libredwg/", "Vendor/libredwg/", "vendor/", "Vendor/"].map(d => d + f.split("/").pop()).find(q => fs.existsSync(q) && fs.statSync(q).isFile()) || f;
  const gone = own.filter(f => !fs.existsSync(at(f)));
  if (gone.length) throw new Error("sw.js lists files that are not here: " + gone.join(", "));
  const rows = own.map(f => { const b = fs.readFileSync(at(f)); return `  "${f}":["${crypto.createHash("sha256").update(b).digest("hex").slice(0, 32)}",${b.length}]`; });
  const next = sw.replace(/\/\*files\*\/[\s\S]*?\/\*end files\*\//, () => `/*files*/{\n${rows.join(",\n")}\n}/*end files*/`);
  if (!/\/\*files\*\//.test(next)) throw new Error("the FILES block is missing in sw.js");
  if (next !== sw) fs.writeFileSync("sw.js", next, "utf8");
  console.log(`\n  sw.js: ${own.length} fingerprints ${next !== sw ? "written" : "already right"}`);
  console.log(`  ${made} module(s) made, ${kept} unchanged`);
  console.log(`\n  ${MODULES.length} modules: ${(inBytes / 1024).toFixed(0)} KB → ${(outBytes / 1024).toFixed(0)} KB (${Math.round(100 - outBytes * 100 / inBytes)}% smaller)`);
})().catch(e => { console.error("BUILD FAILED:", e && e.message || e); process.exit(1); });
