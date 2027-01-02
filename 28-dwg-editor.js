// Girêk — ELV Drawings (v292, Build v293) · editor
// ═══════════════════════════════════════════════════════════════════════════
//  THE DRAWING EDITOR
//  A full-screen layer of its own, outside the tab's markup: the app repaints
//  a tab whenever data arrives, and a drawing must not lose its view, its
//  selection or a half-drawn cable because someone else saved a work entry.
//
//  Everything is drawn in SVG from the same primitives the PDF and the DXF
//  use (dwItemPrims & co. in 27-drawings.js). The view is one transform on one
//  group, so panning and zooming never rebuild the drawing.
//
//  Touch first: one finger pans, two fingers zoom, a tap selects or places.
//  A selected device is dragged to move it and turned by its round handle —
//  an item must be selected before a finger can move it, so panning across a
//  crowded plan never drags a camera by accident. A mouse drags at once.
//
//  Saving is explicit (a drawing is a document, and a full save on every
//  nudge would cost a phone's data plan). A copy of unsaved work is kept on
//  the device as you go, and offered back if the app closes before saving.
//
//  v293: a second tool bar, Build (31-dwg-build.js), draws the building —
//  walls, doors, windows, rooms, dimensions, grid, columns and objects. The
//  hooks below hand it the taps, drags, panels and keys while it is on.
// ═══════════════════════════════════════════════════════════════════════════
let _dwE = null;
const DW_MAX_UNDO = 60;
const DW_SVGNS = "http://www.w3.org/2000/svg";
function _dwN(v){ return Math.round(v * 1000) / 1000; }
function _dwEsc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]); }
function dwEdOpen(){ return !!_dwE; }
function _dwDefaults(d){
  ["items", "cables", "zones", "notes", "revs", "walls", "opens", "rooms", "dims", "grids", "cols", "fx", "trays"].forEach(k => { if(!Array.isArray(d[k])) d[k] = []; });
  if(!d.paper) d.paper = "A1";
  if(!(Number(d.sym) > 0)) d.sym = 6;
  if(!(Number(d.txt) > 0)) d.txt = 2.2;
  if(!d.covStd) d.covStd = "iec2025";
  if(!Array.isArray(d.covShow)) d.covShow = (DW_COV_STD[d.covStd] || DW_COV_STD.iec2025).def.slice();
  if(d.slack == null) d.slack = 10;
  if(!d.bgMode) d.bgMode = "gray";
  if(!Array.isArray(d.org)) d.org = [0, 0];
  if(typeof dwCbReg === "function") dwCbReg(d);                     // v313: the drawing's own cable types
  return d;
}
// On a phone a whole floor fits the screen and a 6 mm symbol shrinks to a
// few pixels. Like markers on a map, symbols keep a usable size on screen
// when zoomed out (in coarse steps, so a pinch does not redraw every frame).
// Only the screen does this: printed and exported sheets keep true size.
function dwEdBoost(){
  const E = _dwE, px = dwSymR(E.d) * E.s;
  if(!(px > 0) || px >= 7) return 1;
  const k = 7 / px;
  return [1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128].find(x => x >= k) || 128;
}
function _dwRb(){ return dwSymR(_dwE.d) * (_dwE.boost || 1); }
function _dwDb(){
  const E = _dwE, b = E.boost || 1, d = b === 1 ? E.d : Object.assign({}, E.d, {sym:(Number(E.d.sym) || 6) * b, txt:(Number(E.d.txt) || 2.2) * b});
  if(b > 1 ? !_dwSzMin(d) : !E.szq) return d;
  return Object.assign({}, d, {mr:b > 1 ? dwSymR(d) * 0.7 : 5 / E.szq});
}
// v353: a device made small stays big enough to see and to touch: never under 5 px on the screen. Printed and exported it has its own size.
function _dwSzMin(d){ let m = 1; const at = q => { if(q && q.s < m) m = q.s; }; const K = d.szk; if(K) Object.keys(K).forEach(k => { if(K[k].s !== "r" && Number(K[k].s) < m) m = Number(K[k].s); }); (d.items || []).forEach(it => { if(it.zs != null || (K && K[it.k] && K[it.k].s === "r")) at(dwSzOf(it, d)); }); return m < 1 ? m : 0; }
function _dwSzStep(){ const E = _dwE, m = (E.boost || 1) === 1 ? _dwSzMin(E.d) : 0; return m && dwSymR(E.d) * m * E.s < 7.1 ? Math.pow(2, Math.floor(Math.log2(E.s) * 2) / 2) : 0; }
function _dwRbI(it){ return dwItR(it, _dwDb()); }
function _dwViewKey(id){ return "girek-dw-view-" + id; }
function _dwDraftKey(id){ return "girek-dw-draft-" + id; }

window.dwOpen = async function(id, opt){
  const o = opt || {};
  if(!dwCanView()) return toast("You do not have access to drawings");
  const src = (state.drawings || []).find(d => d.id === id);
  if(!src) return toast("That drawing is no longer available");
  if(typeof seenAdd === "function") seenAdd("drawings", id);      // v343: Last opened
  if(_dwE){
    if(_dwE.id === id && !o.fresh){ if(o.focus) dwEdFocus(o.focus); return; }
    if(!await dwCloseAsk()) return;
    if(_dwE.qr){ linkKeep("dwg"); dwQrStrip(); }      // v375
    if(_dwE.wl && typeof dwWlAway === "function") dwWlAway();      // v370: another floor, or another drawing: the walls being looked over were lost with every answer
    try{ window.removeEventListener("resize", _dwE._resize); }catch(e){}
  }
  const d = _dwDefaults(dwClone(src)), was = _dwE;
  let view = {};
  try{ view = JSON.parse(localStorage.getItem(_dwViewKey(id)) || "{}"); }catch(e){}
  _dwE = {id, d, baseAt:src.updatedAt || "", baseBg:(src.bg && src.bg.fid) || "", dirty:false, mode:"select", place:null, sel:null, tmp:null, hover:null,
    undo:[], redo:[], s:1, tx:0, ty:0, ptr:new Map(), g:null, bg:null, bgErr:"", lastTap:null,
    canEdit:dwCanEdit(), ortho:true, zoneShape:"poly", zoneType:"zone", cableType:"", angLock:"90", dragPlace:true,
    view:Object.assign({sheet:true, cov:true, cab:true, tray:true, lbl:true, status:false, bg:true, zones:true, notes:true, det:false, clash:false, sys:{}, lay:{}, arch:{}}, view)};
  // v345: from one floor of a building to another, what is shown stays the same
  if(o.view) Object.assign(_dwE.view, o.view);
  dwPrefsLoad(_dwE);                             // v319: angle lock and drag-to-place, kept on this device
  if(typeof dwBuildInit === "function") dwBuildInit(_dwE);
  if(o.tb && o.tb !== "cad") _dwE.tb = _dwE.view.tb = o.tb;
  document.body.classList.add("dw-lock");
  dwEdBuild();
  if(typeof dwQrReady === "function") dwQrReady();      // v355: the code for printed sheets, ready before the export
  dwEdFit();
  dwEdRenderAll();
  try{ if(was && was.pushed && history.state && history.state.dwEd) history.replaceState({dwEd:id}, ""); else history.pushState({dwEd:id}, ""); _dwE.pushed = true; }catch(e){}      // v345: one step back however many drawings were opened in it
  // Unsaved work from a session that ended before saving
  try{
    const dr = JSON.parse(localStorage.getItem(_dwDraftKey(id)) || "null");
    if(dr && dr.doc && _dwE.canEdit){
      // v339: also when someone saved this drawing after the unsaved copy was made
      // v342: two named choices. "Cancel", or a tap beside the question, deleted the
      // unsaved work; now it is kept and offered again the next time.
      const late = String(dr.baseAt || "") !== String(src.updatedAt || "");
      const at = new Date(dr.at).toLocaleString("en-GB", {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"});
      const v = await uiChoose(late ? `Unsaved changes from ${at} were found on this device, but ${src.updatedBy || "someone"} has saved the drawing since then.\n\nYour copy replaces their newer version only when you press Save.`
        : `Unsaved changes from ${at} were found on this device.`,
        [{v:"yes", label:late ? "Restore my copy" : "Restore them", primary:true}, {v:"no", label:late ? "Keep their version, delete my copy" : "Delete the unsaved changes", danger:true}], {title:"Restore unsaved work?"});
      if(v === "yes" && _dwE && _dwE.id === id){
        // v347: the plan was replaced after this copy was made, and the file of the old plan is gone: the copy
        // takes the new plan, or the next Save left the drawing with a plan nobody can open. Not when the
        // copy itself holds a plan imported here (it is not the one the copy started from).
        const mine = (dr.doc.bg && dr.doc.bg.fid) || "", nb = (src.bg && src.bg.fid) || "", own = dr.baseBg != null ? mine !== dr.baseBg : String((dr.doc.bg || {}).at || "") > String((src.bg || {}).at || "");
        const swap = late && nb && nb !== mine && !own;
        if(swap){ _dwTakePlan(dr.doc, src); toast("The plan was replaced meanwhile: your copy now lies on the new one", 6000); }
        _dwE.d = _dwDefaults(dr.doc); _dwE.dirty = true; dwEdTitle();
        if(mine !== nb) dwEdFit();
        dwEdRenderAll(); dwEdSaveState();
      }
      else if(v === "no") localStorage.removeItem(_dwDraftKey(id));
    } else if(dr) localStorage.removeItem(_dwDraftKey(id));
  }catch(e){}
  if(o.focus) dwEdFocus(o.focus);
  else dwEdModeHint();
  dwEdLoadBg();
};
// The plan of a drawing, with its origin, scale and colours, put on another copy of it.
function _dwTakePlan(to, from){ ["bg", "org", "units", "upm", "cal", "bgMode", "cad"].forEach(k => { if(from[k] === undefined) delete to[k]; else to[k] = dwClone(from[k]); }); }
async function dwEdLoadBg(){
  const E = _dwE; if(!E) return;
  const d = E.d;
  if(!d.bg || !d.bg.fid){ E.bg = null; if(E.tb === "cad") _dwEdLeaveCad(); dwEdRenderBg(); return; }
  E.bgErr = ""; dwEdHint("Loading the background…");
  try{
    const bg = await dwBgLoad(d);
    if(_dwE !== E) return;
    E.bg = bg;
    dwEdRenderBg();
    dwEdHint("");
    if(E.tb === "cad"){ if(bg && bg.cad) dwEdModeHint(); else _dwEdLeaveCad(); }   // v299
    if(typeof dwPdNext === "function" && dwPdNext(E)) return;      // v385: a PDF: its place and its scale come first
    if(typeof dwWlLoaded === "function") dwWlLoaded();      // v349: the walls of a plan just imported are offered
  }catch(e){
    if(_dwE !== E) return;
    E.bgErr = (e && e.message) || "the background could not be loaded";
    dwEdRenderBg();
    dwEdHint("⚠ Background not loaded: " + E.bgErr, 6000);
  }
}

// v299: the CAD bar needs an editable AutoCAD background; without one the ELV bar comes back.
function _dwEdLeaveCad(){
  const E = _dwE; if(!E || E.tb !== "cad") return;
  E.tb = E.view.tb = "elv"; E.cs = []; E.ct = null; E.cbox = false; E.mode = "select";
  if(E.els){ dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint(); dwEdPanel(); }
}
// ── Building the screen ──────────────────────────────────────────────────────
function dwEdBuild(){
  const E = _dwE, d = E.d;
  let el = document.getElementById("dwEd");
  if(el) el.remove();
  el = document.createElement("div");
  el.id = "dwEd"; el.className = "dw-ed";
  el.innerHTML = `
  <div class="dw-top">
    <button type="button" class="dw-ib" aria-label="Back" onclick="dwClose()">←</button>
    <div class="dw-tt" onclick="${E.canEdit ? "dwSettingsOpen()" : ""}"><div class="dw-t1" id="dwT1"></div><div class="dw-t2" id="dwT2"></div></div>
    ${E.canEdit ? `<span class="dw-sv" id="dwSv"></span>
    <button type="button" class="dw-ib" aria-label="Undo" title="Undo (Ctrl+Z)" onclick="dwUndoTop()">↶</button>
    <button type="button" class="dw-ib" aria-label="Redo" title="Redo (Ctrl+Y)" onclick="dwRedo()">↷</button>
    <button type="button" class="dw-save" id="dwSaveBtn" onclick="dwSave()">Save</button>` : ""}
    <button type="button" class="dw-ib" aria-label="Menu" onclick="dwMenu()">⋯</button>
  </div>
  <div class="dw-stage" id="dwStage">
    <svg id="dwSvg" xmlns="${DW_SVGNS}" class="dw-svg">
      <g id="dwV">
        <g id="dwPaper"></g><g id="dwBg"></g><g id="dwBlw"></g><g id="dwUnder"></g><g id="dwArch"></g><g id="dwZones"></g><g id="dwCov"></g><g id="dwTray"></g><g id="dwCab"></g><g id="dwNames"></g><g id="dwItems"></g><g id="dwNotes"></g><g id="dwSel"></g><g id="dwTmp"></g>
      </g>
    </svg>
    <div class="dw-hint" id="dwHint" aria-live="polite"></div>
    <div class="dw-zm">
      <button type="button" aria-label="Zoom in" onclick="dwZoomBy(1.4)">+</button>
      <button type="button" aria-label="Zoom out" onclick="dwZoomBy(1/1.4)">−</button>
      <button type="button" aria-label="Fit" title="What is drawn; once more: the whole sheet" onclick="dwFitTap()">⤢</button>
      <button type="button" id="dw3dBtn" class="dw-3d" aria-label="3D view" onclick="dw3dOpen()" style="display:none">3D</button>
    </div>
    <div class="dw-sbar" id="dwSbar"></div>
  </div>
  <div class="dw-panel" id="dwPanel"></div>
  <div class="dw-tools" id="dwTools"></div>`;
  document.body.appendChild(el);
  const svg = el.querySelector("#dwSvg");
  E.els = {root:el, svg, v:el.querySelector("#dwV"), paper:el.querySelector("#dwPaper"), bg:el.querySelector("#dwBg"), blw:el.querySelector("#dwBlw"), arch:el.querySelector("#dwArch"), under:el.querySelector("#dwUnder"), zones:el.querySelector("#dwZones"),
    cov:el.querySelector("#dwCov"), tray:el.querySelector("#dwTray"), cab:el.querySelector("#dwCab"), names:el.querySelector("#dwNames"), items:el.querySelector("#dwItems"), notes:el.querySelector("#dwNotes"),
    sel:el.querySelector("#dwSel"), tmp:el.querySelector("#dwTmp"), panel:el.querySelector("#dwPanel"), tools:el.querySelector("#dwTools"),
    hint:el.querySelector("#dwHint"), sbar:el.querySelector("#dwSbar"), stage:el.querySelector("#dwStage")};
  svg.addEventListener("pointerdown", _dwDown);
  svg.addEventListener("pointermove", _dwMove);
  svg.addEventListener("pointerup", _dwUp);
  svg.addEventListener("pointercancel", _dwUp);
  svg.addEventListener("wheel", _dwWheel, {passive:false});
  svg.addEventListener("contextmenu", e => e.preventDefault());
  // v342: the click a phone sends after a tap fell on the question that tap had
  // just opened (Text, Calibrate) and closed it again: the plan answers the
  // pointer, so that late click is not wanted
  svg.addEventListener("touchend", e => { if(e.cancelable) e.preventDefault(); }, {passive:false});
  E.els.panel.addEventListener("pointerdown", () => { E.press = true; E.pressAt = Date.now(); });      // v342: see dwEdPanelSoon
  E._resize = () => { dwEdApplyView(); dwTbFit(); };
  window.addEventListener("resize", E._resize);
  dwEdTitle();
  dwEdTools();
  dwEdSaveState();
  if(typeof dwBldEdBar === "function") dwBldEdBar();       // v345: the floors of its building
}
function dwEdTitle(){
  const E = _dwE; if(!E) return;
  const d = E.d, a = document.getElementById("dwT1"), b = document.getElementById("dwT2");
  if(a) a.textContent = [d.sheetNo, d.rev ? "Rev " + d.rev : ""].filter(Boolean).join(" · ") || "Drawing";
  if(b) b.textContent = dwTitleOf(d);
}
function dwEdSaveState(){
  const E = _dwE; if(!E) return;
  const sv = document.getElementById("dwSv"), b = document.getElementById("dwSaveBtn");
  if(sv) sv.textContent = E.dirty ? "Unsaved" : "Saved";
  if(sv) sv.classList.toggle("on", E.dirty);
  if(b) b.classList.toggle("on", E.dirty);
}
function dwEdHint(msg, ms){
  const E = _dwE; if(!E || !E.els) return;
  const h = E.els.hint;
  clearTimeout(E._hintT);
  h.innerHTML = msg || "";
  h.classList.toggle("on", !!msg);
  if(ms) E._hintT = setTimeout(() => { if(_dwE === E) dwEdModeHint(); }, ms);
}

// ── View ─────────────────────────────────────────────────────────────────────
function dwEdSize(){ const r = _dwE.els.svg.getBoundingClientRect(); return [Math.max(50, r.width), Math.max(50, r.height)]; }
function dwS2W(sx, sy){ const E = _dwE, o = dwOrigin(E.d); return [(sx - E.tx) / E.s + o[0], (E.ty - sy) / E.s + o[1]]; }
function dwW2S(x, y){ const E = _dwE, o = dwOrigin(E.d); return [E.s * (x - o[0]) + E.tx, E.ty - E.s * (y - o[1])]; }
// Fit the plan (or what has been drawn, on a blank sheet) to the screen.
function dwEdFit(){
  const E = _dwE; if(!E) return;
  const d = E.d, o = dwOrigin(d);
  let e = d.bg && d.bg.ext;
  if(!e){
    const b = {minX:Infinity, minY:Infinity, maxX:-Infinity, maxY:-Infinity};
    const add = (x, y) => { if(x < b.minX) b.minX = x; if(x > b.maxX) b.maxX = x; if(y < b.minY) b.minY = y; if(y > b.maxY) b.maxY = y; };
    d.items.forEach(it => add(it.x, it.y));
    d.cables.forEach(c => { for(let i = 0; i < (c.pts || []).length; i += 2) add(c.pts[i], c.pts[i + 1]); });
    d.zones.forEach(z => { for(let i = 0; i < (z.pts || []).length; i += 2) add(z.pts[i], z.pts[i + 1]); });
    if(typeof dwArchPts === "function") dwArchPts(d, add);
    const f = dwRefExt(d);
    e = isFinite(b.minX) && b.maxX - b.minX > 0 ? {minX:Math.min(b.minX, f.minX), minY:Math.min(b.minY, f.minY), maxX:Math.max(b.maxX, f.maxX), maxY:Math.max(b.maxY, f.maxY)} : f;
    // v384: a building on a blank sheet fills the screen. What the sheet is laid out for is at least 20 × 14 m: one room was a small square in it
    const c = typeof dwHasArch === "function" && dwHasArch(d) ? dwContentExt(d, true) : null;
    if(c){ const u = dwUpm(d) || 1, w = c.maxX - c.minX, h = c.maxY - c.minY, p = Math.max(u, Math.max(w, h) * 0.1), q = (a, z, n) => { const m = Math.max(0, (n - (z - a)) / 2); return [a - m - p, z + m + p]; }, [x0, x1] = q(c.minX, c.maxX, 3 * u), [y0, y1] = q(c.minY, c.maxY, 3 * u); e = {minX:Math.max(e.minX, x0), minY:Math.max(e.minY, y0), maxX:Math.min(e.maxX, x1), maxY:Math.min(e.maxY, y1)}; }
  }
  const [W, H] = dwEdSize();
  const w = Math.max(1e-9, e.maxX - e.minX), h = Math.max(1e-9, e.maxY - e.minY);
  E.s = Math.min((W - 30) / w, (H - 30) / h);
  E.tx = W / 2 - E.s * ((e.minX + e.maxX) / 2 - o[0]);
  E.ty = H / 2 + E.s * ((e.minY + e.maxY) / 2 - o[1]);
}
// v384: the button. The first tap shows what is drawn, one more the whole sheet with its strip
window.dwFitTap = function(){
  const E = _dwE; if(!E) return; const was = [E.s, E.tx, E.ty]; dwEdFit(); const S = Math.abs(was[0] / E.s - 1) < 0.002 && Math.abs(was[1] - E.tx) < 1 && Math.abs(was[2] - E.ty) < 1 ? _dwGridSheet() : null;
  if(S){ const [W, H] = dwEdSize(), a = S.all, o = dwOrigin(E.d); E.s = Math.min((W - 24) / (a.maxX - a.minX), (H - 40) / (a.maxY - a.minY)); E.tx = W / 2 - E.s * ((a.minX + a.maxX) / 2 - o[0]); E.ty = H / 2 + E.s * ((a.minY + a.maxY) / 2 - o[1]); if(E.mode === "select" && !E.tmp) dwEdHint("<span>The whole sheet as it prints</span>", 2200); }
  dwEdApplyView();
};
function dwEdApplyView(){
  const E = _dwE; if(!E || !E.els) return;
  E.els.v.setAttribute("transform", `matrix(${E.s} 0 0 ${-E.s} ${E.tx} ${E.ty})`);
  const nb = dwEdBoost();
  if(nb !== (E.boost || 1)){ E.boost = nb; dwEdRenderContent(); }
  else if(_dwSzStep() !== (E.szq || 0)) dwEdRenderContent();       // v353
  // Background lettering is hidden while it is too small to read: thousands
  // of 1-pixel texts cost a phone more than everything else on screen.
  if(E.bgTxtH) dwTxShow();                             // v350: size by size (79)
  const nol = E.s * dwTxtH(E.d) * (E.boost || 1) < 6 && !(typeof dwLbFit === "function" && E.d.items.length < 3000);      // v350: the numbers of up to 3000 devices show wherever there is room (79)
  E.els.items.classList.toggle("dw-nolbl", nol);
  if(E.els.under) E.els.under.classList.toggle("dw-nolbl", nol);
  if(typeof dwArchRender === "function") dwArchRender();
  if(typeof dwSpCull === "function") dwSpCull();       // v302: tiles off screen are hidden
  dwEdScaleBar();
  dwEdRenderSel();
  dwEdRenderTmp();
  if(typeof dwLbSoon === "function") dwLbSoon();       // v350: no text on another
}
window.dwZoomBy = function(k, cx, cy){
  const E = _dwE; if(!E) return;
  const [W, H] = dwEdSize();
  const px = cx == null ? W / 2 : cx, py = cy == null ? H / 2 : cy;
  const ns = Math.max(1e-7, Math.min(1e7, E.s * k));
  const wx = (px - E.tx) / E.s, wy = (E.ty - py) / E.s;
  E.s = ns; E.tx = px - ns * wx; E.ty = py + ns * wy;
  dwEdApplyView();
  dwEdKeepView();
};
function dwEdKeepView(){
  const E = _dwE; if(!E) return;
  clearTimeout(E._vt);
  E._vt = setTimeout(() => { try{ localStorage.setItem(_dwViewKey(E.id), JSON.stringify({cov:E.view.cov, cab:E.view.cab, tray:E.view.tray /* v370 */, lbl:E.view.lbl,
    status:E.view.status, bg:E.view.bg, zones:E.view.zones, notes:E.view.notes, det:E.view.det, clash:E.view.clash, sys:E.view.sys, lay:E.view.lay, arch:E.view.arch, tb:E.view.tb, sheet:E.view.sheet, blw:E.view.blw || "", blind:E.view.blind, blv:E.view.blv, flt:E.view.flt, pn:E.view.pn, pnAll:E.view.pnAll})); }catch(e){} }, 400);
}
function dwEdScaleBar(){
  const E = _dwE; if(!E) return;
  const u = dwUpm(E.d), el = E.els.sbar;
  if(!u){ el.innerHTML = `<span class="dw-nocal" onclick="${E.canEdit ? "dwSetMode('cal')" : ""}">Not to scale${E.canEdit ? " — calibrate" : ""}</span>`; return; }
  // v331: a graphic scale like the one on the printed sheet — four black and
  // white parts with 0, half and the full length under them — and beside it
  // the ratio the sheet prints at and the grid spacing. The bar follows the
  // zoom (about 100 px long); the ratio is the paper's, which zoom does not change.
  const pxPerM = E.s * u;
  let m = 100 / pxPerM;
  const p = Math.pow(10, Math.floor(Math.log10(m))), n = m / p;
  m = (n >= 5 ? 5 : n >= 2 ? 2 : 1) * p;
  const w = Math.round(m * pxPerM);
  const lb = v => (Math.round(v * 100) / 100).toLocaleString("en-GB");   // v339: values are already in the bar's own unit (a 1 m bar read "0 · 500 · 1 m")
  const unit = m >= 1 ? "m" : "mm";
  const k = m >= 1 ? 1 : 1000;
  const ratio = dwPlotLabel(E.d), paper = E.d.paper || "A1";
  const grid = E.gridM ? `Grid ${lb(E.gridM)} m` : "";
  if(E.txFew && !E.gridM) { el.innerHTML = _dwSBar(w, lb, m, k, unit, `<span class="dw-sbi">Zoom in to read<br>the plan's texts</span>`); return; }      // v350
  const info = [ratio ? `${paper} \u00B7 ${ratio}` : "", grid].filter(Boolean);
  el.innerHTML = _dwSBar(w, lb, m, k, unit, info.length ? `<span class="dw-sbi"${E.canEdit ? ` role="button" title="Sheet size and print scale" onclick="dwSettingsOpen()"` : ""}>${info.join("<br>")}</span>` : "");
}
function _dwSBar(w, lb, m, k, unit, more){
  return `<div class="dw-sbw" style="width:${w}px"><div class="dw-sb2">${[0, 1, 2, 3].map(i => `<i class="${i % 2 ? "w" : "b"}"></i>`).join("")}</div>
    <div class="dw-sbl"><span style="left:0">0</span><span style="left:50%">${lb(m * k / 2)}</span><span style="left:100%">${lb(m * k)}</span></div></div>
    <span class="dw-sbu">${unit}</span>${more}`;
}

// ── Rendering ────────────────────────────────────────────────────────────────
function _dwPrimSVG(P, o, k){
  // P in world units; o = origin; k = "nonscaling stroke width in px" factor
  const st = P.st ? ` stroke="${P.st}" stroke-width="${_dwN(Math.max(0.6, (P.lw || 0.25) * k))}" vector-effect="non-scaling-stroke"${P.dash ? ` stroke-dasharray="${P.dash.map(v => _dwN(v * k * 2)).join(" ")}"` : ""}` : ` stroke="none"`;
  const fi = P.fi ? ` fill="${P.fi}"${P.op != null ? ` fill-opacity="${P.op}"` : ""}` : ` fill="none"`;
  if(P.t === "c") return `<circle cx="${_dwN(P.x - o[0])}" cy="${_dwN(P.y - o[1])}" r="${_dwN(P.r)}"${fi}${st}/>`;
  if(P.t === "p" || P.t === "m"){
    const subs = P.t === "m" ? P.sub : [P.pts];
    let dd = "";
    subs.forEach(s => {
      for(let i = 0; i < s.length; i += 2) dd += (i ? "L" : "M") + _dwN(s[i] - o[0]) + " " + _dwN(s[i + 1] - o[1]);
      if(P.t === "m" || P.z) dd += "Z";
    });
    return `<path d="${dd}"${fi}${st}${P.t === "m" ? ` fill-rule="evenodd"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  if(P.t === "x"){ const s = _dwTextSVG(P.s, P.x - o[0], P.y - o[1], P.h, P.r || 0, P.al, P.va, P.co, P.b, P.halo || (P.lb && P.lb.p >= 1 && P.lb.p < 3), P.s2); return P.lb && typeof _dwLbData === "function" ? s.replace("<text ", `<text data-b="${_dwLbData(P, o)}" `) : s; }      // v350: lb, a text that must not lie on another
  if(P.t === "l"){
    const q = P.segs || [];
    if(q.length < 4) return "";
    let dd = "";
    for(let i = 0; i + 3 < q.length; i += 4) dd += "M" + _dwN(q[i] - o[0]) + " " + _dwN(q[i + 1] - o[1]) + "L" + _dwN(q[i + 2] - o[0]) + " " + _dwN(q[i + 3] - o[1]);
    return `<path d="${dd}" fill="none"${st} stroke-linecap="round"/>`;
  }
  return "";
}
// s2: a second line under the first (v375); where the text stands above its point, both go up
const _dwS2Dy = va => va === "t" ? "0" : va === "m" ? "-0.5em" : "-0.98em";
function _dwTextSVG(s, x, y, h, r, al, va, co, b, halo, s2){
  const anc = al === "c" ? "middle" : al === "r" ? "end" : "start";
  const bl = va === "m" ? "central" : va === "t" ? "hanging" : "auto";
  return `<text transform="translate(${_dwN(x)} ${_dwN(y)}) scale(1 -1)${r ? ` rotate(${_dwN(-r)})` : ""}" font-size="${_dwN(h)}" text-anchor="${anc}" dominant-baseline="${bl}" fill="${co || "#1A1A2E"}"${b ? ` font-weight="700"` : ""}${halo ? ` class="dw-halo"` : ""}>${s2 ? `<tspan x="0" dy="${_dwS2Dy(va)}">${_dwEsc((typeof _dwBidi === "function" ? _dwBidi : String)(s))}</tspan><tspan x="0" dy="1.14em" font-size="0.86em" font-weight="600">${_dwEsc(String(s2))}</tspan>` : _dwEsc((typeof _dwBidi === "function" ? _dwBidi : String)(s))}</text>`;
}
function dwEdRenderAll(){ dwEdRenderPaper(); dwEdRenderBg(); dwEdRenderContent(); dwEdApplyView(); }
function dwEdRenderBg(){
  const E = _dwE; if(!E || !E.els) return;
  const d = E.d, g = E.els.bg, bg = E.bg, o = dwOrigin(d);
  E.bgTxtH = 0; E.gridM = 0; E.frK = "";
  if(!E.view.bg || !bg){
    g.innerHTML = "";
    g.removeAttribute("transform");
    if(!d.bg || !d.bg.fid) dwEdRenderFrame();
    return;
  }
  if(bg.kind === "img"){
    // pixels: x right, y down from 0 → world y = −row
    const q = bg.px;      // v385: laid under what was drawn, at the scale of the drawing
    g.innerHTML = `<image href="${bg.url}" x="${q ? _dwN(q.x - o[0]) : 0}" y="${q ? _dwN(o[1] - q.y) : 0}" width="${q ? _dwN(bg.w * q.k) : bg.w}" height="${q ? _dwN(bg.h * q.k) : bg.h}" transform="scale(1 -1)" preserveAspectRatio="none"${d.bgMode === "gray" ? ` class="dw-bgimg"` : ""}/>`;
    return;
  }
  if(bg.cad && typeof dwCadRenderBg === "function") return dwCadRenderBg(g, bg, d, o);   // v299: editable AutoCAD objects
  // v349: many outlines are drawn in tiles like the editable plans, so that only what is in view costs the phone anything
  if(typeof dwSpRender === "function"){
    let n = 0; bg.layers.forEach((L, i) => { L.k = i; L.polys.forEach(q => { n += q.p.length / 2; }); });
    if(n > 30000) return dwSpRender(g, bg, d, o);
  }
  E._sp = null;
  // DXF: one path per layer; coordinates are already relative to the origin
  const parts = [], hs = [];
  bg.layers.forEach(L => { if(E.view.lay[L.n] !== false) L.texts.forEach(t => hs.push(t.h)); }); if(hs.length){ hs.sort((a, b) => a - b); E.bgTxtH = hs[Math.floor(hs.length / 2)]; }
  const gray = d.bgMode !== "color";
  bg.layers.forEach((L, i) => {
    if(E.view.lay[L.n] === false) return;
    const col = gray ? "#8D99A6" : dwAci(L.c);
    let dd = "";
    for(const g2 of L.polys){
      const p = g2.p;
      dd += "M" + _dwN(p[0]) + " " + _dwN(p[1]);
      for(let j = 2; j < p.length; j += 2) dd += "L" + _dwN(p[j]) + " " + _dwN(p[j + 1]);
      if(g2.z) dd += "Z";
    }
    if(dd) parts.push(`<path d="${dd}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`);
    if(L.texts.length){
      const tc = gray ? "#6B7785" : col;
      parts.push(_dwTxGroups(L.texts.map(t => {
        let r = t.r || 0, al = t.al;
        // keep lettering readable: never upside down
        r = ((r % 360) + 360) % 360;
        if(r > 90.5 && r <= 270.5){ r -= 180; al = al === "l" ? "r" : al === "r" ? "l" : al; }
        return [t.h, _dwTextSVG(t.s, t.x, t.y, t.h, r, al, t.va, tc, false)];
      })));
    }
  });
  g.innerHTML = parts.join("");
  // keep track of the background's own origin: a DXF background is stored
  // relative to the drawing origin, which the import made equal to it
  if(o && bg.o && (Math.abs(bg.o[0] - o[0]) > 1e-6 || Math.abs(bg.o[1] - o[1]) > 1e-6)){
    g.setAttribute("transform", `translate(${_dwN(bg.o[0] - o[0])} ${_dwN(bg.o[1] - o[1])})`);
  } else g.removeAttribute("transform");
  dwEdApplyView();
}
// A blank sheet shows its working frame so there is something to aim at.
// v384: where the printed sheet is shown, the grid is its drawing area and nothing else: from the inner frame to the strip. It had the size the blank
// sheet began with, and lay over the sheet as soon as something was drawn. B: the sheet (_dwGridSheet), worked out already.
function dwEdRenderFrame(B){
  const E = _dwE, d = E.d, o = dwOrigin(d), u = dwUpm(d) || 1, S = B === undefined ? _dwGridSheet() : B, e = S ? S.e : dwRefExt(d), A = S && S.area;
  const over = _dwGridOver(d, S); E.frK = _dwGridKey(d, S, e);
  const f = !A ? e : over ? {minX:Math.min(A.minX, e.minX), minY:Math.min(A.minY, e.minY), maxX:Math.max(A.maxX, e.maxX), maxY:Math.max(A.maxY, e.maxY)} : A;
  const parts = [`<rect class="dw-grid" x="${_dwN(f.minX - o[0])}" y="${_dwN(f.minY - o[1])}" width="${_dwN(f.maxX - f.minX)}" height="${_dwN(f.maxY - f.minY)}" fill="${A && !over ? "none" : "#FFFFFF"}" stroke="${A && !over ? "none" : "#C5CED8"}" stroke-width="1" vector-effect="non-scaling-stroke"/>`];
  // v331: the grid spacing suits the working area (1 m for a racks sheet,
  // 5 m for a building, 10 m and more for a site), every few lines are a
  // little darker, and the darker lines are numbered in metres on two edges.
  const span = Math.max(f.maxX - f.minX, f.maxY - f.minY) / u;
  const stepM = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(v => span / v <= 20) || Math.ceil(span / 20000) * 1000;
  const majK = {0.5:2, 1:5, 2:5, 5:2, 10:5, 20:5, 25:4, 50:2, 100:5, 200:5, 250:4, 500:2, 1000:5}[stepM] || 5;
  E.gridM = stepM;
  const step = stepM * u, th = step * 0.28, lbl = [];      // numbers a little over a quarter of a cell high
  const isMaj = v => Math.abs(Math.round(v / step) % majK) < 1e-6;
  const fm = v => (Math.round(v / u * 100) / 100).toLocaleString("en-GB");
  // the numbers stand under and beside a bare grid; on the sheet they stand inside its frame, as there is no room between the frame and the strip
  for(let x = Math.ceil((f.minX + step * 0.01) / step) * step; x < f.maxX - step * 0.01; x += step){
    const mj = isMaj(x);
    parts.push(`<line x1="${_dwN(x - o[0])}" y1="${_dwN(f.minY - o[1])}" x2="${_dwN(x - o[0])}" y2="${_dwN(f.maxY - o[1])}" stroke="${mj ? "#D5DDE6" : "#EEF2F6"}" stroke-width="1" vector-effect="non-scaling-stroke"/>`);
    if(mj && !(A && (x - f.minX < th * 2 || f.maxX - x < th * 1.5))) lbl.push(_dwTextSVG(fm(x), x - o[0], f.minY - o[1] + (A ? th * 0.35 : -th * 0.6), th, 0, "c", A ? "b" : "t", "#8A97A8", false, !!A));
  }
  for(let y = Math.ceil((f.minY + step * 0.01) / step) * step; y < f.maxY - step * 0.01; y += step){
    const mj = isMaj(y);
    parts.push(`<line x1="${_dwN(f.minX - o[0])}" y1="${_dwN(y - o[1])}" x2="${_dwN(f.maxX - o[0])}" y2="${_dwN(y - o[1])}" stroke="${mj ? "#D5DDE6" : "#EEF2F6"}" stroke-width="1" vector-effect="non-scaling-stroke"/>`);
    if(mj && !(A && (y - f.minY < th * 2 || f.maxY - y < th))) lbl.push(_dwTextSVG(fm(y), f.minX - o[0] + (A ? th * 0.35 : -th * 0.6), y - o[1], th, 0, A ? "l" : "r", "m", "#8A97A8", false, !!A));
  }
  E.els.bg.innerHTML = parts.join("") + (over ? S.edge() : "") + `<g class="dw-gridlbl">${lbl.join("")}</g>`;
}
// What the grid of a blank sheet hangs on: where this changes, it is drawn again
function _dwGridKey(d, S, e){ return [e.minX, e.minY, e.maxX, e.maxY, S ? S.wpm : 0, S ? S.paper : "", _dwGridOver(d, S), dwUpm(d) || 1].concat(dwOrigin(d)).join(); }
// At a fixed scale a plan can be larger than the paper: then the grid goes on past it, and the strip and the frame of the sheet lie on top
function _dwGridOver(d, S){
  if(!S) return false; const A = S.area, out = e => e.minX < A.minX - 1e-6 || e.minY < A.minY - 1e-6 || e.maxX > A.maxX + 1e-6 || e.maxY > A.maxY + 1e-6; if(!out(S.e)) return false;
  const c = typeof dwContentExt === "function" ? dwContentExt(d, true) : S.e; return !!c && out(c);
}
// v331: the printed sheet, laid over the plan at its print scale: the paper,
// the border (ISO 5457: 20 mm filing margin on the left, 10 mm on the other
// sides), and the strip that holds the title block, legend and revisions.
// What is inside the inner frame and left of the strip is what prints.
// v384: where the sheet lies over the plan, in the units of the drawing. null: it is switched off, or there is no scale for it.
function _dwGridSheet(){
  const E = _dwE; if(!E || E.view.sheet === false || typeof dwSheetGeom !== "function") return null;
  const d = E.d, o = dwOrigin(d), paper = d.paper || "A1"; let G, wpm, e;
  try{ G = dwSheetGeom(d, paper); wpm = dwWpm(d); e = dwRefExt(d); }catch(err){ return null; }
  if(!(wpm > 0) || !isFinite(wpm)) return null;
  const A = G.area, cx = (e.minX + e.maxX) / 2, cy = (e.minY + e.maxY) / 2, wx = px => cx + (px - (A.x + A.w / 2)) * wpm, wy = py => cy + (py - (A.y + A.h / 2)) * wpm;
  const X = px => wx(px) - o[0], Y = py => wy(py) - o[1];
  const rect = (x0, y0, x1, y1, fill, stroke, sw, extra) => `<rect x="${_dwN(X(x0))}" y="${_dwN(Y(y0))}" width="${_dwN((x1 - x0) * wpm)}" height="${_dwN((y1 - y0) * wpm)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" vector-effect="non-scaling-stroke"${extra || ""}/>`;
  // the frame of the sheet, and the strip beside the drawing with what the print fills in there
  const edge = () => {
    const f = G.f, W = G.strip, m = 8 * f, x0 = G.sx0 + m, x1 = G.fx1 - m, xm = G.sx0 + W / 2, tb = G.fy0 + Math.min(W, (G.fy1 - G.fy0) * 0.34), h1 = W * 0.1, h2 = W * 0.062;
    const box = (y0, y1, t) => rect(x0, y0, x1, y1, "none", "#B4C0CE", 1, ` stroke-dasharray="5 4"`) + _dwTextSVG(t, X(xm), Y((y0 + y1) / 2) + h1 * wpm * 0.35, h1 * wpm, 0, "c", "b", "#64748B", true) + _dwTextSVG("filled in on the print", X(xm), Y((y0 + y1) / 2) - h2 * wpm * 0.35, h2 * wpm, 0, "c", "t", "#8A97A8");
    return rect(G.sx0, G.fy0, G.fx1, G.fy1, "#E6ECF3", "#5F6E82", 1, ` class="dw-strip"`) + box(tb + m, G.fy1 - m, "LEGEND") + box(G.fy0 + m, tb, "TITLE BLOCK") + rect(G.fx0, G.fy0, G.fx1, G.fy1, "none", "#5F6E82", 1.4);
  };
  return {G, wpm, e, paper, X, Y, rect, edge, area:{minX:wx(G.fx0), minY:wy(G.fy0), maxX:wx(G.sx0), maxY:wy(G.fy1)}, all:{minX:wx(0), minY:wy(0), maxX:wx(G.W), maxY:wy(G.H)}};
}
function dwEdRenderPaper(){
  const E = _dwE; if(!E || !E.els || !E.els.paper) return;
  const g = E.els.paper, stage = E.els.stage, d = E.d, on = E.view.sheet !== false && typeof dwSheetGeom === "function", S = on ? _dwGridSheet() : null;
  if(stage) stage.classList.toggle("dw-onpaper", !!on);
  if(!S) g.innerHTML = "";
  else {
    const G = S.G, th = 11 * S.wpm * G.f, ratio = dwPlotLabel(d);
    g.innerHTML = S.rect(0, 0, G.W, G.H, "#FFFFFF", "#A9B4C2", 1, ` class="dw-paper"`) + S.edge()
      + _dwTextSVG(`Sheet ${S.paper}, ${G.W} \u00D7 ${G.H} mm${ratio ? " \u00B7 " + ratio : ""}`, S.X(G.fx0), S.Y(G.H) + th * 0.5, th, 0, "l", "b", "#5F6E82", true);
  }
  // the grid of a blank sheet goes with the sheet, whatever changed it: a wall, Undo, the scale, the paper
  if(!(d.bg && d.bg.fid) && !(E.bg && E.view.bg) && E.els.bg && E.frK && E.frK !== _dwGridKey(d, S, S ? S.e : dwRefExt(d))){ dwEdRenderFrame(S); if(E.els.sbar) dwEdScaleBar(); }
}
function _dwSysOn(sys){ const v = _dwE.view.sys[sys]; return v !== false; }
function dwEdRenderContent(){
  const E = _dwE; if(!E || !E.els) return;
  const d = E.d, o = dwOrigin(d), V = E.view;
  E.szq = _dwSzStep();                                  // v353
  try{ dwEdRenderPaper(); }catch(e){ console.warn("paper", e); }   // v331: the sheet follows the plan as it grows
  if(typeof dwCadSync === "function") dwCadSync();      // v299: the AutoCAD background follows its edits (and undo)
  if(typeof dwArchSync === "function") dwArchSync(d);   // door sets on drawn doors follow them
  const Db = _dwDb();
  dwHoldScale([d, Db], () => {                  // v342
  const K = 2.6;   // paper mm → screen px for stroke widths
  E.els.zones.innerHTML = V.zones ? d.zones.map(z => dwZonePrims(z, d).map(P => _dwPrimSVG(P, o, K)).join("")).join("") : "";
  E.els.cov.innerHTML = V.cov && dwUpm(d) ? _dwCovHTML(d, o) : "";
  if(E.els.tray) E.els.tray.innerHTML = V.tray !== false && typeof dwMepTrayPrims === "function" ? (d.trays || []).filter(t => dwTrayOn(t, V)).map(t => `<g data-t="${_dwEsc(t.id)}">${dwMepTrayPrims(t, d, {label:V.lbl}).map(P => _dwPrimSVG(P, o, K)).join("")}</g>`).join("") : "";
  E.els.cab.innerHTML = V.cab ? d.cables.filter(c => dwCabOn(c, d, V)).map(c => `<g data-c="${_dwEsc(c.id)}">${dwCablePrims(c, d, {label:V.lbl}).map(P => _dwPrimSVG(P, o, K)).join("")}</g>`).join("") + (typeof dwBldInPrims === "function" ? dwBldInPrims(d, V, {label:V.lbl}).map(P => _dwPrimSVG(P, o, K)).join("") : "") : "";
  // v329: ground areas, pools and parking bays lie under the walls, cables and devices
  const _under = it => { const Kd = dwKind(it.k); return !!(Kd && Kd.under); };
  const _itemSvg = it => {
    const st = V.status ? DW_MARK[dwStatusOf(d.id, it.id)].c : null;
    return `<g data-i="${_dwEsc(it.id)}">${dwItemPrims(it, Db, {color:st || undefined, label:V.lbl}).map(P => _dwPrimSVG(P, o, K)).join("")}</g>`;
  };
  const shown = d.items.filter(it => _dwSysOn(dwSysOf(it)));
  if(E.els.under) E.els.under.innerHTML = shown.filter(_under).map(_itemSvg).join("");
  E.els.items.innerHTML = shown.filter(it => !E.els.under || !_under(it)).map(_itemSvg).join("");
  E.els.notes.innerHTML = V.notes ? d.notes.map(n => dwNotePrims(n, d).map(P => _dwPrimSVG(P, o, K)).join("")).join("") : "";
  });
  if((V.det || V.clash) && typeof dwCkRender === "function"){ try{ dwCkRender(); }catch(e){ console.warn("checks", e); } }   // v325
  if(d.lux && d.lux.on && typeof dwLxRender === "function"){ try{ dwLxRender(); }catch(e){ console.warn("light levels", e); } }   // v371
  if(typeof dwLiveRender === "function"){ try{ dwLiveRender(); }catch(e){ console.warn("live", e); } }   // v355: blind spots, faults, handover notes, a comparison
  if(typeof dwArchRender === "function") dwArchRender();
  if(typeof dwBldRenderBelow === "function") dwBldRenderBelow();        // v345
  if(typeof dwLbSoon === "function") dwLbSoon(true);                    // v350
  dwEdRenderSel();
}
// The drawn position of an item (a camera on a pole sits beside it).
function dwEdItemPos(it){
  const d = _dwE.d;
  if(it.p && it.p.pole){
    const c = dwItemCenter(it, d), R = _dwRbI(it), a = (Number(it.a) || 0) * Math.PI / 180;
    return [c[0] + 1.35 * R * Math.cos(a), c[1] + 1.35 * R * Math.sin(a)];
  }
  return [Number(it.x) || 0, Number(it.y) || 0];
}
function _dwSelObj(){
  const E = _dwE; if(!E || !E.sel) return null;
  const L = {item:E.d.items, cable:E.d.cables, zone:E.d.zones, note:E.d.notes, wall:E.d.walls, open:E.d.opens, room:E.d.rooms,
    dim:E.d.dims, grid:E.d.grids, col:E.d.cols, fx:E.d.fx, tray:E.d.trays}[E.sel.t] || [];
  return L.find(x => x.id === E.sel.id) || null;
}
// Handles are a fixed size on screen whatever the zoom.
function dwEdHandles(){
  const E = _dwE, obj = _dwSelObj(), out = [];
  if(!obj || !E.canEdit) return out;
  if(typeof dwArchIsSel === "function" && dwArchIsSel(E.sel.t)) return E.tb === "arch" ? dwArchHandles(obj) : out;
  if(E.sel.t === "item"){
    const K = dwKind(obj.k);
    // the handle turns the item about its pivot: a pole-mounted camera about the pole
    const R = _dwRbI(obj), F = dwFoot(obj, E.d), pv = F ? [F.x, F.y] : dwItemCenter(obj, E.d), a = (Number(obj.a) || 0) * Math.PI / 180;
    // v342: never nearer than a finger's width: zoomed out on a phone it lay over the
    // device itself, and dragging the device turned it instead of moving it
    // v348: just past the side it points to, not half as far again as the longest side; and squares that change the size
    const ext = Math.max(40 / E.s, F ? (typeof dwRzRot === "function" ? dwRzRot() : Math.max(F.hd, F.hw) * 2 * 0.75)
              : obj.p && obj.p.pole ? R * 3 : K && K.door ? R * 2.6 : R * 2.2);
    out.push({k:"rot", x:pv[0] + ext * Math.cos(a), y:pv[1] + ext * Math.sin(a), cx:pv[0], cy:pv[1]});
    if(F && typeof dwRzHandles === "function") out.push(...dwRzHandles());
    if(!F && typeof dwSzHandle === "function") out.push(...dwSzHandle(obj, R));      // v353: the size of the symbol
  } else if(E.sel.t === "cable" || E.sel.t === "zone" || E.sel.t === "tray"){
    const p = obj.pts || [];
    for(let i = 0; i < p.length; i += 2) out.push({k:"vtx", i:i / 2, x:p[i], y:p[i + 1]});
    const n = p.length / 2, closed = E.sel.t === "zone";
    for(let i = 0; i < (closed ? n : n - 1); i++){
      const j = (i + 1) % n;
      out.push({k:"mid", i, x:(p[2 * i] + p[2 * j]) / 2, y:(p[2 * i + 1] + p[2 * j + 1]) / 2});
    }
  }
  return out;
}
function dwEdRenderSel(){
  const E = _dwE; if(!E || !E.els) return;
  const g = E.els.sel, obj = _dwSelObj(), o = dwOrigin(E.d), px = 1 / E.s;
  if(E.tb === "cad" && typeof dwCadSelSVG === "function"){ g.innerHTML = dwCadSelSVG(); return; }
  if(!obj){ g.innerHTML = ""; return; }
  const parts = [];
  if(typeof dwArchIsSel === "function" && dwArchIsSel(E.sel.t)) parts.push(dwArchSelSVG(obj));
  else if(E.sel.t === "item"){
    const K = dwKind(obj.k), R = _dwRbI(obj);
    const F = dwFoot(obj, E.d), pos = F ? [F.x, F.y] : dwEdItemPos(obj);
    const rr = F ? Math.max(F.hd, F.hw) * 2 * 0.62 : K && K.door ? R * 2.2 : R * 1.45;
    const own = F && typeof dwRzOutline === "function" ? dwRzOutline(obj) : "";      // v348: the object's own outline; a 40 m fence had a circle of 50 m round it
    parts.push(own || `<circle cx="${_dwN(pos[0] - o[0])}" cy="${_dwN(pos[1] - o[1])}" r="${_dwN(Math.max(rr, 12 * px))}" fill="rgba(201,168,76,.12)" stroke="#C9A84C" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
  } else if(E.sel.t === "cable" || E.sel.t === "zone" || E.sel.t === "tray"){
    const p = obj.pts || [];
    let dd = "";
    for(let i = 0; i < p.length; i += 2) dd += (i ? "L" : "M") + _dwN(p[i] - o[0]) + " " + _dwN(p[i + 1] - o[1]);
    if(E.sel.t === "zone") dd += "Z";
    parts.push(`<path d="${dd}" fill="none" stroke="#C9A84C" stroke-width="6" stroke-opacity=".45" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`);
  } else if(E.sel.t === "note" && obj.tn){      // v376
    const b = dwTnBox(obj, E.d), m = dwTxtH(E.d) * 0.4; if(b) parts.push(`<rect x="${_dwN(b[0] - o[0] - m)}" y="${_dwN(b[1] - o[1] - m)}" width="${_dwN(b[2] - b[0] + 2 * m)}" height="${_dwN(b[3] - b[1] + 2 * m)}" fill="none" stroke="#C9A84C" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
  } else if(E.sel.t === "note"){
    const h = dwTxtH(E.d) * (Number(obj.sz) || 1), lines = String(obj.s || "").split("\n").length;
    parts.push(`<rect x="${_dwN(obj.x - o[0] - h * 0.3)}" y="${_dwN(obj.y - o[1] - h * 1.45 * (lines - 1) - h * 0.4)}" width="${_dwN(h * 0.62 * Math.max(...String(obj.s || "").split("\n").map(s => s.length), 2) + h * 0.6)}" height="${_dwN(h * 1.45 * lines + h * 0.2)}" fill="none" stroke="#C9A84C" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
  }
  if(E.sel.t === "item" && typeof dwRzTags === "function") parts.push(dwRzTags());
  dwEdHandles().forEach(h => {
    if(h.k === "rz"){ parts.push(dwRzHandleSVG(h, o)); return; }
    if(h.k === "sz"){ parts.push(dwSzHandleSVG(h, o)); return; }
    if(h.k === "rot" || h.k === "arot") parts.push(`<line x1="${_dwN(h.cx - o[0])}" y1="${_dwN(h.cy - o[1])}" x2="${_dwN(h.x - o[0])}" y2="${_dwN(h.y - o[1])}" stroke="#C9A84C" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`);
    const r = (h.k === "mid" ? 6 : 9) * px;
    parts.push(`<circle cx="${_dwN(h.x - o[0])}" cy="${_dwN(h.y - o[1])}" r="${_dwN(r)}" fill="${h.k === "mid" ? "#FFFFFF" : "#C9A84C"}" stroke="${h.k === "mid" ? "#C9A84C" : "#FFFFFF"}" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
    if(h.k === "rot" || h.k === "arot") parts.push(_dwTextSVG("↻", h.x - o[0], h.y - o[1], 11 * px, 0, "c", "m", "#FFFFFF", true));
    if(h.k === "mid") parts.push(_dwTextSVG("+", h.x - o[0], h.y - o[1], 11 * px, 0, "c", "m", "#C9A84C", true));
  });
  g.innerHTML = parts.join("");
}
// Work in progress: the cable or zone being drawn, a measurement.
function dwEdRenderTmp(){
  const E = _dwE; if(!E || !E.els) return;
  _dwEdRenderTmpRun();
  const m = _dwDragMarkSVG();                     // v319: the aim mark while a finger drags a point
  if(m) E.els.tmp.innerHTML += m;
}
// v319: the length of the segment being drawn, its angle, and the run so far.
function dwLiveLenTxt(a, b, total, u){
  const seg = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = dwRound(((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) + 360) % 360, 1);
  const f = v => u ? dwFmtLen(v / u) + " m" : _dwN(v) + " units";
  return `${f(seg)} · ${ang === 360 ? 0 : ang}°` + (total > seg * 1.0001 ? ` · total ${f(total)}` : "");
}
function _dwEdRenderTmpRun(){
  const E = _dwE; if(!E || !E.els) return;
  const g = E.els.tmp, T = E.tmp, o = dwOrigin(E.d), px = 1 / E.s;
  if(E.mode === "wlrev" && typeof dwWlPaint === "function"){ dwWlPaint(g); return; }      // v349
  if(E.mode === "dvrev" && typeof dwDvPaint === "function"){ dwDvPaint(g); return; }      // v350
  g._wl = null;
  if(E.mode === "pdfit" && typeof dwPdTmpSVG === "function"){ g.innerHTML = T && T.kind === "pdfit" ? dwPdTmpSVG(T, o, px) : ""; return; }      // v385
  if(typeof dwArchOwnsTmp === "function" && dwArchOwnsTmp()){ g.innerHTML = dwArchTmpSVG(); return; }
  if(E.tb === "cad" && typeof dwCadTmpSVG === "function"){ g.innerHTML = dwCadTmpSVG(); return; }
  if(!T || !T.pts.length){ g.innerHTML = ""; return; }
  const pts = T.pts.slice();
  if(E.hover && !(T.kind === "cal" && pts.length >= 4) && !(T.kind === "zone" && E.zoneShape === "rect" && pts.length >= 4)){
    const h = T.kind === "cable" || T.kind === "zone" || T.kind === "tray" ? _dwOrtho(pts, E.hover) : E.hover;
    pts.push(h[0], h[1]);
  }
  let dd = "";
  if(T.kind === "zone" && E.zoneShape === "rect" && pts.length >= 4){
    const [x1, y1, x2, y2] = pts;
    dd = `M${_dwN(x1 - o[0])} ${_dwN(y1 - o[1])}L${_dwN(x2 - o[0])} ${_dwN(y1 - o[1])}L${_dwN(x2 - o[0])} ${_dwN(y2 - o[1])}L${_dwN(x1 - o[0])} ${_dwN(y2 - o[1])}Z`;
  } else {
    for(let i = 0; i < pts.length; i += 2) dd += (i ? "L" : "M") + _dwN(pts[i] - o[0]) + " " + _dwN(pts[i + 1] - o[1]);
    if(T.kind === "zone" && pts.length >= 6) dd += "Z";
  }
  const col = T.kind === "cable" ? (DW_CABLES[E.cableType] || DW_CABLES.cat6).c : T.kind === "tray" ? dwMepTrayColour() : T.kind === "cal" ? "#C62828" : T.kind === "measure" ? "#6A1B9A" : "#C62828";
  const parts = [`<path d="${dd}" fill="${T.kind === "zone" ? "rgba(198,40,40,.08)" : "none"}" stroke="${col}" stroke-width="2.5" stroke-dasharray="8 5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`];
  for(let i = 0; i < T.pts.length; i += 2) parts.push(`<circle cx="${_dwN(T.pts[i] - o[0])}" cy="${_dwN(T.pts[i + 1] - o[1])}" r="${_dwN(5 * px)}" fill="${col}" stroke="#FFFFFF" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`);
  if(T.kind === "measure" || T.kind === "cable" || T.kind === "tray" || T.kind === "cal"){
    const L = dwPolyLen(pts), u = dwUpm(E.d), n = pts.length;
    const live = E.hover && n > T.pts.length && n >= 4;
    const txt = T.kind === "cal" ? "" : live ? dwLiveLenTxt([pts[n - 4], pts[n - 3]], [pts[n - 2], pts[n - 1]], L, u) : u ? dwFmtLen(L / u) + " m" : _dwN(L) + " units";
    if(txt && pts.length >= 4) parts.push(_dwTextSVG(txt, pts[pts.length - 2] - o[0] + 10 * px, pts[pts.length - 1] - o[1] + 10 * px, 14 * px, 0, "l", "b", col, true, true));
  }
  g.innerHTML = parts.join("");
}
function dwEdFocus(iid){
  const E = _dwE; if(!E) return;
  const it = E.d.items.find(x => x.id === iid);
  if(!it) return toast("That device is not on this drawing any more");
  if(E.tb === "arch" || E.tb === "cad"){ E.tb = E.view.tb = "elv"; E.cs = []; E.ct = null; dwEdKeepView(); dwEdTools(); }
  E.sel = {t:"item", id:iid};
  if(E.mode !== "select"){ E.mode = "select"; dwEdTools(); }
  dwEdPanel();                                   // the stage shrinks first …
  const [W, H] = dwEdSize(), R = dwSymR(E.d);
  E.s = Math.max(E.s, Math.min(W, H) / (R * 16));
  E.boost = dwEdBoost();
  const p = dwEdItemPos(it), o = dwOrigin(E.d);
  E.tx = W / 2 - E.s * (p[0] - o[0]); E.ty = H / 2 + E.s * (p[1] - o[1]);   // … then the device is centred in what is left
  dwEdRenderContent();
  dwEdApplyView();
}

// ── Changes, undo, save ──────────────────────────────────────────────────────
// Call BEFORE changing anything: the current state goes on the undo stack.
function dwEdBegin(){
  const E = _dwE; if(!E) return;
  E.undo.push(JSON.stringify(E.d));
  if(E.undo.length > DW_MAX_UNDO) E.undo.shift();
  E.redo = [];
}
function dwEdChanged(opt){
  const E = _dwE; if(!E) return;
  E.dirty = true;
  dwEdSaveState();
  if(!(opt && opt.noRender)) dwEdRenderContent();
  clearTimeout(E._dt);
  E._dt = setTimeout(() => {
    if(_dwE !== E || !E.dirty) return;            // saved meanwhile: nothing to keep
    try{ localStorage.setItem(_dwDraftKey(E.id), JSON.stringify({at:Date.now(), baseAt:E.baseAt, baseBg:E.baseBg, doc:E.d})); }
    catch(e){ /* a full device just means no crash copy */ }
  }, 900);
}
// v342: while something is being drawn, Undo takes back its last point. It took
// back the last wall but the run went on from that wall's far end (a gap in the
// outline), or it removed whatever was placed before the cable in hand.
window.dwUndoTop = function(){
  const E = _dwE; if(!E) return;
  if(E.mode === "wlrev" && typeof dwWlBack === "function") return dwWlBack();      // v349: the last choice in the review
  if(E.mode === "dvrev" && typeof dwDvUndo === "function") return dwDvUndo();      // v350
  if(E.tmp && E.tmp.pts && E.tmp.pts.length) return dwUndoPoint();
  if(E.tb === "cad" && E.kt && E.kt.k === "cline" && E.kt.pts && E.kt.pts.length >= 2 && typeof dwCadKUndoPt === "function") return dwCadKUndoPt();
  dwUndo();
};
window.dwUndo = function(){
  const E = _dwE; if(!E || !E.undo.length) return toast("Nothing to undo");
  E.redo.push(JSON.stringify(E.d));
  const bg0 = _dwBgFid(E), d0 = E.d;
  E.d = _dwDefaults(JSON.parse(E.undo.pop()));
  if(E.sel && !_dwSelObj()) E.sel = null;
  dwEdChanged(); dwEdPanel(); dwEdTitle(); if(E.dvHint){ E.dvHint = 0; dwEdModeHint(); }
  if(_dwBgFid(E) !== bg0) dwEdBgSwap(); else _dwLookSync(d0);
};
// v347: the plan's colours, the frame of a blank sheet and the scale bar are drawn apart from the devices:
// after Undo, Redo or somebody else's save they still showed the settings that had just gone.
function _dwLookSync(d0){
  const E = _dwE, d = E && E.d; if(!d || !E.els) return;
  if(JSON.stringify((d0.bg || {}).px || null) !== JSON.stringify((d.bg || {}).px || null)) dwEdLoadBg();      // v385: a picture that was moved
  if((d0.bgMode || "gray") !== (d.bgMode || "gray") || (!_dwBgFid(E) && JSON.stringify(dwRefExt(d0)) !== JSON.stringify(dwRefExt(d)))) dwEdRenderBg();
  if(["paper", "scale", "sym", "txt", "upm"].some(k => d0[k] !== d[k])) dwEdApplyView();
}
// v342: a step back over an imported plan shows the plan it goes back to (or
// the blank sheet), as it is about to be saved.
function _dwBgFid(E){ return (E.d.bg && E.d.bg.fid) || ""; }
function dwEdBgSwap(){ const E = _dwE; if(!E) return; E.bg = null; dwEdFit(); dwEdRenderAll(); dwEdLoadBg(); }
window.dwRedo = function(){
  const E = _dwE; if(E && (E.mode === "wlrev" || E.mode === "dvrev")) return; if(!E || !E.redo.length) return toast("Nothing to redo");
  E.undo.push(JSON.stringify(E.d));
  const bg0 = _dwBgFid(E), d0 = E.d;
  E.d = _dwDefaults(JSON.parse(E.redo.pop()));
  if(E.sel && !_dwSelObj()) E.sel = null;
  dwEdChanged(); dwEdPanel(); dwEdTitle();
  if(_dwBgFid(E) !== bg0) dwEdBgSwap(); else _dwLookSync(d0);
};
// v342: what the database counts (Firestore: text in UTF-8, 8 bytes a number,
// the field names too). The length of the JSON was used, and a sheet with much
// Arabic text or many short numbers passed it and was refused on the way.
function dwDocBytes(v){
  if(v == null || typeof v === "boolean") return 1;
  if(typeof v === "number") return 8;
  if(typeof v === "string"){ let n = v.length; for(let i = 0; i < v.length; i++){ const c = v.charCodeAt(i); if(c > 127) n += c < 2048 || (c >= 0xD800 && c < 0xE000) ? 1 : 2; } return n + 1; }
  let n = 0;
  if(Array.isArray(v)){ for(const x of v) n += dwDocBytes(x); return n; }
  for(const k in v) n += dwDocBytes(k) + dwDocBytes(v[k]);
  return n;
}
window.dwSave = async function(silent){
  const E = _dwE; if(!E) return false;
  if(!E.canEdit) return toast("Only people allowed to edit drawings can save"), false;
  if(E.saving) return false;
  const cur = (state.drawings || []).find(x => x.id === E.id);
  // v342: the same person on a second device counts too — a phone left open on
  // an older copy replaced what was drawn on the computer without a word
  if(cur && String(cur.updatedAt || "") !== String(E.baseAt || "")){
    // v347: a change made from the building's window (69) came after theirs: the question still names them
    const who = E.late && E.late.now === cur.updatedAt ? {updatedBy:E.late.by, updatedAt:E.late.updatedAt} : cur, mine = who.updatedBy === dwMe();
    const ok = await uiConfirm(`${mine ? "You" : who.updatedBy || "Someone"} saved this drawing${mine ? " on another device" : ""} at ${new Date(who.updatedAt).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit"})}, after you opened it.\n\nReplace ${mine ? "that" : "their"} version with ${mine ? "this one" : "yours"}?`, {okText:mine ? "Replace with this one" : "Replace with mine", title:mine ? "Saved on another device" : "Saved by someone else", danger:true});
    if(!ok) return false;
    // v342: they replaced the plan and its old file is gone: "mine" keeps the new
    // plan, or the drawing was left with a plan nobody can open
    const nb = (cur.bg && cur.bg.fid) || "";
    if(nb && nb !== E.baseBg && _dwBgFid(E) === E.baseBg){
      _dwTakePlan(E.d, cur);
      E.undo = []; E.redo = [];
      dwEdBgSwap();
    }
  }
  // v299: many CAD edits are folded into the background file before they outgrow the drawing
  if(typeof dwCadBeforeSave === "function") await dwCadBeforeSave(E);
  if(E.d.bld && E.d.lvl) E.d.bld.lb = E.d.lvl;      // v345: the floor's code in its building is the drawing's Level
  const rec = dwClone(E.d);
  rec.id = E.id; rec.updatedAt = dwNow(); rec.updatedBy = dwMe();
  const size = dwDocBytes(rec);                  // v342
  if(size > 1000000){ toast(`⚠ This drawing is too large to save (${Math.round(size / 1024)} KB of 976) — split it into two sheets`, 6000); return false; }
  E.saving = true;
  const b = document.getElementById("dwSaveBtn"); if(b) b.textContent = "Saving…";
  const _before = JSON.stringify(E.d);      // v339: edits made while "Saving…" runs stay unsaved, not lost
  const how = await fbSave("drawings", rec);
  E.saving = false;
  if(b) b.textContent = "Save";
  if(!how) return false;
  const _changedMeanwhile = JSON.stringify(E.d) !== _before;
  E.prevAt = E.baseAt;                            // v342: see dwOnData
  E.baseAt = rec.updatedAt; E.baseBg = (rec.bg && rec.bg.fid) || "";
  E.d.updatedAt = rec.updatedAt; E.d.updatedBy = rec.updatedBy;
  const L = state.drawings = state.drawings || [];
  const i = L.findIndex(x => x.id === E.id);
  if(i >= 0) L[i] = rec; else L.push(rec);
  if(_changedMeanwhile){ E.dirty = true; if(typeof dwEdChanged === "function") dwEdChanged({noRender:true}); }
  else {
    E.dirty = false;
    clearTimeout(E._dt);
    try{ localStorage.removeItem(_dwDraftKey(E.id)); }catch(e){}
  }
  if(typeof dwCadAfterSave === "function") dwCadAfterSave(E);
  dwEdSaveState();
  if(!silent) saveToast("Drawing saved ✓");       // v342: saveToast adds "on this device" itself (it was said twice)
  return true;
};
async function dwCloseAsk(){
  const E = _dwE; if(!E) return true;
  if(!E.dirty) return true;
  const v = await uiChoose("This drawing has unsaved changes.", [
    {v:"save", label:"Save and close", primary:true}, {v:"discard", label:"Discard changes", danger:true}], {title:"Unsaved changes"});
  if(v === "save"){
    // v347: a Save pressed just before may still be running (weak signal): it was taken for a refusal and
    // the drawing stayed open without a word. What it saved is saved; only what came after it is saved now.
    while(E.saving) await new Promise(r => setTimeout(r, 120));
    return E.dirty ? await dwSave() : true;
  }
  if(v === "discard"){ try{ localStorage.removeItem(_dwDraftKey(E.id)); }catch(e){} return true; }
  return false;
}
window.dwClose = async function(fromBack){
  const E = _dwE; if(!E) return;
  if(!await dwCloseAsk()){ if(fromBack){ try{ history.pushState({dwEd:E.id}, ""); }catch(e){} } return; }
  dwEdDestroy(fromBack);
};
function dwEdDestroy(fromBack){
  const E = _dwE; if(!E) return;
  if(E.qr){ linkKeep("dwg"); dwQrStrip(); }      // v375: opened from a printed code, and closed now
  if(E.wl && typeof dwWlAway === "function") dwWlAway();      // v370
  dwSheetClose();
  if(typeof dw3dClose === "function" && document.getElementById("dw3d")) dw3dClose(true);
  try{ window.removeEventListener("resize", E._resize); }catch(e){}
  try{ E.els.root.remove(); }catch(e){}
  document.body.classList.remove("dw-lock");
  _dwE = null;
  if(E.pushed && !fromBack){ try{ if(history.state && history.state.dwEd) history.back(); }catch(e){} }
  try{ render(); }catch(e){}
}
// Android's back button closes a panel, then the editor (asking first if
// there is unsaved work) — never the app behind it.
window.addEventListener("popstate", () => {
  // the 3D view closing itself steps back over its own history entry
  if(window._dwSkipPop){ window._dwSkipPop = false; return; }
  if(typeof _dw3 !== "undefined" && _dw3 && _dw3.bl && document.getElementById("dw3d")){ dw3dClose(true); return; }      // v345: the building in 3D lies over its window
  if(typeof dwLayPop === "function" && dwLayPop()) return;      // v341: a full-screen tool over the editor
  const E = _dwE; if(!E) return;
  // v347: the profile of a linked asset lies over the drawing: Back did nothing to be seen, and the next one closed the drawing under it
  if(window._profile && typeof closeProfile === "function"){ closeProfile(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }
  if(document.getElementById("dw3d")){ if(typeof dw3dClose === "function") dw3dClose(true); return; }
  if(document.getElementById("dwSheet")){ dwSheetClose(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }
  dwEdCommit();                                  // v342: keep what was typed before the panel goes
  if(E.mode === "wlrev" && typeof dwWlCancel === "function"){ if(E.wl && E.wl.ck) dwWlCk(-1); else dwWlCancel(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }      // v349
  if(E.mode === "dvrev" && typeof dwDvEnd === "function"){ if(E.dv && E.dv.ck) dwDvCk(-1); else dwDvEnd(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }      // v350
  if(E.tmp){ dwEdCancelTmp(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }
  if(E.tb === "cad" && ((E.cs || []).length || E.ct)){ dwCadClear(); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }
  if(E.sel || E.mode !== (E.tb === "cad" ? "cselect" : "select")){ E.sel = null; dwSetMode("select"); try{ history.pushState({dwEd:E.id}, ""); }catch(e){} return; }
  dwClose(true);
});
// Data arriving while the editor is open.
function dwOnData(col){
  if(col === "drawings" && typeof dwBldOnData === "function") dwBldOnData();      // v347: the building's window follows
  const E = _dwE; if(!E) return;
  if(col === "drawingMarks"){
    if(E.view.status || (typeof dwPnOf === "function" && E.view.pn !== false && !E.g && !E.tmp && (E.pnN || dwPnOf(E.id).length))){ E.pnN = typeof dwPnOf === "function" ? dwPnOf(E.id).length : 0; dwEdRenderContent(); }      // v355: a note someone else added, or closed
    if(E.sel && E.sel.t === "item") dwEdPanelSoon(true);      // v342: never under a press or while a note is typed
    return;
  }
  if(col === "drawings"){
    const cur = (state.drawings || []).find(x => x.id === E.id);
    if(!cur){ toast("This drawing was deleted"); E.dirty = false; dwEdDestroy(); return; }
    if(E.saving) return;                         // v342: this device's own save coming back (Save with nothing changed left the drawing "Unsaved")
    // v342: the server took the last save back (refused after the app had moved
    // on): the drawing on the screen is the only copy, so it stays, unsaved
    if(E.prevAt != null && E.prevAt !== E.baseAt && String(cur.updatedAt || "") === String(E.prevAt)){
      E.baseAt = E.prevAt; E.prevAt = null;
      dwEdChanged({noRender:true});
      toast("⚠ The server did not accept the last save. Your drawing is still here and marked Unsaved", 7000);
      return;
    }
    // someone else saved and nothing here is unsaved: follow their version
    if(!E.dirty && !E.g && !E.tmp && String(cur.updatedAt || "") !== String(E.baseAt || "")){
      // v347: not under Drawing settings or a rack's, box's or pole's window: settings filled in before their save
      // wrote the old title, status and scale over theirs without a question, and a rack's rows no longer matched
      // its equipment. Their version comes in when the window closes (dwSheetClose, 27).
      if(E.canEdit && document.querySelector("#dwSheet #dwSTitle, #dwSheet .dw-rack")){ E.wait = true; return; }
      const bgChanged = (cur.bg && cur.bg.fid) !== (E.d.bg && E.d.bg.fid), d0 = E.d;
      E.d = _dwDefaults(dwClone(cur)); E.baseAt = cur.updatedAt || ""; E.baseBg = (cur.bg && cur.bg.fid) || "";
      E.undo = []; E.redo = [];                  // v342: a step back led to the copy before theirs, and saving it dropped their work
      if(E.sel && !_dwSelObj()) E.sel = null;
      dwEdTitle(); dwEdRenderContent();
      if(bgChanged) dwEdLoadBg(); else _dwLookSync(d0);
      dwEdPanelSoon(true);                       // v347: never under a press or while a field is typed in; and the panel of something they deleted goes too
    }
  }
}
// A new background arrives while the drawing is open: it joins the working
// copy and is saved with it.
// v385: what the plan under a drawing is called where its walls and devices are read
function dwPlanNm(d){ const b = d && d.bg; return !b ? "plan" : b.kind === "img" ? "picture" : b.scan ? "scanned plan" : b.pdf || b.kind === "pdf" ? "PDF plan" : "AutoCAD plan"; }
function dwEdApplyBg(did, bg, x){
  const E = _dwE;
  if(!E || E.id !== did) return false;
  const old = E.d.bg;
  dwEdBegin();
  E.d.bg = bg; E.d.org = x.org || [0, 0]; E.d.units = x.units || "";
  if(x.bgMode === "color" || x.bgMode === "gray") E.d.bgMode = x.bgMode;   // v306
  delete E.d.cad; if(x.cad) E.d.cad = x.cad;          // v299: edits belonged to the old background; v385: the same plan, moved
  dwSymBack(E.d); if(x.many) dwSymFor(E.d, x.many);   // v350
  if(E.tb === "cad"){ E.cs = []; E.ct = null; }
  if(x.upm > 0 || !E.d.cal) E.d.upm = x.upm || 0;
  if(x.upm > 0) delete E.d.cal;
  E.bg = null;
  if(E.wl) E.wl = null;
  if(E.mode === "wlrev" || E.mode === "dvrev") dwSetMode("select");
  if(typeof dwWlOffer === "function") dwWlOffer(did);      // v349
  dwEdChanged();
  dwEdFit();
  dwEdLoadBg();
  dwSave(true).then(ok => {
    if(!(ok && old && old.fid && old.fid !== bg.fid && !dwFileInUse(old.fid, did))) return;
    if(_dwBgFid(E) === old.fid) return;                // v342: Undo was pressed while it was being saved
    dwFileDel(old.fid, old.parts);
    // v342: the old plan's file is gone, so Undo must not go back to it (the drawing was then saved without a plan)
    const has = t => t.includes(old.fid);
    E.undo = E.undo.slice(E.undo.reduce((n, t, i) => has(t) ? i + 1 : n, 0)); E.redo = E.redo.filter(t => !has(t));
    if(_dwE === E) dwEdSaveState();
  });
  return true;
}

// v342: a field reports its value when it loses the focus. On a phone a tap on
// the plan chose the next device first, so a tag, an IP address or a site note
// typed for one device was written on the one tapped after it. The field is
// closed (and its value stored) before anything else is chosen.
function dwEdCommit(){
  const E = _dwE, a = document.activeElement;
  if(E && E.els && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && E.els.root.contains(a)) try{ a.blur(); }catch(e){}
}
["pointerup", "pointercancel"].forEach(n => window.addEventListener(n, () => { if(_dwE){ _dwE.press = false; _dwE.pressAt = Date.now(); } }, true));
function _dwPanelTyping(){ const E = _dwE, a = document.activeElement; return !!(E && E.els && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && E.els.panel.contains(a)); }
// v342: draw the panel again without taking a button from under a press: a
// value stored as its field is left (by pressing a button beside it) rebuilt
// the panel in the middle of that press, and the button did nothing.
// `data`: news from elsewhere, which also waits while something is being typed.
function dwEdPanelSoon(data){
  const E = _dwE; if(!E) return;
  if(!data && !E.press && Date.now() - (E.pressAt || 0) > 600) return dwEdPanel();
  if(!data) E._psNow = true;
  if(E._ps) return;
  const go = () => {
    E._ps = 0;
    if(_dwE !== E) return;
    if(E.press || E.g || (!E._psNow && _dwPanelTyping())){ E._ps = setTimeout(go, 120); return; }
    E._psNow = false;
    dwEdPanel();
  };
  E._ps = setTimeout(go, 0);
}

// ── Pointer input ────────────────────────────────────────────────────────────
function _dwPt(ev){ const r = _dwE.els.svg.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
function _dwSegDist(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function _dwInPoly(x, y, p){
  let inside = false;
  for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if(((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
  }
  return inside;
}
function _dwHit(w, tolPx){
  const E = _dwE, d = E.d, Db = _dwDb(), tol = (tolPx || 14) / E.s;
  if(typeof dwArchHitTest === "function"){ const ah = dwArchHitTest(w, tolPx); if(ah !== undefined) return ah; }
  let best = null, bd = Infinity;
  const ground = [];      // v329: ground areas and the inside of a carport are picked last, the smallest first
  for(const it of d.items){
    if(!_dwSysOn(dwSysOf(it))) continue;
    const K = dwKind(it.k); if(!K) continue;
    let dist;
    const F = dwFoot(it, d);
    if(F){
      const hw = F.hw, hd = F.hd;
      const a = -(Number(it.a) || 0) * Math.PI / 180, dx = w[0] - F.x, dy = w[1] - F.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      const inside = Math.abs(lx) <= hd + tol && Math.abs(ly) <= hw + tol;
      const bnd = typeof dwHitEdgeOnly === "function" && dwHitEdgeOnly(it);   // a site boundary is only its line
      if(K.under || K.edge){
        if(!inside || (typeof dwRdMiss === "function" && dwRdMiss(it, lx / (dwUpm(d) || 1), ly / (dwUpm(d) || 1)))) continue;      // v348: the empty corner beside a road curve is not the road
        if(K.edge || bnd){
          // a carport is picked by its edges and its columns; its inside lets the cables and devices under it be picked
          const e = Math.max(tol, 0.4 * (dwUpm(d) || 1));
          const nearCol = typeof dwPkColPts === "function" && dwPkColPts(it, d).some(q => Math.hypot(w[0] - q.x, w[1] - q.y) <= e);
          if(nearCol || Math.abs(lx) >= hd - e || Math.abs(ly) >= hw - e){ dist = tol * 0.5; if(dist < bd){ bd = dist; best = {t:"item", id:it.id}; } continue; }
        }
        if(!bnd) ground.push({id:it.id, area:hd * hw});
        continue;
      }
      dist = inside ? Math.hypot(lx, ly) * 0.25 : Infinity;
    } else {
      const pos = dwEdItemPos(it);
      dist = Math.hypot(w[0] - pos[0], w[1] - pos[1]) - dwItR(it, Db) * (K.door ? 1.7 : K.pole ? 1 : 1.05);
      if(dist > tol) dist = Infinity;
    }
    if(dist < bd){ bd = dist; best = {t:"item", id:it.id}; }
  }
  if(best) return best;
  if(E.view.cab) for(const c of d.cables){
    if(!dwCabOn(c, d, E.view)) continue;
    const p = c.pts || [];
    for(let i = 2; i < p.length; i += 2){
      const dd = _dwSegDist(w[0], w[1], p[i - 2], p[i - 1], p[i], p[i + 1]);
      if(dd <= tol && dd < bd){ bd = dd; best = {t:"cable", id:c.id}; }
    }
  }
  if(best) return best;
  if(E.view.tray !== false && typeof dwMepTrayHit === "function"){ const ti = dwMepTrayHit(w, tol); if(ti) return {t:"tray", id:ti}; }
  if(E.view.notes) for(const n of d.notes){
    if(n.tn){ const b = dwTnBox(n, d); if(b && w[0] >= b[0] - tol && w[0] <= b[2] + tol && w[1] >= b[1] - tol && w[1] <= b[3] + tol) return {t:"note", id:n.id}; continue; }      // v376: the section of a trench
    const h = dwTxtH(d) * (Number(n.sz) || 1), lines = String(n.s || "").split("\n");
    const wd = h * 0.6 * Math.max(...lines.map(s => s.length), 1);
    if(w[0] >= n.x - tol && w[0] <= n.x + wd + tol && w[1] <= n.y + h + tol && w[1] >= n.y - h * 1.45 * (lines.length - 1) - tol) return {t:"note", id:n.id};
  }
  if(ground.length){ ground.sort((A, B) => A.area - B.area); return {t:"item", id:ground[0].id}; }
  if(E.view.zones) for(const z of d.zones.slice().reverse()){
    const p = z.pts || [];
    if(p.length >= 6 && _dwInPoly(w[0], w[1], p)) return {t:"zone", id:z.id};
  }
  if(!E.canEdit && typeof dwArchHit === "function") return dwArchHit(w, tolPx);
  return null;
}
function _dwHitHandle(sp){
  const E = _dwE; let best = null, bd = Infinity;                 // v348: the nearest one, now that there are several side by side
  for(const h of dwEdHandles()){
    const s = dwW2S(h.x, h.y);
    const r = Math.hypot(s[0] - sp[0], s[1] - sp[1]);
    if(r > (h.k === "mid" ? 13 : h.k === "rz" || h.k === "sz" ? DW_RZ_HIT : 18)) continue;
    if(h.cx != null && !h.far){ const c = dwW2S(h.cx, h.cy); if(Math.hypot(c[0] - sp[0], c[1] - sp[1]) < r) continue; }      // v342: nearer the middle is a move, not a turn
    if(r < bd){ bd = r; best = h; }
  }
  return best;
}
// The device a cable end should snap to.
function _dwSnapItem(w){
  const E = _dwE, d = E.d, Db = _dwDb();
  let best = null, bd = Infinity;
  d.items.forEach(it => {
    if(!dwKind(it.k)) return;
    const pos = dwKind(it.k).rack ? [it.x, it.y] : dwEdItemPos(it), dd = Math.hypot(w[0] - pos[0], w[1] - pos[1]), tol = Math.max(dwItR(it, Db) * 1.3, 16 / E.s);
    if(dd < tol && dd < bd){ bd = dd; best = {id:it.id, pos}; }
  });
  return best;
}
// v319: the angle lock. A new segment keeps to 0°/90° (the default), to every
// 45° or every 15°, or goes free. Walls, cables, gas pipes, trays, conduits,
// zones and the CAD Line tool all follow it.
const DW_ANG_LOCK = [["90", "0° / 90°"], ["45", "Every 45°"], ["15", "Every 15°"], ["free", "Free"]];
const _DW_PREF_KEY = "girek.dw.prefs";
function dwPrefsLoad(E){
  let p = {};
  try{ p = JSON.parse(localStorage.getItem(_DW_PREF_KEY) || "{}") || {}; }catch(e){}
  if(DW_ANG_LOCK.some(x => x[0] === p.ang)) E.angLock = p.ang;
  if(p.drag === false) E.dragPlace = false;
  E.ortho = E.angLock !== "free";
}
function _dwPrefsKeep(){
  const E = _dwE; if(!E) return;
  try{ localStorage.setItem(_DW_PREF_KEY, JSON.stringify({ang:E.angLock, drag:E.dragPlace !== false})); }catch(e){}
}
function dwAngStep(){
  const E = _dwE; if(!E) return 0;
  const v = E.angLock == null ? (E.ortho === false ? "free" : "90") : E.angLock;
  if(E.ortho === false || v === "free") return 0;
  return Number(v) > 0 ? Number(v) : 90;
}
// The point on the nearest locked direction from `from`, at the same distance.
function dwAngSnap(from, p, step){
  const st = step == null ? dwAngStep() : step;
  if(!(st > 0) || !from) return p;
  const dx = p[0] - from[0], dy = p[1] - from[1], L = Math.hypot(dx, dy);
  if(!(L > 0)) return p;
  const a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI / st) * st * Math.PI / 180;
  const c = Math.abs(Math.cos(a)) < 1e-12 ? 0 : Math.cos(a), s = Math.abs(Math.sin(a)) < 1e-12 ? 0 : Math.sin(a);
  return [from[0] + c * L, from[1] + s * L];
}
window.dwSetAngLock = function(v){
  const E = _dwE; if(!E || !DW_ANG_LOCK.some(x => x[0] === v)) return;
  E.angLock = v; E.ortho = v !== "free";
  _dwPrefsKeep();
  dwEdRenderTmp(); dwEdModeHint();
};
window.dwSetDragPlace = function(on){
  const E = _dwE; if(!E) return;
  E.dragPlace = !!on; _dwPrefsKeep(); dwEdModeHint();
  if(typeof toast === "function") toast(E.dragPlace ? "Drag with one finger to place the next point" : "Tap to place each point (one finger pans)");
};
// The angle lock and the drag switch for every hint bar that draws lines.
function dwAngSel(){
  const E = _dwE; if(!E) return "";
  const v = E.angLock == null ? (E.ortho === false ? "free" : "90") : (E.ortho === false ? "free" : E.angLock);
  const sel = `<select aria-label="Angle lock" title="Angle lock" onchange="dwSetAngLock(this.value)">${DW_ANG_LOCK.map(x => `<option value="${x[0]}" ${x[0] === v ? "selected" : ""}>📐 ${x[1]}</option>`).join("")}</select>`;
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const drag = touch ? `<button type="button" title="Drag to place, or tap only" onclick="dwSetDragPlace(${E.dragPlace === false ? "true" : "false"})">${E.dragPlace === false ? "👆 Tap" : "☝ Drag"}</button>` : "";
  return sel + drag;
}
// Cables, pipes, trays and zones keep to the angle lock.
function _dwOrtho(pts, p){
  if(pts.length < 2) return p;
  return dwAngSnap([pts[pts.length - 2], pts[pts.length - 1]], p);
}
// v319: drawing with one finger. While a line is being drawn on a phone, one
// finger drags the next point (shown a little above the finger so it stays in
// sight) and lifting places it. Two fingers still pan and zoom.
const DW_DRAG_LIFT = 70;
function _dwDragDrawing(){
  const E = _dwE; if(!E || !E.canEdit || E.dragPlace === false) return false;
  const T = E.tmp, n = T && T.pts ? T.pts.length : 0;
  if(E.tb === "cad") return !!(E.kt && E.kt.k === "cline" && E.kt.pts && E.kt.pts.length && typeof DW_KMODES !== "undefined" && DW_KMODES.has(E.mode));
  if(E.tb === "arch") return !!(T && n && ((E.mode === "wall" && (T.kind === "wall" || T.kind === "wrect")) || (E.mode === "dim" && T.kind === "dim" && n < 4) || (E.mode === "grid" && T.kind === "grid")));
  return !!(T && n && ((E.mode === "cable" && T.kind === "cable") || (E.mode === "tray" && T.kind === "tray") || (E.mode === "measure" && T.kind === "measure") || (E.mode === "zone" && T.kind === "zone")));
}
function _dwDragHover(g, p){
  const E = _dwE, w = dwS2W(p[0], p[1] - DW_DRAG_LIFT);
  g.lw = w; g.lp = [p[0], p[1] - DW_DRAG_LIFT];
  if(E.tb === "cad" && typeof dwCadHover === "function") dwCadHover(w);
  else { E.hover = w; dwEdRenderTmp(); }
}
// The aim mark above the finger.
function _dwDragMarkSVG(){
  const E = _dwE, g = E && E.g;
  if(!g || g.k !== "dplace" || !g.lw) return "";
  const o = dwOrigin(E.d), px = 1 / E.s, x = g.lw[0] - o[0], y = g.lw[1] - o[1], r = 12 * px, N = _dwN;
  return `<g class="dw-aim"><circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" fill="none" stroke="#1565C0" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="M${N(x - r * 1.6)} ${N(y)}H${N(x - r * 0.4)}M${N(x + r * 0.4)} ${N(y)}H${N(x + r * 1.6)}M${N(x)} ${N(y - r * 1.6)}V${N(y - r * 0.4)}M${N(x)} ${N(y + r * 0.4)}V${N(y + r * 1.6)}" stroke="#1565C0" stroke-width="1.5" vector-effect="non-scaling-stroke"/></g>`;
}
function _dwDown(ev){
  const E = _dwE; if(!E) return;
  dwEdCommit();                                  // v342: what was typed belongs to the item it was typed for
  if(ev.button > 0 && ev.pointerType === "mouse"){ if(ev.button === 1){ ev.preventDefault(); } else return; }
  ev.preventDefault();
  try{ E.els.svg.setPointerCapture(ev.pointerId); }catch(e){}
  const p = _dwPt(ev);
  E.ptr.set(ev.pointerId, p);
  if(E.ptr.size === 2){
    if(E.g && E.g.began) _dwDragDone(E.g);       // v342: a second finger in the middle of a move: the move counts (it stayed "Saved" and was lost on closing)
    const [a, b] = [...E.ptr.values()];
    E.g = {k:"pinch", d0:Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), m0:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0:E.s, tx0:E.tx, ty0:E.ty, moved:true};
    return;
  }
  if(E.ptr.size > 2) return;
  const w = dwS2W(p[0], p[1]);
  const g = {k:"tap", sx:p[0], sy:p[1], w, moved:false, tx0:E.tx, ty0:E.ty, mouse:ev.pointerType === "mouse", mid:ev.button === 1};
  if(g.mid){ g.k = "pan"; g.moved = true; }
  else if(!g.mouse && _dwDragDrawing()){ g.k = "dplace"; }       // v319
  else if(E.mode === "select" && E.canEdit){
    const h = _dwHitHandle(p);
    if(h){ g.k = h.k === "rz" || h.k === "sz" ? h.k : /^a/.test(h.k) ? "ahdl" : h.k === "rot" ? "rot" : "vtx"; g.h = h; }
    else {
      const hit = _dwHit(w, g.mouse ? 10 : 14);
      const isSel = hit && E.sel && hit.t === E.sel.t && hit.id === E.sel.id;
      if(hit && (hit.t === "item" || hit.t === "note") && (isSel || g.mouse)){ g.k = "drag"; g.hit = hit; }
      else if(hit && typeof dwArchIsSel === "function" && dwArchIsSel(hit.t) && E.tb === "arch" && (isSel || g.mouse)){ g.k = "adrag"; g.hit = hit; }
    }
  }
  else if(E.tb === "cad" && E.canEdit && typeof dwCadDown === "function") dwCadDown(g, p, w);   // v299
  E.g = g;
}
function _dwMove(ev){
  const E = _dwE; if(!E) return;
  const p = _dwPt(ev);
  if(E.ptr.has(ev.pointerId)) E.ptr.set(ev.pointerId, p);
  const g = E.g;
  if(!g){
    if(ev.pointerType === "mouse" && typeof dwCadWantsHover === "function" && dwCadWantsHover()){ dwCadHover(dwS2W(p[0], p[1])); return; }
    if((E.tmp || (typeof dwArchWantsHover === "function" && dwArchWantsHover())) && ev.pointerType === "mouse"){ E.hover = dwS2W(p[0], p[1]); dwEdRenderTmp(); }
    return;
  }
  if(g.k === "pinch"){
    if(E.ptr.size < 2) return;
    const [a, b] = [...E.ptr.values()];
    const dd = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = Math.max(1e-7, Math.min(1e7, g.s0 * dd / g.d0));
    const wx = (g.m0[0] - g.tx0) / g.s0, wy = (g.ty0 - g.m0[1]) / g.s0;
    E.s = s; E.tx = m[0] - s * wx; E.ty = m[1] + s * wy;
    dwEdApplyView();
    return;
  }
  const dx = p[0] - g.sx, dy = p[1] - g.sy;
  if(!g.moved && Math.hypot(dx, dy) < (g.mouse ? 4 : 8)) return;
  if(g.k === "dplace"){ g.moved = true; _dwDragHover(g, p); return; }     // v319
  const w = dwS2W(p[0], p[1]);
  if(!g.moved){
    g.moved = true;
    if(g.k === "tap") g.k = "pan";
    else if(g.k === "cbox"){}                       // v299: an area pick changes nothing
    else {
      dwEdBegin(); g.began = true;
      if(g.k === "cdrag") dwCadDragStart(g);
      if(g.k === "drag"){ E.sel = {t:g.hit.t, id:g.hit.id}; g.off = _dwDragOffset(g.hit, g.w); }
      if(g.k === "adrag"){ E.sel = {t:g.hit.t, id:g.hit.id}; dwArchDragStart(g); }
      if(g.k === "ahdl") dwArchHandleStart(g);
      if(g.k === "rz") dwRzStart(g);                // v348: a side is pulled
      if(g.k === "sz") dwSzStart(g);                // v353
      if(g.k === "vtx" && g.h.k === "mid") _dwInsertVertex(g.h);
    }
  }
  if(g.k === "pan"){ E.tx = g.tx0 + dx; E.ty = g.ty0 + dy; dwEdApplyView(); }
  else if(g.k === "adrag") dwArchDragTo(g, w);
  else if(g.k === "ahdl") dwArchHandleTo(g, w);
  else if(g.k === "drag") _dwDragTo(g, w);
  else if(g.k === "rot") _dwRotateTo(g, w, ev.shiftKey);
  else if(g.k === "rz") dwRzTo(g, w, ev.shiftKey);
  else if(g.k === "sz") dwSzTo(g, w, ev.shiftKey);
  else if(g.k === "vtx") _dwVertexTo(g, w);
  else if(g.k === "cbox") dwCadBoxTo(g, w);
  else if(g.k === "cdrag") dwCadDragTo(g, w);
  if(E.tmp){ E.hover = w; dwEdRenderTmp(); }
}
function _dwUp(ev){
  const E = _dwE; if(!E) return;
  E.ptr.delete(ev.pointerId);
  const g = E.g;
  if(!g) return;
  if(g.k === "pinch"){
    if(E.ptr.size === 0){ E.g = null; dwEdKeepView(); }
    else { const q = [...E.ptr.values()][0]; E.g = {k:"pan", sx:q[0], sy:q[1], tx0:E.tx, ty0:E.ty, moved:true}; }
    return;
  }
  if(E.ptr.size > 0) return;
  E.g = null;
  if(ev.type === "pointercancel"){ if(g.k === "cbox" || g.k === "cdrag"){ E.ct = null; dwEdRenderTmp(); } if(g.k === "dplace"){ E.hover = null; dwEdRenderTmp(); }
    if(g.began){ if(g.k === "cdrag") dwEdChanged(); else _dwDragDone(g); }      // v347: a move the phone cuts short (its own edge swipe) is a move all the same: a cable's end taken off a device stayed tied to it
    return; }
  if(!g.moved){
    if(g.k === "ahdl") return;
    if(g.k === "rz") return dwRzAsk(g.h);          // v348: a tap on a square asks for the number
    if(g.k === "sz") return dwSzTap();
    if(g.k === "vtx" && g.h && g.h.k === "vtx") return _dwRemoveVertex(g.h);
    if(g.k === "vtx" && g.h && g.h.k === "mid"){ dwEdBegin(); _dwInsertVertex(g.h); dwEdChanged(); dwEdPanel(); return; }
    return _dwTap(g);
  }
  if(g.k === "cbox"){ dwCadBoxEnd(g); return; }
  if(g.k === "dplace"){                            // v319: lifting the finger places the point it aimed at
    if(!g.lw) return;
    E.lastTap = null;
    _dwTap({k:"tap", sx:g.lp[0], sy:g.lp[1], w:g.lw, moved:false, mouse:false, drag:true});
    E.lastTap = null;
    return;
  }
  if(g.began) _dwDragDone(g);
  if(g.k === "pan") dwEdKeepView();
}
function _dwDragDone(g){
  if(g.k === "cdrag") dwCadDragEnd(g);
  if(g.k === "vtx") _dwVertexDone(g);
  if(g.k === "adrag" || g.k === "ahdl") dwArchDragEnd(g);
  if(g.k === "rz") dwRzEnd(g);
  if(g.k === "sz") dwSzEnd(g);
  if(g.k === "drag" && g.hit && g.hit.t === "item" && typeof dwCamHMoved === "function") dwCamHMoved(_dwE.d.items.find(x => x.id === g.hit.id), _dwE.d);     // v346
  dwEdChanged();
  const pn = _dwE.els && _dwE.els.panel, open = !pn || pn.classList.contains("on"); dwEdPanel(); if(!open) dwEdSeeSel();
}
function _dwWheel(ev){
  const E = _dwE; if(!E) return;
  ev.preventDefault();
  const p = _dwPt(ev);
  const k = Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0016));
  dwZoomBy(k, p[0], p[1]);
}

// ── Dragging ──
function _dwDragOffset(hit, w){
  const E = _dwE;
  if(hit.t === "item"){ const it = E.d.items.find(x => x.id === hit.id); if(it) return [it.x - w[0], it.y - w[1]]; }
  if(hit.t === "note"){ const n = E.d.notes.find(x => x.id === hit.id); if(n) return [n.x - w[0], n.y - w[1]]; }
  return [0, 0];
}
function _dwDragTo(g, w){
  const E = _dwE, d = E.d;
  if(g.hit.t === "note"){
    const n = d.notes.find(x => x.id === g.hit.id); if(!n) return;
    n.x = dwRound(w[0] + g.off[0], 4); n.y = dwRound(w[1] + g.off[1], 4);
    dwEdRenderContent(); return;
  }
  const it = d.items.find(x => x.id === g.hit.id); if(!it) return;
  if(it.p && it.p.host){ if(!g.told){ g.told = true; dwEdHint("This door set sits on a drawn door — move the door in Build and it follows", 3000); } return; }
  // a camera on a pole turns around it instead of leaving it
  if(it.p && it.p.pole){ const c = dwItemCenter(it, d); it.a = _dwSnapAng(Math.atan2(w[1] - c[1], w[0] - c[0]) * 180 / Math.PI, 5); dwEdRenderContent(); return; }
  it.x = dwRound(w[0] + g.off[0], 4); it.y = dwRound(w[1] + g.off[1], 4);
  // cables attached to it follow
  const ids = new Set([it.id]);
  // v342: and what stands on a pole goes with the pole: its cameras' cables stayed
  // behind, and a camera taken off the pole jumped back to where the pole was first
  if((dwKind(it.k) || {}).pole) d.items.forEach(x => { if(x.p && x.p.pole === it.id && x !== it){ x.x = it.x; x.y = it.y; ids.add(x.id); } });
  _dwCabFollow(d, ids, it.x, it.y);
  _dwMovePaint(ids);
}
// The ends of the cables fixed to these devices go to x, y with them.
function _dwCabFollow(d, ids, x, y){
  (d.cables || []).forEach(c => {
    if(!c.pts || c.pts.length < 4) return;
    if(ids.has(c.from)){ c.pts[0] = x; c.pts[1] = y; }
    if(ids.has(c.to)){ c.pts[c.pts.length - 2] = x; c.pts[c.pts.length - 1] = y; }
  });
}
// v342: on a big drawing only what moves is drawn again while the finger is down
// (the device, what stands on it, their cables and the camera views); lifting it
// draws everything. All 1500 devices were redrawn for every step of a drag.
function _dwMovePaint(ids){
  const E = _dwE, d = E.d, V = E.view, o = dwOrigin(d), Db = _dwDb();
  if(d.items.length < 200 || V.det || V.clash) return dwEdRenderContent();
  const at = (g, k, id) => { for(const n of g.children) if(n.getAttribute(k) === id) return n; return null; }, svg = L => L.map(P => _dwPrimSVG(P, o, 2.6)).join("");
  dwHoldScale([d, Db], () => {
    d.items.forEach(it => {
      if(!ids.has(it.id)) return;
      const g = at(E.els.items, "data-i", it.id) || (E.els.under && at(E.els.under, "data-i", it.id));
      if(g) g.innerHTML = svg(dwItemPrims(it, Db, {color:V.status ? DW_MARK[dwStatusOf(d.id, it.id)].c : undefined, label:V.lbl}));
    });
    if(V.cab) d.cables.forEach(c => { if(ids.has(c.from) || ids.has(c.to)){ const g = at(E.els.cab, "data-c", c.id); if(g) g.innerHTML = svg(dwCablePrims(c, d, {label:V.lbl})); } });
    if(V.cov && dwUpm(d) && d.items.some(it => ids.has(it.id) && (dwKind(it.k) || {}).cam)) E.els.cov.innerHTML = _dwCovHTML(d, o);
  });
  dwEdRenderSel();
}
function _dwCovHTML(d, o){
  return d.items.filter(it => dwKind(it.k) && dwKind(it.k).cam && _dwSysOn("cctv") && !(it.p && it.p.nocov))
    .map(it => dwCovPrims(it, d).map(P => _dwPrimSVG(P, o, 2.6)).join("")).join("");
}
function _dwSnapAng(a, step){ a = ((a % 360) + 360) % 360; return step ? Math.round(a / step) * step % 360 : dwRound(a, 1); }
function _dwRotateTo(g, w, fine){
  const E = _dwE, it = _dwSelObj(); if(!it || E.sel.t !== "item") return;
  const K = dwKind(it.k), c = K && K.rack ? [it.x, it.y] : dwItemCenter(it, E.d);
  it.a = _dwSnapAng(Math.atan2(w[1] - c[1], w[0] - c[0]) * 180 / Math.PI, fine ? 1 : 5);
  _dwMovePaint(new Set([it.id]));
}
function _dwInsertVertex(h){
  const obj = _dwSelObj(); if(!obj) return;
  obj.pts.splice((h.i + 1) * 2, 0, h.x, h.y);
  h.k = "vtx"; h.i = h.i + 1;
}
function _dwVertexTo(g, w){
  const E = _dwE, obj = _dwSelObj(); if(!obj) return;
  let p = w;
  if(E.sel.t === "cable"){
    const n = obj.pts.length / 2;
    if(g.h.i === 0 || g.h.i === n - 1){ const s = _dwSnapItem(w); if(s) p = s.pos; }
  }
  obj.pts[g.h.i * 2] = dwRound(p[0], 4); obj.pts[g.h.i * 2 + 1] = dwRound(p[1], 4);
  dwEdRenderContent();
}
function _dwVertexDone(g){
  const E = _dwE, obj = _dwSelObj(); if(!obj || E.sel.t !== "cable") return;
  const n = obj.pts.length / 2, w = [obj.pts[g.h.i * 2], obj.pts[g.h.i * 2 + 1]];
  if(g.h.i === 0 || g.h.i === n - 1){
    const s = _dwSnapItem(w);
    if(g.h.i === 0) obj.from = s ? s.id : ""; else obj.to = s ? s.id : "";
  }
}
function _dwRemoveVertex(h){
  const E = _dwE, obj = _dwSelObj(); if(!obj) return;
  const min = E.sel.t === "zone" ? 3 : 2;
  if(obj.pts.length / 2 <= min) return toast(`A ${E.sel.t} keeps at least ${min} points`);
  dwEdBegin();
  obj.pts.splice(h.i * 2, 2);
  if(E.sel.t === "cable"){ if(h.i === 0) obj.from = ""; if(h.i === obj.pts.length / 2) obj.to = ""; }
  dwEdChanged(); dwEdPanel();
  dwEdHint("Point removed — Undo brings it back", 2500);
}

// ── Taps, by mode ──
function _dwTap(g){ return _dwGuard(() => _dwTapRun(g)); }   // v312
function _dwTapRun(g){
  const E = _dwE, w = g.w, now = Date.now();
  const dbl = E.lastTap && now - E.lastTap.t < 330 && Math.hypot(g.sx - E.lastTap.x, g.sy - E.lastTap.y) < 26;
  E.lastTap = {t:now, x:g.sx, y:g.sy};
  if(typeof dwPnTap === "function" && dwPnTap(g)) return;      // v355: a handover note
  if(E.tb === "cad" && typeof DW_CMODES !== "undefined" && DW_CMODES.has(E.mode) && dwCadTap(g, dbl)) return;   // v299
  switch(E.mode){
    case "select": {
      const hit = _dwHit(w);
      E.sel = hit ? {t:hit.t, id:hit.id} : null;
      dwEdRenderSel(); dwEdPanel();
      if(hit){ _dwKeepSeen(g.sx, g.sy); dwEdSeeSel(); }
      if(hit && typeof dwRzHint === "function") dwRzHint();      // v348
      break;
    }
    case "place": dwPlaceAt(w); break;
    case "dvrev": if(typeof dwDvTap === "function") dwDvTap(g); break;      // v350
    case "cable":
      if(dbl && E.tmp && E.tmp.pts.length >= 4) return dwFinishTmp();
      dwAddTmpPoint("cable", w); break;
    case "tray":
      if(dbl && E.tmp && E.tmp.pts.length >= 4) return dwFinishTmp();
      dwAddTmpPoint("tray", w); break;
    case "zone":
      if(E.zoneShape === "rect"){ dwAddTmpPoint("zone", w, true); if(E.tmp && E.tmp.pts.length >= 4) dwFinishTmp(); }
      else { if(dbl && E.tmp && E.tmp.pts.length >= 6) return dwFinishTmp(); dwAddTmpPoint("zone", w); }
      break;
    case "measure":
      if(dbl && E.tmp && E.tmp.pts.length >= 4){ E.tmp = null; dwEdRenderTmp(); dwEdModeHint(); return; }
      dwAddTmpPoint("measure", w); break;
    case "cal":
      dwAddTmpPoint("cal", w, true);
      if(E.tmp && E.tmp.pts.length >= 4) dwCalibrateAsk();
      break;
    case "text": dwAddNote(w); break;
    case "pdfit": if(typeof dwPdTap === "function") dwPdTap(w); break;      // v385
    default: if(typeof dwArchTap === "function" && DW_AMODES.has(E.mode)) dwArchTap(g, dbl);
  }
}
// v342: the panel opens over the lower half of a phone (the right side of a
// computer): what was just tapped there was hidden by its own panel, with its
// turning handle. The plan moves so that it stays in sight.
function _dwKeepSeen(sx, sy){
  const E = _dwE; if(!E || !E.els.panel.classList.contains("on")) return;
  const s = E.els.svg.getBoundingClientRect(), p = E.els.panel.getBoundingClientRect(), x = s.left + sx, y = s.top + sy, m = 34;
  if(!(p.width > 0) || x < p.left - m || x > p.right || y < p.top - m) return;
  if(p.left - s.left > 120){ if(y <= p.bottom) E.tx -= x - (s.left + (p.left - s.left) * 0.6); else return; }
  else E.ty -= y - (s.top + (p.top - s.top) * 0.55);
  dwEdApplyView();
}
function dwAddTmpPoint(kind, w, raw){
  const E = _dwE;
  if(!E.tmp || E.tmp.kind !== kind) E.tmp = {kind, pts:[], from:"", to:""};
  let p = (!raw && (kind === "cable" || kind === "zone" || kind === "tray")) ? _dwOrtho(E.tmp.pts, w) : w;
  if(kind === "cable"){
    const s = _dwSnapItem(w);
    if(s){ p = s.pos; if(!E.tmp.pts.length) E.tmp.from = s.id; else { E.tmp.to = s.id; if(!raw && dwAngStep() === 90 && typeof dwCwNew === "function"){ const k = dwCwNew(E.d, E.tmp.pts, p); if(k) E.tmp.pts.push(dwRound(k[0], 4), dwRound(k[1], 4)); } } }      // v367: to a device off the line: square to it, not slanted
    else if(E.tmp.pts.length) E.tmp.to = "";
    if(!E.tmp.pts.length && typeof dwCbOnStart === "function") dwCbOnStart(s && E.d.items.find(x => x.id === s.id));   // v313: that system's cables
    else if(!E.tmp.pts.length && !E.cableType){
      const it = s && E.d.items.find(x => x.id === s.id);
      E.cableType = DW_CABLE_BY_SYS[it ? dwSysOf(it) : "net"] || "cat6";
    }
  }
  E.tmp.pts.push(dwRound(p[0], 4), dwRound(p[1], 4));
  E.hover = null;
  dwEdRenderTmp(); dwEdModeHint();
}
// v319: a typed length for a cable, gas pipe, tray or conduit, as walls have.
function dwTmpLenHTML(T){
  const E = _dwE;
  if(!E || !E.canEdit || !T || !T.pts || !T.pts.length || !dwUpm(E.d) || !["cable", "tray"].includes(T.kind)) return "";
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const key = `onkeydown="if(event.key==='Enter'){event.preventDefault();dwTmpBy(null)}"`;
  return `<span class="dw-num">Length <input id="dwTLen" inputmode="decimal" autocomplete="off" placeholder="m" ${key}> ∠ <input id="dwTAng" inputmode="decimal" autocomplete="off" placeholder="${dwRound(T.lastAng || 0, 1)}°" ${key}></span>
    ${btn("→", "dwTmpBy(0)")}${btn("↑", "dwTmpBy(90)")}${btn("←", "dwTmpBy(180)")}${btn("↓", "dwTmpBy(270)")}${btn("✓", "dwTmpBy(null)")}`;
}
window.dwTmpBy = function(ang){
  const E = _dwE, T = E && E.tmp;
  if(!T || !["cable", "tray"].includes(T.kind) || !T.pts.length) return;
  const u = dwUpm(E.d); if(!u) return toast("The drawing needs a scale first");
  const el = document.getElementById("dwTLen"), L = parseFloat(String(el ? el.value : "").replace(",", "."));
  if(!(L > 0)){ toast("Type the length in metres"); if(el) el.focus(); return; }
  let a = ang;
  if(a == null){ const e2 = document.getElementById("dwTAng"), v = parseFloat(String(e2 ? e2.value : "").replace(",", ".")); a = isFinite(v) ? v : (T.lastAng || 0); }
  const r = a * Math.PI / 180, last = [T.pts[T.pts.length - 2], T.pts[T.pts.length - 1]];
  const c = Math.abs(Math.cos(r)) < 1e-12 ? 0 : Math.cos(r), sn = Math.abs(Math.sin(r)) < 1e-12 ? 0 : Math.sin(r);
  dwAddTmpPoint(T.kind, [last[0] + c * L * u, last[1] + sn * L * u], true);
  if(E.tmp) E.tmp.lastAng = a;
  dwEdModeHint();
  setTimeout(() => { const e = document.getElementById("dwTLen"); if(e) e.focus(); }, 30);
};
window.dwUndoPoint = function(){
  const E = _dwE; if(!E || !E.tmp) return;
  if(typeof DW_ATMP !== "undefined" && DW_ATMP.has(E.tmp.kind)) return dwArchUndoPoint();
  E.tmp.pts.splice(-2, 2);
  if(E.tmp.kind === "cable"){ const s = E.tmp.pts.length > 2 && _dwSnapItem(E.tmp.pts.slice(-2)); E.tmp.to = s ? s.id : ""; }      // v370: the point on a device went: the cable ends where its last point is
  if(!E.tmp.pts.length) E.tmp = null;
  dwEdRenderTmp(); dwEdModeHint();
};
function dwEdCancelTmp(){ const E = _dwE; if(!E) return; E.tmp = null; E.hover = null; dwEdRenderTmp(); dwEdModeHint(); }
window.dwEdCancelTmp = dwEdCancelTmp;
window.dwFinishTmp = function(){
  const E = _dwE; if(!E || !E.tmp) return;
  if(typeof DW_ATMP !== "undefined" && DW_ATMP.has(E.tmp.kind)) return dwArchFinish();
  const T = E.tmp, d = E.d, px = 4 / E.s;
  const pts = [];
  for(let i = 0; i < T.pts.length; i += 2){
    if(pts.length && Math.hypot(T.pts[i] - pts[pts.length - 2], T.pts[i + 1] - pts[pts.length - 1]) < px) continue;
    pts.push(T.pts[i], T.pts[i + 1]);
  }
  if(T.kind === "cable"){
    if(pts.length < 4) return toast("A cable needs at least two points");
    dwEdBegin();
    const c = {id:dwId("c"), t:E.cableType || "cat6", pts, from:T.from || "", to:T.to || "", tag:dwNextCableTag(d), vert:3};
    const warn = typeof dwCbOnNew === "function" ? dwCbOnNew(c, d) : "";                       // v313: system, and a warning (never a block)
    d.cables.push(c);
    E.tmp = null; dwEdChanged();
    const L = dwCableLen(c, d);
    dwEdHint(`${_dwEsc(c.tag)} added${L.ok ? ` — ${typeof dwCbNq === "function" && dwCbNq(c) > 1 ? dwCbNq(c) + " × " : ""}${dwFmtLen(L.total)} m to order` : ""}.${_dwEsc(warn)} Tap to start the next cable.`, warn ? 6000 : 3500);
  } else if(T.kind === "tray"){
    if(typeof dwMepNewTray === "function") dwMepNewTray(pts);
  } else if(T.kind === "zone"){
    let zp = pts;
    if(E.zoneShape === "rect"){
      if(pts.length < 4) return;
      const [x1, y1, x2, y2] = pts;
      zp = [x1, y1, x2, y1, x2, y2, x1, y2];
    } else if(pts.length < 6) return toast("An area needs at least three points");
    dwEdBegin();
    const z = {id:dwId("z"), t:E.zoneType || "zone", pts:zp, lb:""};
    // v342: after the highest number in use: counting the zones gave a number twice once one had been deleted
    if(z.t === "zone") z.lb = "Z" + String(d.zones.reduce((n, x) => { const m = x.t === "zone" && /^Z(\d+)/i.exec(String(x.lb || "")); return m ? Math.max(n, Number(m[1])) : n; }, 0) + 1).padStart(2, "0");
    if(z.t === "rf" && typeof dwAfNew === "function") dwAfNew(z);      // v376: its type and its steps
    d.zones.push(z);
    E.tmp = null; E.sel = {t:"zone", id:z.id};
    dwEdChanged();
    dwSetMode("select");
    dwEdPanel();
  }
  dwEdRenderTmp();
};
function dwNextCableTag(d){
  const lv = String(d.lvl || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "");
  const pre = lv ? `CB-${lv}-` : "CB-";
  let n = 0;
  (d.cables || []).forEach(c => { const t = String(c.tag || ""); if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; } });
  return pre + String(n + 1).padStart(3, "0");
}
function dwDefaultProps(k){
  const K = dwKind(k) || {}, p = {};
  if(K.cam){ p.fov = K.fov; p.h = 3; if(K.cam === "fish") p.circ = 2048; else p.hpx = 2560; }
  if(K.door) Object.assign(p, DW_DOOR_DEF);
  if(K.rack) Object.assign(p, {u:42, w:600, d:1000, eq:[]});
  if(typeof dwMepDefaults === "function") dwMepDefaults(k, p);
  if(K.pole) Object.assign(p, {ph:3.3, sec:100, head:0.2, plate:300, plateT:12, bolts:4, gus:4, mount:"slab", fdn:[600, 600, 800], fin:"White (RAL 9016)"});
  return p;
}
function dwPlaceAt(w){
  const E = _dwE, d = E.d, k = E.place && E.place.k, K = dwKind(k);
  if(!K) return;
  dwEdBegin();
  const it = {id:dwId("i"), k, x:dwRound(w[0], 4), y:dwRound(w[1], 4), a:Number(E.place.a) || 0, tag:dwNextTag(k, d), p:dwDefaultProps(k)};
  let hSay = "";
  if(K.cam){
    const R = _dwRb();
    const pole = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole).find(x => Math.hypot(x.x - w[0], x.y - w[1]) < R * 1.6);
    if(pole){ it.p.pole = pole.id; it.x = pole.x; it.y = pole.y; it.p.h = Number((pole.p || {}).ph) || 3.3; }
    else if(typeof dwCamHNew === "function") hSay = dwCamHNew(it, d);     // v346: near the top of the wall it is on
  }
  let onDoor = null;
  if(K.door && typeof dwArchModel === "function" && dwUpm(d)){
    const m = dwArchModel(d);
    for(const oi of m.O.values()){
      const r = oi.r, t = _dwaTof(r, w), sv = (w[0] - r.w.a[0]) * r.nrm[0] + (w[1] - r.w.a[1]) * r.nrm[1];
      if(oi.o.k !== "win" && !oi.o.acs && t >= oi.s0 - 1e-9 && t <= oi.s1 + 1e-9 && Math.abs(sv - (r.L - r.R) / 2) <= Math.max(r.T, _dwRb())){ onDoor = oi.o; break; }
    }
  }
  d.items.push(it);
  // linked only once it is in the list: the sync drops links to missing items
  if(onDoor){ it.p.host = onDoor.id; onDoor.acs = it.id; dwArchSync(d); }
  else if(K.door && typeof dwDoorSetLinkNear === "function") onDoor = dwDoorSetLinkNear(it, d);   // v319: the nearest free door within 1 m
  E.sel = {t:"item", id:it.id};
  dwEdChanged();
  dwEdHint(`<b>${_dwEsc(it.tag)}</b> placed${it.p.pole ? " on the pole" : onDoor ? " on " + _dwEsc(onDoor.tag || "the door") : hSay} — tap again for another, turn it with the round handle, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}
function dwAddNote(w){
  uiPrompt("Text to place on the drawing", "", {title:"Add text", okText:"Add"}).then(s => {
    if(s == null || !String(s).trim() || !_dwE) return;
    dwEdBegin();
    const n = {id:dwId("n"), x:dwRound(w[0], 4), y:dwRound(w[1], 4), s:String(s).trim(), sz:1, b:false};
    _dwE.d.notes.push(n);
    _dwE.sel = {t:"note", id:n.id};
    dwEdChanged();
    dwSetMode("select"); dwEdPanel();
  });
}
async function dwCalibrateAsk(){
  const E = _dwE; if(!E || !E.tmp) return;
  const p = E.tmp.pts, L = Math.hypot(p[2] - p[0], p[3] - p[1]);
  if(!(L > 0)){ E.tmp = null; dwEdRenderTmp(); return toast("Pick two different points"); }
  const v = await uiPrompt("Real distance between the two points, in metres", "", {title:"Calibrate the scale", okText:"Set scale", placeholder:"e.g. 6.5"});
  if(!_dwE) return;
  const m = parseFloat(_digitsAscii(v || "").replace(",", "."));      // v342: a distance typed in Arabic digits was dropped without a word
  if(!(m > 0)){ E.tmp = null; dwEdRenderTmp(); dwEdModeHint(); if(String(v || "").trim()) toast("The distance was not a number, so the scale is unchanged"); return; }
  dwEdBegin();
  E.d.upm = L / m;
  E.d.cal = {pts:p.slice(0, 4), m};
  if(!E.d.units) E.d.units = "px";
  E.tmp = null;
  dwEdChanged();
  dwSetMode("select");
  dwEdRenderAll();
  saveToast(`Scale set — 1 m = ${dwRound(L / m, 3)} drawing units`);
  if(E.d.bg && (E.d.bg.pdf || E.d.bg.scan) && typeof dwPdOfferW === "function") dwPdOfferW();      // v385: now its walls can be read
}

// ── Modes and the tool bar ──
// v348: ic is a picture of dwAIcon (31), not a letter: what a phone has no letter for, it leaves empty
const DW_TOOLS = [
  {m:"select",  ic:"select", lb:"Select", edit:false},
  {m:"place",   ic:"add", lb:"Add",    edit:true},
  {m:"cable",   ic:"cable", lb:"Cable",  edit:true},
  {m:"zone",    ic:"zone", lb:"Area",   edit:true},
  {m:"tray",    ic:"tray", lb:"Tray",   edit:true},
  {m:"text",    ic:"text",      lb:"Text",   edit:true},
  {m:"measure", ic:"meas", lb:"Measure",edit:false},
  {m:"layers",  ic:"layers", lb:"Layers", edit:false}];
function dwEdTools(){
  const E = _dwE; if(!E) return;
  if(E.wl && E.mode !== "wlrev" && typeof dwWlAway === "function") dwWlAway();      // v370: left by the menu, a list or a floor's window: put away with its answers, as by Back
  E.els.root.classList.toggle("wl-on", E.mode === "wlrev" || E.mode === "dvrev");      // v349: no tools while the walls of a plan are looked over
  if(E.tb === "cad" && typeof dwCadToolsHTML === "function"){ E.els.tools.innerHTML = dwCadToolsHTML(); dwTbFit(); return; }
  if(E.tb === "arch" && typeof dwArchToolsHTML === "function"){ E.els.tools.innerHTML = dwArchToolsHTML(); dwTbFit(); return; }
  E.els.tools.innerHTML = (E.canEdit && typeof dwArchSwitchHTML === "function" ? dwArchSwitchHTML() : "") + (typeof dwCadSwitchHTML === "function" ? dwCadSwitchHTML() : "") + DW_TOOLS.filter(t => !t.edit || E.canEdit).map(t =>
    `<button type="button" class="dw-tb${E.mode === t.m ? " on" : ""}" onclick="dwSetMode('${t.m}')"><span>${dwAIcon(t.ic)}</span><b>${t.lb}</b></button>`).join("")
    + (E.canEdit ? "" : `<button type="button" class="dw-tb${E.view.status ? " on" : ""}" onclick="dwToggleView('status')"><span>${dwAIcon("status")}</span><b>Status</b></button>`);
  dwTbFit();
}
// v295: a tool name is never cut ("Meas…", "Wind…"). On a narrow phone, or with
// the phone's text made larger, every name in the bar steps down together
// (to 78% at most); if a name still does not fit, the buttons take the width
// their names need and the bar scrolls sideways instead.
function dwTbFit(){
  const E = _dwE, bar = E && E.els && E.els.tools; if(!bar) return;
  const bs = Array.from(bar.querySelectorAll(".dw-tb b"));
  bar.classList.remove("fit-scroll"); bs.forEach(b => { b.style.fontSize = ""; });
  if(!bs.length || !bar.clientWidth) return;
  const cut = () => bs.some(b => b.scrollWidth > b.clientWidth + 0.5);
  if(!cut()) return;
  const base = parseFloat(getComputedStyle(bs[0]).fontSize) || 9.5;
  for(let s = base - 0.5; s >= base * 0.78; s -= 0.5){
    bs.forEach(b => { b.style.fontSize = s + "px"; });
    if(!cut()) return;
  }
  bs.forEach(b => { b.style.fontSize = ""; });
  bar.classList.add("fit-scroll");
  const on = bar.querySelector(".dw-tb.on");
  if(on && on.scrollIntoView) try{ on.scrollIntoView({block:"nearest", inline:"nearest"}); }catch(e){}
}
window.dwSetMode = function(m){
  if(!_dwE) return;
  _dwGuard(() => _dwSetModeRun(m), m);
};
function _dwSetModeRun(m){
  const E = _dwE; if(!E) return;
  if(m === "layers"){ dwLayersOpen(); return; }
  if(m === "more"){ if(typeof dwArchMore === "function") dwArchMore(); return; }
  // v312: picking a tool closes any sheet still open over the drawing, so the
  // next tap reaches the plan (a tool that needs a sheet opens its own below)
  if(typeof dwSheetClose === "function") dwSheetClose();
  if(m === "select" && E.tb === "cad") m = "cselect";   // v299: the CAD bar's own pick
  if(!E.canEdit && !["select", "measure"].includes(m)) return;
  // a tool of the other bar brings its bar with it
  if(E.canEdit && typeof DW_AMODES !== "undefined"){
    const want = DW_AMODES.has(m) ? "arch" : typeof DW_CMODES !== "undefined" && DW_CMODES.has(m) ? "cad" : ["place", "cable", "zone", "tray", "text"].includes(m) ? "elv" : null;
    if(want && E.tb !== want){ if(E.tb === "cad"){ E.cs = []; E.ct = null; } E.tb = E.view.tb = want; E.sel = null; dwEdKeepView(); }
  }
  if(E.wl && m !== "wlrev" && typeof dwWlAway === "function") dwWlAway();      // v349
  if(E.dv && m !== "dvrev") E.dv = null;                                         // v350: a review of devices that was left is not kept
  if(typeof dwCadOnMode === "function") dwCadOnMode(m);
  const own = {wall:["wall", "wrect"], dim:["dim"], grid:["grid"]}[m] || [m];
  if(E.tmp && (!own.includes(E.tmp.kind) || m === "select")) E.tmp = null;
  E.mode = m; E.snap = null; E.hover = null; E.pnAdd = false;
  if(m === "place" && !E.place) E.place = null;
  if(m !== "select" && m !== "place") E.sel = null;
  dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint(); dwEdPanel();
}
// v312: a drawing tool that hits a problem says so in plain words instead of
// silently doing nothing. The drawing is untouched (nothing is saved by a
// failed step), and the tool bar, hint and panel are drawn again so the
// screen never stays half-changed.
let _dwErrAt = 0;
const _DW_TOOL_LB = {cselect:"Select", cline:"Line", cmove:"Move", ccopy:"Copy", ctrim:"Trim", coff:"Offset", crot:"Rotate", cscale:"Scale",
  cmir:"Mirror", carr:"Array", cext:"Extend", cfil:"Fillet", ccha:"Chamfer", ccirc:"Circle", win:"Window", obj:"Object", dim:"Dims", cal:"Calibrate", wrect:"Wall", pdfit:"Move the plan"};
function _dwToolName(m){
  const E = _dwE; m = m || (E && E.mode) || "";
  const t = DW_TOOLS.find(x => x.m === m);
  if(t) return t.lb;
  if(_DW_TOOL_LB[m]) return _DW_TOOL_LB[m];
  return m ? m.charAt(0).toUpperCase() + m.slice(1) : "That tool";
}
function _dwToolError(e, m){
  try{ console.error("Drawings tool problem (" + (m || (_dwE && _dwE.mode)) + ")", e); }catch(_){}
  const now = Date.now();
  if(now - _dwErrAt > 2500){
    _dwErrAt = now;
    try{ toast(!m && typeof _dw3 !== "undefined" && _dw3 ? "⚠ The 3D view hit a problem — your drawing is safe. Try again, or leave the 3D view and come back"   // v373: it named the drawing tool behind the 3D view
      : "⚠ " + _dwToolName(m) + " hit a problem — your drawing is safe. Try again, or tap Select and back"); }catch(_){}
  }
  [dwEdTools, dwEdModeHint, dwEdPanel].forEach(f => { try{ f(); }catch(_){} });
}
function _dwGuard(fn, m){
  try{ return fn(); }catch(e){ _dwToolError(e, m); }
}
// Anything else inside an open drawing (a button in the hint or the panel)
// reports the same way.
window.addEventListener("error", ev => { if(_dwE && _dwE.els && document.getElementById("dwEd")) _dwToolError(ev.error || ev.message); });
window.addEventListener("unhandledrejection", ev => { if(_dwE && _dwE.els && document.getElementById("dwEd")) _dwToolError(ev.reason); });
function dwEdModeHint(){
  const E = _dwE; if(!E) return;
  if(E.tb === "cad" && typeof dwCadModeHint === "function"){ dwCadModeHint(); return; }
  if(typeof dwArchModeHint === "function" && dwArchModeHint()) return;
  const T = E.tmp, u = dwUpm(E.d);
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  switch(E.mode){
    case "place": {
      const K = E.place && dwKind(E.place.k);
      dwEdHint(K ? `<b>${_dwEsc(K.lb)}</b> — tap the plan to place ${btn("Done", "dwSetMode('select')")}` : "Choose a symbol below");
      break;
    }
    case "cable": {
      const L = T && T.pts.length >= 4 ? dwPolyLen(T.pts) : 0;
      dwEdHint(`${typeof dwCbHintSel === "function" ? dwCbHintSel() : `<select onchange="_dwE.cableType=this.value;dwEdRenderTmp()">${Object.keys(DW_CABLES).map(k => `<option value="${k}" ${k === E.cableType ? "selected" : ""}>${DW_CABLES[k].lb}</option>`).join("")}</select>`}
        ${T && T.pts.length ? `<span>${T.pts.length / 2} pt${L && u ? " · " + dwFmtLen(L / u) + " m" : ""}</span>${dwTmpLenHTML(T)}` : `<span>Tap a device or the plan to start</span>`}
        ${dwAngSel()}
        ${T && T.pts.length ? btn("↶ Point", "dwUndoPoint()") : ""}
        ${T && T.pts.length >= 4 ? btn("Finish", "dwFinishTmp()", "pri") : ""}
        ${btn(T ? "Cancel" : "Done", T ? "dwEdCancelTmp()" : "dwSetMode('select')")}`);
      break;
    }
    case "tray": if(typeof dwMepTrayHint === "function") dwEdHint(dwMepTrayHint(T)); break;
    case "zone":
      dwEdHint(`<select onchange="_dwE.zoneType=this.value">${Object.keys(DW_ZONE_KIND).map(k => `<option value="${k}" ${k === E.zoneType ? "selected" : ""}>${DW_ZONE_KIND[k].lb}</option>`).join("")}</select>
        ${btn(E.zoneShape === "rect" ? dwIc("rect") + "Rectangle" : dwIc("poly") + "Polygon", "_dwE.zoneShape=_dwE.zoneShape==='rect'?'poly':'rect';dwEdCancelTmp()")}
        <span>${E.zoneShape === "rect" ? "Tap two opposite corners" : "Tap the corners"}</span>
        ${T && T.pts.length >= 6 && E.zoneShape !== "rect" ? btn("Finish", "dwFinishTmp()", "pri") : ""}
        ${btn(T ? "Cancel" : "Done", T ? "dwEdCancelTmp()" : "dwSetMode('select')")}`);
      break;
    case "measure": {
      const L = T && T.pts.length >= 4 ? dwPolyLen(T.pts) : 0;
      dwEdHint(`<span>${L ? (u ? "<b>" + dwFmtLen(L / u) + " m</b>" : _dwN(L) + " units — not calibrated") : "Tap points to measure"}</span>
        ${T ? btn("Clear", "dwEdCancelTmp()") : ""}${btn("Done", "dwSetMode('select')")}`);
      break;
    }
    case "cal":
      dwEdHint(`<span><b>Calibrate:</b> tap two points a known distance apart (a wall, a door, a grid line)</span>${btn("Cancel", "dwSetMode('select')")}`);
      break;
    case "dvrev": if(typeof dwDvHint === "function") dwDvHint(); break;      // v350
    case "pdfit": if(typeof dwPdHint === "function") dwPdHint(); break;      // v385
    case "text": dwEdHint(`<span>Tap where the text goes</span>${btn("Done", "dwSetMode('select')")}`); break;
    default: dwEdHint(E.canEdit ? "" : (E.d.items.length ? "Tap a device to see it and mark its progress" : ""));
  }
}
window.dwToggleView = function(k){
  const E = _dwE; if(!E) return;
  E.view[k] = k === "sheet" ? E.view[k] === false : !E.view[k];
  dwEdKeepView();
  if(k === "bg") dwEdRenderBg();
  dwEdRenderContent(); dwEdTools();
  if(document.getElementById("dwLayersBox")) dwLayersOpen();
};

// ── Keyboard (desktop) ──
document.addEventListener("keydown", ev => {
  const E = _dwE; if(!E) return;
  const t = ev.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  if(document.querySelector(".ui-dlg-wrap")) return;
  const mod = ev.ctrlKey || ev.metaKey;
  if(mod && ev.key.toLowerCase() === "s"){ ev.preventDefault(); if(E.canEdit) dwSave(); return; }
  if(typing) return;
  if(mod && ev.key.toLowerCase() === "z"){ ev.preventDefault(); if(E.canEdit){ if(ev.shiftKey) dwRedo(); else dwUndoTop(); } return; }
  if(mod && ev.key.toLowerCase() === "y"){ ev.preventDefault(); if(E.canEdit) dwRedo(); return; }
  // v347: with a window over the plan (rack elevation, settings, 3D) Delete, R and Enter still reached the
  // plan: Delete pressed in a rack's elevation deleted the rack behind it, with everything in it
  if(document.getElementById("dwSheet") || document.getElementById("dw3d")){ if(ev.key === "Escape" && document.getElementById("dwSheet")) dwSheetClose(); return; }
  if(E.canEdit && typeof dwCadKey === "function" && dwCadKey(ev, mod)) return;   // v299
  if(ev.key === "Escape"){ if(E.tmp) return dwEdCancelTmp(); if(E.sel){ E.sel = null; dwEdRenderSel(); dwEdPanel(); return; } if(E.mode !== "select") return dwSetMode("select"); return; }
  if(ev.key === "Enter" && E.tmp){ ev.preventDefault(); return dwFinishTmp(); }
  if((ev.key === "Delete" || ev.key === "Backspace") && E.sel && E.canEdit){ ev.preventDefault(); return dwDeleteSel(); }
  if(ev.key.toLowerCase() === "r" && E.sel && (E.sel.t === "fx" || E.sel.t === "col") && E.canEdit && E.tb === "arch"){
    const o = _dwSelObj(); if(!o) return;
    dwEdBegin(); o.a = _dwSnapAng((Number(o.a) || 0) + (ev.shiftKey ? -15 : 15), 1); dwEdChanged(); dwEdPanel(); return;
  }
  if(ev.key.toLowerCase() === "r" && E.sel && E.sel.t === "item" && E.canEdit){
    const it = _dwSelObj(); if(!it) return;
    dwEdBegin(); it.a = _dwSnapAng((Number(it.a) || 0) + (ev.shiftKey ? -15 : 15), 1); dwEdChanged(); dwEdPanel();
  }
  if(ev.key === "+" || ev.key === "=") dwZoomBy(1.25);
  if(ev.key === "-") dwZoomBy(0.8);
});

// ── Symbol icons ─────────────────────────────────────────────────────────────
const _dwIconD = {upm:1000, scale:1, sym:2, txt:0.7, paper:"A3", items:[]};
function dwSymIconSVG(k, px){
  const K = dwKind(k); if(!K) return "";
  const col = DW_SYS[K.sys].c;
  let prims = [], vb = 1.25;
  if(K.rack){
    prims = [{t:"p", pts:[-1, -0.6, 1, -0.6, 1, 0.6, -1, 0.6], z:true, st:col, fi:dwHexMix(col, 0.86), lw:0.3},
             {t:"p", pts:[1, -0.6, 1, 0.6], z:false, st:col, lw:0.9}, {t:"x", s:"RK", x:0, y:0, h:0.55, r:0, al:"c", va:"m", co:col, b:true}];
  } else {
    prims = dwItemPrims({k, x:0, y:0, a:0, p:{}}, _dwIconD, {label:false});
    if(K.door) vb = 2.25; else if(k === "acs_barrier") vb = 1.95;
  }
  const body = prims.map(P => _dwPrimSVG(P, [0, 0], 0.55)).join("");
  return `<svg class="dw-ico" viewBox="${-vb} ${-vb} ${2 * vb} ${2 * vb}" width="${px}" height="${px}" aria-hidden="true"><g transform="scale(1 -1)">${body}</g></svg>`;
}

// ── The panel under the drawing ──────────────────────────────────────────────
function dwEdPanel(){
  const E = _dwE; if(!E || !E.els) return;
  let html = "";
  if(E.tb === "cad" && typeof dwCadPanelHTML === "function") html = dwCadPanelHTML();
  else if(E.mode === "place") html = dwPaletteHTML();
  else if(E.mode === "dvrev") html = typeof dwDvPanelHTML === "function" ? dwDvPanelHTML() : "";      // v350
  else if(E.tb === "arch" && typeof DW_AMODES !== "undefined" && DW_AMODES.has(E.mode)) html = dwArchPanelHTML();
  else if(E.mode === "select" && E.sel && _dwSelObj()) html = dwPropsHTML();
  const el = E.els.panel;
  el.innerHTML = html;
  el.classList.toggle("on", !!html);
  E.els.root.classList.toggle("has-panel", !!html);
  if(html) dwEdPanelAfter();
}
// v348: the place that was tapped stays in sight when the panel opens (v342, _dwKeepSeen), but the squares that
// change the object's size could lie under it. The drawing moves just enough to show them all, when there is room.
function dwEdSeeSel(){
  const E = _dwE; if(!E || !E.sel || E.mode !== "select") return;
  const R = E.els.svg.getBoundingClientRect(), Q = E.els.panel.getBoundingClientRect(); if(!(R.width > 120) || !(R.height > 120)) return;
  const over = Q.width > 0 && Q.left > R.left + 100 && Q.left < R.right && Q.top < R.bottom - 40, W = over ? Q.left - R.left : R.width, H = R.height;      // on a wide screen the panel lies on the right of the drawing
  const P = dwEdHandles().map(h => dwW2S(h.x, h.y)).filter(p => isFinite(p[0]) && isFinite(p[1])); if(!P.length) return;
  const m = 30, fit = (lo, hi, size) => hi > size - m && lo > m ? -Math.min(hi - (size - m), lo - m) : lo < m && hi < size - m ? Math.min(m - lo, size - m - hi) : 0;
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), dy = fit(Math.min(...ys), Math.max(...ys), H), dx = over ? fit(Math.min(...xs), Math.max(...xs), W) : 0;
  if(Math.abs(dx) + Math.abs(dy) < 1) return; E.tx += dx; E.ty += dy; dwEdApplyView(); dwEdKeepView();
}
function dwEdPanelAfter(){
  // photos load from the device cache or the database after the panel shows
  document.querySelectorAll("#dwPanel img[data-fid]").forEach(img => {
    dwFileGet(img.getAttribute("data-fid"), Number(img.getAttribute("data-parts")) || 1)
      .then(u => { img.src = u; }).catch(() => { img.alt = "not on this device"; img.classList.add("off"); });
  });
}
window.dwPanelClose = function(){ const E = _dwE; if(!E) return; E.sel = null; if(E.mode === "place") dwSetMode("select"); dwEdRenderSel(); dwEdPanel(); };

// ── Palette ──
function dwPaletteHTML(){
  const E = _dwE;
  const sys = E.palSys || (E.place && dwKind(E.place.k) && dwKind(E.place.k).sys) || "cctv";
  E.palSys = sys;
  const kinds = Object.keys(DW_KINDS).filter(k => DW_KINDS[k].sys === sys && !DW_KINDS[k].hide);   // v314: a hidden kind stays for old drawings only
  return `<div class="dw-ph"><b>Add a device</b><button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pal-tabs">${DW_SYS_ORDER.map(s => `<button type="button" class="${s === sys ? "on" : ""}" style="--c:${DW_SYS[s].c}" onclick="_dwE.palSys='${s}';dwEdPanel()">${DW_SYS[s].lb}</button>`).join("")}</div>
  ${typeof dwMepPaletteHTML === "function" ? dwMepPaletteHTML(sys) : ""}
  <div class="dw-pal">${kinds.map(k => `<button type="button" class="dw-sym${E.place && E.place.k === k ? " on" : ""}" onclick="dwPick('${k}')">${dwSymIconSVG(k, 34)}<span>${_dwEsc(DW_KINDS[k].lb)}</span></button>`).join("")}</div>`;
}
window.dwPick = function(k){
  const E = _dwE; if(!E || !dwKind(k)) return;
  E.place = {k, a:(E.place && E.place.k === k) ? E.place.a : 0};
  if(E.mode !== "place"){ dwSetMode("place"); return; }
  dwEdModeHint(); dwEdPanel();
};

// ── Properties ──
const DW_NO_IP = new Set(["acs_door", "acs_lock", "acs_rex", "acs_dc", "acs_bg", "ids_mag", "ids_beam", "ids_panic", "ids_siren",
  "fa_smoke", "fa_heat", "fa_mcp", "fa_snd", "fa_mod", "pa_ceil", "pa_horn", "pa_wall", "pa_mic", "net_dp", "dc_fm200", "dc_crac", "pole", "acs_turn", "acs_barrier"]);
function _dwFld(lb, inner, cls){ return `<label class="dw-f${cls ? " " + cls : ""}"><span>${lb}</span>${inner}</label>`; }
function _dwInp(f, v, type, extra){
  const ro = !_dwE.canEdit;
  return `<input type="${type || "text"}" value="${_dwEsc(v == null ? "" : v)}"${type === "number" ? ` inputmode="decimal" step="any"` : ""} ${ro ? "disabled" : `onchange="dwSetP(${jsArg(f)},this.value,${type === "number" ? 1 : 0})"`} ${extra || ""}>`;
}
function _dwSel(f, v, opts, rerender){
  const ro = !_dwE.canEdit;
  return `<select ${ro ? "disabled" : `onchange="dwSetP(${jsArg(f)},this.value,0,${rerender ? 1 : 0})"`}>${opts.map(o => `<option value="${_dwEsc(o[0])}" ${String(o[0]) === String(v == null ? "" : v) ? "selected" : ""}>${_dwEsc(o[1])}</option>`).join("")}</select>`;
}
function _dwChkF(f, v, lb){
  const ro = !_dwE.canEdit;
  return `<label class="dw-tg"><input type="checkbox" ${v ? "checked" : ""} ${ro ? "disabled" : `onchange="dwSetP(${jsArg(f)},this.checked,2,1)"`}><span>${lb}</span></label>`;
}
// v348: the places a label can have beside the eight: found free of the others (75), or on the road itself
function dwLblOwn(it){ return it.lo ? [["", "Clear of the others"]] : /^rd_(road|curve|junc|ent)$/.test(it.k) ? [["", "On it"]] : []; }
// Set a field of the selection: "tag", "a", "p.fov", "lb", "s" …
window.dwSetP = function(f, v, kind, rerender){
  const E = _dwE, obj = _dwSelObj(); if(!E || !obj || !E.canEdit) return;
  dwEdBegin();
  let val = v;
  if(kind === 1){ val = String(v).trim() === "" ? null : parseFloat(String(v).replace(",", ".")); if(val !== null && !isFinite(val)) val = null; }
  else if(kind === 2) val = !!v;
  else if(typeof v === "string") val = v.trim();
  const x0 = obj.x, y0 = obj.y, path = String(f).split("."), szWas = f === "p.sz" ? (obj.p || {}).sz || "" : "";
  let o = obj;
  for(let i = 0; i < path.length - 1; i++){ o[path[i]] = o[path[i]] || {}; o = o[path[i]]; }
  const key = path[path.length - 1], old = o[key];
  if(val === null || val === "") delete o[key]; else o[key] = val;
  if(f === "lp" && obj.lo) delete obj.lo;           // v348: a place chosen by hand counts
  if(f === "tag" && E.sel.t === "item") dwTagsMoved(E.d, [[old, val]]);      // v342
  // keep what depends on it in step
  if(f === "p.pole"){
    const P = E.d.items.find(x => x.id === val);
    if(P){ obj.x = P.x; obj.y = P.y; obj.p.h = Number((P.p || {}).ph) || obj.p.h; }
  }
  if(f === "p.res"){ const r = DW_RES.find(x => x[0] === val); if(r) obj.p.hpx = r[1]; }
  if(f === "p.size"){ const m = /^(\d+)x(\d+)$/.exec(String(val || "")); delete obj.p.size; if(m){ obj.p.w = Number(m[1]); obj.p.d = Number(m[2]); } }
  // v342: "Custom size" keeps the kind it was opened from: a date palm, a swing gate or a flood mast
  // turned into the list's first kind (an olive, a sliding gate) on the plan, in 3D and in the BOQ
  if(f === "p.sz" && val === "c"){ if(szWas && szWas !== "c" && szWas !== "sym") obj.p.szo = szWas; }
  else if(f === "p.sz" && val !== "sym") delete obj.p.szo;
  if((f === "p.u" || f === "sz") && val != null){ const n = Number(val); if(isFinite(n)) o[key] = n; }
  if(typeof dwEnOnSet === "function" && obj.p && /^p\./.test(String(f))) dwEnOnSet(String(f), obj, val);     // v309: rack and box types
  if(typeof dwPoOnSet === "function" && obj.p && /^p\./.test(String(f))) dwPoOnSet(String(f), obj, val);     // v310: pole types, boxes on poles
  if(typeof dwCamHSet === "function") dwCamHSet(String(f), obj, val);                                             // v346: a height taken from the wall
  if(typeof dwCbOnSet === "function") dwCbOnSet(String(f), obj, val);                                             // v313: cables, fibre, gas, mantrap
  // v347: put on a pole from its panel, a camera or a box went there and its cables stayed where it was, with their old length
  if(E.sel.t === "item" && (obj.x !== x0 || obj.y !== y0)) _dwCabFollow(E.d, new Set([obj.id]), obj.x, obj.y);
  if(f === "tag" && val && E.d.items.some(x => x !== obj && x.tag === val)) toast("⚠ Another device already has this tag");
  dwEdChanged();
  // v346: the distances, the DORI check and the warnings under a camera's fields follow its numbers
  if(rerender || f === "tag" || (/^p\.(h|fov|hpx|circ|rng|tgtD|lens)$/.test(f) && (dwKind(obj.k) || {}).cam)) dwEdPanelSoon();
};
function dwPropsHTML(){
  const E = _dwE, obj = _dwSelObj();
  if(E.sel.t === "item") return dwPropsItemHTML(obj);
  if(E.sel.t === "cable") return dwPropsCableHTML(obj);
  if(E.sel.t === "zone") return dwPropsZoneHTML(obj);
  if(E.sel.t === "tray") return typeof dwMepTrayHTML === "function" ? dwMepTrayHTML(obj) : "";
  if(E.sel.t === "note") return dwPropsNoteHTML(obj);
  if(typeof dwArchIsSel === "function" && dwArchIsSel(E.sel.t)) return dwArchPropsHTML(obj);
  return "";
}
function dwPropsItemHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k), sys = K.sys, p = it.p || {}, ed = E.canEdit;
  const parts = [];
  // Field progress first: it is what most people open a device for.
  if(typeof dwFltHTML === "function"){ const fh = dwFltHTML(it); if(fh) parts.push(fh); }      // v355: its open faults
  if(!dwVehIs(it)) parts.push(dwMarkHTML(it));                               // v369: nobody installs or cables a vehicle
  if(typeof dwSzHTML === "function") parts.push(dwSzHTML(it));      // v353: the size of its symbol and of its number
  if(K.cam) parts.push(dwCamHTML(it));
  if(K.door){
    const o = dwDoorOpts(it), host = p.host && (d.opens || []).find(x => x.id === p.host);
    if(typeof dw3pDoorSetHTML !== "function" && host) parts.push(`<div class="dw-note">On the drawn door <b>${_dwEsc(host.tag || "")}</b> — it moves and turns with it.</div>`);
    parts.push(`<div class="dw-sec"><div class="dw-sh">Door</div>
      <div class="dw-grid2">${_dwFld("Door name", _dwInp("p.dname", p.dname, "text", `placeholder="e.g. Server room"`))}
      ${_dwFld("Lock", _dwSel("p.lockType", o.lockType, [["Maglock", "Maglock"], ["Electric strike", "Electric strike"], ["Drop bolt", "Drop bolt"], ["Motor lock", "Motor lock"]]))}</div>
      <div class="dw-tgs">${_dwChkF("p.rOut", o.rOut, "Entry reader")}${_dwChkF("p.rIn", o.rIn, "Exit reader")}${_dwChkF("p.bio", o.bio, "Biometric")}
      ${_dwChkF("p.lock", o.lock, "Lock")}${_dwChkF("p.rex", o.rex, "Exit button")}${_dwChkF("p.dc", o.dc, "Door contact")}${_dwChkF("p.bg", o.bg, "Break glass")}${_dwChkF("p.fa", o.fa, "Freed by the fire alarm")}</div></div>`);
    if(typeof dw3pDoorSetHTML === "function") parts.push(dw3pDoorSetHTML(it));      // v319: which door it is fitted on
  }
  if(K.rack && typeof dwEnRackSecHTML === "function") parts.push(dwEnRackSecHTML(it));      // v309
  else if(K.rack){
    const used = (p.eq || []).reduce((a, q) => a + (Number(q.h) || 0), 0), w = (p.eq || []).reduce((a, q) => a + (Number(q.w) || 0), 0);
    parts.push(`<div class="dw-sec"><div class="dw-sh">Rack</div>
      <div class="dw-grid2">${_dwFld("Height", _dwSel("p.u", p.u || 42, DW_RACK_U.map(u => [u, u + " U"]), true))}
      ${_dwFld("Size (W × D mm)", _dwSel("p.size", `${p.w || 600}x${p.d || 1000}`, DW_RACK_SIZES.map(s => [s[0] + "x" + s[1], s[0] + " × " + s[1]]), true))}</div>
      <div class="dw-note">${used} of ${p.u || 42} U used · ${w ? w.toLocaleString("en-GB") + " W" : "no power entered"}</div>
      <button type="button" class="btn btn-sm btn-secondary" onclick="dwRackOpen(${jsArg(it.id)})">▤ Rack elevation</button></div>`);
  }
  const poSec = K.pole && typeof dwPoSecHTML === "function" ? dwPoSecHTML(it) : "";      // v310: pole types
  if(poSec) parts.push(poSec);
  else if(K.pole){
    const cams = d.items.filter(x => x.p && x.p.pole === it.id);
    parts.push(`<div class="dw-sec"><div class="dw-sh">Pole</div>
      <div class="dw-grid2">${_dwFld("Height (m)", _dwInp("p.ph", p.ph, "number"))}${_dwFld("Section (mm, square)", _dwInp("p.sec", p.sec, "number"))}</div>
      <div class="dw-note">${cams.length ? cams.length + " camera" + (cams.length === 1 ? "" : "s") + ": " + cams.map(c => _dwEsc(c.tag)).join(", ") : "No camera on this pole yet — add a camera and drop it on the pole."}</div>
      <button type="button" class="btn btn-sm btn-secondary" onclick="dwPoleOpen(${jsArg(it.id)})">↕ Pole detail</button></div>`);
  }
  if(typeof dwMdHTML === "function") parts.push(dwMdHTML(it));        // v297: real size
  const dev = [];
  if(!K.door && !K.pole && !K.rack) dev.push(_dwFld("Model", _dwInp("p.m", p.m, "text", `placeholder="${typeof dwNtIs === "function" && dwNtIs(it) ? "e.g. maker and code" : "e.g. DS-2CD2143G2"}"`)));
  if(!DW_NO_IP.has(it.k) && !K.rack) dev.push(_dwFld("IP address", _dwInp("p.ip", p.ip, "text", `inputmode="decimal" placeholder="10.0.0.21"`)));
  if((sys === "net" && !(typeof dwNtOn === "function" && dwNtIs(it) && dwNtOn(it))) || K.cam || ["acs_ctrl", "nvr", "acs_icom", "ids_panel", "fa_panel", "pa_amp"].includes(it.k)){
    if(it.k !== "net_sw" && it.k !== "net_odf" && it.k !== "net_ups") { dev.push(_dwFld("Switch", _dwInp("p.sw", p.sw, "text", `placeholder="SW-GF-001"`))); dev.push(_dwFld("Port", _dwInp("p.port", p.port, "text"))); }
    dev.push(_dwFld("VLAN", _dwInp("p.vlan", p.vlan, "text")));
  }
  if(sys === "ids") dev.push(_dwFld("Zone", _dwInp("p.z", p.z, "text", `placeholder="Z01"`)));
  if(sys === "fa"){ dev.push(_dwFld("Loop", _dwInp("p.loop", p.loop, "text"))); dev.push(_dwFld("Address", _dwInp("p.addr", p.addr, "text"))); }
  if(sys === "pa"){ dev.push(_dwFld("PA zone", _dwInp("p.zone", p.zone, "text"))); if(/^pa_(ceil|horn|wall)$/.test(it.k)) dev.push(_dwFld("Tap (W)", _dwInp("p.tap", p.tap, "number"))); }
  if(dev.length) parts.push(`<div class="dw-sec"><div class="dw-sh">Device</div><div class="dw-grid2">${dev.join("")}</div></div>`);
  if(typeof dwMepItemHTML === "function") parts.push(dwMepItemHTML(it));
  if(typeof dwBldItemHTML === "function") parts.push(dwBldItemHTML(it));      // v345: cables to other floors
  if(typeof dwRkItemHTML === "function") parts.push(dwRkItemHTML(it));      // v307: patching, recorder, panel, PoE
  if(typeof dwCbItemHTML === "function") parts.push(dwCbItemHTML(it));      // v313: FTTH, camera mounting, gas, mantrap
  if(typeof dwCkItemHTML === "function") parts.push(dwCkItemHTML(it));      // v325: detector coverage
  if(typeof dwOnRoofHTML === "function") parts.push(dwOnRoofHTML(it));      // v328: on the roof
  if(typeof dwOwHTML === "function") parts.push(dwOwHTML(it));              // v353: nothing holds it here
  parts.push(`<div class="dw-sec"><div class="dw-sh">On the drawing</div><div class="dw-grid2">
    ${_dwFld("Rotation (°)", _dwInp("a", Number(it.a) || 0, "number"))}
    ${K.rack ? "" : _dwFld("Label", _dwSel("lp", dwLblOwn(it) && !it.lp ? "" : it.lp || "br", dwLblOwn(it).concat([["br", "Below right"], ["bl", "Below left"], ["tr", "Above right"], ["tl", "Above left"], ["r", "Right"], ["l", "Left"], ["t", "Above"], ["b", "Below"]], ["road", "site", "pk"].includes(sys) ? [["c", "In the middle"]] : [])))}</div>
    ${["road", "site", "pk"].includes(sys) ? `<div class="dw-tgs">${_dwChkF("l1", it.l1, "Tag only")}</div>` : ""}
    ${_dwFld("Notes", `<textarea rows="2" ${ed ? `onchange="dwSetP('p.note',this.value)"` : "disabled"}>${_dwEsc(p.note || "")}</textarea>`, "w")}</div>`);
  if(!K.na) parts.push(dwAssetHTML(it));
  return `<div class="dw-ph">${dwSymIconSVG(it.k, 26)}<div class="dw-pht"><input class="dw-tag" value="${_dwEsc(it.tag || "")}" ${ed ? `onchange="dwSetP('tag',this.value)"` : "disabled"} aria-label="Tag"><span>${_dwEsc(K.lb)} · ${DW_SYS[sys].lb}</span></div>
    <button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pb">${parts.join("")}
  ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwDupSel()">${dwIc("copy")}Duplicate</button>
    ${dwVehIs(it) ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCableFrom(${jsArg(it.id)})">〰 Cable from here</button>`}
    ${typeof dwMatchBtn === "function" ? dwMatchBtn(it) : ""}
    <button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button></div>` : ""}</div>`;
}
function dwCamHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k), p = it.p || {}, C = dwCamParams(it);
  const poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole);
  const resNow = (DW_RES.find(r => r[1] === Number(p.hpx)) || [])[0] || "";
  const u = dwUpm(d), L = dwCovLevels(d);
  const rows = u ? L.levels.map(l => { const x = dwCovDist(it, l.ppm, d); return `<tr><td><i style="background:${l.c}"></i>${l.lb}</td><td>${l.ppm} px/m</td><td><b>${dwFmtLen(x.plan)} m</b></td></tr>`; }).join("") : "";
  return `<div class="dw-sec"><div class="dw-sh">Camera</div><div class="dw-grid2">
    ${K.cam === "fish" ? _dwFld("Image circle (px)", _dwInp("p.circ", p.circ, "number"))
      : _dwFld("Resolution", _dwSel("p.res", resNow, [["", "Custom"]].concat(DW_RES.map(r => [r[0], `${r[0]} · ${r[1]} px`])), true)) + _dwFld("Horizontal pixels", _dwInp("p.hpx", p.hpx, "number"))}
    ${K.cam === "fish" ? "" : _dwFld("Horizontal FOV (°)", _dwInp("p.fov", p.fov, "number"))}
    ${_dwFld("Mount height (m)", _dwInp("p.h", p.h, "number"))}
    ${_dwFld("Max. distance (m)", _dwInp("p.rng", p.rng, "number", `placeholder="IR / scene limit"`))}
    ${poles.length ? _dwFld("On pole", _dwSel("p.pole", p.pole || "", [["", "— not on a pole"]].concat(poles.map(x => [x.id, x.tag])), true)) : ""}
    ${p.pole && typeof dwPoCamFld === "function" ? dwPoCamFld(it) : ""}</div>
    <div class="dw-tgs">${_dwChkF("p.nocov", !!p.nocov, "Hide coverage")}</div>
    ${u ? `<table class="dw-cov"><tbody>${rows}</tbody></table><div class="dw-note">${_dwEsc(L.std.lb)} · target height ${dwRound(Number(d.covTh) >= 0 ? d.covTh : 1.6, 2)} m · ${C.type === "fish" ? "fisheye, image circle " + C.circ + " px" : C.hpx + " px over " + C.hfov + "°"}</div>`
       : `<div class="dw-note">Coverage needs a scale — <a href="#" onclick="event.preventDefault();dwSetMode('cal')">calibrate the drawing</a>.</div>`}</div>`;
}
// ── Field status, notes and photos ──
function dwMarkHTML(it){
  const E = _dwE, m = dwMarkOf(E.id, it.id), st = (m && DW_MARK[m.st]) ? m.st : "planned";
  const ph = (m && m.ph) || [];
  const last = m && m.hist && m.hist.length ? m.hist[m.hist.length - 1] : null;
  return `<div class="dw-sec dw-mark"><div class="dw-sh">Progress on site</div>
    <div class="dw-stc">${DW_MARK_ORDER.map(s => `<button type="button" class="${s === st ? "on" : ""}" style="--c:${DW_MARK[s].c}" onclick="dwMarkSet(${jsArg(s)})">${DW_MARK[s].lb}</button>`).join("")}</div>
    ${last ? `<div class="dw-note">${DW_MARK[last.st] ? DW_MARK[last.st].lb : ""} · ${_dwEsc(last.by || "")} · ${new Date(last.at).toLocaleString("en-GB", {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"})}</div>` : ""}
    <textarea rows="2" placeholder="Site note (optional)" onchange="dwMarkNote(this.value)">${_dwEsc((m && m.note) || "")}</textarea>
    ${ph.map((x, i) => { const mine = dwMayDelPhoto(x), only = p => p === x;                                    // v348: a comment under each; its person or an editor writes it
      return photoCardsHTML(ph, {only, n:i, ro:!mine, img:p => `data-fid="${_dwEsc(p.fid)}" data-parts="${p.parts || 1}"`, open:() => `dwPhotoView(this.src,${i})`,
        del:mine ? () => `dwMarkPhotoDel(${i})` : null, save:() => `dwMarkPhotoCap(${jsArg(x.fid)},this.value)`}); }).join("")}
    <div class="dw-phs">${ph.length < 4 ? `<label class="dw-addph"><input type="file" accept="image/*" capture="environment" onchange="dwMarkPhoto(this)">\u{1F4F7}<span>Photo</span></label>` : ""}</div></div>`;
}
window.dwMarkSet = async function(st){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  const m = dwMarkOf(E.id, it.id);
  if((m ? m.st : "planned") === st) return;
  if(await dwSetMark(E.id, it.id, st, m ? m.note : "")){ saveToast(`${it.tag}: ${DW_MARK[st].lb} ✓`); if(E.view.status) dwEdRenderContent(); dwEdPanelSoon(true); }
};
window.dwMarkNote = async function(v){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  const m = dwMarkOf(E.id, it.id);
  if(String((m && m.note) || "") === String(v || "").trim()) return;
  if(await dwSetMark(E.id, it.id, m ? m.st : "planned", String(v || "").trim())) saveToast("Note saved ✓");
};
window.dwMarkPhoto = async function(input){
  const E = _dwE, it = _dwSelObj(), f = input && input.files && input.files[0];
  if(input) input.value = "";
  if(!E || !it || !f) return;
  toast("Saving the photo…");
  if(await dwAddMarkPhoto(E.id, it.id, f)){ saveToast("Photo saved ✓"); dwEdPanelSoon(true); }      // v342: a note may be being typed by now
};
// v342: as rules v69 have it: an editor removes any photo, everyone else their own.
// Someone else's left the list while its file was refused and stayed behind.
function dwMayDelPhoto(x){ return !!(x && (dwCanEdit() || (x.by && x.by === dwMe()))); }
window.dwMarkPhotoDel = async function(i){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  const m = dwMarkOf(E.id, it.id), x = m && m.ph && m.ph[i]; if(!x) return;
  if(!dwMayDelPhoto(x)) return toast("Only an editor or the person who took a photo removes it");
  if(!await uiConfirm("Remove this photo?", {okText:"Remove"})) return;
  if(await dwDelMarkPhoto(E.id, it.id, i)) dwEdPanel();
};
// v348
window.dwMarkPhotoCap = async function(fid, v){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  const x = ((dwMarkOf(E.id, it.id) || {}).ph || []).find(p => p.fid === fid); if(!x || phCap(x) === String(v || "").trim()) return;
  if(await dwSetMarkPhotoCap(E.id, it.id, fid, v)) saveToast("Comment saved \u2713");
};
window.dwPhotoView = function(src, i){
  if(!src) return;
  const E = _dwE, it = i == null || !E ? null : _dwSelObj(), t = it ? phCap(((dwMarkOf(E.id, it.id) || {}).ph || [])[i]) : "";
  dwSheet(`<div class="dw-hd"><div><div class="dw-ht">Photo</div></div><button type="button" class="dw-x" aria-label="Close" onclick="dwSheetClose()">✕</button></div>
    <div class="dw-body" style="text-align:center"><img src="${src}" alt="" style="max-width:100%;max-height:72vh;border-radius:10px">${t ? `<div class="phc-ro" style="margin-top:10px" dir="${textIsRtl(t) ? "rtl" : "ltr"}">${_dwEsc(t)}</div>` : ""}</div>`, {wide:true});
};
// ── The real device ──
function dwAssetHTML(it){
  const E = _dwE, d = E.d, K = dwKind(it.k);
  if(K.door) return "";
  const dev = it.dev ? (state.devices || []).find(x => x.id === it.dev) : null;
  if(dev){
    const ref = dev.serialNumber || "";
    const reqs = (state.clientRequests || []).filter(r => r.deviceSerial && ((ref && r.deviceSerial === ref) || r.deviceSerial === "id:" + dev.id));
    const open = reqs.filter(r => !/closed|done|resolved|cancel/i.test(String(r.status || "")));
    return `<div class="dw-sec"><div class="dw-sh">Asset</div>
      <div class="dw-asset"><div><b>${_dwEsc(dev.deviceName || dev.model || "Device")}</b>${dev.model ? ` · ${_dwEsc(dev.model)}` : ""}
        <div class="dw-note">${ref ? "SN " + _dwEsc(ref) : "No serial yet"}${dev.ipAddress ? " · " + _dwEsc(dev.ipAddress) : ""} · ${_dwEsc(dev.status || "Active")}</div>
        ${reqs.length ? `<div class="dw-note">${reqs.length} request${reqs.length === 1 ? "" : "s"}${open.length ? `, <b style="color:var(--danger)">${open.length} open</b>` : ""}: ${reqs.slice(0, 3).map(r => _dwEsc(r.title || "Request")).join(" · ")}</div>` : ""}</div>
        <div class="dw-asset-b"><button type="button" class="btn btn-sm btn-secondary" onclick="openProfile('device',${jsArg(dev.id)})">Open</button>
        ${E.canEdit ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwUnlink()">Unlink</button>` : ""}</div></div></div>`;
  }
  if(it.dev) return `<div class="dw-sec"><div class="dw-sh">Asset</div><div class="dw-note">The linked device was deleted from Assets.${E.canEdit ? ` <a href="#" onclick="event.preventDefault();dwUnlink()">Clear the link</a>` : ""}</div></div>`;
  if(!E.canEdit) return "";
  return `<div class="dw-sec"><div class="dw-sh">Asset</div><div class="dw-acts">
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwLinkOpen()">\u{1F517} Link to an asset</button>
    <button type="button" class="btn btn-sm btn-secondary" onclick="dwAssetCreate([_dwE.sel.id])">+ Create in Assets</button></div></div>`;
}
window.dwUnlink = function(){ const it = _dwSelObj(); if(!it) return; dwEdBegin(); delete it.dev; dwEdChanged(); dwEdPanel(); };
window.dwLinkOpen = function(){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  const sys = dwSysOf(it), used = new Set(E.d.items.filter(x => x.dev && x !== it).map(x => x.dev));
  const L = (state.devices || []).filter(x => !used.has(x.id)).map(x => ({x, sc:(x.project === E.d.project ? 2 : 0) + (dwSysOfAsset(x.system) === (sys === "pole" ? "cctv" : sys) ? 1 : 0)}))
    .sort((a, b) => b.sc - a.sc || String(a.x.deviceName || "").localeCompare(String(b.x.deviceName || ""))).map(o => o.x);
  window._dwLinkL = L;
  dwSheet(`${dwSheetHead("Link " + (it.tag || "device") + " to an asset", E.d.project ? "Devices of " + E.d.project + " first" : "")}
    <div class="dw-body"><input type="search" placeholder="Search name, serial, model, IP…" oninput="dwLinkFilter(this.value)" autofocus>
    <div class="dw-list" id="dwLinkList">${_dwLinkRows(L)}</div></div>`, {wide:true});
};
// v347: 400 rows at a time, but the search goes through every device: with more than 400 in Assets
// the others could not be found here at all.
function _dwLinkRows(L){
  return L.slice(0, 400).map(x => `<button type="button" class="dw-li" onclick="dwLinkPick(${jsArg(x.id)})">
      <b>${_dwEsc(x.deviceName || x.model || "Device")}</b><span>${_dwEsc([x.serialNumber ? "SN " + x.serialNumber : "", x.model, x.site || x.area, x.project].filter(Boolean).join(" · "))}</span></button>`).join("")
    + (L.length > 400 ? `<div class="dw-note">${(L.length - 400).toLocaleString("en-GB")} more: search to find them.</div>` : !L.length ? `<div class="dw-note">${(window._dwLinkL || []).length ? "No device matches." : "No devices in Assets yet."}</div>` : "");
}
window.dwLinkFilter = function(q){
  const el = document.getElementById("dwLinkList"); if(!el) return;
  q = _digitsAscii(String(q || "")).toLowerCase().trim();
  el.innerHTML = _dwLinkRows((window._dwLinkL || []).filter(x => !q || _digitsAscii([x.deviceName, x.serialNumber, x.model, x.ipAddress, x.site, x.area, x.deviceCode].join(" ")).toLowerCase().includes(q)));
};
window.dwLinkPick = function(id){
  const E = _dwE, it = _dwSelObj(), dev = (state.devices || []).find(x => x.id === id);
  if(!E || !it || !dev) return;
  dwEdBegin();
  it.dev = id;
  it.p = it.p || {};
  if(!it.p.m && dev.model) it.p.m = dev.model;
  if(!it.p.ip && dev.ipAddress) it.p.ip = dev.ipAddress;
  dwEdChanged(); dwSheetClose(); dwEdPanel();
  saveToast(`${it.tag} linked to ${dev.deviceName || dev.serialNumber || "the asset"} ✓`);
};
// Create devices in Assets from symbols (one, or every unlinked one).
window.dwAssetCreate = async function(ids){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d;
  const list = (ids && ids.length ? d.items.filter(x => ids.includes(x.id)) : d.items).filter(x => !x.dev && dwKind(x.k) && !dwKind(x.k).door && !dwKind(x.k).na);
  if(!list.length) return toast("Every device here is already linked");
  if(list.length > 1 && !await uiConfirm(`Create ${list.length} devices in Assets for ${d.project || "this drawing"}?\n\nEach gets its tag as device code; serial numbers are added in Assets when the device is installed.`, {okText:"Create", danger:false})) return;
  dwEdBegin();
  let n = 0, old = 0;
  const used = new Set((state.drawings || []).concat([d]).flatMap(x => (x.items || []).map(q => q.dev).filter(Boolean)));
  for(const it of list){
    // v342: already created from this drawing, and the link lost (Undo, or closed
    // without saving): link it again. Creating it a second time doubled the asset.
    const had = it.tag && (state.devices || []).find(x => x.drawing === E.id && x.deviceCode === it.tag && !used.has(x.id));
    if(had){ it.dev = had.id; used.add(had.id); old++; continue; }
    const K = dwKind(it.k), p = it.p || {}, id = dwId("dv");
    const rec = {id, serialNumber:"", deviceName:K.lb, deviceCode:it.tag || "", project:d.project || "", projectCode:"",
      area:d.area || "", site:d.site || "", ipAddress:p.ip || "", vendor:"", model:p.m || "", system:dwAssetSystemName(K.sys, d.project),
      installDate:"", warrantyExp:"", stack:"", status:dwStatusOf(E.id, it.id) === "commissioned" ? "Active" : "Inactive",
      drawing:E.id, updatedAt:dwNow()};
    if(await fbSave("devices", rec)){ dwStatePut("devices", rec); it.dev = id; n++; }
    else break;
  }
  dwEdChanged(); dwEdPanel();
  if(n || old) saveToast([n ? `${n} device${n === 1 ? "" : "s"} created in Assets` : "", old ? `${old} already there, linked again` : ""].filter(Boolean).join(", ") + " ✓ — save the drawing to keep the links");
};
// ── Cables, areas, text ──
function dwPropsCableHTML(c){
  const E = _dwE, d = E.d, L = dwCableLen(c, d), ed = E.canEdit;
  const tagOf = id => { const it = d.items.find(x => x.id === id); return it ? it.tag : "—"; };
  return `<div class="dw-ph"><span class="dw-cabsw" style="--c:${(DW_CABLES[c.t] || DW_CABLES.cat6).c}"></span><div class="dw-pht"><input class="dw-tag" value="${_dwEsc(c.tag || "")}" ${ed ? `onchange="dwSetP('tag',this.value)"` : "disabled"} aria-label="Cable tag"><span>Cable · ${_dwEsc(tagOf(c.from))} → ${_dwEsc(c.xf && typeof dwBldXfTo === "function" ? dwBldXfTo(c, d) : tagOf(c.to))}</span></div>
    <button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">
    ${_dwFld("Type", typeof dwCbTypeSel === "function" ? dwCbTypeSel(c) : _dwSel("t", c.t, Object.keys(DW_CABLES).map(k => [k, DW_CABLES[k].lb]), true))}
    ${_dwFld("Vertical runs (m)", _dwInp("vert", c.vert, "number"))}
    ${_dwFld("Slack (%)", _dwInp("slack", c.slack, "number", `placeholder="${dwRound(Number(d.slack) >= 0 ? d.slack : 10, 1)} (drawing)"`))}</div>
    ${L.ok ? `<div class="dw-kv"><div><span>Route</span><b>${dwFmtLen(L.plan)} m</b></div><div><span>Vertical</span><b>${dwFmtLen(L.vert)} m</b></div><div><span>Slack</span><b>${dwRound(L.slack, 1)}%</b></div><div><span>To order</span><b>${typeof dwCbNq === "function" && dwCbNq(c) > 1 ? dwCbNq(c) + " × " : ""}${dwFmtLen(L.total)} m</b></div></div>`
           : `<div class="dw-note">Lengths need a scale — calibrate the drawing.</div>`}
    <div class="dw-note">Drag a point to move it, the small + to add a bend, tap a point to remove it.</div></div>
  ${typeof dwCwHTML === "function" ? dwCwHTML(c) : ""}${typeof dwBldCableHTML === "function" ? dwBldCableHTML(c) : ""}${typeof dwMepCableHTML === "function" ? dwMepCableHTML(c) : ""}
  ${typeof dwCbCableHTML === "function" ? dwCbCableHTML(c) : ""}
  ${ed ? `<div class="dw-acts">${c.xf ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCableReverse()">⇄ Reverse</button>`}<button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button></div>` : ""}</div>`;
}
window.dwCableReverse = function(){
  const c = _dwSelObj(); if(!c || !c.pts) return;
  if(c.xf) return toast("This cable goes on to another floor from its last point, so it runs that way only");      // v347: it left the floor at the device, with a wrong length
  dwEdBegin();
  const p = []; for(let i = c.pts.length - 2; i >= 0; i -= 2) p.push(c.pts[i], c.pts[i + 1]);
  c.pts = p; const f = c.from; c.from = c.to; c.to = f;
  dwEdChanged(); dwEdPanel();
};
function _dwArea(p){ let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += (p[j] + p[i]) * (p[j + 1] - p[i + 1]); return Math.abs(a / 2); }
function dwPropsZoneHTML(z){
  const E = _dwE, d = E.d, u = dwUpm(d), ed = E.canEdit;
  return `<div class="dw-ph"><span class="dw-cabsw" style="--c:${(DW_ZONE_KIND[z.t] || DW_ZONE_KIND.zone).c}"></span><div class="dw-pht"><b>${_dwEsc((DW_ZONE_KIND[z.t] || DW_ZONE_KIND.zone).lb)}</b>
    <span>${u ? dwFmtLen(_dwArea(z.pts || []) / (u * u)) + " m²" : ""}</span></div><button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">
    ${_dwFld("Kind", _dwSel("t", z.t, Object.keys(DW_ZONE_KIND).map(k => [k, DW_ZONE_KIND[k].lb]), true))}
    ${_dwFld("Label", _dwInp("lb", z.lb, "text", `placeholder="${z.t === "zone" ? "Z01 Lobby" : ""}"`))}
    ${_dwFld("Label angle (°)", _dwInp("r", z.r, "number"))}</div></div>
  ${typeof dwMepZoneHTML === "function" ? dwMepZoneHTML(z) : ""}
  ${typeof dwCbZoneHTML === "function" ? dwCbZoneHTML(z) : ""}
  ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button></div>` : ""}</div>`;
}
function dwPropsNoteHTML(n){
  const ed = _dwE.canEdit;
  return `<div class="dw-ph"><div class="dw-pht"><b>Text</b></div><button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button></div>
  <div class="dw-pb"><div class="dw-sec">${_dwFld("Text", `<textarea rows="3" ${ed ? `onchange="dwSetP('s',this.value)"` : "disabled"}>${_dwEsc(n.s || "")}</textarea>`, "w")}
    <div class="dw-grid2">${_dwFld("Size", _dwSel("sz", n.sz || 1, [[0.8, "Small"], [1, "Normal"], [1.5, "Large"], [2.2, "Title"]]))}
    ${_dwFld("Angle (°)", _dwInp("r", n.r, "number"))}</div><div class="dw-tgs">${_dwChkF("b", !!n.b, "Bold")}</div></div>
  ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button></div>` : ""}</div>`;
}
window.dwDeleteSel = function(){
  const E = _dwE; if(!E || !E.sel || !E.canEdit) return;
  if(typeof dwArchIsSel === "function" && dwArchIsSel(E.sel.t)) return dwArchDelete();
  const d = E.d, id = E.sel.id;
  dwEdBegin();
  if(E.sel.t === "item"){
    d.items = d.items.filter(x => x.id !== id);
    d.cables.forEach(c => { if(c.from === id) c.from = ""; if(c.to === id) c.to = ""; });
    d.items.forEach(x => { if(x.p && x.p.pole === id) delete x.p.pole; if(x.p && x.p.onpole === id) delete x.p.onpole; });
    if(typeof dwMepOnItemDelete === "function") dwMepOnItemDelete(d, id);
    if(typeof dwRkOnItemDelete === "function") dwRkOnItemDelete(d, id);
    if(typeof dwCbOnItemDelete === "function") dwCbOnItemDelete(d, id);
  } else if(E.sel.t === "cable") d.cables = d.cables.filter(x => x.id !== id);
  else if(E.sel.t === "tray"){ d.trays = (d.trays || []).filter(x => x.id !== id); if(typeof dwMepOnTrayDelete === "function") dwMepOnTrayDelete(d, id); }
  else if(E.sel.t === "zone") d.zones = d.zones.filter(x => x.id !== id);
  else if(E.sel.t === "note") d.notes = d.notes.filter(x => x.id !== id);
  E.sel = null;
  dwEdChanged(); dwEdPanel();
  dwEdHint("Deleted — Undo brings it back", 2500);
};
window.dwDupSel = function(){
  const E = _dwE, it = _dwSelObj(); if(!E || !it) return;
  if(E.sel.t === "fx" || E.sel.t === "col") return dwArchDup();
  if(E.sel.t !== "item") return;
  dwEdBegin();
  const R = Math.max(_dwRbI(it), 14 / E.s), c = dwClone(it);
  c.id = dwId("i"); c.x = it.x + R * 2.5; c.y = it.y; c.tag = dwNextTag(it.k, E.d);
  delete c.dev; if(c.p && !(dwKind(c.k) || {}).rack) delete c.p.pole; if(c.p) delete c.p.onpole;
  if(c.p) ["ip", "mac", "sn", "port", "addr"].forEach(k => { delete c.p[k]; });      // v347: an address, a switch port and a serial number belong to one device: the copy had the first one's
  if(typeof dwNtUnlb === "function") dwNtUnlb(c.p);      // v370
  E.d.items.push(c);
  E.sel = {t:"item", id:c.id};
  dwEdChanged(); dwEdPanel();
};
window.dwCableFrom = function(id){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it) return;
  if(typeof dwCbOnStart === "function") dwCbOnStart(it); else E.cableType = DW_CABLE_BY_SYS[dwSysOf(it)] || "cat6";
  dwSetMode("cable");
  const pos = dwKind(it.k).rack ? [it.x, it.y] : dwEdItemPos(it);
  E.tmp = {kind:"cable", pts:[pos[0], pos[1]], from:id, to:""};
  dwEdRenderTmp(); dwEdModeHint();
};

// ── Menu ─────────────────────────────────────────────────────────────────────
window.dwMenu = async function(){
  const E = _dwE; if(!E) return;
  const d = E.d, ed = E.canEdit;
  const racks = d.items.filter(x => dwKind(x.k) && dwKind(x.k).rack).length, poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole).length;
  const cams = d.items.filter(x => (dwKind(x.k) || {}).cam).length;
  const unl = d.items.filter(x => !x.dev && dwKind(x.k) && !dwKind(x.k).door && !dwKind(x.k).na).length;
  // exporting a security layout is an edit right, or the Export permission
  const canEx = ed || (typeof hasCap === "function" && hasCap("canExport"));
  const bld = typeof dwHasArch === "function" && dwHasArch(d), walls = (d.walls || []).some(w => w.ty !== "sep");
  const v = await uiChoose(dwTitleOf(d), [
    canEx ? {v:"export", label:"⬇ Export — PDF, picture, DXF, Excel", primary:true} : null,
    walls ? {v:"3d", label:"◈ 3D view"} : null,
    {v:"sched", label:"☰ Device schedule"},
    bld ? {v:"asched", label:"☰ Rooms, doors and windows"} : null,
    ed && cams && typeof dwCamHOpen === "function" ? {v:"camh", label:`\u2195 Height of all cameras (${cams})`} : null,
    ed ? {v:"build", label:E.tb === "arch" ? "⚡ Back to the ELV design" : "🏗 Draw the building — walls, doors, rooms"} : null,
    ed && d.bg && d.bg.kind === "dxf" && typeof dwCadSwitch === "function" ? {v:"cad", label:E.tb === "cad" ? "⚡ Back to the ELV design" : `✎ Edit the ${d.bg.pdf ? "lines of the plan" : "AutoCAD background"} — move, copy, layers`} : null,
    ed && typeof dwWlCan === "function" && dwWlCan(E) ? {v:"wl", label:`🧱 Walls from the ${dwPlanNm(d)} — turn them into 3D walls`} : null,
    ed && typeof dwDvCan === "function" && dwDvCan(E) ? {v:"dv", label:`📷 Devices from the ${dwPlanNm(d)} — its cameras, readers and more become Girêk's`} : null,      // v350
    ed ? {v:"plan", label:d.bg && d.bg.fid ? "📐 Replace the plan — DWG, DXF, ZIP, PDF or picture" : "📐 Add a plan — DWG, DXF, ZIP, PDF or picture"} : null,
    ed && d.bg && d.bg.fid && typeof dwPdFit === "function" ? {v:"pdfit", label:"⇲ Move the plan into its place under the drawing"} : null,      // v385
    ed ? {v:"set", label:"⚙ Drawing settings"} : null,
    d.items.length && typeof dwSzOpen === "function" ? {v:"sizes", label:"⤢ Symbol sizes"} : null,      // v353
    {v:"layers", label:"▤ Layers & view"},
    d.bg && d.bg.miss && d.bg.miss.length && typeof dwMissOpen === "function" ? {v:"miss", label:"ⓘ What of the AutoCAD file is not shown"} : null,
    {v:"revs", label:"✎ Revisions"},
    racks ? {v:"racks", label:`▤ Rack elevations (${racks})`} : null,
    poles ? {v:"poles", label:`↕ Pole details (${poles})`} : null,
    ...(typeof dwBldMenuItems === "function" ? dwBldMenuItems(d, ed) : []),
    ...(typeof dwMepMenuItems === "function" ? dwMepMenuItems(d, ed) : []),
    ...(typeof dwRkMenuItems === "function" ? dwRkMenuItems(d, ed) : []),
    ...(typeof dwCbMenuItems === "function" ? dwCbMenuItems(d, ed) : []),
    typeof dwCalcOpen === "function" ? {v:"calc", label:"🧮 ELV calculators — NVR storage, fire alarm battery, UPS time, solar PV"} : null,
    typeof dwCheckOpen === "function" ? {v:"chk", label:"⚠ Design checks — detector coverage, clashes"} : null,
    ed ? {v:"cal", label:"↦ Calibrate the scale"} : null,
    ed ? {v:"renum", label:"# Renumber tags"} : null,
    ed && unl ? {v:"assets", label:`+ Create ${unl} device${unl === 1 ? "" : "s"} in Assets`} : null,
    {v:"close", label:"Close the drawing"}].filter(Boolean), {title:d.sheetNo || "Drawing"});
  if(typeof dwBldMenuDo === "function" && dwBldMenuDo(v)) return;
  if(typeof dwMepMenuDo === "function" && dwMepMenuDo(v)) return;
  if(typeof dwRkMenuDo === "function" && dwRkMenuDo(v)) return;
  if(typeof dwCbMenuDo === "function" && dwCbMenuDo(v)) return;
  if(v === "export" && canEx){ if(typeof dwExportOpen === "function") dwExportOpen(); }
  else if(v === "3d"){ if(typeof dw3dOpen === "function") dw3dOpen(); }
  else if(v === "asched") dwArchSchedOpen();
  else if(v === "build") dwTbSwitch();
  else if(v === "cad") dwCadSwitch();
  else if(v === "wl") dwWlOpen();
  else if(v === "pdfit") dwPdFit();
  else if(v === "miss") dwMissOpen();
  else if(v === "dv") dwDvOpen();
  else if(v === "sched") dwScheduleOpen();
  else if(v === "set") dwSettingsOpen();
  else if(v === "sizes") dwSzOpen();
  else if(v === "plan") dwPickPlan(dwPlanChosen);
  else if(v === "layers") dwLayersOpen();
  else if(v === "revs") dwRevsOpen();
  else if(v === "calc"){ if(typeof dwCalcOpen === "function") dwCalcOpen(); }
  else if(v === "chk"){ if(typeof dwCheckOpen === "function") dwCheckOpen(); }
  else if(v === "racks"){ const r = d.items.find(x => dwKind(x.k) && dwKind(x.k).rack); if(r) dwRackOpen(r.id); }
  else if(v === "poles"){ const p = d.items.find(x => dwKind(x.k) && dwKind(x.k).pole); if(p) dwPoleOpen(p.id); }
  else if(v === "cal") dwSetMode("cal");
  else if(v === "renum") dwRenumber();
  else if(v === "camh") dwCamHOpen();
  else if(v === "assets") dwAssetCreate(null);
  else if(v === "close") dwClose();
};
// ── Settings ──
window.dwSettingsOpen = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, projects = (state.projects || []).map(p => p.name).filter(Boolean).sort();
  const std = DW_COV_STD[d.covStd] || DW_COV_STD.iec2025;
  const opt = (v, cur, lb) => `<option value="${_dwEsc(v)}" ${String(v) === String(cur) ? "selected" : ""}>${_dwEsc(lb == null ? v : lb)}</option>`;
  const u = dwUpm(d);
  dwSheet(`${dwSheetHead("Drawing settings", d.sheetNo || "")}
  <div class="dw-body">
    <label class="dw-lbl">Title</label><input id="dwSTitle" value="${_dwEsc(d.title || "")}">
    <div class="dw-2"><div><label class="dw-lbl">Drawing number</label><input id="dwSNo" value="${_dwEsc(d.sheetNo || "")}"></div>
      <div><label class="dw-lbl">Status</label><select id="dwSSt">${Object.keys(DW_STATUS).map(k => opt(k, d.status || "draft", DW_STATUS[k].lb)).join("")}</select></div></div>
    <label class="dw-lbl">Project</label><select id="dwSProj"><option value="">—</option>${d.project && !projects.includes(d.project) ? opt(d.project, d.project, d.project + " (not in Projects)") : ""}${projects.map(p => opt(p, d.project)).join("")}</select>
    <div class="dw-2"><div><label class="dw-lbl">Area</label><input id="dwSArea" value="${_dwEsc(d.area || "")}"></div><div><label class="dw-lbl">Site</label><input id="dwSSite" value="${_dwEsc(d.site || "")}"></div></div>
    <div class="dw-2"><div><label class="dw-lbl">Level code (tags)</label><input id="dwSLvl" value="${_dwEsc(d.lvl || "")}" maxlength="8"></div>
      <div><label class="dw-lbl">Sheet</label><select id="dwSPaper">${Object.keys(DW_PAPER).map(p => opt(p, d.paper)).join("")}</select></div></div>
    <div class="dw-2"><div><label class="dw-lbl">Scale</label><select id="dwSScale">${dwScaleOptions(d.scale || 0)}</select></div>
      <div><label class="dw-lbl">North (° from up)</label><input id="dwSNorth" type="number" step="any" value="${Number(d.north) || 0}"></div></div>
    <div class="dw-note">Sheets are ISO A sizes (ISO 5216/5457), landscape, with a 20 mm filing margin on the left. ${u ? `This sheet prints now at <b>${_dwEsc(dwPlotLabel(d))}</b> on ${_dwEsc(d.paper || "A1")}. ` : ""}Automatic picks the nearest standard scale that fits; ISO 5455 prefers 1:20, 1:50, 1:100, 1:200, 1:500.</div>
    <div class="dw-2"><div><label class="dw-lbl">Symbol size (mm on paper)</label><input id="dwSSym" type="number" step="0.5" min="${Math.min(1, Number(d.sym) || 6)}" max="20" value="${d.sym}"></div>
      <div><label class="dw-lbl">Lettering (mm on paper)</label><input id="dwSTxt" type="number" step="0.1" min="${Math.min(0.8, Number(d.txt) || 2.2)}" max="10" value="${d.txt}"></div></div>
    ${typeof dwSzOpen === "function" && d.items.length ? `<button type="button" class="btn btn-sm btn-secondary" style="margin-top:8px" onclick="dwSettingsApply();dwSzOpen()">⤢ A size for each kind of device</button>` : ""}
    <div class="dw-sh" style="margin-top:12px">Camera coverage</div>
    <select id="dwSCov" onchange="dwSettingsCov(this.value)">${Object.keys(DW_COV_STD).map(k => opt(k, d.covStd, DW_COV_STD[k].lb)).join("")}</select>
    <div class="dw-tgs" id="dwSCovL">${std.levels.map(l => `<label class="dw-tg"><input type="checkbox" data-k="${l.k}" ${d.covShow.includes(l.k) ? "checked" : ""}><span><i class="dw-dot" style="background:${l.c}"></i>${l.lb} (${l.ppm} px/m)</span></label>`).join("")}</div>
    <div class="dw-2"><div><label class="dw-lbl">Target height (m)</label><input id="dwSTh" type="number" step="0.1" value="${Number(d.covTh) >= 0 ? d.covTh : 1.6}"></div>
      <div><label class="dw-lbl">Cable slack (%)</label><input id="dwSSlack" type="number" step="1" value="${Number(d.slack) >= 0 ? d.slack : 10}"></div></div>
    <div class="dw-sh" style="margin-top:12px">Background</div>
    <div class="dw-note">${d.bg && d.bg.name ? _dwEsc(d.bg.name) + " · " : ""}${u ? `1 m = ${dwRound(u, 4)} units${d.units ? " (" + _dwEsc(d.units) + ")" : ""}` : "not calibrated"}</div>
    <select id="dwSBgm">${opt("gray", d.bgMode, "Grey — devices stand out")}${opt("color", d.bgMode, "Original colours (AutoCAD colours)")}</select>
    <label class="dw-file"><input type="file" accept="${DW_PLAN_ACCEPT}" onchange="dwReplaceBg(this)"><span>${d.bg && d.bg.fid ? "Replace the plan…" : "Add a plan — DWG, DXF, ZIP, PDF or picture…"}</span></label>
    ${typeof dwArchSettingsHTML === "function" ? dwArchSettingsHTML(d) : ""}
    <label class="dw-lbl">General notes (printed on the sheet)</label><textarea id="dwSNotes" rows="3">${_dwEsc(d.gnotes || "")}</textarea>
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwSettingsApply()">Apply</button></div>`, {sticky:true, wide:true});
};
window.dwSettingsCov = function(k){
  const std = DW_COV_STD[k] || DW_COV_STD.iec2025, box = document.getElementById("dwSCovL"); if(!box) return;
  box.innerHTML = std.levels.map(l => `<label class="dw-tg"><input type="checkbox" data-k="${l.k}" ${std.def.includes(l.k) ? "checked" : ""}><span><i class="dw-dot" style="background:${l.c}"></i>${l.lb} (${l.ppm} px/m)</span></label>`).join("");
};
window.dwSettingsApply = function(){
  const E = _dwE; if(!E) return;
  const title = _dwVal("dwSTitle");
  if(!title) return toast("The drawing needs a title");
  dwEdBegin();
  const d = E.d, num = (id, def) => { const v = parseFloat(_dwVal(id)); return isFinite(v) ? v : def; };
  d.title = title; d.sheetNo = _dwVal("dwSNo") || d.sheetNo; d.status = _dwVal("dwSSt") || "draft";
  const pj0 = d.project || "";
  d.project = _dwVal("dwSProj"); const p = (state.projects || []).find(x => x.name === d.project);
  d.client = projClientOf(p) || (d.project === pj0 ? d.client : "") || "";      // v347: moved to a project without a client, the sheet still printed the client of the project before
  d.area = _dwVal("dwSArea"); d.site = _dwVal("dwSSite"); d.lvl = _dwVal("dwSLvl").toUpperCase();
  d.paper = _dwVal("dwSPaper") || "A1"; d.scale = Number(_dwVal("dwSScale")) || 0; d.north = num("dwSNorth", 0);
  d.sym = Math.max(Math.min(1, Number(d.sym) || 6), Math.min(20, num("dwSSym", 6))); d.txt = Math.max(Math.min(0.8, Number(d.txt) || 2.2), Math.min(10, num("dwSTxt", 2.2)));
  d.covStd = _dwVal("dwSCov") || "iec2025";
  d.covShow = [...document.querySelectorAll("#dwSCovL input[type=checkbox]")].filter(c => c.checked).map(c => c.getAttribute("data-k"));
  d.covTh = Math.max(0, num("dwSTh", 1.6)); d.slack = Math.max(0, num("dwSSlack", 10));
  d.bgMode = _dwVal("dwSBgm") || "gray";
  d.gnotes = (document.getElementById("dwSNotes") || {}).value || "";
  if(typeof dwArchSettingsApply === "function") dwArchSettingsApply(d);
  if(d.scale > 0 && !dwUpm(d)) toast("⚠ A scale needs a calibrated drawing — printing will fit to the sheet until then");
  dwSheetClose();
  dwEdChanged(); dwEdTitle(); dwEdRenderAll();
};
window.dwReplaceBg = function(input){
  const f = input && input.files && input.files[0];
  if(input) input.value = "";
  if(f) dwPlanChosen(f);
};
// v306: one way in for a plan chosen in the editor, its menu or the list
window.dwPlanChosen = function(f){
  const E = _dwE;
  if(!E || !f) return;
  dwSheetClose();
  if((E.d.items.length || E.d.cables.length) && !/\.(pdf|png|jpe?g|webp|gif|bmp)$/i.test(f.name || "")) toast("Devices keep their coordinates — use the same drawing (same origin) so they stay in place");
  dwImportFile(E.id, f);
};
// ── Layers & view ──
window.dwLayersOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, V = E.view, cnt = {};
  d.items.forEach(it => { const s = dwSysOf(it); cnt[s] = (cnt[s] || 0) + 1; });
  const tg = (on, fn, lb, extra) => `<label class="dw-tg"><input type="checkbox" ${on ? "checked" : ""} onchange="${fn}"><span>${lb}${extra ? `<em>${extra}</em>` : ""}</span></label>`;
  const used = dwSysUsed(d), hidden = DW_SYS_ORDER.filter(s => V.sys[s] === false).length;
  const bgl = E.bg && E.bg.kind === "dxf" ? E.bg.layers : [];
  dwSheet(`${dwSheetHead("Layers & view")}<div class="dw-body" id="dwLayersBox">
    <div class="dw-sh">Systems${hidden ? ` <button type="button" class="dw-only" onclick="dwSysAll()">Show all</button>` : ""}</div>
    <div class="dw-note">Hidden systems are left off the screen, the PDF and the pictures, cables included. "Only" shows one system by itself.</div>
    <div class="dw-tgs col">${DW_SYS_ORDER.map(s => `<div class="dw-sysrow">${tg(V.sys[s] !== false, `dwToggleSys('${s}')`, `<i class="dw-dot" style="background:${DW_SYS[s].c}"></i>${DW_SYS[s].lb}`, cnt[s] ? String(cnt[s]) : "")}${used.indexOf(s) >= 0 ? `<button type="button" class="dw-only" onclick="dwSysOnly('${s}')">Only</button>` : ""}</div>`).join("")}</div>
    <div class="dw-sh">Show</div><div class="dw-tgs col">
      ${tg(V.sheet !== false, "dwToggleView('sheet')", "Paper sheet \u2014 what prints", (d.paper || "A1") + (dwPlotLabel(d) ? " \u00B7 " + dwPlotLabel(d) : ""))}
      ${tg(V.cov, "dwToggleView('cov')", "Camera coverage")}${typeof dwCkRender === "function" ? tg(V.det, "dwToggleView('det')", "Detector coverage") + tg(V.clash, "dwToggleView('clash')", "Clash check flags") : ""}${typeof dwLiveLayers === "function" ? dwLiveLayers(tg, V) : ""}${tg(V.cab, "dwToggleView('cab')", "Cable routes", String(d.cables.length || ""))}${tg(V.tray !== false, "dwToggleView('tray')", "Containment", String((d.trays || []).length || ""))}
      ${tg(V.zones, "dwToggleView('zones')", "Areas & zones", String(d.zones.length || ""))}${tg(V.notes, "dwToggleView('notes')", "Texts", String(d.notes.length || ""))}
      ${tg(V.lbl, "dwToggleView('lbl')", "Tags & labels")}${tg(V.status, "dwToggleView('status')", "Colour by progress on site")}
      ${tg(V.bg, "dwToggleView('bg')", "Background")}${E.bg && E.canEdit ? tg(d.bgMode === "color", "dwToggleBgColour()", "Plan in its own colours") : ""}${E.canEdit && d.cad && (d.cad.hd || []).length && typeof dwDvShown === "function" ? tg(!!d.cad.hv, "dwDvShown(this.checked)", "AutoCAD symbols that became devices") : ""}
      ${E.canEdit && d.cables.length ? tg(d.cabTy !== false, "dwRtToggleCabTy()", "Cable type on cable labels") : ""}${E.canEdit && typeof dwFlTogAdr === "function" && d.items.some(i => (i.p || {}).addr) ? tg(d.faAdr !== false, "dwFlTogAdr()", "Loop and address of fire alarm devices") : ""}</div>
    ${V.status ? `<div class="dw-legend">${DW_MARK_ORDER.map(s => `<span><i class="dw-dot" style="background:${DW_MARK[s].c}"></i>${DW_MARK[s].lb}</span>`).join("")}</div>` : ""}
    ${typeof dwArchLayersHTML === "function" ? dwArchLayersHTML() : ""}${typeof dwBldLayersHTML === "function" ? dwBldLayersHTML() : ""}
    ${bgl.length && E.bg.cad && E.canEdit && typeof dwCadLayersOpen === "function" ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwCadLayersOpen()">▤ AutoCAD layers — colour, lock, rename, new</button></div>` : ""}
    ${bgl.length ? `<div class="dw-sh">Background layers (${bgl.length})</div><div class="dw-tgs col">${bgl.map(L => tg(V.lay[L.n] !== false, `dwToggleLay(${jsArg(L.n)})`, `<i class="dw-dot" style="background:${dwAci(L.c)}"></i>${_dwEsc(L.n)}`, L.polys.length ? String(L.polys.length) : "")).join("")}</div>` : ""}
  </div>`, {wide:true});
};
// v306: grey plan or its own colours, one tap from Layers & view
window.dwToggleBgColour = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  dwEdBegin();
  E.d.bgMode = E.d.bgMode === "color" ? "gray" : "color";
  dwEdChanged({noRender:true});
  dwEdRenderBg();
  if(document.getElementById("dwLayersBox")) dwLayersOpen();
};
window.dwToggleSys = function(s){ const E = _dwE; if(!E) return; E.view.sys[s] = E.view.sys[s] === false; dwEdKeepView(); dwEdRenderContent(); if(document.getElementById("dwLayersBox")) dwLayersOpen(); };
// v323: one system by itself, and everything back
window.dwSysOnly = function(s){
  const E = _dwE; if(!E || !DW_SYS[s]) return;
  DW_SYS_ORDER.forEach(k => { E.view.sys[k] = k === s; });
  dwEdKeepView(); dwEdRenderContent();
  if(document.getElementById("dwLayersBox")) dwLayersOpen();
  toast(`Showing ${DW_SYS[s].lb} only`);
};
window.dwSysAll = function(){
  const E = _dwE; if(!E) return;
  DW_SYS_ORDER.forEach(k => { E.view.sys[k] = true; });
  dwEdKeepView(); dwEdRenderContent();
  if(document.getElementById("dwLayersBox")) dwLayersOpen();
};
window.dwToggleLay = function(n){ const E = _dwE; if(!E) return; E.view.lay[n] = E.view.lay[n] === false; dwEdKeepView(); dwEdRenderBg(); };
// ── Revisions ──
function dwNextRev(r){
  const s = String(r || "").trim().toUpperCase();
  if(!s || s === "0" || s === "-") return "A";
  if(/^\d+$/.test(s)) return String(Number(s) + 1);
  if(/^[A-Z]+$/.test(s)){
    const a = s.split("");
    let i = a.length - 1;
    while(i >= 0){ if(a[i] === "Z"){ a[i] = "A"; i--; } else { a[i] = String.fromCharCode(a[i].charCodeAt(0) + 1); break; } }
    return (i < 0 ? "A" : "") + a.join("");
  }
  const m = /^(.*?)(\d+)$/.exec(s);
  return m ? m[1] + String(Number(m[2]) + 1).padStart(m[2].length, "0") : s + "1";
}
window.dwRevsOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, ed = E.canEdit;
  let app = "Waseem Shweiky";
  try{ const b = brandCfg(); if(b && b.approverName) app = b.approverName; }catch(e){}
  dwSheet(`${dwSheetHead("Revisions", d.sheetNo ? d.sheetNo + " · current Rev " + (d.rev || "0") : "")}
  <div class="dw-body">
    ${d.revs.length ? `<table class="dw-tbl"><thead><tr><th>Rev</th><th>Date</th><th>Description</th><th>By</th><th>Approved</th></tr></thead><tbody>
      ${d.revs.slice().reverse().map(r => `<tr><td><b>${_dwEsc(r.r)}</b></td><td>${_dwEsc(r.d)}</td><td>${_dwEsc(r.desc)}</td><td>${_dwEsc(r.by)}</td><td>${_dwEsc(r.app || "")}</td></tr>`).join("")}</tbody></table>`
      : `<div class="dw-note">No revision issued yet. The title block prints the revisions issued here.</div>`}
    ${typeof dwCmpHTML === "function" ? dwCmpHTML(d, ed) : ""}
    ${ed ? `<div class="dw-sh" style="margin-top:14px">Issue a new revision</div>
      <div class="dw-2"><div><label class="dw-lbl">Revision</label><input id="dwRR" value="${_dwEsc(dwNextRev(d.rev))}" maxlength="6"></div>
        <div><label class="dw-lbl">Date</label><input id="dwRD" type="date" value="${dwToday()}"></div></div>
      <label class="dw-lbl">Description</label><input id="dwRDesc" placeholder="e.g. Issued for approval" maxlength="120">
      <div class="dw-2"><div><label class="dw-lbl">Checked by</label><input id="dwRChk" maxlength="60"></div>
        <div><label class="dw-lbl">Approved by</label><input id="dwRApp" value="${_dwEsc(app)}" maxlength="60"></div></div>
      ${typeof dwRclOpen === "function" && dwRclOpen(d).length ? `<div class="dw-note">${dwRclOpen(d).length} revision cloud${dwRclOpen(d).length === 1 ? "" : "s"} with no revision yet will be marked with this revision.</div>` : ""}
      <label class="dw-lbl">Status after this revision</label><select id="dwRSt">${Object.keys(DW_STATUS).map(k => `<option value="${k}" ${k === (d.status || "draft") ? "selected" : ""}>${DW_STATUS[k].lb}</option>`).join("")}</select>` : ""}
  </div>
  ${ed ? `<div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-primary" onclick="dwRevIssue()">Issue revision</button></div>` : ""}`, {wide:true, sticky:ed});
};
window.dwRevIssue = async function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const r = _dwVal("dwRR").toUpperCase(), desc = _dwVal("dwRDesc");
  if(!r) return toast("Give the revision a letter or number");
  if(!desc) return toast("Describe what changed in this revision");
  if(E.d.revs.some(x => x.r === r)) return toast("Revision " + r + " already exists");
  dwEdBegin();
  E.d.revs.push({r, d:_dwVal("dwRD") || dwToday(), desc, by:dwMe(), chk:_dwVal("dwRChk"), app:_dwVal("dwRApp")});
  // v339: revision clouds that carry no revision yet mark this one's changes
  const _rcl = typeof dwRclOpen === "function" ? dwRclOpen(E.d) : [];
  _rcl.forEach(z => { z.lb = r; });
  E.d.rev = r; E.d.status = _dwVal("dwRSt") || E.d.status;
  dwSheetClose();
  dwEdChanged(); dwEdTitle();
  if(typeof dwSnapTake === "function"){ toast("Keeping a copy of this revision\u2026"); await dwSnapTake(E.d, E.d.revs[E.d.revs.length - 1]); if(_dwE !== E) return; }      // v355: to compare with later
  if(await dwSave(true)) saveToast(`Revision ${r} issued and saved ✓`);
};
// ── Renumber ──
// v342: a device names its switch by the switch's tag (or its rack's: RK-001-SW1).
// When those get other tags the names follow, or the IP and port lists point at
// the wrong switch.
function dwTagsMoved(d, pairs){
  const L = pairs.filter(x => x[0] && x[1] && x[0] !== x[1]).map(x => [String(x[0]).trim().toLowerCase(), x[1]]);
  if(L.length) d.items.forEach(x => {
    const s0 = x.p && x.p.sw ? String(x.p.sw).trim() : "", s = s0.toLowerCase(), h = s && L.find(([k]) => s === k || s.indexOf(k + "-") === 0);
    if(h) x.p.sw = h[1] + s0.slice(h[0].length);
  });
  if(typeof dwMepTagsMoved === "function") dwMepTagsMoved(d, pairs);      // v347: rack uplinks, feeders of a board
}
window.dwRenumber = async function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  if(!await uiConfirm("Renumber every device tag on this sheet?\n\nTags are numbered left to right, top to bottom, per type (CAM-…-001, 002 …). Tags you typed by hand are replaced too.", {okText:"Renumber", danger:false})) return;
  dwEdBegin();
  const d = E.d, R = dwSymR(d), band = R * 4, groups = {}, was = new Map(d.items.map(it => [it.id, it.tag]));
  d.items.forEach(it => { const pre = dwTagPrefix(it.k, d); (groups[pre] = groups[pre] || []).push(it); });
  Object.keys(groups).forEach(pre => {
    groups[pre].sort((a, b) => (Math.round(-dwItemCenter(a, d)[1] / band) - Math.round(-dwItemCenter(b, d)[1] / band)) || (dwItemCenter(a, d)[0] - dwItemCenter(b, d)[0]))
      .forEach((it, i) => { it.tag = pre + String(i + 1).padStart(3, "0"); });
  });
  dwTagsMoved(d, d.items.map(it => [was.get(it.id), it.tag]));
  dwEdChanged(); dwEdPanel();
  saveToast("Tags renumbered — save to keep them");
};
// ── Device schedule ──
window.dwScheduleOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, pr = dwProgress(d);
  const by = {};
  d.items.forEach(it => { const s = dwSysOf(it); (by[s] = by[s] || []).push(it); });
  dwSheet(`${dwSheetHead("Device schedule", `${pr.n} device${pr.n === 1 ? "" : "s"} · ${pr.pct}% done on site`)}
  <div class="dw-body">
    <div class="dw-kv">${DW_MARK_ORDER.map(s => `<div><span>${DW_MARK[s].lb}</span><b style="color:${DW_MARK[s].c}">${pr.by[s]}</b></div>`).join("")}</div>
    ${DW_SYS_ORDER.filter(s => by[s]).map(s => `<div class="dw-sh" style="margin-top:12px"><i class="dw-dot" style="background:${DW_SYS[s].c}"></i>${DW_SYS[s].lb} · ${by[s].length}</div>
      <div class="dw-list">${by[s].slice().sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true})).map(it => {
        const st = dwStatusOf(E.id, it.id), p = it.p || {};
        return `<button type="button" class="dw-li" onclick="dwSheetClose();dwEdFocus(${jsArg(it.id)})">${dwSymIconSVG(it.k, 22)}<b>${_dwEsc(it.tag || "")}</b>
          <span>${_dwEsc([DW_KINDS[it.k].lb, p.m, p.ip].filter(Boolean).join(" · "))}</span><em style="--c:${DW_MARK[st].c}">${DW_MARK[st].lb}</em></button>`;
      }).join("")}</div>`).join("") || `<div class="dw-note">No devices on this drawing yet.</div>`}
    ${d.cables.length ? `<div class="dw-sh" style="margin-top:12px">Cables · ${d.cables.length}</div>
      <div class="dw-list">${d.cables.map(c => { const L = dwCableLen(c, d); return `<button type="button" class="dw-li" onclick="dwSchedCable(${jsArg(c.id)})"><b>${_dwEsc(c.tag || "")}</b><span>${_dwEsc((DW_CABLES[c.t] || DW_CABLES.cat6).lb)}</span><em>${L.ok ? dwFmtLen(L.total) + " m" : ""}</em></button>`; }).join("")}</div>` : ""}
  </div>`, {wide:true});
};

window.dwSchedCable = function(id){
  const E = _dwE; if(!E) return;
  dwSheetClose();
  if(E.tb === "cad"){ E.tb = E.view.tb = "elv"; E.cs = []; E.ct = null; E.mode = ""; dwEdKeepView(); }      // v347: as for a device (dwEdFocus): with the CAD bar on, a cable tapped here opened nothing
  E.sel = {t:"cable", id};
  if(E.mode !== "select"){ E.mode = "select"; dwEdTools(); }
  dwEdRenderSel(); dwEdPanel();
};
// ── Rack elevation ───────────────────────────────────────────────────────────
window.dwRackOpen = function(id){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it) return;
  E.rackId = id;
  if(typeof dwEnIsBox === "function" && dwEnIsBox(it)) return dwEnBoxOpen(id);     // v309: a box has a mounting plate, not U
  const d = E.d, racks = d.items.filter(x => dwKind(x.k) && dwKind(x.k).rack && !(typeof dwEnIsBox === "function" && dwEnIsBox(x))), p = it.p || {}, ed = E.canEdit;
  dwSheet(`${dwSheetHead("Rack elevation", `${it.tag || "Rack"} · ${typeof dwEnSizeText === "function" ? dwEnSizeText(it) : `${p.u || 42} U · ${p.w || 600} × ${p.d || 1000} mm`}`)}
  <div class="dw-body dw-rack">
    ${racks.length > 1 ? `<select onchange="dwRackOpen(this.value)">${racks.map(r => `<option value="${_dwEsc(r.id)}" ${r.id === id ? "selected" : ""}>${_dwEsc(r.tag)}</option>`).join("")}</select>` : ""}
    <div class="dw-rack-w"><div class="dw-rack-v" id="dwRackV"></div>
    <div class="dw-rack-l"><div id="dwRackSum" class="dw-note"></div>
      <div id="dwRackRows"></div>
      ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwRackAdd()">+ Add equipment</button><div class="dw-note">U is the lowest U the unit takes. Height is how many U it takes itself: a 24-port panel is usually 1.</div>` : ""}
      <div id="dwRkTools"></div>
      ${ed ? `
      <div class="dw-sh" style="margin-top:12px">TIA-606 rack ID</div>
      <div class="dw-2"><div><label class="dw-lbl">Room</label><input id="dwRkRoom" placeholder="DC1" maxlength="8"></div><div><label class="dw-lbl">Row + position</label><input id="dwRkPos" placeholder="A01" maxlength="6"></div></div>
      <div class="dw-rk-b"><button type="button" class="btn btn-sm btn-secondary" onclick="dwRackTag()">Set tag to Room.RowPos</button></div>` : ""}
    </div></div>
  </div>`, {wide:true});
  dwRackPaint();
};
function dwRackPaint(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId); if(!it) return;
  const p = it.p || {}, eq = p.eq || [], U = Number(p.u) || 42, ed = E.canEdit;
  const v = document.getElementById("dwRackV");
  // v375: large enough to read; a tap on a unit goes to its line
  if(v) v.innerHTML = typeof dwRk3Screen === "function" ? (eq.length ? `<div class="dw-note">Tap a unit to go to its line in the list below.</div>` : "") + dwRk3Screen(it, E.d, Math.max(280, Math.min(440, (v.parentNode || v).clientWidth - 12))) : dwRackSVG(it, E.d, {w:260});
  // v336: space from the rack planner (front and rear rails, U counted once)
  const bad = new Set();
  let used = eq.reduce((a, q) => a + Math.max(1, Number(q.h) || 1), 0);
  if(typeof dwRkSpace === "function"){
    const S = dwRkSpace(it); used = S.used;
    S.bad.forEach(i => bad.add(i)); S.out.forEach(i => bad.add(i)); S.clash.forEach(i => bad.add(i));
  } else {
    const occ = new Array(U + 2).fill(0);
    eq.forEach((q, i) => { const u0 = Number(q.u) || 1, h = Math.max(1, Number(q.h) || 1);
      if(u0 < 1 || u0 + h - 1 > U) bad.add(i);
      for(let k = u0; k < u0 + h; k++){ if(k >= 1 && k <= U){ if(occ[k]) { bad.add(i); bad.add(occ[k] - 1); } occ[k] = i + 1; } } });
  }
  const pw = eq.reduce((a, q) => a + (Number(q.w) || 0), 0);
  const sum = document.getElementById("dwRackSum");
  if(sum) sum.innerHTML = (typeof dwRkSumHTML === "function" ? dwRkSumHTML(it) : "") + `<b>${used}</b> of ${U} U used (${Math.round(used * 100 / U)}%) · <b>${pw.toLocaleString("en-GB")} W</b>${bad.size ? ` · <b style="color:var(--danger)">⚠ ${bad.size} item${bad.size === 1 ? "" : "s"} to put right</b>${typeof dwRkWhy === "function" ? dwRkWhy(it).map(x => `<div style="color:var(--danger)">${_dwEsc(x)}</div>`).join("") : ""}` : ""}`;
  const tools = document.getElementById("dwRkTools");
  if(tools) tools.innerHTML = typeof dwRkRackToolsHTML === "function" ? dwRkRackToolsHTML(it, ed) : "";
  const rows = document.getElementById("dwRackRows");
  if(rows) rows.innerHTML = eq.map((q, i) => `<div class="dw-eq${bad.has(i) ? " bad" : ""}" id="dwEq${i}">
    <div class="dw-eq-a"><label>U<input type="number" min="1" max="${U}" value="${_dwEsc(q.u)}" ${ed ? `onchange="dwRackSet(${i},'u',this.value,1)"` : "disabled"}></label>
      <label title="How many U the unit itself takes, not the rack">Height (U)<input type="number" min="1" max="${U}" value="${_dwEsc(q.h || 1)}" ${ed ? `onchange="dwRackSet(${i},'h',this.value,1)"` : "disabled"}></label>
      <label>Watts<input type="number" min="0" value="${_dwEsc(q.w == null ? "" : q.w)}" ${ed ? `onchange="dwRackSet(${i},'w',this.value,1)"` : "disabled"}></label>
      ${q.t === "patch" || q.t === "odf" || (typeof DW_RK_PDEF !== "undefined" && q.t in DW_RK_PDEF) ? `<label>Ports<input type="number" min="1" max="144" value="${_dwEsc(q.ports || (typeof dwRkPortsOf === "function" ? dwRkPortsOf(q) : 24))}" ${ed ? `onchange="dwRackSet(${i},'ports',this.value,1)"` : "disabled"}></label>` : ""}</div>
    <div class="dw-eq-b"><input placeholder="Name" value="${_dwEsc(q.n || "")}" ${ed ? `onchange="dwRackSet(${i},'n',this.value)"` : "disabled"}>
      <select ${ed ? `onchange="dwRackSet(${i},'t',this.value,0,1)"` : "disabled"}>${Object.keys(DW_EQ).map(k => `<option value="${k}" ${k === q.t ? "selected" : ""}>${DW_EQ[k].lb}</option>`).join("")}</select>
      <input placeholder="Model" value="${_dwEsc(q.m || "")}" ${ed ? `onchange="dwRackSet(${i},'m',this.value)"` : "disabled"}>
      ${ed ? `<button type="button" class="dw-x sm" aria-label="Remove" onclick="dwRackDel(${i})">✕</button>` : ""}</div>${typeof dwRkEqMoreHTML === "function" ? dwRkEqMoreHTML(it, q, i, ed) : ""}</div>`).join("") || `<div class="dw-note">No equipment yet.</div>`;
}
window.dwRackAdd = function(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId); if(!it) return;
  dwEdBegin();
  const p = it.p = it.p || {}, eq = p.eq = p.eq || [], U = Number(p.u) || 42;
  const occ = new Array(U + 2).fill(false);
  eq.forEach(q => { if(q.sd === "r") return; for(let k = Number(q.u) || 1; k < (Number(q.u) || 1) + Math.max(1, Number(q.h) || 1); k++) occ[k] = true; });   // v336: rear units leave the front free
  let u = U; while(u >= 1 && occ[u]) u--;
  eq.push({id:dwId("q"), u:Math.max(1, u), h:1, n:"", t:"patch", m:"", w:0, ports:24});
  dwEdChanged({noRender:true}); dwRackPaint();
};
window.dwRackSet = function(i, k, v, num, rerender){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId); if(!it || !it.p || !it.p.eq || !it.p.eq[i]) return;
  dwEdBegin();
  it.p.eq[i][k] = num ? (parseFloat(v) || 0) : String(v || "").trim();
  // v307: switches, routers and PDUs keep a port count too (their front panel)
  if(k === "t" && it.p.eq[i].t !== "patch" && it.p.eq[i].t !== "odf" && !(typeof DW_RK_PDEF !== "undefined" && it.p.eq[i].t in DW_RK_PDEF)) delete it.p.eq[i].ports;
  dwEdChanged({noRender:true}); dwRackPaint();
};
window.dwRackDel = function(i){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId); if(!it || !it.p || !it.p.eq) return;
  dwEdBegin(); const gone = it.p.eq.splice(i, 1)[0];
  if(typeof dwRkOnEqDelete === "function") dwRkOnEqDelete(E.d, it.id, gone);
  dwEdChanged({noRender:true}); dwRackPaint();
};
window.dwRackTag = function(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.rackId); if(!it) return;
  const room = _dwVal("dwRkRoom").toUpperCase(), pos = _dwVal("dwRkPos").toUpperCase();
  if(!room || !pos) return toast("Enter the room (DC1) and the row + position (A01)");
  dwEdBegin(); const was = it.tag; it.tag = room + "." + pos; dwTagsMoved(E.d, [[was, it.tag]]); dwEdChanged();      // v347: the devices patched to its switches follow the new name (as in Renumber)
  if(E.d.items.some(x => x !== it && x.tag === it.tag)) toast("⚠ Another device already has this tag");
  dwRackOpen(it.id);
};
// ── Pole detail ──────────────────────────────────────────────────────────────
window.dwPoleOpen = function(id){
  const E = _dwE, it = E && E.d.items.find(x => x.id === id); if(!it) return;
  if(typeof dwPoOpen === "function" && dwPoIs(it)) return dwPoOpen(id);      // v310
  E.poleId = id;
  const d = E.d, poles = d.items.filter(x => dwKind(x.k) && dwKind(x.k).pole), p = it.p || {}, ed = E.canEdit;
  const f = (lb, k, v, st) => `<div><label class="dw-lbl">${lb}</label><input type="number" step="${st || "any"}" value="${_dwEsc(v)}" ${ed ? `onchange="dwPoleSet('${k}',this.value)"` : "disabled"}></div>`;
  const fdn = Array.isArray(p.fdn) ? p.fdn : [600, 600, 800];
  dwSheet(`${dwSheetHead("Pole detail", (it.tag || "Pole") + " · square steel pole")}
  <div class="dw-body dw-rack">
    ${poles.length > 1 ? `<select onchange="dwPoleOpen(this.value)">${poles.map(r => `<option value="${_dwEsc(r.id)}" ${r.id === id ? "selected" : ""}>${_dwEsc(r.tag)}</option>`).join("")}</select>` : ""}
    <div class="dw-rack-w"><div class="dw-rack-v" id="dwPoleV"></div>
    <div class="dw-rack-l">
      <div class="dw-2">${f("Height (m)", "ph", p.ph == null ? 3.3 : p.ph, "0.05")}${f("Section (mm)", "sec", p.sec || 100, "5")}</div>
      <div class="dw-2">${f("Camera head (m)", "head", p.head == null ? 0.2 : p.head, "0.01")}${f("Base plate (mm)", "plate", p.plate || 300, "10")}</div>
      <div class="dw-2">${f("Plate thickness (mm)", "plateT", p.plateT || 12, "1")}${f("Anchor bolts", "bolts", p.bolts || 4, "1")}</div>
      <div class="dw-2">${f("Gussets", "gus", p.gus == null ? 4 : p.gus, "1")}<div><label class="dw-lbl">Fixing</label><select ${ed ? `onchange="dwPoleSet('mount',this.value,1)"` : "disabled"}>
        <option value="slab" ${p.mount !== "fdn" ? "selected" : ""}>Base plate on slab / roof</option><option value="fdn" ${p.mount === "fdn" ? "selected" : ""}>Concrete foundation</option></select></div></div>
      ${p.mount === "fdn" ? `<div class="dw-2">${f("Foundation W (mm)", "fdn0", fdn[0], "50")}${f("Foundation depth (mm)", "fdn2", fdn[2], "50")}</div>` : ""}
      <label class="dw-lbl">Finish</label><input value="${_dwEsc(p.fin || "White (RAL 9016)")}" ${ed ? `onchange="dwPoleSet('fin',this.value,2)"` : "disabled"}>
      <div class="dw-note">Default: the 3.30 m white square steel pole with a 20 cm camera head, one round mount per camera and a base plate with gussets and anchor bolts.</div>
    </div></div>
  </div>`, {wide:true});
  dwPolePaint();
};
function dwPolePaint(){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.poleId); if(!it) return;
  const v = document.getElementById("dwPoleV");
  if(v) v.innerHTML = typeof dwPoleSVG === "function" ? dwPoleSVG(it, E.d, {w:300}) : "";
}
window.dwPoleSet = function(k, v, kind){
  const E = _dwE, it = E && E.d.items.find(x => x.id === E.poleId); if(!it) return;
  dwEdBegin();
  const p = it.p = it.p || {};
  if(k === "fdn0" || k === "fdn2"){ const f = Array.isArray(p.fdn) ? p.fdn.slice() : [600, 600, 800]; const n = parseFloat(v) || 0; if(k === "fdn0"){ f[0] = n; f[1] = n; } else f[2] = n; p.fdn = f; }
  else if(kind === 1 || kind === 2) p[k] = String(v || "").trim();
  else { const n = parseFloat(String(v).replace(",", ".")); if(isFinite(n) && n >= 0) p[k] = n; }
  // cameras on the pole follow its height
  if(k === "ph") E.d.items.forEach(x => { if(x.p && x.p.pole === it.id) x.p.h = p.ph; });
  dwEdChanged();
  if(kind === 1) dwPoleOpen(it.id); else dwPolePaint();
};

Object.assign(window, {dwEdOpen, dwEdPanel, dwEdFocus, dwEdApplyBg, dwOnData, dwSymIconSVG, dwNextRev, dwDefaultProps});
