// ════════════════════════════════════════════════════════════════════════════
//  75 · ROADS, AND WHAT STANDS ROUND A BUILDING (v348)
//  A public road drawn as a road, not as a strip of asphalt:
//    • Road: lanes of a width, one way or two ways, a median, kerbs and
//      sidewalks, centre, lane and edge lines, lane arrows, cars for scale.
//    • Road curve: the same cross-section round a radius, to the left or right.
//    • Road junction: T or crossroads with rounded corners, sidewalks, zebra
//      crossings and stop lines.
//    • Zebra crossing: takes the width and the direction of the road it is put
//      on, with dropped kerbs and tactile paving.
//    • Plot entrance: a dropped kerb across the sidewalk with its splays, and a
//      driveway into the plot, for a gate, a car park or a garage.
//  Ends of roads join by themselves when they are put near each other; a
//  crossing and an entrance stay on their road when it moves or turns.
//  On the plan, in the DXF (layer C-ROAD), the BOQ, an Excel sheet "Roads",
//  the checks and in 3D. Sizes are typical: the road authority decides.
//  Hooks: dwMdSize / dwMdPrims / dwMdHTML (34, 57), dwCbItemBoq (45),
//  dwArchSheets (30), dwClashes (52), dw3MdItem (34, 57), dwSiteGroundZ and
//  dwDrawOrder (57), _dwDragTo / _dwRotateTo / dwSetP / dwPlaceAt (28).
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {road:{lb:"Roads", c:"#546E7A", aci:8, layer:"C-ROAD", asset:"Road", match:["road", "street", "sidewalk", "pavement works", "external works"]}});
DW_SYS_ORDER.push("road");
Object.assign(DW_KINDS, {
  rd_road:{sys:"road", lb:"Road (straight, lanes and sidewalks)", pre:"RD", na:1, under:1,
    g:[_dwR(-1.1, -0.55, 1.1, 0.55, 3), ["l", -1.1, -0.75, 1.1, -0.75], ["l", -1.1, 0.75, 1.1, 0.75], ["l", -0.9, 0, -0.5, 0], ["l", -0.2, 0, 0.2, 0], ["l", 0.5, 0, 0.9, 0]]},
  rd_curve:{sys:"road", lb:"Road curve", pre:"RC", na:1, under:1,
    g:[["a", -0.9, 0.9, 1.9, 270, 360], ["a", -0.9, 0.9, 1.35, 270, 285], ["a", -0.9, 0.9, 1.35, 305, 325], ["a", -0.9, 0.9, 1.35, 345, 360], ["a", -0.9, 0.9, 0.8, 270, 360]]},
  rd_junc:{sys:"road", lb:"Road junction (T or crossroads)", pre:"RJ", na:1, under:1,
    g:[["l", -1.1, -0.45, 1.1, -0.45], ["l", -1.1, 0.35, -0.65, 0.35], ["a", -0.65, 0.65, 0.3, 270, 360], ["l", -0.35, 0.65, -0.35, 1.0], ["l", 0.35, 0.65, 0.35, 1.0], ["a", 0.65, 0.65, 0.3, 180, 270], ["l", 0.65, 0.35, 1.1, 0.35], ["l", -0.9, -0.05, -0.6, -0.05], ["l", 0.6, -0.05, 0.9, -0.05]]},
  rd_zeb:{sys:"road", lb:"Zebra crossing (put it on a road)", pre:"ZC", na:1, under:1,
    g:[_dwR(-0.6, -0.95, 0.6, -0.7, 2), _dwR(-0.6, -0.45, 0.6, -0.2, 2), _dwR(-0.6, 0.05, 0.6, 0.3, 2), _dwR(-0.6, 0.55, 0.6, 0.8, 2)]},
  rd_ent:{sys:"road", lb:"Plot entrance (dropped kerb and driveway)", pre:"EN", na:1, under:1,
    g:[["l", -1.0, -1.0, -1.0, 1.0], ["p", [-1.0, -0.75, -0.3, -0.45, 1.0, -0.45, 1.0, 0.45, -0.3, 0.45, -1.0, 0.75], 1, 3], ["l", -0.3, -0.45, -0.3, -1.0], ["l", -0.3, 0.45, -0.3, 1.0]]}
});
const DW_RD_K = ["rd_road", "rd_curve", "rd_junc", "rd_zeb", "rd_ent"];
DW_RD_K.forEach(k => { DW_NO_IP.add(k); DW_MODEL[k] = {st:k, len:1, def:"lay", ops:[{id:"lay", lb:DW_KINDS[k].lb.split(" (")[0], D:10000, W:10000, H:150, kg:0}]}; });
if(typeof DW_CB_BYSYS !== "undefined") DW_CB_BYSYS.road = ["pw6", "pw10", "pw16", "cat6o"].filter(k => DW_CABLES[k]);
if(typeof DW_CABLE_BY_SYS !== "undefined") DW_CABLE_BY_SYS.road = DW_CABLES.pw6 ? "pw6" : "cat6";

// ════════════════════════════════════════════════════════════════════════════
//  The layouts, in metres. x runs along the road, y to its left.
// ════════════════════════════════════════════════════════════════════════════
const DW_RD_KW = 0.15, DW_RD_Z = 0.04, DW_RD_KH = 0.12;      // a kerb's width, the carriageway's top, the kerb above it
const _dwrT = Math.PI / 180;
const _dwrX = (v, def, lo, hi) => _dwsN(v, def, lo, hi);
// The cross-section every road piece shares: v = 0 is the middle of the carriageway, v > 0 its left.
function dwRdSec(p){
  p = p || {}; const n = _dwsInt(p.n, 2, 1, 8), lw = _dwrX(p.lw, 3.5, 2.5, 6), ow = !!p.ow || n === 1, md = ow || n < 2 ? 0 : _dwrX(p.md, 0, 0, 20), kb = p.kb !== false, kw = kb ? DW_RD_KW : 0;
  const sl = _dwrX(p.sl, 2, 0, 20), sr = _dwrX(p.sr, 2, 0, 20), cw = n * lw + md, h = cw / 2, nR = ow ? n : Math.ceil(n / 2), mid = -h + nR * lw + md / 2;      // the lanes on the right go forward
  const lanes = []; for(let i = 0; i < n; i++) lanes.push({v:-h + (i + 0.5) * lw + (i >= nR ? md : 0), fw:ow || i < nR});
  return {n, lw, ow, md, kb, kw, sl, sr, cw, h, nR, mid, lanes, W:cw + 2 * kw + sl + sr, vL:h + kw + sl, vR:-h - kw - sr, el:p.el !== false, cl:p.cl === "solid" || p.cl === "double" || p.cl === "none" ? p.cl : p.cl === "dash" || n < 4 ? "dash" : "double"};
}
// A straight road or a curve: where a point s along it and v across it lies, its strips, lines and ends.
const _dwrMemo = new Map();
function _dwrKeep(it, f){ const k = it.k + JSON.stringify(it.p || {}); let q = _dwrMemo.get(k); if(!q){ if(_dwrMemo.size > 300) _dwrMemo.clear(); _dwrMemo.set(k, q = f(it)); } return q; }
function dwRdRun(it){ return _dwrKeep(it, _dwrRun); }
function _dwrRun(it){
  const p = (it && it.p) || {}, C = dwRdSec(p), cv = it && it.k === "rd_curve", R = {p, C, cv};
  if(cv){
    R.an = _dwrX(p.an, 90, 5, 180); R.left = p.tr !== "r"; R.ra = Math.max(_dwrX(p.ra, 15, 3, 1000), Math.max(C.vL, -C.vR) + 0.5); const t = R.an * _dwrT, sg = R.left ? 1 : -1; R.len = R.ra * t; R.sg = sg;
    const raw = (s, v) => { const a = s / R.ra, r = R.ra - sg * v; return [r * Math.sin(a), sg * (R.ra - r * Math.cos(a))]; };
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for(let i = 0; i <= 48; i++) for(const v of [C.vL, C.vR]){ const q = raw(R.len * i / 48, v); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const ox = -(x0 + x1) / 2, oy = -(y0 + y1) / 2; R.D = x1 - x0; R.W = y1 - y0; R.at = (s, v) => { const q = raw(s, v); return [q[0] + ox, q[1] + oy]; }; R.ang = s => sg * s / R.ra * 180 / Math.PI;
    R.inv = (x, y) => { const X = x - ox, Y = (y - oy) * sg, r = Math.hypot(X, R.ra - Y); let a = Math.atan2(X, R.ra - Y); if(a < -Math.PI / 2) a += 2 * Math.PI; return [a * R.ra, sg * (R.ra - r)]; };
    R.st = (s0, s1) => Math.max(1, Math.ceil(Math.abs(s1 - s0) / R.ra / (6 * _dwrT)));
  } else {
    R.len = _dwrX(p.len, 30, 1, 2000); const oy = (C.sr - C.sl) / 2; R.D = R.len; R.W = C.W; R.at = (s, v) => [s - R.len / 2, v + oy]; R.ang = () => 0; R.inv = (x, y) => [x + R.len / 2, y - oy]; R.st = () => 1;
  }
  // a strip from s0 to s1 between v0 and v1, as an outline
  R.strip = (s0, s1, v0, v1) => { const n = R.st(s0, s1), a = [], b = []; for(let i = 0; i <= n; i++){ const s = s0 + (s1 - s0) * i / n; a.push(R.at(s, v0)); b.push(R.at(s, v1)); } return a.concat(b.reverse()); };
  R.line = (s0, s1, v) => { const n = R.st(s0, s1), o = []; for(let i = 0; i <= n; i++) o.push(R.at(s0 + (s1 - s0) * i / n, v)); return o; };
  const A = R.at(0, 0), B = R.at(R.len, 0); R.ports = [{x:A[0], y:A[1], a:180 + R.ang(0)}, {x:B[0], y:B[1], a:R.ang(R.len)}];
  R.area = C.n * C.lw * R.len; R.walk = (C.sl + C.sr) * R.len; R.kerb = (C.kb ? 2 : 0) * R.len + (C.md > 0 ? 2 * R.len : 0); R.mdA = C.md * R.len;
  if(cv){ const m = (a, b) => Math.abs(R.an * _dwrT * ((R.ra - R.sg * a) ** 2 - (R.ra - R.sg * b) ** 2) / 2), l = v => R.an * _dwrT * (R.ra - R.sg * v); R.area = m(C.h, -C.h) - m(C.mid + C.md / 2, C.mid - C.md / 2); R.walk = m(C.vL, C.h + C.kw) + m(-C.h - C.kw, C.vR); R.kerb = (C.kb ? l(C.h + C.kw / 2) + l(-C.h - C.kw / 2) : 0) + (C.md > 0 ? l(C.mid + C.md / 2) + l(C.mid - C.md / 2) : 0); R.mdA = m(C.mid + C.md / 2, C.mid - C.md / 2); }
  // the painted lines: [s0, s1, v, width]; dashes are 3 m with 3 m between them on a centre line, 4.5 m on a lane line
  const L = R.lines = [], dash = (v, on, off) => { const n = Math.max(1, Math.round((R.len + off) / (on + off))), g = R.len / n; for(let i = 0; i < n; i++) L.push([g * i + (g - Math.min(on, g * 0.7)) / 2, g * i + (g + Math.min(on, g * 0.7)) / 2, v, 0.12]); };
  if(!C.ow && C.nR < C.n && !(C.md > 0) && C.cl !== "none"){ if(C.cl === "dash") dash(C.mid, 3, 3); else if(C.cl === "solid") L.push([0, R.len, C.mid, 0.12]); else L.push([0, R.len, C.mid - 0.12, 0.12], [0, R.len, C.mid + 0.12, 0.12]); }
  for(let i = 1; i < C.n; i++){ if(!C.ow && i === C.nR) continue; const v = -C.h + i * C.lw + (i > C.nR && !C.ow ? C.md : 0); dash(v, 3, 4.5); }
  if(C.el){ L.push([0, R.len, C.h - 0.2, 0.12], [0, R.len, -C.h + 0.2, 0.12]); if(C.md > 0) L.push([0, R.len, C.mid + C.md / 2 + 0.2, 0.12], [0, R.len, C.mid - C.md / 2 - 0.2, 0.12]); }
  R.lineM = L.reduce((a, q) => a + Math.abs(R.cv ? (q[1] - q[0]) * (R.ra - R.sg * q[2]) / R.ra : q[1] - q[0]), 0);
  // one arrow in each lane, about every 30 m
  R.arr = []; const ar = p.ar == null ? C.ow : !!p.ar; if(ar && R.len >= 8){ const n = Math.max(1, Math.round(R.len / 30)); for(let i = 0; i < n; i++) C.lanes.forEach(l => R.arr.push({s:R.len * (i + 0.5) / n, v:l.v, fw:l.fw})); }
  return R;
}
// An arrow painted in a lane, 3 m long: points round its middle, pointing forward
const DW_RD_ARR = [[-1.5, -0.08], [0.3, -0.08], [0.3, -0.35], [1.5, 0], [0.3, 0.35], [0.3, 0.08], [-1.5, 0.08]];
const _dwrArc = (cx, cy, r, a0, a1) => { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 9)), o = []; for(let i = 0; i <= n; i++){ const a = (a0 + (a1 - a0) * i / n) * _dwrT; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
// A junction: the main road runs along x, the side road comes from +y (T) or goes across (X).
function dwRdJunc(it){ return _dwrKeep(it, _dwrJunc); }
function _dwrJunc(it){
  const p = (it && it.p) || {}, X4 = p.jt === "x", sn = _dwsInt(p.sn, 2, 1, 8), M = dwRdSec(Object.assign({}, p, {sl:p.sw == null ? 2 : p.sw, sr:p.sw == null ? 2 : p.sw, md:0})), S = dwRdSec(Object.assign({}, p, {n:sn, lw:p.slw == null || p.slw === "" ? p.lw : p.slw, ow:sn === 1 ? 1 : 0, sl:0, sr:0, md:0}));
  const hm = M.h, hs = S.h, kw = M.kw, sw = M.sl, r = _dwrX(p.cr, 6, 0.5, 30), zeb = p.zx !== false, al = _dwrX(p.al, 5.5, 0.5, 30), x1 = Math.max(hs + r + al, hs + kw + sw + 0.5), y1 = Math.max(hm + r + al, hm + kw + sw + 0.5), low = hm + kw + sw, oy = X4 ? 0 : -(y1 - low) / 2;
  const J = {p, X4, M, S, hm, hs, kw, sw, r, al, x1, y1, oy, zeb, zw:2.5, D:2 * x1, W:X4 ? 2 * y1 : y1 + low};
  const ref = (q, sx, sy) => { const o = q.map(([x, y]) => [x * sx, y * sy + oy]); return sx * sy < 0 ? o.reverse() : o; };
  // the edge of the carriageway in the corner x > 0, y > 0, moved out by e
  const edge = e => { const rr = r - e, k = rr > 0.05 ? [hs + r, hm + r, rr] : [hs + e + 0.05, hm + e + 0.05, 0.05]; return [[x1, hm + e]].concat(_dwrArc(k[0], k[1], k[2], 270, 180), [[hs + e, y1]]); };
  const e0 = edge(0); J.corners = X4 ? [[1, 1], [-1, 1], [-1, -1], [1, -1]] : [[1, 1], [-1, 1]];
  J.road = ref(e0, 1, 1).concat(ref(e0, -1, 1), X4 ? ref(e0, -1, -1).concat(ref(e0, 1, -1)) : [[-x1, -hm + oy], [x1, -hm + oy]]);
  const band = (a, b) => { const A = edge(a), B = edge(b); return A.concat(B.reverse()); };
  J.kerbs = kw > 0 ? J.corners.map(([a, b]) => ref(band(0, kw), a, b)) : []; J.walks = sw > 0 ? J.corners.map(([a, b]) => ref(band(kw, kw + sw), a, b)) : [];
  if(!X4){ const s = (a, b) => [[-x1, -hm - b + oy], [x1, -hm - b + oy], [x1, -hm - a + oy], [-x1, -hm - a + oy]]; if(kw > 0) J.kerbs.push(s(0, kw)); if(sw > 0) J.walks.push(s(kw, kw + sw)); }
  // crossings and stop lines, arm by arm: [direction, half width, start of the arm]
  J.arms = [[0, hm, hs, M], [180, hm, hs, M], [90, hs, hm, S]].concat(X4 ? [[270, hs, hm, S]] : []); J.bars = []; J.stops = []; J.mids = [];
  J.arms.forEach(([a, h, o, Q]) => {
    const c = Math.cos(a * _dwrT), s = Math.sin(a * _dwrT), qm = Q.mid * (a === 180 || a === 270 ? -1 : 1), P = (x, y) => [x * c - y * s, x * s + y * c + oy], end = (a % 180 ? y1 : x1), z0 = o + Math.min(r + 0.2, end - o - J.zw - 1.7);
    if(zeb && z0 > o){ const n = Math.floor((2 * h - 0.3) / 1); for(let i = 0; i < n; i++){ const y = -n / 2 + i + 0.25; J.bars.push([P(z0, y), P(z0 + J.zw, y), P(z0 + J.zw, y + 0.5), P(z0, y + 0.5)]); } }
    const zs = zeb && z0 > o ? z0 + J.zw + 0.8 : end - 0.6, inc = Q.ow ? [-h + 0.2, h - 0.2] : [qm + 0.15, h - 0.2];      // traffic that comes in keeps to its right: the left half seen from the junction
    if((a % 180 || zeb) && zs + 0.4 <= end + 1e-6 && !(Q.ow && a !== 180 && a !== 270)) J.stops.push([P(zs, inc[0]), P(zs + 0.3, inc[0]), P(zs + 0.3, inc[1]), P(zs, inc[1])]);
    if(!Q.ow && Q.n > 1 && end - zs - 0.5 > 0.4) J.mids.push([P(zs + 0.5, qm), P(end, qm)]);
  });
  J.ports = [{x:x1, y:oy, a:0}, {x:-x1, y:oy, a:180}, {x:0, y:y1 + oy, a:90}].concat(X4 ? [{x:0, y:-y1 + oy, a:270}] : []);
  J.area = Math.abs(_rlAreaXY(J.road)); J.walk = J.walks.reduce((a, q) => a + Math.abs(_rlAreaXY(q)), 0); J.kerb = kw > 0 ? J.kerbs.reduce((a, q) => a + Math.abs(_rlAreaXY(q)) / kw, 0) : 0; J.barA = J.bars.length * 0.5 * J.zw; J.stopM = J.stops.reduce((a, q) => a + Math.hypot(q[1][0] - q[2][0], q[1][1] - q[2][1]), 0);
  J.lineM = J.mids.reduce((a, q) => a + Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), 0);
  return J;
}
function _rlAreaXY(q){ let a = 0; for(let i = 0, j = q.length - 1; i < q.length; j = i++) a += (q[j][0] - q[i][0]) * (q[j][1] + q[i][1]); return a / 2; }
// A zebra crossing: its stripes lie along the traffic, one beside the other across the road.
function dwRdZeb(it){
  const p = (it && it.p) || {}, len = _dwrX(p.len, 7, 2, 60), zw = _dwrX(p.zw, 3, 1, 12), n = Math.max(2, Math.floor((len - 0.3) / 1 + 0.5)), bars = []; for(let i = 0; i < n; i++) bars.push(-n / 2 + i + 0.5);
  return {p, len, zw, n, bars, D:zw, W:len, area:n * 0.5 * zw, tac:p.tac !== false, stop:!!p.stp};
}
// A plot entrance: x from the edge of the carriageway into the plot, y along the road.
const DW_RD_ENT = {pave:"Interlock paving", conc:"Concrete", asph:"Asphalt"};
function dwRdEnt(it){
  const p = (it && it.p) || {}, wd = _dwrX(p.wd, 6, 1, 40), fl = _dwrX(p.fl, 1, 0, 6), ww = _dwrX(p.ww, 2.15, 0, 20), ex = _dwrX(p.ex, 4, 0, 200), sf = DW_RD_ENT[p.sf] ? p.sf : "pave";
  return {p, wd, fl, ww, ex, sf, D:ww + ex, W:wd + 2 * fl, area:wd * (ww + ex) + fl * ww, x0:-(ww + ex) / 2};
}
const dwRdIs = it => !!it && /^rd_/.test(it.k), dwRdBig = it => !!it && (it.k === "rd_road" || it.k === "rd_curve" || it.k === "rd_junc");
function dwRdOf(it){ return it.k === "rd_junc" ? dwRdJunc(it) : it.k === "rd_zeb" ? dwRdZeb(it) : it.k === "rd_ent" ? dwRdEnt(it) : dwRdRun(it); }
if(typeof dwMdSize === "function"){
  const _dwrMdSize = dwMdSize;
  dwMdSize = function(it){
    if(!dwRdIs(it)) return _dwrMdSize(it);
    const L = dwRdOf(it), lb = it.k === "rd_road" ? `${dwRound(L.len, 1)} m, ${L.C.n} ${L.C.n === 1 ? "lane" : "lanes"}` : it.k === "rd_curve" ? `${dwRound(L.an, 0)}\u00B0, radius ${dwRound(L.ra, 1)} m` : it.k === "rd_junc" ? (L.X4 ? "Crossroads" : "T junction") : it.k === "rd_zeb" ? `${dwRound(L.len, 1)} \u00D7 ${dwRound(L.zw, 1)} m` : `${dwRound(L.wd, 1)} m wide`;
    const o = {id:"lay", lb, D:L.D * 1000, W:L.W * 1000, H:it.k === "rd_zeb" ? 50 : 160, kg:0}; return {o, M:DW_MODEL[it.k], W:o.W, D:o.D, H:o.H, kg:0, wall:false, sym:(it.p || {}).sz === "sym", custom:false, clr:null, site:L};
  };
}
if(typeof dwMdBoqNote === "function"){ const _dwrBoqNote = dwMdBoqNote; dwMdBoqNote = function(it){ return dwRdIs(it) ? "" : _dwrBoqNote(it); }; }

// ── Where a road piece lies on the drawing ──────────────────────────────────
// Metres in its own frame ↔ drawing units
function _dwrFr(it, d){
  const u = dwUpm(d) || 1, a = (Number(it.a) || 0) * _dwrT, c = Math.cos(a), s = Math.sin(a), x0 = Number(it.x) || 0, y0 = Number(it.y) || 0;
  return {u, to:q => [x0 + (q[0] * c - q[1] * s) * u, y0 + (q[0] * s + q[1] * c) * u], back:(x, y) => { const X = (x - x0) / u, Y = (y - y0) / u; return [X * c + Y * s, -X * s + Y * c]; }};
}
// Its open ends: {x, y, a} on the drawing, a = the way out of the piece
function dwRdPorts(it, d){ if(!dwRdBig(it)) return []; const F = _dwrFr(it, d); return dwRdOf(it).ports.map(q => { const w = F.to([q.x, q.y]); return {x:w[0], y:w[1], a:q.a + (Number(it.a) || 0), it}; }); }
const _dwrDa = v => { v = ((v % 360) + 540) % 360 - 180; return v === -180 ? 180 : v; };
// Is a tap in the box of a road piece on the road itself? (a curve's box has empty corners, a T junction's too)
function dwRdMiss(it, lx, ly){
  if(it.k === "rd_curve"){ const R = dwRdRun(it), q = R.inv(lx, ly); return q[0] < -0.5 || q[0] > R.len + 0.5 || q[1] > R.C.vL + 0.4 || q[1] < R.C.vR - 0.4; }
  if(it.k === "rd_junc"){ const J = dwRdJunc(it), y = ly - J.oy, w = J.kw + J.sw; return Math.abs(lx) > J.hs + w + Math.max(0, J.r - w) * 0.3 && Math.abs(y) > J.hm + w + Math.max(0, J.r - w) * 0.3; }
  return false;
}
// The road under a point: {it, R, s, v} with s along it and v across it, or null. tol: metres beside it that still count.
function dwRdHost(d, x, y, tol, skip){
  let best = null; (d.items || []).forEach(it => {
    if((it.k !== "rd_road" && it.k !== "rd_curve") || it.id === skip || (it.p || {}).sz === "sym") return; const R = dwRdRun(it), q = _dwrFr(it, d).back(x, y), m = R.inv(q[0], q[1]); if(m[0] < -1 || m[0] > R.len + 1) return;
    const off = Math.max(0, m[1] - R.C.vL, R.C.vR - m[1]); if(off > (tol || 0)) return; if(!best || off < best.off) best = {it, R, s:Math.max(0, Math.min(R.len, m[0])), v:m[1], off};
  }); return best;
}
// Puts a crossing or an entrance on its road at s (and side, for an entrance): width, direction and place.
function _dwrSeat(it, d, H, s, side){
  const R = H.R, C = R.C, F = _dwrFr(H.it, d), ha = (Number(H.it.a) || 0) + R.ang(s), p = it.p = it.p || {}; let w;
  if(it.k === "rd_zeb"){ p.len = dwRound(C.cw, 2); const h = Math.min(R.len / 2, dwRdZeb(it).zw / 2); s = Math.max(h, Math.min(R.len - h, s)); w = F.to(R.at(s, 0)); it.a = dwRound(((ha % 360) + 360) % 360, 2); }
  else {
    const sd = side || 1, o = sd > 0 ? C.h : -C.h; p.ww = dwRound(C.kw + (sd > 0 ? C.sl : C.sr), 2); const E = dwRdEnt(it), h = Math.min(R.len / 2, E.W / 2); s = Math.max(h, Math.min(R.len - h, s)); const e = F.to(R.at(s, o)), a = (ha + 90 * sd) * _dwrT; w = [e[0] + Math.cos(a) * E.D / 2 * F.u, e[1] + Math.sin(a) * E.D / 2 * F.u]; it.a = dwRound((((ha + 90 * sd) % 360) + 360) % 360, 2);
  }
  it.x = dwRound(w[0], 4); it.y = dwRound(w[1], 4); p.on = H.it.id; return true;
}
// Where a crossing or an entrance stands on its road: the point of the carriageway it belongs to
function _dwrFoot(it, d){ const F = _dwrFr(it, d); return it.k === "rd_ent" ? F.to([dwRdEnt(it).x0, 0]) : [Number(it.x) || 0, Number(it.y) || 0]; }
function dwRdSeat(it, d, tol){
  const q = [Number(it.x) || 0, Number(it.y) || 0], f = _dwrFoot(it, d), H = dwRdHost(d, q[0], q[1], tol) || dwRdHost(d, f[0], f[1], tol); if(!H){ if(it.p) delete it.p.on; return false; }
  const m = H.R.inv(..._dwrFr(H.it, d).back(q[0], q[1])); return _dwrSeat(it, d, H, H.s, it.k === "rd_ent" ? (m[1] >= 0 ? 1 : -1) : 0);
}
// Turns and moves a road piece so that its nearest end meets the free end of another. max: how far it may turn.
function dwRdJoin(it, d, tol, max){
  if(!dwRdBig(it)) return false; const mine = dwRdPorts(it, d), oth = []; (d.items || []).forEach(x => { if(x !== it && x.id !== it.id && dwRdBig(x) && (x.p || {}).sz !== "sym") oth.push(...dwRdPorts(x, d)); });
  let b = null; mine.forEach((m, i) => oth.forEach(o => { const D = Math.hypot(m.x - o.x, m.y - o.y), da = _dwrDa(o.a + 180 - m.a); if(D <= tol && Math.abs(da) <= max && (!b || D < b.D)) b = {D, da, i, o}; })); if(!b) return false;
  it.a = dwRound((((Number(it.a) || 0) + b.da) % 360 + 360) % 360, 2); const m = dwRdPorts(it, d)[b.i]; it.x = dwRound(Number(it.x) + b.o.x - m.x, 4); it.y = dwRound(Number(it.y) + b.o.y - m.y, 4); return b.o.it;
}
// The road a crossing or an entrance stands on: the one it was put on while it still lies there, else the one under it.
function dwRdOn(x, d){
  const f = _dwrFoot(x, d), h = (x.p || {}).on && (d.items || []).find(q => q.id === x.p.on && (q.k === "rd_road" || q.k === "rd_curve")), near = q => { const R = dwRdRun(q), m = R.inv(..._dwrFr(q, d).back(f[0], f[1])); return m[0] > -1 && m[0] < R.len + 1 && m[1] < R.C.vL + 0.5 && m[1] > R.C.vR - 0.5; };
  if(h && near(h)) return h; const H = dwRdHost(d, f[0], f[1], 0.3); return H ? H.it : null;
}
// What stands on a road, held by its place along it while the road moves, turns or changes
function _dwrHold(d, id){
  const H0 = (d.items || []).find(x => x.id === id); if(!H0 || (H0.k !== "rd_road" && H0.k !== "rd_curve")) return null; const L = d.items.filter(x => (x.k === "rd_zeb" || x.k === "rd_ent") && dwRdOn(x, d) === H0); if(!L.length) return null; const R = dwRdRun(H0), F = _dwrFr(H0, d);
  return {id, len:R.len, L:L.map(x => { const f = _dwrFoot(x, d), m = R.inv(...F.back(f[0], f[1])); return {x, f, s:m[0], side:m[1] >= 0 ? 1 : -1}; })};
}
function _dwrFollow(d, H, scale){
  if(!H) return; const h = (d.items || []).find(x => x.id === H.id); if(!h) return; const R = dwRdRun(h);
  H.L.forEach(q => { _dwrSeat(q.x, d, {it:h, R}, scale ? q.s * R.len / H.len : q.s, q.side); if(typeof _dwCabFollow === "function") _dwCabFollow(d, new Set([q.x.id]), q.x.x, q.x.y); });
}

// ════════════════════════════════════════════════════════════════════════════
//  The plan
// ════════════════════════════════════════════════════════════════════════════
const DW_RD_PC = {road:"#C3C8CE", edge:"#5F6B76", walk:"#EDEAE3", kerb:"#8A949D", med:"#C9DDB0", w:"#FFFFFF", y:"#F2B705"};
if(typeof dwMdPrims === "function"){
  const _dwrMdPrims = dwMdPrims;
  dwMdPrims = function(it, d, o, col, out){
    if(!dwRdIs(it)) return _dwrMdPrims(it, d, o, col, out);
    if(!it.id || (o && o.sym)) return false; const F = dwMdFoot(it, d); if(!F) return false;
    const L = F.S.site, T = _dwrFr(it, d), C = DW_RD_PC, poly = (q, st, fi, lw, z) => out.push({t:"p", pts:q.flatMap(v => T.to(v)), z:z !== false, st, fi:fi || null, lw}), k = it.k, th = dwTxtH(d), tag = (o && o.label === false) ? "" : (it.tag || "");
    let sub = "";
    if(k === "rd_road" || k === "rd_curve"){
      const S = L.C, n = L.len;
      if(S.sl > 0) poly(L.strip(0, n, S.h + S.kw, S.vL), C.kerb, C.walk, 0.15); if(S.sr > 0) poly(L.strip(0, n, S.vR, -S.h - S.kw), C.kerb, C.walk, 0.15);
      poly(L.strip(0, n, -S.h, S.h), null, C.road, 0.1);
      if(S.kb) [[S.h, S.h + S.kw], [-S.h - S.kw, -S.h]].forEach(q => poly(L.strip(0, n, q[0], q[1]), C.edge, "#DADDDF", 0.18)); else [S.h, -S.h].forEach(v => poly(L.line(0, n, v), C.edge, null, 0.3, false));
      if(S.md > 0) poly(L.strip(0, n, S.mid - S.md / 2, S.mid + S.md / 2), C.edge, (it.p || {}).mg === "pave" ? C.walk : C.med, 0.2);
      L.lines.forEach(q => poly(L.strip(q[0], q[1], q[2] - q[3] / 2, q[2] + q[3] / 2), C.w, C.w, 0.05));
      L.arr.forEach(q => poly(DW_RD_ARR.map(([x, y]) => L.at(q.s + (q.fw ? x : -x), q.v + (q.fw ? y : -y))), C.w, C.w, 0.05));
      sub = `${k === "rd_curve" ? `curve ${dwRound(L.an, 0)}\u00B0, R ${dwRound(L.ra, 1)} m` : dwRound(L.len, 1) + " m"}, ${S.n} \u00D7 ${dwRound(S.lw, 2)} m${S.ow ? ", one way" : ""}`;
    } else if(k === "rd_junc"){
      L.walks.forEach(q => poly(q, C.kerb, C.walk, 0.15)); poly(L.road, null, C.road, 0.1); L.kerbs.forEach(q => poly(q, C.edge, "#DADDDF", 0.18));
      L.bars.forEach(q => poly(q, C.w, C.w, 0.05)); L.stops.forEach(q => poly(q, C.w, C.w, 0.05)); L.mids.forEach(q => { const a = q[0], b = q[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 0.06, ny = (b[0] - a[0]) / l * 0.06; poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], C.w, C.w, 0.05); });
      sub = `${L.X4 ? "crossroads" : "T junction"}, corners R ${dwRound(L.r, 1)} m`;
    } else if(k === "rd_zeb"){
      const h = L.zw / 2; L.bars.forEach(y => poly([[-h, y - 0.25], [h, y - 0.25], [h, y + 0.25], [-h, y + 0.25]], "#9AA3AB", C.w, 0.06));
      if(L.stop) [[1, 1], [-1, -1]].forEach(([a, b]) => poly([[a * (h + 1), b * 0.15], [a * (h + 1.3), b * 0.15], [a * (h + 1.3), b * (L.len / 2 - 0.2)], [a * (h + 1), b * (L.len / 2 - 0.2)]], "#9AA3AB", C.w, 0.06));
      const ho = dwRdOn(it, d), S = ho && dwRdRun(ho).C; if(L.tac && S) [[1, S.sl], [-1, S.sr]].forEach(([a, w]) => { if(w > 0.8) poly([[-h, a * (S.h + S.kw + 0.1)], [h, a * (S.h + S.kw + 0.1)], [h, a * (S.h + S.kw + 0.7)], [-h, a * (S.h + S.kw + 0.7)]], "#B98A00", "#F6D96B", 0.1); });
      sub = "";
    } else if(k === "rd_ent"){
      const x0 = L.x0, xb = x0 + L.ww, x1 = x0 + L.D, w = L.wd / 2, f = w + L.fl;
      poly([[x0, -f], [xb, -w], [x1, -w], [x1, w], [xb, w], [x0, f]], C.edge, L.sf === "asph" ? C.road : L.sf === "conc" ? "#D8DCDE" : "#E4D8C2", 0.25); poly([[x0, -f], [x0, f]], C.edge, null, 0.4, false); if(L.ww > 0) poly([[xb, -w], [xb, w]], C.kerb, null, 0.15, false);
      sub = `entrance ${dwRound(L.wd, 1)} m`;
    }
    if(tag || sub){
      const a = F.a * _dwrT, ca = Math.cos(a), sa = Math.sin(a), u = F.u || dwUpm(d) || 1, at = !it.lp && !it.lo && tag;
      if(at && (k === "rd_road" || k === "rd_curve")){      // along the road in one of its lanes, as a street is named
        const S = L.C, s = it.l1 ? tag : `${tag}   ${sub}`, h = th * 0.9, w = s.length * h * 0.62 / u, v = S.h - S.lw / 2, C0 = (d.items || []).filter(x => x.k === "rd_zeb" && dwRdOn(x, d) === it).map(x => { const b = T.back(Number(x.x) || 0, Number(x.y) || 0); return [L.inv(b[0], b[1])[0], dwRdOf(x).zw / 2 + 0.4]; }), c = L.len * ((w < L.len * 0.42 ? [0.3, 0.7, 0.5, 0.22, 0.78] : [0.5]).find(f => !C0.some(q => Math.abs(q[0] - f * L.len) < q[1] + w / 2)) || (w < L.len * 0.42 ? 0.3 : 0.5));
        if(w < L.len * 0.86 && h / u < S.lw * 0.6){ const p = T.to(L.at(c, v)), r = 90 - (((90 - F.a - L.ang(c)) % 180) + 180) % 180; out.push({t:"x", s, x:p[0], y:p[1], h, r, al:"c", va:"m", co:"#37474F", b:true}); return true; }
      }
      const mid = at && (k === "rd_junc" || k === "rd_ent") && Math.max(tag.length * th * 0.66, (it.l1 ? 0 : sub.length) * th * 0.48) < (k === "rd_junc" ? 1.3 : 2) * Math.min(F.hd, F.hw) * (k === "rd_junc" ? 1 : 2.2) && th * 2.4 < 2 * Math.min(F.hd, F.hw);
      dwLblPair(mid ? Object.assign({}, it, {lo:[0, 0]}) : it, d, {x:F.x, y:F.y, ex:Math.abs(F.hd * ca) + Math.abs(F.hw * sa), ey:Math.abs(F.hd * sa) + Math.abs(F.hw * ca), tag, sub, co:mid ? "#37474F" : col, th}, out);
    }
    return true;
  };
}
// Roads lie on the ground areas, junctions on roads, crossings and entrances on both, whatever was drawn first.
if(typeof dwDrawOrder === "function"){
  const _dwrOrder = dwDrawOrder;
  dwDrawOrder = function(items){
    const L = _dwrOrder(items); if(!L.some(dwRdIs)) return L; const rk = it => it.k === "rd_zeb" || it.k === "rd_ent" ? 3 : it.k === "rd_junc" ? 2 : 1, R = L.filter(dwRdIs).map((it, i) => ({it, i})).sort((a, b) => rk(a.it) - rk(b.it) || a.i - b.i).map(q => q.it), G = L.filter(it => !dwRdIs(it) && dwDrawRank(it) === 0);
    return G.concat(R, L.filter(it => !dwRdIs(it) && dwDrawRank(it) !== 0));
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  Properties
// ════════════════════════════════════════════════════════════════════════════
const _dwrCl = [["", "Automatic"], ["dash", "Dashed"], ["solid", "One solid line"], ["double", "Double solid line"], ["none", "None"]];
function dwRdHTML(it){
  const p = it.p || {}, L = dwRdOf(it), k = it.k, sec = (t, h, note) => `<div class="dw-sec"><div class="dw-sh">${t}</div>${h}${note ? `<div class="dw-note">${note}</div>` : ""}</div>`;
  if(k === "rd_road" || k === "rd_curve"){
    const S = L.C, cross = `<div class="dw-grid2">${_dwsNum("p.n", "Lanes in all", p.n, S.n)}${_dwsNum("p.lw", "Lane width (m)", p.lw, S.lw)}
      ${_dwFld("Traffic", _dwSel("p.ow", S.ow ? "1" : "", [["", "Two ways"], ["1", "One way"]], true))}${S.ow ? "" : _dwsNum("p.md", "Median (m)", p.md, 0)}
      ${_dwsNum("p.sl", "Left sidewalk (m)", p.sl, 2)}${_dwsNum("p.sr", "Right sidewalk (m)", p.sr, 2)}
      ${S.ow ? "" : _dwFld("Centre line", _dwSel("p.cl", p.cl || "", _dwrCl, true))}${S.md > 0 ? _dwFld("Median is", _dwSel("p.mg", p.mg || "", [["", "Planted"], ["pave", "Paved"]], true)) : ""}</div>
      <div class="dw-tgs">${_dwChkF("p.kb", S.kb, "Kerbs")}${_dwChkF("p.el", S.el, "Edge lines")}${_dwChkF("p.ar", p.ar == null ? S.ow : !!p.ar, "Lane arrows")}${_dwChkF("p.cars", !!p.cars, "Cars for scale (3D)")}</div>`;
    return sec(k === "rd_curve" ? "Road curve" : "Road", `<div class="dw-grid2">${k === "rd_curve" ? `${_dwsNum("p.an", "Turns by (\u00B0)", p.an, 90)}${_dwsNum("p.ra", "Radius to the middle (m)", p.ra, 15)}${_dwFld("Turns to the", _dwSel("p.tr", p.tr || "", [["", "Left"], ["r", "Right"]], true))}` : _dwsNum("p.len", "Length (m)", p.len, 30)}</div>${cross}
      ${_dwsKv([["Carriageway", `${dwRound(S.cw, 2)} m`], ["Over all", `${dwRound(S.W, 2)} m`], ["Asphalt", `${dwRound(L.area, 1)} m\u00B2`], L.walk > 0 ? ["Sidewalks", `${dwRound(L.walk, 1)} m\u00B2`] : null, L.kerb > 0 ? ["Kerb", `${dwRound(L.kerb, 1)} m`] : null])}`,
      "Put its end near the end of another road, a curve or a junction and they join. Drag the round ends to change the length. A zebra crossing and a plot entrance go on it and stay with it. Traffic keeps to the right. Sizes are typical: the road authority decides.");
  }
  if(k === "rd_junc") return sec("Road junction", `<div class="dw-grid2">${_dwFld("Kind", _dwSel("p.jt", L.X4 ? "x" : "", [["", "T junction"], ["x", "Crossroads"]], true))}${_dwsNum("p.cr", "Corner radius (m)", p.cr, 6)}
      ${_dwsNum("p.n", "Lanes, main road", p.n, 2)}${_dwsNum("p.lw", "Lane width, main (m)", p.lw, 3.5)}${_dwsNum("p.sn", "Lanes, side road", p.sn, 2)}${_dwsNum("p.slw", "Lane width, side (m)", p.slw, L.M.lw)}
      ${_dwsNum("p.sw", "Sidewalks (m)", p.sw, 2)}${_dwsNum("p.al", "Arms beyond the corner (m)", p.al, 5.5)}</div><div class="dw-tgs">${_dwChkF("p.zx", L.zeb, "Zebra crossings")}${_dwChkF("p.kb", L.kw > 0, "Kerbs")}</div>
      ${_dwsKv([["Size", `${dwRound(L.D, 1)} \u00D7 ${dwRound(L.W, 1)} m`], ["Asphalt", `${dwRound(L.area, 1)} m\u00B2`], ["Sidewalks", `${dwRound(L.walk, 1)} m\u00B2`]])}`, "The main road runs along the item's direction; the side road comes in from its left. Roads put near its arms join them. A corner of 6 m suits cars and vans; 10\u201312 m suits buses and trucks.");
  if(k === "rd_zeb") return sec("Zebra crossing", `<div class="dw-grid2">${_dwsNum("p.zw", "Width of the crossing (m)", p.zw, 3)}${p.on ? "" : _dwsNum("p.len", "Across the road (m)", p.len, 7)}</div><div class="dw-tgs">${_dwChkF("p.tac", L.tac, "Dropped kerbs and tactile paving")}${_dwChkF("p.stp", L.stop, "Stop lines")}</div>${_dwsKv([["Stripes", `${L.n} \u00D7 0.5 m`]])}`, p.on ? "It stands on its road: it takes the road's width and direction, and moves with it." : "Put it on a road: it takes the road's width and direction by itself.");
  return sec("Plot entrance", `<div class="dw-grid2">${_dwsNum("p.wd", "Clear width (m)", p.wd, 6)}${_dwsNum("p.fl", "Splay each side (m)", p.fl, 1)}${_dwsNum("p.ex", "Driveway inside the plot (m)", p.ex, 4)}${_dwFld("Surface", _dwSel("p.sf", L.sf, Object.keys(DW_RD_ENT).map(q => [q, DW_RD_ENT[q]]), true))}${p.on ? "" : _dwsNum("p.ww", "Across the sidewalk (m)", p.ww, 2.15)}</div>${_dwsKv([["Dropped kerb", `${dwRound(L.wd + 2 * L.fl, 1)} m`], ["Surface", `${dwRound(L.area, 1)} m\u00B2`]])}`,
    (p.on ? "It stands on its road's edge and moves with it; drag it along the road, or to its other side." : "Put it on the edge of a road: the kerb and the sidewalk are lowered there.") + " 3.5 m suits one car, 6 m two cars passing, 8\u201310 m trucks. A gate goes at its inner end.");
}
if(typeof dwMdHTML === "function"){ const _dwrMdHTML = dwMdHTML; dwMdHTML = function(it){ return dwRdIs(it) ? dwRdHTML(it) : _dwrMdHTML(it); }; }

// ════════════════════════════════════════════════════════════════════════════
//  BOQ, checks, Excel
// ════════════════════════════════════════════════════════════════════════════
function dwRdBoq(it, d, add0){
  const sys = DW_SYS.road.lb, L = dwRdOf(it), k = it.k, p = it.p || {}, add = (t, un, q) => { if(q > 0) add0("road|" + t + "|" + un, ["", t, "", sys, un, q]); };
  const road = a => add("Road: asphalt 50 mm wearing course and 70 mm binder course on 300 mm granular base", "m\u00B2", dwRound(a, 1)), kerb = m => add("Kerb, precast concrete 150 \u00D7 300 mm, on concrete bed", "m", dwRound(m, 1)), walk = a => add("Sidewalk paving 60 mm on 30 mm sand bed and 100 mm sub-base", "m\u00B2", dwRound(a, 1)), line = m => add("Road marking, line 120 mm, thermoplastic with glass beads", "m", dwRound(m, 0)), sq = a => add("Road marking, crossings, stop lines and arrows, thermoplastic", "m\u00B2", dwRound(a, 1));
  if(k === "rd_road" || k === "rd_curve"){
    // what an entrance or a crossing takes out of the kerb and the sidewalk is ordered with it
    let ko = 0, wo = 0; (d && d.items || []).forEach(x => { if(x.k !== "rd_ent" && x.k !== "rd_zeb" || dwRdOn(x, d) !== it) return; if(x.k === "rd_ent"){ const E = dwRdEnt(x); ko += E.W; wo += (E.wd + E.fl) * Math.max(0, E.ww - L.C.kw); } if(x.k === "rd_zeb" && dwRdZeb(x).tac){ const Z = dwRdZeb(x), sides = (L.C.sl > 0.8 ? 1 : 0) + (L.C.sr > 0.8 ? 1 : 0); if(L.C.kb) ko += Z.zw * sides; wo += Z.zw * 0.6 * sides; } });
    road(L.area); kerb(Math.max(0, L.kerb - (L.C.kb ? ko : 0))); walk(Math.max(0, L.walk - wo)); line(L.lineM); sq(L.arr.length * 0.6); if(L.mdA > 0) add((p.mg === "pave" ? "Median, paved" : "Median, topsoil 300 mm and planting"), "m\u00B2", dwRound(L.mdA, 1)); return true;
  }
  if(k === "rd_junc"){ road(L.area); kerb(L.kerb); walk(L.walk); line(L.lineM); sq(L.barA + L.stopM * 0.3); return true; }
  if(k === "rd_zeb"){ sq(L.area + (L.stop ? (L.len - 0.7) * 0.3 : 0)); const h = d ? dwRdOn(it, d) : null, S = h ? dwRdRun(h).C : null; if(L.tac && S){ const n = (S.sl > 0.8 ? 1 : 0) + (S.sr > 0.8 ? 1 : 0); if(S.kb) add("Dropped kerb, precast concrete, with transition kerbs", "m", dwRound(n * L.zw, 1)); add("Tactile paving 600 mm, yellow", "m\u00B2", dwRound(n * L.zw * 0.6, 1)); } return true; }
  if(k === "rd_ent"){ add("Dropped kerb, precast concrete, with transition kerbs", "m", dwRound(L.W, 1)); add(L.sf === "asph" ? "Driveway: asphalt 50 mm on 200 mm sub-base" : L.sf === "conc" ? "Driveway: concrete 150 mm, mesh reinforced" : "Driveway: interlock paving 80 mm on 30 mm sand bed and 200 mm sub-base", "m\u00B2", dwRound(L.area, 1)); return true; }
  return false;
}
if(typeof dwCbItemBoq === "function"){ const _dwrItemBoq = dwCbItemBoq; dwCbItemBoq = function(it, d, add){ return dwRdIs(it) && dwRdBoq(it, d, add) ? true : _dwrItemBoq(it, d, add); }; }
function dwRdChecks(d){
  const out = [], u = d && dwUpm(d); if(!u) return out; const I = (d.items || []).filter(it => dwRdIs(it) && (it.p || {}).sz !== "sym"); if(!I.length) return out;
  const m = (d.walls || []).length || (d.rooms || []).length ? dwArchModel(d) : null, P = (it, x, y, t, msg) => out.push({x, y, ids:[it.id], t, m:msg});
  I.forEach(it => {
    const x = Number(it.x) || 0, y = Number(it.y) || 0, tag = it.tag || DW_KINDS[it.k].lb.split(" (")[0], F = _dwrFr(it, d);
    if(it.k === "rd_road" || it.k === "rd_curve"){
      const R = dwRdRun(it), S = R.C, n = Math.min(60, Math.max(4, Math.ceil(R.len / 3)));
      if(m){ let hit = null; for(let i = 0; i <= n && !hit; i++) for(const v of [-S.h, 0, S.h]){ const w = F.to(R.at(R.len * i / n, v)); if(_dwsInBld(d, w[0], w[1], m)){ hit = w; break; } } if(hit) P(it, hit[0], hit[1], `${tag} goes through a building.`, "Move the road clear of the walls, or make it shorter."); }
      if(S.lw < 3) P(it, x, y, `${tag} has lanes of ${dwRound(S.lw, 2)} m.`, "Lanes are usually 3.0\u20133.65 m; trucks and buses need 3.5 m.");
      [["left", S.sl], ["right", S.sr]].forEach(([t, w]) => { if(w > 0 && w < 1.2) P(it, x, y, `The ${t} sidewalk of ${tag} is ${dwRound(w, 2)} m wide.`, "1.5 m lets two people pass, 1.8\u20132.0 m a wheelchair and a person."); });
      if(R.cv && R.ra - S.h < 6) P(it, x, y, `${tag}: the inner edge turns round ${dwRound(R.ra - S.h, 1)} m.`, "Cars need about 6 m, delivery trucks 9\u201312 m.");
      // two roads across each other with no junction
      I.forEach(o => { if(o.id <= it.id || (o.k !== "rd_road" && o.k !== "rd_curve")) return; const Q = dwRdRun(o), G = _dwrFr(o, d); for(let i = 1; i < n; i++){ const w = F.to(R.at(R.len * i / n, 0)), b = G.back(w[0], w[1]), q = Q.inv(b[0], b[1]); if(q[0] > 1 && q[0] < Q.len - 1 && Math.abs(q[1]) < Q.C.h * 0.6){ P(it, w[0], w[1], `${tag} and ${o.tag || "another road"} cross with no junction.`, "End them there and put a Road junction between them."); break; } } });
    } else if((it.k === "rd_zeb" || it.k === "rd_ent") && !dwRdOn(it, d)) P(it, x, y, `${tag} is on no road.`, it.k === "rd_zeb" ? "Drag it onto a road: it takes the road's width and direction." : "Drag it to the edge of a road, so the kerb is lowered there.");
  });
  return out;
}
if(typeof dwClashes === "function"){
  const _dwrClashes = dwClashes;
  dwClashes = function(d){ const out = _dwrClashes.apply(this, arguments); try{ dwRdChecks(d).forEach(c => { const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, c.x, c.y) : null; out.push({k:"check", x:c.x, y:c.y, ids:c.ids, t:c.t, m:c.m, n:out.length + 1, room:r ? dwRoomLabel(r) : ""}); }); }catch(e){ console.warn("road checks", e); } return out; };
}
if(typeof dwArchSheets === "function"){
  const _dwrSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dwrSheets.apply(this, arguments);
    try{
      const rows = [], tot = {a:0, w:0, k:0}; (d.items || []).filter(dwRdIs).forEach(it => {
        const L = dwRdOf(it), t = it.tag || "", nm = DW_KINDS[it.k].lb.split(" (")[0], h = it.k === "rd_zeb" || it.k === "rd_ent" ? dwRdOn(it, d) : null;
        if(it.k === "rd_road" || it.k === "rd_curve"){ const S = L.C; tot.a += L.area; tot.w += L.walk; tot.k += L.kerb; rows.push([nm, t, it.k === "rd_curve" ? `${dwRound(L.an, 0)}\u00B0, radius ${dwRound(L.ra, 1)} m, to the ${L.left ? "left" : "right"}` : `${dwRound(L.len, 1)} m long`, `${S.n} \u00D7 ${dwRound(S.lw, 2)} m${S.ow ? ", one way" : ""}${S.md > 0 ? `, median ${dwRound(S.md, 1)} m` : ""}`, dwRound(L.area, 1), dwRound(L.walk, 1), dwRound(L.kerb, 1), `sidewalks ${dwRound(S.sl, 2)} / ${dwRound(S.sr, 2)} m`]); }
        else if(it.k === "rd_junc"){ tot.a += L.area; tot.w += L.walk; tot.k += L.kerb; rows.push([nm, t, L.X4 ? "Crossroads" : "T junction", `main ${L.M.n} \u00D7 ${dwRound(L.M.lw, 2)} m, side ${L.S.n} \u00D7 ${dwRound(L.S.lw, 2)} m`, dwRound(L.area, 1), dwRound(L.walk, 1), dwRound(L.kerb, 1), `corners ${dwRound(L.r, 1)} m${L.zeb ? ", zebra crossings" : ""}`]); }
        else if(it.k === "rd_zeb") rows.push([nm, t, `${dwRound(L.len, 1)} \u00D7 ${dwRound(L.zw, 1)} m`, `${L.n} stripes`, "", "", "", h ? "on " + (h.tag || "its road") : "check: on no road"]);
        else rows.push([nm, t, `${dwRound(L.wd, 1)} m wide, ${dwRound(L.D, 1)} m deep`, DW_RD_ENT[L.sf], dwRound(L.area, 1), "", "", h ? "on " + (h.tag || "its road") : "check: on no road"]);
      });
      if(!rows.length) return; rows.push(["In all", "", "", "", dwRound(tot.a, 1), dwRound(tot.w, 1), dwRound(tot.k, 1), "roads and junctions"]); dwRdChecks(d).forEach(c => rows.push(["Check", "", c.t, "", "", "", "", c.m]));
      sheet("Roads", "Roads round the building (typical sizes \u2014 the road authority decides)", ["Item", "Tag", "Size", "Lanes / surface", "Surface (m\u00B2)", "Sidewalk (m\u00B2)", "Kerb (m)", "Detail"], rows);
    }catch(e){ console.warn("roads sheet", e); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  What stands round a building, for every view
// ════════════════════════════════════════════════════════════════════════════
// Ground, trees, fences, car parks, roads, light poles, drive-thru lanes: outside work, not a device in a room
function dwOutdoor(it){ const K = it && dwKind(it.k); return !!K && (K.sys === "road" || K.sys === "site" || K.sys === "pk" || it.k === "lt_pole" || it.k === "dt_lane"); }
// The four corners of an item's place on the plan, turned as it is (drawing units); its point when it has no size
function dwItemCorners(it, d){
  const x = Number(it.x) || 0, y = Number(it.y) || 0; let F = null; try{ F = typeof dwMdFoot === "function" ? dwMdFoot(it, d) : null; }catch(e){}
  if(!F || !(F.hd > 0) || !(F.hw > 0)) return [[x, y]];
  const a = (Number(it.a) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), h = F.hd, w = F.hw; return [[-h, -w], [h, -w], [h, w], [-h, w]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]);
}
// How high a point lies on a road: its asphalt or its sidewalk, above the ground under it. 0 beside every road.
const _dwrGz0 = typeof dwSiteGroundZ === "function" ? dwSiteGroundZ : () => 0;
function dwRdTopAt(d, x, y){
  let z = 0; (d.items || []).forEach(it => { if(!dwRdBig(it) || (it.p || {}).sz === "sym") return; const q = _dwrFr(it, d).back(x, y), L = dwRdOf(it); let t = 0;
    if(it.k === "rd_junc"){ const c = [q[0], q[1]]; if(_dwInPoly(c[0], c[1], L.road.flat())) t = DW_RD_Z; else if(L.walks.some(p => _dwInPoly(c[0], c[1], p.flat()))) t = DW_RD_Z + DW_RD_KH - 0.01; }
    else { const m = L.inv(q[0], q[1]); if(m[0] >= 0 && m[0] <= L.len && m[1] <= L.C.vL && m[1] >= L.C.vR) t = Math.abs(m[1]) <= L.C.h ? DW_RD_Z : DW_RD_Z + DW_RD_KH - 0.01; }
    if(t) z = Math.max(z, _dwrGz0(it, d) + t); });
  return z;
}
if(typeof dwSiteGroundZ === "function"){
  dwSiteGroundZ = function(it, d){ const z = _dwrGz0(it, d); if(!it || !d || !Array.isArray(d.items) || dwRdIs(it) || !d.items.some(dwRdBig)) return z; return Math.max(z, dwRdTopAt(d, Number(it.x) || 0, Number(it.y) || 0)); };
  const _dwrGt0 = dwSiteGroundTop;
  dwSiteGroundTop = function(d, p){ let z = _dwrGt0(d, p); if(!d || !(d.items || []).some(dwRdBig)) return z; for(let i = 2; i < (p || []).length; i += 2) for(let k = 0; k <= 12; k++) z = Math.max(z, dwRdTopAt(d, p[i - 2] + (p[i] - p[i - 2]) * k / 12, p[i - 1] + (p[i + 1] - p[i - 1]) * k / 12)); return z; };
}

// ════════════════════════════════════════════════════════════════════════════
//  3D
// ════════════════════════════════════════════════════════════════════════════
function _dw3rKit(K, g){
  const flat = q => q.flat(), M = {as:dwRlSurf(K, "asph", "#55585D"), kb:dwRlSurf(K, "kerb", "#C4C6C7"), wk:dwRlSurf(K, "path", "#BFB6A6"), gr:dwRlSurf(K, "grass", "#6E9F45"), w:dwRlSurf(K, "paint", "#F3F4F2"), y:dwRlSurf(K, "paint", "#E3B12F")};
  // an outline lifted from z0 to z1 (its box where the 3D library is not there)
  const ext = (q, z0, z1, c) => { if(K.ext) return K.ext(g, 0, 0, 0, flat(q), z0, z1, c, {b:0}); const X = q.map(p => p[0]), Y = q.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); return K.box(g, (x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, c); };
  // a strip whose top falls from one side to the other: at(s, v), z at v0 and at v1
  const slope = (R, s0, s1, v0, v1, z0, z1, c) => { if(v0 > v1){ [v0, v1] = [v1, v0]; [z0, z1] = [z1, z0]; } if(!K.loft) return ext(R.strip(s0, s1, v0, v1), 0, Math.max(z0, z1), c); const n = R.st(s0, s1), rg = []; for(let i = 0; i <= n; i++){ const s = s0 + (s1 - s0) * i / n, a = R.at(s, v0), b = R.at(s, v1); rg.push([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], z1], [a[0], a[1], z0]]); } return K.loft(g, 0, 0, 0, "rs" + JSON.stringify(rg.map(r => r.map(q => q.map(v => Math.round(v * 1e3))))), rg, c, {crease:0.5}); };
  return {M, ext, slope};
}
function _dw3rRun(K, it, d){
  const R = dwRdRun(it), C = R.C, g = new THREE.Group(), {M, ext, slope} = _dw3rKit(K, g), z = DW_RD_Z, zk = z + DW_RD_KH, zw = zk - 0.01, L = R.len, step = R.cv ? L : 60;
  const run = (s0, s1, v0, v1, a, b, c) => { for(let s = s0; s < s1 - 1e-6; s += step) ext(R.strip(s, Math.min(s1, s + step), v0, v1), a, b, c); };
  run(0, L, -C.h, C.h, 0, z, M.as);
  // each side in pieces: lowered at a crossing, open at an entrance
  const on = (d.items || []).filter(x => (x.k === "rd_zeb" || x.k === "rd_ent") && dwRdOn(x, d) === it);
  [[1, C.h, C.vL, C.sl], [-1, -C.h, C.vR, C.sr]].forEach(([sd, v0, v1, w]) => {
    const vk = v0 + sd * C.kw, cut = [];
    on.forEach(x => { const f = _dwrFoot(x, d), m = R.inv(..._dwrFr(it, d).back(f[0], f[1])); if(x.k === "rd_ent"){ if((m[1] >= 0 ? 1 : -1) === sd){ const h = dwRdEnt(x).W / 2; cut.push([m[0] - h, m[0] + h, "e"]); } } else { const Z = dwRdZeb(x); if(Z.tac && w > 0.8) cut.push([m[0] - Z.zw / 2, m[0] + Z.zw / 2, "z"]); } });
    cut.sort((a, b) => a[0] - b[0]); let s = 0; const full = (a, b) => { if(!(b - a > 0.01)) return; if(C.kw > 0) run(a, b, Math.min(v0, vk), Math.max(v0, vk), 0, zk, M.kb); if(w > 0) run(a, b, Math.min(vk, v1), Math.max(vk, v1), 0, zw, M.wk); };
    cut.forEach(([a, b, t]) => { a = Math.max(s, a); b = Math.min(L, b); if(!(b > a)) return; full(s, a); s = b; if(t === "e") return;
      const r = Math.min(1.2, w), vr = vk + sd * r; if(C.kw > 0) run(a, b, Math.min(v0, vk), Math.max(v0, vk), 0, z + 0.012, M.kb); slope(R, a, b, vk, vr, z + 0.012, zw, M.wk); if(w > r) run(a, b, Math.min(vr, v1), Math.max(vr, v1), 0, zw, M.wk);
      slope(R, a + 0.05, b - 0.05, vk + sd * 0.1, vk + sd * 0.7, z + 0.012 + (zw - z - 0.012) * 0.1 / r + 0.006, z + 0.012 + (zw - z - 0.012) * 0.7 / r + 0.006, M.y); });
    full(s, L);
  });
  if(C.md > 0){ const a = C.mid - C.md / 2, b = C.mid + C.md / 2, k = Math.min(0.15, C.md / 3), pv = (it.p || {}).mg === "pave"; run(0, L, a, a + k, 0, zk, M.kb); run(0, L, b - k, b, 0, zk, M.kb); run(0, L, a + k, b - k, 0, pv ? zw : zw + 0.01, pv ? M.wk : M.gr);
    if(!pv && C.md >= 1.2 && typeof _dw3sShrub === "function"){ const n = Math.min(60, Math.floor(L / 3)); for(let i = 0; i < n; i++){ const q = R.at(L * (i + 0.5) / n, C.mid), w = Math.min(1.1, C.md * 0.55), sh = _dw3sShrub(K, w, w * 0.85, i % 3 ? "#5E8C3F" : "#6F9A4A"); if(sh){ sh.position.set(q[0], q[1], zw); g.add(sh); } } } }
  R.lines.forEach(q => run(q[0], q[1], q[2] - q[3] / 2, q[2] + q[3] / 2, z - 0.01, z + 0.006, M.w));
  R.arr.forEach(q => ext(DW_RD_ARR.map(([x, y]) => R.at(q.s + (q.fw ? x : -x), q.v + (q.fw ? y : -y))), z - 0.01, z + 0.006, M.w));
  if((it.p || {}).cars && typeof _dw3sCar === "function"){
    const col = ["#E8EAEC", "#2F3B45", "#8E979F", "#A3282A", "#1F4E79", "#D9D4C7"], rnd = i => { const v = Math.sin(i * 127.1 + L) * 43758.5; return v - Math.floor(v); }; let n = 0;
    C.lanes.forEach((l, j) => { for(let s = 6 + rnd(j + 1) * 10; s < L - 4 && n < 24; s += 13 + rnd(n + 7) * 16){ const q = R.at(s, l.v), c = _dw3sCar(K, col[Math.floor(rnd(n + 31) * col.length)], rnd(n + 53) > 0.7 ? "suv" : "car"); if(!c) break; const e = new THREE.Group(); e.position.set(q[0], q[1], z); if(e.rotation) e.rotation.z = (R.ang(s) + (l.fw ? 0 : 180)) * _dwrT; e.add(c); g.add(e); n++; } });
  }
  return g;
}
function _dw3rJunc(K, it){
  const J = dwRdJunc(it), g = new THREE.Group(), {M, ext} = _dw3rKit(K, g), z = DW_RD_Z, zk = z + DW_RD_KH;
  ext(J.road, 0, z, M.as); J.kerbs.forEach(q => ext(q, 0, zk, M.kb)); J.walks.forEach(q => ext(q, 0, zk - 0.01, M.wk)); J.bars.concat(J.stops).forEach(q => ext(q, z - 0.01, z + 0.006, M.w));
  J.mids.forEach(q => { const a = q[0], b = q[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 0.06, ny = (b[0] - a[0]) / l * 0.06; ext([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], z - 0.01, z + 0.006, M.w); }); return g;
}
function _dw3rZeb(K, it){
  const Z = dwRdZeb(it), g = new THREE.Group(), {M, ext} = _dw3rKit(K, g), z = DW_RD_Z, h = Z.zw / 2, box = (x0, x1, y0, y1) => ext([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z - 0.01, z + 0.006, M.w);
  Z.bars.forEach(y => box(-h, h, y - 0.25, y + 0.25)); if(Z.stop){ box(h + 1, h + 1.3, 0.15, Z.len / 2 - 0.2); box(-h - 1.3, -h - 1, -Z.len / 2 + 0.2, -0.15); } return g;
}
function _dw3rEnt(K, it){
  const E = dwRdEnt(it), g = new THREE.Group(), {M, ext} = _dw3rKit(K, g), z = DW_RD_Z, zw = z + DW_RD_KH - 0.01, c = E.sf === "asph" ? M.as : dwRlSurf(K, E.sf === "conc" ? "conc" : "pave", E.sf === "conc" ? "#BFBFB8" : "#B9A78C"), x0 = E.x0, xb = x0 + E.ww, x1 = x0 + E.D, w = E.wd / 2, f = w + E.fl, k = Math.min(DW_RD_KW, E.ww), ze = z + 0.012;
  if(!K.loft){ K.box(g, 0, 0, 0, E.D, E.wd, zw, c); return g; }
  const rg = (x, y, t) => [[x, -y, 0], [x, y, 0], [x, y, t], [x, -y, t]], fw = E.ww > k ? f - E.fl * k / E.ww : f, L = (key, r, m) => K.loft(g, 0, 0, 0, "re" + key + [x0, xb, x1, w, f].map(v => v.toFixed(3)).join(), r, m, {crease:0.5});
  if(k > 0) L("k", [rg(x0, f, ze), rg(x0 + k, f, ze)], M.kb); const zi = ze + 0.002;
  if(E.ww > k) L("a", [rg(x0 + k, fw, zi), rg(xb, w, zw)], c); if(E.ex > 0) L("b", [rg(xb, w, E.ww > k ? zw : ze), rg(x1, w, 0.02)], c);
  // the sidewalk falls to it on both sides
  if(E.fl > 0.05 && E.ww > k) [1, -1].forEach(s => { const a = [x0 + k, s * f], b = [xb, s * f], q = [xb, s * w], a1 = [x0 + k, s * fw], P = [], I = [], v = (p, t) => { P.push(p[0], p[1], t); return P.length / 3 - 1; }, tri = (i, j, m) => s > 0 ? I.push(i, m, j) : I.push(i, j, m); /* v370: facing up: they faced the ground, so a hole showed in the sidewalk beside every entrance */ const A = v(a, zi), B = v(b, zw), C = v(q, zw), D = v(a1, zi); tri(D, A, B); tri(D, B, C); const m = new THREE.Mesh(_rlGeo(P, I, 0.5), M.wk); m.receiveShadow = true; g.add(m); });
  return g;
}
if(typeof dw3MdItem === "function"){
  const _dwrMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    if(!dwRdIs(it) || (it.p || {}).sz === "sym" || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return _dwrMdItem(root, it, X, Y, mat);
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null; if(!d) return false; let g = null; const K = _dw3MdKit(mat);
    try{ g = it.k === "rd_junc" ? _dw3rJunc(K, it) : it.k === "rd_zeb" ? _dw3rZeb(K, it) : it.k === "rd_ent" ? _dw3rEnt(K, it) : _dw3rRun(K, it, d); }catch(e){ console.warn("road 3d", e); g = null; } if(!g) return _dwrMdItem(root, it, X, Y, mat);
    const h = it.k === "rd_zeb" || it.k === "rd_ent" ? dwRdOn(it, d) : null, z = _dwrGz0(h || it, d);
    g.position.set(X(Number(it.x) || 0), Y(Number(it.y) || 0), z); if(g.rotation) g.rotation.z = (Number(it.a) || 0) * _dwrT; root.add(g); return true;
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  The surroundings on the drawn elevations of a building (70): trees, hedges,
//  fences, gates, carports and light poles as light outlines, those behind the
//  building hidden by it. They leave the size of the drawing as it was, and go
//  with the devices when those are switched off.
// ════════════════════════════════════════════════════════════════════════════
function dwOutFace(d, X, A, zk, put, D){
  const u = dwUpm(d) || 1, L = "#7E8A99", GR = "#9DB48B", GF = "#DDE9D3", back = Math.max(...D.Q.map(q => q.t), -Infinity);
  (d.items || []).forEach(it => {
    if(!dwOutdoor(it) || (it.p || {}).sz === "sym") return; const k = it.k; if(!/^(site_(tree|shrub|hedge|fence|gate|planter|fountain)|pk_cp|lt_pole)$/.test(k)) return;
    const a = (Number(it.a) || 0) * _dwrT, c = Math.cos(a), n = Math.sin(a), at = (x, y) => { const wx = X.X(Number(it.x) + (x * c - y * n) * u), wy = X.Y(Number(it.y) + (x * n + y * c) * u); return [A.s(wx, wy), A.t(wx, wy)]; }, sys = dwSysOf(it);
    const S = k === "lt_pole" || k === "site_tree" ? null : dwMdSize(it), F = [];
    let op = 0.8;                                    // what stands before the building lets it be seen
    const show = (t, s0, s1, fn) => put(t, (G, o) => {
      if(o.dev === false || (o.sys && o.sys[sys] === false)) return; const m = Math.min(4, (o.mg || 5) * 0.5), lo = D.s0 - m, hi = D.s1 + m; if(s1 < lo + 0.05 || s0 > hi - 0.05) return;
      const f = G.xf, x0 = f.X(lo), x1 = f.X(hi), y0 = f.Y(-0.15), y1 = f.Y(D.top + 1.1); op = t < back ? 0.25 : 0.8; G.P.clip(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); fn(G, lo, hi); G.P.unclip();
    });
    const crown = (G, s, z0, z1, w) => { const o = []; for(let i = 0; i < 40; i++){ const q = i / 40 * Math.PI * 2, r = 1 + 0.05 * Math.sin(q * 5 + s) + 0.03 * Math.cos(q * 9); o.push(s + Math.cos(q) * r * w / 2, (z0 + z1) / 2 + Math.sin(q) * r * (z1 - z0) / 2); } G.poly(o, GF, GR, 0.18, {op}); };
    if(k === "site_tree"){
      const R = dwSiteTreeRow(it); R.off.forEach(o => { const q = at(o, 0), H = R.H, w = R.cw; show(q[1], q[0] - w / 2, q[0] + w / 2, G => {
        const tk = Math.max(0.1, R.T.t * 0.7) / 2, zt = zk + H * (R.tt === "palm" || R.tt === "fan" ? 0.82 : 0.38); G.poly([q[0] - tk, zk, q[0] + tk, zk, q[0] + tk * 0.7, zt, q[0] - tk * 0.7, zt], "#EDE6DC", "#B7A58C", 0.13, {op});
        if(R.tt === "palm" || R.tt === "fan"){ const V = []; for(let i = 0; i < 11; i++){ const v = Math.PI * (i / 10) , r = w / 2, x = Math.cos(v) * r, y = Math.sin(v) * r * 0.55; V.push([q[0], zt, q[0] + x * 0.6, zt + y * 0.95 + r * 0.18, q[0] + x, zt + y - r * 0.12]); } G.segs(V, GR, 0.25); }
        else if(R.tt === "cyp" || R.tt === "pine"){ const p = R.tt === "cyp" ? [[0, 0.06], [0.42, 0.14], [0.5, 0.35], [0.34, 0.7], [0, 1]] : [[0, 0.12], [0.5, 0.14], [0.3, 0.42], [0.38, 0.44], [0.2, 0.7], [0.26, 0.72], [0, 1]], P = []; p.forEach(v => P.push(q[0] + v[0] * w, zk + v[1] * H)); p.slice().reverse().forEach(v => { if(v[0]) P.push(q[0] - v[0] * w, zk + v[1] * H); }); G.poly(P, GF, GR, 0.18, {op}); }
        else crown(G, q[0], zk + H * 0.28, zk + H, w);
      }); }); return;
    }
    if(k === "lt_pole"){ const Z = dwMdSize(it), o = Z.o || {}, H = Z.H / 1000, q = at(0, 0), e = at((o.arm || 0) + 0.3, 0), b = at(-(o.arm || 0) - 0.3, 0); show(q[1], Math.min(q[0], e[0], b[0]) - 0.3, Math.max(q[0], e[0], b[0]) + 0.3, G => { G.line([q[0], zk, q[0], zk + H], L, 0.3); if(o.arm){ G.line([q[0], zk + H - 0.1, e[0], zk + H + 0.1], L, 0.25); if(o.n > 1) G.line([q[0], zk + H - 0.1, b[0], zk + H + 0.1], L, 0.25); } else G.line([q[0] - 0.4, zk + H, q[0] + 0.4, zk + H], L, 0.3); }); return; }
    const hd = S.D / 2000, hw = S.W / 2000, H = S.H / 1000; [[-hd, -hw], [hd, -hw], [hd, hw], [-hd, hw]].forEach(v => F.push(at(v[0], v[1]))); const s0 = Math.min(...F.map(v => v[0])), s1 = Math.max(...F.map(v => v[0])), t = F.reduce((q, v) => q + v[1], 0) / 4; if(s1 - s0 < 0.04) return;
    if(k === "site_shrub") return show(t, s0, s1, G => crown(G, (s0 + s1) / 2, zk, zk + H, s1 - s0));
    if(k === "site_hedge") return show(t, s0, s1, (G, lo, hi) => G.rect(Math.max(s0, lo), Math.min(s1, hi), zk, zk + H, GF, GR, 0.18, {op}));
    if(k === "site_planter" || k === "site_fountain") return show(t, s0, s1, G => { const h = k === "site_fountain" ? Math.min(0.55, H) : H; G.rect(s0, s1, zk, zk + h, "#EEF1F4", L, 0.15, {op:Math.max(op, 0.5)}); if(k === "site_fountain" && H > 1) G.line([(s0 + s1) / 2, zk + h, (s0 + s1) / 2, zk + H], "#8DB4CF", 0.2); });
    if(k === "site_fence" || k === "site_gate") return show(t, s0, s1, (G, lo, hi) => {
      const Q = k === "site_fence" ? dwSiteFence(it) : null, a0 = Math.max(s0, lo), a1 = Math.min(s1, hi), solid = Q && Q.wall ? (Q.T.rail || Q.H) : 0, V = []; if(solid) G.rect(a0, a1, zk, zk + solid, "#EEEBE4", L, 0.18, {op:op * 1.2}); if(!solid || solid < H - 0.05){ G.line([a0, zk + H, a1, zk + H], L, 0.2); if(!solid) G.line([a0, zk + 0.1, a1, zk + 0.1], L, 0.13); }
      const cs = Math.abs(F[1][0] - F[0][0]) / (2 * hd || 1), sp = Q ? Q.sp * Math.max(0.05, cs) : (s1 - s0), st = Q ? Math.max(sp, 0.3) : Math.max(0.15, (s1 - s0) / 24); for(let v = s0; v <= s1 + 1e-6; v += st) if(v >= a0 - 1e-6 && v <= a1 + 1e-6) V.push([v, zk + (Q ? 0 : 0.1), v, zk + H]); G.segs(V, L, Q ? 0.2 : 0.12);
    });
    if(k === "pk_cp"){
      const C = dwPkCp(it), r = C.rd / 2, w = C.W / 2, ed = [[-r, C.zTop(-r)], [r, C.zTop(r)]].map(([x, z]) => [at(x, -w)[0], at(x, w)[0], z]), P = [ed[0][0], zk + ed[0][2], ed[0][1], zk + ed[0][2], ed[1][1], zk + ed[1][2], ed[1][0], zk + ed[1][2]], th = 0.18;
      show(t, s0, s1, G => { C.cols.forEach((q, i) => { const v = at(q.x, q.y); G.line([v[0], zk, v[0], zk + C.colH[i]], L, 0.3); }); G.poly(P, "#EEF1F4", L, 0.2, {op:Math.max(op, 0.4)}); const lo = Math.min(...F.map(v => v[0])), hi = Math.max(...F.map(v => v[0])), zl = Math.min(ed[0][2], ed[1][2]); if(Math.abs(c * A.dir[0] + n * A.dir[1]) < 0.3) G.rect(lo, hi, zk + zl - th, zk + zl, "#E3E7EB", L, 0.2, {op:Math.max(op, 0.6)}); });
    }
  });
}
// ════════════════════════════════════════════════════════════════════════════
//  In the editor: ends that join, crossings and entrances that stay on their road
// ════════════════════════════════════════════════════════════════════════════
const _dwrTol = (E, m, px) => Math.max(m * (dwUpm(E.d) || 1), px / E.s);
// The ends of a piece that lie on the ends of others, kept while its size changes
function _dwrEnds(it, d){ if(!dwRdBig(it)) return null; const u = dwUpm(d) || 1, O = []; d.items.forEach(x => { if(x !== it && dwRdBig(x)) O.push(...dwRdPorts(x, d)); }); const P = dwRdPorts(it, d), i = P.findIndex(m => O.some(o => Math.hypot(m.x - o.x, m.y - o.y) < 0.3 * u && Math.abs(_dwrDa(o.a + 180 - m.a)) < 3)); return i < 0 ? null : {i, x:P[i].x, y:P[i].y}; }
function _dwrEndsBack(it, d, H){ if(!H) return; const m = dwRdPorts(it, d)[H.i]; if(!m) return; it.x = dwRound(Number(it.x) + H.x - m.x, 4); it.y = dwRound(Number(it.y) + H.y - m.y, 4); }
function _dwrWith(id, run, ends){
  const E = _dwE, d = E && E.d, it = d && (d.items || []).find(x => x.id === id); if(!it || !dwRdIs(it)) return run(); const H = _dwrHold(d, id), P = ends ? _dwrEnds(it, d) : null, r = run(); const now = d.items.find(x => x.id === id); if(!now) return r;
  if(P) _dwrEndsBack(now, d, P);
  // v370: a road that is made longer or shorter goes on under its crossings and entrances, as when its end is dragged. They
  // were held by their distance from its start, which moves too: 20 m more, and the entrance stood 10 m beside its gate.
  if(H && now.k === "rd_road"){ const R = dwRdRun(now), F = _dwrFr(now, d); if(R.len !== H.len) H.L.forEach(q => { q.s = R.inv(...F.back(q.f[0], q.f[1]))[0]; }); }
  _dwrFollow(d, H, false); if(H || P) dwEdRenderContent(); return r;
}
if(typeof _dwDragTo === "function"){
  const _dwrDragTo = _dwDragTo;
  _dwDragTo = function(g, w){
    const E = _dwE, id = g && g.hit && g.hit.t === "item" ? g.hit.id : "", it = id && E.d.items.find(x => x.id === id); if(!it || !dwRdIs(it)) return _dwrDragTo.apply(this, arguments);
    if(g.a0 == null) g.a0 = Number(it.a) || 0; else if(dwRdBig(it)) it.a = g.a0;      // turned to fit an end, it turns back when it leaves it
    const H = _dwrHold(E.d, id); _dwrDragTo.apply(this, arguments);
    const j = dwRdBig(it) ? dwRdJoin(it, E.d, _dwrTol(E, 1.5, 18), 25) : dwRdSeat(it, E.d, _dwrTol(E, 2, 26)); _dwrFollow(E.d, H, false); _dwCabFollow(E.d, new Set([it.id]), it.x, it.y); dwEdRenderContent();
    if(j && dwRdBig(it) && g.jn !== j.id) dwEdHint(`Joined to <b>${_dwEsc(j.tag || "the other road")}</b>`, 1500); g.jn = j && j.id;
  };
}
if(typeof _dwRotateTo === "function"){
  const _dwrRotateTo = _dwRotateTo;
  _dwRotateTo = function(){ const E = _dwE, it = _dwSelObj(), a = arguments; if(!it || E.sel.t !== "item" || !dwRdIs(it)) return _dwrRotateTo.apply(this, a); if(!dwRdBig(it) && (it.p || {}).on && dwRdOn(it, E.d)) return dwEdHint("It keeps the direction of its road", 2000); return _dwrWith(it.id, () => _dwrRotateTo.apply(this, a)); };
}
if(typeof window.dwSetP === "function"){
  const _dwrSetP = window.dwSetP;
  window.dwSetP = function(f){
    const E = _dwE, it = E && E.canEdit && E.sel && E.sel.t === "item" ? _dwSelObj() : null, a = arguments; if(!it || !dwRdIs(it)) return _dwrSetP.apply(this, a);
    if(!dwRdBig(it)){ const h = dwRdOn(it, E.d), H = h ? _dwrHold(E.d, h.id) : null, r = _dwrSetP.apply(this, a); if(H && !/^(x|y)$/.test(f)){ _dwrFollow(E.d, H, false); dwEdRenderContent(); } return r; }
    return _dwrWith(it.id, () => _dwrSetP.apply(this, a), f !== "a" && f !== "x" && f !== "y");
  };
}
if(typeof dwPlaceAt === "function"){
  const _dwrPlaceAt = dwPlaceAt;
  dwPlaceAt = function(w){
    const E = _dwE, n = E && E.d.items.length, r = _dwrPlaceAt.apply(this, arguments), it = E && E.d.items.length > n ? E.d.items[E.d.items.length - 1] : null; if(!it || !dwRdIs(it)) return r;
    let said = "";
    if(dwRdBig(it)){
      // put near the open end of another road, it goes on from there
      const O = []; E.d.items.forEach(x => { if(x !== it && dwRdBig(x)) dwRdPorts(x, E.d).forEach(q => O.push(q)); });
      const u = dwUpm(E.d) || 1, open = O.filter(q => !O.some(z => z.it !== q.it && Math.hypot(z.x - q.x, z.y - q.y) < 0.3 * u)), tol = _dwrTol(E, 8, 44); let b = null; open.forEach(q => { const D = Math.hypot(q.x - w[0], q.y - w[1]); if(D <= tol && (!b || D < b.D)) b = {D, q}; });
      if(b){ const m = dwRdPorts(it, E.d)[it.k === "rd_junc" ? 1 : 0]; it.a = dwRound((((Number(it.a) || 0) + _dwrDa(b.q.a + 180 - m.a)) % 360 + 360) % 360, 2); const m2 = dwRdPorts(it, E.d)[it.k === "rd_junc" ? 1 : 0]; it.x = dwRound(it.x + b.q.x - m2.x, 4); it.y = dwRound(it.y + b.q.y - m2.y, 4);
        const src = b.q.it.p || {}, sw = b.q.it.k === "rd_junc"; if(it.k !== "rd_junc" && !sw) ["n", "lw", "ow", "md", "sl", "sr", "kb", "cl", "mg", "el"].forEach(k => { if(src[k] != null) it.p[k] = src[k]; }); if(it.k === "rd_junc" || sw) ["n", "lw", "kb"].forEach(k => { if(src[k] != null) it.p[k] = src[k]; });
        const m3 = dwRdPorts(it, E.d)[it.k === "rd_junc" ? 1 : 0]; it.x = dwRound(it.x + b.q.x - m3.x, 4); it.y = dwRound(it.y + b.q.y - m3.y, 4); said = `<b>${_dwEsc(it.tag)}</b> goes on from ${_dwEsc(b.q.it.tag || "the road")}`; }
    } else said = dwRdSeat(it, E.d, _dwrTol(E, 6, 40)) ? `<b>${_dwEsc(it.tag)}</b> is on ${_dwEsc((dwRdOn(it, E.d) || {}).tag || "the road")}` : `<b>${_dwEsc(it.tag)}</b> is on no road yet \u2014 drag it onto one`;
    if(said){ dwEdChanged(); dwEdHint(`${said} \u2014 <button type="button" onclick="dwSetMode('select');dwEdPanel()">Done</button>`); } return r;
  };
}
if(typeof window.dwDupSel === "function"){
  const _dwrDup = window.dwDupSel;
  window.dwDupSel = function(){ const E = _dwE, n = E && E.d.items.length, r = _dwrDup.apply(this, arguments), it = E && E.d.items.length > n ? E.d.items[E.d.items.length - 1] : null; if(it && dwRdIs(it) && !dwRdBig(it)){ dwRdSeat(it, E.d, _dwrTol(E, 2, 0)); dwEdRenderContent(); } return r; };
}
if(typeof dwCbOnItemDelete === "function"){ const _dwrOnDelete = dwCbOnItemDelete; dwCbOnItemDelete = function(d, id){ _dwrOnDelete(d, id); (d.items || []).forEach(x => { if(x.p && x.p.on === id && dwRdIs(x)) delete x.p.on; }); }; }

// ════════════════════════════════════════════════════════════════════════════
//  The surroundings of a building in one go: a road, an entrance, a car park,
//  a garden, trees, a fence with its gate and lights, as ordinary items that
//  are then moved, stretched or deleted one by one
// ════════════════════════════════════════════════════════════════════════════
const DW_SURR_DEF = {side:"b", gap:14, grd:6, n:2, bays:"", cp:true, cars:true, grass:true, trees:"olive", fence:"wallf", lights:true};
// The building's outline in metres: its walls and columns, else its rooms' or fittings' places
function _dwSurrBox(d){
  const u = dwUpm(d) || 1, b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}, add = (x, y) => { x = Number(x) / u; y = Number(y) / u; if(!isFinite(x) || !isFinite(y)) return; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
  if((d.walls || []).length) dwArchModel(d).pieces.forEach(p => { for(let i = 0; i < p.poly.length; i += 2) add(p.poly[i], p.poly[i + 1]); }); (d.cols || []).forEach(c => add(c.x, c.y)); return isFinite(b.x0) && b.x1 - b.x0 > 1 && b.y1 - b.y0 > 1 ? b : null;
}
// The items, in drawing units, with neither id nor tag. s runs along the front, t away from the building's face.
function dwSurrItems(d, o){
  const B = _dwSurrBox(d); if(!B) return []; o = Object.assign({}, DW_SURR_DEF, o || {}); const u = dwUpm(d) || 1, W = B.x1 - B.x0, H = B.y1 - B.y0, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
  const V = {b:[0, -1], t:[0, 1], l:[-1, 0], r:[1, 0]}[o.side] || [0, -1], R = [-V[1], V[0]], L = V[0] ? H : W, D = V[0] ? W : H, ang = Math.atan2(R[1], R[0]) * 180 / Math.PI, fa = Math.atan2(V[1], V[0]) * 180 / Math.PI, out = [];
  const N = a => dwRound(((a % 360) + 360) % 360, 2), put = (k, p, s, t, a) => out.push({k, x:dwRound((cx + R[0] * s + V[0] * (D / 2 + t)) * u, 4), y:dwRound((cy + R[1] * s + V[1] * (D / 2 + t)) * u, 4), a:N(a), p}), r1 = v => dwRound(v, 2);
  const park = o.bays !== 0 && o.bays !== "0", g = _dwsN(o.grd, 6, 0, 60), G = Math.max(park ? 13.5 : 3, _dwsN(o.gap, 14, 2, 100)), hw = L / 2 + g, nl = _dwsInt(o.n, 2, 1, 6), S = dwRdSec({n:nl}), tr = DW_SITE_TREE[o.trees] ? o.trees : "", fen = DW_SITE_FENCE[o.fence] ? o.fence : "";
  // the car park: bays by the building with a footpath behind them, the lane in front of them
  const most = Math.max(1, Math.floor((2 * hw - 2) / 2.5)), nb = park ? Math.min(most, _dwsInt(o.bays, Math.max(1, Math.min(most, Math.floor(L / 2.5))), 1, 200)) : 0, pw = nb * 2.5, se = park ? Math.min(pw / 2 - 3.5, hw - 5) : 0;
  put("rd_road", Object.assign({len:r1(2 * hw + 16)}, nl !== 2 ? {n:nl} : {}, o.cars ? {cars:true} : {}), 0, G + S.sl + S.kw + S.h, ang);
  // grass first: what lies on it comes after
  if(o.grass){
    if(g >= 1){ [-1, 1].forEach(q => put("site_area", {ty:"grass", len:r1(G + D + g), wd:r1(g)}, q * (L / 2 + g / 2), (G - D - g) / 2, fa)); put("site_area", {ty:"grass", len:r1(L), wd:r1(g)}, 0, -D - g / 2, ang); }
    if(!park){ const w = L / 2 - 2; if(w > 1) [-1, 1].forEach(q => put("site_area", {ty:"grass", len:r1(w), wd:r1(G - 1.5)}, q * (2 + w / 2), 1.5 + (G - 1.5) / 2, ang)); }
  }
  if(park) put("site_area", {ty:"asph", len:r1(Math.max(pw + 1, 8)), wd:r1(G - 7)}, 0, 7 + (G - 7) / 2, ang);
  put("site_area", {ty:"path", len:r1(L), wd:1.5}, 0, 0.75, ang); if(!park) put("site_area", {ty:"pave", len:r1(G - 1.5), wd:4}, 0, 1.5 + (G - 1.5) / 2, fa);
  if(park){ put("pk_bays", Object.assign({n:nb, acc:nb > 5 ? 1 : 0}, o.cars ? {cars:true} : {}), 0, 4.5, fa); if(o.cp) put("pk_cp", {n:nb, rd:5.5, mk:false}, 0, 4.5, fa); }
  put("rd_ent", {wd:park ? 6 : 4, ex:0.3, ww:r1(S.kw + S.sl), sf:park ? "asph" : "pave"}, se, G + (S.kw + S.sl - 0.3) / 2, fa + 180);
  if(tr && g >= 2){ const T = DW_SITE_TREE[tr], sp = Math.max(T.W + 1, 6), row = (len, s, t, a) => { const n = Math.max(1, Math.floor((len - T.W) / sp) + 1); put("site_tree", {sz:tr, n, ts:sp}, s, t, a); }; [-1, 1].forEach(q => row(G + D + g - 2, q * (L / 2 + g / 2), (G - D - g) / 2, fa)); row(L - 2, 0, -D - g / 2, ang); }
  if(fen){
    const gw = park ? 6 : 4, a = se - gw / 2 - 0.4, b = se + gw / 2 + 0.4, line = (x0, x1) => { if(x1 - x0 > 1) put("site_fence", {ft:fen, len:r1(x1 - x0)}, (x0 + x1) / 2, G - 0.15, ang); };
    line(-hw, a); line(b, hw); [-1, 1].forEach(q => put("site_fence", {ft:fen, len:r1(G + D + g)}, q * hw, (G - D - g) / 2, fa)); put("site_fence", {ft:fen, len:r1(2 * hw)}, 0, -D - g, ang); put("site_gate", {sz:park ? "sl6" : "sw4"}, se, G - 0.15, fa);
  }
  if(o.lights) [-1, 1].forEach(q => put("lt_pole", {sz:"p6"}, q * (hw - 1.2), G - 1.5, fa + 180));
  return out;
}
// Room for their labels: each where its two lines cover no other label, no line and not the building, inside
// an area when it fits there, else beside the object. Kept with the item as metres from its middle (it.lo).
function dwLblPlace(d, items){
  const u = dwUpm(d) || 1, th = dwTxtH(d) / u, ids = new Set(items.map(i => i.id)), B = _dwSurrBox(d), S = [], T = [], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const wd = (s, h, b) => String(s).length * h * (b ? 0.66 : 0.58), bx = q => { const h = q.h / u, w = wd(q.s, h, q.b), x = q.x / u, y = q.y / u, l = q.al === "c" ? w / 2 : q.al === "r" ? w : 0, t = q.va === "m" ? h / 2 : q.va === "b" ? h : 0; if(Math.abs(q.r || 0) > 45) return [x - h, y - w / 2, x + h, y + w / 2]; return [x - l, y + t - h, x - l + w, y + t]; };
  const shape = (q, k, n) => { const P = []; if(q.t === "c"){ for(let i = 0; i < 10; i++){ const a = i * 0.6283; P.push([(q.x + q.r * Math.cos(a)) / u, (q.y + q.r * Math.sin(a)) / u]); } } else for(let i = 0; i < (q.pts || []).length; i += 2) P.push([q.pts[i] / u, q.pts[i + 1] / u]); if(P.length < 2) return; if(q.z || q.t === "c") P.push(P[0]);
    const b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach(p => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); S.push({P, b, n, w:q.fi || (q.lw || 0) >= 0.15 ? 1 : 0.15, fi:q.fi && q.z && (k === "site_tree" || k === "pk_bays" || k === "site_area" || /^rd_/.test(k))}); };
  const O = dwDrawOrder(d.items), nth = new Map(O.map((it, i) => [it.id, i])), zone = [];
  O.forEach((it, i) => dwItemPrims(it, d, {}).forEach(q => { if(q.t !== "x") shape(q, it.k, i); else if(!ids.has(it.id) || !dwOutdoor(it) || it.k === "rd_road") T.push(bx(q)); }));
  const cut = (p, q, b) => { let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1]; for(const [e, f] of [[-dx, p[0] - b[0]], [dx, b[2] - p[0]], [-dy, p[1] - b[1]], [dy, b[3] - p[1]]]){ if(!e){ if(f < 0) return false; continue; } const r = f / e; if(e < 0){ if(r > t1) return false; if(r > t0) t0 = r; } else { if(r < t0) return false; if(r < t1) t1 = r; } } return true; };
  const cost = (b, me) => { let n = 0; T.forEach(q => { if(hit(b, q)) n += 200; }); if(B && hit(b, [B.x0, B.y0, B.x1, B.y1])) n += 60; for(const s of S){ if(!hit(b, s.b)) continue; let c = 0; for(let i = 1; i < s.P.length && c < 3; i++) if(cut(s.P[i - 1], s.P[i], b)) c++; if(s.fi && s.n > me){ const x = (Math.max(b[0], s.b[0]) + Math.min(b[2], s.b[2])) / 2, y = (Math.max(b[1], s.b[1]) + Math.min(b[3], s.b[3])) / 2; if(c || _dwaInPoly(x, y, s.P.flat())) c = 20; } n += c * s.w; /* painted later: it would cover the words */ if(n > 900) break; } return n; };
  const rank = {rd_ent:0, site_gate:1, site_tree:2, site_area:3, pk_bays:4, pk_cp:5, site_fence:6}, seen = new Set(), size = it => { const F = dwMdFoot(it, d); if(!F) return null; const a = F.a * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return {x:F.x / u, y:F.y / u, ex:(F.hd * c + F.hw * s) / u, ey:(F.hd * s + F.hw * c) / u}; };
  items.filter(it => it.k === "lt_pole" && it.tag).forEach(it => { let best = null; ["br", "r", "tr", "l", "bl", "tl", "t", "b"].forEach((lp, i) => { const L = dwItemPrims(Object.assign({}, it, {lp}), d, {}).filter(q => q.t === "x").map(bx), c = L.reduce((a, b) => a + cost(b, nth.get(it.id)), 0) + i * 0.05; if(!best || c < best.c) best = {c, lp, L}; }); it.lp = best.lp; T.push(...best.L); });
  O.forEach(it => { if(it.k === "site_area" || it.k === "pk_bays" || it.k === "rd_road" || it.k === "rd_ent"){ const F = size(it); if(F) zone.push({id:it.id, b:[F.x - F.ex, F.y - F.ey, F.x + F.ex, F.y + F.ey]}); } });
  items.filter(it => rank[it.k] != null && it.tag).map(it => ({it, F:size(it)})).filter(q => q.F).sort((a, b) => rank[a.it.k] - rank[b.it.k] || (a.it.k === "site_fence" ? -1 : 1) * (Math.max(a.F.ex, a.F.ey) - Math.max(b.F.ex, b.F.ey))).forEach(({it, F}) => {
    const X = dwItemPrims(Object.assign({}, it, {lo:[0, 0], l1:0}), d, {}).filter(q => q.t === "x"), sub = X[1] ? X[1].s : "", pad = th * 0.3; let best = null;
    const same = it.k === "site_fence" && seen.has(sub); if(it.k === "site_fence") seen.add(sub);      // five runs of one fence: what it is made of once, then the tag
    const run = (one, up) => { const w0 = Math.max(wd(it.tag, th, true), one ? 0 : wd(sub, th * 0.8)) + 2 * pad, h0 = (one || !sub ? th : th * 2.3) + 2 * pad, w = up ? h0 : w0, h = up ? w0 : h0, L = [];
      const area = it.k === "site_area" || it.k === "pk_bays" || it.k === "pk_cp" || it.k === "rd_ent";
      if(area){ const rx = F.ex - w / 2, ry = F.ey - h / 2; if(rx >= 0 && ry >= 0){ const nx = Math.min(30, Math.ceil(rx / (th * 0.8))), ny = Math.min(14, Math.ceil(ry / (th * 0.8))); for(let i = -nx; i <= nx; i++) for(let j = -ny; j <= ny; j++) L.push([nx ? rx * i / nx : 0, ny ? ry * j / ny : 0, 0]); } }
      if(!up) for(const f of [0, -0.3, 0.3, -0.6, 0.6, -0.85, 0.85, -1, 1]){ const g = th * 0.4; [-1, 1].forEach(q => { L.push([f * Math.max(0, F.ex - w / 2), q * (F.ey + h / 2 + g), 1]); L.push([q * (F.ex + w / 2 + g), f * Math.max(0, F.ey - h / 2), 1]); }); }
      L.forEach(([x, y, o]) => { const b = [F.x + x - w / 2, F.y + y - h / 2, F.x + x + w / 2, F.y + y + h / 2], c = cost(b, nth.get(it.id)) + (o ? zone.reduce((a, z) => a + (z.id !== it.id && hit(b, z.b) && !(F.x > z.b[0] && F.x < z.b[2] && F.y > z.b[1] && F.y < z.b[3]) ? 0.8 : 0), 0) : 0) + 0.012 * Math.hypot(x / (F.ex + 1), y / (F.ey + 1)) * 10 + o * (it.k === "site_area" ? 1.6 : 0.3) + (one && !same ? 1.5 : 0); if(!best || c < best.c) best = {c, x, y, one, up, b}; }); };
    if(!same) run(false); if(same || !best || best.c > 1.2) run(true); if(it.k === "site_area" && F.ey > 2 * F.ex && best.c > 1.2){ run(false, true); run(true, true); } if(!best) return;
    delete it.lp; it.lo = [dwRound(best.x, 2), dwRound(best.y, 2)]; if(best.up) it.lo.push(90); if(best.one) it.l1 = 1; T.push(best.b);
  });
}
window._dwSurr = window._dwSurr || null;
window.dwSurrSet = function(k, v){ if(window._dwSurr) window._dwSurr[k] = v; };
window.dwSurrOpen = function(){
  const E = _dwE; if(!E || !E.canEdit) return; if(!dwUpm(E.d)) return toast("The drawing needs a scale first"); if(!_dwSurrBox(E.d)) return toast("Draw the walls of the building first, then its surroundings"); if(E.d.bld && (Number(E.d.bld.i) || 0) !== 0) return toast("Open the ground floor of the building: the road and the garden are drawn there");
  const o = window._dwSurr = Object.assign({}, DW_SURR_DEF, window._dwSurr || {}), J = k => `onchange="dwSurrSet('${k}',this.type==='checkbox'?this.checked:this.value)"`, sel = (k, L) => `<select ${J(k)}>${L.map(q => `<option value="${q[0]}" ${String(o[k]) === String(q[0]) ? "selected" : ""}>${_dwEsc(q[1])}</option>`).join("")}</select>`, num = (k, ph) => `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(o[k])}" placeholder="${ph}" ${J(k)}>`, ck = (k, lb) => `<label class="dw-tg"><input type="checkbox" ${o[k] ? "checked" : ""} ${J(k)}><span>${lb}</span></label>`;
  dwSheet(`${dwSheetHead("Surroundings of the building", "A road, an entrance, a car park, a garden and a fence, drawn round the walls in one step")}<div class="dw-body"><div class="dw-grid2">
    ${_dwFld("The road is", sel("side", [["b", "Below the building"], ["t", "Above it"], ["l", "To its left"], ["r", "To its right"]]))}${_dwFld("From the building to the road (m)", num("gap", "14"))}
    ${_dwFld("Lanes", sel("n", [[1, "1, one way"], [2, "2"], [4, "4"], [6, "6"]]))}${_dwFld("Parking bays (0 = none)", num("bays", "as many as fit"))}
    ${_dwFld("Garden on the other sides (m)", num("grd", "6"))}${_dwFld("Trees", sel("trees", [["", "None"]].concat(Object.keys(DW_SITE_TREE).map(k => [k, DW_SITE_TREE[k].lb]))))}
    ${_dwFld("Fence", sel("fence", [["", "None"]].concat(Object.keys(DW_SITE_FENCE).map(k => [k, DW_SITE_FENCE[k].lb]))), "w")}</div>
    <div class="dw-tgs">${ck("cp", "Carport over the bays")}${ck("cars", "Cars for scale")}${ck("grass", "Grass")}${ck("lights", "Light poles")}</div>
    <div class="dw-note">All of it is ordinary items: move, stretch, change or delete each one afterwards. One Undo takes everything back. They show on the plan, in the BOQ and in 3D, of this floor and of the whole building.</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwSurrGo()">Draw it</button></div>`);
};
// v370: is some of it there already? A road under the new road's middle, or the same kind of thing about where the new one goes.
function _dwSurrThere(d, L){ const t = 1.5 * (dwUpm(d) || 1); return L.some(q => q.k === "rd_road" ? !!dwRdHost(d, q.x, q.y, 0) : /^(site_area|site_fence|pk_bays|pk_cp)$/.test(q.k) && (d.items || []).some(x => x.k === q.k && Math.hypot(Number(x.x) - q.x, Number(x.y) - q.y) < t)); }
window.dwSurrGo = async function(){
  const E = _dwE, a = document.activeElement; if(a && a.blur) a.blur(); if(!E || !E.canEdit) return; const L = dwSurrItems(E.d, window._dwSurr); dwSheetClose(); if(!L.length) return toast("Draw the walls of the building first, then its surroundings");
  // v370: pressed a second time, all of it was drawn on the first ones and the quantities doubled without a word
  if(_dwSurrThere(E.d, L) && (!await uiConfirm("A road, a car park or a garden is drawn here already. Drawn again, they lie on each other and are counted twice.\n\nTo change what is there, tap it. To start anew, delete it or undo it first.", {title:"Drawn already", okText:"Draw it again", danger:false}) || _dwE !== E || !E.canEdit)) return;
  dwEdBegin(); const d = E.d, made = []; L.forEach(q => { const it = {id:dwId("i"), k:q.k, x:q.x, y:q.y, a:q.a, tag:dwNextTag(q.k, d), p:Object.assign(dwDefaultProps(q.k), q.p)}; d.items.push(it); made.push(it); });
  made.filter(it => it.k === "rd_ent" || it.k === "rd_zeb").forEach(it => dwRdSeat(it, d, 3 * (dwUpm(d) || 1))); try{ dwLblPlace(d, made); }catch(e){ console.warn("labels", e); } E.sel = null; dwEdChanged(); dwSetMode("select"); dwEdFit(); dwEdApplyView(); dwEdKeepView(); dwEdHint(`${made.length} items drawn round the building \u2014 tap one to change it, or look at them in 3D`, 5000);
};
if(typeof dwMepPaletteHTML === "function"){
  const _dwrPal = dwMepPaletteHTML;
  dwMepPaletteHTML = function(sys){ const h = _dwrPal(sys); return sys === "road" || sys === "site" || sys === "pk" ? `<div class="dw-surr"><button type="button" class="btn btn-secondary btn-sm" onclick="dwSurrOpen()">Draw the building's surroundings in one step\u2026</button></div>` + h : h; };
}

// Answers when this file has loaded.
function _dwRoadReady(){ return true; }
Object.assign(window, {dwRdSec, dwRdRun, dwRdJunc, dwRdZeb, dwRdEnt, dwRdOf, dwRdIs, dwRdPorts, dwRdJoin, dwRdSeat, dwRdHost, dwRdOn, dwRdBoq, dwRdChecks, dwRdTopAt, dwRdMiss, dwSurrItems, dwLblPlace, dwOutdoor, dwItemCorners, _dwRoadReady});
