/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v348 · THE DAILY LOG'S PHOTOS IN ITS PDF, WHEN ASKED FOR
   audit-package.js runs this file, after tests/checks-v348-captions.cjs.
   Each check here fails before the change and passes after it.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v348)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
// entries, and the export run with its document, its number and its photos stood in for
const V = `const P = (n, c, o) => ({data:"data:image/jpeg;base64,AAAA" + n, sizeKB:1, caption:c || "", ...(o || {})}),
  E = (no, ph, o) => ({id:"e" + no, entryNo:no, employee:"A", project:"P1", area:"G", site:"S", dept:"", date:"2026-12-20", duration:8, resolutionText:"done and tested", resolutionImages:ph, ...(o || {})}),
  X = async (rows, on, o) => { const q = o || {}, k = {f:apprFilter, r:applyReportFilters, v:visibleRows, c:canSeeReports, d:docOpen, x:docClose, p:openReportPDF, u:phFull, t:phThumb, w:window._dlPdfPhotos, s:toast, n:dailyEntryNo}, R = {body:null, full:0, said:[], closed:0};
    try{ apprFilter = a => a; applyReportFilters = () => rows; visibleRows = a => a; canSeeReports = () => true; dailyEntryNo = ""; toast = m => { R.said.push(m); };
      docOpen = () => { const v = {st:{querySelector:() => null}}; _dv = v; return v; }; docClose = () => { _dv = null; R.closed++; }; openReportPDF = async (t, p, b) => { R.body = b; };
      phFull = async p => { R.full++; if(q.full) return q.full(p); return p.data + "FULL"; }; phThumb = async d => d; window._dlPdfPhotos = on; await exportDailyPDF(); return R;
    } finally { apprFilter = k.f; applyReportFilters = k.r; visibleRows = k.v; canSeeReports = k.c; docOpen = k.d; docClose = k.x; openReportPDF = k.p; phFull = k.u; phThumb = k.t; window._dlPdfPhotos = k.w; toast = k.s; dailyEntryNo = k.n; _dv = null; } };`;
head("v348 · DAILY LOG: PHOTOS IN THE PDF, WHEN ASKED FOR");
await T("the Daily Log report asks beside its button whether to print the photos, and starts at no", `${V}
  const k = {d:state.daily, f:applyReportFilters, c:canSeeReports, v:visibleRows, a:apprFilter, w:window._dlPdfPhotos}; try{ canSeeReports = () => true; visibleRows = a => a; apprFilter = a => a; applyReportFilters = () => [E(1, [P(1, "x"), P(2)]), E(2, [])];
    const a = renderDailyLogReport(); window._dlPdfPhotos = true; const b = renderDailyLogReport(), box = h => (/<input[^>]*id="dlPdfPh"[^>]*>/.exec(h) || [""])[0];
    return k.w === false && /dlPdfPhotosSet\\(this\\.checked\\)/.test(box(a)) && !/ checked/.test(box(a).replace(/onchange="[^"]*"/, "")) && / checked/.test(box(b).replace(/onchange="[^"]*"/, "")) && a.includes("2 photos in 1 entry, at the end of the PDF.") || box(a) + box(b);
  } finally { canSeeReports = k.c; visibleRows = k.v; apprFilter = k.a; applyReportFilters = k.f; window._dlPdfPhotos = k.w; }`);
await T("without the tick the PDF is the list it was, and no photo is read; with it the photos and comments follow the list", `${V}
  return (async () => { const rows = [E(1, [P(1, "first comment", {pid:"p1"}), P(2)])], a = await X(rows, false), b = await X(rows, true);
    return !/phx/.test(a.body) && a.full === 0 && (b.body.match(/class="phx"/g) || []).length === 2 && b.body.includes("first comment") && b.body.indexOf("GRAND TOTAL") < b.body.indexOf("Photos and Comments (2)") && b.full === 1 && b.body.includes("AAAA1FULL") || JSON.stringify([a.full, b.full, b.said]); })();`);
await T("every project and code of a day prints its own photos under its own entry, and a team's shared photos print once", `${V}
  const g = dlPhotoGroups([E(1, [P(1, "a", {pid:"x"})]), E(2, [P(1, "a", {pid:"x"})], {employee:"B"}), E(3, [P(3)], {projectCode:"C1"}), E(4, [P(3)], {projectCode:"C2"}), E(5, []), E(6, [P(1, "other words", {pid:"x"})])]), h = dlPhotosHTML(g);
  return g.map(x => x.rows.map(r => r.entryNo).join("+")).join() === "1+2,3,4,6" && /#001, #002/.test(h) && h.includes("Code C1") && h.includes("Code C2") || h;`);
await T("many entries: over 60 photos nothing is downloaded, over 600 it stops with the reason and takes no number", `${V}
  return (async () => { const L = n => Array.from({length:n}, (_, i) => E(i + 1, [P("n" + i, "", {pid:"q" + i})])), a = await X(L(61), true), b = await X(L(601), true), c = await X(L(60), true);
    return a.full === 0 && (a.body.match(/class="phx"/g) || []).length === 61 && c.full === 60 && b.body === null && /601 photos are too many/.test(b.said.join()) || JSON.stringify([a.full, c.full, b.body === null, b.said]); })();`);
await T("with no signal the small copies are printed, it says so, and it stops asking after a few", `${V}
  return (async () => { const r = await X(Array.from({length:30}, (_, i) => E(i + 1, [P("n" + i, "", {pid:"q" + i})])), true, {full:async () => { throw new Error("off"); }});
    return (r.body.match(/class="phx"/g) || []).length === 30 && r.full <= 6 && /30 photos are printed from the small copy/.test(r.said.join()) || JSON.stringify([r.full, r.said]); })();`);
await T("closing the document while the photos are read ends it: nothing is made and no number is taken", `${V}
  return (async () => { const r = await X([E(1, [P(1, "", {pid:"p1"})])], true, {full:async p => { docClose(); return p.data; }}); return r.body === null && r.closed === 1 || JSON.stringify(r); })();`);
await T("three photos of an entry keep one row, with their entry's heading in the same block", `${V}
  const h = dlPhotosHTML(dlPhotoGroups([E(1, [P(1, "word ".repeat(50)), P(2), P(3)])])); return /phg phg3/.test(h) && /<div class="phk"><div class="ksec">.*?<\\/div><div class="phh"><b>#001<\\/b>/.test(h) || h;`);
};
