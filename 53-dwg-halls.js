// ════════════════════════════════════════════════════════════════════════════
//  53 · HALLS, WAREHOUSES, HANGARS AND ROOFS (v326)
//  Telecom warehouses, hangars and factory halls are rarely brick: their walls
//  are profiled steel sheet or insulated sandwich panels (30-dwg-arch.js adds
//  both wall types), and they have a roof. Until v326 a room had only a ceiling
//  height and the 3D model was open to the sky.
//  Each room can now have:
//    • a roof — a concrete slab, or a steel roof of sandwich panels or profiled
//      sheet, gable (two slopes), mono-pitch or flat, with its pitch, eave
//      overhang and gutters;
//    • for steel roofs, the steel portal frames under it (columns and rafters,
//      I-sections) at their spacing, the Z purlins and the gable ends closed in
//      the cladding of the walls;
//    • a false ceiling — 600 × 600 tiles, gypsum board or metal strips — at the
//      room's ceiling height.
//  The roof is built in 3D (and the 3D export) as real ribbed sheets, and its
//  quantities go to a "Roofs & ceilings" sheet in the Excel export.
//  A pitched roof covers the room's rectangle (the smallest one around it):
//  right for a hall, approximate for an L-shaped room. Steel sizes are typical
//  for drawing only — the structural design decides the real members.
//  Room fields (all optional, nothing changes for a room without them):
//    rf   roof: "" none · slab · sand · sheet
//    rs   shape: gable · mono · flat          rp  pitch (°)
//    rt   slab / panel thickness (mm)         ov  eave overhang (m)
//    fsp  frame spacing (m)                   pur purlin spacing (m)
//    rdir "x" turns the ridge 90°             nofr  true: no frames drawn
//    cl   false ceiling: "" · tile · gyp · metal
// ════════════════════════════════════════════════════════════════════════════
const DW_ROOF_TY = {
  "":   {lb:"None (open, as before)"},
  slab: {lb:"Concrete roof slab", flat:1, t:200, c:"#BFC1BD"},
  sand: {lb:"Steel roof — sandwich panels", steel:1, t:60, ts:[40, 50, 60, 80, 100, 120, 150], c:"#D7DADB"},
  sheet:{lb:"Steel roof — profiled sheet", steel:1, t:0, c:"#B4BEC8"}};
const DW_ROOF_SH = {gable:{lb:"Gable — two slopes", p:6}, mono:{lb:"Mono-pitch — one slope", p:5}, flat:{lb:"Flat — low slope", p:2}};
const DW_CEIL_TY = {"":"None", tile:"Suspended ceiling, tiles in a grid", gyp:"Gypsum board ceiling", metal:"Metal strip ceiling"};

function _dwhNum(v, def){ const n = Number(v); return v != null && v !== "" && isFinite(n) ? n : def; }
function _dwhDistSeg(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
// The walls around a room: the highest one gives the eave, the thickest one how
// far the roof reaches out over the walls.
// v347: slab: the room has a concrete roof. A wall it shares with a hall under a steel roof goes on up to
// the hall's roof and does not carry the slab: it stood 4 m over an office block along a hall of 8 m.
function _dwhWallsOf(d, poly, u, slab){
  let h = 0, t = 0, ty = "", own = 0;
  const n = poly.length / 2, halls = slab ? (d.rooms || []).filter(q => (DW_ROOF_TY[q.rf] || {}).steel).map(q => (dwRoomInfo(d).get(q.id) || {}).poly).filter(Boolean) : [];
  (d.walls || []).forEach(w => {
    if(!w || w.ty === "sep" || !w.a || !w.b) return;
    const wt = (Number(w.t) || 0.2) * u, mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2;
    let best = Infinity;
    for(let i = 0; i < n; i++){ const j = (i + 1) % n; best = Math.min(best, _dwhDistSeg(mx, my, poly[2 * i], poly[2 * i + 1], poly[2 * j], poly[2 * j + 1])); }
    if(best <= wt * 0.75 + 0.05 * u){
      const wh = Number(w.h) > 0 ? Number(w.h) : 3;
      if(wh > h) h = wh;
      if(halls.length && wh > own){
        const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, e = (wt / 2 + 0.1 * u) / L, nx = -(w.b[1] - w.a[1]) * e, ny = (w.b[0] - w.a[0]) * e;
        if(!halls.some(p => _dwaInPoly(mx + nx, my + ny, p) || _dwaInPoly(mx - nx, my - ny, p))) own = wh;
      }
      if(wt / u > t) t = wt / u;
      if(!ty || w.ty === "sand" || w.ty === "steel") ty = w.ty;
    }
  });
  return {h:own || h, t, ty};
}
// The smallest rectangle around a polygon (in metres): its centre, angle,
// length along the ridge (L) and span across it (W).
function dwhRect(poly, u, turn){
  const n = poly.length / 2; if(n < 3) return null;
  let best = null;
  for(let i = 0; i < n; i++){
    const j = (i + 1) % n, ang = Math.atan2(poly[2 * j + 1] - poly[2 * i + 1], poly[2 * j] - poly[2 * i]);
    if(!isFinite(ang)) continue;
    const c = Math.cos(ang), s = Math.sin(ang);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for(let k = 0; k < n; k++){ const x = poly[2 * k] / u, y = poly[2 * k + 1] / u, a = x * c + y * s, b = -x * s + y * c; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0);
    if(!best || A < best.A - 1e-9) best = {A, ang, c, s, la:a1 - a0, lb:b1 - b0, ma:(a0 + a1) / 2, mb:(b0 + b1) / 2};
  }
  if(!best) return null;
  const cx = best.ma * best.c - best.mb * best.s, cy = best.ma * best.s + best.mb * best.c;
  let ang = best.ang, L = best.la, W = best.lb;
  if(W > L){ ang += Math.PI / 2; L = best.lb; W = best.la; }        // the ridge runs along the long side
  if(turn){ ang += Math.PI / 2; const t = L; L = W; W = t; }
  return {cx, cy, ang, L, W, rectArea:best.A};
}
// Everything about a room's roof and ceiling, in metres. null: none.
function dwhRoof(d, r){
  if(!r || (!(r.rf && DW_ROOF_TY[r.rf]) && !(r.cl && DW_CEIL_TY[r.cl]))) return null;
  const info = typeof dwRoomInfo === "function" ? dwRoomInfo(d).get(r.id) : null;
  if(!info || !info.poly || info.dup) return null;
  const u = dwUpm(d) || 1, Wl = _dwhWallsOf(d, info.poly, u, r.rf === "slab");
  const T = DW_ROOF_TY[r.rf] || DW_ROOF_TY[""], steel = !!T.steel, slab = r.rf === "slab";
  const sh = steel ? (DW_ROOF_SH[r.rs] ? r.rs : "gable") : "flat";
  const pitch = steel ? Math.max(0.5, Math.min(45, _dwhNum(r.rp, DW_ROOF_SH[sh].p))) : 0;
  const eh = (Number(r.hs) > 0 ? Number(r.hs) : 0) || Wl.h || (Number(r.h) > 0 ? Number(r.h) : 3);
  const wallT = Wl.t || 0.2;
  const rc = dwhRect(info.poly, u, r.rdir === "x");
  const R = {r, info, u, T, steel, slab, sh, pitch, eh, wallT, rc, wallTy:Wl.ty, cl:DW_CEIL_TY[r.cl] && r.cl ? r.cl : ""};
  R.th = slab ? Math.max(100, _dwhNum(r.rt, 200)) / 1000 : r.rf === "sand" ? Math.max(30, _dwhNum(r.rt, T.t)) / 1000 : 0.035;
  R.ov = steel ? Math.max(0, Math.min(3, _dwhNum(r.ov, 0.3))) : 0;
  R.fsp = Math.max(2, Math.min(15, _dwhNum(r.fsp, 6)));
  R.pur = Math.max(0.6, Math.min(3, _dwhNum(r.pur, 1.5)));
  R.frames = steel && !r.nofr;
  R.ch = Number(r.h) > 0 ? Math.min(Number(r.h), eh) : Math.min(3, eh);
  if(rc && steel){
    const tan = Math.tan(pitch * Math.PI / 180), cos = Math.cos(pitch * Math.PI / 180);
    const W = rc.W + wallT, L = rc.L + wallT;               // over the walls, centre line to centre line plus half a wall each side
    R.W = W; R.L = L; R.tan = tan; R.cos = cos;
    R.rise = sh === "gable" ? W / 2 * tan : W * tan;
    R.ridge = eh + R.rise;
    R.slopeLen = sh === "gable" ? (W / 2 + R.ov) / cos : (W + 2 * R.ov) / cos;
    R.roofArea = (L + 2 * R.ov) * (sh === "gable" ? 2 * R.slopeLen : R.slopeLen);
    R.nFr = Math.max(2, Math.ceil(L / R.fsp - 1e-6) + 1);
    R.frSp = L / (R.nFr - 1);
    R.nPurSide = Math.max(2, Math.ceil((sh === "gable" ? W / 2 / cos : W / cos) / R.pur - 1e-6) + 1);
    R.nPur = R.nPurSide * (sh === "gable" ? 2 : 1);
    R.purLen = R.nPur * L;
    R.rafLen = R.nFr * (sh === "gable" ? 2 * (W / 2) / cos : W / cos);
    R.gutter = (L + 2 * R.ov) * (sh === "gable" ? 2 : 1);
    R.ridgeLen = sh === "gable" ? L + 2 * R.ov : 0;
    R.gableArea = 2 * (sh === "gable" ? W * R.rise / 2 : W * R.rise / 2) + (sh === "mono" || sh === "flat" ? L * R.rise : 0);
  }
  if(slab) R.roofArea = info.area;
  R.ceilArea = R.cl ? info.area : 0;
  return R;
}
// A polygon grown outwards by dist (drawing units): each corner where its two
// moved edges meet, kept from flying off at a sharp corner.
function dwhGrow(p, dist){
  const n = p.length / 2; if(n < 3 || !(dist > 0)) return p.slice();
  let A = 0; for(let i = 0; i < n; i++){ const j = (i + 1) % n; A += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; }
  const sg = A >= 0 ? 1 : -1, out = [];
  for(let i = 0; i < n; i++){
    const h = (i + n - 1) % n, j = (i + 1) % n;
    const e1 = [p[2 * i] - p[2 * h], p[2 * i + 1] - p[2 * h + 1]], e2 = [p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]];
    const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [sg * e1[1] / l1, -sg * e1[0] / l1], n2 = [sg * e2[1] / l2, -sg * e2[0] / l2];
    const b = [n1[0] + n2[0], n1[1] + n2[1]], bl = Math.hypot(...b);
    if(bl < 1e-6){ out.push(p[2 * i] + n1[0] * dist, p[2 * i + 1] + n1[1] * dist); continue; }
    const cosH = (b[0] * n1[0] + b[1] * n1[1]) / bl, k = dist / Math.max(0.25, cosH);
    out.push(p[2 * i] + b[0] / bl * k, p[2 * i + 1] + b[1] / bl * k);
  }
  return out;
}
// Quantities of every roof and ceiling, for the panel and the Excel export.
function dwRoofQty(d){
  const out = [];
  (d.rooms || []).forEach(r => {
    const R = dwhRoof(d, r); if(!R) return;
    out.push({r, R, room:[r.no, r.nm].filter(Boolean).join(" ") || "Room"});
  });
  return out;
}

// ── The room panel ─────────────────────────────────────────────────────────
function dwRoofHTML(obj){
  const E = _dwE; if(!E || !obj) return "";
  const d = E.d, ed = E.canEdit, rf = DW_ROOF_TY[obj.rf] ? (obj.rf || "") : "", T = DW_ROOF_TY[rf];
  const chip = (f, v, opts) => `<div class="dw-chx">${opts.map(o => `<button type="button" class="${String(o[0]) === String(v) ? "on" : ""}" ${ed ? `onclick="dwRfSet(${jsArg(f)},${jsArg(o[0])})"` : "disabled"}>${_dwEsc(o[1])}</button>`).join("")}</div>`;
  const inp = (f, v, ph) => `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwRfSet(${jsArg(f)},this.value,1)"` : "disabled"}>`;
  const R = dwhRoof(d, obj);
  let body = chip("rf", rf, Object.keys(DW_ROOF_TY).map(k => [k, DW_ROOF_TY[k].lb]));
  if(T.steel){
    const sh = DW_ROOF_SH[obj.rs] ? obj.rs : "gable";
    body += `<div class="dw-sh" style="margin-top:10px">Shape</div>` + chip("rs", sh, Object.keys(DW_ROOF_SH).map(k => [k, DW_ROOF_SH[k].lb]));
    if(rf === "sand") body += `<div class="dw-sh" style="margin-top:10px">Panel thickness (mm)</div>` + chip("rt", String(_dwhNum(obj.rt, T.t)), T.ts.map(v => [String(v), String(v)]));
    body += `<div class="dw-grid2" style="margin-top:8px">${_dwFld("Pitch (°)", inp("rp", obj.rp, String(DW_ROOF_SH[sh].p)))}${_dwFld("Eave overhang (m)", inp("ov", obj.ov, "0.3"))}
      ${_dwFld("Frame spacing (m)", inp("fsp", obj.fsp, "6"))}${_dwFld("Purlin spacing (m)", inp("pur", obj.pur, "1.5"))}</div>
      <div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${obj.nofr ? "" : "checked"} ${ed ? `onchange="dwRfSet('nofr',!this.checked)"` : "disabled"}><span>Steel portal frames and purlins</span></label></div>
      ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwRfSet('rdir',${jsArg(obj.rdir === "x" ? "" : "x")})">↻ Turn the ridge 90°</button></div>` : ""}`;
  } else if(rf === "slab"){
    body += `<div class="dw-grid2" style="margin-top:8px">${_dwFld("Slab thickness (mm)", inp("rt", obj.rt, "200"))}</div>`;
  }
  body += `<div class="dw-sh" style="margin-top:10px">False ceiling</div>` + ceHTML(obj, "", ed);
  if(R){
    const kv = [];
    if(R.steel && R.rc){
      kv.push(["Eave height", dwFmtM(R.eh) + " m"], ["Ridge height", dwFmtM(R.ridge) + " m"], ["Span × length", dwFmtM(R.W) + " × " + dwFmtM(R.L) + " m"], ["Roof sheeting", dwFmtM(R.roofArea) + " m²"]);
      if(R.frames) kv.push(["Portal frames", R.nFr + " at " + dwFmtM(R.frSp) + " m"], ["Purlins", R.nPur + " × " + dwFmtM(R.L) + " m"]);
      kv.push(["Gutters", dwFmtM(R.gutter) + " m"]);
    } else if(R.slab) kv.push(["Slab", dwFmtM(R.roofArea) + " m² × " + Math.round(R.th * 1000) + " mm"], ["Concrete", dwFmtM(R.roofArea * R.th) + " m³"]);
    if(R.cl) kv.push(...ceFacts(d, obj));
    if(kv.length) body += `<div class="dw-kv" style="margin-top:8px">${kv.map(x => `<div><span>${_dwEsc(x[0])}</span><b>${_dwEsc(x[1])}</b></div>`).join("")}</div>`;
  }
  body += `<div class="dw-note">${T.steel ? "The eave height is the height of the room's walls. A pitched roof covers the room's rectangle. Steel sizes are typical, for the drawing only — the structural design decides the real members." : rf === "slab" ? "The slab sits on top of the room's walls." : "Seen in 3D (Roof button) and counted in the Excel export."}${R && R.cl ? " The false ceiling is at the room's ceiling height." : ""}</div>` + ceCheckHTML(ceChecks(d, obj)) + `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="hgOpen(${jsArg(obj.id)})">↕ Heights &amp; ceilings of all rooms</button>${ed && obj.cl === "tile" && dwUpm(d) ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ceSnap(${jsArg(obj.id)})">▦ Lamps and devices to the middle of a tile</button>` : ""}</div>`;
  return `<div class="dw-sec"><div class="dw-sh">Roof & ceiling</div>${body}</div>`;
}
window.dwRfSet = function(f, v, num){
  const E = _dwE, obj = typeof _dwSelObj === "function" ? _dwSelObj() : null;
  if(!E || !E.canEdit || !obj || !E.sel || E.sel.t !== "room") return;
  const ok = ["rf", "rs", "rp", "rt", "ov", "fsp", "pur", "rdir", "nofr", "cl"];
  if(ok.indexOf(f) < 0) return;
  let val = v;
  if(num){ val = parseFloat(String(v).replace(",", ".")); if(String(v).trim() === "") val = null; else if(!isFinite(val) || val < 0){ dwEdPanel(); return; } }
  dwEdBegin();
  if(f === "rf"){
    if(!DW_ROOF_TY[val]) val = "";
    if(val) obj.rf = val; else delete obj.rf;
    delete obj.rt;
    ["rs", "rp", "ov", "fsp", "pur", "rdir", "nofr"].forEach(k => { if(!DW_ROOF_TY[val] || !DW_ROOF_TY[val].steel) delete obj[k]; });
  } else if(f === "nofr"){ if(val) obj.nofr = true; else delete obj.nofr; }
  else if(f === "rs"){ if(DW_ROOF_SH[val]) obj.rs = val; delete obj.rp; }
  else if(f === "cl"){ if(DW_CEIL_TY[val] && val) obj.cl = val; else delete obj.cl; }
  else if(f === "rdir"){ if(val === "x") obj.rdir = "x"; else delete obj.rdir; }
  else if(f === "rt"){ const n = Number(val); if(n > 0) obj.rt = n; else delete obj.rt; }
  else { if(val == null || val === "") delete obj[f]; else obj[f] = val; }
  dwEdChanged(); dwEdPanel();
};
// The room panel gets its roof section; a steel or sandwich wall its note and
// panel thicknesses.
if(typeof dwArchPropsHTML === "function"){
  const _dwhProps = dwArchPropsHTML;
  dwArchPropsHTML = function(obj){
    const h = _dwhProps.apply(this, arguments), E = _dwE;
    try{
      if(!E || !E.sel || !obj) return h;
      let add = "";
      if(E.sel.t === "room") add = dwRoofHTML(obj);
      else if(E.sel.t === "wall" && DW_WALL[obj.ty] && obj.ty !== "sep"){
        // v328: every wall type says what it is built of, and leads to its room's roof
        const T = DW_WALL[obj.ty], cur = Math.round((Number(obj.t) || 0) * 1000);
        add = `<div class="dw-sec"><div class="dw-sh">${_dwEsc(T.lb)}</div><div class="dw-note">${_dwEsc(T.note || "")}</div>${T.ts ? `<div class="dw-sh" style="margin-top:8px">Panel thickness (mm)</div><div class="dw-chx">${T.ts.map(v => `<button type="button" class="${v === cur ? "on" : ""}" ${E.canEdit ? `onclick="dwASet('tcm',${v / 10},1)"` : "disabled"}>${v}</button>`).join("")}</div>` : ""}
          <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwhWallRoof(${jsArg(obj.id)})">⌂ Roof &amp; ceiling of this room</button></div></div>`;
      }
      if(!add) return h;
      const k = h.lastIndexOf(`<div class="dw-acts">`);
      if(k >= 0) return h.slice(0, k) + add + h.slice(k);
      const e = h.lastIndexOf("</div>");
      return e >= 0 ? h.slice(0, e) + add + h.slice(e) : h + add;
    }catch(e){ return h; }
  };
}
// Excel: a "Roofs & ceilings" sheet after the walls.
if(typeof dwArchSheets === "function"){
  const _dwhSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dwhSheets.apply(this, arguments);
    try{
      const q = dwRoofQty(d); if(!q.length) return;
      const rows = [];
      q.forEach(({R, room}) => {
        if(R.steel && R.rc){
          const lb = R.T.lb + (R.r.rf === "sand" ? ` ${Math.round(R.th * 1000)} mm` : "");
          rows.push([room, lb, DW_ROOF_SH[R.sh].lb, dwRound(R.pitch, 1), dwRound(R.eh, 2), dwRound(R.ridge, 2), `${dwRound(R.W, 2)} × ${dwRound(R.L, 2)}`, dwRound(R.roofArea, 2), R.ridgeLen ? dwRound(R.ridgeLen, 2) : "", dwRound(R.gutter, 2),
            R.frames ? R.nFr : "", R.frames ? R.nFr * 2 : "", R.frames ? dwRound(R.rafLen, 2) : "", R.frames ? R.nPur : "", R.frames ? dwRound(R.purLen, 2) : "", R.gableArea ? dwRound(R.gableArea, 2) : ""]);
        } else if(R.slab) rows.push([room, R.T.lb + ` ${Math.round(R.th * 1000)} mm`, "Flat", "", dwRound(R.eh, 2), "", "", dwRound(R.roofArea, 2), "", "", "", "", "", "", "", ""]);
        if(R.cl) rows.push([room, ceLb(R.r), "Ceiling", "", dwRound(R.ch, 2), "", "", dwRound(R.ceilArea, 2), "", "", "", "", "", "", "", ""]);
      });
      sheet("Roofs", "Roofs & ceilings (steel sizes typical — the structural design decides)", ["Room", "Roof / ceiling", "Shape", "Pitch (°)", "Eave / ceiling height (m)", "Ridge height (m)", "Span × length (m)", "Area (m²)", "Ridge (m)", "Gutters (m)",
        "Portal frames", "Columns", "Rafters (m)", "Purlins", "Purlins (m)", "Gable / side infill (m²)"], rows);
    }catch(e){ console.warn("roof sheet", e); }
  };
}

// ── 3D ─────────────────────────────────────────────────────────────────────
// Grey pictures that the wall colour multiplies: ribs of a trapezoidal sheet,
// the joints of sandwich panels, false-ceiling tiles and metal strips (v326),
// and from v328 the face of every wall type — block courses, plaster, natural
// stone, gypsum board joints and board-formed concrete — so each type is
// recognisable in 3D, in the 3D picture and in the textured 3D files.
// Each finish is one tile of known real size (DW3H_FIN, metres). The wall's
// faces carry real metres as texture co-ordinates (32-dwg-threed.js), so the
// courses come out at their true size and line up over doors and windows.
const DW3H_FIN = {
  block: {w:0.8, h:0.4},   // 400 × 200 blocks, running bond: two courses
  blockp:{w:0.8, h:0.4},
  stone: {w:1.2, h:0.9},   // courses of 250, 350 and 300 mm
  gyp:   {w:1.2, h:1.2},   // board joints 1.2 m apart
  conc:  {w:1.2, h:0.9},   // 150 mm boards, form-tie holes 600 × 450
  brick: {w:0.45, h:0.15}, // 215 × 65 bricks, 10 mm joints (a wall coloured "Red brick")
  steel: {w:0.25, h:1},    // one rib every 250 mm
  sand:  {w:1, h:1},       // panel joints 1 m apart, fine ribs
  tile:  {w:0.6, h:0.6}, metal:{w:0.1, h:0.1}};
const _dwhCv = {};
function _dwhRnd(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function _dwhCanvas(kind){
  if(dw3CvOk(_dwhCv[kind])) return _dwhCv[kind];
  const N = kind === "tile" || kind === "metal" ? 64 : 256, cv = document.createElement("canvas"); cv.width = N; cv.height = N;
  const g = dw3Cv(cv), R = _dwhRnd(kind.length * 7919 + kind.charCodeAt(0));
  g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, N, N);
  const F = DW3H_FIN[kind] || {w:1, h:1}, sx = N / F.w, sy = N / F.h;           // px per metre
  const Y = z => N - z * sy;                                                    // canvas y of a height (bottom up)
  const grain = (n, lo, hi, a) => { for(let i = 0; i < n; i++){ const v = Math.round(lo + R() * (hi - lo)); g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); } };
  if(kind === "steel"){
    // trapezoidal rib: crest, two webs, the pan between ribs
    const px = m => m * sx;
    g.fillStyle = "#F4F4F4"; g.fillRect(0, 0, N, N);
    g.fillStyle = "#C9C9C9"; g.fillRect(px(0.085), 0, px(0.02), N);
    g.fillStyle = "#FFFFFF"; g.fillRect(px(0.105), 0, px(0.04), N);
    g.fillStyle = "#B3B3B3"; g.fillRect(px(0.145), 0, px(0.02), N);
    g.fillStyle = "#E4E4E4"; g.fillRect(px(0.03), 0, px(0.012), N); g.fillRect(px(0.2), 0, px(0.012), N);
  } else if(kind === "sand"){
    g.fillStyle = "#F7F7F7"; g.fillRect(0, 0, N, N);
    g.fillStyle = "#E6E6E6"; for(let z = 0.1; z < F.h; z += 0.1) g.fillRect(0, Y(z), N, 1);   // fine ribs of the skin
    g.fillStyle = "#9E9E9E"; g.fillRect(0, N - 3, N, 3); g.fillStyle = "#D8D8D8"; g.fillRect(0, N - 5, N, 2);   // panel joint
  } else if(kind === "block" || kind === "blockp"){
    const soft = kind === "blockp", J = soft ? "#ECECEC" : "#A7A7A7";
    for(let c = 0; c < 2; c++){
      for(let b = -1; b < 3; b++){
        const x0 = (b * 0.4 + (c ? 0.2 : 0)) * sx, y0 = Y((c + 1) * 0.2);
        const v = soft ? 255 : 226 + Math.round(R() * 26);
        g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x0, y0, 0.4 * sx, 0.2 * sy);
      }
      g.fillStyle = J; g.fillRect(0, Y((c + 1) * 0.2), N, soft ? 1 : 3);
      for(let b = -1; b < 3; b++){ const x = (b * 0.4 + (c ? 0.2 : 0)) * sx; g.fillRect(x, Y((c + 1) * 0.2), soft ? 1 : 3, 0.2 * sy); }
    }
    grain(soft ? 500 : 1400, soft ? 236 : 170, soft ? 255 : 245, soft ? 0.25 : 0.35);
  } else if(kind === "brick"){
    g.fillStyle = "#B4B4B4"; g.fillRect(0, 0, N, N);
    for(let c = 0; c < 2; c++) for(let b = -1; b < 3; b++){
      const x0 = (b * 0.225 + (c ? 0.1125 : 0)) * sx + 3, y0 = Y((c + 1) * 0.075) + 4, v = 215 + Math.round(R() * 40);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x0, y0, 0.215 * sx - 3, 0.065 * sy - 3);
    }
    grain(1200, 170, 250, 0.3);
  } else if(kind === "stone"){
    g.fillStyle = "#8F8F8F"; g.fillRect(0, 0, N, N);                         // the mortar
    let z = 0;
    [0.25, 0.35, 0.30].forEach(h => {
      let x = -R() * 0.3;
      while(x < F.w){
        const w = 0.3 + R() * 0.35, x1 = Math.min(F.w, x + w), v = 200 + Math.round(R() * 55);
        const X0 = Math.max(0, x) * sx + 2, X1 = x1 * sx - 2, T0 = Y(z + h) + 2, B0 = Y(z) - 2;
        if(X1 > X0){
          g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(X0, T0, X1 - X0, B0 - T0);
          g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(X0, T0, X1 - X0, 2);          // lit top edge
          g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(X0, B0 - 2, X1 - X0, 2);              // shaded bottom edge
        }
        x = x1;
      }
      z += h;
    });
    grain(2200, 150, 250, 0.3);
  } else if(kind === "gyp"){
    g.fillStyle = "#FDFDFD"; g.fillRect(0, 0, N, N);
    g.fillStyle = "#DCDCDC"; g.fillRect(0, 0, 2, N);                          // board joint, taped
    g.fillStyle = "#EEEEEE"; for(let z = 0.3; z < F.h; z += 0.3) g.fillRect(F.w * 0.5 * sx, Y(z), 2, 2);   // screw heads
    grain(300, 238, 255, 0.2);
  } else if(kind === "conc"){
    g.fillStyle = "#F2F2F2"; g.fillRect(0, 0, N, N);
    grain(2600, 185, 255, 0.28);
    g.fillStyle = "#D2D2D2"; for(let z = 0; z < F.h; z += 0.15) g.fillRect(0, Y(z), N, 1);   // board lines
    g.fillStyle = "#C2C2C2"; g.fillRect(0, 0, 1, N);                                         // form panel joint
    [[0.3, 0.225], [0.9, 0.225], [0.3, 0.675], [0.9, 0.675]].forEach(([x, zz]) => {          // tie holes
      g.fillStyle = "#8A8A8A"; g.beginPath(); g.arc(x * sx, Y(zz), 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#B9B9B9"; g.beginPath(); g.arc(x * sx + 1, Y(zz) - 1, 2, 0, Math.PI * 2); g.fill();
    });
  } else if(kind === "tile"){
    g.fillStyle = "#C4C7CA"; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64);
    g.fillStyle = "#F3F3F1"; for(let i = 0; i < 40; i++) g.fillRect((i * 37) % 60 + 3, (i * 23) % 60 + 3, 1, 1);
  } else if(kind === "metal"){
    g.fillStyle = "#CFCFCF"; g.fillRect(0, 0, 64, 6);
  }
  return (_dwhCv[kind] = cv);
}
function _dwhTex(kind){
  const T = THREE, t = new T.CanvasTexture(_dwhCanvas(kind)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  t.name = kind;
  return t;
}
// A wall's side material in 3D: the type's finish, multiplied by the wall's colour.
// Its texture repeats once per tile of real size, on faces whose texture
// co-ordinates are in metres. Named after the wall type, for the 3D files.
function dw3hWallMat(ty, col, fin0){
  const W = typeof DW_WALL !== "undefined" && DW_WALL[ty], fin = W && W.fin && (DW3H_FIN[fin0] ? fin0 : W.fin);
  if(!fin || typeof THREE === "undefined") return null;
  try{
    const tex = _dwhTex(fin), F = DW3H_FIN[fin];
    tex.repeat.set(1 / F.w, 1 / F.h);
    const m = new THREE.MeshLambertMaterial({color:new THREE.Color(col), map:tex});
    m.name = "Wall " + W.lb; return m;
  }catch(e){ return null; }
}
// Texture co-ordinates in metres for an extruded wall piece that starts z0
// above the floor: across a face, the distance along its edge; up a face, the
// height above the floor. Pieces of one wall then share one set of courses.
function dw3hWallUV(z0){
  const T = THREE, h0 = Number(z0) || 0;
  return {
    generateTopUV(geo, v, a, b, c){ return [a, b, c].map(i => new T.Vector2(v[i * 3], v[i * 3 + 1])); },
    generateSideWallUV(geo, v, a, b, c, dd){
      let ex = v[b * 3] - v[a * 3], ey = v[b * 3 + 1] - v[a * 3 + 1];
      const L = Math.hypot(ex, ey) || 1; ex /= L; ey /= L;
      if(ex < -1e-9 || (Math.abs(ex) <= 1e-9 && ey < 0)){ ex = -ex; ey = -ey; }   // one direction for both faces of a wall
      return [a, b, c, dd].map(i => new T.Vector2(v[i * 3] * ex + v[i * 3 + 1] * ey, v[i * 3 + 2] + h0));
    }};
}
// A profiled sheet as a solid: a flat underside and a ribbed top, across x,
// drawn in the shape's (x, y) and extruded along its length.
function _dwhProfile(T, x0, x1, th, rib, pitch){
  const sh = new T.Shape(); sh.moveTo(x0, 0); sh.lineTo(x1, 0);
  const top = th;
  if(rib > 0 && pitch > 0){
    const n = Math.max(1, Math.round((x1 - x0) / pitch)), p = (x1 - x0) / n, w = p * 0.22, s = p * 0.08;
    sh.lineTo(x1, top);
    for(let i = n - 1; i >= 0; i--){
      const a = x0 + i * p, m = a + p / 2;
      sh.lineTo(m + w / 2 + s, top); sh.lineTo(m + w / 2, top + rib); sh.lineTo(m - w / 2, top + rib); sh.lineTo(m - w / 2 - s, top);
    }
    sh.lineTo(x0, top);
  } else { sh.lineTo(x1, top); sh.lineTo(x0, top); }
  sh.closePath();
  return sh;
}
// Put a geometry on given axes: its x, y and z along ex, ey and ez, from o.
function _dwhOn(T, geo, ex, ey, ez, o){
  const M = new T.Matrix4().makeBasis(new T.Vector3(...ex), new T.Vector3(...ey), new T.Vector3(...ez)); M.setPosition(o[0], o[1], o[2]);
  geo.applyMatrix4(M); return geo;
}
// An I-section member from a to b (local metres), web in the plane of up.
function _dwhIBeam(T, grp, a, b, h, w, mat, up){
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if(!(L > 0.01)) return;
  const ez = [dx / L, dy / L, dz / L];
  let ey = up || [0, 0, 1];
  const dot = ey[0] * ez[0] + ey[1] * ez[1] + ey[2] * ez[2];
  ey = [ey[0] - dot * ez[0], ey[1] - dot * ez[1], ey[2] - dot * ez[2]];
  const ln = Math.hypot(...ey) || 1; ey = ey.map(v => v / ln);
  const ex = [ey[1] * ez[2] - ey[2] * ez[1], ey[2] * ez[0] - ey[0] * ez[2], ey[0] * ez[1] - ey[1] * ez[0]];
  const tf = Math.max(0.008, h * 0.045), tw = Math.max(0.006, h * 0.03);
  const part = (px, py, sx, sy) => {
    const g = new T.BoxGeometry(sx, sy, L); g.translate(px, py, L / 2);
    const m = new T.Mesh(_dwhOn(T, g, ex, ey, ez, a), mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  };
  part(0, h / 2 - tf / 2, w, tf); part(0, -h / 2 + tf / 2, w, tf); part(0, 0, tw, h - 2 * tf);
}
// Roofs, frames and ceilings of every room. on: the Roof switch in the 3D bar.
function dw3hRoofs(root, X, Y, mat, d, cut, on){
  if(typeof THREE === "undefined") return;
  const T = THREE, rooms = (d && d.rooms) || [];
  rooms.forEach(r => {
    let R; try{ R = dwhRoof(d, r); }catch(e){ R = null; } if(!R) return;
    try{ _dw3hRoof(T, root, X, Y, mat, d, R, cut, on); }catch(e){ console.warn("roof 3D", e); }
  });
}
function _dw3hRoof(T, root, X, Y, mat, d, R, cut, on){
  const u = R.u;
  // the false ceiling, at the room's ceiling height
  if(R.cl && R.ch < cut && on && !(typeof ceBuild === "function" && ceBuild(root, X, Y, mat, d, R))){      // v382: tiles of any size, and those that are out (155)
    const p = R.info.poly, sh = new T.Shape(); sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, {depth:R.cl === "gyp" ? 0.0125 : 0.02, bevelEnabled:false});
    let m2;
    if(R.cl === "gyp") m2 = new T.MeshLambertMaterial({color:new T.Color("#F5F5F2")});
    else { const tex = _dwhTex(R.cl); tex.repeat.set(R.cl === "tile" ? 1 / 0.6 : 1 / 0.1, R.cl === "tile" ? 1 / 0.6 : 1 / 0.1); if(R.cl === "metal") tex.rotation = 0; m2 = new T.MeshLambertMaterial({color:new T.Color(R.cl === "metal" ? "#E9EBEC" : "#F7F7F4"), map:tex}); }
    m2.name = "Ceiling " + R.cl; m2.userData = {rl:{m:"matt"}};      // v358: known by its name, so the walk can light it, and without shine
    const ms = new T.Mesh(geo, m2); ms.position.z = R.ch; ms.receiveShadow = true; ms.castShadow = true; root.add(ms);
  }
  if(!on || !R.r.rf) return;
  if(R.slab){
    if(R.eh >= cut) return;
    // the slab reaches over the walls: the room outline grown by half a wall
    const q = dwhGrow(R.info.poly, 0.5 * R.wallT * u), sh = new T.Shape();
    sh.moveTo(X(q[0]), Y(q[1])); for(let i = 2; i < q.length; i += 2) sh.lineTo(X(q[i]), Y(q[i + 1])); sh.closePath();
    const ms = new T.Mesh(new T.ExtrudeGeometry(sh, {depth:R.th, bevelEnabled:false}), [mat("#8E928D"), mat(R.T.c)]);
    ms.position.z = R.eh; ms.castShadow = true; ms.receiveShadow = true; root.add(ms);
    return;
  }
  if(!R.rc || R.eh >= cut) return;
  const grp = new T.Group(), rc = R.rc;
  grp.position.set(X(rc.cx * u), Y(rc.cy * u), 0); grp.rotation.z = rc.ang; root.add(grp);
  const L = R.L, W = R.W, a = W / 2, ov = R.ov, ph = R.pitch * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph), tan = R.tan;
  const eh = R.eh, gable = R.sh === "gable";
  const purD = R.frames ? 0.2 : 0.06, rafD = R.frames ? Math.max(0.3, Math.min(0.75, W / 40)) : 0;
  const sheetZ = eh + purD + rafD * 0.5;                     // the underside of the roof sheets at the eave line
  // roof line (underside of the sheets) at t across the span
  const zr = t => gable ? sheetZ + (a - Math.abs(t)) * tan : sheetZ + (t + a) * tan;
  const sand = R.r.rf === "sand", th = sand ? R.th : 0.0008;
  const rib = sand ? 0.03 : 0.035, rp = sand ? 0.333 : 0.25;
  const roofMat = new T.MeshLambertMaterial({color:new T.Color(R.T.c), side:T.DoubleSide});
  const x0 = -L / 2 - ov, x1 = L / 2 + ov;
  const side = (o, ez, ex, len) => {
    const ey = [ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]];   // ez × ex: up, right-handed
    const geo = new T.ExtrudeGeometry(_dwhProfile(T, x0, x1, th, rib, rp), {depth:len, bevelEnabled:false, curveSegments:1});
    // the shape's x runs along the ridge (ex), its y is the sheet's thickness (ey, up), the extrusion runs down the slope (ez)
    const m = new T.Mesh(_dwhOn(T, geo, ex, ey, ez, o), roofMat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  };
  if(gable){
    // left: from the ridge down to −t;  right: from the ridge down to +t
    side([0, 0, zr(0)], [0, -c, -s], [1, 0, 0], (a + ov) / c);
    side([0, 0, zr(0)], [0, c, -s], [-1, 0, 0], (a + ov) / c);
    // ridge cap
    const cap = new T.Mesh(new T.BoxGeometry(L + 2 * ov, 0.36, 0.02), mat(R.T.c)); cap.position.set(0, 0, zr(0) + th + rib + 0.012); cap.castShadow = true; grp.add(cap);
  } else side([0, a + ov, zr(a + ov)], [0, -c, -s], [1, 0, 0], (W + 2 * ov) / c);
  // eave gutters
  const gutMat = mat("#9AA3AB");
  const gut = t => { const g = new T.Mesh(new T.BoxGeometry(L + 2 * ov, 0.15, 0.12), gutMat); g.position.set(0, t, zr(t) - 0.02); g.castShadow = true; grp.add(g); };
  if(gable){ gut(-a - ov - 0.06); gut(a + ov + 0.06); } else gut(-a - ov - 0.06);
  // gable ends and the high side closed in the walls' cladding
  const clad = typeof dw3hWallMat === "function" && R.wallTy && DW_WALL[R.wallTy] && DW_WALL[R.wallTy].fin ? dw3hWallMat(R.wallTy, typeof dwWallCol === "function" ? dwWallCol({ty:R.wallTy}, d) : DW_WALL[R.wallTy].c3) : null;
  const infMat = clad || mat(R.wallTy && DW_WALL[R.wallTy] && DW_WALL[R.wallTy].c3 || "#E4E6E3");
  const wt = Math.max(0.05, Math.min(0.3, R.wallT));
  const gShape = () => { const shp = new T.Shape(); shp.moveTo(-a, eh); shp.lineTo(a, eh); shp.lineTo(a, zr(a)); if(gable) shp.lineTo(0, zr(0)); shp.lineTo(-a, zr(-a)); shp.closePath(); return shp; };
  [-1, 1].forEach(k => {
    const geo = new T.ExtrudeGeometry(gShape(), {depth:wt, bevelEnabled:false});
    _dwhOn(T, geo, [0, 1, 0], [0, 0, 1], [1, 0, 0], [k * (L / 2) - wt / 2, 0, 0]);
    const m = new T.Mesh(geo, [infMat, mat("#4A5565")]); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  });
  if(!gable){
    // the high side above the wall: from the eave up to the roof
    const hi = new T.Shape(); hi.moveTo(-L / 2, eh); hi.lineTo(L / 2, eh); hi.lineTo(L / 2, zr(a)); hi.lineTo(-L / 2, zr(a)); hi.closePath();
    const geo = new T.ExtrudeGeometry(hi, {depth:wt, bevelEnabled:false});
    _dwhOn(T, geo, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, a + wt / 2, 0]);
    const m = new T.Mesh(geo, [infMat, mat("#4A5565")]); m.castShadow = true; grp.add(m);
    if(zr(-a) - eh > 0.02){
      const lo = new T.Shape(); lo.moveTo(-L / 2, eh); lo.lineTo(L / 2, eh); lo.lineTo(L / 2, zr(-a)); lo.lineTo(-L / 2, zr(-a)); lo.closePath();
      const g2 = new T.ExtrudeGeometry(lo, {depth:wt, bevelEnabled:false});
      _dwhOn(T, g2, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, -a + wt / 2, 0]);
      grp.add(new T.Mesh(g2, [infMat, mat("#4A5565")]));
    }
  } else if(sheetZ - eh > 0.02){
    // the strip between the wall top and the eave of the sheets, along both sides
    [-1, 1].forEach(k => {
      const st = new T.Shape(); st.moveTo(-L / 2, eh); st.lineTo(L / 2, eh); st.lineTo(L / 2, sheetZ); st.lineTo(-L / 2, sheetZ); st.closePath();
      const g2 = new T.ExtrudeGeometry(st, {depth:wt, bevelEnabled:false});
      _dwhOn(T, g2, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, k * a + wt / 2, 0]);
      grp.add(new T.Mesh(g2, [infMat, mat("#4A5565")]));
    });
  }
  if(!R.frames) return;
  // steel portal frames: columns at the walls, rafters under the purlins
  const steel = mat("#7B8794");
  const cH = Math.max(0.2, Math.min(0.6, eh / 18)), cW = Math.max(0.15, cH * 0.5);
  const tIn = a - R.wallT / 2 - cH / 2 - 0.02;               // the column just inside the wall
  for(let i = 0; i < R.nFr; i++){
    const sx = -L / 2 + i * R.frSp + (i === 0 ? wt + cW / 2 : i === R.nFr - 1 ? -wt - cW / 2 : 0);
    const raf = t => zr(t) - purD - rafD / 2;
    [-1, 1].forEach(k => { const t = k * tIn; _dwhIBeam(T, grp, [sx, t, 0], [sx, t, raf(t) + rafD / 2], cH, cW, steel, [0, k, 0]); });
    if(gable){ _dwhIBeam(T, grp, [sx, -tIn, raf(-tIn)], [sx, 0, raf(0)], rafD, cW, steel); _dwhIBeam(T, grp, [sx, 0, raf(0)], [sx, tIn, raf(tIn)], rafD, cW, steel); }
    else _dwhIBeam(T, grp, [sx, -tIn, raf(-tIn)], [sx, tIn, raf(tIn)], rafD, cW, steel);
  }
  // Z purlins along the length, at their spacing up each slope
  const zMat = mat("#A9B2BA");
  const purl = (t, slopeSign) => {
    const z = zr(t) - purD / 2, g = new T.Mesh(new T.BoxGeometry(L, 0.004 + 0.06, 0.003 + purD), zMat);
    g.position.set(0, t, z); g.rotation.x = slopeSign * ph; g.castShadow = true; grp.add(g);
  };
  const slopeW = gable ? a : W, n = R.nPurSide;
  for(let i = 0; i < n; i++){
    const f = (i + 0.5) / n;
    if(gable){ purl(-a + f * slopeW * 0.98, 1); purl(a - f * slopeW * 0.98, -1); }
    else purl(-a + f * slopeW * 0.98, 1);
  }
}
// The roof of a room, read by the device models (a rod on a pitched roof sits
// on the ridge). Returns the height of the roof at a point, or 0.
function dwhRoofZ(d, x, y){
  try{
    const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; if(!r || !r.rf) return 0;
    const R = dwhRoof(d, r); if(!R) return 0;
    if(R.slab) return R.eh + R.th;
    if(!R.rc) return 0;
    const u = R.u, px = x / u - R.rc.cx, py = y / u - R.rc.cy, t = -px * Math.sin(R.rc.ang) + py * Math.cos(R.rc.ang);
    const purD = R.frames ? 0.2 : 0.06, rafD = R.frames ? Math.max(0.3, Math.min(0.75, R.W / 40)) : 0, z0 = R.eh + purD + rafD * 0.5, a = R.W / 2;
    const tt = Math.max(-a, Math.min(a, t));
    return (R.sh === "gable" ? z0 + (a - Math.abs(tt)) * R.tan : z0 + (tt + a) * R.tan) + R.th + 0.035;
  }catch(e){ return 0; }
}
// v328: the way to a room's roof from one of its walls — the room on either
// side of the wall's middle opens with its Roof & ceiling section.
function dwhWallRoomOf(d, w){
  if(!d || !w || !Array.isArray(w.a) || !Array.isArray(w.b) || typeof dwRoomOfPt !== "function") return null;
  const u = dwUpm(d) || 1, ax = Number(w.a[0]), ay = Number(w.a[1]), bx = Number(w.b[0]), by = Number(w.b[1]), L = Math.hypot(bx - ax, by - ay);
  if(!(L > 0)) return null;
  const nx = -(by - ay) / L, ny = (bx - ax) / L, off = ((Number(w.t) || 0.2) / 2 + 0.3) * u;
  // the middle first; a wall that another wall meets at its middle is tried along its length
  for(const t of [0.5, 0.3, 0.7, 0.15, 0.85]){
    const mx = ax + (bx - ax) * t, my = ay + (by - ay) * t;
    for(const k of [1, -1]){ const r = dwRoomOfPt(d, mx + nx * off * k, my + ny * off * k); if(r) return r; }
  }
  return null;
}
window.dwhWallRoof = function(id){
  const E = _dwE; if(!E || !E.d) return;
  const w = (E.d.walls || []).find(x => x.id === id), r = dwhWallRoomOf(E.d, w);
  if(r){ dwASelect("room", r.id); toast("Roof & ceiling is in this room's panel", 4000); return; }
  if(E.canEdit && typeof dwSetMode === "function"){ dwSetMode("room"); toast("No room beside this wall yet: tap inside the closed space to make one, then Roof & ceiling", 6000); }
  else toast("No room beside this wall yet — a roof belongs to a room", 4000);
};
window.dw3RoofHow = function(){
  toast("To add a roof: close 3D, open Build, tap the room's name (or make one with Room), then Roof & ceiling", 7000);
};
function dwHasRoof(d){ return ((d && d.rooms) || []).some(r => r && (r.rf || r.cl)); }

// ════════════════════════════════════════════════════════════════════════════
//  v328 · Devices on the roof
//  Masts, cameras, antennas, outdoor boxes and cabinets, AC outdoor units,
//  beacons, weather stations — any device of any system can stand on the roof.
//  "On the roof" (p.onRoof) lifts it by the roof's height under it: the top of
//  a slab, or the steel roof at that point of its slope. Where the room has no
//  roof drawn, the top of its walls is used, and the panel says so. A device
//  fixed on a pole or mast follows its pole. Its height in 3D, in the 3D files,
//  in the camera schedule, in camera coverage and at its cable ends is then
//  "the roof + its own height".
//  Not for ceiling devices, door sets, solar arrays (they find the roof by
//  themselves) or lightning air terminals (always on the roof since v326).
// ════════════════════════════════════════════════════════════════════════════
function dwOnRoofOk(it){
  const K = it && typeof dwKind === "function" && dwKind(it.k); if(!K) return false;
  if(K.door || it.k === "pv_arr" || /^ugr_/.test(it.k)) return false;
  if(typeof DW3P_ROOF !== "undefined" && DW3P_ROOF.has(it.k)) return false;
  if(typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(it.k)) return false;
  return true;
}
// The top of the building at a point: the roof, else the room's ceiling or
// its walls' top. {z, how:"roof"|"walls"|""}
function dwRoofTopAt(d, x, y){
  try{
    const z = typeof dwhRoofZ === "function" ? dwhRoofZ(d, x, y) : 0;
    if(z > 0) return {z, how:"roof"};
    const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null;
    if(r){
      const h = Number(r.h) > 0 ? Number(r.h) : typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : 3;
      return {z:h, how:"walls"};
    }
    const u = dwUpm(d) || 1, w = typeof dwWallAt === "function" ? dwWallAt(d, x, y, 0.6 * u) : null;
    if(w && Number(w.r.w.h) > 0) return {z:Number(w.r.w.h), how:"walls"};
  }catch(e){}
  return {z:0, how:""};
}
// The pole a device is fixed on: a camera's p.pole, a box's p.onpole (its p.pole is a diameter in mm).
// v342: a box on a roof mast stayed on the ground, and a device on a pole now goes by its pole
// also when it had been ticked On the roof before.
function _dwhPoleOf(it, d){
  const p = (it && it.p) || {}, id = p.onpole || p.pole;
  return id ? (d.items || []).find(x => x.id === id && x !== it) || null : null;
}
// How far a device is lifted because it (or the pole it is on) is on the roof.
function dwOnRoofZ(it, d){
  if(!it || !d) return 0;
  const host = _dwhPoleOf(it, d) || it;
  if(!(host.p && host.p.onRoof)) return 0;
  if(!dwOnRoofOk(host)) return 0;
  return dwRoofTopAt(d, Number(host.x) || 0, Number(host.y) || 0).z;
}
// The device panel's "On the roof" box.
function dwOnRoofHTML(it){
  const E = _dwE; if(!E || !it || !dwOnRoofOk(it)) return "";
  const d = E.d, p = it.p || {};
  const host = _dwhPoleOf(it, d);
  if(host){
    return host.p && host.p.onRoof ? `<div class="dw-sec"><div class="dw-note">On ${_dwEsc(host.tag || "its pole")}, which stands on the roof: its heights count from the roof (+${dwRound(dwOnRoofZ(it, d), 2)} m).</div></div>` : "";
  }
  const T = dwRoofTopAt(d, Number(it.x) || 0, Number(it.y) || 0);
  const msg = !p.onRoof ? "Tick it for a device that stands on the roof — a mast, a camera, an antenna, an outdoor box or AC unit, a beacon. Its heights then count from the roof under it."
    : T.how === "roof" ? `On the roof, ${dwRound(T.z, 2)} m above the ground here: its heights count from there.`
    : T.how === "walls" ? `This room has no roof drawn, so its height (${dwRound(T.z, 2)} m) is used. Give the room a roof (tap its name, then Roof & ceiling) for the real height.`
    : "";
  return `<div class="dw-sec"><div class="dw-sh">Mounting</div><div class="dw-tgs">${_dwChkF("p.onRoof", !!p.onRoof, "On the roof")}</div>
    ${p.onRoof && !T.how ? `<div class="dw-warn">There is no building under it: move it onto a room with a roof, or untick On the roof.</div>` : msg ? `<div class="dw-note">${msg}</div>` : ""}</div>`;
}
// Cable ends: on the roof, a cable reaches the device at the roof + its height.
if(typeof _dw3RtEndZ === "function"){
  const _dwhEndZ = _dw3RtEndZ;
  _dw3RtEndZ = function(it, ceilOf){
    const r = _dwhEndZ(it, ceilOf);
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null;
    if(r == null || !d) return r;
    return r + dwOnRoofZ(it, d);
  };
}

Object.assign(window, {DW_ROOF_TY, DW_ROOF_SH, DW_CEIL_TY, dwhRect, dwhGrow, dwhRoof, dwRoofQty, dwRoofHTML, dw3hWallMat, dw3hWallUV, DW3H_FIN, dw3hRoofs, dwhRoofZ, dwHasRoof, dwhWallRoomOf, dwOnRoofOk, dwRoofTopAt, dwOnRoofZ, dwOnRoofHTML});
