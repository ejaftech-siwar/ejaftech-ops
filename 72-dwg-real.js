// Girêk — ELV Drawings (v348) · realistic 3D, part 1: light, materials and shapes
// ═══════════════════════════════════════════════════════════════════════════
//  WHAT A MODEL LOOKS LIKE IN 3D
//  The models are still built by the other files, in metres and with plain
//  colours: that is what the exports (glTF, OBJ, DXF), the BOQ and the tests
//  read. This file adds what makes them look real on the screen, in the
//  pictures and in the PDF sheets:
//   · shapes with rounded edges, turned and bent parts, cushions and castings
//     (the kit _dw3MdKit of 34 gets them: K.slab, K.lathe, K.tube, K.loft …);
//   · materials that behave like steel, paint, glass, wood, fabric or china,
//     lit by a sky and a warm sun, with soft shadows;
//   · one mesh per material instead of one per part: a floor with 200 chairs
//     is drawn with a few dozen calls, so it turns smoothly on a phone;
//   · a sharp picture at rest and a lighter one while a finger moves it.
//  Everything here is skipped where three.js has no such parts (the audit's
//  stand-in) or where the phone cannot do it: the view then looks as in v347.
// ═══════════════════════════════════════════════════════════════════════════
function dwRlOk(){ return typeof THREE !== "undefined" && !!THREE.BufferGeometry && !!THREE.Float32BufferAttribute && !!THREE.MeshStandardMaterial; }
// The person's choice on this device: "" realistic · "lite" plain colours.
function dwRlLite(){ try{ return localStorage.getItem("dw3_look") === "lite"; }catch(e){ return false; } }

// ── Shapes ──────────────────────────────────────────────────────────────────
// A mesh from shared points: P [x,y,z…], I [a,b,c…]. Edges sharper than
// `crease` (radians) stay sharp, the others are shaded round.
function _rlGeo(P, I, crease){
  const nT = I.length / 3, FN = new Float32Array(nT * 3), cc = Math.cos(crease == null ? 0.7 : crease), at = new Map();
  for(let t = 0; t < nT; t++){
    const a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    FN[3 * t] = uy * vz - uz * vy; FN[3 * t + 1] = uz * vx - ux * vz; FN[3 * t + 2] = ux * vy - uy * vx;
    for(let k = 0; k < 3; k++){ const i = I[3 * t + k]; let l = at.get(i); if(!l) at.set(i, l = []); l.push(t); }
  }
  const len = new Float32Array(nT); for(let t = 0; t < nT; t++) len[t] = Math.hypot(FN[3 * t], FN[3 * t + 1], FN[3 * t + 2]) || 1e-20;
  const pos = [], nor = [], idx = [], made = new Map();
  for(let t = 0; t < nT; t++){
    if(len[t] < 1e-14) continue;
    for(let k = 0; k < 3; k++){
      const i = I[3 * t + k]; let x = 0, y = 0, z = 0;
      for(const q of at.get(i)){ if(len[q] < 1e-14) continue; const d = (FN[3 * q] * FN[3 * t] + FN[3 * q + 1] * FN[3 * t + 1] + FN[3 * q + 2] * FN[3 * t + 2]) / (len[q] * len[t]); if(d >= cc - 1e-6){ x += FN[3 * q]; y += FN[3 * q + 1]; z += FN[3 * q + 2]; } }
      const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const key = i + ":" + Math.round(x * 50) + "," + Math.round(y * 50) + "," + Math.round(z * 50);
      let v = made.get(key); if(v === undefined){ v = pos.length / 3; pos.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); nor.push(x, y, z); made.set(key, v); }
      idx.push(v);
    }
  }
  return _rlBuf(pos, nor, idx);
}
function _rlBuf(pos, nor, idx, uv){
  const T = THREE, g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  if(uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
}
// A box whose edges are eased: 24 points like a plain box, 44 triangles.
function _rlBox(dx, dy, dz, r){
  const h = [dx / 2, dy / 2, dz / 2], P = [], N = [], I = [], id = (sx, sy, sz, ax) => (((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + ax);
  for(const sx of [-1, 1]) for(const sy of [-1, 1]) for(const sz of [-1, 1]) for(let ax = 0; ax < 3; ax++){
    const s = [sx, sy, sz]; for(let k = 0; k < 3; k++) P.push(s[k] * (h[k] - (k === ax ? 0 : r))); for(let k = 0; k < 3; k++) N.push(k === ax ? s[k] : 0);
  }
  const tri = (a, b, c) => {
    const A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2];
    const d = (uy * vz - uz * vy) * (N[A] + N[B] + N[C]) + (uz * vx - ux * vz) * (N[A + 1] + N[B + 1] + N[C + 1]) + (ux * vy - uy * vx) * (N[A + 2] + N[B + 2] + N[C + 2]);
    if(d >= 0) I.push(a, b, c); else I.push(a, c, b);
  };
  const S = [-1, 1];
  for(let ax = 0; ax < 3; ax++) for(const s of S){ const v = (p, q) => { const t = [0, 0, 0]; t[ax] = s; t[(ax + 1) % 3] = p; t[(ax + 2) % 3] = q; return id(t[0], t[1], t[2], ax); }; tri(v(-1, -1), v(1, -1), v(1, 1)); tri(v(-1, -1), v(1, 1), v(-1, 1)); }
  for(let ax = 0; ax < 3; ax++){ const b = (ax + 1) % 3, c = (ax + 2) % 3; for(const p of S) for(const q of S){ const v = (e, f) => { const t = [0, 0, 0]; t[ax] = e; t[b] = p; t[c] = q; return id(t[0], t[1], t[2], f); }; tri(v(-1, b), v(1, b), v(1, c)); tri(v(-1, b), v(1, c), v(-1, c)); } }
  for(const x of S) for(const y of S) for(const z of S) tri(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  return _rlBuf(P, N, I);
}
// Outlines (flat lists x,y…, anticlockwise)
function _rlRect(w, d, r, seg, cx, cy){
  const o = [], hw = w / 2, hd = d / 2, n = r > 1e-5 ? Math.max(1, seg || 4) : 0; r = Math.min(r || 0, hw, hd); cx = cx || 0; cy = cy || 0;
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { const x = cx + sx * (hw - r), y = cy + sy * (hd - r); for(let i = 0; i <= n; i++){ const a = (q + (n ? i / n : 0)) * Math.PI / 2; o.push(x + r * Math.cos(a), y + r * Math.sin(a)); } });
  return o;
}
function _rlArea(p){ let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += (p[j] - p[i]) * (p[j + 1] + p[i + 1]); return a / 2; }
function _rlInset(p, r){
  const n = p.length / 2, o = [];
  for(let i = 0; i < n; i++){
    const a = ((i + n - 1) % n) * 2, b = i * 2, c = ((i + 1) % n) * 2; let ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], vx = p[c] - p[b], vy = p[c + 1] - p[b + 1]; const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const nx = -(uy + vy), ny = ux + vx, l = Math.hypot(nx, ny) || 1, c2 = Math.max(0.35, (nx * -uy + ny * ux) / l); o.push(p[b] + nx / l * r / c2, p[b + 1] + ny / l * r / c2);
  }
  return o;
}
// An outline pushed up from z0 to z1 with eased edges; map turns it onto a side.
function _rlExt(poly, z0, z1, b, map, holes){
  let p = poly; if(_rlArea(p) < 0){ p = []; for(let i = poly.length - 2; i >= 0; i -= 2) p.push(poly[i], poly[i + 1]); }
  const T = THREE, P = [], I = [], n = p.length / 2, h = z1 - z0; b = Math.max(0, Math.min(b || 0, h * 0.49));
  const add = (q, z) => { const i0 = P.length / 3; for(let i = 0; i < q.length; i += 2){ if(map === "x") P.push(z, q[i], q[i + 1]); else if(map === "y") P.push(q[i], z, q[i + 1]); else P.push(q[i], q[i + 1], z); } return i0; };
  const flip = map === "y", tri = (a, c, d) => flip ? I.push(a, d, c) : I.push(a, c, d);
  const ring = (a, c, m, inv) => { for(let i = 0; i < m; i++){ const j = (i + 1) % m; if(inv){ tri(a + i, c + j, a + j); tri(a + i, c + i, c + j); } else { tri(a + i, a + j, c + j); tri(a + i, c + j, c + i); } } };
  const HL = (holes || []).map(q => { if(_rlArea(q) > 0){ const o = []; for(let i = q.length - 2; i >= 0; i -= 2) o.push(q[i], q[i + 1]); return o; } return q; });
  const V2 = q => { const o = []; for(let i = 0; i < q.length; i += 2) o.push(new T.Vector2(q[i], q[i + 1])); return o; };
  const cap = b > 1e-5 ? _rlInset(p, b) : p, F = T.ShapeUtils.triangulateShape(V2(cap), HL.map(V2));
  const bot = [add(cap, z0)], topi = []; HL.forEach(q => add(q, z0)); const topI = add(cap, z1); HL.forEach(q => add(q, z1));
  F.forEach(f => { tri(bot[0] + f[0], bot[0] + f[2], bot[0] + f[1]); tri(topI + f[0], topI + f[1], topI + f[2]); });
  const s0 = b > 1e-5 ? add(p, z0 + b) : add(p, z0), s1 = b > 1e-5 ? add(p, z1 - b) : add(p, z1);
  if(b > 1e-5){ ring(bot[0], s0, n); ring(s0, s1, n); ring(s1, topI, n); } else ring(s0, s1, n);
  let o = n; HL.forEach(q => { const m = q.length / 2, a = add(q, z0), c = add(q, z1); ring(a, c, m); o += m; });
  return _rlGeo(P, I, 0.62);
}
// Rings of the same number of points, skinned; the ends closed when asked.
function _rlLoft(rings, o){
  o = o || {}; const P = [], I = [], m = rings[0].length;
  rings.forEach(r => r.forEach(q => P.push(q[0], q[1], q[2])));
  const inv = !!o.inv, tri = (a, b, c) => inv ? I.push(a, c, b) : I.push(a, b, c);
  for(let k = 0; k + 1 < rings.length; k++) for(let i = 0; i < m; i++){ const j = (i + 1) % m; if(o.open && j === 0) continue; const a = k * m + i, b = k * m + j, c = (k + 1) * m + j, d = (k + 1) * m + i; tri(a, b, c); tri(a, c, d); }
  const cap = (k, up) => { const r = rings[k]; let x = 0, y = 0, z = 0; r.forEach(q => { x += q[0]; y += q[1]; z += q[2]; }); const c = P.length / 3; P.push(x / m, y / m, z / m); for(let i = 0; i < m; i++){ const j = (i + 1) % m; if(up) tri(k * m + i, k * m + j, c); else tri(k * m + j, k * m + i, c); } };
  if(o.c0 !== false) cap(0, false); if(o.c1 !== false) cap(rings.length - 1, true);
  return _rlGeo(P, I, o.crease == null ? 0.75 : o.crease);
}
// A ring in the plan: a rounded rectangle (n 4…8) or an ellipse (n 2)
function _rlSe(cx, cy, z, a, b, n, seg, tilt){
  const o = [], N = seg || 24, e = 2 / (n || 2);
  for(let i = 0; i < N; i++){ const t = (i + 0.5) / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = a * Math.sign(c) * Math.pow(Math.abs(c), e), y = b * Math.sign(s) * Math.pow(Math.abs(s), e); o.push([cx + x, cy + y, (typeof z === "function" ? z(cx + x, cy + y) : z) + (tilt ? tilt * y : 0)]); }
  return o;
}
function _rlLathe(prof, seg){
  const P = [], I = [], N = seg || 24, id = [];
  prof.forEach(([r, z]) => { if(r < 1e-5){ id.push([P.length / 3, 1]); P.push(0, 0, z); } else { id.push([P.length / 3, N]); for(let i = 0; i < N; i++){ const a = i / N * Math.PI * 2; P.push(r * Math.cos(a), r * Math.sin(a), z); } } });
  for(let k = 0; k + 1 < prof.length; k++){ const [a, na] = id[k], [b, nb] = id[k + 1]; if(na === 1 && nb === 1) continue; for(let i = 0; i < N; i++){ const j = (i + 1) % N; if(na === 1) I.push(a, b + j, b + i); else if(nb === 1) I.push(a + i, a + j, b); else I.push(a + i, a + j, b + j, a + i, b + j, b + i); } }
  return _rlGeo(P, I, 0.6);
}
// A path with its corners rounded to radius R
function _rlBend(pts, R, seg){
  if(!(R > 0) || pts.length < 3) return pts;
  const o = [pts[0]], S = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], L = v => Math.hypot(v[0], v[1], v[2]) || 1e-9;
  for(let i = 1; i + 1 < pts.length; i++){
    const p = pts[i], u = S(pts[i - 1], p), v = S(pts[i + 1], p), lu = L(u), lv = L(v), t = Math.min(R, lu * 0.49, lv * 0.49), a = p.map((q, k) => q + u[k] / lu * t), b = p.map((q, k) => q + v[k] / lv * t), n = seg || 5;
    const straight = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv) < -0.999;
    if(straight){ o.push(p); continue; }
    for(let k = 0; k <= n; k++){ const s = k / n; o.push(p.map((q, j) => (1 - s) * (1 - s) * a[j] + 2 * s * (1 - s) * q + s * s * b[j])); }
  }
  o.push(pts[pts.length - 1]); return o;
}
// A round (or flat: ry) bar along a path
function _rlTube(pts, r, seg, closed, ry){
  const N = seg || 10, P = [], I = [], n = pts.length, S = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], U = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let nr = null;
  for(let i = 0; i < n; i++){
    const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = U(S(b, a));
    if(!nr){ nr = Math.abs(t[2]) < 0.9 ? U(X(X(t, [0, 0, 1]), t)) : [1, 0, 0]; if(Math.abs(D(nr, t)) > 0.2) nr = U(X(t, [0, 1, 0])); }
    const d = D(nr, t); nr = U([nr[0] - d * t[0], nr[1] - d * t[1], nr[2] - d * t[2]]); const bn = X(t, nr);
    // the outer side of a corner keeps its thickness
    let k = 1; if((closed || (i > 0 && i < n - 1)) && n > 2){ const u = U(S(pts[i], a)), v = U(S(b, pts[i])), c = Math.sqrt(Math.max(0.3, (1 + D(u, v)) / 2)); k = 1 / c; }
    for(let j = 0; j < N; j++){ const w = j / N * Math.PI * 2, c = Math.cos(w) * (ry || r), s = Math.sin(w) * r, m = Math.min(1.25, k); P.push(pts[i][0] + (nr[0] * c + bn[0] * s) * m, pts[i][1] + (nr[1] * c + bn[1] * s) * m, pts[i][2] + (nr[2] * c + bn[2] * s) * m); }
  }
  for(let i = 0; i + 1 < n + (closed ? 1 : 0); i++){ const p = i * N, q = ((i + 1) % n) * N; for(let j = 0; j < N; j++){ const k = (j + 1) % N; I.push(p + j, p + k, q + k, p + j, q + k, q + j); } }
  if(!closed){ [[0, 1], [n - 1, 0]].forEach(([i, f]) => { const c = P.length / 3; P.push(pts[i][0], pts[i][1], pts[i][2]); for(let j = 0; j < N; j++){ const k = (j + 1) % N; if(f) I.push(i * N + k, i * N + j, c); else I.push(i * N + j, i * N + k, c); } }); }
  return _rlGeo(P, I, N <= 4 ? 0.5 : 1.1);
}

// ── Materials ───────────────────────────────────────────────────────────────
// class: [roughness, metalness, how much of the sky it shows]
const DW_RL_ENV = 0.6;
const DW_RL_M = {steel:[0.34, 0.85, 1.1], alu:[0.42, 0.75, 1.05], chrome:[0.1, 1, 1.3], galv:[0.5, 0.55, 1], brass:[0.3, 0.9, 1.1], copper:[0.35, 0.9, 1.1], paint:[0.42, 0.05, 1], matt:[0.72, 0, 0.9],
  plastic:[0.48, 0, 1], lam:[0.4, 0, 1], wood:[0.5, 0, 0.9], fabric:[0.96, 0, 0.75], leather:[0.5, 0, 0.9], ceramic:[0.12, 0, 1.25], stone:[0.8, 0, 0.9], plaster:[0.94, 0, 0.95], floor:[0.5, 0, 0.9], rubber:[0.85, 0, 0.8],
  glass:[0.04, 0, 1.6], mirror:[0.03, 1, 1.2], screen:[0.12, 0, 1.2], leaf:[0.8, 0, 0.85], soil:[1, 0, 0.8], asphalt:[0.95, 0, 0.8], water:[0.05, 0, 1.6], body:[0.25, 0.25, 1.3], glow:[0.6, 0, 0.6]};
// Named finishes: colour, class, texture and the name an export writes
const DW_RL_F = {
  oak:["#CBA57A", "wood", "wood", "Oak"], walnut:["#7E573A", "wood", "wood", "Walnut"], beech:["#DDBE95", "wood", "wood", "Beech"], wdoor:["#B98A57", "wood", "wood", "Wood"],
  lam:["#F1F0EC", "lam", "", "White laminate"], lamg:["#D5D7D8", "lam", "", "Grey laminate"], anth:["#3B4149", "lam", "", "Anthracite laminate"], top:["#3A3D42", "stone", "granite", "Worktop"],
  steel:["#C6CBCF", "steel", "", "Stainless steel"], alu:["#B9BFC4", "alu", "", "Aluminium"], chrome:["#DDE1E4", "chrome", "", "Chrome"], brass:["#B8923F", "brass", "", "Brass"], galv:["#AEB4B9", "galv", "", "Galvanised steel"], blk:["#24282D", "plastic", "", "Black plastic"], dark:["#3D434A", "paint", "", "Dark paint"], gry:["#8A929A", "paint", "", "Grey paint"], wht:["#F0F0EC", "paint", "", "White paint"],
  fab:["#5F6F82", "fabric", "fabric", "Fabric"], fabd:["#3C444E", "fabric", "fabric", "Dark fabric"], fabl:["#A9B0B7", "fabric", "fabric", "Light fabric"], lin:["#F2EFE8", "fabric", "fabric", "Linen"], duv:["#B7C3CE", "fabric", "fabric", "Cover"], lea:["#4A3B32", "leather", "", "Leather"],
  cer:["#F7F7F4", "ceramic", "", "Ceramic"], conc:["#C9C6BF", "stone", "conc", "Concrete"], terr:["#D9D5CC", "stone", "granite", "Stone treads"], rub:["#2B2D30", "rubber", "", "Rubber"], mir:["#E6EBEE", "mirror", "", "Mirror"], glow:["#FFF6E0", "glow", "", "Light"], scr:["#12161B", "screen", "", "Screen"], yel:["#F2B70A", "paint", "", "Yellow paint"], red:["#C62828", "paint", "", "Red paint"]};
// Neutral pictures (they only darken a colour), size in metres
const DW_RL_TX = {wood:0.9, fabric:0.12, conc:1.6, screed:6, granite:0.5, asphalt:1.5, grass:1.6, pave:0.8, carpet:0.7, tile60:1.2, tile30:0.6, perf:0.06, bark:0.6, leaf:0.5, mesh:0.05, gravel:1.0, soil:1.6, brush:0.25, tread:0.11, grate:0.1};
const _dwRlCv = {};
function _dwRlRnd(s){ let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function _dwRlCanvas(k){
  if(dw3CvOk(_dwRlCv[k])) return _dwRlCv[k];
  const N = /^(wood|asphalt|grass|conc|screed|granite|carpet|gravel|soil|leaf|bark)$/.test(k) ? 256 : 128, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = dw3Cv(cv), R = _dwRlRnd(k.length * 131 + k.charCodeAt(0) * 17 + k.charCodeAt(k.length - 1));
  const gy = (v, a) => `rgba(${v},${v},${v},${a})`, dots = (n, lo, hi, a, s) => { for(let i = 0; i < n; i++){ const v = Math.round(lo + R() * (hi - lo)), q = (s || 1) * (0.6 + R()), x = R() * N, y = R() * N; g.fillStyle = gy(v, a); for(const ox of [0, -N]) for(const oy of [0, -N]) if(x + ox + q > 0 && y + oy + q > 0) g.fillRect(x + ox, y + oy, q, q); } };
  g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, N, N);
  if(k === "wood"){          // grain runs along v; boards 1/3 wide
    for(let b = 0; b < 3; b++){ const x0 = b * N / 3, v = 236 + Math.round(R() * 19); g.fillStyle = gy(v, 1); g.fillRect(x0, 0, N / 3 + 1, N); }
    for(let i = 0; i < 150; i++){ const x = R() * N, w = 0.5 + R() * 1.8, v = 150 + Math.round(R() * 70), amp = 1 + R() * 3, ph = R() * 6.28; g.strokeStyle = gy(v, 0.16 + R() * 0.2); g.lineWidth = w; g.beginPath(); for(let y = 0; y <= N; y += 8) g.lineTo(x + Math.sin(ph + y / N * 6.2832) * amp, y); g.stroke(); }
    for(let i = 0; i < 5; i++){ const x = R() * N, y = N * (0.2 + R() * 0.6); for(let r = 2; r < 12; r += 2){ g.strokeStyle = gy(150, 0.16); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * 0.55, r * 2.1, 0, 0, 6.2832); g.stroke(); } }
  } else if(k === "fabric" || k === "carpet"){
    const s = k === "fabric" ? 4 : 2; for(let y = 0; y < N; y += s) for(let x = 0; x < N; x += s){ const v = ((x + y) / s) % 2 ? 214 : 250; g.fillStyle = gy(Math.round(v - R() * 26), 1); g.fillRect(x, y, s, s); }
    if(k === "carpet"){ dots(900, 150, 255, 0.25, 3); g.fillStyle = gy(170, 0.6); g.fillRect(0, 0, N, 1.5); g.fillRect(0, 0, 1.5, N); }
  } else if(k === "conc"){ for(let i = 0; i < 36; i++){ const x = R() * N, y = R() * N, r = 20 + R() * 40, v = R() > 0.5 ? 255 : 205; for(const ox of [0, N, -N]) for(const oy of [0, N, -N]){ const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, gy(v, 0.28)); q.addColorStop(1, gy(v, 0)); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } } dots(1500, 175, 255, 0.35, 1.4); dots(26, 120, 150, 0.5, 2); }
  else if(k === "screed"){ for(let i = 0; i < 60; i++){ const x = R() * N, y = R() * N, r = 14 + R() * 34, v = R() > 0.5 ? 255 : 226; for(const ox of [0, N, -N]) for(const oy of [0, N, -N]){ const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, gy(v, 0.3)); q.addColorStop(1, gy(v, 0)); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } } dots(900, 190, 255, 0.35, 1.1); g.strokeStyle = gy(196, 0.8); g.lineWidth = 1; g.strokeRect(0.5, 0.5, N - 1, N - 1); }
  else if(k === "granite"){ dots(3600, 150, 255, 0.55, 1.6); dots(500, 90, 150, 0.35, 1.4); }
  else if(k === "asphalt"){ g.fillStyle = gy(228, 1); g.fillRect(0, 0, N, N); dots(5200, 150, 255, 0.6, 1.5); dots(900, 90, 140, 0.5, 1.6); }
  else if(k === "gravel"){ g.fillStyle = gy(150, 1); g.fillRect(0, 0, N, N); for(let i = 0; i < 700; i++){ const v = 185 + Math.round(R() * 70), x = R() * N, y = R() * N, r = 2 + R() * 4; for(const ox of [0, N, -N]) for(const oy of [0, N, -N]){ if(Math.abs(x + ox - N / 2) > N / 2 + 8 || Math.abs(y + oy - N / 2) > N / 2 + 8) continue; g.fillStyle = gy(v, 1); g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.75, R() * 3, 0, 6.2832); g.fill(); } } }
  else if(k === "soil"){ dots(4200, 140, 255, 0.5, 2.2); dots(400, 90, 130, 0.45, 2.6); }
  else if(k === "grass"){ g.fillStyle = gy(222, 1); g.fillRect(0, 0, N, N); for(let i = 0; i < 5200; i++){ const x = R() * N, y = R() * N, a = R() * 6.28, l = 2 + R() * 5, v = 150 + Math.round(R() * 105); g.strokeStyle = gy(v, 0.55); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  else if(k === "leaf"){ g.fillStyle = gy(120, 1); g.fillRect(0, 0, N, N); for(let i = 0; i < 1500; i++){ const x = R() * N, y = R() * N, v = 130 + Math.round(i / 1500 * 105 + R() * 20), a = R() * 3.14; for(const ox of [0, N, -N]) for(const oy of [0, N, -N]){ if(Math.abs(x + ox - N / 2) > N / 2 + 10 || Math.abs(y + oy - N / 2) > N / 2 + 10) continue; g.fillStyle = gy(Math.min(255, v), 0.95); g.beginPath(); g.ellipse(x + ox, y + oy, 6, 2.6, a, 0, 6.2832); g.fill(); } } }
  else if(k === "bark"){ for(let i = 0; i < 260; i++){ const x = R() * N, y = R() * N; g.fillStyle = gy(110 + Math.round(R() * 90), 0.55); g.fillRect(x, y, 1.5 + R() * 3, 14 + R() * 40); } }
  else if(k === "pave"){ g.fillStyle = gy(168, 1); g.fillRect(0, 0, N, N); const c = N / 4; for(let y = 0; y < 8; y++) for(let x = -1; x < 2; x++){ const v = 222 + Math.round(R() * 33); g.fillStyle = gy(v, 1); g.fillRect((x + (y % 2 ? 0.5 : 0)) * c * 2 + 1, y * c / 2 + 1, c * 2 - 2, c / 2 - 2); } dots(500, 180, 255, 0.3, 1.4); }
  else if(k === "tile60" || k === "tile30"){ const c = N / 2; for(let y = 0; y < 2; y++) for(let x = 0; x < 2; x++){ g.fillStyle = gy(247 + Math.round(R() * 8), 1); g.fillRect(x * c, y * c, c, c); } g.fillStyle = gy(188, 1); for(const q of [0, c]){ g.fillRect(0, q, N, 1); g.fillRect(q, 0, 1, N); } }
  else if(k === "perf"){ g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, N, N); g.fillStyle = gy(40, 1); const c = N / 4; for(let y = 0; y < 4; y++) for(let x = 0; x < 4; x++){ g.beginPath(); g.arc((x + (y % 2 ? 0.75 : 0.25)) * c, (y + 0.5) * c, c * 0.33, 0, 6.2832); g.fill(); if(y % 2 && x === 3){ g.beginPath(); g.arc(-0.25 * c, (y + 0.5) * c, c * 0.33, 0, 6.2832); g.fill(); } } }
  else if(k === "mesh"){ g.fillStyle = gy(110, 1); g.fillRect(0, 0, N, N); g.strokeStyle = "#FFFFFF"; g.lineWidth = 5; for(let i = -4; i < 8; i++){ g.beginPath(); g.moveTo(i * N / 4, 0); g.lineTo((i + 4) * N / 4, N); g.stroke(); g.beginPath(); g.moveTo(i * N / 4, N); g.lineTo((i + 4) * N / 4, 0); g.stroke(); } }
  else if(k === "tread"){ g.fillStyle = gy(206, 1); g.fillRect(0, 0, N, N); const c = N / 4, bar = (x, y, a, dx, v) => { g.save(); g.translate(x + dx, y + dx); g.rotate(a); g.fillStyle = gy(v, 1); g.beginPath(); g.ellipse(0, 0, c * 0.46, c * 0.13, 0, 0, 6.2832); g.fill(); g.restore(); }; for(let y = -1; y < 5; y++) for(let x = -1; x < 5; x++){ const a = (x + y) % 2 ? Math.PI / 4 : -Math.PI / 4, X = (x + 0.5) * c, Y = (y + 0.5) * c; bar(X, Y, a, 1.6, 120); bar(X, Y, a, 0, 252); } }      // v377: the raised bars of a chequer plate
  else if(k === "grate"){ g.fillStyle = gy(38, 1); g.fillRect(0, 0, N, N); for(let i = 0; i < 3; i++){ g.fillStyle = gy(250, 1); g.fillRect(i * N / 3 + 2, 0, 6, N); g.fillStyle = gy(150, 1); g.fillRect(i * N / 3 + 8, 0, 3, N); } for(let i = 0; i < 3; i++){ g.fillStyle = gy(222, 1); g.fillRect(0, i * N / 3 + 4, N, 6); } }      // an open grating: bars, and dark between them
  else if(k === "brush"){ for(let i = 0; i < 260; i++){ g.fillStyle = gy(222 + Math.round(R() * 33), 0.22); g.fillRect(0, R() * N, N, 1); } }
  return (_dwRlCv[k] = cv);
}
const _dwRlTxC = {};
function dwRlTex(k){
  if(!DW_RL_TX[k] || typeof THREE.CanvasTexture !== "function") return null;
  if(_dwRlTxC[k]){ const cv = _dwRlCanvas(k), t = _dwRlTxC[k]; if(t.image !== cv){ t.image = cv; t.needsUpdate = true; } return t; }
  const T = THREE, t = new T.CanvasTexture(_dwRlCanvas(k)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.name = "gk-" + k; t.repeat.set(1 / DW_RL_TX[k], 1 / DW_RL_TX[k]); t.userData = {keep:1}; if(T.sRGBEncoding) t.encoding = T.sRGBEncoding;
  return (_dwRlTxC[k] = t);
}
// The class of a colour that no model named: greys are metal, whites and
// strong colours are paint, near-black is plastic, greens and earths are dull.
function _dwRlClass(hex){
  const n = parseInt(hex, 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx - mn < 1e-6 ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1) + 1e-6);
  let h = 0; if(mx > mn){ h = mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h *= 60; }
  if(l < 0.24) return "plastic";
  if(s < 0.14) return l > 0.84 ? "paint" : l < 0.4 ? "paint" : "galv";
  if(h >= 65 && h <= 150 && s > 0.2 && l < 0.72) return "leaf";
  if(h >= 14 && h <= 48 && s < 0.62 && l > 0.2 && l < 0.75) return "matt";
  return "paint";
}

// ── The kit's new parts ─────────────────────────────────────────────────────
// _dwRlDet: 2 full · 1 lighter (many things in view) · 0 plain (big exports)
let _dwRlDet = 2;
// What stands outside (trees, cars, roads, fences) is always in view and never goes back to the plain
// shapes: its new light ones cost no more than the old. 0: the same as the rest, but not under 1.
let _dwRlOut = 0;
function dwRlAt(it, f){
  const w = Math.max(1, _dwRlOut || _dwRlDet); if(w === _dwRlDet || !dwRlOk() || typeof dwOutdoor !== "function" || !dwOutdoor(it)) return f();
  const d0 = _dwRlDet; _dwRlDet = w; try{ return f(); } finally { _dwRlDet = d0; }
}
const _dwRlKit0 = _dw3MdKit;
_dw3MdKit = function(mat){
  const K = _dwRlKit0(mat);
  if(K.rl || !dwRlOk()) return K;
  const T = THREE, gc = new Map(), mc = new Map(), r3 = v => Math.round(v * 2000) / 2000;
  const geo = (k, f) => { k = _dwRlDet + k; let g = gc.get(k); if(!g) gc.set(k, g = f()); return g; };
  K.rl = 1; K.det = () => _dwRlDet;
  // a named finish, or a colour with a class: K.F("oak"), K.F("#C62828", "paint")
  K.F = (n, cls, tx, nm) => {
    const D = DW_RL_F[n], c = D ? (cls && cls[0] === "#" ? cls : D[0]) : n, m = D ? D[1] : cls || "", t = D ? D[2] : tx || "", name = D ? D[3] : nm || "", k = c + "|" + m + "|" + t + "|" + name;
    let x = mc.get(k); if(!x){ x = mat(c, m === "glow" ? {emissive:new T.Color(c), emissiveIntensity:0.9} : {}); if(name) x.name = name; x.userData = x.userData || {}; x.userData.rl = {m, tx:t}; mc.set(k, x); }
    return x;
  };
  K.gl = (c, op, nm) => { const k = "gl" + c + op; let x = mc.get(k); if(!x){ x = mat(c || "#BFD9E6", {transparent:true, opacity:op || 0.3, depthWrite:false}); x.name = nm || "Glass"; x.userData = {rl:{m:"glass"}}; mc.set(k, x); } return x; };
  const put = (g, ge, c, o, x, y, z) => { const m = new T.Mesh(ge, typeof c === "string" ? (DW_RL_F[c] ? K.F(c) : K.M(c, o)) : c); const tr = m.material.transparent; m.castShadow = !tr; m.receiveShadow = true; m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  K.put = put;
  const box0 = K.box;
  K.box = (g, x, y, z, dx, dy, dz, c, o) => {
    if(typeof c === "string" && DW_RL_F[c]) c = K.F(c);
    const mn = Math.min(dx, dy, dz);
    if(_dwRlDet < 1 || !(mn > 0.005) || (_dwRlDet < 2 && (mn < 0.03 || Math.max(dx, dy, dz) < 0.2))) return box0(g, x, y, z, dx, dy, dz, c, o);
    const r = o && o.r != null ? Math.min(o.r, mn * 0.49) : Math.min(0.006, mn * 0.16), m = put(g, geo("b" + r3(dx) + "," + r3(dy) + "," + r3(dz) + "," + r3(r), () => _rlBox(dx, dy, dz, r)), c, o, x, y, z + dz / 2);
    if(o && o.op != null) m.castShadow = false; m.userData.bx = [dx, dy, dz]; return m;
  };
  const cyl0 = K.cyl;
  K.cyl = (g, x, y, z, r, len, c, ax, o) => {
    if(!(r > 0 && len > 0)) return null;
    if(typeof c === "string" && DW_RL_F[c]) c = K.F(c);
    if(_dwRlDet < 1) return cyl0(g, x, y, z, r, len, c, ax, o);
    const m = cyl0(g, x, y, z, r, len, c, ax, o); if(!m) return null;
    const seg = _dwRlDet > 1 ? (r > 0.25 ? 36 : r > 0.05 ? 24 : r > 0.012 ? 14 : 9) : (r > 0.25 ? 22 : r > 0.05 ? 12 : 6), b = _dwRlDet < 2 && r < 0.06 ? 0 : Math.min(0.004, r * 0.18, len * 0.2);
    m.geometry = geo("c" + r3(r) + "," + r3(len) + "," + seg, () => { const q = _rlLathe(b ? [[0, -len / 2], [r - b, -len / 2], [r, -len / 2 + b], [r, len / 2 - b], [r - b, len / 2], [0, len / 2]] : [[0, -len / 2], [r, -len / 2], [r, len / 2], [0, len / 2]], seg); q.rotateX(-Math.PI / 2); return q; });
    return m;
  };
  const sph0 = K.sph;
  K.sph = (g, x, y, z, r, c, half, o) => {
    if(typeof c === "string" && DW_RL_F[c]) c = K.F(c); const m = sph0(g, x, y, z, r, c, half, o); if(!m || _dwRlDet < 1) return m;
    const seg = _dwRlDet > 1 ? (r > 0.3 ? 32 : r > 0.05 ? 24 : 12) : (r > 0.3 ? 18 : r > 0.05 ? 12 : 8);
    m.geometry = geo("s" + r3(r) + (half || "") + seg, () => half === "lo" ? new T.SphereGeometry(r, seg, seg >> 2, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) : half === "up" ? new T.SphereGeometry(r, seg, seg >> 2, 0, Math.PI * 2, 0, Math.PI / 2) : new T.SphereGeometry(r, seg, seg >> 1)); return m;
  };
  // an outline (flat x,y list) pushed up, with eased edges; ax "x": the outline is y,z · "y": x,z
  K.ext = (g, x, y, z, poly, h0, h1, c, o) => put(g, geo("e" + poly.map(r3).join() + "|" + r3(h0) + "|" + r3(h1) + "|" + (o && o.b || 0) + (o && o.ax || "") + (o && o.holes ? JSON.stringify(o.holes) : ""), () => _rlExt(poly, h0, h1, _dwRlDet < 1 ? 0 : o && o.b, o && o.ax, o && o.holes)), c, o, x, y, z);
  // a board with rounded corners (r) and eased edges (b)
  K.slab = (g, x, y, z, dx, dy, dz, r, c, o) => K.ext(g, x, y, z, _rlRect(dx, dy, r, _dwRlDet > 1 ? 5 : 2), 0, dz, c, Object.assign({b:_dwRlDet < 2 && dz < 0.05 ? 0 : Math.min(0.004, dz * 0.25)}, o || {}));
  // turned about z: [[r,z]…] from the bottom centre up
  K.lathe = (g, x, y, z, prof, c, o) => { const seg = _dwRlDet > 1 ? o && o.seg || 28 : Math.min(14, o && o.seg || 14); return put(g, geo("l" + prof.map(q => r3(q[0]) + "," + r3(q[1])).join(";") + "|" + seg, () => _rlLathe(prof, seg)), c, o, x, y, z); };
  K.tube = (g, pts, r, c, o) => { const p = o && o.bend ? _rlBend(pts, o.bend, _dwRlDet > 1 ? 5 : 2) : pts, seg = _dwRlDet > 1 ? o && o.seg || (r > 0.02 ? 12 : 8) : Math.min(5, o && o.seg || 5); return put(g, geo("t" + p.map(q => q.map(r3).join()).join(";") + "|" + r3(r) + "|" + seg + (o && o.closed ? "c" : "") + (o && o.ry ? "f" + r3(o.ry) : ""), () => _rlTube(p, r, seg, o && o.closed, o && o.ry)), c, o); };
  K.loft = (g, x, y, z, key, rings, c, o) => put(g, geo("o" + key, () => _rlLoft(typeof rings === "function" ? rings() : rings, o)), c, o, x, y, z);
  // a cushion: soft on every side
  K.cush = (g, x, y, z, dx, dy, dz, c, o) => { const n = o && o.n || 6, seg = _dwRlDet > 1 ? 28 : 14, e = Math.min(dz / 2, dx / 2, dy / 2) * (o && o.soft || 0.75), lv = _dwRlDet > 1 ? 5 : 2;
    return put(g, geo("u" + [dx, dy, dz, e, n].map(r3).join(), () => { const R = []; const rg = (z1, i) => R.push(_rlSe(0, 0, z1, dx / 2 - i, dy / 2 - i, n, seg)); for(let k = 0; k <= lv; k++){ const t = k / lv * Math.PI / 2; rg(e * (1 - Math.sin(t)), e * (1 - Math.cos(t))); } const S = R.slice().map(q => q.map(p => p.slice())); S.sort((a, b) => a[0][2] - b[0][2]); const up = S.slice().reverse().map(q => q.map(p => [p[0], p[1], dz - p[2]])); return _rlLoft(S.concat(up), {crease:1.2}); }), c, o, x, y, z); };
  return K;
};

// ── From plain to real: the finishing pass of a view ────────────────────────
function _dwRlByName(n){
  if(/^Wall tops/.test(n)) return "matt"; if(/^Glass/.test(n)) return "glass"; if(/^Aluminium/.test(n)) return "alu";
  if(/^Wall /.test(n)) return /steel|sandwich|clad/i.test(n) ? "matt" : /glass/i.test(n) ? "glass" : "plaster";
  if(/^Slab|concrete/i.test(n)) return "stone"; return "";
}
// The material a view draws, from the plain one a model was built with. The
// plain one stays as it was: the exports read its colour and its name.
function _dwRlConv(mt, C){
  if(!mt || mt.isMeshStandardMaterial || mt.isShaderMaterial) return mt;
  const T = THREE;
  if(!mt.isMeshLambertMaterial && !mt.isMeshPhongMaterial){                       // labels, cones, lines keep their exact colour
    if(!(mt.userData && mt.userData.lin)){ if(mt.color) mt.color.convertSRGBToLinear(); if(mt.map && T.sRGBEncoding) mt.map.encoding = T.sRGBEncoding; mt.toneMapped = false; mt.userData = Object.assign(mt.userData || {}, {lin:1}); mt.needsUpdate = true; }
    return mt;
  }
  if(C.has(mt)) return C.get(mt);
  const hex = mt.color.getHexString(), u = mt.userData && mt.userData.rl || {}, op = mt.transparent ? mt.opacity : 1, cls = u.m || _dwRlByName(mt.name || "") || (op < 0.6 ? "glass" : _dwRlClass(hex)), Q = DW_RL_M[cls] || DW_RL_M.paint;
  const em = mt.emissive && mt.emissive.getHex() ? mt.emissive.getHexString() + "," + mt.emissiveIntensity : "", tx = mt.map || (u.tx ? dwRlTex(u.tx) : null);
  const key = [hex, op, mt.transparent ? 1 : 0, tx ? tx.uuid : "", cls, mt.side, em, mt.depthWrite ? 1 : 0, mt.polygonOffset ? 1 : 0, mt.alphaTest || 0, mt.userData && mt.userData.dv ? 1 : 0, /^Ceiling/.test(mt.name || "") ? mt.name : ""].join("|");
  let m = C.get(key);
  if(!m){
    if(mt.map && T.sRGBEncoding) mt.map.encoding = T.sRGBEncoding;
    m = new T.MeshStandardMaterial({color:mt.color.clone().convertSRGBToLinear(), roughness:Q[0], metalness:Q[1], envMapIntensity:Q[2] * DW_RL_ENV, transparent:mt.transparent, opacity:mt.opacity, side:mt.side, depthWrite:mt.depthWrite, map:tx || null});
    if(cls === "glass" && op < 0.6) m.opacity = Math.min(0.9, op * 0.9);
    if(em){ m.emissive = mt.emissive.clone().convertSRGBToLinear(); m.emissiveIntensity = mt.userData && mt.userData.em || (mt.emissiveIntensity > 0.5 ? 1.15 : mt.emissiveIntensity * 0.35); }
    if(mt.polygonOffset){ m.polygonOffset = true; m.polygonOffsetFactor = mt.polygonOffsetFactor; m.polygonOffsetUnits = mt.polygonOffsetUnits; }
    if(mt.alphaTest) m.alphaTest = mt.alphaTest;
    if(/^Ceiling/.test(mt.name || "")){ m.roughness = 1; m.shadowSide = T.DoubleSide; m.emissiveMap = m.map; }      // v358
    m.name = mt.name || ""; m.userData = {hex, cls, tx:!mt.map && u.tx || ""}; if(mt.userData && mt.userData.dv) m.userData.dv = 1;
    C.set(key, m);
  }
  C.set(mt, m); return m;
}
// Texture co-ordinates for a part that has none: seen from its three sides,
// wood with its grain along the longest side. Metres; the picture's repeat does the rest.
function _dwRlUV(P, N, i, L, out, sc, off){
  const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), p = [P.getX(i) * sc[0], P.getY(i) * sc[1], P.getZ(i) * sc[2]], a = nz >= nx && nz >= ny ? 2 : nx >= ny ? 0 : 1, b = a === 0 ? 1 : 0, c = a === 2 ? 1 : 2;
  if(L === b){ out[0] = p[c] + off; out[1] = p[b] + off; } else if(L === c || L < 0){ out[0] = p[b] + off; out[1] = p[c] + off; } else { out[0] = p[b] + off; out[1] = p[c] * 0.25 + off; }
}
function _dwRlLong(g){ if(!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; return s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2; }
// Every part of `root` into one mesh per material. conv(mat) gives the material
// to draw with. Parts in `keep` and the things that are not solids stay as they are.
// v360: while one walks, what can move or go dark is noted: where its points lie in the joined
// part, so a door turns without being a part of its own (96-dwg-sim.js). null: nothing is noted.
let _dsRec = null;
function dsTag(root, L, t){ t.root = root; t.R = []; t.O = []; L.forEach(g => g.traverse(m => { m.userData.sm = t; })); _dsRec.push(t); return t; }
function dwRlMerge(root, conv, keep){
  const T = THREE, B = new Map(), gone = [], inv = new T.Matrix4(), M = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3(), sv = new T.Vector3(), uv = [0, 0];
  root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  const walk = o => {
    if(!o.visible || (keep && keep.has(o)) || (o.userData && o.userData.nb)) { if(o.userData && o.userData.nb && o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); return; }
    if(o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && o.geometry.attributes.normal && o.geometry.type !== "PlaneGeometry"){
      const g = o.geometry, ms = Array.isArray(o.material) ? o.material : [o.material], cnt = g.index ? g.index.count : g.attributes.position.count;
      if(ms.every(m => m && (m.isMeshLambertMaterial || m.isMeshPhongMaterial))){
        const parts = g.groups && g.groups.length && ms.length > 1 ? g.groups : [{start:0, count:cnt, materialIndex:0}];
        parts.forEach(q => {
          const m0 = ms[q.materialIndex || 0] || ms[0], m1 = conv(m0), c = Math.min(cnt - q.start, q.count); if(!(c > 2)) return;
          const k = m1.uuid + (o.castShadow ? "c" : "") + (o.receiveShadow ? "r" : "") + (o.renderOrder || 0);
          let b = B.get(k); if(!b) B.set(k, b = {m:m1, cs:o.castShadow, rs:o.receiveShadow, ro:o.renderOrder || 0, L:[], nv:0, ni:0});
          b.L.push([o, g, q.start, c, m0]); b.ni += c; b.nv += parts.length > 1 ? c : g.attributes.position.count;
        });
        gone.push(o);
      } else o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    } else if(o.isMesh || o.isSprite || o.isLine || o.isPoints) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    if(o.isMesh && o.userData.sm && gone[gone.length - 1] !== o) o.userData.sm.O.push(o);
    o.children.forEach(walk);
  };
  root.children.forEach(walk);
  const made = [];
  B.forEach(b => {
    const P = new Float32Array(b.nv * 3), N = new Float32Array(b.nv * 3), UV = b.m.map ? new Float32Array(b.nv * 2) : null, I = b.nv > 65535 ? new Uint32Array(b.ni) : new Uint16Array(b.ni); let vi = 0, ii = 0;
    b.L.forEach(([o, g, s, c, m0]) => {
      M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const flip = M.determinant() < 0, A = g.attributes, whole = g.index ? c === g.index.count : c === A.position.count, own = m0.map && A.uv, ix = g.index;
      let sc, L, off = 0; if(UV && !own){ sv.setFromMatrixScale(M); sc = [sv.x, sv.y, sv.z]; L = _dwRlLong(g); off = ((M.elements[12] * 7.13 + M.elements[13] * 3.77) % 1 + 1) % 1 * 0.37; }
      const vert = i => { v.fromBufferAttribute(A.position, i).applyMatrix4(M); n.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); P[3 * vi] = v.x; P[3 * vi + 1] = v.y; P[3 * vi + 2] = v.z; N[3 * vi] = n.x; N[3 * vi + 1] = n.y; N[3 * vi + 2] = n.z; if(UV){ if(own){ UV[2 * vi] = A.uv.getX(i); UV[2 * vi + 1] = A.uv.getY(i); } else { _dwRlUV(A.position, A.normal, i, L, uv, sc, off); UV[2 * vi] = uv[0]; UV[2 * vi + 1] = uv[1]; } } vi++; };
      const v0 = vi;
      if(whole){ for(let i = 0; i < A.position.count; i++) vert(i); for(let i = 0; i < c; i += 3){ const a = v0 + (ix ? ix.getX(i) : i), e = v0 + (ix ? ix.getX(i + 1) : i + 1), f = v0 + (ix ? ix.getX(i + 2) : i + 2); I[ii++] = a; I[ii++] = flip ? f : e; I[ii++] = flip ? e : f; } }
      else { for(let i = 0; i < c; i++) vert(ix ? ix.getX(s + i) : s + i); for(let i = 0; i < c; i += 3){ I[ii++] = v0 + i; I[ii++] = v0 + i + (flip ? 2 : 1); I[ii++] = v0 + i + (flip ? 1 : 2); } }
      if(o.userData.sm){ const e = {m:null, v:v0, n:vi - v0}; o.userData.sm.R.push(e); (b.T = b.T || []).push(e); }
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(vi * 3 === P.length ? P : P.slice(0, vi * 3), 3)); g.setAttribute("normal", new T.BufferAttribute(N.length === vi * 3 ? N : N.slice(0, vi * 3), 3)); if(UV) g.setAttribute("uv", new T.BufferAttribute(UV.length === vi * 2 ? UV : UV.slice(0, vi * 2), 2)); g.setIndex(new T.BufferAttribute(I.length === ii ? I : I.slice(0, ii), 1));
    const m = new T.Mesh(g, b.m); m.castShadow = b.cs; m.receiveShadow = b.rs; m.renderOrder = b.ro; m.userData.mg = 1; made.push(m); if(b.T) b.T.forEach(e => { e.m = m; });
  });
  gone.forEach(o => { if(!o.children.length && o.parent) o.parent.remove(o); else { o.geometry = new T.BufferGeometry(); o.visible = true; o.isMesh = false; } });
  made.forEach(m => root.add(m)); root.updateMatrixWorld(true);
  return made;
}

// ── Sky, sun and the picture ────────────────────────────────────────────────
// What shiny things reflect: a clear sky, a light horizon, the ground, and a
// few bright panels, as windows and lamps would show on steel and glass.
function dwRlEnv(R){
  if(R._gkEnv) return R._gkEnv;
  const T = THREE, sc = new T.Scene();
  try{
    const dome = new T.SphereGeometry(50, 32, 16), c = [], P = dome.attributes.position, up = new T.Color("#A9BEDA"), mid = new T.Color("#F3F2EC"), lo = new T.Color("#8D8A84"), q = new T.Color(); [up, mid, lo].forEach(x => x.convertSRGBToLinear());
    for(let i = 0; i < P.count; i++){ const h = P.getZ(i) / 50; if(h >= 0) q.copy(mid).lerp(up, Math.pow(h, 0.55)).multiplyScalar(1.05 + 0.35 * h); else q.copy(mid).lerp(lo, Math.min(1, -h * 5)).multiplyScalar(0.8); c.push(q.r, q.g, q.b); }
    dome.setAttribute("color", new T.Float32BufferAttribute(c, 3)); sc.add(new T.Mesh(dome, new T.MeshBasicMaterial({vertexColors:true, side:T.BackSide})));
    const lamp = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({side:T.DoubleSide})); m.material.color.setRGB(k, k * 0.97, k * 0.9); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    lamp(-16, -27, 30, 16, 16, 9); lamp(30, -8, 14, 5, 18, 4); lamp(8, 30, 16, 14, 7, 3); lamp(-30, 10, 12, 4, 16, 3);
    const G = new T.PMREMGenerator(R), rt = G.fromScene(sc, 0.03, 0.1, 100); G.dispose();
    sc.traverse(o => { if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); });
    return (R._gkEnv = rt.texture);
  }catch(e){ console.warn("3d sky", e); return null; }
}
let _dwRlSkyC = null;
function _dwRlSky(){
  const T = THREE; if(!_dwRlSkyC){ const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = dw3Cv(c), q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, "#BCD3EA"); q.addColorStop(0.42, "#E2ECF4"); q.addColorStop(0.6, "#EFF2F3"); q.addColorStop(1, "#E3E6E8"); g.fillStyle = q; g.fillRect(0, 0, 4, 256); _dwRlSkyC = c; }
  const t = new T.CanvasTexture(_dwRlSkyC); if(T.sRGBEncoding) t.encoding = T.sRGBEncoding; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
}
// The renderer's and the lights' settings; false where the view stays plain.
function dwRlDress(S, R, o){
  o = o || {}; const T = THREE; if(!dwRlOk() || !R || S.lite) return false;
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.86;
  const env = dwRlEnv(R); S.scene.environment = env;
  if(S.hemi){ S.hemi.color.set("#F4F6F8").convertSRGBToLinear(); S.hemi.groundColor.set("#A8A39A").convertSRGBToLinear(); S.hemi.intensity = env ? 0.12 : 0.85; }
  if(S.sun){ const sz = S.size || 20; if(!S.bl && !o.keepSun) S.sun.position.set(-0.95 * sz, -0.62 * sz, 1.25 * sz);      // from the left of the usual view, so the shadows show
    S.sun.color.set("#FFF1DC").convertSRGBToLinear(); S.sun.intensity = o.sun != null ? o.sun : 2.0; S.sun.shadow.bias = -0.0005; S.sun.shadow.normalBias = 0.025; S.sun.shadow.radius = 2.4; }
  if(o.sky !== false){ if(!S.sky) S.sky = _dwRlSky(); S.scene.background = S.sky; }
  return true;
}
// Soft darkening where walls and furniture stand on the floor (one flat sheet)
function _dwRlContact(S, root){
  try{
    const T = THREE, d = S.d, u = dwUpm(d) || 1, m = dwArchModel(d), b = S.bb; if(!b || S.opt.noFloor || !(d.walls || []).length) return;
    const mg = 1, W = b.x1 - b.x0 + 2 * mg, H = b.y1 - b.y0 + 2 * mg; if(!(W > 1 && H > 1) || W > 220 || H > 220) return;
    const k = Math.min(1024 / Math.max(W, H), 48), cw = Math.max(8, Math.round(W * k)), ch = Math.max(8, Math.round(H * k)), mk = () => { const c = document.createElement("canvas"); c.width = cw; c.height = ch; return c; }, cv = mk(), G = cv.getContext("2d"), OF = 4000;
    const px = x => ((x - S.cx) / u - b.x0 + mg) * k, py = y => ch - ((y - S.cy) / u - b.y0 + mg) * k;
    // the footprints on one sheet each, then one soft shadow of the sheet
    const wl = mk(), fu = mk(); let g = null; const path = p => { g.beginPath(); for(let i = 0; i < p.length; i += 2) g[i ? "lineTo" : "moveTo"](px(p[i]), py(p[i + 1])); g.closePath(); g.fill(); };
    const rect = (x, y, w, h, an) => { const a = (Number(an) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), q = []; [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([p, r]) => q.push(Number(x) + p * c - r * s, Number(y) + p * s + r * c)); path(q); };
    g = wl.getContext("2d"); g.fillStyle = "#000"; m.pieces.forEach(p => { if(p.r.ty !== "glass") path(p.poly); });
    (d.cols || []).forEach(f => rect(f.x, f.y, (Number(f.w) || 0.4) * u / 2, (Number(f.dp) || Number(f.w) || 0.4) * u / 2, f.a));
    g = fu.getContext("2d"); g.fillStyle = "#000";
    (d.fx || []).forEach(f => { const K = DW_FX[f.k]; if(!K || K.hole || f.k === "balcony" || f.k === "ramp") return; rect(f.x, f.y, (Number(f.w) || K.w) * u * 0.46, (Number(f.dp) || K.dp) * u * 0.46, f.a); });
    (d.items || []).forEach(it => { const K = dwKind(it.k); if(!K || !K.rack && !(typeof dwMdSize === "function" && dwMdSize(it))) return; const z = dwMdFoot(it, d); if(z && !K.under) rect(z.x, z.y, z.hd, z.hw, z.a); });
    G.shadowOffsetX = OF; [[wl, 0.7, 0.6], [wl, 0.18, 0.3], [fu, 0.3, 0.5]].forEach(([c, r, a]) => { G.shadowColor = `rgba(18,22,30,${a})`; G.shadowBlur = Math.max(1, r * k); G.drawImage(c, -OF, 0); });
    const t = new T.CanvasTexture(cv), M = new T.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, toneMapped:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1}), me = new T.Mesh(new T.PlaneGeometry(W, H), M);
    M.userData = {lin:1}; me.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0.0065); me.renderOrder = 1; me.userData.nb = 1; me.userData.ao = 1; root.add(me);
  }catch(e){ console.warn("3d contact", e); }
}
// Real materials with every part left where it is: for the views that hide, turn
// or look for single parts (the camera's picture, the site photo, one rack).
function dwRlSkin(root, C){
  C = C || new Map(); if(!root || !dwRlOk()) return C;
  root.traverse(x => { if(!x.material || (x.material.isShadowMaterial)) return; x.material = Array.isArray(x.material) ? x.material.map(m => _dwRlConv(m, C)) : _dwRlConv(x.material, C); if(x.isMesh && x.material.map && !x.geometry.attributes.uv && x.geometry.attributes.normal) dwRlUVs(x); });
  return C;
}
// Picture places for a part that has none, at its real size
function dwRlUVs(m){
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, s = new THREE.Vector3(), U = new Float32Array(P.count * 2), q = [0, 0]; m.updateWorldMatrix(true, false); s.setFromMatrixScale(m.matrixWorld); const L = _dwRlLong(g);
  for(let i = 0; i < P.count; i++){ _dwRlUV(P, N, i, L, q, [s.x, s.y, s.z], 0); U[2 * i] = q[0]; U[2 * i + 1] = q[1]; } g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
}
// Called when a view (or the scene of a picture) has its model: plain parts in, real picture out.
function dwRlFinish(S, R, o){
  if(!S || !S.root || !R || !dwRlOk()) return;
  o = o || {};
  if(S.rl === S.root){ if(S.rlR !== R){ S.rlR = R; dwRlDress(S, R, o); } return; }      // another picture of the same model
  S.rl = S.root; S.rlR = R; const T = THREE, C = new Map(), t0 = Date.now(), keep = o.keep;
  try{
    const real = dwRlDress(S, R, o);
    if(real && !o.noAO && !S.bl) _dwRlContact(S, S.root);
    if(real) S.root.children.forEach(x => { if(x.isMesh && x.geometry && x.geometry.type === "PlaneGeometry" && !x.userData.ao && !x.userData.own && x.material && x.material.isMeshLambertMaterial && !x.material.map){ x.material.userData = {rl:{m:"stone"}}; x.material.color.set("#B9B8B3"); } });
    if(o.parts){ if(real) S.root.children.slice().forEach(q => { let n = 0; if(q.isGroup) q.traverse(x => { if(x.isMesh) n++; }); if(n > 2) dwRlMerge(q, mt => _dwRlConv(mt, C)); else dwRlSkin(q, C); }); return; }
    dwRlMerge(S.root, real ? mt => _dwRlConv(mt, C) : mt => mt, keep);
    if(real) S.root.traverse(x => { if(x.isMesh && x.geometry.type === "PlaneGeometry" && !x.userData.ao) x.material = Array.isArray(x.material) ? x.material.map(m => _dwRlConv(m, C)) : _dwRlConv(x.material, C); });
    if(R.shadowMap){ R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; }
    if(real && S.scene.fog && !o.keepFog) S.scene.fog.color.set("#E9EDF0");
    S.rlMs = Date.now() - t0;
  }catch(e){ console.warn("3d finish", e); }
}

// ── The live view: finish after every build, sharp at rest, light in motion ──
const _dwRlBuild0 = _dw3Build;
_dw3Build = function(){
  const S = _dw3;
  if(S && S.R && !S.bl && dwRlOk()){ _dwRlDet = dwRlFit(S, _dwRlBuild0, S.rlDet != null ? S.rlDet : dwRlDetOf(S.d)); S.rlDet = _dwRlDet; } else _dwRlBuild0();
  if(!S || !S.R || S.bl) return;
  S.lite = dwRlLite(); dwRlFinish(S, S.R); _dw3Need();
};
// Few things in view: every part in full. Hundreds of them: lighter shapes.
function dwRlLoad(d){
  return ((d && d.fx) || []).length + ((d && d.items) || []).reduce((a, it) => a + (it.k === "site_tree" ? 6 : it.k === "site_hedge" || it.k === "site_shrub" ? 3 : it.k === "site_area" && typeof dwSiteArea === "function" ? Math.min(250, dwSiteArea(it).nTrees || 0) * 4 : /^pk_/.test(it.k) ? 14 : 0.7), 0);
}
function dwRlDetOf(d){ return dwRlLoad(d) > 420 ? 1 : 2; }
// Triangles of a model as it stands in memory
function dwRlCount(root){ let n = 0; root.traverse(o => { if(o.isMesh && o.visible && o.geometry && o.geometry.attributes && o.geometry.attributes.position){ const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; }
// Builds with full shapes and, when that comes to more than a phone turns
// smoothly, again with lighter ones; at 0 the furniture and devices are the
// plain old ones; the doors and windows (opt.shell) and what stands outside stay real.
const DW_RL_MAX = [Infinity, 1400000, 650000];
function dwRlFit(S, build, det, max){
  const d0 = _dwRlDet; S.opt.shell = true; det = Math.max(0, Math.min(2, det));
  try{ for(;;){ _dwRlDet = det; build(); if(det < 1 || dwRlCount(S.root) <= (max || DW_RL_MAX)[det]) return det; det--; } } finally { _dwRlDet = d0; }
}
const DW_RL_PR = () => Math.min(2, window.devicePixelRatio || 1);
_dw3Need = function(){
  const S = _dw3; if(!S || S.need || !S.R || (S.walk && S.walk.raf)) return;      // v361: a walk in progress draws every frame itself
  const now = () => typeof performance !== "undefined" ? performance.now() : Date.now();
  S.need = true; S.rlC = !!S.rlE && now() - S.rlE < 10;            // asked for again at once: the frames follow each other
  requestAnimationFrame(() => {
    if(_dw3 !== S) return; S.need = false; if(S.walk && S.walk.raf) return;
    const mv = !S.walk && !!(S.ptr && S.ptr.size), full = DW_RL_PR(), t = now();
    if(mv && S.rlC && S.rlT && t - S.rlT < 250){                            // the time from one moving frame to the next tells what this phone can do
      const f = t - S.rlT; S.rlF = S.rlF ? S.rlF * 0.8 + f * 0.2 : f;
      if(S.rlF > 34 && (S.rlQ || 1) > 0.5){ S.rlQ = Math.max(0.5, (S.rlQ || 1) - 0.18); S.rlF = 0; }
    }
    S.rlT = mv ? t : 0;
    const want = mv ? Math.max(0.75, full * (S.rlQ || 1)) : S.walk ? full * (S.wkQ || 1) : full;      // v361: inside, the picture keeps one sharpness, moving or not
    if(Math.abs(S.R.getPixelRatio() - want) > 0.01) S.R.setPixelRatio(want);
    S.R.render(S.scene, S.cam); S.rlE = now();
    if(mv && want < full){ clearTimeout(S.rlS); S.rlS = setTimeout(() => { if(_dw3 === S && !S.ptr.size) _dw3Need(); else if(_dw3 === S) S.rlS = setTimeout(() => _dw3Need(), 400); }, 160); }
  });
};
window.dw3dLook = function(){
  const S = _dw3; if(!S) return; const lite = !dwRlLite();
  try{ if(lite) localStorage.setItem("dw3_look", "lite"); else localStorage.removeItem("dw3_look"); }catch(e){}
  S.lite = lite; const R = S.R, T = THREE;
  if(lite){ R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; S.scene.environment = null; S.scene.background = new T.Color("#E9EEF3"); S.hemi.color.set(0xffffff); S.hemi.groundColor.set(0xc3cbd3); S.hemi.intensity = 0.92; S.sun.color.set(0xffffff); S.sun.intensity = 0.34; S.sun.shadow.normalBias = 0; S.sun.shadow.bias = -0.0004;
    if(R.shadowMap) R.shadowMap.autoUpdate = true; }      // v370: a building in the plain look kept the shadows it had when it was switched, whatever floor was shown
  _dw3Bar(); _dw3Build(); _dw3Need();
};
const _dwRlBar0 = _dw3Bar;
_dw3Bar = function(){
  _dwRlBar0(); const S = _dw3, b = document.getElementById("dw3bar"); if(!S || !b || !S.R || !dwRlOk()) return;
  b.insertAdjacentHTML("beforeend", `<span class="dw3-sep"></span><button type="button" class="${dwRlLite() ? "" : "on"}" onclick="dw3dLook()" aria-label="Realistic materials and light">Realistic</button>`);
};
Object.assign(window, {dwRlAt, dwRlOk, dwRlFinish, dwRlFit, dwRlSkin, dwRlDress, dw3dLook:window.dw3dLook});
