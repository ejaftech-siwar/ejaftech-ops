// Girêk — ELV Drawings (v293) · Build tools
// ═══════════════════════════════════════════════════════════════════════════
//  THE BUILD TOOLS
//  The editor's second tool bar draws the building itself: walls (typed to
//  length and angle, tapped corner to corner, or a whole rectangle at once),
//  doors and windows that sit in their wall, rooms found by a tap inside,
//  dimensions, the structural grid, columns, stairs, lifts, sanitary fixtures
//  and furniture.
//
//  Every tool snaps — to wall ends and corners, midpoints, grid crossings,
//  wall faces and the vertices of an AutoCAD background — and squares to
//  0° / 45° / 90°, so a building drawn with a thumb on a phone still closes
//  exactly. Lengths can always be typed instead.
//
//  ELV and Build share one drawing, one undo history and one Save. In ELV the
//  building is a background that cannot be knocked by accident; in Build the
//  devices are.
// ═══════════════════════════════════════════════════════════════════════════
const DW_AMODES = new Set(["wall", "door", "win", "room", "dim", "grid", "obj", "wlrev"]);      // v349: wlrev, the walls of an AutoCAD plan being looked over (78)
const DW_ASEL = new Set(["wall", "open", "room", "dim", "grid", "col", "fx"]);
const DW_ATMP = new Set(["wall", "wrect", "dim", "grid"]);
const DW_AVIEW = [["walls", "Walls"], ["opens", "Doors & windows"], ["otag", "Door & window marks"], ["rooms", "Room names & areas"], ["rfill", "Room colours"],
  ["seps", "Room separators"], ["dims", "Dimensions"], ["grid", "Structural grid"], ["cols", "Columns"], ["stairs", "Stairs & lifts"], ["san", "Sanitary"], ["furn", "Furniture"]];
// Tool icons, drawn in the current text colour.
const _DWI = {
  build:'<path d="M3 20h18M5 20V9l7-5 7 5v11M10 20v-5h4v5"/>',
  elv:'<rect x="2.5" y="8" width="12" height="8" rx="1.5"/><path d="M14.5 11l6-3v8l-6-3"/>',
  select:'<path d="M6 3l12.5 8.6-5.4 1.2L10.2 18z" fill="currentColor" stroke="none"/>',
  wall:'<rect x="2.5" y="8.5" width="19" height="7"/><path d="M5.5 15.5l4-7M10.5 15.5l4-7M15.5 15.5l4-7"/>',
  door:'<path d="M2.5 20h5M16.5 20h5M7.5 20V6.5"/><path d="M7.5 6.5a13.5 13.5 0 0 1 13.5 13.5" stroke-dasharray="2.2 1.8"/>',
  win:'<rect x="2.5" y="8.5" width="19" height="7"/><path d="M2.5 12h19"/>',
  room:'<path d="M4 4h16v16H4z"/><path d="M4 12h6" /><text x="14.5" y="16.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">m²</text>',
  dim:'<path d="M3 7v10M21 7v10M3 12h18M5.5 13.8l-1-3.6M19.5 13.8l-1-3.6"/>',
  obj:'<path d="M3 20.5V16h4.5v-4.5H12V7h4.5V2.5H21"/>',
  more:'<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
  grid:'<circle cx="6" cy="6" r="3.2"/><path d="M6 9.2V21M9.2 6H21" stroke-dasharray="3 2"/>',
  // v348: the other bars too: ⮞ (Select) is in no font of an Android phone, so the button had no picture there
  add:'<path d="M12 4.5v15M4.5 12h15"/>',
  cable:'<path d="M2.5 16c3.2 0 3.2-8 6.4-8s3 8 6.2 8 3.2-8 6.4-8"/>',
  zone:'<path d="M4 7l8-3 8.5 5-2 10.5H6.500z" stroke-dasharray="3.4 2.2"/>',
  tray:'<path d="M3 8.500h18M3 15.500h18M6.500 8.500v7M11 8.500v7M15.500 8.500v7M20 8.500v7"/>',
  text:'<path d="M5 7V4.500h14V7M12 4.500v15M9 19.500h6"/>',
  meas:'<path d="M3 15.500L15.500 3 21 8.500 8.500 21z"/><path d="M6.200 12.300l2 2M9 9.500l3 3M11.900 6.600l2 2"/>',
  layers:'<path d="M12 3.500l9 4.700-9 4.700-9-4.700z"/><path d="M3.500 12.300l8.500 4.500 8.500-4.500M3.500 16.200l8.500 4.500 8.500-4.500"/>',
  status:'<circle cx="12" cy="12" r="8.5"/><path d="M8 12.300l2.800 2.800L16 9.600"/>',
  csel:'<path d="M4 7V4h3M10.500 4h3M17 4h3v3M20 10.500v3M20 17v3h-3M13.500 20h-3M7 20H4v-3M4 13.500v-3"/><path d="M9.500 9l7 4.700-3 .7-1.700 2.900z" fill="currentColor" stroke="none"/>',
  line:'<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="1.6" fill="currentColor" stroke="none"/>',
  move:'<path d="M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>',
  copy:'<rect x="8.5" y="8.5" width="12" height="12" rx="1.500"/><path d="M15.500 8.500v-4a1 1 0 0 0-1-1h-10a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h4"/>',
  trim:'<circle cx="6" cy="6" r="2.700"/><circle cx="6" cy="18" r="2.700"/><path d="M8.300 7.500L20 17M8.300 16.500L20 7"/>',
  offset:'<path d="M5 20L13 4M11 20l8-16"/>',
  turn:'<path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600"/><path d="M17.500 2.800v4h-4"/>',
  scale:'<path d="M4 20L20 4M20 4h-6M20 4v6M4 20h6M4 20v-6"/>',
  erase:'<path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500l1 14h9l1-14M10 10v7M14 10v7"/>',
  poly:'<path d="M12 3.500l8.500 6.200-3.200 10H6.700l-3.200-10z"/>',
  rect:'<rect x="3.5" y="6.5" width="17" height="11"/>',
  cube:'<path d="M12 2.8l8 4.4v9.6L12 21.2l-8-4.4V7.2z"/><path d="M12 12l8-4.8M12 12v9.2M12 12L4 7.2"/>'};
function dwAIcon(k, px){ return `<svg viewBox="0 0 24 24" width="${px || 22}" height="${px || 22}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${_DWI[k] || ""}</svg>`; }
// The same picture in front of a button's words
function dwIc(k){ return `<span class="dw-ic">${dwAIcon(k, 15)}</span>`; }
function dwArchIsSel(t){ return DW_ASEL.has(t); }

// ── Setting up an editor session ─────────────────────────────────────────────
function dwBuildInit(E){
  const d = E.d;
  E.wt = {ty:"ext", t:DW_WALL.ext.t, j:"c", shape:"line", h:3};
  E.ot = {door:{st:"single", wd:0.9}, win:{st:"fixed", wd:1.2, sill:0.9}};
  E.rt = {nm:"Office"};
  E.dimTy = "al";
  E.objCat = "str"; E.objK = "stair";
  E.colSz = {w:0.4, dp:0.4, sh:"r"};
  E.view.arch = E.view.arch || {};
  // a new, empty sheet with no plan behind it starts with the building
  if(!E.view.tb) E.view.tb = !d.bg && !(d.items || []).length && !(d.walls || []).length ? "arch" : "elv";
  E.tb = E.canEdit ? E.view.tb : "elv";
  if(E.tb === "cad"){ E.mode = "cselect"; E.cs = []; E.ct = null; }   // v299: reopens on the CAD bar's pick
}
window.dwTbSwitch = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  E.tb = E.view.tb = E.tb === "arch" ? "elv" : "arch";
  E.tmp = null; E.sel = null; E.mode = "select"; E.cs = []; E.ct = null; E.cbox = false;
  dwEdKeepView();
  dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint(); dwEdPanel();
  if(E.tb === "arch" && !dwUpm(E.d)) dwEdHint(`<span>Drawing the building needs a scale — calibrate it first.</span><button type="button" onclick="dwSetMode('cal')">Calibrate</button>`, 6000);
};
// The Build tool bar.
function dwArchToolsHTML(){
  const E = _dwE, T = [["select", "Select"], ["wall", "Wall"], ["door", "Door"], ["win", "Window"], ["room", "Room"], ["dim", "Dims"], ["obj", "Object"], ["more", "More"]];
  return `<button type="button" class="dw-tb sw" onclick="dwTbSwitch()" title="Back to the ELV design"><span>${dwAIcon("elv")}</span><b>ELV</b></button>` + (typeof dwCadSwitchHTML === "function" ? dwCadSwitchHTML() : "") +
    T.map(([m, lb]) => `<button type="button" class="dw-tb${E.mode === m || (m === "more" && E.mode === "grid") ? " on" : ""}" onclick="dwSetMode('${m}')"><span>${dwAIcon(m === "obj" ? "obj" : m)}</span><b>${lb}</b></button>`).join("");
}
function dwArchSwitchHTML(){ return `<button type="button" class="dw-tb sw" onclick="dwTbSwitch()" title="Draw the building: walls, doors, windows, rooms"><span>${dwAIcon("build")}</span><b>Build</b></button>`; }

// ── Drawing the building on screen ───────────────────────────────────────────
// Rebuilt only when something it shows has changed: panning costs nothing.
// Room names, marks and dimension figures stay readable on a phone when the
// plan is zoomed out (coarse steps, like the ELV labels; never on paper).
function dwArchTxtBoost(){
  const E = _dwE, px = E.s * dwTxtH(E.d);
  if(!(px > 0) || px >= 8) return 1;
  return [1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32].find(x => x * px >= 8) || 32;
}
function dwArchRender(force){
  const E = _dwE; if(!E || !E.els || !E.els.arch) return;
  const d = E.d, wpm = dwWpm(d);
  const hatch = (d.wallFill || "hatch") === "hatch" && 1.6 * wpm * E.s >= 3;
  E.archTb = dwArchTxtBoost();
  const key = dwArchModel(d).key + "|" + JSON.stringify([d.rooms, d.dims, d.grids, d.cols, d.fx, d.archTone, d.wallFill, d.dimU, d.txt, wpm, hatch, E.archTb, E.s * dwTxtH(d) >= 4, E.view.arch]);
  if(force || key !== E._archKey){
    E._archKey = key;
    const o = dwOrigin(d);
    const L = dwHasArch(d) ? dwArchPrims(d, {view:E.view, hatch, screen:true, tb:E.archTb, dimTxt:E.s * dwTxtH(d) >= 4}) : [], N = E.els.names, nm = P => !!N && P.L === "A-AREA-IDEN", svg = Q => Q.map(P => _dwPrimSVG(P, o, 2.6)).join("");
    E.els.arch.innerHTML = svg(L.filter(P => !nm(P))); if(N) N.innerHTML = svg(L.filter(nm));      // v375: the names of the rooms lie over the cables, so that no line runs through them
    if(typeof dwLbSoon === "function") dwLbSoon(true);      // v350
  }
  const b3 = document.getElementById("dw3dBtn");
  if(b3) b3.style.display = (d.walls || []).some(w => w.ty !== "sep") ? "" : "none";
}

// ════════════════════════════════════════════════════════════════════════════
//  SNAPPING
// ════════════════════════════════════════════════════════════════════════════
// Points worth landing on, cached until the building changes.
function dwASnapPts(skip){
  const E = _dwE, d = E.d, m = dwArchModel(d);
  const key = m.key + "|" + JSON.stringify([d.grids, d.cols]);
  if(!skip && E._snapKey === key) return E._snapPts;
  const P = [], sk = skip || null;
  m.recs.forEach(r => {
    if(sk && sk.has(r.id)) return;
    P.push([r.w.a[0], r.w.a[1], "end"], [r.w.b[0], r.w.b[1], "end"], [(r.w.a[0] + r.w.b[0]) / 2, (r.w.a[1] + r.w.b[1]) / 2, "mid"]);
    r.edges.forEach(ed => [ed.ia, ed.ib].forEach(i => { P.push([i.lc[0], i.lc[1], "end"], [i.rc[0], i.rc[1], "end"], [i.n.x, i.n.y, "end"]); }));
  });
  (d.walls || []).forEach(w => { if(w.ty === "sep" && !(sk && sk.has(w.id))) P.push([w.a[0], w.a[1], "end"], [w.b[0], w.b[1], "end"]); });
  m.O.forEach(oi => { if(sk && sk.has(oi.r.id)) return; const c = _dwaPt(oi.r, (oi.s0 + oi.s1) / 2, (oi.r.L - oi.r.R) / 2); P.push([c[0], c[1], "mid"]); });
  const G = (d.grids || []).filter(g => g.a && g.b);
  G.forEach(g => { P.push([g.a[0], g.a[1], "end"], [g.b[0], g.b[1], "end"]); });
  for(let i = 0; i < G.length; i++) for(let j = i + 1; j < G.length; j++){
    const a = G[i], b = G[j], rx = a.b[0] - a.a[0], ry = a.b[1] - a.a[1], sx = b.b[0] - b.a[0], sy = b.b[1] - b.a[1], den = rx * sy - ry * sx;
    if(Math.abs(den) < 1e-12) continue;
    const qx = b.a[0] - a.a[0], qy = b.a[1] - a.a[1], t = (qx * sy - qy * sx) / den, s = (qx * ry - qy * rx) / den;
    if(t >= -0.01 && t <= 1.01 && s >= -0.01 && s <= 1.01) P.push([a.a[0] + rx * t, a.a[1] + ry * t, "int"]);
  }
  (d.cols || []).forEach(c => { if(!(sk && sk.has(c.id))) P.push([Number(c.x), Number(c.y), "cen"]); });
  if(!skip){ E._snapKey = key; E._snapPts = P; }
  return P;
}
// Background (DXF) vertices, in a grid of cells for quick lookups.
function _dwABgIdx(){
  const E = _dwE, bg = E.bg;
  if(!bg || bg.kind !== "dxf") return null;
  if(bg._snapIdx) return bg._snapIdx;
  const e = bg.ext || {minX:0, minY:0, maxX:1, maxY:1}, span = Math.max(e.maxX - e.minX, e.maxY - e.minY) || 1;
  const cell = span / 256, map = new Map(), ox = bg.o ? bg.o[0] : 0, oy = bg.o ? bg.o[1] : 0;
  let n = 0;
  bg.layers.forEach(L => L.polys.forEach(g => {
    const p = g.p;
    for(let i = 0; i < p.length && n < 400000; i += 2, n++){
      const x = p[i] + ox, y = p[i + 1] + oy, k = Math.floor(x / cell) + "," + Math.floor(y / cell);
      let a = map.get(k); if(!a){ a = []; map.set(k, a); } a.push(x, y);
    }
  }));
  bg._snapIdx = {cell, map};
  return bg._snapIdx;
}
// The best snap within `px` screen pixels: ends, crossings and centres first,
// then midpoints, then a point on a wall face, then the background.
function dwASnap(w, opt){
  const E = _dwE, o = opt || {}, tol = (o.px || 14) / E.s, d = E.d;
  let best = null, bd = Infinity;
  const take = (x, y, k, bias) => { const dd = Math.hypot(x - w[0], y - w[1]); if(dd <= tol && dd - bias * tol < bd){ bd = dd - bias * tol; best = {p:[x, y], k}; } };
  (o.pts || dwASnapPts()).forEach(([x, y, k]) => take(x, y, k, k === "mid" ? 0 : 0.35));
  if(!best || best.k === "mid"){
    // on a wall face — or the foot of the perpendicular from the last point
    const m = dwArchModel(d);
    m.recs.forEach(r => {
      if(o.skip && o.skip.has(r.id)) return;
      [r.L, -r.R].forEach(v => {
        const t0 = Math.max(r.cs, r.ta), t1 = Math.min(r.ce, r.tb);
        let t = _dwaTof(r, w);
        if(o.from){ const tf = _dwaTof(r, o.from), pf = _dwaPt(r, tf, v); if(Math.hypot(pf[0] - w[0], pf[1] - w[1]) <= tol && tf > t0 && tf < t1){ take(pf[0], pf[1], "perp", 0.1); return; } }
        if(t < t0 || t > t1) return;
        const p = _dwaPt(r, t, v);
        take(p[0], p[1], "face", -0.2);
      });
    });
  }
  if(!best && o.bg !== false){
    const I = _dwABgIdx();
    if(I){
      const cx = Math.floor(w[0] / I.cell), cy = Math.floor(w[1] / I.cell), rr = Math.max(1, Math.ceil(tol / I.cell));
      for(let i = -rr; i <= rr; i++) for(let j = -rr; j <= rr; j++){
        const a = I.map.get((cx + i) + "," + (cy + j)); if(!a) continue;
        for(let k = 0; k < a.length; k += 2) take(a[k], a[k + 1], "bg", 0);
      }
    }
  }
  return best;
}
// A step that suits the zoom: 1 mm close up … 1 m far out.
function dwAStep(){
  const E = _dwE, u = dwUpm(E.d) || 1, px = E.s * u;
  return ([0.001, 0.005, 0.01, 0.05, 0.1, 0.25, 0.5, 1].find(s => s * px >= 7) || 1) * u;
}
// Where a tap lands for a drawing tool: snapped, else squared to the last
// point and rounded to a clean length, else on a clean coordinate.
function dwAPick(w, opt){
  const E = _dwE, o = opt || {};
  const s = dwASnap(w, {px:o.px, from:o.from, pts:o.pts, skip:o.skip});
  E.snap = s ? {p:s.p, k:s.k} : null;
  // v319: with the angle lock on, a snap only sets how far the wall runs; the
  // direction stays locked, so a plan line or a wall face cannot tilt it.
  // Ends and grid crossings are kept as they are: they are exact points.
  const step = typeof dwAngStep === "function" ? dwAngStep() : 0;
  if(s && o.from && step > 0 && s.k !== "end" && s.k !== "int" && s.k !== "cen"){
    const dx = s.p[0] - o.from[0], dy = s.p[1] - o.from[1], L0 = Math.hypot(dx, dy);
    if(L0 > 0){
      const a0 = Math.atan2(dy, dx) * 180 / Math.PI, q = Math.round(a0 / step) * step;
      if(Math.abs(a0 - q) > 1e-6){
        const qa = q * Math.PI / 180, c = Math.abs(Math.cos(qa)) < 1e-12 ? 0 : Math.cos(qa), sn = Math.abs(Math.sin(qa)) < 1e-12 ? 0 : Math.sin(qa);
        const L = dx * c + dy * sn, p = [o.from[0] + c * L, o.from[1] + sn * L];
        E.snap = {p:p.slice(), k:s.k};
        return p;
      }
    }
  }
  if(s) return s.p.slice();
  const st = dwAStep();
  if(o.from){
    let dx = w[0] - o.from[0], dy = w[1] - o.from[1], L = Math.hypot(dx, dy);
    if(!(L > 0)) return o.from.slice();
    let a = Math.atan2(dy, dx) * 180 / Math.PI;
    if(step > 0) a = Math.round(a / step) * step;                       // v319: locked, not just nudged
    else if(E.ortho && typeof dwAngStep !== "function"){ const q = Math.round(a / 45) * 45; if(Math.abs(a - q) <= 7) a = q; }
    L = Math.max(st, Math.round(L / st) * st);
    const ar = a * Math.PI / 180, ca = Math.abs(Math.cos(ar)) < 1e-12 ? 0 : Math.cos(ar), sa = Math.abs(Math.sin(ar)) < 1e-12 ? 0 : Math.sin(ar);
    const p = [o.from[0] + ca * L, o.from[1] + sa * L];
    // line up with an existing corner straight across (tracking)
    if(E.ortho && Math.abs(a % 90) < 1e-9){
      const tol = (o.px || 14) / E.s;
      for(const [x, y, k] of (o.pts || dwASnapPts())){
        if(k === "mid") continue;
        if(Math.abs(a) % 180 === 90 && Math.abs(y - p[1]) <= tol && Math.abs(x - p[0]) > tol){ p[1] = y; E.snap = {p:p.slice(), k:"track", from:[x, y]}; break; }
        if(Math.abs(a) % 180 === 0 && Math.abs(x - p[0]) <= tol && Math.abs(y - p[1]) > tol){ p[0] = x; E.snap = {p:p.slice(), k:"track", from:[x, y]}; break; }
      }
    }
    return p;
  }
  if(E.d.bg) return w.slice();
  return [Math.round(w[0] / st) * st, Math.round(w[1] / st) * st];
}
const DW_SNAP_LB = {end:"End", mid:"Middle", int:"Grid crossing", cen:"Centre", face:"On the wall", perp:"Square to the wall", bg:"Plan", track:"In line"};
// The snap marker (screen-size), like AutoCAD's.
function _dwASnapSVG(s, o, px){
  if(!s) return "";
  const x = s.p[0] - o[0], y = s.p[1] - o[1], r = 7 * px, c = "#E65100";
  let sh;
  if(s.k === "end" || s.k === "bg") sh = `<rect x="${_dwN(x - r)}" y="${_dwN(y - r)}" width="${_dwN(2 * r)}" height="${_dwN(2 * r)}"`;
  else if(s.k === "mid") sh = `<path d="M${_dwN(x)} ${_dwN(y + r * 1.15)}L${_dwN(x + r)} ${_dwN(y - r * 0.6)}L${_dwN(x - r)} ${_dwN(y - r * 0.6)}Z"`;
  else if(s.k === "int") sh = `<path d="M${_dwN(x - r)} ${_dwN(y - r)}L${_dwN(x + r)} ${_dwN(y + r)}M${_dwN(x - r)} ${_dwN(y + r)}L${_dwN(x + r)} ${_dwN(y - r)}"`;
  else if(s.k === "perp") sh = `<path d="M${_dwN(x - r)} ${_dwN(y + r)}L${_dwN(x - r)} ${_dwN(y - r)}L${_dwN(x + r)} ${_dwN(y - r)}M${_dwN(x - r)} ${_dwN(y)}L${_dwN(x)} ${_dwN(y)}L${_dwN(x)} ${_dwN(y - r)}"`;
  else sh = `<circle cx="${_dwN(x)}" cy="${_dwN(y)}" r="${_dwN(r)}"`;
  let out = `${sh} fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  if(s.k === "track" && s.from) out += `<line x1="${_dwN(s.from[0] - o[0])}" y1="${_dwN(s.from[1] - o[1])}" x2="${_dwN(x)}" y2="${_dwN(y)}" stroke="${c}" stroke-width="1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`;
  return out + _dwTextSVG(DW_SNAP_LB[s.k] || "", x + 10 * px, y - 10 * px, 11 * px, 0, "l", "t", c, true, true);
}

// ════════════════════════════════════════════════════════════════════════════
//  WORK IN PROGRESS ON SCREEN
// ════════════════════════════════════════════════════════════════════════════
function dwArchOwnsTmp(){ const E = _dwE; return !!E && E.tb === "arch" && (DW_AMODES.has(E.mode) || (E.tmp && DW_ATMP.has(E.tmp.kind))); }
function dwArchWantsHover(){ const E = _dwE; return !!E && E.tb === "arch" && ["wall", "dim", "grid", "obj"].includes(E.mode); }
function dwDimGeom(a, b, o, ty){
  let mx, my;
  if(ty === "h"){ mx = 1; my = 0; }
  else if(ty === "v"){ mx = 0; my = 1; }
  else { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if(!(l > 0)) return null; mx = dx / l; my = dy / l; }
  const nx = -my, ny = mx, len = (b[0] - a[0]) * mx + (b[1] - a[1]) * my;
  const p1 = [a[0] + nx * o, a[1] + ny * o];
  return {m:[mx, my], n:[nx, ny], len, p1, p2:[p1[0] + mx * len, p1[1] + my * len]};
}
// The outline of a wall about to be drawn from p to q with the tool's settings.
function _dwAWallPoly(p, q, wt, u){
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
  if(!(l > 0)) return null;
  const nx = -dy / l, ny = dx / l, off = dwWallOff({t:wt.ty === "sep" ? 0 : wt.t, j:wt.j}, u);
  return [p[0] + nx * off[0], p[1] + ny * off[0], q[0] + nx * off[0], q[1] + ny * off[0], q[0] - nx * off[1], q[1] - ny * off[1], p[0] - nx * off[1], p[1] - ny * off[1]];
}
function dwArchTmpSVG(){
  const E = _dwE, T = E.tmp, d = E.d, o = dwOrigin(d), px = 1 / E.s, u = dwUpm(d) || 1, parts = [];
  const C = "#C62828", P = (x, y) => `${_dwN(x - o[0])} ${_dwN(y - o[1])}`;
  const label = (s, x, y) => parts.push(_dwTextSVG(s, x - o[0] + 10 * px, y - o[1] + 10 * px, 14 * px, 0, "l", "b", C, true, true));
  const poly = (pts, fill) => { if(!pts) return; let dd = ""; for(let i = 0; i < pts.length; i += 2) dd += (i ? "L" : "M") + P(pts[i], pts[i + 1]); parts.push(`<path d="${dd}Z" fill="${fill || "rgba(198,40,40,.10)"}" stroke="${C}" stroke-width="2" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/>`); };
  const dot = (x, y) => parts.push(`<circle cx="${_dwN(x - o[0])}" cy="${_dwN(y - o[1])}" r="${_dwN(5 * px)}" fill="${C}" stroke="#FFFFFF" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`);
  let hov = E.hover;
  if(T && T.kind === "wall" && T.pts.length){
    const a = [T.pts[T.pts.length - 2], T.pts[T.pts.length - 1]];
    dot(T.pts[0], T.pts[1]); dot(a[0], a[1]);
    if(hov){
      const b = dwAPick(hov, {from:a, px:10});
      poly(_dwAWallPoly(a, b, E.wt, u));
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / u, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      const tot = dwPolyLen(T.pts) / u + L, an = dwRound((ang + 360) % 360, 1);     // v319: and the run so far
      label(`${dwFmtM(L)} m · ${an === 360 ? 0 : an}°${T.pts.length >= 4 ? ` · total ${dwFmtM(tot)} m` : ""}`, b[0], b[1]);
    }
  } else if(T && T.kind === "wrect" && T.pts.length){
    const a = [T.pts[0], T.pts[1]];
    dot(a[0], a[1]);
    if(hov){
      const b = dwAPick(hov, {px:10});
      poly([a[0], a[1], b[0], a[1], b[0], b[1], a[0], b[1]]);
      label(`${dwFmtM(Math.abs(b[0] - a[0]) / u)} × ${dwFmtM(Math.abs(b[1] - a[1]) / u)} m`, b[0], b[1]);
    }
  } else if(T && T.kind === "dim" && T.pts.length){
    const a = [T.pts[0], T.pts[1]];
    dot(a[0], a[1]);
    if(T.pts.length >= 4){
      const b = [T.pts[2], T.pts[3]];
      dot(b[0], b[1]);
      const off = hov ? dwADimOffset(a, b, E.dimTy, hov) : 8 * dwWpm(d);
      const pr = dwDimPrims(a, b, off, E.dimTy, d, [], {});
      parts.push(pr.map(p => _dwPrimSVG(p, o, 2.6)).join(""));
    } else if(hov){
      const b = dwAPick(hov, {from:a, px:10});
      parts.push(`<line x1="${_dwN(a[0] - o[0])}" y1="${_dwN(a[1] - o[1])}" x2="${_dwN(b[0] - o[0])}" y2="${_dwN(b[1] - o[1])}" stroke="${C}" stroke-width="2" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/>`);
      label(`${dwFmtM(Math.hypot(b[0] - a[0], b[1] - a[1]) / u)} m`, b[0], b[1]);
    }
  } else if(T && T.kind === "grid" && T.pts.length){
    const a = [T.pts[0], T.pts[1]];
    dot(a[0], a[1]);
    if(hov){ const b = dwAPick(hov, {from:a, px:10}); parts.push(`<line x1="${_dwN(a[0] - o[0])}" y1="${_dwN(a[1] - o[1])}" x2="${_dwN(b[0] - o[0])}" y2="${_dwN(b[1] - o[1])}" stroke="${C}" stroke-width="2" stroke-dasharray="10 4 2 4" vector-effect="non-scaling-stroke"/>`); }
  } else if(hov && E.mode === "obj"){
    // where the object will land
    const g = _dwAObjAt(hov);
    if(g && g.pts) poly(g.pts, "rgba(198,40,40,.06)");
  } else if(hov && (E.mode === "wall" || E.mode === "dim" || E.mode === "grid")) dwAPick(hov, {px:10});
  if(E.snap) parts.push(_dwASnapSVG(E.snap, o, px));
  return parts.join("");
}

// ════════════════════════════════════════════════════════════════════════════
//  THE HINT BAR — what to do next, and the typed lengths
// ════════════════════════════════════════════════════════════════════════════
function dwArchModeHint(){
  const E = _dwE; if(!E || E.tb !== "arch") return false;
  const T = E.tmp, btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const sq = typeof dwAngSel === "function" ? dwAngSel() : btn(E.ortho ? "⊞ Square" : "∕ Free", "_dwE.ortho=!_dwE.ortho;dwEdModeHint()");   // v319: the angle lock
  switch(E.mode){
    case "select":
      if(!dwHasArch(E.d) && E.canEdit) dwEdHint(`<span>Start with the walls: choose <b>Wall</b> and tap the corners — or type the lengths.</span>${btn("Walls", "dwSetMode('wall')", "pri")}${btn("Rectangle room", "dwAWallShape('rect',1)")}`);
      else dwEdHint("");
      return true;
    case "wlrev": if(typeof dwWlHint === "function") dwWlHint(); return true;
    case "wall": {
      if(T && T.kind === "wall" && T.pts.length){
        const n = T.ids.length;
        dwEdHint(`<span class="dw-num">Length <input id="dwALen" inputmode="decimal" autocomplete="off" placeholder="m" onkeydown="if(event.key==='Enter'){event.preventDefault();dwAWallBy(null)}"> ∠ <input id="dwAAng" inputmode="decimal" autocomplete="off" placeholder="${dwRound(T.lastAng || 0, 1)}°" onkeydown="if(event.key==='Enter'){event.preventDefault();dwAWallBy(null)}"></span>
          ${btn("→", "dwAWallBy(0)")}${btn("↑", "dwAWallBy(90)")}${btn("←", "dwAWallBy(180)")}${btn("↓", "dwAWallBy(270)")}${btn("✓", "dwAWallBy(null)", "pri")}
          ${sq}${n ? btn("↶", "dwUndoPoint()") : ""}${n >= 2 ? btn("Close", "dwAWallClose()") : ""}${btn("Done", "dwArchFinish()")}`);
      } else if(T && T.kind === "wrect" && T.pts.length){
        dwEdHint(`<span class="dw-num">W <input id="dwAW" inputmode="decimal" autocomplete="off" placeholder="m" onkeydown="if(event.key==='Enter'){event.preventDefault();dwAWallRectBy()}"> × H <input id="dwAH" inputmode="decimal" autocomplete="off" placeholder="m" onkeydown="if(event.key==='Enter'){event.preventDefault();dwAWallRectBy()}"></span>
          ${btn("✓", "dwAWallRectBy()", "pri")}<span>or tap the opposite corner</span>${btn("Cancel", "dwEdCancelTmp()")}`);
      } else dwEdHint(`<span>${E.wt.shape === "rect" ? "Tap one corner of the room" : "Tap where the wall starts"}</span>${sq}${btn("Done", "dwSetMode('select')")}`);
      return true;
    }
    case "door": case "win": {
      const o = E.ot[E.mode], S = E.mode === "win" ? DW_WIN_ST : DW_DOOR_ST;
      dwEdHint(`<span>Tap a wall to place a <b>${_dwEsc((S[o.st] || {}).lb || "")} ${E.mode === "win" ? "window" : "door"}, ${dwFmtM(o.wd)} m</b></span>${btn("Done", "dwSetMode('select')")}`);
      return true;
    }
    case "room": dwEdHint(`<span>Tap inside a closed space — the room takes the shape of its walls. Its panel then has Roof &amp; ceiling.</span>${btn("Done", "dwSetMode('select')")}`); return true;
    case "dim": {
      const n = T && T.kind === "dim" ? T.pts.length / 2 : 0;
      dwEdHint(`<select onchange="_dwE.dimTy=this.value;dwEdRenderTmp()">${[["al", "Aligned"], ["h", "Horizontal"], ["v", "Vertical"]].map(([k, lb]) => `<option value="${k}" ${k === E.dimTy ? "selected" : ""}>${lb}</option>`).join("")}</select>
        <span>${n === 0 ? "Tap the first point" : n === 1 ? "Tap the second point" : "Tap where the dimension line goes"}</span>${n >= 2 ? btn("Place", "dwArchFinish()", "pri") : ""}${n ? btn("Cancel", "dwEdCancelTmp()") : btn("Done", "dwSetMode('select')")}`);
      return true;
    }
    case "grid": dwEdHint(`<span>${T && T.kind === "grid" ? "Tap the other end" : "Tap the two ends of a grid line"}</span>${sq}${btn("Generate…", "dwGridGenOpen()")}${btn(T ? "Cancel" : "Done", T ? "dwEdCancelTmp()" : "dwSetMode('select')")}`); return true;
    case "obj": {
      const lb = E.objCat === "col" ? `column ${E.colSz.sh === "c" ? "Ø" + Math.round(E.colSz.w * 100) : Math.round(E.colSz.w * 100) + " × " + Math.round(E.colSz.dp * 100)} cm` : ((DW_FX[E.objK] || {}).lb || "").toLowerCase();
      dwEdHint(`<span>Tap to place <b>${_dwEsc(lb)}</b>${E.objCat === "san" || E.objCat === "furn" ? " — beside a wall it turns to face the room" : ""}</span>${btn("Done", "dwSetMode('select')")}`);
      return true;
    }
  }
  return false;
}

// ════════════════════════════════════════════════════════════════════════════
//  TAPS
// ════════════════════════════════════════════════════════════════════════════
function dwArchTap(g, dbl){
  const E = _dwE;
  if(!E.canEdit) return;
  if(!dwUpm(E.d)){ dwEdHint(`<span>The building needs a scale first — tap two points a known distance apart.</span><button type="button" onclick="dwSetMode('cal')">Calibrate</button>`, 6000); return; }
  const px = g.mouse ? 10 : 16;
  switch(E.mode){
    case "wlrev": return dwWlTap(g);
    case "wall": return E.wt.shape === "rect" ? dwAWallRectTap(g, px) : dwAWallTap(g, dbl, px);
    case "door": case "win": return dwAOpenTap(g, E.mode, px);
    case "room": return dwARoomTap(g);
    case "dim": return dwADimTap(g, px);
    case "grid": return dwAGridTap(g, px);
    case "obj": return dwAObjTap(g, px);
  }
}
// ── Walls ──
// v384: on a plan seen from far off, a tap meant for something else drew a wall of 260 m, and the sheet went from 1:50 to 1:500. A tap that would make
// a wall of more than 50 m and more than four times as long as all that is drawn is asked for twice, at the same place. Not the first walls of a
// drawing, not on a large site, and not a length that is typed.
function _dwAFar(a, b){
  const E = _dwE, u = dwUpm(E.d) || 1, L = Math.hypot(b[0] - a[0], b[1] - a[1]) / u, was = E.far; E.far = null; if(!(L > 50)) return false;
  const c = dwContentExt(E.d, true), S = c ? Math.max(c.maxX - c.minX, c.maxY - c.minY) / u : 0; if(!(S > 0) || L <= 4 * S) return false;
  if(was && Date.now() - was.t < 20000 && Math.hypot(b[0] - was.p[0], b[1] - was.p[1]) * E.s < 44) return false;
  E.far = {p:b, t:Date.now()}; toast(`That would be ${dwFmtM(L, 0)} m, and all that is drawn is ${dwFmtM(Math.ceil(S), 0)} m across. Tap the same place again to draw it, or zoom in first`, 6500); dwEdRenderTmp(); return true;
}
function dwAWallTap(g, dbl, px){
  const E = _dwE, T = E.tmp && E.tmp.kind === "wall" ? E.tmp : null;
  if(T && dbl && T.ids.length) return dwArchFinish();
  const from = T && T.pts.length ? [T.pts[T.pts.length - 2], T.pts[T.pts.length - 1]] : null;
  const p = dwAPick(g.w, {from, px});
  E.hover = null;
  if(!T || !T.pts.length){ E.tmp = {kind:"wall", pts:[dwRound(p[0], 4), dwRound(p[1], 4)], ids:[]}; dwEdRenderTmp(); dwEdModeHint(); return; }
  const u = dwUpm(E.d) || 1;
  if(Math.hypot(p[0] - from[0], p[1] - from[1]) < u * 0.01) return;
  if(_dwAFar(from, p)) return;
  dwAWallSeg(from, p);
  // back on the first corner: the outline is closed
  if(T.ids.length >= 2 && Math.hypot(p[0] - T.pts[0], p[1] - T.pts[1]) < u * 0.005) dwArchFinish();
}
function dwAWallNew(a, b){
  const E = _dwE, wt = E.wt;
  const w = {id:dwId("w"), a:[dwRound(a[0], 4), dwRound(a[1], 4)], b:[dwRound(b[0], 4), dwRound(b[1], 4)], ty:wt.ty};
  if(wt.ty === "sep") w.t = 0;
  else { w.t = Math.max(0.01, Number(wt.t) || DW_WALL[wt.ty].t); w.h = Math.max(0.5, Number(wt.h) || 3); if(wt.j !== "c") w.j = wt.j; }
  return w;
}
function dwAWallSeg(a, b){
  const E = _dwE, T = E.tmp;
  dwEdBegin();
  const w = dwAWallNew(a, b);
  E.d.walls.push(w);
  if(T && T.kind === "wall"){ T.pts.push(w.b[0], w.b[1]); T.ids.push(w.id); T.lastAng = dwRound((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 360) % 360, 3); }
  dwEdChanged();
  dwEdRenderTmp(); dwEdModeHint();
  return w;
}
// A typed length, along an arrow or the typed angle.
window.dwAWallBy = function(ang){
  const E = _dwE, T = E && E.tmp;
  if(!T || T.kind !== "wall" || !T.pts.length) return;
  const L = parseFloat(String(_dwVal("dwALen")).replace(",", "."));
  if(!(L > 0)){ toast("Type the wall's length in metres"); const e = document.getElementById("dwALen"); if(e) e.focus(); return; }
  let a = ang;
  if(a == null){ const v = parseFloat(String(_dwVal("dwAAng")).replace(",", ".")); a = isFinite(v) ? v : (T.lastAng || 0); }
  const u = dwUpm(E.d) || 1, r = a * Math.PI / 180, last = [T.pts[T.pts.length - 2], T.pts[T.pts.length - 1]];
  dwAWallSeg(last, [last[0] + Math.cos(r) * L * u, last[1] + Math.sin(r) * L * u]);
  T.lastAng = a;
  dwEdModeHint();
  setTimeout(() => { const e = document.getElementById("dwALen"); if(e) e.focus(); }, 30);
};
window.dwAWallClose = function(){
  const E = _dwE, T = E && E.tmp;
  if(!T || T.kind !== "wall" || T.ids.length < 2) return;
  const a = [T.pts[T.pts.length - 2], T.pts[T.pts.length - 1]], b = [T.pts[0], T.pts[1]];
  if(Math.hypot(b[0] - a[0], b[1] - a[1]) > (dwUpm(E.d) || 1) * 0.005) dwAWallSeg(a, b);
  dwArchFinish();
};
window.dwAWallShape = function(sh, go){
  const E = _dwE; if(!E) return;
  E.wt.shape = sh === "rect" ? "rect" : "line";
  E.tmp = null;
  if(go || E.mode !== "wall"){ dwSetMode("wall"); return; }
  dwEdRenderTmp(); dwEdModeHint(); dwEdPanel();
};
function dwAWallRectTap(g, px){
  const E = _dwE, T = E.tmp && E.tmp.kind === "wrect" ? E.tmp : null;
  const p = dwAPick(g.w, {px});
  E.hover = null;
  if(!T){ E.tmp = {kind:"wrect", pts:[dwRound(p[0], 4), dwRound(p[1], 4)]}; dwEdRenderTmp(); dwEdModeHint(); return; }
  if(_dwAFar([T.pts[0], T.pts[1]], p)) return;
  dwAWallRect([T.pts[0], T.pts[1]], p);
}
window.dwAWallRectBy = function(){
  const E = _dwE, T = E && E.tmp;
  if(!T || T.kind !== "wrect") return;
  const W = parseFloat(String(_dwVal("dwAW")).replace(",", ".")), H = parseFloat(String(_dwVal("dwAH")).replace(",", "."));
  if(!W || !H || !isFinite(W) || !isFinite(H)) return toast("Type the width and the depth in metres (a minus goes left or down)");
  const u = dwUpm(E.d) || 1;
  dwAWallRect([T.pts[0], T.pts[1]], [T.pts[0] + W * u, T.pts[1] + H * u]);
};
// Four walls, anticlockwise: "Lines are the outside" keeps them inside.
function dwAWallRect(a, b){
  const E = _dwE, u = dwUpm(E.d) || 1;
  if(Math.abs(b[0] - a[0]) < u * 0.05 || Math.abs(b[1] - a[1]) < u * 0.05) return toast("A room needs two different corners");
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  const cs = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  dwEdBegin();
  for(let i = 0; i < 4; i++) E.d.walls.push(dwAWallNew(cs[i], cs[(i + 1) % 4]));
  E.tmp = null; E.snap = null;
  dwEdChanged(); dwEdRenderTmp(); dwEdModeHint();
  dwEdHint(`Room outline drawn — ${dwFmtM((x1 - x0) / u)} × ${dwFmtM((y1 - y0) / u)} m. Tap <b>Room</b> inside it to name it.`, 4000);
}
// Enter, Finish, double tap: the run of walls (or the dimension) ends here.
function dwArchFinish(){
  const E = _dwE, T = E && E.tmp; if(!T) return;
  if(T.kind === "dim" && T.pts.length >= 4){
    const a = [T.pts[0], T.pts[1]], b = [T.pts[2], T.pts[3]];
    return dwADimAdd(a, b, E.hover ? dwADimOffset(a, b, E.dimTy, E.hover) : 8 * dwWpm(E.d));
  }
  const n = T.kind === "wall" ? T.ids.length : 0;
  E.tmp = null; E.snap = null; E.hover = null;
  dwEdRenderTmp(); dwEdModeHint();
  if(n) dwEdHint(`${n} wall${n === 1 ? "" : "s"} drawn — tap to start the next run, or Done`, 3000);
}
function dwArchUndoPoint(){
  const E = _dwE, T = E && E.tmp; if(!T) return;
  if(T.kind === "wall" && T.ids.length){
    dwUndo();
    T.ids.pop(); T.pts.splice(-2, 2);
  } else { T.pts.splice(-2, 2); if(!T.pts.length) E.tmp = null; }
  E.snap = null;
  dwEdRenderTmp(); dwEdModeHint();
}
// ── Doors and windows ──
function dwANextTag(k){
  const d = _dwE.d, lv = String(d.lvl || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "");
  const pre = (k === "win" ? "W" : "D") + "-" + (lv ? lv + "-" : "");
  let n = 0;
  (d.opens || []).forEach(o => { const t = String(o.tag || ""); if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; } });
  return pre + String(n + 1).padStart(2, "0");
}
// Where an opening of width W can sit on a wall, as near the wish as it can.
function dwAOpenFit(r, tWish, W, exceptId){
  const m = dwArchModel(_dwE.d), u = m.u || 1, tol = m.tol;
  const lo = r.cs + W / 2, hi = r.ce - W / 2;
  if(hi < lo - tol) return null;
  const blocks = r.block.map(b => b.slice());
  m.O.forEach(oi => { if(oi.r === r && oi.o.id !== exceptId) blocks.push([oi.s0 - 0.05 * u, oi.s1 + 0.05 * u]); });
  const free = c => c >= lo - tol && c <= hi + tol && blocks.every(b => c + W / 2 <= b[0] + tol || c - W / 2 >= b[1] - tol);
  const t = Math.max(lo, Math.min(hi, tWish));
  if(free(t)) return t;
  let best = null;
  blocks.forEach(b => [b[0] - W / 2, b[1] + W / 2].forEach(c => { if(free(c) && (best == null || Math.abs(c - t) < Math.abs(best - t))) best = c; }));
  return best;
}
// Centred when near the middle, else the gap to the corner in 5 cm steps.
function _dwAOpenRound(r, t, W, pxTol){
  const u = dwUpm(_dwE.d) || 1, mid = (r.cs + r.ce) / 2;
  if(Math.abs(t - mid) <= pxTol) return mid;
  const gap = Math.round((t - W / 2 - r.cs) / (0.05 * u)) * 0.05 * u;
  return r.cs + gap + W / 2;
}
function dwAOpenTap(g, k, px){
  const E = _dwE, d = E.d, u = dwUpm(d) || 1;
  const hit = dwWallAt(d, g.w[0], g.w[1], px / E.s);
  if(!hit) return dwEdHint(`Tap on a wall to put the ${k === "win" ? "window" : "door"} in it`, 2500);
  const r = hit.r, set = E.ot[k], W = set.wd * u;
  let at = dwAOpenFit(r, _dwAOpenRound(r, hit.t, W, 12 / E.s), W, null);
  if(at == null) return toast(`There is no room for a ${dwFmtM(set.wd)} m ${k === "win" ? "window" : "door"} on this wall`);
  dwEdBegin();
  const o = {id:dwId("o"), w:r.id, at:dwRound(at, 4), k, st:set.st, wd:set.wd, tag:dwANextTag(k)};
  if(k === "win"){ o.sill = set.sill != null ? set.sill : 0.9; o.ht = 1.2; }
  else { o.ht = 2.1; o.sw = hit.s >= (r.L - r.R) / 2 ? 1 : -1; }
  d.opens.push(o);
  E.sel = {t:"open", id:o.id};
  dwEdChanged();
  dwEdHint(`<b>${_dwEsc(o.tag)}</b> placed — tap another wall, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}
// ── Rooms ──
function dwANextRoomNo(){
  const d = _dwE.d, lv = String(d.lvl || "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, ""), pre = lv ? lv + "-" : "";
  let n = 0;
  (d.rooms || []).forEach(r => { const t = String(r.no || ""); if(t.indexOf(pre) === 0){ const v = parseInt(t.slice(pre.length), 10); if(v > n) n = v; } });
  return pre + String(n + 1).padStart(2, "0");
}
function dwARoomTap(g){
  const E = _dwE, d = E.d, R = dwRegionAt(d, g.w[0], g.w[1]);
  if(R.wall) return dwEdHint("That is inside a wall — tap inside the room", 2500);
  if(!R.face) return dwEdHint("This space is not closed — close the walls, or draw a room separator across the gap (More › Room separator)", 5000);
  for(const [, x] of dwRoomInfo(d)){
    if(x.face === R.face && !x.dup){ E.sel = {t:"room", id:x.r.id}; dwSetMode("select"); return dwEdHint(`This is ${_dwEsc(dwRoomLabel(x.r))} — edit it below`, 2500); }
  }
  dwEdBegin();
  const r = {id:dwId("rm"), x:dwRound(g.w[0], 4), y:dwRound(g.w[1], 4), nm:E.rt.nm || "Room", no:dwANextRoomNo()};
  d.rooms.push(r);
  E.sel = {t:"room", id:r.id};
  dwEdChanged();
  const i = dwRoomInfo(d).get(r.id);
  dwEdHint(`<b>${_dwEsc(r.nm)} ${_dwEsc(r.no)}</b> — ${i && i.face ? dwFmtM(i.area) + " m²" : ""}. Tap the next room, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}
// ── Dimensions ──
function dwADimOffset(a, b, ty, p){ const G = dwDimGeom(a, b, 0, ty); return G ? dwRound((p[0] - a[0]) * G.n[0] + (p[1] - a[1]) * G.n[1], 4) : 0; }
function dwADimTap(g, px){
  const E = _dwE, T = E.tmp && E.tmp.kind === "dim" ? E.tmp : null;
  if(!T){ const p = dwAPick(g.w, {px}); E.tmp = {kind:"dim", pts:[dwRound(p[0], 4), dwRound(p[1], 4)]}; E.hover = null; dwEdRenderTmp(); dwEdModeHint(); return; }
  const a = [T.pts[0], T.pts[1]];
  if(T.pts.length === 2){
    const p = dwAPick(g.w, {from:a, px});
    if(Math.hypot(p[0] - a[0], p[1] - a[1]) < (dwUpm(E.d) || 1) * 0.005) return;
    T.pts.push(dwRound(p[0], 4), dwRound(p[1], 4)); E.hover = null; E.snap = null;
    dwEdRenderTmp(); dwEdModeHint(); return;
  }
  dwADimAdd(a, [T.pts[2], T.pts[3]], dwADimOffset(a, [T.pts[2], T.pts[3]], E.dimTy, g.w));
}
function dwADimAdd(a, b, o){
  const E = _dwE;
  if(!dwDimGeom(a, b, o, E.dimTy) || Math.abs(dwDimGeom(a, b, o, E.dimTy).len) < (dwUpm(E.d) || 1) * 0.001){ E.tmp = null; dwEdRenderTmp(); dwEdModeHint(); return toast("Those points are the same distance apart in that direction — choose Aligned"); }
  dwEdBegin();
  E.d.dims.push({id:dwId("dm"), a:a.slice(), b:b.slice(), o, ty:E.dimTy});
  E.tmp = null; E.snap = null; E.hover = null;
  dwEdChanged(); dwEdRenderTmp(); dwEdModeHint();
}
// ── Grid ──
function dwANextGrid(vertical){
  const used = new Set((_dwE.d.grids || []).map(g => String(g.lb || "").toUpperCase()));
  if(vertical){ let n = 1; while(used.has(String(n))) n++; return String(n); }
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";                 // no I or O: they read as 1 and 0
  for(const c of L) if(!used.has(c)) return c;
  for(const c of L) for(const e of L) if(!used.has(c + e)) return c + e;
  return "?";
}
function dwAGridTap(g, px){
  const E = _dwE, T = E.tmp && E.tmp.kind === "grid" ? E.tmp : null;
  if(!T){ const p = dwAPick(g.w, {px}); E.tmp = {kind:"grid", pts:[dwRound(p[0], 4), dwRound(p[1], 4)]}; E.hover = null; dwEdRenderTmp(); dwEdModeHint(); return; }
  const a = [T.pts[0], T.pts[1]], b = dwAPick(g.w, {from:a, px});
  if(Math.hypot(b[0] - a[0], b[1] - a[1]) < (dwUpm(E.d) || 1) * 0.1) return;
  dwEdBegin();
  const gl = {id:dwId("g"), a, b:[dwRound(b[0], 4), dwRound(b[1], 4)], lb:dwANextGrid(Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1])), bb:"ab"};
  E.d.grids.push(gl);
  E.tmp = null; E.snap = null; E.hover = null;
  dwEdChanged(); dwEdRenderTmp(); dwEdModeHint();
}
// ── Objects ──
// The wall face beside a point: an object there backs onto the wall.
function dwAFaceNear(w, maxD){
  const m = dwArchModel(_dwE.d);
  let best = null;
  m.recs.forEach(r => {
    const t = _dwaTof(r, w);
    if(t < r.cs || t > r.ce) return;
    const s = (w[0] - r.w.a[0]) * r.nrm[0] + (w[1] - r.w.a[1]) * r.nrm[1];
    if(s > r.L){ const dd = s - r.L; if(dd <= maxD && (!best || dd < best.dd)) best = {dd, p:_dwaPt(r, t, r.L), n:[r.nrm[0], r.nrm[1]]}; }
    else if(s < -r.R){ const dd = -r.R - s; if(dd <= maxD && (!best || dd < best.dd)) best = {dd, p:_dwaPt(r, t, -r.R), n:[-r.nrm[0], -r.nrm[1]]}; }
  });
  if(best) best.a = dwRound(Math.atan2(best.n[0], -best.n[1]) * 180 / Math.PI, 3);
  return best;
}
function _dwAObjAt(w){
  const E = _dwE, u = dwUpm(E.d) || 1;
  if(E.objCat === "col"){
    const s = dwASnap(w, {px:12}), p = s ? s.p : w, hw = E.colSz.w * u / 2, hd = (E.colSz.sh === "c" ? E.colSz.w : E.colSz.dp) * u / 2;
    E.snap = s ? {p:s.p, k:s.k} : null;
    return {x:p[0], y:p[1], a:0, pts:[p[0] - hw, p[1] - hd, p[0] + hw, p[1] - hd, p[0] + hw, p[1] + hd, p[0] - hw, p[1] + hd]};
  }
  const K = DW_FX[E.objK]; if(!K) return null;
  let x = w[0], y = w[1], a = Number(E.objA) || 0;
  const s = (K.cat === "san" || K.cat === "furn") ? dwAFaceNear(w, Math.max(0.9, K.dp) * u) : null;
  if(s){ a = s.a; x = s.p[0] + s.n[0] * K.dp * u / 2; y = s.p[1] + s.n[1] * K.dp * u / 2; }
  E.snap = null;
  const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180), hw = K.w * u / 2, hd = K.dp * u / 2, pts = [];
  [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(([lx, ly]) => pts.push(x + lx * ca - ly * sa, y + lx * sa + ly * ca));
  return {x, y, a, pts};
}
function dwAObjTap(g){
  const E = _dwE, d = E.d, P = _dwAObjAt(g.w);
  if(!P) return;
  dwEdBegin();
  if(E.objCat === "col"){
    const c = {id:dwId("cl"), x:dwRound(P.x, 4), y:dwRound(P.y, 4), w:E.colSz.w, dp:E.colSz.sh === "c" ? E.colSz.w : E.colSz.dp, a:0};
    if(E.colSz.sh === "c") c.sh = "c";
    d.cols.push(c); E.sel = {t:"col", id:c.id};
  } else {
    const K = DW_FX[E.objK];
    const f = {id:dwId("fx"), k:E.objK, x:dwRound(P.x, 4), y:dwRound(P.y, 4), a:dwRound(((P.a % 360) + 360) % 360, 3), w:K.w, dp:K.dp};
    d.fx.push(f); E.sel = {t:"fx", id:f.id};
  }
  E.snap = null;
  dwEdChanged();
  dwEdHint(`Placed — tap again for another, turn it with the round handle, or <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`);
}

// ════════════════════════════════════════════════════════════════════════════
//  SELECTING AND MOVING
// ════════════════════════════════════════════════════════════════════════════
function _dwALocal(c, w){ const a = -(Number(c.a) || 0) * Math.PI / 180, dx = w[0] - Number(c.x), dy = w[1] - Number(c.y); return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
// What a tap at w touches, nearest-first by kind.
function dwArchHit(w, tolPx){
  const E = _dwE, d = E.d, tol = (tolPx || 14) / E.s, m = dwArchModel(d), u = dwUpm(d) || 1, V = E.view.arch || {}, on = k => V[k] !== false;
  if(!dwHasArch(d)) return null;
  if(on("opens")) for(const oi of m.O.values()){
    const r = oi.r, t = _dwaTof(r, w), s = (w[0] - r.w.a[0]) * r.nrm[0] + (w[1] - r.w.a[1]) * r.nrm[1];
    if(t >= oi.s0 - tol && t <= oi.s1 + tol && s <= r.L + tol && s >= -r.R - tol) return {t:"open", id:oi.o.id};
    // the swing of a door belongs to the door
    if(oi.o.k !== "win" && (oi.o.st || "single") !== "slide" && t >= oi.s0 && t <= oi.s1){
      const sw = Number(oi.o.sw) === -1 ? -1 : 1, W = oi.s1 - oi.s0, v = sw > 0 ? s - r.L : -r.R - s;
      if(v > 0 && v <= W * ((oi.o.st || "single") === "double" ? 0.5 : 1) * 0.9) return {t:"open", id:oi.o.id};
    }
  }
  if(on("cols")) for(const c of d.cols || []){
    const l = _dwALocal(c, w), hw = (Number(c.w) || 0.4) * u / 2, hd = (c.sh === "c" ? hw : (Number(c.dp) || Number(c.w) || 0.4) * u / 2);
    if(c.sh === "c" ? Math.hypot(l[0], l[1]) <= hw + tol : Math.abs(l[0]) <= hw + tol && Math.abs(l[1]) <= hd + tol) return {t:"col", id:c.id};
  }
  for(const f of (d.fx || []).slice().reverse()){
    const K = DW_FX[f.k]; if(!K || !on(K.cat === "str" ? "stairs" : K.cat)) continue;
    const l = _dwALocal(f, w), hw = (Number(f.w) || K.w) * u / 2, hd = (Number(f.dp) || K.dp) * u / 2;
    if(Math.abs(l[0]) <= hw + tol && Math.abs(l[1]) <= hd + tol) return {t:"fx", id:f.id};
  }
  if(on("rooms")) for(const r of d.rooms || []){
    const h = dwTxtH(d) * (E.archTb || 1), wd = Math.max(_dwaEm(r.nm || "Room") * h * 1.2, h * 6) / 2;
    if(Math.abs(w[0] - Number(r.x)) <= wd + tol && w[1] <= Number(r.y) + h * 1.5 + tol && w[1] >= Number(r.y) - h * 1.3 - tol) return {t:"room", id:r.id};
  }
  if(on("dims")) for(const x of d.dims || []){
    const G = dwDimGeom(x.a, x.b, Number(x.o) || 0, x.ty || "al");
    if(G && _dwSegDist(w[0], w[1], G.p1[0], G.p1[1], G.p2[0], G.p2[1]) <= Math.max(tol, dwTxtH(d) * (E.archTb || 1) * 1.2)) return {t:"dim", id:x.id};
  }
  if(on("walls")){
    const hit = dwWallAt(d, w[0], w[1], tol);
    if(hit) return {t:"wall", id:hit.r.id};
  }
  if(on("grid")) for(const g of d.grids || []){
    if(!g.a || !g.b) continue;
    const l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1, ux = (g.b[0] - g.a[0]) / l, uy = (g.b[1] - g.a[1]) / l, R = 4 * dwWpm(d);
    const ca = [g.a[0] - ux * R, g.a[1] - uy * R], cb = [g.b[0] + ux * R, g.b[1] + uy * R];
    if(Math.hypot(w[0] - ca[0], w[1] - ca[1]) <= R + tol || Math.hypot(w[0] - cb[0], w[1] - cb[1]) <= R + tol || _dwSegDist(w[0], w[1], g.a[0], g.a[1], g.b[0], g.b[1]) <= tol) return {t:"grid", id:g.id};
  }
  if(on("seps")) for(const x of d.walls || []){
    if(x.ty === "sep" && x.a && x.b && _dwSegDist(w[0], w[1], x.a[0], x.a[1], x.b[0], x.b[1]) <= tol) return {t:"wall", id:x.id};
  }
  return null;
}
// In Build the building answers taps; in ELV it does not (undefined: ask ELV).
function dwArchHitTest(w, tolPx){
  const E = _dwE;
  if(!E) return undefined;
  if(E.tb === "arch") return dwArchHit(w, tolPx);
  return undefined;
}
function dwArchHandles(obj){
  const E = _dwE, t = E.sel.t, out = [], u = dwUpm(E.d) || 1;
  if(t === "wall" && obj.a && obj.b){ out.push({k:"aw0", x:obj.a[0], y:obj.a[1]}, {k:"aw1", x:obj.b[0], y:obj.b[1]}); }
  else if(t === "dim"){ out.push({k:"ad0", x:obj.a[0], y:obj.a[1]}, {k:"ad1", x:obj.b[0], y:obj.b[1]}); }
  else if(t === "grid" && obj.a && obj.b){ out.push({k:"ag0", x:obj.a[0], y:obj.a[1]}, {k:"ag1", x:obj.b[0], y:obj.b[1]}); }
  else if(t === "col" || t === "fx"){
    const K = t === "fx" ? DW_FX[obj.k] || {} : {}, ext = Math.max(Number(obj.w) || K.w || 0.4, Number(obj.dp) || K.dp || 0.4) * u * 0.62 + 18 / E.s, far = Math.max(ext, 40 / E.s);      // v342: clear of a small column when zoomed out
    const a = (Number(obj.a) || 0) * Math.PI / 180;
    out.push({k:"arot", x:Number(obj.x) + far * Math.cos(a), y:Number(obj.y) + far * Math.sin(a), cx:Number(obj.x), cy:Number(obj.y)});
  }
  return out;
}
// The highlight of a selection, with the measurements that matter while editing.
function dwArchSelSVG(obj){
  const E = _dwE, d = E.d, t = E.sel.t, o = dwOrigin(d), px = 1 / E.s, u = dwUpm(d) || 1, m = dwArchModel(d), parts = [];
  const G = "#C9A84C", path = (pts, z) => { let dd = ""; for(let i = 0; i < pts.length; i += 2) dd += (i ? "L" : "M") + _dwN(pts[i] - o[0]) + " " + _dwN(pts[i + 1] - o[1]); return dd + (z ? "Z" : ""); };
  const outline = (pts, z, dash) => parts.push(`<path d="${path(pts, z)}" fill="rgba(201,168,76,.10)" stroke="${G}" stroke-width="2.5"${dash ? ` stroke-dasharray="7 4"` : ""} vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`);
  const tag = (s, x, y) => parts.push(_dwTextSVG(s, x - o[0], y - o[1], 12.5 * px, 0, "c", "m", "#8A6D1F", true, true));
  if(t === "wall"){
    const r = m.W.get(obj.id);
    if(r){ m.full.filter(p => p.r === r).forEach(p => outline(p.poly, true)); }
    else if(obj.a && obj.b) outline([obj.a[0], obj.a[1], obj.b[0], obj.b[1]], false, true);
    if(obj.a && obj.b){
      const L = Math.hypot(obj.b[0] - obj.a[0], obj.b[1] - obj.a[1]) / u, mx = (obj.a[0] + obj.b[0]) / 2, my = (obj.a[1] + obj.b[1]) / 2;
      const k = r ? Math.max(r.L, r.R) + 16 * px : 16 * px, nx = r ? r.nrm[0] : 0, ny = r ? r.nrm[1] : 1;
      tag(`${dwFmtM(L)} m${obj.ty !== "sep" ? " · " + Math.round((Number(obj.t) || 0) * 100) + " cm" : ""}`, mx + nx * k, my + ny * k);
    }
  } else if(t === "open"){
    const oi = m.O.get(obj.id);
    if(oi){
      const r = oi.r, P = (tt, v) => _dwaPt(r, tt, v);
      outline([...P(oi.s0, r.L), ...P(oi.s1, r.L), ...P(oi.s1, -r.R), ...P(oi.s0, -r.R)], true);
      // gaps to the corners, the numbers a builder sets out from
      const side = Number(obj.sw) === -1 ? 1 : -1, v = side > 0 ? r.L + 14 * px : -r.R - 14 * px;
      const g1 = (oi.s0 - r.cs) / u, g2 = (r.ce - oi.s1) / u;
      if(g1 > 0.001){ const p = P((r.cs + oi.s0) / 2, v); tag(dwFmtM(g1), p[0], p[1]); }
      if(g2 > 0.001){ const p = P((oi.s1 + r.ce) / 2, v); tag(dwFmtM(g2), p[0], p[1]); }
      parts.push(`<path d="${path([...P(r.cs, v), ...P(oi.s0, v)])}${path([...P(oi.s1, v), ...P(r.ce, v)])}" fill="none" stroke="${G}" stroke-width="1.5" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`);
    }
  } else if(t === "room"){
    const i = dwRoomInfo(d).get(obj.id);
    if(i && i.poly && !i.dup){ outline(i.poly, true, true); i.holes.forEach(h => outline(h, true, true)); }
    const h = dwTxtH(d) * (E.archTb || 1), wd = Math.max(_dwaEm(obj.nm || "Room") * h * 1.2, h * 6) / 2;
    parts.push(`<rect x="${_dwN(Number(obj.x) - o[0] - wd)}" y="${_dwN(Number(obj.y) - o[1] - h * 1.3)}" width="${_dwN(wd * 2)}" height="${_dwN(h * 2.8)}" fill="none" stroke="${G}" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
  } else if(t === "dim"){
    const g = dwDimGeom(obj.a, obj.b, Number(obj.o) || 0, obj.ty || "al");
    if(g) parts.push(`<path d="${path([...g.p1, ...g.p2])}" fill="none" stroke="${G}" stroke-width="6" stroke-opacity=".45" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`);
  } else if(t === "grid" && obj.a && obj.b){
    parts.push(`<path d="${path([...obj.a, ...obj.b])}" fill="none" stroke="${G}" stroke-width="6" stroke-opacity=".45" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`);
  } else if(t === "col" || t === "fx"){
    const K = t === "fx" ? DW_FX[obj.k] || {} : {}, hw = (Number(obj.w) || K.w || 0.4) * u / 2, hd = (t === "col" && obj.sh === "c" ? (Number(obj.w) || 0.4) : (Number(obj.dp) || K.dp || Number(obj.w) || 0.4)) * u / 2;
    const a = (Number(obj.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), pts = [];
    [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(([lx, ly]) => pts.push(Number(obj.x) + lx * ca - ly * sa, Number(obj.y) + lx * sa + ly * ca));
    outline(pts, true);
  }
  return parts.join("");
}
// ── Dragging ──
function _dwANear(p, q, tol){ return !!p && !!q && Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol; }
// Everything that moves with a wall: the ends of walls joined to it, walls
// that stop against it, dimensions measured from its ends, and the openings
// of walls whose start moves.
function _dwAWallTies(d, w){
  const tol = dwArchModel(d).tol * 2, u = dwUpm(d) || 1, off = dwWallOff(w, u), ends = [], dims = [];
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L;
  const onBody = p => { const vx = p[0] - w.a[0], vy = p[1] - w.a[1], t = vx * ux + vy * uy, s = -vx * uy + vy * ux; return t > tol && t < L - tol && s <= off[0] + tol && s >= -off[1] - tol; };
  (d.walls || []).forEach(x => { if(x === w) return; ["a", "b"].forEach(e => { const p = x[e]; if(p && (_dwANear(p, w.a, tol) || _dwANear(p, w.b, tol) || (x.ty !== "sep" && w.ty !== "sep" && onBody(p)) || (x.ty === "sep" && onBody(p)))) ends.push([x, e, p.slice()]); }); });
  (d.dims || []).forEach(x => ["a", "b"].forEach(e => { if(_dwANear(x[e], w.a, tol) || _dwANear(x[e], w.b, tol)) dims.push([x, e, x[e].slice()]); }));
  const opens = (d.opens || []).filter(o => ends.some(([x, e]) => e === "a" && x.id === o.w)).map(o => [o, Number(o.at) || 0]);
  return {a:w.a.slice(), b:w.b.slice(), ends, dims, opens};
}
// Move a wall sideways by v, joined walls stretching to follow.
function _dwAWallShift(d, w, T, v){
  w.a = [dwRound(T.a[0] + v[0], 4), dwRound(T.a[1] + v[1], 4)]; w.b = [dwRound(T.b[0] + v[0], 4), dwRound(T.b[1] + v[1], 4)];
  T.ends.forEach(([x, e, p]) => { x[e] = [dwRound(p[0] + v[0], 4), dwRound(p[1] + v[1], 4)]; });
  T.dims.forEach(([x, e, p]) => { x[e] = [dwRound(p[0] + v[0], 4), dwRound(p[1] + v[1], 4)]; });
  // an opening keeps its place when the start of its wall moves
  T.opens.forEach(([o, at0]) => {
    const x = (d.walls || []).find(q => q.id === o.w); if(!x) return;
    const L = Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) || 1, ux = (x.b[0] - x.a[0]) / L, uy = (x.b[1] - x.a[1]) / L;
    o.at = dwRound(at0 - (v[0] * ux + v[1] * uy), 4);
  });
}
// v347: a wall made thinner, or drawn on its other face, takes with it the walls that end
// on it: they stayed at the old face, off the new one, and the rooms on both sides ran
// into one. T: its ties before the change.
function _dwAWallRefit(d, w, T){
  const off = dwWallOff(w, dwUpm(d) || 1), tol = dwArchModel(d).tol * 2, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L;
  T.ends.forEach(([x, e, p]) => {
    if(_dwANear(p, w.a, tol) || _dwANear(p, w.b, tol)) return;
    const s = (p[1] - w.a[1]) * ux - (p[0] - w.a[0]) * uy, k = s > off[0] ? off[0] - s : s < -off[1] ? -off[1] - s : 0;
    if(!k) return;
    const o = e === "a" ? x.b : x.a, l0 = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1, dx = (p[0] - o[0]) / l0, dy = (p[1] - o[1]) / l0, dn = dy * ux - dx * uy;
    const q = Math.abs(dn) > 0.2 ? [p[0] + dx * k / dn, p[1] + dy * k / dn] : [p[0] - uy * k, p[1] + ux * k];      // along its own line
    x[e] = [dwRound(q[0], 4), dwRound(q[1], 4)];
    if(e === "a") T.opens.forEach(([op, at0]) => { if(op.w === x.id) op.at = dwRound(Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) - l0 + at0, 4); });
  });
}
// v347: a dimension follows what it measures. Only one set on the ends of a wall's drawn
// line did: set on its corners or faces, where the finger mostly lands, or on a grid
// line, a column or a door, it stayed behind with the old figure. Held before a
// change (sel: what is changed), put back on the changed piece after it.
function _dwADimHold(d, sel){
  const out = [], t = sel && sel.t;
  if(!(d.dims || []).length || !["wall", "open", "col", "grid"].includes(t)) return out;
  const m = dwArchModel(d), tol = m.tol * 2, o = t === "open" ? m.O.get(sel.id) : (d[{wall:"walls", col:"cols", grid:"grids"}[t]] || []).find(x => x.id === sel.id);
  if(!o) return out;
  d.dims.forEach(x => ["a", "b"].forEach(e => {
    const p = x[e]; if(!p) return;
    if(t === "open"){ if(_dwANear(p, _dwaPt(o.r, (o.s0 + o.s1) / 2, (o.r.L - o.r.R) / 2), tol)) out.push([x, e, "o", sel.id]); return; }
    if(t === "col"){ if(_dwANear(p, [Number(o.x), Number(o.y)], tol)) out.push([x, e, "c", o]); return; }
    if(t === "grid"){ if(_dwSegDist(p[0], p[1], o.a[0], o.a[1], o.b[0], o.b[1]) <= tol) out.push([x, e, "g", o, [p[0] - o.a[0], p[1] - o.a[1]]]); return; }
    for(const w of d.walls) for(const k of ["a", "b"]) if(_dwANear(p, w[k], tol)){ out.push([x, e, "e", w, k]); return; }
    for(const r of m.recs){
      if(!r.edges.length) continue;
      for(const k of ["ia", "ib"]) for(const c of ["lc", "rc"]) if(_dwANear(p, r.edges[k === "ia" ? 0 : r.edges.length - 1][k][c], tol)){ out.push([x, e, "k", r.w, k, c]); return; }
    }
    for(const r of m.recs){
      const at = _dwaTof(r, p), s = (p[0] - r.w.a[0]) * r.nrm[0] + (p[1] - r.w.a[1]) * r.nrm[1], v = [[1, r.L], [-1, -r.R], [0, 0]].find(q => Math.abs(s - q[1]) <= tol);
      if(v && at > 0 && at < r.len){ out.push([x, e, "f", r.w, v[0], at, r.len - at, r.w.a.slice(), r.w.b.slice()]); return; }
    }
  }));
  return out;
}
function _dwADimFollow(d, H){
  if(!H || !H.length) return;
  const m = dwArchModel(d);
  H.forEach(([x, e, k, o, a, b, c, a0, b0]) => {
    let p = null;
    if(k === "o"){ const q = m.O.get(o); if(q) p = _dwaPt(q.r, (q.s0 + q.s1) / 2, (q.r.L - q.r.R) / 2); }
    else if(k === "c") p = [Number(o.x), Number(o.y)];
    else if(k === "g") p = [o.a[0] + a[0], o.a[1] + a[1]];
    else if(k === "e") p = o[a];
    else {
      const r = m.W.get(o.id); if(!r || !r.edges.length) return;
      if(k === "k") p = r.edges[a === "ia" ? 0 : r.edges.length - 1][a][b];
      else p = _dwaPt(r, _dwANear(b0, o.b, m.tol) && !_dwANear(a0, o.a, m.tol) ? r.len - c : b, a > 0 ? r.L : a < 0 ? -r.R : 0);      // measured from the end that stayed
    }
    if(p) x[e] = [dwRound(p[0], 4), dwRound(p[1], 4)];
  });
}
function dwArchDragStart(g){
  const E = _dwE, d = E.d, obj = _dwSelObj(); if(!obj) return;
  const t = E.sel.t;
  g.w0 = g.w.slice(); g.dh = _dwADimHold(d, E.sel);
  if(t === "wall" && obj.a && obj.b) g.T = _dwAWallTies(d, obj);
  else if(t === "open"){ const oi = dwArchModel(d).O.get(obj.id); g.dt = oi ? _dwaTof(oi.r, g.w) - oi.at : 0; }
  else if(t === "room" || t === "col" || t === "fx") g.o0 = [Number(obj.x), Number(obj.y)];
  else if(t === "dim") g.o0 = Number(obj.o) || 0;
  else if(t === "grid") g.ab = [obj.a.slice(), obj.b.slice()];
}
function dwArchDragTo(g, w){
  const E = _dwE, d = E.d, obj = _dwSelObj(), u = dwUpm(d) || 1; if(!obj) return;
  const t = E.sel.t, dx = w[0] - g.w0[0], dy = w[1] - g.w0[1], st = dwAStep();
  if(t === "wall" && g.T){
    // sideways only, in clean steps
    const L = Math.hypot(g.T.b[0] - g.T.a[0], g.T.b[1] - g.T.a[1]) || 1, nx = -(g.T.b[1] - g.T.a[1]) / L, ny = (g.T.b[0] - g.T.a[0]) / L;
    const k = Math.round((dx * nx + dy * ny) / st) * st;
    _dwAWallShift(d, obj, g.T, [nx * k, ny * k]);
    E.snap = null;
  } else if(t === "open"){
    const m = dwArchModel(d);
    let oi = m.O.get(obj.id); if(!oi) return;
    // hop onto another wall when dragged onto it
    const hit = dwWallAt(d, w[0], w[1], 10 / E.s);
    if(hit && hit.r.id !== obj.w){ obj.w = hit.r.id; g.dt = 0; const W = (Number(obj.wd) || 0.9) * u, at = dwAOpenFit(hit.r, hit.t, W, obj.id); if(at != null) obj.at = dwRound(at, 4); else obj.w = oi.r.id; _dwADimFollow(d, g.dh); dwEdRenderContent(); return; }
    const r = oi.r, W = (Number(obj.wd) || 0.9) * u;
    const at = dwAOpenFit(r, _dwAOpenRound(r, _dwaTof(r, w) - (g.dt || 0), W, 12 / E.s), W, obj.id);
    if(at != null) obj.at = dwRound(at, 4);
  } else if(t === "room"){ obj.x = dwRound(g.o0[0] + dx, 4); obj.y = dwRound(g.o0[1] + dy, 4); }
  else if(t === "col"){ const s = dwASnap([g.o0[0] + dx, g.o0[1] + dy], {px:12, skip:new Set([obj.id])}); E.snap = s; const p = s ? s.p : [Math.round((g.o0[0] + dx) / st) * st, Math.round((g.o0[1] + dy) / st) * st]; obj.x = dwRound(p[0], 4); obj.y = dwRound(p[1], 4); }
  else if(t === "fx"){ obj.x = dwRound(g.o0[0] + Math.round(dx / st) * st, 4); obj.y = dwRound(g.o0[1] + Math.round(dy / st) * st, 4); }
  else if(t === "dim"){ const G = dwDimGeom(obj.a, obj.b, 0, obj.ty || "al"); if(G) obj.o = dwRound(g.o0 + dx * G.n[0] + dy * G.n[1], 4); }
  else if(t === "grid" && g.ab){
    const L = Math.hypot(g.ab[1][0] - g.ab[0][0], g.ab[1][1] - g.ab[0][1]) || 1, nx = -(g.ab[1][1] - g.ab[0][1]) / L, ny = (g.ab[1][0] - g.ab[0][0]) / L;
    const k = Math.round((dx * nx + dy * ny) / st) * st;
    obj.a = [dwRound(g.ab[0][0] + nx * k, 4), dwRound(g.ab[0][1] + ny * k, 4)]; obj.b = [dwRound(g.ab[1][0] + nx * k, 4), dwRound(g.ab[1][1] + ny * k, 4)];
  }
  _dwADimFollow(d, g.dh);
  dwEdRenderContent();
}
function dwArchHandleStart(g){
  const E = _dwE, d = E.d, obj = _dwSelObj(); if(!obj) return;
  const k = g.h.k;
  if(k === "aw0" || k === "aw1"){
    // the corner moves for every wall that meets there
    const P = (k === "aw0" ? obj.a : obj.b).slice(), tol = dwArchModel(d).tol * 2, ids = new Set();
    g.node = [];
    (d.walls || []).forEach(x => ["a", "b"].forEach(e => { if(_dwANear(x[e], P, tol)){ g.node.push([x, e, x[e].slice(), x.a.slice(), x.b.slice()]); ids.add(x.id); } }));
    g.dimsAt = [];
    (d.dims || []).forEach(x => ["a", "b"].forEach(e => { if(_dwANear(x[e], P, tol)) g.dimsAt.push([x, e]); }));
    g.op0 = (d.opens || []).filter(o => g.node.some(([x, e]) => x.id === o.w && e === "a")).map(o => { const x = d.walls.find(q => q.id === o.w); return [o, Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) - (Number(o.at) || 0)]; });
    g.pts = dwASnapPts(ids); g.dh = _dwADimHold(d, E.sel);
    g.other = (k === "aw0" ? obj.b : obj.a).slice();
  }
}
function dwArchHandleTo(g, w){
  const E = _dwE, d = E.d, obj = _dwSelObj(); if(!obj) return;
  const k = g.h.k;
  if(k === "aw0" || k === "aw1"){
    const p = dwAPick(w, {from:g.other, pts:g.pts, skip:new Set(g.node.map(n => n[0].id)), px:12}), q = [dwRound(p[0], 4), dwRound(p[1], 4)];
    g.node.forEach(([x, e]) => { x[e] = q.slice(); });
    g.dimsAt.forEach(([x, e]) => { x[e] = q.slice(); });
    // openings stay put measured from the end that does not move
    g.op0.forEach(([o, fromB]) => { const x = d.walls.find(z => z.id === o.w); if(x) o.at = dwRound(Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) - fromB, 4); });
    _dwADimFollow(d, g.dh);
  } else if(k === "ad0" || k === "ad1"){
    const p = dwAPick(w, {px:12});
    obj[k === "ad0" ? "a" : "b"] = [dwRound(p[0], 4), dwRound(p[1], 4)];
  } else if(k === "ag0" || k === "ag1"){
    const p = dwAPick(w, {from:k === "ag0" ? obj.b : obj.a, px:12});
    obj[k === "ag0" ? "a" : "b"] = [dwRound(p[0], 4), dwRound(p[1], 4)];
  } else if(k === "arot"){
    obj.a = _dwSnapAng(Math.atan2(w[1] - Number(obj.y), w[0] - Number(obj.x)) * 180 / Math.PI, 15);
  }
  dwEdRenderContent(); dwEdRenderTmp();
}
function dwArchDragEnd(){ const E = _dwE; if(E){ E.snap = null; dwEdRenderTmp(); } }

// ════════════════════════════════════════════════════════════════════════════
//  PANELS
// ════════════════════════════════════════════════════════════════════════════
function _dwAInp(f, v, type, extra){
  const ro = !_dwE.canEdit;
  return `<input type="${type || "text"}" value="${_dwEsc(v == null ? "" : v)}"${type === "number" ? ` inputmode="decimal" step="any"` : ""} ${ro ? "disabled" : `onchange="dwASet(${jsArg(f)},this.value,${type === "number" ? 1 : 0})"`} ${extra || ""}>`;
}
function _dwASel(f, v, opts){
  const ro = !_dwE.canEdit;
  return `<select ${ro ? "disabled" : `onchange="dwASet(${jsArg(f)},this.value,0)"`}>${opts.map(o => `<option value="${_dwEsc(o[0])}" ${String(o[0]) === String(v == null ? "" : v) ? "selected" : ""}>${_dwEsc(o[1])}</option>`).join("")}</select>`;
}
// A row of choices; the chosen one is lit.
function _dwAChips(f, v, opts, fn){
  const ro = !_dwE.canEdit;
  return `<div class="dw-chx">${opts.map(o => `<button type="button" class="${String(o[0]) === String(v) ? "on" : ""}" ${ro ? "disabled" : `onclick="${fn || "dwASet"}(${jsArg(f)},${jsArg(o[0])},0)"`}>${o[2] ? `<i style="background:${o[2]}"></i>` : ""}${_dwEsc(o[1])}</button>`).join("")}</div>`;
}
// The palette under the drawing while a Build tool is on.
function dwArchPanelHTML(){
  const E = _dwE, m = E.mode;
  if(m === "wlrev") return typeof dwWlPanelHTML === "function" ? dwWlPanelHTML() : "";
  const head = lb => `<div class="dw-ph"><b>${lb}</b><button type="button" class="dw-x sm" aria-label="Close" onclick="dwSetMode('select')">✕</button></div>`;
  if(m === "wall"){
    const wt = E.wt, rect = wt.shape === "rect";
    return head("Wall") + `<div class="dw-pb">
      ${_dwAChips("ty", wt.ty, DW_WALL_ORDER.map(k => [k, DW_WALL[k].lb + (DW_WALL[k].t ? " " + Math.round(DW_WALL[k].t * 100) : "")]), "dwAWt")}
      ${_dwAChips("shape", wt.shape, [["line", "Wall by wall"], ["rect", "Rectangle room"]], "dwAWt")}
      ${wt.ty === "sep" ? `<div class="dw-note">A room separator closes a room where there is no wall — an open plan, a gap. It is not printed as a wall.</div>` : `
      ${_dwAChips("j", wt.j, rect ? [["c", "Centred on the lines"], ["r", "Lines are the outside"], ["l", "Lines are the inside"]] : [["c", "Centred"], ["r", "Wall to the left"], ["l", "Wall to the right"]], "dwAWt")}
      <div class="dw-grid2">${_dwFld("Thickness (cm)", `<input type="number" inputmode="decimal" step="any" value="${dwRound(wt.t * 100, 1)}" onchange="dwAWt('tcm',this.value,1)">`)}${_dwFld("Height (m)", `<input type="number" inputmode="decimal" step="any" value="${wt.h}" onchange="dwAWt('h',this.value,1)">`)}</div>`}
      <div class="dw-note">${rect ? "Tap two opposite corners, or one corner and type the width and depth." : "Tap the corners, or type a length and tap an arrow. Double tap, Done or Close to stop."}</div></div>`;
  }
  if(m === "door" || m === "win"){
    const o = E.ot[m], S = m === "win" ? DW_WIN_ST : DW_DOOR_ST, Ws = m === "win" ? DW_WIN_W : DW_DOOR_W;
    return head(m === "win" ? "Window" : "Door") + `<div class="dw-pb">
      ${_dwAChips("st", o.st, Object.keys(S).map(k => [k, S[k].lb]), "dwAOt")}
      ${_dwAChips("wd", o.wd, Ws.map(v => [v, dwFmtM(v) + " m"]), "dwAOt")}
      ${m === "win" ? `<div class="dw-grid2">${_dwFld("Sill height (m)", `<input type="number" inputmode="decimal" step="any" value="${o.sill}" onchange="dwAOt('sill',this.value,1)">`)}</div>` : ""}
      <div class="dw-note">${m === "win" ? "The window goes in the wall you tap." : "The door opens towards the side of the wall you tap; flip it afterwards in its properties."}</div></div>`;
  }
  if(m === "room"){
    return head("Room") + `<div class="dw-pb">${_dwAChips("nm", E.rt.nm, DW_ROOM_NAMES.map(n => [n, n]), "dwARt")}
      <div class="dw-grid2">${_dwFld("Name", `<input value="${_dwEsc(E.rt.nm)}" onchange="dwARt('nm',this.value)">`)}${_dwFld("Next number", `<input value="${_dwEsc(dwANextRoomNo())}" disabled>`)}</div></div>`;
  }
  if(m === "obj"){
    const cats = [["col", "Columns"], ["str", "Stairs & lifts"], ["san", "Sanitary"], ["furn", "Furniture"]];
    let body;
    if(E.objCat === "col"){
      body = _dwAChips("sh", E.colSz.sh, [["r", "Rectangular"], ["c", "Round"]], "dwACol") +
        _dwAChips("sz", E.colSz.sh === "c" ? String(E.colSz.w) : E.colSz.w + "x" + E.colSz.dp, E.colSz.sh === "c" ? [0.3, 0.4, 0.5, 0.6].map(v => [String(v), "Ø " + Math.round(v * 100) + " cm"]) : DW_COL_SIZES.map(s => [s[0] + "x" + s[1], Math.round(s[0] * 100) + " × " + Math.round(s[1] * 100) + " cm"]), "dwACol") +
        `<div class="dw-note">Columns land on grid crossings and wall corners.</div>`;
    } else {
      body = `<div class="dw-pal">${Object.keys(DW_FX).filter(k => DW_FX[k].cat === E.objCat).map(k => `<button type="button" class="dw-sym${E.objK === k ? " on" : ""}" onclick="dwAObjPick('${k}')">${dwAFxIcon(k, 40)}<span>${_dwEsc(DW_FX[k].lb)}</span></button>`).join("")}</div>`;
    }
    return head("Object") + `<div class="dw-pal-tabs">${cats.map(([k, lb]) => `<button type="button" class="${E.objCat === k ? "on" : ""}" style="--c:#455A64" onclick="dwAObjCat('${k}')">${lb}</button>`).join("")}</div><div class="dw-pb">${body}</div>`;
  }
  return "";
}
window.dwAWt = function(f, v, num){
  const E = _dwE; if(!E) return;
  if(f === "ty"){ E.wt.ty = v; if(DW_WALL[v] && DW_WALL[v].t) E.wt.t = DW_WALL[v].t; }
  else if(f === "tcm"){ const n = parseFloat(String(v).replace(",", ".")); if(n > 0) E.wt.t = dwRound(n / 100, 4); }
  else if(f === "h"){ const n = parseFloat(String(v).replace(",", ".")); if(n > 0) E.wt.h = n; }
  else if(f === "shape"){ E.wt.shape = v; E.tmp = null; dwEdRenderTmp(); }
  else E.wt[f] = num ? parseFloat(v) : v;
  dwEdPanel(); dwEdModeHint();
};
window.dwAOt = function(f, v, num){
  const E = _dwE; if(!E || !E.ot[E.mode]) return;
  const o = E.ot[E.mode];
  if(f === "wd" || f === "sill" || num){ const n = parseFloat(String(v).replace(",", ".")); if(isFinite(n) && n >= 0) o[f] = n; }
  else o[f] = v;
  if(f === "st"){ const S = E.mode === "win" ? DW_WIN_ST : DW_DOOR_ST; if(S[v]) o.wd = S[v].w; }
  dwEdPanel(); dwEdModeHint();
};
window.dwARt = function(f, v){ const E = _dwE; if(!E) return; E.rt[f] = String(v || "").trim() || "Room"; dwEdPanel(); };
window.dwAObjCat = function(c){ const E = _dwE; if(!E) return; E.objCat = c; if(c !== "col" && !(DW_FX[E.objK] && DW_FX[E.objK].cat === c)) E.objK = Object.keys(DW_FX).find(k => DW_FX[k].cat === c); dwEdPanel(); dwEdModeHint(); };
window.dwAObjPick = function(k){ const E = _dwE; if(!E || !DW_FX[k]) return; E.objK = k; E.objCat = DW_FX[k].cat; if(E.mode !== "obj"){ E.mode = "obj"; dwEdTools(); } dwEdPanel(); dwEdModeHint(); };
window.dwACol = function(f, v){
  const E = _dwE; if(!E) return;
  if(f === "sh"){ E.colSz.sh = v; if(v === "c"){ E.colSz.w = 0.4; E.colSz.dp = 0.4; } }
  else if(f === "sz"){ const p = String(v).split("x").map(Number); E.colSz.w = p[0] || 0.4; E.colSz.dp = p[1] || p[0] || 0.4; }
  dwEdPanel(); dwEdModeHint();
};
// A small picture of a fixture for the palette.
function dwAFxIcon(k, px){
  const K = DW_FX[k]; if(!K) return "";
  const D = {upm:1, scale:50, sym:2, txt:1.5, paper:"A3", items:[], fx:[]}, s = Math.max(K.w, K.dp) * (k === "meet" ? 1.45 : 1.08) / 2;
  const prims = [];
  _dwaFxPrims({k, x:0, y:0, a:0, w:K.w, dp:K.dp}, D, prims, dwArchInk(null));
  return `<svg class="dw-ico" viewBox="${-s} ${-s} ${2 * s} ${2 * s}" width="${px}" height="${px}" aria-hidden="true"><g transform="scale(1 -1)">${prims.filter(P => P.t !== "x").map(P => _dwPrimSVG(P, [0, 0], 0.5)).join("")}</g></svg>`;
}

// ── Properties of a selected piece of the building ──
function dwArchPropsHTML(obj){
  const E = _dwE, t = E.sel.t, ed = E.canEdit, d = E.d, u = dwUpm(d) || 1, m = dwArchModel(d);
  const close = `<button type="button" class="dw-x sm" aria-label="Close" onclick="dwPanelClose()">✕</button>`;
  const del = ed ? `<button type="button" class="btn btn-sm btn-danger" onclick="dwDeleteSel()">Delete</button>` : "";
  if(t === "wall"){
    const T = DW_WALL[obj.ty] || DW_WALL.int, sep = obj.ty === "sep", L = Math.hypot(obj.b[0] - obj.a[0], obj.b[1] - obj.a[1]) / u;
    const ang = dwRound((Math.atan2(obj.b[1] - obj.a[1], obj.b[0] - obj.a[0]) * 180 / Math.PI + 360) % 360, 2);
    const ops = (d.opens || []).filter(o => o.w === obj.id);
    return `<div class="dw-ph"><span class="dw-wsw ${sep ? "sep" : obj.ty}"></span><div class="dw-pht"><b>${_dwEsc(T.lb)}</b><span>${dwFmtM(L)} m${sep ? "" : " · " + Math.round((Number(obj.t) || 0) * 100) + " cm thick"}</span></div>${close}</div>
    <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">
      ${_dwFld("Type", _dwASel("ty", obj.ty, DW_WALL_ORDER.map(k => [k, DW_WALL[k].lb])))}
      ${sep ? "" : _dwFld("Thickness (cm)", _dwAInp("tcm", dwRound((Number(obj.t) || 0) * 100, 1), "number"))}
      ${_dwFld("Length (m)", _dwAInp("len", dwRound(L, 3), "number"))}${_dwFld("Angle (°)", _dwAInp("ang", ang, "number"))}
      ${sep ? "" : _dwFld("Height (m)", _dwAInp("h", Number(obj.h) > 0 ? obj.h : 3, "number"))}</div>
      ${sep ? "" : `<div class="dw-sh" style="margin-top:10px">Drawn line</div>${_dwAChips("j", obj.j || "c", [["c", "Centre"], ["r", "Right face"], ["l", "Left face"]])}
      <div class="dw-sh" style="margin-top:10px">Dimension chain</div>${_dwAChips("dm", String(Number(obj.dm) || 0), [["0", "None"], ["1", "Left side"], ["-1", "Right side"]])}`}</div>
      ${sep || obj.ty === "glass" || typeof dwWallColHTML !== "function" ? "" : dwWallColHTML(obj)}
      ${ops.length ? `<div class="dw-sec"><div class="dw-sh">In this wall</div><div class="dw-list">${ops.map(o => `<button type="button" class="dw-li" onclick="dwASelect('open',${jsArg(o.id)})"><b>${_dwEsc(o.tag || "")}</b><span>${_dwEsc(o.k === "win" ? "Window" : "Door")} · ${dwFmtM(Number(o.wd) || 0)} m</span></button>`).join("")}</div></div>` : ""}
      ${ed ? `<div class="dw-acts">${sep ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwAOpenAdd('door')">+ Door</button><button type="button" class="btn btn-sm btn-secondary" onclick="dwAOpenAdd('win')">+ Window</button>`}
        <button type="button" class="btn btn-sm btn-secondary" onclick="dwAWallSplit()">✂ Split</button>${del}</div>` : ""}</div>`;
  }
  if(t === "open"){
    const oi = m.O.get(obj.id), win = obj.k === "win", S = win ? DW_WIN_ST : DW_DOOR_ST, Ws = win ? DW_WIN_W : DW_DOOR_W;
    const g1 = oi ? (oi.s0 - oi.r.cs) / u : 0, g2 = oi ? (oi.r.ce - oi.s1) / u : 0, rooms = oi ? dwOpenRooms(d, oi) : {l:null, r:null};
    const it = obj.acs ? d.items.find(x => x.id === obj.acs) : null;
    const ht = Number(obj.ht) > 0 ? obj.ht : win ? 1.2 : 2.1;
    return `<div class="dw-ph"><span class="dw-wsw ${win ? "glass" : "door"}"></span><div class="dw-pht"><input class="dw-tag" value="${_dwEsc(obj.tag || "")}" ${ed ? `onchange="dwASet('tag',this.value)"` : "disabled"} aria-label="Mark"><span>${_dwEsc((S[obj.st] || {}).lb || "")} ${win ? "window" : "door"} · ${dwFmtM(Number(obj.wd) || 0)} × ${dwFmtM(ht)} m</span></div>${close}</div>
    <div class="dw-pb">${oi && !oi.ok ? `<div class="dw-warn">It does not fit: it runs into a corner, a joining wall or another opening.</div>` : ""}
    <div class="dw-sec">${_dwAChips("k", win ? "win" : "door", [["door", "Door"], ["win", "Window"]])}${_dwAChips("st", obj.st, Object.keys(S).map(k => [k, S[k].lb]))}
      <div class="dw-sh" style="margin-top:10px">Width</div>${_dwAChips("wd", Number(obj.wd), Ws.map(v => [v, dwFmtM(v)]))}
      <div class="dw-grid2" style="margin-top:8px">${_dwFld("Width (m)", _dwAInp("wd", obj.wd, "number"))}${_dwFld("Height (m)", _dwAInp("ht", ht, "number"))}
      ${win ? _dwFld("Sill (m)", _dwAInp("sill", obj.sill != null ? obj.sill : 0.9, "number")) : _dwFld("Fire rating", _dwASel("fr", obj.fr || "", DW_FIRE))}</div></div>
    <div class="dw-sec"><div class="dw-sh">Position</div><div class="dw-grid2">${_dwFld("From the start corner (m)", _dwAInp("g1", dwRound(g1, 3), "number"))}${_dwFld("To the end corner (m)", _dwAInp("g2", dwRound(g2, 3), "number"))}</div>
      ${win || !ed ? "" : `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwAFlip('hg')">⇄ Hinge side</button><button type="button" class="btn btn-sm btn-secondary" onclick="dwAFlip('sw')">⇅ Opens the other way</button></div>`}
      ${rooms.l || rooms.r ? `<div class="dw-note">Between: ${_dwEsc([rooms.l, rooms.r].map(r => r ? dwRoomLabel(r) : "outside").join(" / "))}</div>` : ""}</div>
    ${win ? "" : `<div class="dw-sec"><div class="dw-sh">Access control</div>${it ? `<div class="dw-asset"><div><b>${_dwEsc(it.tag || "")}</b> · door set<div class="dw-note">${_dwEsc(Object.entries(dwDoorBom(it)).map(([k, v]) => DW_KINDS[k].lb + (v > 1 ? " ×" + v : "")).join(", "))}</div></div>
        <div class="dw-asset-b"><button type="button" class="btn btn-sm btn-secondary" onclick="dwAAcsOpen()">Open</button>${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwAAcsRemove()">Remove</button>` : ""}</div></div>`
        : ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwAAcsMake()">🔒 Make it access-controlled</button><div class="dw-note">Adds a door set on this door — reader, lock, exit button and door contact — that moves with it.</div>` : `<div class="dw-note">Not access-controlled.</div>`}</div>`}
    ${ed ? `<div class="dw-acts">${svPanelHTML(d, obj)}${del}</div>` : ""}</div>`;
  }
  if(t === "room"){
    const i = dwRoomInfo(d).get(obj.id) || {}, ok = !!i.face && !i.dup, rr = dwRoomRows(d).find(x => x.r.id === obj.id) || {};
    return `<div class="dw-ph"><span class="dw-wsw room" style="--c:${obj.c || "#FFFFFF"}"></span><div class="dw-pht"><input class="dw-tag" value="${_dwEsc(obj.nm || "")}" ${ed ? `onchange="dwASet('nm',this.value)"` : "disabled"} aria-label="Room name"><span>${_dwEsc(obj.no || "")}${ok ? " · " + dwFmtM(i.area) + " m²" : ""}</span></div>${close}</div>
    <div class="dw-pb">${!ok ? `<div class="dw-warn">${i.dup ? "Two room tags are in one space — delete one or move it into its own room." : i.wall ? "The tag is inside a wall — drag it into the room." : "This space is not closed: close the walls, or draw a room separator across the gap."}</div>` : ""}
    <div class="dw-sec">${_dwAChips("nm", obj.nm, DW_ROOM_NAMES.map(n => [n, n]))}
      <div class="dw-grid2" style="margin-top:8px">${_dwFld("Number", _dwAInp("no", obj.no))}${hgPanelHTML(d, obj, ed)}</div>
      <div class="dw-sh" style="margin-top:10px">Colour on the plan</div>${_dwAChips("c", obj.c || "", [["", "None", "#FFFFFF"]].concat(DW_ROOM_COLS.map((c, k) => [c, String(k + 1), c])))}</div>
    ${ok ? `<div class="dw-sec"><div class="dw-kv"><div><span>Area</span><b>${dwFmtM(i.area)} m²</b></div><div><span>Perimeter</span><b>${dwFmtM(i.perim)} m</b></div><div><span>Doors</span><b>${rr.doors || 0}</b></div><div><span>Devices</span><b>${rr.devN || 0}</b></div></div>${rr.dev ? `<div class="dw-note">${_dwEsc(rr.dev)}</div>` : ""}</div>` : ""}
    ${ed ? `<div class="dw-acts">${del}</div>` : ""}</div>`;
  }
  if(t === "dim"){
    const G = dwDimGeom(obj.a, obj.b, Number(obj.o) || 0, obj.ty || "al");
    return `<div class="dw-ph"><div class="dw-pht"><b>Dimension</b><span>${G ? dwDimTxt(Math.abs(G.len) / u, d) + " " + ((d.dimU || "mm")) : ""}</span></div>${close}</div>
    <div class="dw-pb"><div class="dw-sec">${_dwAChips("ty", obj.ty || "al", [["al", "Aligned"], ["h", "Horizontal"], ["v", "Vertical"]])}
      <div class="dw-grid2" style="margin-top:8px">${_dwFld("Text instead of the value", _dwAInp("tx", obj.tx, "text", `placeholder="e.g. EQ, VARIES"`))}</div></div>
    ${ed ? `<div class="dw-acts">${del}</div>` : ""}</div>`;
  }
  if(t === "grid"){
    return `<div class="dw-ph"><div class="dw-pht"><b>Grid line ${_dwEsc(obj.lb || "")}</b><span>${dwFmtM(Math.hypot(obj.b[0] - obj.a[0], obj.b[1] - obj.a[1]) / u)} m</span></div>${close}</div>
    <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">${_dwFld("Label", _dwAInp("lb", obj.lb))}${_dwFld("Bubbles", _dwASel("bb", obj.bb || "ab", [["ab", "Both ends"], ["a", "Start only"], ["b", "End only"]]))}</div></div>
    ${ed ? `<div class="dw-acts">${del}</div>` : ""}</div>`;
  }
  if(t === "col"){
    return `<div class="dw-ph"><div class="dw-pht"><b>Column</b><span>${obj.sh === "c" ? "Ø " + Math.round((Number(obj.w) || 0.4) * 100) : Math.round((Number(obj.w) || 0.4) * 100) + " × " + Math.round((Number(obj.dp) || 0.4) * 100)} cm</span></div>${close}</div>
    <div class="dw-pb"><div class="dw-sec">${_dwAChips("sh", obj.sh === "c" ? "c" : "r", [["r", "Rectangular"], ["c", "Round"]])}
      <div class="dw-grid2" style="margin-top:8px">${_dwFld(obj.sh === "c" ? "Diameter (cm)" : "Width (cm)", _dwAInp("wcm", dwRound((Number(obj.w) || 0.4) * 100, 1), "number"))}${obj.sh === "c" ? "" : _dwFld("Depth (cm)", _dwAInp("dcm", dwRound((Number(obj.dp) || 0.4) * 100, 1), "number"))}
      ${obj.sh === "c" ? "" : _dwFld("Rotation (°)", _dwAInp("a", Number(obj.a) || 0, "number"))}</div></div>
    ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwDupSel()">${dwIc("copy")}Duplicate</button>${del}</div>` : ""}</div>`;
  }
  if(t === "fx"){
    const K = DW_FX[obj.k] || {lb:"Object"}, p = obj.p || {}, st = obj.k === "stair" || obj.k === "stairU";
    return `<div class="dw-ph">${dwAFxIcon(obj.k, 28)}<div class="dw-pht"><b>${_dwEsc(K.lb)}</b><span>${dwFmtM(Number(obj.w) || K.w)} × ${dwFmtM(Number(obj.dp) || K.dp)} m</span></div>${close}</div>
    <div class="dw-pb"><div class="dw-sec"><div class="dw-grid2">${_dwFld("Width (m)", _dwAInp("w", obj.w, "number"))}${_dwFld("Depth (m)", _dwAInp("dp", obj.dp, "number"))}
      ${_dwFld("Rotation (°)", _dwAInp("a", Number(obj.a) || 0, "number"))}
      ${st ? _dwFld("Treads", _dwAInp("p.n", p.n, "number", `placeholder="${Math.max(3, Math.round((Number(obj.dp) || K.dp) / 0.28))}"`)) : ""}
      ${obj.k === "ramp" ? _dwFld("Rise (m)", _dwAInp("p.rise", p.rise, "number", `placeholder="0.5"`)) : ""}</div>
      <div class="dw-tgs">${st ? `<label class="dw-tg"><input type="checkbox" ${p.dn ? "checked" : ""} ${ed ? `onchange="dwASet('p.dn',this.checked,2)"` : "disabled"}><span>Going down (DN)</span></label>` : ""}
      <label class="dw-tg"><input type="checkbox" ${obj.fl ? "checked" : ""} ${ed ? `onchange="dwASet('fl',this.checked,2)"` : "disabled"}><span>Mirror</span></label></div></div>
    ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwDupSel()">${dwIc("copy")}Duplicate</button>${del}</div>` : ""}</div>`;
  }
  return "";
}
window.dwASelect = function(t, id){ const E = _dwE; if(!E) return; E.sel = {t, id}; if(E.mode !== "select"){ E.mode = "select"; dwEdTools(); } dwEdRenderSel(); dwEdPanel(); };
// Set a field of the selected piece; what depends on it follows.
window.dwASet = function(f, v, kind){
  const E = _dwE, obj = _dwSelObj(); if(!E || !obj || !E.canEdit) return;
  const t = E.sel.t, d = E.d, u = dwUpm(d) || 1;
  let val = v;
  // v347: a ceiling height, a number of treads or a rise can be emptied again (the grey
  // figure in the box is then used); the old number came back
  if(kind === 1){ val = parseFloat(String(v).replace(",", ".")); if(!isFinite(val) && String(v).trim() === "" && ((t === "room" && f === "h") || (t === "fx" && f.indexOf("p.") === 0))) val = 0; if(!isFinite(val)){ dwEdPanel(); return; } }
  else if(kind === 2) val = !!v;
  else if(typeof v === "string") val = v.trim();
  dwEdBegin();
  const num = x => { const n = parseFloat(String(x).replace(",", ".")); return isFinite(n) ? n : null; };
  const dh = _dwADimHold(d, E.sel), tie = t === "wall" && obj.ty !== "sep" && (f === "ty" || f === "tcm" || f === "j") ? _dwAWallTies(d, obj) : null;      // v347
  if(t === "wall"){
    if(f === "ty"){ obj.ty = val; if(val === "sep"){ obj.t = 0; delete obj.j; delete obj.h; delete obj.dm; d.opens = (d.opens || []).filter(o => o.w !== obj.id); } else { obj.t = DW_WALL[val].t; if(!(Number(obj.h) > 0)) obj.h = 3; } }
    else if(f === "tcm"){ if(val > 0) obj.t = dwRound(val / 100, 4); }
    else if(f === "h"){ if(val > 0) obj.h = val; }
    else if(f === "j"){ if(val === "c") delete obj.j; else obj.j = val; }
    else if(f === "dm"){ const n = Number(val) || 0; if(n) obj.dm = n; else delete obj.dm; }
    else if(f === "len" || f === "ang") dwAWallResize(obj, f === "len" ? val * u : null, f === "ang" ? val : null);
  } else if(t === "open"){
    const oi = dwArchModel(d).O.get(obj.id);
    if(f === "k"){ if(val === "win") delete obj.acs;      // v347: a window has no door set: it stays as a set of its own (dwArchSync lets it go)
      obj.k = val; obj.st = val === "win" ? "fixed" : "single"; if(val === "win"){ obj.sill = 0.9; obj.ht = 1.2; delete obj.sw; delete obj.hg; delete obj.fr; } else { obj.ht = 2.1; obj.sw = 1; delete obj.sill; } obj.tag = dwANextTag(val); }
    else if(f === "st"){ obj.st = val; }
    else if(f === "wd"){ const n = num(val); if(n > 0 && oi){ const at = dwAOpenFit(oi.r, oi.at, n * u, obj.id); if(at == null){ toast(`A ${dwFmtM(n)} m opening does not fit here`); } else { obj.wd = n; obj.at = dwRound(at, 4); } } }
    else if(f === "g1" || f === "g2"){
      if(oi && val >= 0){ const W = oi.s1 - oi.s0, at = f === "g1" ? oi.r.cs + val * u + W / 2 : oi.r.ce - val * u - W / 2, ok = dwAOpenFit(oi.r, at, W, obj.id);
        if(ok == null || Math.abs(ok - at) > u * 0.0005) toast("It does not fit there"); else obj.at = dwRound(at, 4); }
    }
    else if(f === "ht" || f === "sill"){ if(val >= 0) obj[f] = val; }
    else if(f === "fr"){ if(val) obj.fr = val; else delete obj.fr; }
    else if(f === "tag"){ obj.tag = val; if(val && d.opens.some(o => o !== obj && o.tag === val)) toast("⚠ Another door or window already has this mark"); }
  } else if(t === "room"){
    if(f === "h"){ if(val > 0) obj.h = val; else delete obj.h; }
    else if(f === "c"){ if(val) obj.c = val; else delete obj.c; }
    else obj[f] = val;
  } else if(t === "dim"){
    if(f === "tx"){ if(val) obj.tx = val; else delete obj.tx; }
    else if(f === "ty"){ const ox = dwDimGeom(obj.a, obj.b, Number(obj.o) || 0, obj.ty || "al"); obj.ty = val; const G = dwDimGeom(obj.a, obj.b, 0, val); if(ox && G){ const mid = [(ox.p1[0] + ox.p2[0]) / 2, (ox.p1[1] + ox.p2[1]) / 2]; obj.o = dwRound((mid[0] - obj.a[0]) * G.n[0] + (mid[1] - obj.a[1]) * G.n[1], 4); } }
  } else if(t === "grid"){ obj[f] = val; }
  else if(t === "col"){
    if(f === "wcm"){ if(val > 0){ obj.w = dwRound(val / 100, 4); if(obj.sh === "c") obj.dp = obj.w; } }
    else if(f === "dcm"){ if(val > 0) obj.dp = dwRound(val / 100, 4); }
    else if(f === "sh"){ if(val === "c"){ obj.sh = "c"; obj.dp = obj.w; } else delete obj.sh; }
    else if(f === "a") obj.a = _dwSnapAng(val, 0);
  } else if(t === "fx"){
    if(f === "w" || f === "dp"){ if(val > 0) obj[f] = val; }
    else if(f === "a") obj.a = _dwSnapAng(val, 0);
    else if(f === "fl"){ if(val) obj.fl = true; else delete obj.fl; }
    else if(f.indexOf("p.") === 0){ obj.p = obj.p || {}; const k = f.slice(2); if(val === "" || val === null || val === false || (kind === 1 && !(val > 0))) delete obj.p[k]; else obj.p[k] = val; if(!Object.keys(obj.p).length) delete obj.p; }
  }
  if(tie && obj.ty !== "sep") _dwAWallRefit(d, obj, tie);
  _dwADimFollow(d, dh);
  dwEdChanged();
  dwEdPanelSoon();                              // v342
};
// A wall's length or angle typed: the far end moves. If a wall meets it there
// square-on, that wall moves with it, so a room grows instead of skewing.
function dwAWallResize(w, Lw, ang){
  const E = _dwE, d = E.d, tol = dwArchModel(d).tol * 2;
  const L0 = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, a0 = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
  const L = Lw != null ? Math.max(tol * 5, Lw) : L0, a = ang != null ? ang * Math.PI / 180 : a0;
  const nb = [w.a[0] + Math.cos(a) * L, w.a[1] + Math.sin(a) * L], v = [nb[0] - w.b[0], nb[1] - w.b[1]];
  if(ang == null){
    const joined = (d.walls || []).filter(x => x !== w && x.ty !== "sep" && (_dwANear(x.a, w.b, tol) || _dwANear(x.b, w.b, tol)));
    if(joined.length === 1){
      const J = joined[0], jl = Math.hypot(J.b[0] - J.a[0], J.b[1] - J.a[1]) || 1;
      if(Math.abs(((J.b[0] - J.a[0]) * Math.cos(a0) + (J.b[1] - J.a[1]) * Math.sin(a0)) / jl) < 0.2){ const T = _dwAWallTies(d, J); _dwAWallShift(d, J, T, v); return; }
    }
  }
  // v347: the openings of a wall that starts there stay put, measured from its other end (one could end up past the end of its wall)
  const P = w.b.slice(), len = x => Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]);
  const op = (d.opens || []).map(o => [o, (d.walls || []).find(x => x.id === o.w)]).filter(([, x]) => x && x !== w && _dwANear(x.a, P, tol)).map(([o, x]) => [o, x, len(x) - (Number(o.at) || 0)]);
  (d.walls || []).forEach(x => ["a", "b"].forEach(e => { if(x !== w && _dwANear(x[e], P, tol)) x[e] = [dwRound(nb[0], 4), dwRound(nb[1], 4)]; }));
  w.b = [dwRound(nb[0], 4), dwRound(nb[1], 4)];
  op.forEach(([o, x, fromB]) => { o.at = dwRound(len(x) - fromB, 4); });
}
window.dwAFlip = function(k){
  const E = _dwE, o = _dwSelObj(); if(!E || !o || E.sel.t !== "open" || !E.canEdit) return;      // v370: a person who may only look could turn a door round, and was then asked to save it
  dwEdBegin();
  if(k === "hg"){ if(o.hg === "b") delete o.hg; else o.hg = "b"; }
  else o.sw = Number(o.sw) === -1 ? 1 : -1;
  dwEdChanged(); dwEdPanel();
};
// A door or a window in the middle of the selected wall.
window.dwAOpenAdd = function(k){
  const E = _dwE, w = _dwSelObj(); if(!E || !w || E.sel.t !== "wall") return;
  const r = dwArchModel(E.d).W.get(w.id); if(!r) return;
  const set = E.ot[k], u = dwUpm(E.d) || 1, at = dwAOpenFit(r, (r.cs + r.ce) / 2, set.wd * u, null);
  if(at == null) return toast(`There is no room for a ${dwFmtM(set.wd)} m ${k === "win" ? "window" : "door"} on this wall`);
  dwEdBegin();
  const o = {id:dwId("o"), w:w.id, at:dwRound(at, 4), k, st:set.st, wd:set.wd, tag:dwANextTag(k)};
  if(k === "win"){ o.sill = set.sill != null ? set.sill : 0.9; o.ht = 1.2; } else { o.ht = 2.1; o.sw = 1; }
  E.d.opens.push(o);
  E.sel = {t:"open", id:o.id};
  dwEdChanged(); dwEdPanel();
};
window.dwAWallSplit = function(){
  const E = _dwE, w = _dwSelObj(); if(!E || !w || E.sel.t !== "wall") return;
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  if(!(L > (dwUpm(E.d) || 1) * 0.1)) return toast("This wall is too short to split");
  // v347: never through a door or a window (one in the middle lost its half and turned
  // red): beside it, on the side nearer the middle
  const u = dwUpm(E.d) || 1, cut = (E.d.opens || []).filter(o => o.w === w.id).map(o => { const h = Math.max(0.05, Number(o.wd) || 0.9) * u / 2, c = isFinite(Number(o.at)) ? Number(o.at) : L / 2; return [c - h, c + h]; });
  const at = [L / 2].concat(...cut).filter(t => t > u * 0.05 && t < L - u * 0.05 && cut.every(c => t <= c[0] + u * 0.0005 || t >= c[1] - u * 0.0005)).sort((a, b) => Math.abs(a - L / 2) - Math.abs(b - L / 2))[0];
  if(at == null) return toast("There is no free place on this wall to split it");
  dwEdBegin();
  const f = at / L, mid = [dwRound(w.a[0] + (w.b[0] - w.a[0]) * f, 4), dwRound(w.a[1] + (w.b[1] - w.a[1]) * f, 4)], w2 = dwClone(w);
  w2.id = dwId("w"); w2.a = mid.slice(); w.b = mid.slice();
  const half = Math.hypot(mid[0] - w.a[0], mid[1] - w.a[1]);
  (E.d.opens || []).forEach(o => { if(o.w === w.id && Number(o.at) > half){ o.w = w2.id; o.at = dwRound(Number(o.at) - half, 4); } });
  E.d.walls.push(w2);
  dwEdChanged(); dwEdPanel();
  dwEdHint(`Split in two ${Math.abs(f - 0.5) < 1e-6 ? "at the middle" : "beside the opening"} — drag a corner to move the split`, 3000);
};
// ── Access control on a drawn door ──
window.dwAAcsMake = function(){
  const E = _dwE, o = _dwSelObj(); if(!E || !o || E.sel.t !== "open" || o.k === "win" || o.acs) return;
  const oi = dwArchModel(E.d).O.get(o.id), rooms = oi ? dwOpenRooms(E.d, oi) : {};
  const inside = Number(o.sw) === -1 ? rooms.r : rooms.l;
  dwEdBegin();
  const it = {id:dwId("i"), k:"acs_door", x:0, y:0, a:0, tag:dwNextTag("acs_door", E.d), p:Object.assign(dwDefaultProps("acs_door"), {host:o.id})};
  if(inside && inside.nm) it.p.dname = inside.nm;
  E.d.items.push(it); o.acs = it.id;
  dwArchSync(E.d);
  dwEdChanged(); dwEdPanel();
  saveToast(`${it.tag}: door set on ${o.tag || "the door"} — reader, lock, exit button, door contact ✓`);
};
window.dwAAcsRemove = async function(){
  const E = _dwE, o = _dwSelObj(); if(!E || !o || !o.acs) return;
  const it = E.d.items.find(x => x.id === o.acs);
  const v = await uiChoose(`${it ? it.tag : "The door set"} on ${o.tag || "this door"}`, [{v:"del", label:"Delete the door set", danger:true}, {v:"keep", label:"Keep it as a separate door set"}], {title:"Access control"});
  if(!v || !_dwE) return;
  dwEdBegin();
  if(v === "del"){ E.d.items = E.d.items.filter(x => x.id !== o.acs); E.d.cables.forEach(c => { if(c.from === o.acs) c.from = ""; if(c.to === o.acs) c.to = ""; }); }
  else if(it && it.p) delete it.p.host;
  delete o.acs;
  dwEdChanged(); dwEdPanel();
};
window.dwAAcsOpen = function(){
  const E = _dwE, o = _dwSelObj(); if(!E || !o || !o.acs) return;
  if(E.tb === "arch"){ E.tb = E.view.tb = "elv"; dwEdKeepView(); dwEdTools(); }
  dwEdFocus(o.acs); dwEdModeHint();
};
// ── Delete and duplicate ──
function dwArchDelete(){
  const E = _dwE, d = E.d, t = E.sel.t, id = E.sel.id;
  dwEdBegin();
  if(t === "wall"){
    const gone = (d.opens || []).filter(o => o.w === id);
    gone.forEach(o => { const it = o.acs && d.items.find(x => x.id === o.acs); if(it && it.p) delete it.p.host; });
    d.opens = (d.opens || []).filter(o => o.w !== id);
    d.walls = d.walls.filter(x => x.id !== id);
  } else if(t === "open"){
    const o = d.opens.find(x => x.id === id), it = o && o.acs && d.items.find(x => x.id === o.acs);
    if(it && it.p) delete it.p.host;
    d.opens = d.opens.filter(x => x.id !== id);
  } else {
    const k = {room:"rooms", dim:"dims", grid:"grids", col:"cols", fx:"fx"}[t];
    if(k) d[k] = (d[k] || []).filter(x => x.id !== id);
  }
  E.sel = null;
  dwEdChanged(); dwEdPanel();
  dwEdHint("Deleted — Undo brings it back", 2500);
}
function dwArchDup(){
  const E = _dwE, obj = _dwSelObj(), t = E.sel.t; if(!obj || (t !== "col" && t !== "fx")) return;
  dwEdBegin();
  const u = dwUpm(E.d) || 1, c = dwClone(obj), K = t === "fx" ? DW_FX[obj.k] || {} : {};
  c.id = dwId(t === "col" ? "cl" : "fx"); c.x = dwRound(Number(obj.x) + (Number(obj.w) || K.w || 0.5) * u + 0.3 * u, 4);
  (t === "col" ? E.d.cols : E.d.fx).push(c);
  E.sel = {t, id:c.id};
  dwEdChanged(); dwEdPanel();
}

// ════════════════════════════════════════════════════════════════════════════
//  MORE: grid, room separators, automatic dimensions, schedule, 3D
// ════════════════════════════════════════════════════════════════════════════
window.dwArchMore = async function(){
  const E = _dwE; if(!E) return;
  const d = E.d, walls = (d.walls || []).filter(w => w.ty !== "sep").length;
  const v = await uiChoose("Build — more tools", [
    typeof dwWlCan === "function" && dwWlCan(E) ? {v:"wl", label:`🧱 Walls from the ${dwPlanNm(E.d)} — read them, check them, see them in 3D`} : null,
    typeof dwDvCan === "function" && dwDvCan(E) ? {v:"dv", label:`📷 Devices from the ${dwPlanNm(E.d)} — its cameras, readers and more become Girêk's`} : null,      // v350
    typeof svOpen === "function" && E.canEdit ? {v:"svy", label:"📷 Plan from photos of the site — rooms, walls and doors from labelled photos and measures"} : null,      // v382
    {v:"grid", label:"⊕ Structural grid line"},
    {v:"gridgen", label:"⊞ Generate a structural grid…"},
    {v:"sep", label:"┅ Room separator (closes a room without a wall)"},
    walls ? {v:"autodim", label:"↔ Dimension the outside walls"} : null,
    {v:"measure", label:"↦ Measure"},
    walls ? {v:"3d", label:"◈ 3D view"} : null,
    dwHasArch(d) ? {v:"sched", label:"☰ Rooms, doors and windows"} : null,
    {v:"layers", label:"▤ Layers & view"}].filter(Boolean), {title:dwTitleOf(d)});
  if(!v || !_dwE) return;
  if(v === "grid") dwSetMode("grid");
  else if(v === "svy") svOpen();
  else if(v === "gridgen") dwGridGenOpen();
  else if(v === "wl") dwWlOpen();
  else if(v === "dv") dwDvOpen();
  else if(v === "sep"){ E.wt.ty = "sep"; E.wt.shape = "line"; dwSetMode("wall"); }
  else if(v === "autodim") dwAAutoDim();
  else if(v === "measure") dwSetMode("measure");
  else if(v === "3d"){ if(typeof dw3dOpen === "function") dw3dOpen(); }
  else if(v === "sched") dwArchSchedOpen();
  else if(v === "layers") dwLayersOpen();
};
// The side of each outside wall that faces out gets a dimension chain
// (ends, openings, overall). Run again to take them away.
window.dwAAutoDim = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, m = dwArchModel(d), u = m.u || 1, out = [];
  // a side is outside when no room (and no wall) is just beyond it — asked at
  // three points along the wall, so a joining wall at the middle cannot fool it
  const outAt = p => { const R = dwRegionAt(d, p[0], p[1]); return !R.face && !R.wall; };
  m.recs.forEach(r => {
    let l = 0, rr = 0;
    [0.25, 0.5, 0.75].forEach(f => { const t = r.cs + (r.ce - r.cs) * f; if(outAt(_dwaPt(r, t, r.L + 0.3 * u))) l++; if(outAt(_dwaPt(r, t, -r.R - 0.3 * u))) rr++; });
    if(l >= 2 && rr === 0) out.push([r.w, 1]); else if(rr >= 2 && l === 0) out.push([r.w, -1]);
  });
  if(!out.length) return toast("No outside walls found — close the building's outline first");
  dwEdBegin();
  const all = out.every(([w, s]) => Number(w.dm) === s);
  out.forEach(([w, s]) => { if(all) delete w.dm; else w.dm = s; });
  dwEdChanged(); dwEdPanel();
  saveToast(all ? "Outside dimensions removed" : `${out.length} outside wall${out.length === 1 ? "" : "s"} dimensioned — openings and overall lengths ✓`);
};
// ── Structural grid generator ──
window.dwGridGenOpen = function(){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, u = dwUpm(d) || 1, m = dwArchModel(d);
  let x0 = 0, y0 = 0;
  if(m.recs.length){ x0 = Infinity; y0 = Infinity; m.recs.forEach(r => [r.w.a, r.w.b].forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); })); }
  // bubbles clear of the outside dimension chains (8 and 15 mm off the wall
  // face on paper): the lines run about 20 mm of paper past the last line
  const tMax = Math.max(0.25, ...m.recs.map(r => r.T / u));
  const run = Math.max(1, Math.ceil((20 * dwWpm(d) / u + tMax) * 2) / 2);
  dwSheet(`${dwSheetHead("Structural grid", "Lines with bubbles: numbers across, letters up")}
  <div class="dw-body">
    <label class="dw-lbl">Spacings across (m) — one per bay</label><input id="dwGgX" value="6, 6, 6" placeholder="e.g. 6, 6, 4.5">
    <label class="dw-lbl">Spacings up (m)</label><input id="dwGgY" value="5, 5" placeholder="e.g. 5, 5">
    <div class="dw-2"><div><label class="dw-lbl">First line across at x (m)</label><input id="dwGgX0" type="number" step="any" value="${dwRound(x0 / u, 3)}"></div>
      <div><label class="dw-lbl">First line up at y (m)</label><input id="dwGgY0" type="number" step="any" value="${dwRound(y0 / u, 3)}"></div></div>
    <div class="dw-2"><div><label class="dw-lbl">Lines run past the last (m)</label><input id="dwGgE" type="number" step="any" value="${run}"></div>
      <div><label class="dw-lbl">Labels</label><select id="dwGgL"><option value="nx">1, 2, 3 across · A, B, C up</option><option value="lx">A, B, C across · 1, 2, 3 up</option></select></div></div>
    ${(d.grids || []).length ? `<label class="dw-chk"><input type="checkbox" id="dwGgR" checked> Replace the ${d.grids.length} grid line${d.grids.length === 1 ? "" : "s"} already drawn</label>` : ""}
  </div>
  <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwGridGenGo()">Draw the grid</button></div>`, {sticky:true});
};
window.dwGridGenGo = function(){
  const E = _dwE; if(!E) return;
  const u = dwUpm(E.d) || 1, list = id => _digitsAscii(_dwVal(id)).split(/[,;\u060C\s]+/).map(s => parseFloat(s.replace(",", "."))).filter(v => v > 0);
  const sx = list("dwGgX"), sy = list("dwGgY");
  if(!sx.length && !sy.length) return toast("Type at least one spacing");
  if(sx.length + sy.length > 60) return toast("That is more than 60 lines — check the spacings");
  const x0 = (parseFloat(_dwVal("dwGgX0")) || 0) * u, y0 = (parseFloat(_dwVal("dwGgY0")) || 0) * u, ex = Math.max(0, parseFloat(_dwVal("dwGgE")) || 0) * u;
  const xs = [x0], ys = [y0];
  sx.forEach(s => xs.push(xs[xs.length - 1] + s * u)); sy.forEach(s => ys.push(ys[ys.length - 1] + s * u));
  const swap = _dwVal("dwGgL") === "lx", L = "ABCDEFGHJKLMNPQRSTUVWXYZ", let_ = i => i < 24 ? L[i] : L[Math.floor(i / 24) - 1] + L[i % 24];
  dwEdBegin();
  if(_dwChk("dwGgR")) E.d.grids = [];
  const yA = ys[0] - ex, yB = ys[ys.length - 1] + ex, xA = xs[0] - ex, xB = xs[xs.length - 1] + ex;
  xs.forEach((x, i) => E.d.grids.push({id:dwId("g"), a:[dwRound(x, 4), dwRound(yA, 4)], b:[dwRound(x, 4), dwRound(yB, 4)], lb:swap ? let_(i) : String(i + 1), bb:"ab"}));
  ys.forEach((y, i) => E.d.grids.push({id:dwId("g"), a:[dwRound(xA, 4), dwRound(y, 4)], b:[dwRound(xB, 4), dwRound(y, 4)], lb:swap ? String(i + 1) : let_(i), bb:"ab"}));
  dwSheetClose();
  dwEdChanged(); dwEdFit(); dwEdApplyView();
  saveToast(`${xs.length + ys.length} grid lines drawn — columns snap to the crossings ✓`);
};
// ── Rooms, doors and windows at a glance ──
window.dwArchSchedOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, rr = dwRoomRows(d), dr = dwOpenRows(d, "door"), wr = dwOpenRows(d, "win"), wq = dwWallQty(d);
  const tot = rr.reduce((s, x) => s + (x.area || 0), 0);
  dwSheet(`${dwSheetHead("Rooms, doors and windows", `${rr.length} room${rr.length === 1 ? "" : "s"} · ${dwFmtM(tot)} m² net`)}
  <div class="dw-body">
    ${rr.length ? `<div class="dw-sh">Rooms</div><div class="dw-list">${rr.map(x => `<button type="button" class="dw-li" onclick="dwSheetClose();dwAFocus('room',${jsArg(x.r.id)})"><b>${_dwEsc(x.r.no || "")}</b><span>${_dwEsc(x.r.nm || "")}${x.dev ? " · " + _dwEsc(x.dev) : ""}</span><em>${x.area != null ? dwFmtM(x.area) + " m²" : "not closed"}</em></button>`).join("")}</div>` : ""}
    ${dr.length ? `<div class="dw-sh" style="margin-top:12px">Doors</div><div class="dw-list">${dr.map(x => `<button type="button" class="dw-li" onclick="dwSheetClose();dwAFocus('open',${jsArg(x.o.id)})"><b>${_dwEsc(x.tag)}</b><span>${_dwEsc([x.st, x.rooms, x.acs ? "🔒 " + x.acs : ""].filter(Boolean).join(" · "))}</span><em>${Math.round(x.wd * 1000)} × ${Math.round(x.ht * 1000)}</em></button>`).join("")}</div>` : ""}
    ${wr.length ? `<div class="dw-sh" style="margin-top:12px">Windows</div><div class="dw-list">${wr.map(x => `<button type="button" class="dw-li" onclick="dwSheetClose();dwAFocus('open',${jsArg(x.o.id)})"><b>${_dwEsc(x.tag)}</b><span>${_dwEsc([x.st, x.rooms].filter(Boolean).join(" · "))}</span><em>${Math.round(x.wd * 1000)} × ${Math.round(x.ht * 1000)}</em></button>`).join("")}</div>` : ""}
    ${wq.length ? `<div class="dw-sh" style="margin-top:12px">Walls</div><table class="dw-tbl"><thead><tr><th>Type</th><th>mm</th><th>Length</th><th>Net area</th></tr></thead><tbody>${wq.map(q => `<tr><td>${_dwEsc(DW_WALL[q.ty].lb)}</td><td>${Math.round(q.t * 1000)}</td><td>${dwFmtM(q.len)} m</td><td>${dwFmtM(q.net)} m²</td></tr>`).join("")}</tbody></table>` : ""}
    ${!rr.length && !dr.length && !wr.length && !wq.length ? `<div class="dw-note">Nothing drawn yet.</div>` : ""}
  </div>`, {wide:true});
};
window.dwAFocus = function(t, id){
  const E = _dwE; if(!E) return;
  if(E.tb !== "arch" && E.canEdit){ E.tb = E.view.tb = "arch"; dwEdKeepView(); }
  E.sel = {t, id}; E.mode = "select"; dwEdTools();
  const obj = _dwSelObj(); if(!obj) return;
  dwEdPanel();
  let p = [Number(obj.x), Number(obj.y)];
  if(t === "open"){ const oi = dwArchModel(E.d).O.get(id); if(oi) p = _dwaPt(oi.r, (oi.s0 + oi.s1) / 2, 0); }
  const [W, H] = dwEdSize(), o = dwOrigin(E.d);
  if(isFinite(p[0]) && isFinite(p[1])){ E.tx = W / 2 - E.s * (p[0] - o[0]); E.ty = H / 2 + E.s * (p[1] - o[1]); }
  dwEdRenderContent(); dwEdApplyView();
};

// ── Layers and settings ──
function dwArchLayersHTML(){
  const E = _dwE, d = E.d, V = E.view.arch = E.view.arch || {};
  if(!dwHasArch(d)) return "";
  const n = {walls:(d.walls || []).filter(w => w.ty !== "sep").length, opens:(d.opens || []).length, rooms:(d.rooms || []).length, seps:(d.walls || []).filter(w => w.ty === "sep").length,
    dims:(d.dims || []).length + (d.walls || []).filter(w => Number(w.dm)).length, grid:(d.grids || []).length, cols:(d.cols || []).length,
    stairs:(d.fx || []).filter(f => (DW_FX[f.k] || {}).cat === "str").length, san:(d.fx || []).filter(f => (DW_FX[f.k] || {}).cat === "san").length, furn:(d.fx || []).filter(f => (DW_FX[f.k] || {}).cat === "furn").length};
  return `<div class="dw-sh">Building</div><div class="dw-tgs col">${DW_AVIEW.map(([k, lb]) => `<label class="dw-tg"><input type="checkbox" ${V[k] !== false ? "checked" : ""} onchange="dwArchToggle('${k}')"><span>${lb}${n[k] ? `<em>${n[k]}</em>` : ""}</span></label>`).join("")}</div>`;
}
window.dwArchToggle = function(k){ const E = _dwE; if(!E) return; const V = E.view.arch = E.view.arch || {}; V[k] = V[k] === false; dwEdKeepView(); dwEdRenderContent(); };
function dwArchSettingsHTML(d){
  const opt = (v, cur, lb) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${lb}</option>`;
  return `<div class="dw-sh" style="margin-top:12px">Building</div>
    <div class="dw-2"><div><label class="dw-lbl">Walls cut by the plan</label><select id="dwSWf">${opt("hatch", d.wallFill || "hatch", "Hatched")}${opt("solid", d.wallFill, "Solid grey")}${opt("none", d.wallFill, "Outline only")}</select></div>
      <div><label class="dw-lbl">Building lines</label><select id="dwSTone">${opt("full", d.archTone || "full", "Black")}${opt("half", d.archTone, "Grey — ELV stands out")}</select></div></div>
    <div class="dw-2"><div><label class="dw-lbl">Dimensions in</label><select id="dwSDimU">${opt("mm", d.dimU || "mm", "Millimetres (ISO 129)")}${opt("cm", d.dimU, "Centimetres")}${opt("m", d.dimU, "Metres")}</select></div><div></div></div>`;
}
function dwArchSettingsApply(d){
  const wf = _dwVal("dwSWf"), tone = _dwVal("dwSTone"), du = _dwVal("dwSDimU");
  if(wf){ if(wf === "hatch") delete d.wallFill; else d.wallFill = wf; }
  if(tone){ if(tone === "full") delete d.archTone; else d.archTone = tone; }
  if(du){ if(du === "mm") delete d.dimU; else d.dimU = du; }
}

Object.assign(window, {dwBuildInit, dwArchToolsHTML, dwArchSwitchHTML, dwArchRender, dwArchTmpSVG, dwArchModeHint, dwArchTap, dwArchFinish, dwArchUndoPoint,
  dwArchHit, dwArchHitTest, dwArchHandles, dwArchSelSVG, dwArchDragStart, dwArchDragTo, dwArchHandleStart, dwArchHandleTo, dwArchDragEnd,
  dwArchPanelHTML, dwArchPropsHTML, dwArchDelete, dwArchDup, dwArchLayersHTML, dwArchSettingsHTML, dwArchSettingsApply, dwArchIsSel,
  dwArchOwnsTmp, dwArchWantsHover, dwASnap, dwAPick, dwDimGeom, dwAOpenFit, dwAFaceNear, dwAIcon, dwAFxIcon});
