// ═══════════════════════════════════════════════════════════════════════════
// 40 · DRAWINGS — OPENING DWG FILES (v303)
// A DWG is turned into DXF by GNU LibreDWG (WebAssembly, in vendor/libredwg/,
// GPL-3.0: see SOURCE.md and COPYING there), then imported exactly like a DXF:
// the same import sheet, layers, units, editable objects and limits.
// The reader (about 8 MB) is fetched only the first time a DWG is opened, in a
// worker away from the screen; the browser keeps it afterwards, so later DWGs
// open offline. Nothing else in the app loads it. Reading only: export stays
// DXF, and AutoCAD saves that back as DWG.
// ═══════════════════════════════════════════════════════════════════════════

// v305: where the reader's files are. The package puts them in vendor/libredwg/;
// a copy uploaded by hand may hold them in vendor/ or Vendor/ instead (paths on
// GitHub Pages care about capitals). Each place is tried once, the first that
// holds the worker is kept for the session, and if none does the message says
// the files are missing instead of blaming the browser.
const DW_DWG_DIRS = ["vendor/libredwg/", "vendor/", "Vendor/libredwg/", "Vendor/"];
let DW_DWG_DIR = DW_DWG_DIRS[0];
let _dwDwgDirP = null;
function dwDwgFindDir(){
  if(!_dwDwgDirP) _dwDwgDirP = (async () => {
    for(const d of DW_DWG_DIRS){
      try{
        const r = await fetch(d + "dwg-worker.js");
        if(r && r.ok && /dwg_write_dxf/.test(await r.text())) return d;
      }catch(e){}
    }
    return null;
  })().then(d => { if(d) DW_DWG_DIR = d; else _dwDwgDirP = null; return d; });
  return _dwDwgDirP;
}
const DW_DWG_MEM = /memory|\bOOM\b|enlarge|alloc|RangeError/i;
const DW_DWG_MAX = 80 * 1024 * 1024;     // a DWG larger than this is not tried on a phone

// "AC1015" and the like at the start of the file: which AutoCAD wrote it.
const DW_DWG_VER = {AC1009:"R12", AC1012:"R13", AC1014:"R14", AC1015:"2000", AC1018:"2004", AC1021:"2007",
  AC1024:"2010", AC1027:"2013", AC1032:"2018"};
function dwDwgVersion(buf){
  const b = new Uint8Array(buf, 0, Math.min(6, buf.byteLength));
  let s = ""; for(let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  if(!/^AC\d{4}$/.test(s)) return null;
  return {code:s, name:DW_DWG_VER[s] || "", newer:s > "AC1032"};
}

// DWG bytes → DXF bytes, in a worker. Resolves {ok, dxf, code} or {ok:false, err}.
// The bytes are handed to the worker, not copied; reget() reads them again for
// the fallback on the page.
function dwDwgToDxf(buf, reget){
  return new Promise(resolve => {
    let w = null, done = false;
    const end = r => { if(done) return; done = true; try{ if(w) w.terminate(); }catch(e){} resolve(r); };
    try{ w = new Worker(DW_DWG_DIR + "dwg-worker.js", {type:"module"}); }
    catch(e){ return _dwDwgHere(buf).then(end); }
    const again = () => (reget ? reget() : Promise.resolve(buf)).then(b => _dwDwgHere(b), () => ({ok:false, err:"read"}));
    w.onmessage = ev => end(ev.data || {ok:false, err:"crash"});
    w.onerror = ev => {
      // a browser without module workers: try once on the page itself
      if(ev && ev.preventDefault) ev.preventDefault();
      if(done) return;
      // v305: a worker that ran out of memory is not tried again on the page,
      // which has even less room
      const m = String((ev && ev.message) || "");
      if(DW_DWG_MEM.test(m)) return end({ok:false, err:"crash", msg:m});
      try{ w.terminate(); }catch(e){}
      w = null;
      again().then(end);
    };
    w.postMessage({buf}, [buf]);
  });
}
// The same, on the page itself (older browsers): slower, and the screen waits.
async function _dwDwgHere(buf){
  let M;
  try{
    const lib = await import(new URL(DW_DWG_DIR + "libredwg-web.js", location.href).href);
    M = await lib.default();
  }catch(e){ return {ok:false, err:"load", msg:String((e && e.message) || e)}; }
  const inF = "/in.dwg", outF = "/out.dxf";
  try{
    if(!buf || !buf.byteLength) return {ok:false, err:"read"};
    M.FS.writeFile(inF, new Uint8Array(buf));
    const code = M.dwg_write_dxf(inF, outF);
    const out = M.FS.analyzePath(outF, false).exists ? M.FS.readFile(outF) : null;
    if(!out || out.length < 32 || code >= 128) return {ok:false, err:"read", code};
    let tidy = null;   // v304: smaller, with CJK names mended (dwg-tidy.js)
    try{ tidy = (await import(new URL(DW_DWG_DIR + "dwg-tidy.js", location.href).href)).tidyDxf(out); }catch(e){ tidy = null; }
    return {ok:true, code, dxf:(tidy && tidy.length >= 32 ? tidy : out.slice()).buffer};
  }catch(e){ return {ok:false, err:"crash", msg:String((e && e.message) || e)}; }
  finally{
    try{ if(M.FS.analyzePath(inF, false).exists) M.FS.unlink(inF); }catch(e){}
    try{ if(M.FS.analyzePath(outF, false).exists) M.FS.unlink(outF); }catch(e){}
  }
}

// The way in: a DWG chosen for a drawing's background.
async function dwImportDwg(did, file){
  if(file.size > DW_DWG_MAX) return _dwDwgFail(file.name, "This DWG is over 80 MB. In AutoCAD purge unused items, or save only the floor you need, then try again.");
  const buf = await file.arrayBuffer();
  const ver = dwDwgVersion(buf);
  if(!ver) return _dwDwgFail(file.name, "This file is not a DWG drawing.");
  dwBusy("Opening " + file.name, navigator.onLine === false
    ? "Starting the DWG reader…"
    : "Starting the DWG reader (the first time it downloads about 8 MB, then it works offline)…");
  if(!(await dwDwgFindDir())) return _dwDwgFail(file.name, navigator.onLine === false
    ? "The DWG reader is not on this device yet. Connect to the internet once and open the DWG again; after that it works offline."
    : "The DWG reader's files are missing from this copy of Girêk. They belong in the folder vendor/libredwg/ next to index.html (small v): libredwg-web.js, libredwg-web.wasm, dwg-worker.js and dwg-tidy.js.");
  const t = setTimeout(() => dwBusyMsg("Reading the DWG" + (ver.name ? " (AutoCAD " + ver.name + " format)" : "") + "…"), 1500);
  let r;
  try{ r = await dwDwgToDxf(buf, () => file.arrayBuffer()); }
  catch(e){ r = {ok:false, err:"crash", msg:String((e && e.message) || e)}; }
  clearTimeout(t);
  if(!r || !r.ok || !r.dxf) return _dwDwgFail(file.name, _dwDwgWhy(r, ver));
  const dxf = r.dxf;
  // the same ceiling as an imported DXF, with words that fit a DWG
  if(dxf.byteLength > 90 * 1024 * 1024) return _dwDwgFail(file.name, "The drawing inside this DWG is too large to open here (over 90 MB once read). In AutoCAD purge unused items, or save only the floor you need, then try again.");
  // the rest is the DXF import, unchanged; the drawing keeps the DWG's name
  const asDxf = {name:file.name, size:dxf.byteLength, type:"application/dxf", fromDwg:ver, warn:r.code || 0,
    arrayBuffer:async () => dxf.slice(0)};
  return dwImportDxf(did, asDxf);
}
// v305: why it failed, in words that point at the cause: missing files, a
// reader that would not start, a phone out of memory, or a file it cannot read.
function _dwDwgWhy(r, ver){
  const m = String((r && r.msg) || "");
  if(DW_DWG_MEM.test(m)) return "This device ran out of memory while reading the DWG. Close other apps and try again, or open it on a computer. In AutoCAD you can also purge unused items, or save only the floor you need.";
  if(r && r.err === "load"){      // v342: a missing or cut .wasm says "CompileError: WebAssembly.instantiate()…", without the word wasm
    if(navigator.onLine === false) return "The DWG reader is not on this device yet. Connect to the internet once and open the DWG again; after that it works offline.";
    if(/wasm|WebAssembly\.|CompileError/i.test(m)) return "The DWG reader's main file (libredwg-web.wasm, about 8 MB) could not be loaded from " + DW_DWG_DIR + ". Check that it was uploaded whole, then open the DWG again.";
    return "The DWG reader could not start in this browser" + (m ? " (" + m.slice(0, 140) + ")" : "") + ".";
  }
  if(ver && ver.newer) return "This DWG was saved by an AutoCAD newer than the 2018 format, which the reader does not know yet.";
  return "The DWG reader could not read this file" + (r && r.code ? " (code " + r.code + ")" : "") + ".";
}
// It could not be opened: say why, and how to get a DXF instead.
function _dwDwgFail(name, why){
  dwSheet(`${dwSheetHead("DWG not opened", name)}<div class="dw-body"><p class="dw-p">${escapeHtml(why)}</p>
    <p class="dw-p">Another way: in AutoCAD choose <b>Save As → DXF</b>, or use the free <b>ODA File Converter</b> on a computer, then import the DXF.</p></div>
    <div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
}

Object.assign(window, {dwDwgVersion, dwDwgToDxf, dwImportDwg, dwDwgFindDir});
