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
const DW_CEIL_TY = {"":"None", tile:"Suspended ceiling, 600 × 600 tiles", gyp:"Gypsum board ceiling", metal:"Metal strip ceiling"};

function _dwhNum(v, def){ const n = Number(v); return v != null && v !== "" && isFinite(n) ? n : def; }
function _dwhDistSeg(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
// The walls around a room: the highest one gives the eave, the thickest one how
// far the roof reaches out over the walls.
function _dwhWallsOf(d, poly, u){
  let h = 0, t = 0, ty = "";
  const n = poly.length / 2;
  (d.walls || []).forEach(w => {
    if(!w || w.ty === "sep" || !w.a || !w.b) return;
    const wt = (Number(w.t) || 0.2) * u, mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2;
    let best = Infinity;
    for(let i = 0; i < n; i++){ const j = (i + 1) % n; best = Math.min(best, _dwhDistSeg(mx, my, poly[2 * i], poly[2 * i + 1], poly[2 * j], poly[2 * j + 1])); }
    if(best <= wt * 0.75 + 0.05 * u){
      const wh = Number(w.h) > 0 ? Number(w.h) : 3;
      if(wh > h) h = wh;
      if(wt / u > t) t = wt / u;
      if(!ty || w.ty === "sand" || w.ty === "steel") ty = w.ty;
    }
  });
  return {h, t, ty};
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
  const u = dwUpm(d) || 1, Wl = _dwhWallsOf(d, info.poly, u);
  const T = DW_ROOF_TY[r.rf] || DW_ROOF_TY[""], steel = !!T.steel, slab = r.rf === "slab";
  const sh = steel ? (DW_ROOF_SH[r.rs] ? r.rs : "gable") : "flat";
  const pitch = steel ? Math.max(0.5, Math.min(45, _dwhNum(r.rp, DW_ROOF_SH[sh].p))) : 0;
  const eh = Wl.h || (Number(r.h) > 0 ? Number(r.h) : 3);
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
  body += `<div class="dw-sh" style="margin-top:10px">False ceiling</div>` + chip("cl", DW_CEIL_TY[obj.cl] ? (obj.cl || "") : "", Object.keys(DW_CEIL_TY).map(k => [k, DW_CEIL_TY[k]]));
  if(R){
    const kv = [];
    if(R.steel && R.rc){
      kv.push(["Eave height", dwFmtM(R.eh) + " m"], ["Ridge height", dwFmtM(R.ridge) + " m"], ["Span × length", dwFmtM(R.W) + " × " + dwFmtM(R.L) + " m"], ["Roof sheeting", dwFmtM(R.roofArea) + " m²"]);
      if(R.frames) kv.push(["Portal frames", R.nFr + " at " + dwFmtM(R.frSp) + " m"], ["Purlins", R.nPur + " × " + dwFmtM(R.L) + " m"]);
      kv.push(["Gutters", dwFmtM(R.gutter) + " m"]);
    } else if(R.slab) kv.push(["Slab", dwFmtM(R.roofArea) + " m² × " + Math.round(R.th * 1000) + " mm"], ["Concrete", dwFmtM(R.roofArea * R.th) + " m³"]);
    if(R.cl) kv.push(["Ceiling", dwFmtM(R.ceilArea) + " m² at " + dwFmtM(R.ch) + " m"]);
    if(kv.length) body += `<div class="dw-kv" style="margin-top:8px">${kv.map(x => `<div><span>${_dwEsc(x[0])}</span><b>${_dwEsc(x[1])}</b></div>`).join("")}</div>`;
  }
  body += `<div class="dw-note">${T.steel ? "The eave height is the height of the room's walls. A pitched roof covers the room's rectangle. Steel sizes are typical, for the drawing only — the structural design decides the real members." : rf === "slab" ? "The slab sits on top of the room's walls." : "Seen in 3D (Roof button) and counted in the Excel export."}${R && R.cl ? " The false ceiling is at the room's ceiling height." : ""}</div>`;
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
      else if(E.sel.t === "wall" && (obj.ty === "steel" || obj.ty === "sand")){
        const T = DW_WALL[obj.ty], cur = Math.round((Number(obj.t) || 0) * 1000);
        add = `<div class="dw-sec"><div class="dw-sh">${_dwEsc(T.lb)}</div><div class="dw-note">${_dwEsc(T.note || "")}</div>${T.ts ? `<div class="dw-sh" style="margin-top:8px">Panel thickness (mm)</div><div class="dw-chx">${T.ts.map(v => `<button type="button" class="${v === cur ? "on" : ""}" ${E.canEdit ? `onclick="dwASet('tcm',${v / 10},1)"` : "disabled"}>${v}</button>`).join("")}</div>` : ""}</div>`;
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
        if(R.cl) rows.push([room, DW_CEIL_TY[R.cl], "Ceiling", "", dwRound(R.ch, 2), "", "", dwRound(R.ceilArea, 2), "", "", "", "", "", "", "", ""]);
      });
      sheet("Roofs", "Roofs & ceilings (steel sizes typical — the structural design decides)", ["Room", "Roof / ceiling", "Shape", "Pitch (°)", "Eave / ceiling height (m)", "Ridge height (m)", "Span × length (m)", "Area (m²)", "Ridge (m)", "Gutters (m)",
        "Portal frames", "Columns", "Rafters (m)", "Purlins", "Purlins (m)", "Gable / side infill (m²)"], rows);
    }catch(e){ console.warn("roof sheet", e); }
  };
}

// ── 3D ─────────────────────────────────────────────────────────────────────
// Grey stripes that the wall colour multiplies: ribs of a trapezoidal sheet,
// or the joints of horizontal sandwich panels.
function _dwhTex(kind){
  const T = THREE, cv = document.createElement("canvas"); cv.width = 64; cv.height = 64;
  const g = cv.getContext("2d");
  g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 64, 64);
  if(kind === "steel"){
    g.fillStyle = "#D9D9D9"; g.fillRect(26, 0, 6, 64); g.fillStyle = "#F2F2F2"; g.fillRect(32, 0, 14, 64); g.fillStyle = "#C8C8C8"; g.fillRect(46, 0, 5, 64);
  } else if(kind === "sand"){
    g.fillStyle = "#EFEFEF"; for(let x = 0; x < 64; x += 8) g.fillRect(x, 0, 1, 64);
    g.fillStyle = "#B5B5B5"; g.fillRect(0, 0, 64, 2); g.fillStyle = "#E0E0E0"; g.fillRect(0, 2, 64, 1);
  } else if(kind === "tile"){
    g.fillStyle = "#C4C7CA"; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64);
    g.fillStyle = "#F3F3F1"; for(let i = 0; i < 40; i++) g.fillRect((i * 37) % 60 + 3, (i * 23) % 60 + 3, 1, 1);
  } else if(kind === "metal"){
    g.fillStyle = "#CFCFCF"; g.fillRect(0, 0, 64, 6);
  }
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// A wall's side material in 3D: steel cladding ribbed, sandwich panels jointed.
function dw3hWallMat(ty, col){
  if(ty !== "steel" && ty !== "sand" || typeof THREE === "undefined") return null;
  try{
    const tex = _dwhTex(ty);
    tex.repeat.set(ty === "steel" ? 4 : 1, 1);          // ribs at 250 mm; panels 1 m high
    return new THREE.MeshLambertMaterial({color:new THREE.Color(col), map:tex});
  }catch(e){ return null; }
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
  if(R.cl && R.ch < cut && on){
    const p = R.info.poly, sh = new T.Shape(); sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, {depth:R.cl === "gyp" ? 0.0125 : 0.02, bevelEnabled:false});
    let m2;
    if(R.cl === "gyp") m2 = mat("#F5F5F2");
    else { const tex = _dwhTex(R.cl); tex.repeat.set(R.cl === "tile" ? 1 / 0.6 : 1 / 0.1, R.cl === "tile" ? 1 / 0.6 : 1 / 0.1); if(R.cl === "metal") tex.rotation = 0; m2 = new T.MeshLambertMaterial({color:new T.Color(R.cl === "metal" ? "#E9EBEC" : "#F7F7F4"), map:tex}); }
    const ms = new T.Mesh(geo, m2); ms.position.z = R.ch; ms.receiveShadow = true; root.add(ms);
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
  const clad = typeof dw3hWallMat === "function" && (R.wallTy === "steel" || R.wallTy === "sand") ? dw3hWallMat(R.wallTy, typeof dwWallCol === "function" ? dwWallCol({ty:R.wallTy}, d) : DW_WALL[R.wallTy].c3) : null;
  const infMat = clad || mat(R.wallTy && DW_WALL[R.wallTy] && DW_WALL[R.wallTy].c3 || "#E4E6E3");
  const wt = Math.max(0.05, Math.min(0.3, R.wallT));
  const gShape = () => { const shp = new T.Shape(); shp.moveTo(-a, eh); shp.lineTo(a, eh); shp.lineTo(a, zr(a)); if(gable) shp.lineTo(0, zr(0)); shp.lineTo(-a, zr(-a)); shp.closePath(); return shp; };
  [-1, 1].forEach(k => {
    const geo = new T.ExtrudeGeometry(gShape(), {depth:wt, bevelEnabled:false});
    _dwhOn(T, geo, [0, 1, 0], [0, 0, 1], [1, 0, 0], [k * (L / 2) - wt / 2, 0, 0]);
    const m = new T.Mesh(geo, [mat("#4A5565"), infMat]); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  });
  if(!gable){
    // the high side above the wall: from the eave up to the roof
    const hi = new T.Shape(); hi.moveTo(-L / 2, eh); hi.lineTo(L / 2, eh); hi.lineTo(L / 2, zr(a)); hi.lineTo(-L / 2, zr(a)); hi.closePath();
    const geo = new T.ExtrudeGeometry(hi, {depth:wt, bevelEnabled:false});
    _dwhOn(T, geo, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, a + wt / 2, 0]);
    const m = new T.Mesh(geo, [mat("#4A5565"), infMat]); m.castShadow = true; grp.add(m);
    if(zr(-a) - eh > 0.02){
      const lo = new T.Shape(); lo.moveTo(-L / 2, eh); lo.lineTo(L / 2, eh); lo.lineTo(L / 2, zr(-a)); lo.lineTo(-L / 2, zr(-a)); lo.closePath();
      const g2 = new T.ExtrudeGeometry(lo, {depth:wt, bevelEnabled:false});
      _dwhOn(T, g2, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, -a + wt / 2, 0]);
      grp.add(new T.Mesh(g2, [mat("#4A5565"), infMat]));
    }
  } else if(sheetZ - eh > 0.02){
    // the strip between the wall top and the eave of the sheets, along both sides
    [-1, 1].forEach(k => {
      const st = new T.Shape(); st.moveTo(-L / 2, eh); st.lineTo(L / 2, eh); st.lineTo(L / 2, sheetZ); st.lineTo(-L / 2, sheetZ); st.closePath();
      const g2 = new T.ExtrudeGeometry(st, {depth:wt, bevelEnabled:false});
      _dwhOn(T, g2, [1, 0, 0], [0, 0, 1], [0, -1, 0], [0, k * a + wt / 2, 0]);
      grp.add(new T.Mesh(g2, [mat("#4A5565"), infMat]));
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
function dwHasRoof(d){ return ((d && d.rooms) || []).some(r => r && (r.rf || r.cl)); }

Object.assign(window, {DW_ROOF_TY, DW_ROOF_SH, DW_CEIL_TY, dwhRect, dwhGrow, dwhRoof, dwRoofQty, dwRoofHTML, dw3hWallMat, dw3hRoofs, dwhRoofZ, dwHasRoof});
