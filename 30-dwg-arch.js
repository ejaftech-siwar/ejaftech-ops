// Girêk — ELV Drawings (v293) · building
// ═══════════════════════════════════════════════════════════════════════════
//  THE BUILDING
//  A new building is drawn here from nothing; an existing one is traced over
//  its DXF, PDF or photo. Walls, doors, windows, rooms, dimensions, the
//  structural grid, columns, stairs, lifts, sanitary fixtures and furniture
//  live in the same drawing document as the ELV design, so a camera knows
//  which room it is in and a door can carry its access-control set.
//
//  Model (all on the drawing document):
//    walls  {id, a:[x,y], b:[x,y], ty, t (m), h (m), j:"c"|"l"|"r", dm}
//    opens  {id, w (wall id), at (world units from the wall's a to the
//            opening's centre), k:"door"|"win", st, wd, ht, sill (m),
//            hg:"a"|"b", sw:1|-1, tag, fr, acs (door set item id)}
//    rooms  {id, x, y (the tag, which is also the seed), nm, no, h (m), c}
//    dims   {id, a, b, o (world units), ty:"al"|"h"|"v", tx}
//    grids  {id, a, b, lb, bb:"ab"|"a"|"b"}
//    cols   {id, x, y, w, dp (m), sh:"r"|"c", a}
//    fx     {id, k, x, y, a, w, dp (m), fl, p:{…}}
//  Positions are world units (the drawing's own); sizes are metres, so a
//  0.90 m door stays 0.90 m whatever the drawing's units are.
//
//  Geometry: walls meet in clean mitred L, T and X joins — a wall that stops
//  inside another is carried to its axis — and doors and windows cut their
//  openings. A room is the smallest closed region around its tag, found from
//  the faces of the walls and the room separator lines, so its area follows
//  every wall that moves.
//
//  Everything is drawn from the world-space primitives of 27-drawings.js,
//  plus one more type for many short lines at once:
//    {t:"l", segs:[x1,y1,x2,y2, …], st, lw, dash}
//  Each primitive carries `L`, its AIA / US National CAD Standard layer
//  (A-WALL, A-DOOR, A-GLAZ, S-GRID …), which the DXF export uses as it is.
// ═══════════════════════════════════════════════════════════════════════════

// ── Catalogue ────────────────────────────────────────────────────────────────
// t: thickness (m). fill: how the cut is drawn. c3: colour in the 3D view.
// v328: fin is the wall's finish in 3D (53-dwg-halls.js draws it: block
// courses, cut stone, gypsum board joints, board-formed concrete, steel ribs,
// sandwich panel joints), so each type looks like its material and not only
// like a paler or darker white; note is shown in the wall's panel.
const DW_WALL = {
  ext:  {lb:"Exterior wall",  t:0.25, fill:"hatch", c3:"#D9CBB0", fin:"block", note:"Concrete block masonry, 400 × 200 mm blocks in running bond"},
  int:  {lb:"Interior wall",  t:0.20, fill:"hatch", c3:"#EEE9DF", fin:"blockp", note:"Block masonry, plastered and painted (faint courses show in 3D)"},
  // v328: natural stone masonry — limestone in courses, as built in the region
  stone:{lb:"Stone wall",     t:0.40, fill:"stone", c3:"#CDB78F", fin:"stone", note:"Natural stone masonry (limestone), cut stones in courses"},
  part: {lb:"Partition",      t:0.10, fill:"light", c3:"#F7F7F3", fin:"gyp", note:"Gypsum board on a steel stud frame, boards 1.2 m wide"},
  conc: {lb:"Concrete wall",  t:0.30, fill:"cross", c3:"#ABACA7", fin:"conc", note:"Cast-in-place concrete, board-formed, with form-tie holes"},
  // v326: halls, warehouses and hangars — single-skin profiled steel sheet on
  // girts, and insulated sandwich panels (PIR / PUR / mineral wool core)
  steel:{lb:"Steel cladding", t:0.06, fill:"steel", c3:"#A9B3BD", fin:"steel", note:"Profiled steel sheet (trapezoidal, ~35 mm) on steel girts"},
  sand: {lb:"Sandwich panel", t:0.10, fill:"sand",  c3:"#D7DDE0", fin:"sand", note:"Insulated sandwich panel, two steel skins and a PIR / mineral wool core, panels 1 m wide", ts:[50, 60, 80, 100, 120, 150, 200]},
  glass:{lb:"Glass wall",     t:0.10, fill:"glass", c3:"#A9D3F2", note:"Glazing in aluminium frames, mullions 1.2 m apart at most"},
  sep:  {lb:"Room separator", t:0,    fill:"none",  c3:""}};
const DW_WALL_ORDER = ["ext", "int", "stone", "part", "conc", "steel", "sand", "glass", "sep"];
const DW_DOOR_ST = {
  single:{lb:"Single swing",      w:0.9},
  double:{lb:"Double swing",      w:1.6},
  slide: {lb:"Sliding",           w:1.8},
  open:  {lb:"Opening — no door", w:1.0},
  roller:{lb:"Roller shutter",    w:3.0}};
const DW_WIN_ST = {
  fixed:   {lb:"Fixed",    w:1.2},
  casement:{lb:"Casement", w:1.2},
  slide:   {lb:"Sliding",  w:1.5},
  cable:   {lb:"Opening for cables, sealed", w:1.2}};      // v380: a cable transit between two rooms, closed with fire stop (143)
const DW_DOOR_W = [0.7, 0.8, 0.9, 1.0, 1.2, 1.5, 1.6, 1.8, 2.0, 2.4, 3.0];
const DW_WIN_W = [0.6, 0.9, 1.2, 1.5, 1.8, 2.4, 3.0];
const DW_FIRE = [["", "—"], ["30", "EI 30"], ["60", "EI 60"], ["90", "EI 90"], ["120", "EI 120"]];
// Objects drawn at their real size. Local axes: x across the width, y along
// the depth; +y is the back (the wall it stands against), −y the front.
// h3: height in the 3D view (m).
const DW_FX = {
  stair: {cat:"str",  lb:"Stair — straight",        w:1.20, dp:3.60, h3:3.0},
  stairU:{cat:"str",  lb:"Stair — U-turn",          w:2.60, dp:3.60, h3:3.0},
  lift:  {cat:"str",  lb:"Lift",                    w:2.00, dp:2.20, h3:3.0},
  ramp:  {cat:"str",  lb:"Ramp",                    w:1.50, dp:6.00, h3:0.5},
  // v345: openings through the floors and what hangs outside the wall
  shaft: {cat:"str",  lb:"Service shaft (pipes, ducts, cables)", w:1.20, dp:0.80, h3:0, hole:1},
  well:  {cat:"str",  lb:"Light well (open to the sky)", w:3.00, dp:3.00, h3:0, hole:1},
  void:  {cat:"str",  lb:"Opening in the floor",    w:2.00, dp:2.00, h3:0, hole:1},
  balcony:{cat:"str", lb:"Balcony",                 w:3.00, dp:1.40, h3:1.1},
  wc:    {cat:"san",  lb:"WC",                      w:0.40, dp:0.70, h3:0.42},
  basin: {cat:"san",  lb:"Washbasin",               w:0.55, dp:0.45, h3:0.85},
  urinal:{cat:"san",  lb:"Urinal",                  w:0.40, dp:0.35, h3:0.65},
  shower:{cat:"san",  lb:"Shower tray",             w:0.90, dp:0.90, h3:0.05},
  bath:  {cat:"san",  lb:"Bathtub",                 w:1.70, dp:0.75, h3:0.55},
  sink:  {cat:"san",  lb:"Kitchen sink",            w:0.80, dp:0.55, h3:0.90},
  desk:  {cat:"furn", lb:"Desk",                    w:1.40, dp:0.70, h3:0.75},
  chair: {cat:"furn", lb:"Chair",                   w:0.50, dp:0.50, h3:0.45},
  table: {cat:"furn", lb:"Table",                   w:1.60, dp:0.90, h3:0.75},
  rtable:{cat:"furn", lb:"Round table",             w:1.20, dp:1.20, h3:0.75},
  meet:  {cat:"furn", lb:"Meeting table, 8 seats",  w:2.80, dp:1.20, h3:0.75},
  sofa:  {cat:"furn", lb:"Sofa",                    w:2.00, dp:0.85, h3:0.80},
  bed:   {cat:"furn", lb:"Bed",                     w:1.60, dp:2.00, h3:0.50},
  cab:   {cat:"furn", lb:"Cabinet / wardrobe",      w:1.20, dp:0.60, h3:2.00},
  counter:{cat:"furn",lb:"Counter / reception desk",w:2.40, dp:0.70, h3:1.05}};
const DW_FX_CAT = {col:{lb:"Columns"}, str:{lb:"Stairs, lifts & shafts"}, san:{lb:"Sanitary"}, furn:{lb:"Furniture"}};
const DW_COL_SIZES = [[0.3, 0.3], [0.4, 0.4], [0.5, 0.5], [0.6, 0.6], [0.3, 0.6], [0.4, 0.8]];
const DW_ROOM_NAMES = ["Office", "Open office", "Meeting room", "Reception", "Lobby", "Corridor", "Server room", "Electrical room",
  "Control room", "Security room", "Store", "Kitchen", "WC", "Prayer room", "Stairs", "Lift lobby", "Plant room", "Parking"];
const DW_ROOM_COLS = ["#DCEBFA", "#DFF2E1", "#FFF1CC", "#FADDE8", "#E6E0F5", "#D6F1F4", "#FBE2DA", "#EAF3D9"];
// AIA / US National CAD Standard layers and their AutoCAD colours.
const DW_ALAY = {"A-WALL":7, "A-WALL-PATT":8, "A-GLAZ":4, "A-GLAZ-IDEN":4, "A-DOOR":2, "A-DOOR-IDEN":2, "A-AREA":8,
  "A-AREA-BNDY":8, "A-AREA-IDEN":7, "A-AREA-PATT":254, "A-ANNO-DIMS":3, "S-GRID":8, "S-GRID-IDEN":7, "S-COLS":7,
  "A-FLOR-STRS":6, "A-FLOR-EVTR":6, "A-FLOR-SHFT":6, "A-FLOR-BALC":7, "P-SANR-FIXT":5, "I-FURN":30};

// ── Small helpers ────────────────────────────────────────────────────────────
function dwHasArch(d){ return !!d && ["walls", "opens", "rooms", "dims", "grids", "cols", "fx"].some(k => Array.isArray(d[k]) && d[k].length); }
// The faces' distances from the drawn line [left, right], world units. "l":
// the line is the left face (the wall lies to its right); "r" the reverse.
function dwWallOff(w, u){
  const T = Math.max(0, Number(w && w.t) || 0) * u;
  return w && w.j === "l" ? [0, T] : w && w.j === "r" ? [T, 0] : [T / 2, T / 2];
}
function _dwaPt(rec, t, v){ const a = rec.w.a; return [a[0] + rec.dir[0] * t + rec.nrm[0] * v, a[1] + rec.dir[1] * t + rec.nrm[1] * v]; }
function _dwaTof(rec, p){ return (p[0] - rec.w.a[0]) * rec.dir[0] + (p[1] - rec.w.a[1]) * rec.dir[1]; }
function _dwaArea(p){ let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += (p[j] - p[i]) * (p[j + 1] + p[i + 1]); return a / 2; }
function _dwaInPoly(x, y, p){
  let inside = false;
  for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if(((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
  }
  return inside;
}
function _dwaPerim(p){ let s = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]); return s; }
function dwFmtM(v, n){ return (Math.round(v * Math.pow(10, n == null ? 2 : n)) / Math.pow(10, n == null ? 2 : n)).toFixed(n == null ? 2 : n); }
// Sutherland–Hodgman against one half-plane: keep where f(p) >= 0 (f linear).
function _dwaClipHalf(poly, f){
  const out = [], n = poly.length / 2;
  if(n < 3) return out;
  for(let i = 0; i < n; i++){
    const ax = poly[2 * i], ay = poly[2 * i + 1], j = (i + 1) % n, bx = poly[2 * j], by = poly[2 * j + 1];
    const fa = f(ax, ay), fb = f(bx, by);
    if(fa >= 0) out.push(ax, ay);
    if((fa >= 0) !== (fb >= 0)){ const k = fa / (fa - fb); out.push(ax + (bx - ax) * k, ay + (by - ay) * k); }
  }
  return out;
}
// A polygon cut to lo ≤ t ≤ hi along a wall's axis.
function _dwaSlab(poly, rec, lo, hi){
  let p = poly;
  if(isFinite(lo)) p = _dwaClipHalf(p, (x, y) => _dwaTof(rec, [x, y]) - lo);
  if(isFinite(hi)) p = _dwaClipHalf(p, (x, y) => hi - _dwaTof(rec, [x, y]));
  return p.length >= 6 && Math.abs(_dwaArea(p)) > rec.T * rec.T * 1e-6 ? p : null;
}
// Ear clipping: a simple polygon → triangles (for DXF solids).
function dwTriangulate(poly){
  const n = poly.length / 2, idx = [];
  if(n < 3) return [];
  const ccw = _dwaArea(poly) > 0;
  for(let i = 0; i < n; i++) idx.push(ccw ? i : n - 1 - i);
  const X = i => poly[2 * i], Y = i => poly[2 * i + 1], tris = [];
  const cross = (a, b, c) => (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a));
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while(idx.length > 3 && guard++ < 5000){
    let cut = false;
    for(let k = 0; k < idx.length; k++){
      const a = idx[(k + idx.length - 1) % idx.length], b = idx[k], c = idx[(k + 1) % idx.length];
      if(cross(a, b, c) <= 1e-12) continue;
      if(idx.some(q => q !== a && q !== b && q !== c && inTri(q, a, b, c))) continue;
      tris.push([X(a), Y(a), X(b), Y(b), X(c), Y(c)]);
      idx.splice(k, 1); cut = true; break;
    }
    if(!cut) break;
  }
  if(idx.length === 3) tris.push([X(idx[0]), Y(idx[0]), X(idx[1]), Y(idx[1]), X(idx[2]), Y(idx[2])]);
  return tris;
}
// Parallel hatch lines at `ang`°, `sp` apart, anchored to the world origin so
// neighbouring walls continue each other's pattern.
function dwHatchSegs(poly, ang, sp, out){
  if(!(sp > 0) || poly.length < 6) return out;
  const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), n = poly.length / 2;
  // rotate into a frame where the hatch lines run along x'
  const xr = [], yr = [];
  for(let i = 0; i < n; i++){ const x = poly[2 * i], y = poly[2 * i + 1]; xr.push(x * ca + y * sa); yr.push(-x * sa + y * ca); }
  let y0 = Infinity, y1 = -Infinity;
  yr.forEach(v => { if(v < y0) y0 = v; if(v > y1) y1 = v; });
  if((y1 - y0) / sp > 4000) return out;
  for(let k = Math.ceil(y0 / sp); k * sp <= y1; k++){
    const yy = k * sp, xs = [];
    for(let i = 0; i < n; i++){
      const j = (i + 1) % n, ya = yr[i], yb = yr[j];
      if((ya > yy) !== (yb > yy)) xs.push(xr[i] + (xr[j] - xr[i]) * (yy - ya) / (yb - ya));
    }
    xs.sort((p, q) => p - q);
    for(let i = 0; i + 1 < xs.length; i += 2){
      const p = xs[i], q = xs[i + 1];
      if(q - p < 1e-9) continue;
      out.push(p * ca - yy * sa, p * sa + yy * ca, q * ca - yy * sa, q * sa + yy * ca);
    }
  }
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
//  WALL GEOMETRY
// ════════════════════════════════════════════════════════════════════════════
// One model per state of the walls and openings, rebuilt only when they change.
// The model keeps references to the drawing's own wall and opening objects, so
// it is reused only for the very same arrays: an undo hands the editor a fresh
// copy, and a model of the old copy would write to objects no longer shown.
const _dwAM = {key:"", m:null, wa:null, oa:null};
function dwArchModel(d){
  const u = dwUpm(d) || 0, walls = (d && d.walls) || [], opens = (d && d.opens) || [];
  const key = u + "|" + JSON.stringify(walls) + "|" + JSON.stringify(opens);
  if(_dwAM.key === key && _dwAM.m && _dwAM.wa === walls && _dwAM.oa === opens) return _dwAM.m;
  const m = _dwaBuild(walls, opens, u);
  m.key = key;
  Object.assign(_dwAM, {key, m, wa:walls, oa:opens});
  return m;
}
function _dwaBuild(walls, opens, u){
  const tol = u > 0 ? u * 0.002 : 1e-6;
  const m = {u, tol, W:new Map(), recs:[], pieces:[], full:[], lines:[], lown:[], glines:[], glassC:[], seps:[], bnd:[], free:[], O:new Map(), nodes:[]};
  walls.forEach(w => {
    if(!w || !Array.isArray(w.a) || !Array.isArray(w.b)) return;
    const ax = Number(w.a[0]), ay = Number(w.a[1]), bx = Number(w.b[0]), by = Number(w.b[1]);
    if(![ax, ay, bx, by].every(isFinite)) return;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    if(!(len > tol)) return;
    const ty = DW_WALL[w.ty] ? w.ty : "int";
    if(ty === "sep" || !(u > 0) || !(Number(w.t) > 0)){ m.seps.push(ax, ay, bx, by); m.bnd.push([ax, ay, bx, by]); return; }
    const off = dwWallOff(w, u);
    const rec = {w, id:w.id, ty, len, dir:[dx / len, dy / len], nrm:[-dy / len, dx / len], L:off[0], R:off[1], T:off[0] + off[1],
      ta:0, tb:len, cuts:[], edges:[], block:[]};
    m.recs.push(rec); m.W.set(w.id, rec);
  });
  const recs = m.recs;
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol;
  const endsAt = (q, P) => near(P, q.w.a) || near(P, q.w.b);
  const isFree = (r, e) => { const P = e ? r.w.b : r.w.a; return !recs.some(q => q !== r && endsAt(q, P)); };
  // ── 1. ends that stop inside another wall join it ──
  const moves = [];
  recs.forEach(r => [0, 1].forEach(e => {
    const P = e ? r.w.b : r.w.a, free = isFree(r, e);
    // v347: partitions on both sides of a wall that end at one point of it also join
    // it: each kept the other from being "free", and the wall ran on through them
    const line = !free && recs.every(q => q === r || !endsAt(q, P) || Math.abs(r.dir[0] * q.dir[0] + r.dir[1] * q.dir[1]) > 0.985);
    let best = null;
    for(const h of recs){
      if(h === r || (!free && endsAt(h, P))) continue;
      if(Math.abs(r.dir[0] * h.dir[0] + r.dir[1] * h.dir[1]) > 0.985) continue;     // parallel walls do not join
      const vx = P[0] - h.w.a[0], vy = P[1] - h.w.a[1];
      const s = vx * h.nrm[0] + vy * h.nrm[1];
      if(s > h.L + tol || s < -h.R - tol) continue;                               // not within its thickness
      if(!free && !line && Math.abs(s) > tol) continue;
      const den = r.dir[0] * h.nrm[0] + r.dir[1] * h.nrm[1];
      if(Math.abs(den) < 1e-9) continue;
      const k = -s / den, ext = Math.max(r.T, h.T) + tol;
      if(Math.abs(k) > ext * 2) continue;
      const X = [P[0] + r.dir[0] * k, P[1] + r.dir[1] * k];
      const tx = (X[0] - h.w.a[0]) * h.dir[0] + (X[1] - h.w.a[1]) * h.dir[1];
      if(tx < -ext || tx > h.len + ext) continue;
      if(!best || Math.abs(s) < best.s) best = {h, X, tx, s:Math.abs(s)};
    }
    if(!best) return;
    const h = best.h, endTol = Math.max(h.L, h.R, r.T) + tol;
    if(best.tx > endTol && best.tx < h.len - endTol){ moves.push([r, e, best.X]); h.cuts.push(best.tx); return; }
    if(!free) return;
    // near the host's end: an L corner where the two axes cross
    const he = best.tx <= endTol ? 0 : 1;
    moves.push([r, e, best.X]);
    if(isFree(h, he)) moves.push([h, he, best.X]);
    else if(best.tx > tol && best.tx < h.len - tol) h.cuts.push(best.tx);
  }));
  moves.forEach(([r, e, X]) => { const t = _dwaTof(r, X); if(e) r.tb = Math.max(r.ta + tol, t); else r.ta = Math.min(r.tb - tol, t); });
  // ── 2. walls that cross mid-span ──
  for(let i = 0; i < recs.length; i++) for(let j = i + 1; j < recs.length; j++){
    const r = recs[i], q = recs[j];
    const cr = r.dir[0] * q.dir[1] - r.dir[1] * q.dir[0];
    if(Math.abs(cr) < 0.017) continue;
    const pa = _dwaPt(r, r.ta, 0), qa = _dwaPt(q, q.ta, 0);
    const wx = qa[0] - pa[0], wy = qa[1] - pa[1];
    const t = (wx * q.dir[1] - wy * q.dir[0]) / cr, s = (wx * r.dir[1] - wy * r.dir[0]) / cr;
    const tr = r.ta + t, tq = q.ta + s;
    const er = Math.max(q.L, q.R) + tol, eq = Math.max(r.L, r.R) + tol;
    if(tr > r.ta + er && tr < r.tb - er && tq > q.ta + eq && tq < q.tb - eq){ r.cuts.push(tr); q.cuts.push(tq); }
  }
  // ── 3. nodes and edges ──
  const grid = new Map(), cell = tol * 4, nodes = m.nodes;
  const nodeAt = (x, y) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++){
      const L = grid.get((gx + i) + "," + (gy + j));
      if(L) for(const n of L) if(Math.hypot(n.x - x, n.y - y) <= tol) return n;
    }
    const n = {x, y, inc:[], steps:[]};
    nodes.push(n);
    const k = gx + "," + gy;
    if(!grid.has(k)) grid.set(k, []);
    grid.get(k).push(n);
    return n;
  };
  recs.forEach(r => {
    const ts = [r.ta, r.tb].concat(r.cuts.filter(t => t > r.ta + tol && t < r.tb - tol)).sort((a, b) => a - b);
    const tt = ts.filter((t, i) => !i || t - ts[i - 1] > tol);
    for(let i = 0; i + 1 < tt.length; i++){
      const A = _dwaPt(r, tt[i], 0), B = _dwaPt(r, tt[i + 1], 0);
      const nA = nodeAt(A[0], A[1]), nB = nodeAt(B[0], B[1]);
      if(nA === nB) continue;
      const ed = {r, t0:tt[i], t1:tt[i + 1]};
      ed.ia = {ed, n:nA, d:r.dir, Lo:r.L, Ro:r.R};
      ed.ib = {ed, n:nB, d:[-r.dir[0], -r.dir[1]], Lo:r.R, Ro:r.L};
      nA.inc.push(ed.ia); nB.inc.push(ed.ib);
      r.edges.push(ed);
    }
  });
  // ── 4. corners at every node ──
  nodes.forEach(n => {
    const E = n.inc;
    if(!E.length) return;
    E.forEach(e => { e.ang = Math.atan2(e.d[1], e.d[0]); });
    E.sort((p, q) => p.ang - q.ang);
    if(E.length === 1){
      const e = E[0], nl = [-e.d[1], e.d[0]];
      e.lc = [n.x + nl[0] * e.Lo, n.y + nl[1] * e.Lo]; e.rc = [n.x - nl[0] * e.Ro, n.y - nl[1] * e.Ro]; e.free = true;
      return;
    }
    for(let i = 0; i < E.length; i++){
      const e = E[i], f = E[(i + 1) % E.length];
      const el = [-e.d[1], e.d[0]], fl = [-f.d[1], f.d[0]];
      const p1 = [n.x + el[0] * e.Lo, n.y + el[1] * e.Lo], p2 = [n.x - fl[0] * f.Ro, n.y - fl[1] * f.Ro];
      const cr = e.d[0] * f.d[1] - e.d[1] * f.d[0];
      let c = null;
      if(Math.abs(cr) > 1e-9){
        const s = ((p2[0] - p1[0]) * f.d[1] - (p2[1] - p1[1]) * f.d[0]) / cr;
        const X = [p1[0] + e.d[0] * s, p1[1] + e.d[1] * s];
        if(Math.hypot(X[0] - n.x, X[1] - n.y) <= 5 * Math.max(e.Lo, e.Ro, f.Lo, f.Ro, tol)) c = X;
      }
      if(c){ e.lc = c; f.rc = c; }
      else { e.lc = p1; f.rc = p2; if(Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) > tol) n.steps.push(p1[0], p1[1], p2[0], p2[1]); }
    }
  });
  // ── 5. openings: where they sit on their wall ──
  recs.forEach(r => {
    if(!r.edges.length) return;
    const e0 = r.edges[0], e1 = r.edges[r.edges.length - 1];
    r.cs = Math.max(_dwaTof(r, e0.ia.lc), _dwaTof(r, e0.ia.rc));
    r.ce = Math.min(_dwaTof(r, e1.ib.rc), _dwaTof(r, e1.ib.lc));
    r.face = {l:[_dwaTof(r, e0.ia.lc), _dwaTof(r, e1.ib.rc)], r:[_dwaTof(r, e0.ia.rc), _dwaTof(r, e1.ib.lc)]};
    // where other walls join along it, nothing can be cut
    for(let i = 0; i + 1 < r.edges.length; i++){
      const a = r.edges[i].ib, b = r.edges[i + 1].ia;
      const ts = [a.lc, a.rc, b.lc, b.rc].map(p => _dwaTof(r, p));
      r.block.push([Math.min(...ts), Math.max(...ts)]);
    }
  });
  opens.forEach(o => {
    const r = o && m.W.get(o.w);
    if(!r || !r.edges.length) return;
    const W = Math.max(0.05, Number(o.wd) || 0.9) * u, at = Number(o.at);
    const c = isFinite(at) ? at : (r.ta + r.tb) / 2;
    const s0 = c - W / 2, s1 = c + W / 2;
    let ok = s0 >= r.cs - tol && s1 <= r.ce + tol && !r.block.some(b => s1 > b[0] + tol && s0 < b[1] - tol);
    m.O.set(o.id, {o, r, s0:Math.max(s0, r.ta), s1:Math.min(s1, r.tb), at:c, W, ok});
  });
  // overlapping openings on one wall are flagged too
  recs.forEach(r => {
    const L = [...m.O.values()].filter(x => x.r === r).sort((a, b) => a.s0 - b.s0);
    for(let i = 1; i < L.length; i++) if(L[i].s0 < L[i - 1].s1 - tol){ L[i].ok = false; L[i - 1].ok = false; }
    r.slabs = L.map(x => [x.s0, x.s1]);
  });
  // ── 6. polygons, faces, jambs ──
  const cutSeg = (r, P, Q, out) => {
    const tp = _dwaTof(r, P), tq = _dwaTof(r, Q);
    let parts = [[Math.min(tp, tq), Math.max(tp, tq)]];
    r.slabs.forEach(([a, b]) => {
      const nx = [];
      parts.forEach(([p, q]) => { if(b <= p || a >= q){ nx.push([p, q]); return; } if(a > p) nx.push([p, a]); if(b < q) nx.push([b, q]); });
      parts = nx;
    });
    const k = (t) => (t - tp) / ((tq - tp) || 1);
    parts.forEach(([p, q]) => {
      if(q - p <= tol * 0.5) return;
      const kp = k(p), kq = k(q);
      out.push(P[0] + (Q[0] - P[0]) * kp, P[1] + (Q[1] - P[1]) * kp, P[0] + (Q[0] - P[0]) * kq, P[1] + (Q[1] - P[1]) * kq);
    });
  };
  recs.forEach(r => {
    const glass = r.ty === "glass", L = glass ? m.glines : m.lines, n0 = m.lines.length;
    r.edges.forEach(ed => {
      const A = ed.ia, B = ed.ib;
      const poly = [A.rc[0], A.rc[1], A.n.x, A.n.y, A.lc[0], A.lc[1], B.rc[0], B.rc[1], B.n.x, B.n.y, B.lc[0], B.lc[1]];
      m.full.push({r, poly});
      // solid pieces between the openings
      let lo = -Infinity;
      r.slabs.forEach(([a, b]) => { if(b < ed.t0 - tol || a > ed.t1 + tol){ return; } const p = _dwaSlab(poly, r, lo, a); if(p) m.pieces.push({r, poly:p}); lo = b; });
      const p = _dwaSlab(poly, r, lo, Infinity); if(p) m.pieces.push({r, poly:p});
      cutSeg(r, A.lc, B.rc, L); cutSeg(r, A.rc, B.lc, L);
      m.bnd.push([A.lc[0], A.lc[1], B.rc[0], B.rc[1]], [A.rc[0], A.rc[1], B.lc[0], B.lc[1]]);
      if(A.free){ L.push(A.rc[0], A.rc[1], A.lc[0], A.lc[1]); m.bnd.push([A.rc[0], A.rc[1], A.lc[0], A.lc[1]]); m.free.push({a:A.rc, b:A.lc, d:[-r.dir[0], -r.dir[1]], r}); }
      if(B.free){ L.push(B.rc[0], B.rc[1], B.lc[0], B.lc[1]); m.bnd.push([B.rc[0], B.rc[1], B.lc[0], B.lc[1]]); m.free.push({a:B.rc, b:B.lc, d:[r.dir[0], r.dir[1]], r}); }
      if(glass){
        const c = (r.L - r.R) / 2, t0 = Math.max(_dwaTof(r, A.lc), _dwaTof(r, A.rc)), t1 = Math.min(_dwaTof(r, B.rc), _dwaTof(r, B.lc));
        if(t1 > t0) cutSeg(r, _dwaPt(r, t0, c), _dwaPt(r, t1, c), m.glassC);
      }
    });
    r.slabs.forEach(([a, b]) => [a, b].forEach(t => { if(t > r.cs - tol && t < r.ce + tol){ const P = _dwaPt(r, t, r.L), Q = _dwaPt(r, t, -r.R); L.push(P[0], P[1], Q[0], Q[1]); } }));
    for(let k = n0; k < m.lines.length; k += 4) m.lown.push(r);
  });
  nodes.forEach(n => { for(let i = 0; i < n.steps.length; i += 4){ m.lines.push(n.steps[i], n.steps[i + 1], n.steps[i + 2], n.steps[i + 3]); m.lown.push(null); m.bnd.push(n.steps.slice(i, i + 4)); } });
  // the part of the wall above or below each opening (3D lintels and sills)
  m.O.forEach(oi => {
    oi.slice = [];
    oi.r.edges.forEach(ed => {
      const A = ed.ia, B = ed.ib;
      const poly = [A.rc[0], A.rc[1], A.n.x, A.n.y, A.lc[0], A.lc[1], B.rc[0], B.rc[1], B.n.x, B.n.y, B.lc[0], B.lc[1]];
      const p = _dwaSlab(poly, oi.r, oi.s0, oi.s1);
      if(p) oi.slice.push(p);
    });
  });
  return m;
}
// The wall under a point (inside its thickness), or the nearest within `tol`.
function dwWallAt(d, x, y, tol){
  const m = dwArchModel(d);
  let best = null, bd = Infinity;
  m.recs.forEach(r => {
    const vx = x - r.w.a[0], vy = y - r.w.a[1], t = vx * r.dir[0] + vy * r.dir[1], s = vx * r.nrm[0] + vy * r.nrm[1];
    if(t < r.ta - (tol || 0) || t > r.tb + (tol || 0)) return;
    const out = s > r.L ? s - r.L : s < -r.R ? -r.R - s : 0;
    if(out <= (tol || 0) && out < bd){ bd = out; best = {r, t, s}; }
  });
  return best;
}

// ════════════════════════════════════════════════════════════════════════════
//  ROOMS — the closed regions between the walls
// ════════════════════════════════════════════════════════════════════════════
// Planar faces of a set of segments: split where they cross, merge ends that
// meet, then walk every edge keeping the face on the left. Bounded faces come
// out anticlockwise (positive area); the outline of each separate group of
// walls comes out clockwise (negative).
function _dwaPlanar(segs, tol){
  const n = segs.length, cut = segs.map(() => [0, 1]);
  const bb = segs.map(s => [Math.min(s[0], s[2]) - tol, Math.min(s[1], s[3]) - tol, Math.max(s[0], s[2]) + tol, Math.max(s[1], s[3]) + tol]);
  for(let i = 0; i < n; i++){
    const [ax, ay, bx, by] = segs[i], rx = bx - ax, ry = by - ay, lr = Math.hypot(rx, ry);
    if(!(lr > 0)) continue;
    for(let j = i + 1; j < n; j++){
      if(bb[j][0] > bb[i][2] || bb[j][2] < bb[i][0] || bb[j][1] > bb[i][3] || bb[j][3] < bb[i][1]) continue;
      const [cx, cy, dx, dy] = segs[j], sx = dx - cx, sy = dy - cy, ls = Math.hypot(sx, sy);
      if(!(ls > 0)) continue;
      const den = rx * sy - ry * sx, qx = cx - ax, qy = cy - ay;
      if(Math.abs(den) < 1e-12 * lr * ls){
        if(Math.abs(qx * ry - qy * rx) / lr > tol) continue;
        [[cx, cy], [dx, dy]].forEach(p => { const t = ((p[0] - ax) * rx + (p[1] - ay) * ry) / (lr * lr); if(t > 0 && t < 1) cut[i].push(t); });
        [[ax, ay], [bx, by]].forEach(p => { const t = ((p[0] - cx) * sx + (p[1] - cy) * sy) / (ls * ls); if(t > 0 && t < 1) cut[j].push(t); });
        continue;
      }
      const t = (qx * sy - qy * sx) / den, s = (qx * ry - qy * rx) / den, et = tol / lr, es = tol / ls;
      if(t < -et || t > 1 + et || s < -es || s > 1 + es) continue;
      if(t > et && t < 1 - et) cut[i].push(t);
      if(s > es && s < 1 - es) cut[j].push(s);
    }
  }
  const V = [], grid = new Map(), cell = tol * 4;
  const vid = (x, y) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for(let a = -1; a <= 1; a++) for(let b = -1; b <= 1; b++){
      const L = grid.get((gx + a) + "," + (gy + b));
      if(L) for(const k of L) if(Math.hypot(V[k][0] - x, V[k][1] - y) <= tol) return k;
    }
    V.push([x, y]);
    const key = gx + "," + gy;
    if(!grid.has(key)) grid.set(key, []);
    grid.get(key).push(V.length - 1);
    return V.length - 1;
  };
  const adj = [], seen = new Set();
  for(let i = 0; i < n; i++){
    const [ax, ay, bx, by] = segs[i], ts = cut[i].sort((p, q) => p - q);
    let prev = vid(ax, ay);
    for(let k = 1; k < ts.length; k++){
      const v = vid(ax + (bx - ax) * ts[k], ay + (by - ay) * ts[k]);
      if(v !== prev){
        const key = prev < v ? prev + "_" + v : v + "_" + prev;
        if(!seen.has(key)){ seen.add(key); (adj[prev] = adj[prev] || []).push(v); (adj[v] = adj[v] || []).push(prev); }
      }
      prev = v;
    }
  }
  const pos = [];
  adj.forEach((L, u) => {
    if(!L) return;
    L.sort((a, b) => Math.atan2(V[a][1] - V[u][1], V[a][0] - V[u][0]) - Math.atan2(V[b][1] - V[u][1], V[b][0] - V[u][0]));
    pos[u] = new Map(L.map((v, i) => [v, i]));
  });
  // components (a separate group of walls)
  const comp = V.map((_, i) => i);
  const find = x => { while(comp[x] !== x){ comp[x] = comp[comp[x]]; x = comp[x]; } return x; };
  adj.forEach((L, u) => { if(L) L.forEach(v => { const a = find(u), b = find(v); if(a !== b) comp[a] = b; }); });
  const used = new Set(), faces = [];
  adj.forEach((L, u0) => {
    if(!L) return;
    L.forEach(v0 => {
      if(used.has(u0 + ">" + v0)) return;
      const cyc = [];
      let u = u0, v = v0, guard = 0;
      while(guard++ < 100000){
        used.add(u + ">" + v);
        cyc.push(u);
        const Lv = adj[v], k = pos[v].get(u), w = Lv[(k - 1 + Lv.length) % Lv.length];
        u = v; v = w;
        if(u === u0 && v === v0) break;
      }
      const poly = [];
      cyc.forEach(i => poly.push(V[i][0], V[i][1]));
      faces.push({cyc, poly, area:_dwaArea(poly), comp:find(cyc[0])});
    });
  });
  return {V, faces};
}
// Bounded faces (smallest first) with the islands inside each as holes.
function dwArchFaces(d){
  const m = dwArchModel(d);
  if(m._faces) return m._faces;
  const P = _dwaPlanar(m.bnd, m.tol), min = m.tol * m.tol * 50;
  const pos = P.faces.filter(f => f.area > min).sort((a, b) => a.area - b.area);
  pos.forEach(f => { f.holes = []; });
  m._outs = P.faces.filter(f => f.area < -min).map(f => f.poly);      // v375: round each separate group of walls
  P.faces.filter(f => f.area < -min).forEach(h => {
    const x = h.poly[0], y = h.poly[1];
    const host = pos.find(f => f.comp !== h.comp && _dwaInPoly(x, y, f.poly));
    if(host) host.holes.push(h);
  });
  m._faces = pos;
  return pos;
}
// The region around a point: {face, wall} — wall: the point is inside a wall.
function dwRegionAt(d, x, y){
  const m = dwArchModel(d);
  if(m.full.some(p => _dwaInPoly(x, y, p.poly))) return {wall:true, face:null};
  const F = dwArchFaces(d).find(f => _dwaInPoly(x, y, f.poly) && !f.holes.some(h => _dwaInPoly(x, y, h.poly)));
  return {wall:false, face:F || null};
}
// Every room with its area, perimeter and outline; cached with the model.
function dwRoomInfo(d){
  const m = dwArchModel(d), rooms = (d && d.rooms) || [];
  const key = JSON.stringify(rooms.map(r => [r.id, r.x, r.y]));
  if(m._rk === key && m._ri && m._ra === rooms) return m._ri;
  const u = m.u || 1, out = new Map(), taken = new Map();
  rooms.forEach(r => {
    const R = dwRegionAt(d, Number(r.x) || 0, Number(r.y) || 0), f = R.face;
    const info = {r, face:f, wall:R.wall, dup:false, area:0, perim:0, poly:null, holes:[]};
    if(f){
      if(taken.has(f)) info.dup = true;
      else taken.set(f, r.id);
      info.poly = f.poly; info.holes = f.holes.map(h => h.poly);
      info.area = (f.area - f.holes.reduce((s, h) => s + Math.abs(h.area), 0)) / (u * u);
      info.perim = _dwaPerim(f.poly) / u;
    }
    out.set(r.id, info);
  });
  m._rk = key; m._ri = out; m._ra = rooms;
  return out;
}
// The room a point is in (for devices): the room whose region holds it.
function dwRoomOfPt(d, x, y){
  if(!(d && d.rooms && d.rooms.length)) return null;
  const R = dwRegionAt(d, x, y);
  if(!R.face) return null;
  for(const [, info] of dwRoomInfo(d)) if(info.face === R.face && !info.dup) return info.r;
  return null;
}
// v347: the room of a device. One drawn on the wall that carries it is in the room it
// looks into (a camera), else in the room on its side of the wall: the schedules left
// it without a room.
function dwRoomOfItem(it, d){
  const c = dwItemCenter(it, d), r0 = dwRoomOfPt(d, c[0], c[1]);
  if(r0 || !(d && d.rooms && d.rooms.length) || (it.p && it.p.pole)) return r0;
  const h = dwWallAt(d, c[0], c[1], 0); if(!h) return null;
  const r = h.r, u = dwUpm(d) || 1, K = dwKind(it.k) || {}, a = (Number(it.a) || 0) * Math.PI / 180;
  const side = v => { const p = _dwaPt(r, h.t, v > 0 ? r.L + 0.1 * u : -r.R - 0.1 * u); return dwRoomOfPt(d, p[0], p[1]); };
  const look = Math.cos(a) * r.nrm[0] + Math.sin(a) * r.nrm[1];
  if(K.cam && K.cam !== "ptz" && Math.abs(look) > 0.05) return side(look);
  const near = h.s >= (r.L - r.R) / 2 ? 1 : -1;
  return side(near) || side(-near);
}
function dwRoomLabel(r){ return r ? [r.no, r.nm].filter(Boolean).join(" ") : ""; }

// ── Line of sight ────────────────────────────────────────────────────────────
// A camera does not see through walls: each coverage band is cut where the
// first wall stops the view, ray by ray (every degree, and either side of
// every wall corner in view, so the shadows have sharp edges). Doors and
// windows are openings, glass walls are seen through, and the wall a camera
// is mounted in does not hide it. Bands: [[outer, inner], …] world units.
function dwSightBands(d, c, a0, sweep, full, radii){
  const m = dwArchModel(d);
  if(!m.lines.length || !radii.length) return null;
  const R = Math.max(...radii.map(r => r[0]));
  if(!(R > 0)) return null;
  const key = [dwRound(c[0], 4), dwRound(c[1], 4), dwRound(a0, 4), dwRound(sweep, 4), full ? 1 : 0, radii.map(r => dwRound(r[0], 4) + ":" + dwRound(r[1], 4)).join(";")].join(",");
  m._sight = m._sight || new Map();
  if(m._sight.has(key)) return m._sight.get(key);
  if(m._sight.size > 400) m._sight.clear();
  const inside = new Set();
  m.full.forEach(p => { if(_dwaInPoly(c[0], c[1], p.poly)) inside.add(p.r); });
  const cand = [], L = m.lines;
  for(let i = 0; i < L.length; i += 4){
    const own = m.lown[i >> 2];
    if(own && inside.has(own)) continue;
    if(Math.max(L[i], L[i + 2]) < c[0] - R || Math.min(L[i], L[i + 2]) > c[0] + R || Math.max(L[i + 1], L[i + 3]) < c[1] - R || Math.min(L[i + 1], L[i + 3]) > c[1] + R) continue;
    cand.push(L[i] - c[0], L[i + 1] - c[1], L[i + 2] - c[0], L[i + 3] - c[1]);
  }
  if(!cand.length){ m._sight.set(key, null); return null; }
  const A0 = full ? 0 : a0, SW = full ? 360 : sweep, angs = [], n = Math.max(8, Math.ceil(SW));
  for(let i = 0; i <= n; i++) angs.push(A0 + SW * i / n);
  for(let i = 0; i < cand.length; i += 2){
    const t = ((Math.atan2(cand[i + 1], cand[i]) * 180 / Math.PI - A0) % 360 + 360) % 360;
    if(t > 0.06 && t < SW - 0.06) angs.push(A0 + t - 0.05, A0 + t + 0.05);
  }
  angs.sort((p, q) => p - q);
  const eps = (m.u || 1) * 0.02;
  const dist = angs.map(a => {
    const r = a * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r);
    let best = R;
    for(let i = 0; i < cand.length; i += 4){
      const ax = cand[i], ay = cand[i + 1], ex = cand[i + 2] - ax, ey = cand[i + 3] - ay, den = dx * ey - dy * ex;
      if(Math.abs(den) < 1e-12) continue;
      const t = (ax * ey - ay * ex) / den, s = (ax * dy - ay * dx) / den;
      if(t > eps && t < best && s >= -1e-9 && s <= 1 + 1e-9) best = t;
    }
    return best;
  });
  if(!dist.some(v => v < R - eps)){ m._sight.set(key, null); return null; }
  const out = radii.map(([outer, inner]) => {
    const o = [], ii = [];
    angs.forEach((a, k) => {
      const r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), ro = Math.min(outer, dist[k]), ri = Math.min(inner, dist[k]);
      o.push(c[0] + ro * cs, c[1] + ro * sn); ii.push(c[0] + ri * cs, c[1] + ri * sn);
    });
    const back = [];
    for(let i = ii.length - 2; i >= 0; i -= 2) back.push(ii[i], ii[i + 1]);
    if(full){ o.length -= 2; back.length -= 2; return inner > 0 ? [o, back] : [o]; }
    return inner > 0 ? [o.concat(back)] : [[c[0], c[1]].concat(o)];
  });
  m._sight.set(key, out);
  return out;
}
// What is drawn on a sheet that has no background: everything plus a margin,
// at least 20 × 14 m, in 5 m steps (so symbols do not creep while drawing).
// raw: what is drawn and no more (v384)
function dwContentExt(d, raw){
  const b = {minX:Infinity, minY:Infinity, maxX:-Infinity, maxY:-Infinity};
  const add = (x, y) => { if(!isFinite(x) || !isFinite(y)) return; if(x < b.minX) b.minX = x; if(x > b.maxX) b.maxX = x; if(y < b.minY) b.minY = y; if(y > b.maxY) b.maxY = y; };
  (d.items || []).forEach(it => { add(Number(it.x), Number(it.y)); if(typeof dwItemReach === "function") dwItemReach(it, dwUpm(d) || 1, add); });
  (d.cables || []).concat(d.zones || []).forEach(c => { const p = c.pts || []; for(let i = 0; i < p.length; i += 2) add(p[i], p[i + 1]); });
  (d.notes || []).forEach(n => add(Number(n.x), Number(n.y)));
  dwArchPts(d, add);
  if(!isFinite(b.minX)) return null;
  // v376: the section of a trench is a picture so many mm wide on the paper (n.bx): with a fitted scale about as large as that scale makes it
  const TN = (d.notes || []).filter(n => n.tn && n.bx); if(TN.length && dwUpm(d)){ const u = dwUpm(d), N = Number(d.scale) || 0, A = dwSheetArea(d.paper || "A1"), W = N > 0 ? u * N / 1000 : Math.max(Math.max(b.maxX - b.minX + 6 * u, 20 * u) / Math.max(10, A.w), Math.max(b.maxY - b.minY + 6 * u, 14 * u) / Math.max(10, A.h)) * 1.1; TN.forEach(n => { add(Number(n.x) + n.bx[0] * W, Number(n.y) + n.bx[1] * W); add(Number(n.x) + n.bx[2] * W, Number(n.y) + n.bx[3] * W); }); }
  if(raw) return b;
  const u = dwUpm(d) || 1, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  const w = Math.max(b.maxX - b.minX + 6 * u, 20 * u), h = Math.max(b.maxY - b.minY + 6 * u, 14 * u), st = 5 * u;
  const sn = v => Math.floor(v / st) * st, sx = v => Math.ceil(v / st) * st;
  return {minX:sn(cx - w / 2), minY:sn(cy - h / 2), maxX:sx(cx + w / 2), maxY:sx(cy + h / 2)};
}

// ════════════════════════════════════════════════════════════════════════════
//  DRAWING THE BUILDING
// ════════════════════════════════════════════════════════════════════════════
// Black, or grey when the building is only the background to the ELV design.
function dwArchInk(d){
  return d && d.archTone === "half"
    ? {ink:"#8E99A8", hatch:"#BAC3CD", fill:"#E3E7EC", light:"#EEF1F4", glass:"#7FA9C9", gfill:"#EEF6FC", door:"#8E99A8", arc:"#B6BFCA", steel:"#9AA5B1", sand:"#F7EFCF", stone:"#F3ECDF",
       fix:"#A3ACB8", furn:"#B3BBC6", col:"#B8C1CC", dim:"#8E99A8", grid:"#A3ACB8", txt:"#6E7A8A", sub:"#8E99A8"}
    : {ink:"#1A1A2E", hatch:"#5F6E82", fill:"#9AA5B1", light:"#D8DDE3", glass:"#2B6CB0", gfill:"#DDEFFA", door:"#1A1A2E", arc:"#5F6E82", steel:"#3E4A59", sand:"#F4E7B0", stone:"#E6D8BC",
       fix:"#3E4A59", furn:"#5F6E82", col:"#3E4A59", dim:"#1A1A2E", grid:"#5F6E82", txt:"#1A1A2E", sub:"#5F6E82"};
}
// Dimension values: millimetres by default (ISO 129 for building drawings).
function dwDimTxt(m, d){
  const U = (d && d.dimU) || "mm";
  if(U === "m") return dwFmtM(m, 2);
  if(U === "cm") return String(Math.round(m * 1000) / 10);
  return String(Math.round(m * 1000));
}
function _dwaEm(s){ return typeof dwTextEm === "function" ? dwTextEm(s, false) : String(s).length * 0.56; }
// A dimension: a and b are measured; the dimension line is `o` from a along
// the left normal of the measuring direction (h: x, v: y, al: a → b).
function dwDimPrims(a, b, o, ty, d, out, opt){
  const op = opt || {}, C = op.C || dwArchInk(d), u = dwUpm(d) || 1, wpm = dwWpm(d), L = "A-ANNO-DIMS";
  if(!a || !b) return out;
  let mx, my;
  if(ty === "h"){ mx = 1; my = 0; }
  else if(ty === "v"){ mx = 0; my = 1; }
  else { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if(!(l > 0)) return out; mx = dx / l; my = dy / l; }
  const nx = -my, ny = mx, len = (b[0] - a[0]) * mx + (b[1] - a[1]) * my;
  if(Math.abs(len) < u * 0.0005) return out;
  const p1 = [a[0] + nx * o, a[1] + ny * o], p2 = [p1[0] + mx * len, p1[1] + my * len];
  const segs = [], gap = 1.2 * wpm, over = 1.8 * wpm;
  const ext = (X, P) => { const vx = P[0] - X[0], vy = P[1] - X[1], l = Math.hypot(vx, vy); if(l <= gap) return; segs.push(X[0] + vx / l * gap, X[1] + vy / l * gap, P[0] + vx / l * over, P[1] + vy / l * over); };
  ext(a, p1); ext([b[0], b[1]], p2);
  const sg = len < 0 ? -1 : 1, ov = 1.5 * wpm;
  segs.push(p1[0] - mx * sg * ov, p1[1] - my * sg * ov, p2[0] + mx * sg * ov, p2[1] + my * sg * ov);
  out.push({t:"l", segs, st:C.dim, lw:0.18, L});
  // architectural ticks, 45° to the line
  const tk = 1.4 * wpm, tx = (mx - my) * Math.SQRT1_2, ty2 = (mx + my) * Math.SQRT1_2;
  out.push({t:"l", segs:[p1[0] - tx * tk, p1[1] - ty2 * tk, p1[0] + tx * tk, p1[1] + ty2 * tk, p2[0] - tx * tk, p2[1] - ty2 * tk, p2[0] + tx * tk, p2[1] + ty2 * tk], st:C.dim, lw:0.35, L});
  // the value, above the line, readable from the bottom or the right (ISO 129)
  const s = String(op.tx || dwDimTxt(Math.abs(len) / u, d)), h = dwTxtH(d) * 0.95;
  let ang = Math.atan2(my, mx) * 180 / Math.PI;
  if(ang <= -90.01) ang += 180; if(ang > 90.01) ang -= 180;
  const ar = ang * Math.PI / 180, dx = Math.cos(ar), dy = Math.sin(ar), upx = -dy, upy = dx;
  const tw = _dwaEm(s) * h;
  let cx = (p1[0] + p2[0]) / 2, cy = (p1[1] + p2[1]) / 2;
  if(tw + 2 * tk > Math.abs(len)){
    const side = ((p2[0] - p1[0]) * dx + (p2[1] - p1[1]) * dy) >= 0 ? 1 : -1, e = side > 0 ? p2 : p1;
    cx = e[0] + dx * side * (tw / 2 + 2.4 * wpm); cy = e[1] + dy * side * (tw / 2 + 2.4 * wpm);
  }
  out.push({t:"x", s, x:cx + upx * 0.7 * wpm, y:cy + upy * 0.7 * wpm, h, r:dwRound(ang, 3), al:"c", va:"b", co:C.dim, b:false, halo:true, L, lb:{p:0}});
  return out;
}
// The dimension chain along a wall's face: ends, then every opening edge,
// with the overall length further out.
function _dwaChainPrims(r, m, d, out, C){
  const side = Number(r.w.dm) > 0 ? 1 : -1, wpm = dwWpm(d), F = r.face && (side > 0 ? r.face.l : r.face.r);
  if(!F) return;
  const t0 = Math.min(F[0], F[1]), t1 = Math.max(F[0], F[1]), vf = side > 0 ? r.L : -r.R, ts = [t0];
  r.slabs.forEach(([a, b]) => { if(a > t0 + m.tol && a < t1 - m.tol) ts.push(a); if(b > t0 + m.tol && b < t1 - m.tol) ts.push(b); });
  ts.push(t1); ts.sort((x, y) => x - y);
  const P = t => _dwaPt(r, t, vf), o1 = side * 8 * wpm, o2 = side * 15 * wpm;
  if(ts.length > 2){
    for(let i = 0; i + 1 < ts.length; i++) dwDimPrims(P(ts[i]), P(ts[i + 1]), o1, "al", d, out, {C});
    dwDimPrims(P(t0), P(t1), o2, "al", d, out, {C});
  } else dwDimPrims(P(t0), P(t1), o1, "al", d, out, {C});
}
// A door or a window in its opening.
function _dwaOpenPrims(oi, d, out, C, tags){
  const o = oi.o, r = oi.r, u = dwUpm(d) || 1, wpm = dwWpm(d);
  const P = (t, v) => _dwaPt(r, t, v), s0 = oi.s0, s1 = oi.s1, W = s1 - s0;
  if(!(W > 0)) return;
  const Lf = r.L, Rf = -r.R, cv = (r.L - r.R) / 2, win = o.k === "win";
  const L = win ? "A-GLAZ" : "A-DOOR", ink = !oi.ok ? "#E53935" : win ? C.glass : C.door;
  if(win){
    const fr = [...P(s0, Lf), ...P(s1, Lf), ...P(s0, Rf), ...P(s1, Rf)], gl = [];
    if(o.st === "slide"){
      const dv = Math.min(0.03 * u, r.T / 5);
      gl.push(...P(s0, cv + dv), ...P(s0 + W * 0.55, cv + dv), ...P(s1 - W * 0.55, cv - dv), ...P(s1, cv - dv));
    } else {
      gl.push(...P(s0, cv), ...P(s1, cv));
      if(o.st === "casement") fr.push(...P((s0 + s1) / 2, Lf), ...P((s0 + s1) / 2, Rf));
      if(o.st === "cable"){ const n = Math.max(2, Math.round(W / (0.15 * u))); for(let k = 0; k < n; k++) gl.push(...P(s0 + W * k / n, Rf), ...P(s0 + W * (k + 1) / n, Lf)); }      // v380
    }
    out.push({t:"l", segs:fr, st:ink, lw:0.25, L});
    out.push({t:"l", segs:gl, st:ink, lw:0.18, L});
  } else {
    const st = DW_DOOR_ST[o.st] ? o.st : "single", sw = Number(o.sw) === -1 ? -1 : 1, vf = sw > 0 ? Lf : Rf, lt = 0.04 * u;
    const leaf = (th, k, len) => {
      const pA = P(th, vf);
      out.push({t:"p", pts:[...pA, ...P(th + k * lt, vf), ...P(th + k * lt, vf + sw * len), ...P(th, vf + sw * len)], z:true, st:ink, fi:"#FFFFFF", lw:0.25, L});
      const a0 = Math.atan2(r.nrm[1] * sw, r.nrm[0] * sw) * 180 / Math.PI, a1 = Math.atan2(r.dir[1] * k, r.dir[0] * k) * 180 / Math.PI;
      let sweep = a1 - a0;
      while(sweep > 180) sweep -= 360; while(sweep < -180) sweep += 360;
      out.push({t:"p", pts:dwArcPts(pA[0], pA[1], len, a0, sweep, 16), z:false, st:!oi.ok ? ink : C.arc, lw:0.13, L});
    };
    if(st === "single"){ const hb = o.hg === "b"; leaf(hb ? s1 : s0, hb ? -1 : 1, W); }
    else if(st === "double"){ leaf(s0, 1, W / 2); leaf(s1, -1, W / 2); }
    else if(st === "slide"){
      const dv = Math.min(0.03 * u, r.T / 4), pw = W * 0.55;
      [[s0, s0 + pw, cv + dv], [s1 - pw, s1, cv - dv]].forEach(([ta, tb, v]) =>
        out.push({t:"p", pts:[...P(ta, v - lt / 2), ...P(tb, v - lt / 2), ...P(tb, v + lt / 2), ...P(ta, v + lt / 2)], z:true, st:ink, fi:"#FFFFFF", lw:0.25, L}));
    } else if(st === "open"){
      out.push({t:"l", segs:[...P(s0, Lf), ...P(s1, Lf), ...P(s0, Rf), ...P(s1, Rf)], st:ink, lw:0.13, dash:[1.5, 1], L});
    } else if(st === "roller"){
      out.push({t:"l", segs:[...P(s0, cv), ...P(s1, cv)], st:ink, lw:0.25, dash:[2, 1], L});
    }
  }
  if(tags && o.tag){
    const tb = Number(tags) > 1 ? Number(tags) : 1, side = Number(o.sw) === -1 ? 1 : -1, g = (2.6 + 0.8 * (tb - 1)) * wpm * (d.symS ? (Number(d.txt) || 2.2) / (d.symS[1] || 2.2) : 1);
    // v350: on a sheet of a small scale a mark is no larger than suits its opening, and never longer than its wall
    const h0 = dwTxtH(d) * 0.8 * tb, h = Math.min(h0, Math.min(2.2 * W, r.len || Infinity) / Math.max(1, _dwaEm(o.tag))), q = g * h / h0;
    const v = side > 0 ? Lf + q : Rf - q, p = P((s0 + s1) / 2, v);
    out.push({t:"x", s:o.tag, x:p[0], y:p[1], h, r:0, al:"c", va:"m", co:ink, b:true, halo:true, L:win ? "A-GLAZ-IDEN" : "A-DOOR-IDEN", lb:{p:win ? 4 : 3}});
  }
}
function _dwaColPrims(c, d, out, C){
  const u = dwUpm(d) || 1, x = Number(c.x) || 0, y = Number(c.y) || 0, w = Number(c.w) || 0.4;
  if(c.sh === "c"){ out.push({t:"c", x, y, r:w * u / 2, st:C.ink, fi:C.col, lw:0.35, L:"S-COLS", solid:true}); return; }
  const hw = w * u / 2, hd = (Number(c.dp) || w) * u / 2, a = (Number(c.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const pts = [];
  [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(([px, py]) => pts.push(x + px * ca - py * sa, y + px * sa + py * ca));
  out.push({t:"p", pts, z:true, st:C.ink, fi:C.col, lw:0.35, L:"S-COLS", solid:true});
}
// Stairs, lifts, sanitary fixtures and furniture, at their real size.
function dwFxLayer(k){ const K = DW_FX[k] || {}; return K.cat === "str" ? (k === "lift" ? "A-FLOR-EVTR" : K.hole ? "A-FLOR-SHFT" : k === "balcony" ? "A-FLOR-BALC" : "A-FLOR-STRS") : K.cat === "san" ? "P-SANR-FIXT" : "I-FURN"; }
function _dwaFxPrims(f, d, out, C){
  const K = DW_FX[f.k]; if(!K) return;
  const u = dwUpm(d) || 1, w = Number(f.w) > 0 ? Number(f.w) : K.w, dp = Number(f.dp) > 0 ? Number(f.dp) : K.dp, hw = w / 2, hd = dp / 2;
  const a = (Number(f.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), fl = f.fl ? -1 : 1, fx = Number(f.x) || 0, fy = Number(f.y) || 0;
  const X = (lx, ly) => [fx + (lx * fl * ca - ly * sa) * u, fy + (lx * fl * sa + ly * ca) * u];
  const L = dwFxLayer(f.k), col = K.cat === "furn" ? C.furn : K.cat === "san" ? C.fix : C.ink, lw = K.cat === "furn" ? 0.13 : 0.18;
  const segs = [], p = f.p || {};
  const line = (x1, y1, x2, y2) => { const A = X(x1, y1), B = X(x2, y2); segs.push(A[0], A[1], B[0], B[1]); };
  const poly = (pts, z, fi, lw2) => { const o = []; for(let i = 0; i < pts.length; i += 2){ const q = X(pts[i], pts[i + 1]); o.push(q[0], q[1]); } out.push({t:"p", pts:o, z:!!z, st:col, fi:fi || null, lw:lw2 || lw, L}); };
  const rect = (x0, y0, x1, y1, fi, lw2) => poly([x0, y0, x1, y0, x1, y1, x0, y1], true, fi, lw2);
  const ell = (cx, cy, rx, ry, fi, a0, a1) => { const pts = [], n = 28, s = a0 == null ? 0 : a0, e = a1 == null ? 360 : a1; for(let i = 0; i <= n; i++){ const t = (s + (e - s) * i / n) * Math.PI / 180; pts.push(cx + rx * Math.cos(t), cy + ry * Math.sin(t)); } if(a0 == null) pts.length -= 2; poly(pts, a0 == null, fi); };
  const dot = (cx, cy, rr) => { const q = X(cx, cy); out.push({t:"c", x:q[0], y:q[1], r:rr * u, st:col, fi:null, lw:0.13, L}); };
  const text = (s, lx, ly, h) => { const q = X(lx, ly); out.push({t:"x", s, x:q[0], y:q[1], h:Math.min(h * u, dwTxtH(d) * 1.1), r:0, al:"c", va:"m", co:col, b:true, L}); };
  const arrow = (x0, y0, x1, y1) => { line(x0, y0, x1, y1); const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, k = Math.min(0.25, l / 4); line(x1, y1, x1 - ux * k - uy * k * 0.5, y1 - uy * k + ux * k * 0.5); line(x1, y1, x1 - ux * k + uy * k * 0.5, y1 - uy * k - ux * k * 0.5); };
  const W = "#FFFFFF";
  switch(f.k){
    case "stair": {
      rect(-hw, -hd, hw, hd, W, 0.25);
      const n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) : dp / 0.28));
      for(let i = 1; i < n; i++){ const y = -hd + dp * i / n; line(-hw, y, hw, y); }
      if(p.dn) arrow(0, hd - 0.15, 0, -hd + 0.3); else arrow(0, -hd + 0.25, 0, hd - 0.15);
      text(p.dn ? "DN" : "UP", hw * 0.55, p.dn ? hd - 0.3 : -hd + 0.3, 0.2);
      break;
    }
    case "stairU": {
      rect(-hw, -hd, hw, hd, W, 0.25);
      const fw = Math.max(0.6, (w - 0.1) / 2), ld = Math.min(fw, dp * 0.45), run = dp - ld;
      const n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) / 2 : run / 0.28));
      line(-hw, hd - ld, hw, hd - ld);
      line(-hw + fw, -hd, -hw + fw, hd - ld); line(hw - fw, -hd, hw - fw, hd - ld);
      for(let i = 1; i < n; i++){ const y = -hd + run * i / n; line(-hw, y, -hw + fw, y); line(hw - fw, y, hw, y); }
      const xl = -hw + fw / 2, xr = hw - fw / 2, yt = hd - ld / 2;
      line(xl, -hd + 0.25, xl, yt); line(xl, yt, xr, yt); arrow(xr, yt, xr, -hd + 0.35);
      text(p.dn ? "DN" : "UP", xl, -hd + 0.12, 0.2);
      break;
    }
    case "lift": {
      rect(-hw, -hd, hw, hd, W, 0.25);
      const x0 = -hw + 0.1, x1 = hw - 0.1, y0 = -hd + 0.15, y1 = hd - 0.1;
      rect(x0, y0, x1, y1, null, 0.18);
      line(x0, y0, x1, y1); line(x0, y1, x1, y0);
      const dw = Math.min(0.9, w * 0.5) / 2;
      rect(-dw, -hd - 0.03, dw, -hd + 0.05, W, 0.25);
      break;
    }
    case "ramp": {
      rect(-hw, -hd, hw, hd, W, 0.25);
      arrow(0, -hd + 0.3, 0, hd - 0.2);
      const rise = Number(p.rise) > 0 ? Number(p.rise) : 0.5;
      text((p.dn ? "DN 1:" : "RAMP 1:") + Math.max(1, Math.round(dp / rise)), hw * 0.5, -hd + 0.4, 0.2);
      break;
    }
    // v345: an opening through the floor: its edge and the crossed lines of an
    // empty space (dashed where a floor or a roof closes it above)
    case "shaft": case "void": case "well": {
      rect(-hw, -hd, hw, hd, f.k === "well" ? "#EEF6FC" : W, 0.25);
      const o1 = X(-hw, -hd), o2 = X(hw, hd), o3 = X(-hw, hd), o4 = X(hw, -hd);
      out.push({t:"l", segs:[...o1, ...o2, ...o3, ...o4], st:col, lw:0.13, dash:f.k === "well" ? null : [2, 1.2], L});
      if(f.k === "well" && w >= 1.6 && dp >= 1.6) text("OPEN TO SKY", 0, Math.min(-0.35, -hd * 0.45), 0.2);
      if(f.k === "void" && w >= 1.6 && dp >= 1.6) text("OPEN TO BELOW", 0, 0, 0.2);
      break;
    }
    // a balcony: its slab and the railing on its three free sides
    case "balcony": {
      const g = 0.06;
      rect(-hw, -hd, hw, hd, W, 0.25);
      line(-hw + g, hd, -hw + g, -hd + g); line(-hw + g, -hd + g, hw - g, -hd + g); line(hw - g, -hd + g, hw - g, hd);
      break;
    }
    case "wc": rect(-hw, hd - 0.18, hw, hd, W); ell(0, (-hd + hd - 0.18) / 2, hw * 0.85, (dp - 0.18) / 2, W); break;
    case "basin": rect(-hw, -hd, hw, hd, W); ell(0, -0.02, hw * 0.72, hd * 0.62); dot(0, hd - 0.07, 0.022); break;
    case "urinal": rect(-hw, hd - 0.08, hw, hd, W); ell(0, hd - 0.08, hw * 0.8, dp - 0.08, null, 180, 360); break;
    case "shower": rect(-hw, -hd, hw, hd, W); line(-hw, -hd, hw, hd); line(-hw, hd, hw, -hd); dot(0, 0, 0.04); break;
    case "bath": {
      rect(-hw, -hd, hw, hd, W);
      const i = 0.07, rr = Math.min(0.22, hd - i), pts = [];
      const cs = [[hw - i - rr, hd - i - rr, 0], [-hw + i + rr, hd - i - rr, 90], [-hw + i + rr, -hd + i + rr, 180], [hw - i - rr, -hd + i + rr, 270]];
      cs.forEach(([cx, cy, s]) => { for(let k = 0; k <= 6; k++){ const t = (s + 90 * k / 6) * Math.PI / 180; pts.push(cx + rr * Math.cos(t), cy + rr * Math.sin(t)); } });
      poly(pts, true, null); dot(-hw + 0.22, 0, 0.03);
      break;
    }
    case "sink": rect(-hw, -hd, hw, hd, W); rect(-hw + 0.08, -hd + 0.08, hw - 0.08, hd - 0.13, null); dot(0, hd - 0.065, 0.022); break;
    case "desk": rect(-hw, -hd, hw, hd, W); line(-hw + 0.05, -hd + 0.05, hw - 0.05, -hd + 0.05); break;
    case "chair": rect(-hw * 0.9, -hd * 0.9, hw * 0.9, hd * 0.55, W); rect(-hw * 0.9, hd * 0.55, hw * 0.9, hd, W); break;
    case "table": rect(-hw, -hd, hw, hd, W); break;
    case "rtable": ell(0, 0, hw, hd, W); break;
    case "meet": {
      rect(-hw, -hd, hw, hd, W);
      const cw = 0.45, g = 0.08;
      [-hw * 2 / 3, 0, hw * 2 / 3].forEach(x => {
        rect(x - cw / 2, hd + g, x + cw / 2, hd + g + cw, W); line(x - cw / 2, hd + g + cw - 0.1, x + cw / 2, hd + g + cw - 0.1);
        rect(x - cw / 2, -hd - g - cw, x + cw / 2, -hd - g, W); line(x - cw / 2, -hd - g - cw + 0.1, x + cw / 2, -hd - g - cw + 0.1);
      });
      rect(hw + g, -cw / 2, hw + g + cw, cw / 2, W); rect(-hw - g - cw, -cw / 2, -hw - g, cw / 2, W);
      break;
    }
    case "sofa": {
      rect(-hw, -hd, hw, hd, W); line(-hw, hd - 0.2, hw, hd - 0.2); line(-hw + 0.2, -hd, -hw + 0.2, hd - 0.2); line(hw - 0.2, -hd, hw - 0.2, hd - 0.2);
      const seats = Math.max(1, Math.round((w - 0.4) / 0.6));
      for(let i = 1; i < seats; i++){ const x = -hw + 0.2 + (w - 0.4) * i / seats; line(x, -hd, x, hd - 0.2); }
      break;
    }
    case "bed": {
      rect(-hw, -hd, hw, hd, W);
      if(w >= 1.2){ rect(-hw + 0.1, hd - 0.45, -0.05, hd - 0.1, null); rect(0.05, hd - 0.45, hw - 0.1, hd - 0.1, null); }
      else rect(-hw + 0.1, hd - 0.45, hw - 0.1, hd - 0.1, null);
      line(-hw, hd - 0.65, hw, hd - 0.65);
      break;
    }
    case "cab": rect(-hw, -hd, hw, hd, W); line(-hw, -hd, hw, hd); break;
    case "counter": rect(-hw, -hd, hw, hd, W); line(-hw, hd - 0.12, hw, hd - 0.12); break;
  }
  if(segs.length) out.push({t:"l", segs, st:col, lw:K.cat === "str" ? 0.13 : lw, L});
}
// A grid line with its bubbles.
function _dwaGridPrims(g, d, out, C, tb){
  const a = g.a, b = g.b; if(!a || !b) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if(!(l > 0)) return;
  // tb: on screen, zoomed out, the bubbles grow with the room names so they stay readable
  const wpm = dwWpm(d) * (Number(tb) > 1 ? Number(tb) : 1), R = 4 * wpm, ux = dx / l, uy = dy / l;
  out.push({t:"p", pts:[a[0], a[1], b[0], b[1]], z:false, st:C.grid, lw:0.18, dash:[6, 1.5, 1, 1.5], L:"S-GRID"});
  const bb = g.bb || "ab";
  [["a", a, -1], ["b", b, 1]].forEach(([k, p, s]) => {
    if(bb.indexOf(k) < 0) return;
    const cx = p[0] + ux * s * R, cy = p[1] + uy * s * R;
    out.push({t:"c", x:cx, y:cy, r:R, st:C.ink, fi:"#FFFFFF", lw:0.25, L:"S-GRID-IDEN"});
    if(g.lb) out.push({t:"x", s:String(g.lb), x:cx, y:cy, h:3.6 * wpm, r:0, al:"c", va:"m", co:C.ink, b:true, L:"S-GRID-IDEN"});
  });
}
function _dwaRoomTag(info, d, out, C, screen, tb){
  const r = info.r, x = Number(r.x) || 0, y = Number(r.y) || 0;
  let h = dwTxtH(d) * (tb || 1), two = true;
  const name = String(r.nm || "").trim() || "Room", ok = !!info.face && !info.dup;
  // v345: a ready-made plan or a building has many rooms: zoomed out on the
  // screen, a name is drawn no larger than its room, and left out when that
  // would be too small to read (zooming in brings it back). Paper is not touched.
  if(screen && tb > 1 && ok && info.poly && (d.tp || d.bld)){
    let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity; for(let i = 0; i < info.poly.length; i += 2){ a = Math.min(a, info.poly[i]); b = Math.max(b, info.poly[i]); c = Math.min(c, info.poly[i + 1]); e = Math.max(e, info.poly[i + 1]); }
    const w = 2 * Math.min(x - a, b - x) * 0.96, hh = 2 * Math.min(y - c, e - y) * 0.96, s = Math.min(1, w / (h * 1.2 * Math.max(0.5, dwTextEm(name, true))), hh / (h * 1.25));
    if(s < 0.5) return;
    h *= s; two = s > 0.85 && hh > h * 2.5;
  }
  const col = !ok && screen ? "#E65100" : C.txt, lb = {p:2};
  // v375: when something stands there it steps aside, no further than its room reaches: up, down, left, right
  if(ok && info.poly){ const L = dwLbIn(info.poly, x, y); if(L) lb.in = L; }
  out.push({t:"x", s:name, x, y:y + h * 0.15, h:h * 1.2, r:0, al:"c", va:"b", co:col, b:true, L:"A-AREA-IDEN", lb});
  const line2 = [r.no, ok ? dwFmtM(info.area) + " m²" : screen ? (info.dup ? "two rooms in one space" : "not closed") : ""].filter(Boolean).join(" · ");
  if(line2 && two) out.push({t:"x", s:line2, x, y:y - h * 0.15, h:h * 0.92, r:0, al:"c", va:"t", co:!ok && screen ? col : C.sub, b:false, L:"A-AREA-IDEN", lb:{p:2.5}});
}
// Everything of the building, in drawing order, as world-space primitives.
//   opt.view.arch  layer switches (walls, opens, otag, rooms, rfill, seps,
//                  dims, grid, cols, stairs, san, furn) — all on by default
//   opt.hatch      false: a light fill instead of the hatching (screen, far out)
//   opt.screen     editor: rooms that are not closed say so
//   opt.tb         editor: room names and marks enlarged this much (zoomed out)
//   opt.dimTxt     false: dimension lines without their figures (too small to read)
function dwArchPrims(d, opt){
  const o = opt || {}, V = (o.view && o.view.arch) || {}, on = k => V[k] !== false, out = [];
  if(!dwHasArch(d)) return out;
  const wpm = dwWpm(d), C = dwArchInk(d), m = dwArchModel(d), fm = d.wallFill || "hatch", hatch = o.hatch !== false && fm === "hatch";
  if(on("rooms") && on("rfill")) dwRoomInfo(d).forEach(info => { if(info.r.c && info.poly && !info.dup) out.push({t:"m", sub:[info.poly].concat(info.holes), fi:info.r.c, op:0.6, L:"A-AREA-PATT"}); });
  if(on("walls")){
    const by = {};
    m.pieces.forEach(p => { (by[p.r.ty] = by[p.r.ty] || []).push(p.poly); });
    DW_WALL_ORDER.filter(ty => by[ty]).forEach(ty => {
      const T = DW_WALL[ty];
      // v326: steel cladding is drawn solid (a thin steel skin); a sandwich panel
      // shows its insulation core in light yellow
      // v328: a stone wall shows a light stone colour under its hatch
      const fi = T.fill === "glass" ? C.gfill : T.fill === "light" ? C.light : T.fill === "steel" ? (C.steel || C.hatch) : T.fill === "sand" ? (fm === "none" ? "#FFFFFF" : C.sand || "#F4E7B0")
        : T.fill === "stone" && fm !== "none" && fm !== "solid" ? (C.stone || "#E6D8BC") : fm === "solid" ? C.fill : fm === "none" || hatch ? "#FFFFFF" : C.light;
      out.push({t:"m", sub:by[ty], fi, L:"A-WALL-PATT", fillOnly:true, solid:(fm === "solid" && T.fill !== "glass") || T.fill === "steel"});
      if(hatch && (T.fill === "hatch" || T.fill === "cross" || T.fill === "stone")){
        const sp = (T.fill === "cross" ? 1.3 : T.fill === "stone" ? 1.0 : 1.6) * wpm, segs = [];
        by[ty].forEach(p => { dwHatchSegs(p, 45, sp, segs); if(T.fill === "cross") dwHatchSegs(p, 135, sp, segs); });
        if(segs.length) out.push({t:"l", segs, st:C.hatch, lw:0.13, L:"A-WALL-PATT"});
      }
    });
    if(m.glassC.length) out.push({t:"l", segs:m.glassC, st:C.glass, lw:0.18, L:"A-GLAZ"});
    if(m.glines.length) out.push({t:"l", segs:m.glines, st:C.glass, lw:0.3, L:"A-GLAZ"});
    if(m.lines.length) out.push({t:"l", segs:m.lines, st:C.ink, lw:0.5, L:"A-WALL"});
  }
  if(on("seps") && m.seps.length) out.push({t:"l", segs:m.seps, st:C.arc, lw:0.18, dash:[2.5, 1.5], L:"A-AREA-BNDY"});
  if(on("opens")) m.O.forEach(oi => _dwaOpenPrims(oi, d, out, C, on("otag") && !(o.screen && o.tb > 1.5 && (d.tp || d.bld)) ? (o.tb || 1) : 0));
  if(on("cols")) (d.cols || []).forEach(c => _dwaColPrims(c, d, out, C));
  (d.fx || []).forEach(f => { const K = DW_FX[f.k]; if(K && on(K.cat === "str" ? "stairs" : K.cat)) _dwaFxPrims(f, d, out, C); });
  if(on("grid")) (d.grids || []).forEach(g => _dwaGridPrims(g, d, out, C, o.screen ? Math.min(2.5, Number(o.tb) || 1) : 1));
  if(on("dims")){
    const n0 = out.length;
    (d.dims || []).forEach(x => dwDimPrims(x.a, x.b, Number(x.o) || 0, x.ty || "al", d, out, {tx:x.tx, C}));
    m.recs.forEach(r => { if(Number(r.w.dm)) _dwaChainPrims(r, m, d, out, C); });
    if(o.dimTxt === false) for(let i = out.length - 1; i >= n0; i--) if(out[i].t === "x") out.splice(i, 1);
  }
  if(on("rooms") && on("rtag")) dwRoomInfo(d).forEach(info => _dwaRoomTag(info, d, out, C, !!o.screen, o.tb));
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
//  LINKS TO THE ELV DESIGN
// ════════════════════════════════════════════════════════════════════════════
// A door made access-controlled carries a door set (an acs_door item) that
// follows it: same place, turned with the wall, readers on the side away from
// the swing. Cables attached to the set follow too.
function dwArchSync(d){
  if(!d || !Array.isArray(d.opens) || !d.opens.length){
    (d && d.items || []).forEach(it => { if(it.p && it.p.host) delete it.p.host; });
    return;
  }
  const m = dwArchModel(d), items = d.items || [];
  d.opens.forEach(o => {
    if(!o.acs) return;
    const it = items.find(x => x.id === o.acs);
    if(!it){ delete o.acs; return; }
    const oi = m.O.get(o.id);
    if(!oi) return;
    const r = oi.r, t = (oi.s0 + oi.s1) / 2, P = _dwaPt(r, t, (r.L - r.R) / 2);
    const sw = Number(o.sw) === -1 ? -1 : 1;
    let a = Math.atan2(r.dir[1], r.dir[0]) * 180 / Math.PI + (sw > 0 ? -90 : 90);
    a = dwRound(((a % 360) + 360) % 360, 3);
    it.p = it.p || {}; it.p.host = o.id;
    const x = dwRound(P[0], 4), y = dwRound(P[1], 4);
    if(it.x !== x || it.y !== y || Number(it.a) !== a){
      it.x = x; it.y = y; it.a = a;
      (d.cables || []).forEach(c => {
        if(!c.pts || c.pts.length < 4) return;
        if(c.from === it.id){ c.pts[0] = x; c.pts[1] = y; }
        if(c.to === it.id){ c.pts[c.pts.length - 2] = x; c.pts[c.pts.length - 1] = y; }
      });
    }
  });
  items.forEach(it => { if(it.p && it.p.host && !d.opens.some(o => o.id === it.p.host && o.acs === it.id)) delete it.p.host; });
}
// Every point of the building, for the sheet's extent and "fit".
function dwArchPts(d, add){
  if(!d) return;
  (d.walls || []).concat(d.grids || [], d.dims || []).forEach(w => { if(Array.isArray(w.a)) add(Number(w.a[0]), Number(w.a[1])); if(Array.isArray(w.b)) add(Number(w.b[0]), Number(w.b[1])); });
  const u = dwUpm(d) || 1;
  // v345: in a drawing made from a template a long ramp counts at its real outline
  if(d.tp) (d.cols || []).concat(d.fx || []).forEach(c => { const a = (Number(c.a) || 0) * Math.PI / 180, w = (Number(c.w) || 0.5) * u / 2, h = (Number(c.dp) || Number(c.w) || 0.5) * u / 2, rx = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), ry = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)); add(Number(c.x) - rx, Number(c.y) - ry); add(Number(c.x) + rx, Number(c.y) + ry); });
  else (d.cols || []).concat(d.fx || []).forEach(c => { const r = Math.max(Number(c.w) || 0.5, Number(c.dp) || 0.5) * u * 0.75; add(Number(c.x) - r, Number(c.y) - r); add(Number(c.x) + r, Number(c.y) + r); });
  (d.rooms || []).forEach(r => add(Number(r.x), Number(r.y)));
}

// ════════════════════════════════════════════════════════════════════════════
//  SCHEDULES
// ════════════════════════════════════════════════════════════════════════════
function _dwaNum(a, b){ return String(a || "").localeCompare(String(b || ""), undefined, {numeric:true}); }
// The rooms on either side of an opening.
function dwOpenRooms(d, oi){
  const u = dwUpm(d) || 1, r = oi.r, t = (oi.s0 + oi.s1) / 2;
  const L = _dwaPt(r, t, r.L + 0.35 * u), R = _dwaPt(r, t, -r.R - 0.35 * u);
  return {l:dwRoomOfPt(d, L[0], L[1]), r:dwRoomOfPt(d, R[0], R[1])};
}
function dwRoomRows(d){
  const info = dwRoomInfo(d), dev = new Map(), doors = new Map();
  (d.items || []).forEach(it => {
    const K = dwKind(it.k); if(!K) return;
    const r = dwRoomOfItem(it, d); if(!r) return;
    const L = dev.get(r.id) || {}; L[K.sys] = (L[K.sys] || 0) + 1; dev.set(r.id, L);
  });
  dwArchModel(d).O.forEach(oi => {
    if(oi.o.k === "win") return;
    const s = dwOpenRooms(d, oi);
    [s.l, s.r].forEach(r => { if(r) doors.set(r.id, (doors.get(r.id) || 0) + 1); });
  });
  return (d.rooms || []).slice().sort((a, b) => _dwaNum(a.no, b.no) || _dwaNum(a.nm, b.nm)).map(r => {
    const i = info.get(r.id) || {}, ok = !!i.face && !i.dup, L = dev.get(r.id) || {};
    return {r, ok, area:ok ? i.area : null, perim:ok ? i.perim : null, h:Number(r.h) > 0 ? Number(r.h) : null, doors:doors.get(r.id) || 0,
      dev:DW_SYS_ORDER.filter(s => L[s]).map(s => `${DW_SYS[s].lb} ${L[s]}`).join(", "), devN:Object.values(L).reduce((a, b) => a + b, 0)};
  });
}
function dwOpenRows(d, kind){
  const m = dwArchModel(d), out = [];
  (d.opens || []).forEach(o => {
    if((o.k === "win") !== (kind === "win")) return;
    const oi = m.O.get(o.id); if(!oi) return;
    const s = dwOpenRooms(d, oi), it = o.acs ? (d.items || []).find(x => x.id === o.acs) : null;
    const rooms = [s.l, s.r].filter(Boolean).map(dwRoomLabel).filter((v, i, a) => a.indexOf(v) === i).join(" / ");
    const st = kind === "win" ? (DW_WIN_ST[o.st] || DW_WIN_ST.fixed).lb : (DW_DOOR_ST[o.st] || DW_DOOR_ST.single).lb;
    const ht = Number(o.ht) > 0 ? Number(o.ht) : kind === "win" ? 1.2 : 2.1, sill = kind === "win" ? (Number(o.sill) >= 0 && o.sill != null ? Number(o.sill) : 0.9) : null;
    out.push({o, oi, tag:o.tag || "", st, wd:Number(o.wd) || (oi.W / (m.u || 1)), ht, sill, fire:o.fr ? "EI " + o.fr : "", rooms,
      wall:(DW_WALL[oi.r.ty] || DW_WALL.int).lb, acs:it ? it.tag || "Door set" : "", ok:oi.ok});
  });
  return out.sort((a, b) => _dwaNum(a.tag, b.tag));
}
function dwWallQty(d){
  const m = dwArchModel(d), u = m.u || 1, by = {};
  m.recs.forEach(r => {
    const ty = r.ty, h = Number(r.w.h) > 0 ? Number(r.w.h) : 3, len = (r.tb - r.ta) / u;
    const q = by[ty + "|" + Math.round(r.T / u * 1000) + "|" + h] = by[ty + "|" + Math.round(r.T / u * 1000) + "|" + h] || {ty, t:r.T / u, h, n:0, len:0, open:0};
    q.n++; q.len += len;
    m.O.forEach(oi => { if(oi.r === r){ const o = oi.o, ht = Number(o.ht) > 0 ? Number(o.ht) : o.k === "win" ? 1.2 : 2.1; q.open += (oi.s1 - oi.s0) / u * Math.min(ht, h); } });
  });
  return Object.values(by).sort((a, b) => DW_WALL_ORDER.indexOf(a.ty) - DW_WALL_ORDER.indexOf(b.ty) || b.t - a.t)
    .map(q => Object.assign(q, {gross:q.len * q.h, net:Math.max(0, q.len * q.h - q.open)}));
}
function dwFxQty(d){
  const by = {};
  (d.cols || []).forEach(c => { const s = c.sh === "c" ? `Column Ø${Math.round((Number(c.w) || 0.4) * 1000)} mm` : `Column ${Math.round((Number(c.w) || 0.4) * 1000)} × ${Math.round((Number(c.dp) || Number(c.w) || 0.4) * 1000)} mm`; by[s] = by[s] || {cat:"Structure", lb:s, n:0}; by[s].n++; });
  (d.fx || []).forEach(f => {
    const K = DW_FX[f.k]; if(!K) return;
    const s = K.lb + (K.cat === "str" || K.cat === "furn" ? ` ${dwFmtM(Number(f.w) || K.w)} × ${dwFmtM(Number(f.dp) || K.dp)} m` : "");
    by[s] = by[s] || {cat:DW_FX_CAT[K.cat].lb, lb:s, n:0}; by[s].n++;
  });
  return Object.values(by);
}

// ── DXF: the building on National CAD Standard layers ────────────────────────
function dwArchDxf(W, d, opt){
  if(!dwHasArch(d)) return;
  const o = opt || {}, wpm = dwWpm(d), lts = {};
  const lay = n => W.layer(n, DW_ALAY[n] || 7);
  const ltOf = (n, dash) => { const k = n + ":" + dash.join(","); if(!lts[k]) lts[k] = W.ltype("GRK_" + n.replace(/-/g, "_") + "_" + Object.keys(lts).length, dash.map((v, i) => (i % 2 ? -v : v) * wpm)); return lts[k]; };
  dwArchPrims(d, {view:o.view, hatch:true}).forEach(P => {
    if(P.t === "m" && !P.solid) return;                 // colour fills stay on paper; AutoCAD gets the outlines
    const L = lay(P.L || "A-ANNO"), lt = P.dash ? ltOf(P.L || "A-ANNO", P.dash) : null;
    if(P.t === "l"){ for(let i = 0; i + 3 < P.segs.length; i += 4) W.line(P.segs[i], P.segs[i + 1], P.segs[i + 2], P.segs[i + 3], L, {lt}); }
    else if(P.t === "p"){
      if(P.solid && P.fi && P.z) dwTriangulate(P.pts).forEach(t => W.solid(t, L));
      if(P.st) W.poly(P.pts, !!P.z, L, {lt});
    } else if(P.t === "m"){
      if(P.solid) P.sub.forEach(s => dwTriangulate(s).forEach(t => W.solid(t, L)));
    } else if(P.t === "c"){
      if(P.solid && P.fi){ for(let k = 0; k < 16; k++){ const a0 = k / 16 * 2 * Math.PI, a1 = (k + 1) / 16 * 2 * Math.PI; W.solid([P.x, P.y, P.x + P.r * Math.cos(a0), P.y + P.r * Math.sin(a0), P.x + P.r * Math.cos(a1), P.y + P.r * Math.sin(a1)], L); } }
      if(P.st) W.circ(P.x, P.y, P.r, L);
    } else if(P.t === "x") W.text(P.s, P.x, P.y, P.h * 0.72, P.r || 0, P.al, P.va, L);
  });
  // room outlines as closed polylines, so AutoCAD measures the same areas
  const V = (o.view && o.view.arch) || {};
  if(V.rooms !== false) dwRoomInfo(d).forEach(info => { if(info.poly && !info.dup){ const L = lay("A-AREA"); W.poly(info.poly, true, L); info.holes.forEach(h => W.poly(h, true, L)); } });
}

// ── Excel: rooms, doors, windows, walls, building items ──────────────────────
function dwArchSheets(d, sheet){
  if(!dwHasArch(d)) return;
  const rr = dwRoomRows(d);
  sheet("Rooms", "Room schedule", ["No.", "Room", "Area (m²)", "Perimeter (m)", "Height (m)", "Doors", "ELV devices", "Devices in the room"],
    rr.map(x => [x.r.no || "", x.r.nm || "", x.area != null ? dwRound(x.area, 2) : "", x.perim != null ? dwRound(x.perim, 2) : "", x.h || "", x.doors || "", x.devN || "", x.dev]));
  sheet("Doors", "Door schedule", ["Mark", "Type", "Width (mm)", "Height (mm)", "Fire rating", "Rooms", "Wall", "Access control"],
    dwOpenRows(d, "door").map(x => [x.tag, x.st, Math.round(x.wd * 1000), Math.round(x.ht * 1000), x.fire, x.rooms, x.wall, x.acs]));
  sheet("Windows", "Window schedule", ["Mark", "Type", "Width (mm)", "Height (mm)", "Sill (mm)", "Rooms", "Wall"],
    dwOpenRows(d, "win").map(x => [x.tag, x.st, Math.round(x.wd * 1000), Math.round(x.ht * 1000), Math.round(x.sill * 1000), x.rooms, x.wall]));
  sheet("Walls", "Wall quantities", ["Type", "Thickness (mm)", "Height (m)", "Walls", "Length (m)", "Gross area (m²)", "Openings (m²)", "Net area (m²)"],
    dwWallQty(d).map(q => [DW_WALL[q.ty].lb, Math.round(q.t * 1000), dwRound(q.h, 2), q.n, dwRound(q.len, 2), dwRound(q.gross, 2), dwRound(q.open, 2), dwRound(q.net, 2)]));
  sheet("Building items", "Columns, stairs, lifts, sanitary fixtures and furniture", ["Group", "Item", "Qty"], dwFxQty(d).map(q => [q.cat, q.lb, q.n]));
}

// ── PDF schedule sheets ──────────────────────────────────────────────────────
function dwArchSchedRows(d, kind){
  if(kind === "rooms") return dwRoomRows(d).map(x => [x.r.no || "", x.r.nm || "", x.area != null ? dwFmtM(x.area) : "", x.perim != null ? dwFmtM(x.perim) : "", x.h ? dwFmtM(x.h) : "", x.doors ? String(x.doors) : "", x.dev]);
  const rows = [];
  const doors = dwOpenRows(d, "door"), wins = dwOpenRows(d, "win");
  if(doors.length){ rows.push({sec:"DOORS"}); doors.forEach(x => rows.push([x.tag, x.st, `${Math.round(x.wd * 1000)} × ${Math.round(x.ht * 1000)}`, "", x.fire, x.rooms, x.acs])); }
  if(wins.length){ rows.push({sec:"WINDOWS"}); wins.forEach(x => rows.push([x.tag, x.st, `${Math.round(x.wd * 1000)} × ${Math.round(x.ht * 1000)}`, String(Math.round(x.sill * 1000)), "", x.rooms, ""])); }
  return rows;
}
const DW_ASCHED_COLS = {
  rooms:[["NO.", 0.08], ["ROOM", 0.24], ["AREA m²", 0.1], ["PERIMETER m", 0.12], ["HEIGHT m", 0.1], ["DOORS", 0.08], ["ELV DEVICES", 0.28]],
  opens:[["MARK", 0.1], ["TYPE", 0.17], ["W × H mm", 0.13], ["SILL mm", 0.08], ["FIRE", 0.08], ["ROOMS", 0.27], ["ACCESS CONTROL", 0.17]]};
// A table on a sheet: header, zebra rows, section rows; empty columns dropped.
function dwPaintTable(P, cols0, rows, A, f){
  const data = rows.filter(r => Array.isArray(r));
  const keep = cols0.map((c, i) => i === 0 || data.some(r => String(r[i] == null ? "" : r[i]).trim() !== ""));
  const cols = cols0.filter((_, i) => keep[i]), tot = cols.reduce((s, c) => s + c[1], 0) || 1;
  const x0 = A.x + 4, w = A.w - 8, rh = 5.2 * f, sz = 2.2 * f;
  let y = A.y + A.h - 14, x = x0;
  P.style({fill:"#EEF3FB", stroke:null}); P.path([[x0, y - rh, x0 + w, y - rh, x0 + w, y, x0, y]], true);
  cols.forEach(c => { P.text(c[0], x + 1.5, y - rh + 1.6 * f, {size:1.8 * f, bold:true, color:"#1B3A6B"}); x += c[1] / tot * w; });
  y -= rh;
  let z = 0;
  rows.forEach(r0 => {
    if(!Array.isArray(r0)){
      P.text(String(r0.sec || ""), x0 + 1.5, y - rh + 1.6 * f, {size:1.9 * f, bold:true, color:"#1B3A6B"});
      y -= rh; P.style({stroke:"#1B3A6B", lw:0.25}); P.path([[x0, y, x0 + w, y]], false); z = 0;
      return;
    }
    const r = r0.filter((_, i) => keep[i]);
    if(z++ % 2){ P.style({fill:"#F7F9FC", stroke:null}); P.path([[x0, y - rh, x0 + w, y - rh, x0 + w, y, x0, y]], true); }
    let xx = x0;
    r.forEach((v, k) => { const cw = cols[k][1] / tot * w; P.text(dwFitText(v == null ? "" : String(v), cw - 3, sz, k === 0), xx + 1.5, y - rh + 1.6 * f, {size:sz, bold:k === 0, color:"#1A1A2E"}); xx += cw; });
    y -= rh;
    P.style({stroke:"#9AA7B8", lw:0.1}); P.path([[x0, y, x0 + w, y]], false);
  });
}

Object.assign(window, {dwSightBands, dwContentExt, DW_WALL, DW_WALL_ORDER, DW_DOOR_ST, DW_WIN_ST, DW_FX, DW_FX_CAT, DW_ROOM_NAMES, DW_ROOM_COLS, DW_ALAY,
  dwHasArch, dwArchModel, dwArchFaces, dwRegionAt, dwRoomInfo, dwRoomOfPt, dwRoomOfItem, dwArchPrims, dwDimPrims, dwDimTxt, dwArchSync, dwArchPts,
  dwRoomRows, dwOpenRows, dwWallQty, dwFxQty, dwArchDxf, dwArchSheets, dwArchSchedRows, dwPaintTable, dwWallAt, dwHatchSegs, dwTriangulate, dwWallOff});
