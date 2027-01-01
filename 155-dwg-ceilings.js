// Girêk — ELV Drawings (v382) · the ceiling of a room: none with the services in view, gypsum board, tiles of any size; tiles lifted out for a test
// ═══════════════════════════════════════════════════════════════════════════
//  A room had a false ceiling or none, and tiles were always 600 × 600. Now:
//   · the kind is chosen per room or for several at once: none (the underside of
//     the slab with trays, pipes and lamps in view), gypsum board, tiles, metal;
//   · tiles have a size: the usual modules or one's own, a grid 24 or 15 mm wide,
//     turned or not; they are laid out as an installer does, from the middle, the
//     cut ones at the walls no narrower than 200 mm where the room allows it;
//   · for a test, tiles, a part or the whole ceiling come out in 3D and in the walk
//     and go back in. That is kept beside the drawing while the app is open, never
//     in it: neither the design nor the bill of quantities changes;
//   · a nozzle or a detector can stand over the false ceiling or under the raised
//     floor, and is counted there.
//
//  Data: rooms[] cl (53): "" · tile · gyp · metal; cm [w, l] module in mm when it is
//  not 600 × 600; cg 15 when the grid is not 24 mm wide; ct 1 turned; cs the
//  underside of the slab in view: "" painted white · conc · blk; cq 1: counted in the
//  bill of quantities (set when the ceiling is chosen; drawings from before are not
//  counted until it is ticked). items[].p.sp: "cv" over the false ceiling, "fv" under
//  the raised floor.
//
//  Figures, each with its source:
//   · module sizes, hangers 1200 × 1200 mm, main runners 1200 mm apart (1800 × 600:
//     1800), perimeter tiles wider than 200 mm, what a square metre takes, 126 mm
//     under the slab to get a tile out, lamps over 3 kg hung by themselves: Rockfon
//     installation guide System T24 X (UK, 03/2023); 1200 × 300 and the 15 mm grid:
//     Rockfon Blanka, product range
//   · gypsum board: hangers 1200 mm, ceiling sections 450 mm apart: British Gypsum
//     White Book, GypCeiling MF
//   · clear height 2.4 m at least, 3 m advised, no false ceiling advised:
//     ANSI/TIA-569-C 6.3.6.1.2; 3 m from the finished floor: ANSI/BICSI 002 as in
//     the data centre directives of RISA (Rwanda)
//   · a void of 800 mm or more has detectors of its own; a smoke detector's element
//     25 to 600 mm under the ceiling, heat 25 to 150: BS 5839-1:2025, Apollo's guide
//   · 300 mm free over a tray, 75 mm between tiles and a tray: written out in the
//     specifications 27 05 28 (City of Houston) and 27 05 36 (Toronto Metropolitan
//     University)
//   · tiles by a nozzle are clipped: Tyco Sapphire manual 1.5.3, Thorn FM-200 manual;
//     within 4 ft (1.2 m): FST, Sealing of rooms. A void is best protected with its
//     room: Tyco Sapphire manual 2.2; what opens to the room is protected with it:
//     NFPA 2001 5.3.4
// ═══════════════════════════════════════════════════════════════════════════
const CE_SZ = [[600, 600], [1200, 600], [1200, 300], [1800, 600]];
const CE_SOF = {"":"Painted white", conc:"Bare concrete", blk:"Painted black"};
const CE_KIND = {"":"None, services in view", gyp:"Gypsum board", tile:"Tiles", metal:"Metal strips"};
// what one square metre takes, by module: main runner, tees of 1800, 1200 and 600 (m), hangers
const CE_USE = {"600x600":{m:0.83, t12:1.67, t6:0.83, h:0.7}, "1200x600":{m:0.83, t12:1.67, h:0.7}, "1800x600":{m:0.55, t18:1.67, h:0.7}};
const CE_V = {edge:0.2, void:0.8, tray:0.3, tile:0.075, noz:1.2, low:2.4, adv:3.0, out:0.126, open:0.6};
function ceMod(r){ const m = r && Array.isArray(r.cm) ? r.cm : null; return r && r.cl === "tile" && m && m[0] >= 100 && m[1] >= 100 ? [m[0] / 1000, m[1] / 1000] : [0.6, 0.6]; }
function ceFace(r){ return r && Number(r.cg) === 15 ? 15 : 24; }
function ceMm(r){ const m = ceMod(r); return `${Math.round(m[0] * 1000)} × ${Math.round(m[1] * 1000)}`; }
function ceLb(r){ const k = r && r.cl; return k === "tile" ? `Suspended ceiling, tiles ${ceMm(r)} mm, grid ${ceFace(r)} mm` : k === "gyp" ? "Gypsum board ceiling" : k === "metal" ? "Metal strip ceiling" : "No false ceiling, services in view"; }

// ── How the tiles lie ───────────────────────────────────────────────────────
// Along the longest wall, from the middle of the room. Everything in metres on the plan; x', y' are turned with the room
const _ceG = new WeakMap();
function ceClip(P, x0, y0, x1, y1){      // a closed line cut at a rectangle
  let S = P; [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].forEach(([a, v, s]) => { const O = [], n = S.length; for(let i = 0; i < n; i++){ const p = S[i], q = S[(i + 1) % n], dp = (p[a] - v) * s, dq = (q[a] - v) * s; if(dp >= -1e-9) O.push(p); if((dp > 1e-9 && dq < -1e-9) || (dp < -1e-9 && dq > 1e-9)){ const t = dp / (dp - dq); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } S = O; }); return S.length > 2 ? S : [];
}
const _ceArea = P => { let a = 0; for(let i = 0, n = P.length; i < n; i++){ const p = P[i], q = P[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function ceAxis(lo, hi, m){ const L = hi - lo, n = Math.floor(L / m + 1e-6), rest = L - n * m; if(rest < 0.02) return lo; let b = rest / 2; if(b < CE_V.edge + 0.002 && n > 0) b = (rest + m) / 2; return lo + b - m; }
function ceGrid(d, r){
  const I = typeof dwRoomInfo === "function" ? dwRoomInfo(d).get(r.id) : null; if(!I || !I.poly || I.dup) return null; const u = dwUpm(d) || 1, m = ceMod(r), k = [I.poly.join(), (I.holes || []).map(h => h.join()).join(";"), u, m.join(), r.ct ? 1 : 0].join("|"), was = _ceG.get(r); if(was && was.k === k) return was.g;
  const pts = p => { const o = []; for(let i = 0; i + 1 < p.length; i += 2) o.push([p[i] / u, p[i + 1] / u]); return o; }, P = pts(I.poly), H = (I.holes || []).map(pts); let bl = 0, a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if(l > bl + 1e-6){ bl = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const h = Math.PI / 2; a = ((a % h) + h) % h; if(a > h / 2 + 1e-9) a -= h; if(Math.abs(a) < 1e-4) a = 0; if(r.ct) a += h; const c = Math.cos(a), s = Math.sin(a), to = p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c], A = P.map(to), B = H.map(q => q.map(to)), b = [Infinity, Infinity, -Infinity, -Infinity]; A.forEach(p => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
  const x0 = ceAxis(b[0], b[2], m[0]), y0 = ceAxis(b[1], b[3], m[1]), nx = Math.ceil((b[2] - x0) / m[0] - 1e-6), ny = Math.ceil((b[3] - y0) / m[1] - 1e-6), C = new Map();
  if(nx * ny <= 60000) for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++){ const q = [x0 + i * m[0], y0 + j * m[1], x0 + (i + 1) * m[0], y0 + (j + 1) * m[1]], p = ceClip(A, q[0], q[1], q[2], q[3]); if(!p.length) continue; const o = B.map(e => ceClip(e, q[0], q[1], q[2], q[3])).filter(e => e.length), ar = Math.abs(_ceArea(p)) - o.reduce((t, e) => t + Math.abs(_ceArea(e)), 0); if(ar < 0.0008) continue; C.set(i + "," + j, {i, j, p, o, a:ar, full:!o.length && ar > m[0] * m[1] * 0.9995, c:[(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]}); }
  const g = {a, c, s, x0, y0, nx, ny, w:m[0], l:m[1], C, b, area:I.area, perim:I.perim || 0, from:(x, y) => [x * c - y * s, x * s + y * c], to, key:(x, y) => { const q = to([x, y]); return Math.floor((q[0] - x0) / m[0]) + "," + Math.floor((q[1] - y0) / m[1]); }, big:nx * ny > 60000}; _ceG.set(r, {k, g}); return g;
}
// What the ceiling takes. Grid and hangers only for the modules the guide gives figures for
function ceQty(d, r){
  if(!r || !r.cl || !DW_CEIL_TY[r.cl] || !dwUpm(d)) return null; const G = ceGrid(d, r); if(!G) return null; let full = 0, cut = 0; if(r.cl === "tile") G.C.forEach(c => { if(c.full) full++; else cut++; }); const m = ceMod(r), U = r.cl === "tile" && CE_USE[`${Math.round(Math.max(...m) * 1000)}x${Math.round(Math.min(...m) * 1000)}`], A = G.area, q = {area:A, full, cut, perim:G.perim || _cePerim(d, r)};
  if(U){ q.main = U.m * A; q.t18 = (U.t18 || 0) * A; q.t12 = (U.t12 || 0) * A; q.t6 = (U.t6 || 0) * A; q.hang = Math.ceil(U.h * A); } return q;
}
function _cePerim(d, r){ const I = dwRoomInfo(d).get(r.id), u = dwUpm(d) || 1; if(!I || !I.poly) return 0; let L = 0; [I.poly].concat(I.holes || []).forEach(p => { for(let i = 0, n = p.length; i < n; i += 2) L += Math.hypot(p[(i + 2) % n] - p[i], p[(i + 3) % n] - p[i + 1]); }); return L / u; }

// ── Over the ceiling, under the floor ───────────────────────────────────────
function ceSp(it){ const s = it && it.p && it.p.sp; return s === "cv" || s === "fv" ? s : it && it.k === "sup_noz" && Number((it.p || {}).h) === 0.15 ? "fv" : ""; }      // the planner's nozzles under the floor (v380) said it with their height
const CE_SPK = /^(sup_noz|sup_det|fa_smoke|fa_heat)$/;
// The underside of the slab over a false ceiling, where the drawing shows one with room over it, else 0
function ceSlab(d, x, y){ const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; return r && dwHdCl(r) ? dwHdRoom(d, r).e || 0 : 0; }
function ceUp(it, d){ if(ceSp(it) !== "cv" || it.k === "sup_noz") return 0; const x = Number(it.x) || 0, y = Number(it.y) || 0, e = ceSlab(d, x, y); return e ? e - dw3pCeil(d, x, y) : 0; }
function ceVoidOf(d, r){ if(!r || !dwHdCl(r)) return 0; const q = dwHdRoom(d, r); return q.e ? dwRound(q.e - q.h, 2) : 0; }

// ── Out for a test ──────────────────────────────────────────────────────────
// drawing → room → {all: 1} or {c: Set of tiles}. Never written into the drawing
const _ceT = new Map();
function ceT(d, r){ const m = d && _ceT.get(d.id); return m && r && m.get(r.id) || null; }
function ceAnyOut(d){ const m = d && _ceT.get(d.id); return !!(m && m.size); }
function ceIsOut(t, k){ return !!t && (!!t.all || t.c.has(k)); }
function ceOutArea(d, r){ const t = ceT(d, r), G = t && ceGrid(d, r); if(!G) return 0; if(t.all) return G.area; let a = 0; t.c.forEach(k => { const c = G.C.get(k); if(c) a += c.a; }); return a; }
function _ceTSet(d, r, t){ let m = _ceT.get(d.id); if(t && (t.all || t.c.size)){ if(!m) _ceT.set(d.id, m = new Map()); m.set(r.id, t); } else if(m){ m.delete(r.id); if(!m.size) _ceT.delete(d.id); } }
// how: "all" · "none" · "near": round the nozzles and detectors that stand over it · {k}: this one
function ceTake(d, r, how){
  const G = ceGrid(d, r); if(!G || !dwHdCl(r)) return 0; if(how === "none"){ _ceTSet(d, r, null); return 0; } if(how === "all"){ _ceTSet(d, r, {all:1, c:new Set()}); return G.C.size; }
  const t = ceT(d, r), c = new Set(t ? t.all ? [...G.C.keys()] : t.c : []); if(how && how.k){ if(!G.C.has(how.k)) return 0; if(c.has(how.k)) c.delete(how.k); else c.add(how.k); }
  else if(how === "near"){ const u = dwUpm(d) || 1, L = ceOver(d, r), R = Math.max(0.35, Math.max(G.w, G.l) * 0.75); L.forEach(p => { const q = G.to([p[0] / u, p[1] / u]); let b = null; G.C.forEach((e, k) => { const o = Math.hypot(e.c[0] - q[0], e.c[1] - q[1]); if(o <= R) c.add(k); if(!b || o < b.o) b = {o, k}; }); if(b && b.o < 1.5) c.add(b.k); }); if(!L.length) return 0; }
  _ceTSet(d, r, {c}); return c.size;
}
// Where something one wants to see lies over the ceiling of a room: its nozzles and detectors, else the middle of each run
function ceOver(d, r){
  const inR = (x, y) => dwRoomOfPt(d, x, y) === r, L = (d.items || []).filter(it => ceSp(it) === "cv" && inR(it.x, it.y)).map(it => [Number(it.x), Number(it.y)]); if(L.length) return L; const h = dwHdRoom(d, r).h, u = dwUpm(d) || 1;
  const along = P => { for(let i = 2; i + 1 < P.length; i += 2){ const a = [P[i - 2], P[i - 1]], b = [P[i], P[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / u / 2.4)); for(let j = 0; j < n; j++){ const q = [a[0] + (b[0] - a[0]) * (j + 0.5) / n, a[1] + (b[1] - a[1]) * (j + 0.5) / n]; if(inR(q[0], q[1])) L.push(q); } } };
  (d.cables || []).forEach(c => { if((DW_CABLES[c.t] || {}).pipe && c.lv === "ov") along(c.pts || []); }); if(!L.length) (d.trays || []).forEach(t => { if(!t.lv && t.t !== "conduit" && dwTrayZ(t) > h) along(t.pts || []); }); return L.slice(0, 40);
}

// ── What it looks like ──────────────────────────────────────────────────────
// One tile with half of the grid round it, painted once for each size
const _ceCv = new Map();
function ceCanvas(kind, w, l, face){
  const key = [kind, w, l, face].join("|"), was = _ceCv.get(key); if(was && dw3CvOk(was)) return was; const cv = document.createElement("canvas"), W = cv.width = w > l * 1.4 ? 1024 : 512, H = cv.height = l > w * 1.4 ? 1024 : 512, g = dw3Cv(cv), sx = W / w, sy = H / l, R = _dwhRnd(kind.length * 977 + Math.round(w * 1000) + Math.round(l * 31)), px = m => m * sx, py = m => m * sy;
  if(kind === "tile"){
    g.fillStyle = "#F0EFEA"; g.fillRect(0, 0, W, H); const n = Math.round(w * l * 9000); for(let i = 0; i < n; i++){ const v = 150 + R() * 75 | 0, q = 0.0006 + R() * 0.0012; g.fillStyle = `rgba(${v},${v - 2},${v - 6},${(0.12 + R() * 0.3).toFixed(2)})`; g.fillRect(R() * W, R() * H, Math.max(1, px(q)), Math.max(1, py(q))); } for(let i = 0; i < n / 14; i++){ g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(R() * W, R() * H, Math.max(1, px(0.002)), Math.max(1, py(0.0015))); }
    const f = face / 2000, e = (d, c) => { const a = px(d), b = py(d); g.fillStyle = c; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); g.fillRect(0, 0, a, H); g.fillRect(W - a, 0, a, H); }; for(let i = 6; i > 0; i--) e(f + 0.0022 + i * 0.0022, "rgba(70,72,76,.035)"); e(f + 0.0022, "#8E9195"); e(f, "#F7F7F5"); e(0.0006, "#EDEDEB");
  } else if(kind === "metal"){
    g.fillStyle = "#EEF0F1"; g.fillRect(0, 0, W, H); const n = Math.max(1, Math.round(l / 0.1)), s = H / n; for(let i = 0; i < n; i++){ const y = i * s; g.fillStyle = "#5E646A"; g.fillRect(0, y, W, s * 0.11); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(0, y + s * 0.11, W, s * 0.05); g.fillStyle = "rgba(60,66,72,.10)"; g.fillRect(0, y + s * 0.86, W, s * 0.14); }
  } else if(kind === "conc"){      // the underside of a slab, cast on boards of 2.4 × 1.2 m
    g.fillStyle = "#B9B6B0"; g.fillRect(0, 0, W, H); for(let i = 0; i < 60; i++){ const x = R() * W, y = R() * H, q = (0.25 + R() * 0.7) * sx, G = g.createRadialGradient(x, y, 0, x, y, q), v = R() < 0.5 ? "90,88,84" : "225,223,218"; G.addColorStop(0, `rgba(${v},.05)`); G.addColorStop(1, `rgba(${v},0)`); for(const dx of [-W, 0, W]) for(const dy of [-H, 0, H]){ g.save(); g.translate(dx, dy); g.fillStyle = G; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } }
    for(let i = 0; i < 2600; i++){ const v = 95 + R() * 120 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.22)`; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); } for(let i = 0; i < 90; i++){ g.fillStyle = "rgba(70,68,65,.45)"; g.beginPath(); g.arc(R() * W, R() * H, 0.8 + R() * 1.6, 0, 7); g.fill(); }
    g.fillStyle = "rgba(84,82,78,.55)"; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, H); g.fillStyle = "rgba(240,238,233,.35)"; g.fillRect(0, 2, W, 2); g.fillRect(2, 0, 2, H);
  }
  _ceCv.set(key, cv); return cv;
}
function _ceTex(kind, w, l, face){ const t = new THREE.CanvasTexture(ceCanvas(kind, w, l, face)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.name = "ceil " + kind; return t; }
// Boxes gathered into one shape: ends a, b (its middle line, metres of the model), width across, height up from z
function _ceBoxes(){
  const P = [], N = []; return {n:() => P.length, add(a, b, w, z, h){ const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if(L < 1e-4) return; const ex = dx / L, ey = dy / L, nx = -ey * w / 2, ny = ex * w / 2, c = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], q = (i, j, k, l, n) => { [i, j, k, i, k, l].forEach(v => { P.push(...v); N.push(...n); }); }, lo = c.map(p => [p[0], p[1], z]), hi = c.map(p => [p[0], p[1], z + h]);
    q(lo[3], lo[2], lo[1], lo[0], [0, 0, -1]); q(hi[0], hi[1], hi[2], hi[3], [0, 0, 1]); q(lo[0], lo[1], hi[1], hi[0], [ey, -ex, 0]); q(lo[2], lo[3], hi[3], hi[2], [-ey, ex, 0]); q(lo[1], lo[2], hi[2], hi[1], [ex, ey, 0]); q(lo[3], lo[0], hi[0], hi[3], [-ex, -ey, 0]); },
    geo(){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return g; }};
}
// The ceiling of a room in 3D. Called by 53 in the place of its plain plate
function ceBuild(root, X, Y, mat, d, R){
  const r = R.r, G = ceGrid(d, r), T = THREE, u = dwUpm(d) || 1, t = ceT(d, r), z = R.ch, kind = r.cl; if(!G || G.big) return false; const at = p => { const q = G.from(p[0], p[1]); return [X(q[0] * u), Y(q[1] * u)]; }, pos = [], uv = [], top = [];
  const face = c => { const tri = (a, b, e) => { const s = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); [a, s > 0 ? e : b, s > 0 ? b : e].forEach(p => { const m = at(p); pos.push(m[0], m[1], 0); uv.push((p[0] - G.x0) / G.w, (p[1] - G.y0) / G.l); }); [a, s > 0 ? b : e, s > 0 ? e : b].forEach(p => { const m = at(p); top.push(m[0], m[1], 0); }); }; if(c.p.length === 4 && !c.o.length){ tri(c.p[0], c.p[1], c.p[2]); tri(c.p[0], c.p[2], c.p[3]); return; } const V = p => new T.Vector2(p[0], p[1]), a = c.p.map(V), h = c.o.map(o => o.map(V)), all = a.concat(...h); T.ShapeUtils.triangulateShape(a, h).forEach(f => tri(...f.map(i => [all[i].x, all[i].y]))); };
  G.C.forEach((c, k) => { if(!ceIsOut(t, k)) face(c); }); const put = (g, m, zz, sh) => { const o = new T.Mesh(g, m); o.position.z = zz; o.castShadow = !!sh; o.receiveShadow = true; root.add(o); return o; }, geo = (P, U, n) => { const g = new T.BufferGeometry(), N = new Float32Array(P.length); for(let i = 2; i < N.length; i += 3) N[i] = n; g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); if(U) g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); return g; };
  if(pos.length){
    const m = mat(kind === "metal" ? "#F1F3F4" : kind === "gyp" ? "#F4F3EF" : "#FBFAF6", kind === "gyp" ? null : {map:_ceTex(kind, G.w, G.l, ceFace(r))}); m.name = "Ceiling " + kind; m.userData = {rl:{m:"matt"}}; put(geo(pos, uv, -1), m, z, true); const b = mat("#B9BBBC"); b.name = "Ceiling back"; b.userData = {rl:{m:"matt"}}; put(geo(top, null, 1), b, z + (kind === "gyp" ? 0.0125 : 0.02));
  }
  if(t) _ceOpen(root, X, Y, mat, d, r, G, t, z, at); return true;
}
// What is left where tiles are out: the grid on its hangers, the frame of an access panel, the sections of a gypsum ceiling
function _ceOpen(root, X, Y, mat, d, r, G, t, z, at){
  const u = dwUpm(d) || 1, B = _ceBoxes(), W = _ceBoxes(), f = ceFace(r) / 1000, q = dwHdRoom(d, r), up = (q.e || q.h + 0.3) - z, seen = new Set(), node = new Set(), key = p => Math.round(p[0] * 500) + "," + Math.round(p[1] * 500), onX = v => Math.abs((v - G.x0) / G.w - Math.round((v - G.x0) / G.w)) < 0.002 / G.w, onY = v => Math.abs((v - G.y0) / G.l - Math.round((v - G.y0) / G.l)) < 0.002 / G.l, hang = p => { const m = at(p), e = 0.0016; W.add([m[0] - e, m[1]], [m[0] + e, m[1]], e * 2, z + 0.036, Math.max(0.05, up - 0.036)); };
  const add = (m, b, n) => { if(!b.n()) return; const c = mat(m); c.name = n; c.userData = {rl:{m:"metal"}}; const o = new THREE.Mesh(b.geo(), c); o.castShadow = false; o.receiveShadow = true; root.add(o); };
  if(r.cl === "gyp" && t.all){      // the board is off: its sections and the hangers
    const I = dwRoomInfo(d).get(r.id), run = (a, sp, w, zz, h) => { const S = []; dwHatchSegs(I.poly, a, sp * u, S); for(let i = 0; i + 3 < S.length; i += 4) B.add([X(S[i]), Y(S[i + 1])], [X(S[i + 2]), Y(S[i + 3])], w, zz, h); }, a = G.a * 180 / Math.PI; run(a + 90, 0.45, 0.06, z + 0.0125, 0.027); run(a, 1.2, 0.04, z + 0.04, 0.03); for(let x = G.b[0] + 0.6; x < G.b[2]; x += 1.2) for(let y = G.b[1] + 0.6; y < G.b[3]; y += 1.2){ const w = G.from(x, y); if(dwRoomOfPt(d, w[0] * u, w[1] * u) === r) hang([x, y]); } add("#C7CCD1", B, "Ceiling sections"); add("#A9AFB5", W, "Ceiling hangers"); return;
  }
  G.C.forEach((c, k) => { if(!ceIsOut(t, k)) return; [c.p].concat(c.o).forEach(P => P.forEach((p, i) => {
    const e = P[(i + 1) % P.length], id = [key(p), key(e)].sort().join("|"); if(seen.has(id)) return; seen.add(id); const vx = Math.abs(p[0] - e[0]) < 1e-4 && onX(p[0]), vy = Math.abs(p[1] - e[1]) < 1e-4 && onY(p[1]), a = at(p), b = at(e);
    if(r.cl === "gyp"){ B.add(a, b, 0.03, z - 0.002, 0.016); return; } if(r.cl === "metal"){ B.add(a, b, 0.02, z + 0.02, 0.03); return; } B.add(a, b, f, z - 0.0005, 0.0012); if(vx || vy) B.add(a, b, 0.0016, z, 0.036);
    if(vx || vy) [p, e].forEach(n => { if(!onX(n[0]) || !onY(n[1])) return; const gx = (n[0] - G.x0), gy = (n[1] - G.y0), on = v => Math.abs(v / 1.2 - Math.round(v / 1.2)) < 0.01, h = key(n); if(node.has(h) || !(on(gx) && on(gy))) return; node.add(h); hang(n); }); }));
    if(r.cl === "gyp" && c.p.length > 2){ const a = at(c.p[0]), b = at(c.p[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if(L > 0.2) B.add(a, b, 0.014, z - Math.min(0.58, Math.max(0.3, c.a / L)), Math.min(0.58, Math.max(0.3, c.a / L))); } });      // the door of the access panel hangs down
  add(r.cl === "metal" ? "#AEB5BB" : "#F3F3F1", B, "Ceiling grid"); add("#9EA5AC", W, "Ceiling hangers");
}
// The underside of the slab in view (the walk, 93): its material. null: the plain one
function ceSoffit(r, over){ const k = over ? "conc" : r && !r.cl ? r.cs || "" : ""; if(k !== "conc" && k !== "blk") return null; const c = h => new THREE.Color(h).convertSRGBToLinear(), m = new THREE.MeshStandardMaterial({color:c(k === "blk" ? "#2B2D30" : over ? "#8F8C86" : "#FFFFFF"), roughness:1, metalness:0, emissive:new THREE.Color("#FFF6E6"), emissiveIntensity:0, side:THREE.DoubleSide, shadowSide:THREE.DoubleSide}); if(k === "conc"){ m.map = _ceTex("conc", 2.4, 1.2, 0); m.map.encoding = THREE.sRGBEncoding; m.emissiveMap = m.map; } m.name = "Ceiling slab"; m.userData = {ceil:1, cs:over ? "void" : k}; return m; }

// ── What one chooses ────────────────────────────────────────────────────────
function _ceRooms(ids){ const E = _dwE, S = new Set([].concat(ids || [])); return E ? (E.d.rooms || []).filter(r => S.has(r.id)) : []; }
// One thing set for one room or for several: f cl · size · w · l · cg · ct · cs · cq
function cePut(r, f, v){
  const n = x => { const k = parseFloat(_digitsAscii(String(x == null ? "" : x)).replace(",", ".")); return isFinite(k) ? k : 0; }, mm = a => { if(a[0] === 600 && a[1] === 600) delete r.cm; else r.cm = a; };
  if(f === "cl"){ if(v && DW_CEIL_TY[v]){ r.cl = v; r.cq = 1; delete r.cs; } else { delete r.cl; delete r.cq; } if(r.cl !== "tile"){ delete r.cm; delete r.cg; delete r.ct; } }
  else if(f === "size"){ const a = String(v).split("x").map(Number); if(a.length === 2 && a[0] > 0 && a[1] > 0) mm(a); }
  else if(f === "w" || f === "l"){ const k = Math.round(n(v)); if(!(k >= 100 && k <= 3000)) return "A tile is between 100 and 3000 mm"; const m = ceMod(r).map(q => Math.round(q * 1000)); m[f === "w" ? 0 : 1] = k; mm(m); }
  else if(f === "cg"){ if(Number(v) === 15) r.cg = 15; else delete r.cg; } else if(f === "ct"){ if(v) r.ct = 1; else delete r.ct; } else if(f === "cq"){ if(v) r.cq = 1; else delete r.cq; }
  else if(f === "cs"){ if(v && CE_SOF[v]) r.cs = v; else delete r.cs; } return "";
}
// The ceiling of a room from the planner (143, 144): the size of its tiles, the underside of the slab
function ceOfPlan(q, S){ ["cm", "cg", "ct", "cs", "cq"].forEach(k => delete q[k]); if(q.cl){ q.cq = 1; if(q.cl === "tile" && S.clm) cePut(q, "size", S.clm); } else if(CE_SOF[S.cs] && S.cs) q.cs = S.cs; }
window.ceSet = function(id, f, v){
  const E = _dwE, L = E && E.canEdit ? _ceRooms(id) : []; if(!L.length) return; dwEdBegin(); let no = ""; L.forEach(r => { no = cePut(r, f, v) || no; if(f === "cl") _ceTSet(E.d, r, null); }); if(no) toast(no); dwEdChanged(); dwEdPanel(); if(typeof hgAgain === "function") hgAgain();
};
// The part of the room panel (53), and of the window of all rooms (156)
function ceHTML(r, ids, ed){
  const E = _dwE, d = E.d, id = jsArg(ids || r.id), chip = (f, v, t, on) => `<button type="button" class="${on ? "on" : ""}" aria-pressed="${!!on}" ${ed ? `onclick="ceSet(${id},'${f}',${jsArg(v)})"` : "disabled"}>${t}</button>`, k = DW_CEIL_TY[r.cl] ? r.cl || "" : "", inp = (f, v, lb) => `<label class="dw-f"><span>${lb}</span><input type="text" inputmode="numeric" autocomplete="off" value="${v}" ${ed ? `onchange="ceSet(${id},'${f}',this.value)"` : "disabled"}></label>`;
  let h = `<div class="dw-chx">${Object.keys(CE_KIND).map(q => chip("cl", q, CE_KIND[q], q === k)).join("")}</div>`;
  if(k === "tile"){ const m = ceMod(r).map(q => Math.round(q * 1000)), on = CE_SZ.some(s => s[0] === m[0] && s[1] === m[1]); h += `<div class="ce-l">Size of a tile (mm)</div><div class="dw-chx">${CE_SZ.map(s => chip("size", s.join("x"), s.join(" × "), s[0] === m[0] && s[1] === m[1])).join("")}</div><div class="dw-grid2 ce-own">${inp("w", m[0], on ? "Own size: along" : "Along")}${inp("l", m[1], "Across")}</div><div class="ce-l">Visible grid</div><div class="dw-chx">${chip("cg", 24, "24 mm", ceFace(r) === 24)}${chip("cg", 15, "15 mm", ceFace(r) === 15)}${chip("ct", r.ct ? 0 : 1, "↻ Turned 90°", !!r.ct)}</div>`; }
  if(!k) h += `<div class="ce-l">Underside of the slab</div><div class="dw-chx">${Object.keys(CE_SOF).map(q => chip("cs", q, CE_SOF[q], (r.cs || "") === q)).join("")}</div>`;
  else if(dwUpm(d)) h += `<div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${r.cq ? "checked" : ""} ${ed ? `onchange="ceSet(${id},'cq',this.checked)"` : "disabled"}><span>Count it in the bill of quantities</span></label></div>`;
  return h;
}
// What a room shows: its figures and what is checked, each with where it comes from
function ceFacts(d, r){
  const q = dwHdRoom(d, r), cl = dwHdCl(r), v = ceVoidOf(d, r), I = [], Q = ceQty(d, r), G = cl && r.cl === "tile" ? ceGrid(d, r) : null; if(cl) I.push(["Ceiling at", dwFmtM(q.h) + " m"], ["Space over it", v ? dwFmtM(v) + " m" : "not in the drawing"]); if(Q){ if(G && !G.big) I.push(["Tiles", `${Q.full} whole, ${Q.cut} cut`]); I.push(["Area", dwFmtM(Q.area) + " m²"]); } return I;
}
function ceChecks(d, r){
  const W = [], u = dwUpm(d); if(!u) return W; const q = dwHdRoom(d, r), cl = dwHdCl(r), v = ceVoidOf(d, r), inR = it => dwRoomOfPt(d, Number(it.x), Number(it.y)) === r, I = (d.items || []).filter(inR), rf = typeof dw3pRfAt === "function" ? dw3pRfAt(d, Number(r.x), Number(r.y)) : null, fh = rf ? (Number(rf.fh) || 600) / 1000 : 0, tel = /^(dc|mmr|srv|dh)$/.test(r.use || "") || I.some(it => (dwKind(it.k) || {}).rack && !/^(wall|box|out19)$/.test(dwEnType(it)) || it.k === "dc_mod");
  if(tel){ const c = dwRound(q.h - fh, 2); if(c < CE_V.low) W.push({bad:1, t:`${dwFmtM(c)} m from the finished floor to the ceiling: a telecom space needs 2.4 m clear.`, s:"TIA-569-C 6.3.6.1.2"}); else if(c < CE_V.adv) W.push({t:`${dwFmtM(c)} m from the finished floor to the ceiling: 3 m is advised for a data centre.`, s:"ANSI/BICSI 002, TIA-569-C 6.3.6.1.2"}); }
  if(cl && v >= CE_V.void && !I.some(it => ceSp(it) === "cv" && /^(fa_smoke|fa_heat|sup_det)$/.test(it.k)) && I.some(it => /^(fa_smoke|fa_heat|sup_det)$/.test(it.k))) W.push({t:`The space over the ceiling is ${dwFmtM(v)} m high and has no detector: from 0.8 m on it needs its own.`, s:"BS 5839-1:2025, 21.1"});
  const gap = cl && !v && typeof hgTop === "function" ? dwRound(hgTop(d, r) - q.h, 3) : v; if(cl && r.cl === "tile" && gap > 0.004 && gap < CE_V.out) W.push({bad:1, t:`${Math.round(gap * 1000)} mm over the tiles: 126 mm are needed to lift one out.`, s:"Rockfon, T24 on hangers"});
  const top = cl ? q.e : q.h; (d.trays || []).forEach(t => { if(t.lv || t.t === "conduit" || !dwTrayZ(t) || !_ceRunIn(d, t, r)) return; const z = dwTrayZ(t), h = (Number(t.h) || (DW_TRAY[t.t] || DW_TRAY.tray).dh || 50) / 1000; if(top && top - z - h < CE_V.tray - 0.005 && top - z - h > -0.5) W.push({t:`${t.tag || "A run"}: ${Math.max(0, Math.round((top - z - h) * 1000))} mm free over it, 300 mm are asked to lay cables in.`, s:"27 05 28 Houston, 27 05 36 TMU"}); if(cl && z > q.h && z - q.h < CE_V.tile - 0.005) W.push({t:`${t.tag || "A run"} lies ${Math.round((z - q.h) * 1000)} mm over the tiles, 75 mm are asked.`, s:"27 05 28 Houston, 27 05 36 TMU"}); });
  if(cl && r.cl === "tile"){ const N = I.filter(it => it.k === "sup_noz"), n = N.length ? ceClips(d, r, N) : 0; if(n) W.push({i:1, t:`${n} tile${n === 1 ? "" : "s"} within 1.2 m of a nozzle: clip them, or the gas lifts them.`, s:"Tyco Sapphire 1.5.3, FST"}); } return W;
}
function _ceRunIn(d, t, r){ const P = t.pts || [], u = dwUpm(d) || 1; for(let i = 2; i + 1 < P.length; i += 2){ const n = Math.max(1, Math.min(60, Math.ceil(Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]) / u / 0.8))); for(let k = 0; k < n; k++){ const s = (k + 0.5) / n; if(dwRoomOfPt(d, P[i - 2] + (P[i] - P[i - 2]) * s, P[i - 1] + (P[i + 1] - P[i - 1]) * s) === r) return true; } } return false; }
function ceClips(d, r, N){ const G = ceGrid(d, r), u = dwUpm(d) || 1, S = new Set(); if(!G) return 0; N.forEach(it => { if(ceSp(it) === "fv") return; const q = G.to([it.x / u, it.y / u]); G.C.forEach((c, k) => { const dx = Math.max(0, Math.abs(c.c[0] - q[0]) - G.w / 2), dy = Math.max(0, Math.abs(c.c[1] - q[1]) - G.l / 2); if(Math.hypot(dx, dy) < CE_V.noz) S.add(k); }); }); return S.size; }
function ceCheckHTML(W){ return W.length ? `<div class="ce-ck">${W.map(w => `<div class="${w.bad ? "bad" : w.i ? "inf" : ""}"><span>${_dwEsc(w.t)}</span><em>${_dwEsc(w.s)}</em></div>`).join("")}</div>` : ""; }

// ── A nozzle, a detector: in which space ────────────────────────────────────
if(typeof dwGsItemHTML === "function"){ const f0 = dwGsItemHTML; dwGsItemHTML = function(it){ const h = f0(it); return CE_SPK.test(it.k) ? ceSpHTML(it) + h : h; }; }
function ceSpHTML(it){
  const E = _dwE, d = E.d, s = ceSp(it), r = dwUpm(d) ? dwRoomOfPt(d, Number(it.x), Number(it.y)) : null, v = r ? ceVoidOf(d, r) : 0, rf = typeof dw3pRfAt === "function" && dw3pRfAt(d, it.x, it.y), L = [["", it.k === "sup_noz" ? "In the room" : "On the ceiling of the room"]]; if(v || s === "cv") L.push(["cv", it.k === "sup_noz" ? "Over the false ceiling" : "On the slab, over the false ceiling"]); if(rf || s === "fv" || it.k === "sup_noz" && Number((dwGsRooms(d).find(z => dwGsInRoom(it, z, d)) || {}).rf) > 0) L.push(["fv", "Under the raised floor"]); if(L.length < 2) return r && dwHdCl(r) && !v ? `<div class="dw-sec"><div class="dw-sh">Where it is</div><div class="dw-note">The drawing leaves no space over this false ceiling yet. Set the height up to the slab under Heights &amp; ceilings.</div><div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="hgOpen(${jsArg(r.id)})">Heights &amp; ceilings</button></div></div>` : "";
  return `<div class="dw-sec"><div class="dw-sh">${it.k === "sup_noz" ? "It discharges" : "Where it is"}</div><div class="dw-chx">${L.map(q => `<button type="button" class="${q[0] === s ? "on" : ""}" aria-pressed="${q[0] === s}" ${E.canEdit ? `onclick="ceSpSet(${jsArg(it.id)},'${q[0]}')"` : "disabled"}>${q[1]}</button>`).join("")}</div>${s === "cv" && v ? `<div class="dw-note">The space there is ${dwFmtM(v)} m high. It is seen in 3D with Hidden parts on, or with tiles lifted out.</div>` : ""}</div>`;
}
window.ceSpSet = function(id, v){ const E = _dwE, it = E && E.canEdit && (E.d.items || []).find(x => x.id === id); if(!it) return; dwEdBegin(); it.p = it.p || {}; if(v === "cv" || v === "fv") it.p.sp = v; else delete it.p.sp; if(it.k === "sup_noz" && Number(it.p.h) === 0.15) delete it.p.h; dwEdChanged(); dwEdPanel(); };

// ── The gas and the tiles that are out ──────────────────────────────────────
// Same equation as the design, for the larger space: W = V / S × C / (100 − C) × altitude factor. How fast it mixes and how long it holds is not worked out
function ceGas(d, z){
  const u = dwUpm(d); if(!u || !z) return null; const G = dwGsCalc(z, d), R = (d.rooms || []).filter(r => dwHdCl(r) && ceT(d, r) && _dwInPoly(Number(r.x), Number(r.y), z.pts || [])); if(!R.length || !(G.V > 0)) return null; let v = 0, a = 0, no = 0; R.forEach(r => { const I = dwRoomInfo(d).get(r.id), h = ceVoidOf(d, r); a += ceOutArea(d, r); if(h) v += I.area * h; else no = 1; });
  const have = G.cv > 0, V = G.V + (have ? 0 : v), q = G.kgT > 0 ? G.kgT / G.af * G.S / V : 0; return {G, area:a, void:v, prot:have, V, c:q > 0 ? 100 * q / (1 + q) : 0, no};
}
function ceGasText(d, z){
  const g = ceGas(d, z); if(!g) return ""; const nm = z.lb || "The room"; if(g.prot) return `${nm}: the space over the ceiling is protected with the room, so ${dwRound(g.G.kgT, 1)} kg stay ${dwRound(g.G.cs, 1)}% with the tiles out.`; if(g.no && !g.void) return `${nm}: the tiles are out, and the drawing does not say how high the space over them is, so the gas is not worked out.`;
  return `${nm}: with the tiles out, room and ceiling void are one space of ${dwRound(g.V, 1)} m³. The ${dwRound(g.G.kgT, 1)} kg of the design give ${dwRound(g.c, 1)}% there, not ${dwRound(g.G.cs, 1)}%. By NFPA 2001 5.3.4 what is open to the room is closed or protected with it.`;
}

// ── In 3D and in the walk: lift tiles out ───────────────────────────────────
function _ceFloors(S){ return S.bl ? S.walk ? [_dwWkFloor(S)] : S.bl.F : [S.d]; }
function ceHas(S){ return _ceFloors(S).some(d => (d.rooms || []).some(dwHdCl)); }
window.ceTool = function(on){
  const S = _dw3; if(!S) return; S.ceM = on == null ? !S.ceM : !!on; if(S.ceM && S.opt.roof === false && !S.walk){ S.opt.roof = true; _dw3Build(); } if(S.ceM && !S.walk && S.opt.cut){ S.opt.cut = false; _dw3Build(); } _dw3Bar(); _ceCard(S); _dw3Need();
};
// Everything of the floor is built again: what lies over the tiles is left out of the model until one of them is out
function _ceRedo(S){ const W = S.walk; S.hdM = null; _dw3Build(); _dw3Need(); if(W) _dw3Apply(); _ceCard(S); }
window.ceLift = function(id, how, fl){ const S = _dw3; if(!S) return; const d = _ceFloors(S).find(q => q.id === fl) || _ceFloors(S)[0], r = (d.rooms || []).find(q => q.id === id); if(!r) return; const n = ceTake(d, r, how); if(how === "near" && !n) return toast("Nothing lies over this ceiling in the drawing"); _ceRedo(S); };
window.ceBack = function(){ const S = _dw3; if(!S) return; _ceFloors(S).forEach(d => _ceT.delete(d.id)); _ceRedo(S); };
// A tap on the ceiling: that tile comes out, or goes back in
function ceTap(S, x, y){
  if(!S.ceM) return false; const ray = dvRay(S, x, y), o = ray.ray.origin, v = ray.ray.direction; let best = null;
  _ceFloors(S).forEach(d => { const u = dwUpm(d) || 1, z0 = S.bl ? (S.walk ? S.walk.z : null) : 0; if(z0 == null) return; const Q = S.bl ? dwBldXf(d) : null, inv = Q ? (a, b) => [Q.IX(a + S.cx), Q.IY(b + S.cy)] : (a, b) => [a * u + S.cx, b * u + S.cy]; (d.rooms || []).forEach(r => { if(!dwHdCl(r)) return; const h = z0 + dwHdRoom(d, r).h; if(Math.abs(v.z) < 1e-4) return; const t = (h - o.z) / v.z; if(t <= 0.02 || best && t >= best.t) return; const p = inv(o.x + v.x * t, o.y + v.y * t); if(!p || dwRoomOfPt(d, p[0], p[1]) !== r) return; const G = ceGrid(d, r), k = G && G.key(p[0] / u, p[1] / u); if(k && G.C.has(k)) best = {t, d, r, k}; }); });
  if(!best) return false; const hit = S.walk && typeof dvHit === "function" ? dvHit(S, x, y) : null, far = hit && (hit.distance != null ? hit.distance : hit.d); if(far != null && far < best.t - 0.25 && !ceIsOut(ceT(best.d, best.r), best.k)) return false; ceTake(best.d, best.r, {k:best.k}); _ceRedo(S); return true;
}
if(typeof dvTap === "function"){ const f0 = dvTap; dvTap = window.dvTap = function(S, x, y){ if(S && S.ceM && !dvS(S).ms && !(S.walk && S.walk.mr) && ceTap(S, x, y)) return; return f0(S, x, y); }; }
if(typeof dvBarMore === "function"){ const f0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){ f0(S, put, btn, tx); if(ceHas(S)) put("tool", btn(!!S.ceM, "ceTool()", "▦ Lift ceiling tiles", {off:!!(S.walk && S.walk.mr)})); }; }
// The card of the tool: the rooms with a false ceiling, what is out, and what that means for the gas
function _ceCard(S){
  const st = S && S.ov && S.ov.querySelector && S.ov.querySelector(".dw3-stage"); if(!st) return; const was = document.getElementById("ceCard"); if(!S.ceM){ if(was) was.remove(); return; } const e = was || document.createElement("div"); e.id = "ceCard"; e.className = "ce-card"; const L = []; let gas = [];
  _ceFloors(S).forEach(d => { (d.rooms || []).filter(dwHdCl).forEach(r => { const G = ceGrid(d, r); if(!G) return; L.push({d, r, near:S.walk ? dwRoomOfPtWalk(S, d) === r ? 0 : 1 : 1, a:ceOutArea(d, r), n:ceT(d, r) ? ceT(d, r).all ? -1 : ceT(d, r).c.size : 0}); }); (d.zones || []).filter(z => z.t === "gas").forEach(z => { const t = ceGasText(d, z); if(t) gas.push(t); }); }); L.sort((a, b) => a.near - b.near || b.a - a.a);
  const any = L.some(q => q.n), b = (q, how, t, on) => `<button type="button" class="${on ? "on" : ""}" onclick="ceLift(${jsArg(q.r.id)},'${how}',${jsArg(q.d.id || "")})">${t}</button>`; if(S.ceMin == null) S.ceMin = false;
  e.innerHTML = `<div class="ce-h"><b>${any ? "Tiles out for a test" : "Lift ceiling tiles"}</b><button type="button" class="ce-x" aria-label="${S.ceMin ? "Show more" : "Show less"}" onclick="_dw3.ceMin=!_dw3.ceMin;_ceCardAgain()">${S.ceMin ? "▴" : "▾"}</button><button type="button" class="ce-x" aria-label="Close" onclick="ceTool(false)">✕</button></div>` + (S.ceMin ? "" : `<div class="ce-n">Tap a tile to take it out, tap its place to put it back. The drawing and the bill of quantities stay as they are.</div><div>${L.slice(0, 12).map(q => `<div class="ce-r"><span><b>${_dwEsc(dwRoomLabel(q.r) || "Room")}</b><em>${q.n ? `${dwFmtM(q.a)} m² open` : _dwEsc(CE_KIND[q.r.cl])}</em></span><div class="ce-bs">${b(q, "near", "Round what is over it")}${b(q, "all", "All", q.n === -1)}${q.n ? b(q, "none", "Back in") : ""}</div></div>`).join("")}${L.length > 12 ? `<div class="ce-n">and ${L.length - 12} more rooms: tap their tiles.</div>` : ""}</div>${gas.map(t => `<div class="ce-g">${_dwEsc(t)} How fast it mixes and how long it stays is not worked out here.</div>`).join("")}`) + (any ? `<button type="button" class="btn btn-sm btn-primary ce-all" onclick="ceBack()">Put all tiles back</button>` : "");
  if(!was) st.appendChild(e);
}
window._ceCardAgain = function(){ if(_dw3) _ceCard(_dw3); };
function dwRoomOfPtWalk(S, d){ const W = S.walk, r = W && W.room; if(!r) return null; return (d.rooms || []).find(q => dwRoomLabel(q) === r.name && Math.abs((Number(q.h) || 0) - (r.h || 0)) < 0.01) || null; }

// ── Lists, sheets, the bill of quantities ───────────────────────────────────
function ceRows(d){ return (d.rooms || []).map(r => { if(!r.cl || !DW_CEIL_TY[r.cl]) return null; const Q = ceQty(d, r), q = dwHdRoom(d, r); return Q && {r, Q, h:q.h, v:ceVoidOf(d, r)}; }).filter(Boolean); }
function ceBoq(d, add){
  const S = {}, put = (k, lb, un, q) => { if(!(q > 0)) return; if(!S[k]) S[k] = {lb, un, q:0}; S[k].q += q; }; (d.rooms || []).forEach(r => { if(!r.cq || !r.cl) return; const Q = ceQty(d, r); if(!Q) return; const key = `${r.cl}|${ceMm(r)}|${ceFace(r)}`;
    if(r.cl === "tile"){ put("cl|tl|" + key, `Ceiling tile ${ceMm(r)} mm, for a visible grid of ${ceFace(r)} mm`, "No.", Q.full + Q.cut); if(Q.main){ const g = `T${ceFace(r)}`; put("cl|mr|" + g, `Main runner of the ceiling grid, ${g}`, "m", Q.main); [["t18", 1800], ["t12", 1200], ["t6", 600]].forEach(([f, n]) => put(`cl|${f}|${g}`, `Cross tee ${n} mm, ${g}`, "m", Q[f])); put("cl|hg", "Hanger with its anchor for the ceiling grid", "No.", Q.hang); } put("cl|wa", "Wall angle of the ceiling", "m", Q.perim); }
    else { put("cl|ar|" + r.cl, r.cl === "gyp" ? "Gypsum board ceiling with its sections and hangers" : "Metal strip ceiling with its carriers and hangers", "m²", Q.area); put("cl|wa", "Wall angle of the ceiling", "m", Q.perim); } });
  Object.keys(S).sort().forEach(k => { const q = S[k]; add(k, ["", typeof _dwCbLbOv === "function" && _dwCbLbOv(d, k) || q.lb, typeof _dwCbModel === "function" ? _dwCbModel(d, k) : "", "Ceilings", q.un, q.un === "No." ? Math.ceil(q.q) : q.un === "m" ? dwCeilM(q.q) : dwRound(Math.ceil(q.q * 10 - 1e-6) / 10, 1)]); });
}
if(typeof dwGsBoq === "function"){ const f0 = dwGsBoq; dwGsBoq = function(d, add){ f0(d, add); if(dwUpm(d)) ceBoq(d, add); }; }
if(typeof dwArchSheets === "function"){
  const f0 = dwArchSheets; dwArchSheets = function(d, sheet){ f0.apply(this, arguments); try{ const L = ceRows(d); if(!L.length) return; const n = v => v ? dwRound(v, 1) : "";
    sheet("Ceilings", "False ceilings (grid and hangers: figures per m² of the Rockfon T24 guide, for the modules it lists)", ["Room", "Ceiling", "Tile (mm)", "Grid (mm)", "Height (m)", "Space over it (m)", "Area (m²)", "Whole tiles", "Cut tiles", "Main runners (m)", "Tees 1800 (m)", "Tees 1200 (m)", "Tees 600 (m)", "Wall angle (m)", "Hangers", "Checks"], L.map(({r, Q, h, v}) => [[r.no, r.nm].filter(Boolean).join(" ") || "Room", CE_KIND[r.cl], r.cl === "tile" ? ceMm(r) : "", r.cl === "tile" ? ceFace(r) : "", dwRound(h, 2), v || "", dwRound(Q.area, 2), Q.full || "", Q.cut || "", n(Q.main), n(Q.t18), n(Q.t12), n(Q.t6), n(Q.perim), Q.hang || "", ceChecks(d, r).map(w => `${w.t} (${w.s})`).join(" ")])); }catch(e){ console.warn("ceilings sheet", e); } };
}
// Lamps and devices that sit in a tile, moved to the middle of theirs
const CE_IN = /^(lt_pan|lt_down|pa_ceil|fa_smoke|fa_heat|sup_det|net_ap|ids_pir|net_cl)$/;
window.ceSnap = function(id){ const E = _dwE, L = E && E.canEdit ? _ceRooms(id) : []; let n = 0; if(!L.length) return; const d = E.d, u = dwUpm(d); if(!u) return; L.forEach(r => { const G = r.cl === "tile" && ceGrid(d, r); if(!G || G.big) return; const at = new Map(); (d.items || []).forEach(it => { if(!CE_IN.test(it.k) || ceSp(it) || dwRoomOfPt(d, it.x, it.y) !== r) return; const q = G.to([it.x / u, it.y / u]), B = [...G.C.entries()].filter(e => e[1].full && !at.has(e[0])).sort((a, b) => Math.hypot(a[1].c[0] - q[0], a[1].c[1] - q[1]) - Math.hypot(b[1].c[0] - q[0], b[1].c[1] - q[1]))[0]; if(!B) return; at.set(B[0], it); const p = G.from(B[1].c[0], B[1].c[1]), x = dwRound(p[0] * u, 4), y = dwRound(p[1] * u, 4); if(Math.hypot(x - it.x, y - it.y) < 0.002 * u) return; if(!n) dwEdBegin(); n++; const dx = x - it.x, dy = y - it.y; (d.cables || []).forEach(c => { const P = c.pts || []; if(c.from === it.id && P.length > 1){ P[0] += dx; P[1] += dy; } if(c.to === it.id && P.length > 1){ P[P.length - 2] += dx; P[P.length - 1] += dy; } }); it.x = x; it.y = y; }); }); if(!n) return toast("Everything sits in the middle of its tile already"); dwEdChanged(); dwEdPanel(); saveToast(`${n} moved to the middle of ${n === 1 ? "its" : "their"} tile${n === 1 ? "" : "s"} ✓`); };
Object.assign(window, {CE_KIND, CE_SOF, ceMod, ceMm, ceLb, ceGrid, ceQty, ceSp, ceSlab, ceUp, ceVoidOf, ceT, ceTake, ceAnyOut, ceOutArea, ceOver, ceBuild, ceSoffit, cePut, ceOfPlan, ceHTML, ceFacts, ceChecks, ceCheckHTML, ceClips, ceGas, ceGasText, ceTap, ceHas, ceRows, ceBoq});
