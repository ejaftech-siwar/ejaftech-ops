// Girêk — ELV Drawings (v371) · the light of the drawing's own lamps
// ═══════════════════════════════════════════════════════════════════════════
//  One calculation, two pictures of it:
//   · on the plan: lines of equal light (lux) with their numbers, and the
//     average and the least of every room, on screen, on paper, in the DXF
//     and in the Excel file. Off until it is switched on (⋯ › Light levels);
//   · in 3D (125): the same map lights the floors and walls at night, so what
//     the picture shows and what the plan says come from the same numbers.
//  How: every lamp's light, point by point on the floor (E = I·cos/d²), cut
//  off by the walls that stand in its way, over them when it hangs higher,
//  and in a room the part that comes back from walls and ceiling, spread
//  evenly. An estimate for placing lamps and cameras, not a lighting design:
//  a manufacturer's photometric file is not read.
// ═══════════════════════════════════════════════════════════════════════════
// kind: [lumens a watt, beam ("cos" all round, a number: cosine to that power, "road", "post", "aim"), colour in kelvin]
const DW_LG = {lt_pan:[100, 1, 4000], lt_fit:[100, 1, 4000], lt_lin:[110, 1, 4000], lt_down:[90, 5, 3000], lt_post:[60, "post", 3000], lt_flood:[110, "aim", 5000], lt_pole:[120, "road", 4000]};
const DW_LG_K = {2700:[1, 0.72, 0.42], 3000:[1, 0.77, 0.52], 4000:[1, 0.88, 0.75], 5000:[1, 0.95, 0.9], 6500:[0.95, 0.97, 1]};
function dwLgLm(it){ const p = it.p || {}, L = DW_LG[it.k]; return Number(p.lm) > 0 ? Number(p.lm) : dwMepLoadW(it) * (L ? L[0] : 90); }
function dwLgK(it){ const k = Number((it.p || {}).cct); return DW_LG_K[k] ? k : (DW_LG[it.k] || [0, 0, 4000])[2]; }
// The lamps in metres of the drawing: {x, y, h, lm, b, a, c, it}; a pole's heads each for themselves
function dwLgLamps(d){
  const u = dwUpm(d); if(!u) return []; const out = [];
  (d.items || []).forEach(it => {
    const L = DW_LG[it.k]; if(!L) return; const lm = dwLgLm(it); if(!(lm > 0)) return;
    const x = (Number(it.x) || 0) / u, y = (Number(it.y) || 0) / u, a = (Number(it.a) || 0) * Math.PI / 180, p = it.p || {}, c = DW_LG_K[dwLgK(it)], put = (dx, dy, h, q, b, a1) => out.push({x:x + dx * Math.cos(a) - dy * Math.sin(a), y:y + dx * Math.sin(a) + dy * Math.cos(a), h, lm:lm * q, b, a:a1 == null ? a : a1, c, it});
    if(it.k === "lt_pole"){
      const S = dwMdSize(it), o = (S && S.o) || {}, H = S ? S.H / 1000 : 8;
      if(o.mast) [-0.6, -0.2, 0.2, 0.6].forEach(v => put(0.12, v, H, 0.25, "aim")); else if(!(o.arm > 0)) put(0, 0, H + 0.15, 1, "post"); else { const n = (o.n || 1) > 1 ? 2 : 1, r = o.arm + 0.3; put(r, 0, H, 1 / n, "road"); if(n > 1) put(-r, 0, H, 0.5, "road", a + Math.PI); }
      return;
    }
    let h; if(it.k === "lt_post") h = 0.95; else if(it.k === "lt_flood") h = Number(p.h) > 0 ? Number(p.h) : typeof DW3_WALL !== "undefined" && DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 4;
    else { h = Number(p.h) > 0 ? Number(p.h) : dw3pCeil(d, Number(it.x) || 0, Number(it.y) || 0) - 0.05; if(typeof dwOnRoofZ === "function"){ const z = dwOnRoofZ(it, d); if(z > 0) h += z; } }
    put(0, 0, Math.max(0.3, h), 1, L[1]);
  });
  return out;
}
// Candela towards a point: ct the cosine from straight down, dx/dy the way in plan
function _dwLgI(l, ct, dx, dy, r){
  const F = l.lm; if(typeof l.b === "number") return ct > 0 ? F * (l.b + 1) / (2 * Math.PI) * Math.pow(ct, l.b) : 0;
  if(l.b === "post") return F / (3.2 * Math.PI) * (ct < 0.02 ? 0.4 : 1);
  if(l.b === "road"){ if(ct <= 0) return 0; const s = Math.sqrt(1 - ct * ct), across = r > 1e-6 ? Math.abs((-dx * Math.sin(l.a) + dy * Math.cos(l.a)) / r) : 0; return F / (2 * Math.PI) * (1 + 1.5 * across * s * s) * Math.min(1, ct / 0.22) * 0.95; }      // wide along the road, cut off near level
  // aimed: 55° down from level, a beam of about 100°
  const ca = Math.cos(l.a), sa = Math.sin(l.a), s = Math.sqrt(Math.max(0, 1 - ct * ct)), fx = r > 1e-6 ? (dx * ca + dy * sa) / r * s : 0, q = fx * 0.574 + ct * 0.819; return q > 0 ? F * 2.6 / (2 * Math.PI) * Math.pow(q, 1.6) : 0;
}
// What stands in the way, in metres: [x0, y0, x1, y1, height]; glass lets light through, a door is shut
function _dwLgWalls(d, u){
  const S = []; if(!(d.walls || []).length) return S; const m = dwArchModel(d);
  m.pieces.forEach(p => { if(p.r.ty === "glass" || p.r.ty === "sep") return; const h = Number(p.r.w && p.r.w.h) || 3, q = p.poly; for(let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) S.push([q[j] / u, q[j + 1] / u, q[i] / u, q[i + 1] / u, h]); });
  m.O.forEach(q => { if(q.o.k !== "door" || Number(q.o.op) > 0) return; const c = (q.r.L - q.r.R) / 2, a = _dwaPt(q.r, q.s0, c), b = _dwaPt(q.r, q.s1, c); S.push([a[0] / u, a[1] / u, b[0] / u, b[1] / u, Number(q.o.ht) || 2.1]); });
  return S;
}
const _dwLgMem = {k:"", M:null};
// The map: {x0, y0, c, nx, ny, E (lux), Q (of it from walls and ceiling), C (colour), room (number of the room or 0), L}
function dwLgMap(d, o){
  o = o || {}; const u = dwUpm(d); if(!u) return null; const L = dwLgLamps(d); if(!L.length) return null;
  const pl = Number(o.pl) || 0, max = o.max || 260, key = [d.id, pl, max, JSON.stringify([d.walls, d.opens, d.rooms, L.map(l => [l.x, l.y, l.h, l.lm, l.b, l.a, l.c])])].join("|"); if(_dwLgMem.k === key) return _dwLgMem.M;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const inc = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  const W = _dwLgWalls(d, u), rooms = dwHasArch(d) ? [...dwRoomInfo(d).values()].filter(q => q.poly && !q.dup) : [], reach = l => Math.min(60, Math.max(l.h * 1.5, Math.sqrt(l.lm * 0.4)));      // to about half a lux
  W.forEach(w => { inc(w[0], w[1]); inc(w[2], w[3]); }); L.forEach(l => { const r = reach(l), ins = W.length && l.h < 4.5 && l.x > x0 && l.x < x1 && l.y > y0 && l.y < y1; if(!ins){ inc(l.x - r, l.y - r); inc(l.x + r, l.y + r); } });
  x0 -= 0.3; y0 -= 0.3; x1 += 0.3; y1 += 0.3; const c = Math.max(0.08, Math.max(x1 - x0, y1 - y0) / max), nx = Math.max(2, Math.ceil((x1 - x0) / c)), ny = Math.max(2, Math.ceil((y1 - y0) / c)), N = nx * ny, E = new Float32Array(N), Q = new Float32Array(N), C = new Float32Array(N * 3), room = new Uint16Array(N);
  // which room a point lies in, line by line
  rooms.forEach((q, k) => { const p = q.poly.map(v => v / u), hs = (q.holes || []).map(h => h.map(v => v / u)); for(let j = 0; j < ny; j++){ const y = y0 + (j + 0.5) * c, X = []; [p].concat(hs).forEach(g => { for(let i = 0, b = g.length - 2; i < g.length; b = i, i += 2){ const ya = g[b + 1], yb = g[i + 1]; if((ya > y) !== (yb > y)) X.push(g[b] + (y - ya) / (yb - ya) * (g[i] - g[b])); } }); X.sort((a, b) => a - b); for(let e = 0; e + 1 < X.length; e += 2) for(let i = Math.max(0, Math.ceil((X[e] - x0) / c - 0.5)); i < nx && x0 + (i + 0.5) * c < X[e + 1]; i++) room[j * nx + i] = k + 1; } });
  const at = (x, y) => { const i = Math.floor((x - x0) / c), j = Math.floor((y - y0) / c); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : room[j * nx + i]; }, flux = rooms.map(() => [0, 0, 0, 0]), A = 1440, dist = new Float32Array(A), hgt = new Float32Array(A);
  L.forEach(l => {
    const R = reach(l), hl = l.h - pl, k = at(l.x, l.y), in0 = k > 0 && l.h < (Number(rooms[k - 1].r.h) || 4.5) + 0.3; if(in0) for(let q = 0; q < 3; q++){ flux[k - 1][q] += l.lm * l.c[q]; } if(in0) flux[k - 1][3] += l.lm; if(!(hl > 0.05)) return;
    // all round, how far to the first wall
    dist.fill(1e9); W.forEach(w => { const ax = w[0] - l.x, ay = w[1] - l.y, bx = w[2] - l.x, by = w[3] - l.y; if(Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) > R + Math.hypot(bx - ax, by - ay)) return; let a0 = Math.atan2(ay, ax), a1 = Math.atan2(by, bx), da = a1 - a0; if(da > Math.PI) da -= 2 * Math.PI; if(da < -Math.PI) da += 2 * Math.PI; if(da < 0){ a0 = a1; da = -da; } const i0 = Math.floor(a0 / (2 * Math.PI) * A), i1 = Math.ceil((a0 + da) / (2 * Math.PI) * A), ex = bx - ax, ey = by - ay; for(let i = i0; i <= i1; i++){ const t = (i + 0.5) / A * 2 * Math.PI, cx = Math.cos(t), sy = Math.sin(t), den = cx * ey - sy * ex; if(Math.abs(den) < 1e-9) continue; const s = (ax * ey - ay * ex) / den, v = Math.abs(ex) > Math.abs(ey) ? (cx * s - ax) / ex : (sy * s - ay) / ey; if(s > 0.01 && v >= -0.02 && v <= 1.02){ const q = ((i % A) + A) % A; if(s < dist[q]){ dist[q] = s; hgt[q] = w[4]; } } } });
    const i0 = Math.max(0, Math.floor((l.x - R - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((l.x + R - x0) / c)), j0 = Math.max(0, Math.floor((l.y - R - y0) / c)), j1 = Math.min(ny - 1, Math.ceil((l.y + R - y0) / c));
    for(let j = j0; j <= j1; j++) for(let i = i0; i <= i1; i++){
      const dx = x0 + (i + 0.5) * c - l.x, dy = y0 + (j + 0.5) * c - l.y, r = Math.hypot(dx, dy); if(r > R) continue; const n = j * nx + i;
      if(W.length){ const q = ((Math.floor(Math.atan2(dy, dx) / (2 * Math.PI) * A) % A) + A) % A, w = dist[q]; if(r > w){ if(room[n] || l.h <= hgt[q] + 0.05 || r < w * l.h / (l.h - hgt[q])) continue; } if(!in0 && room[n] && room[n] !== k && l.h > 4.4) continue; }
      const D2 = r * r + hl * hl, ct = hl / Math.sqrt(D2), e = _dwLgI(l, ct, dx, dy, r) * ct / D2 * 0.8; if(!(e > 0)) continue;      // 0.8: lamps age and gather dust
      E[n] += e; C[3 * n] += e * l.c[0]; C[3 * n + 1] += e * l.c[1]; C[3 * n + 2] += e * l.c[2];
    }
  });
  // what comes back from walls, floor and ceiling, half of it lost at every turn
  const back = rooms.map((q, k) => { const F = flux[k], S = 2 * q.area + (q.perim || 4 * Math.sqrt(q.area)) * (Number(q.r.h) || 3); return F[3] > 0 && S > 0 ? [F[0], F[1], F[2], F[3]].map(f => f * 0.8 * 0.5 / S) : null; });
  for(let n = 0; n < N; n++){ const k = room[n]; if(!k || !back[k - 1]) continue; const b = back[k - 1]; E[n] += b[3]; Q[n] = b[3]; C[3 * n] += b[0]; C[3 * n + 1] += b[1]; C[3 * n + 2] += b[2]; }
  const M = {x0, y0, c, nx, ny, E, Q, C, room, L, rooms, back, top:Math.max(0, ...W.map(w => w[4]))}; _dwLgMem.k = key; _dwLgMem.M = M; return M;
}
// Room by room: {q, n lamps, w watts, av, mi, ma}; the 0.3 m along the walls are left out as usual
function dwLgRooms(d, M){
  if(!M) return []; const e = Math.max(1, Math.round(0.3 / M.c)), T = M.rooms.map(() => [0, 0, Infinity, 0]);
  for(let j = e; j < M.ny - e; j++) for(let i = e; i < M.nx - e; i++){ const n = j * M.nx + i, k = M.room[n]; if(!k || M.room[n - e] !== k || M.room[n + e] !== k || M.room[n - e * M.nx] !== k || M.room[n + e * M.nx] !== k) continue; const t = T[k - 1], v = M.E[n]; t[0] += v; t[1]++; t[2] = Math.min(t[2], v); t[3] = Math.max(t[3], v); }
  return M.rooms.map((q, k) => { const u = dwUpm(d), ls = (d.items || []).filter(it => DW_LG[it.k] && (() => { const i = Math.floor(((Number(it.x) || 0) / u - M.x0) / M.c), j = Math.floor(((Number(it.y) || 0) / u - M.y0) / M.c); return i >= 0 && j >= 0 && i < M.nx && j < M.ny && M.room[j * M.nx + i] === k + 1; })()), t = T[k]; return {q, n:ls.length, w:ls.reduce((a, it) => a + dwMepLoadW(it), 0), av:t[1] ? t[0] / t[1] : 0, mi:t[1] ? t[2] : 0, ma:t[3]}; });
}
// ── On the plan ─────────────────────────────────────────────────────────────
const DW_LX_LV = [1, 5, 10, 20, 50, 100, 200, 300, 500, 750, 1000, 1500];
const DW_LX_C = v => v >= 750 ? "#B23A00" : v >= 300 ? "#D35400" : v >= 100 ? "#D98200" : v >= 20 ? "#B89400" : "#8A8A3A";
const dwLxFmt = v => v >= 100 ? String(Math.round(v / 10) * 10) : v >= 10 ? String(Math.round(v)) : v >= 1 ? String(dwRound(v, 1)) : String(dwRound(v, 2));
// Lines of equal light, joined: [{v, pts, z}] in metres. A wall breaks them: light jumps there.
function dwLgIso(M, lv){
  const out = [], {nx, ny, E, room, c, x0, y0} = M;
  lv.forEach(v => {
    const seg = new Map(), put = (a, b) => { (seg.get(a) || seg.set(a, []).get(a)).push(b); (seg.get(b) || seg.set(b, []).get(b)).push(a); }, P = {}, edge = (i, j, k) => { // k 0: to the right, 1: upwards
      const n = j * nx + i, m = k ? n + nx : n + 1, a = E[n], b = E[m], t = Math.max(0, Math.min(1, (v - a) / (b - a || 1e-9))), id = n * 2 + k; P[id] = [x0 + (i + 0.5 + (k ? 0 : t)) * c, y0 + (j + 0.5 + (k ? t : 0)) * c]; return id; };
    for(let j = 0; j + 1 < ny; j++) for(let i = 0; i + 1 < nx; i++){
      const n = j * nx + i, r = room[n]; if(room[n + 1] !== r || room[n + nx] !== r || room[n + nx + 1] !== r) continue;
      const a = E[n], b = E[n + 1], q = E[n + nx + 1], e = E[n + nx], k = (a > v ? 1 : 0) | (b > v ? 2 : 0) | (q > v ? 4 : 0) | (e > v ? 8 : 0); if(!k || k === 15) continue; const hi = Math.max(a, b, q, e), lo = Math.min(a, b, q, e); if(hi > 4 * lo + 2 && hi - lo > v * 0.8) continue;
      const B = () => edge(i, j, 0), R = () => edge(i + 1, j, 1), T = () => edge(i, j + 1, 0), L = () => edge(i, j, 1);
      if(k === 1 || k === 14) put(L(), B()); else if(k === 2 || k === 13) put(B(), R()); else if(k === 4 || k === 11) put(R(), T()); else if(k === 8 || k === 7) put(T(), L()); else if(k === 3 || k === 12) put(L(), R()); else if(k === 6 || k === 9) put(B(), T()); else if(k === 5){ put(L(), T()); put(B(), R()); } else { put(L(), B()); put(R(), T()); }
    }
    const seen = new Set(), go = s => { const L = [s]; seen.add(s); let cur = s, end = false; while(!end){ const n = (seg.get(cur) || []).find(x => !seen.has(x)); if(n == null) end = true; else { L.push(n); seen.add(n); cur = n; } } return L; };
    [...seg.keys()].filter(k => seg.get(k).length === 1).concat([...seg.keys()]).forEach(s => { if(seen.has(s)) return; const L = go(s), z = L.length > 5 && (seg.get(L[L.length - 1]) || []).includes(s) && seg.get(s).length > 1; if(L.length < 6) return; let pts = L.map(k => P[k]); pts = _dwLgThin(pts, c * 0.35, z); out.push({v, z, pts:pts.flat()}); });
  });
  return out;
}
function _dwLgThin(p, tol, z){ // fewer corners, no farther off than tol
  if(p.length < 5) return p; const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1; if(z){ const m = p.length >> 1; keep[m] = 1; st.length = 0; st.push([0, m], [m, p.length - 1]); }
  while(st.length){ const [a, b] = st.pop(); let k = -1, dm = tol; const ex = p[b][0] - p[a][0], ey = p[b][1] - p[a][1], l = Math.hypot(ex, ey); for(let i = a + 1; i < b; i++){ const q = l > 1e-9 ? Math.abs((p[i][0] - p[a][0]) * ey - (p[i][1] - p[a][1]) * ex) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if(q > dm){ dm = q; k = i; } } if(k > 0){ keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
function dwLxOn(d){ return !!(d && d.lux && d.lux.on); }
function dwLxPrims(d){
  if(!dwLxOn(d)) return []; const u = dwUpm(d), M = u && dwLgMap(d, {pl:d.lux.pl}); if(!M) return []; const out = [], th = dwTxtH(d) * 0.72, L0 = "E-LITE-LUX";
  if(d.lux.ln !== false) dwLgIso(M, DW_LX_LV).forEach(q => {
    const p = q.pts.map(v => v * u), co = DW_LX_C(q.v), n = p.length / 2; let l = 0; for(let i = 1; i < n; i++) l += Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
    out.push({t:"p", pts:p, z:!!q.z, st:co, lw:0.13, dash:q.v < 20 ? [2, 1] : null, L:L0});
    if(l > th * 14){ let s = l * 0.37, i = 1; for(; i < n; i++){ const e = Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]); if(s <= e) break; s -= e; } i = Math.min(i, n - 1); let a = Math.atan2(p[2 * i + 1] - p[2 * i - 1], p[2 * i] - p[2 * i - 2]) * 180 / Math.PI; if(a > 90) a -= 180; if(a < -90) a += 180; out.push({t:"x", s:String(q.v), x:p[2 * i - 2], y:p[2 * i - 1], h:th, r:a, al:"c", va:"m", co, halo:true, L:L0}); }
  });
  if(d.lux.rm !== false) dwLgRooms(d, M).forEach(r => { if(!r.n && r.av < 1) return; out.push({t:"x", s:`${dwLxFmt(r.av)} lx av. · ${dwLxFmt(r.mi)} min.`, x:Number(r.q.r.x), y:Number(r.q.r.y) - th * 4.4, h:th * 1.1, al:"c", va:"m", co:"#A04000", b:true, halo:true, L:L0}); });
  return out;
}
function dwLxDxf(W, d){ const P = dwLxPrims(d); if(!P.length) return; const L = W.layer("E-LITE-LUX", 30); P.forEach(p => _dwPrimDxf(W, p, L)); }
// Excel: every room with its lamps
const _dwLxSheets0 = dwArchSheets;
dwArchSheets = function(d, sheet){
  _dwLxSheets0(d, sheet); if(!dwLxOn(d) || !dwUpm(d)) return; const M = dwLgMap(d, {pl:d.lux.pl}), R = M ? dwLgRooms(d, M).filter(r => r.n || r.av >= 1) : []; if(!R.length) return;
  sheet("Light levels", `Light levels by room at ${dwRound(Number(d.lux.pl) || 0, 2)} m (estimate: direct light and half of it back from the surfaces, maintenance 0.8)`, ["No.", "Room", "Area (m²)", "Lamps", "Load (W)", "W/m²", "Average (lx)", "Least (lx)", "Most (lx)", "Least / average"], R.map(r => [r.q.r.no || "", r.q.r.nm || "", dwRound(r.q.area, 2), r.n, r.w, r.q.area ? dwRound(r.w / r.q.area, 1) : "", Math.round(r.av), Math.round(r.mi), Math.round(r.ma), r.av ? dwRound(r.mi / r.av, 2) : ""]));
};
// ── Switching it on ─────────────────────────────────────────────────────────
function dwLxRender(){ const E = typeof _dwE !== "undefined" ? _dwE : null; if(!E || !E.els || !E.els.cov || !dwLxOn(E.d)) return; const o = dwOrigin(E.d); E.els.cov.insertAdjacentHTML("beforeend", dwLxPrims(E.d).map(P => _dwPrimSVG(P, o, 2.6)).join("")); }
const _dwLxMI0 = dwMepMenuItems;
const _dwLxMD0 = dwMepMenuDo;
dwMepMenuItems = function(d, ed){ const L = _dwLxMI0(d, ed), n = (d.items || []).filter(it => DW_LG[it.k]).length; if(n) L.push({v:"lux", label:`☀ Light levels in lux (${n} lamp${n === 1 ? "" : "s"})`}); return L; };
dwMepMenuDo = function(v){ if(v === "lux"){ dwLuxOpen(); return true; } return _dwLxMD0(v); };
window.dwLuxOpen = function(){
  const E = _dwE; if(!E) return; const d = E.d, ed = E.canEdit, X = d.lux || {}; if(!dwUpm(d)) return toast("Set the scale first: light falls with the distance in metres");
  const M = dwLgMap(d, {pl:X.pl}), R = M ? dwLgRooms(d, M).filter(r => r.n || r.av >= 1) : [], dis = ed ? "" : " disabled", ck = (k, on, lb) => `<label class="dw-tg"><input type="checkbox" ${on ? "checked" : ""}${dis} onchange="dwLuxSet('${k}',this.checked)"> <span>${lb}</span></label>`;
  dwSheet(`${dwSheetHead("Light levels", d.sheetNo || "")}<div class="dw-body">
    <div class="dw-tgs">${ck("on", X.on, "Show on the plan, on paper and in the DXF")}${ck("ln", X.ln !== false, "Lines of equal light")}${ck("rm", X.rm !== false, "Average and least of each room")}</div>
    ${_dwFld("Measured at", `<select${dis} onchange="dwLuxSet('pl',this.value)">${[[0, "The floor"], [0.8, "0.8 m, a desk"], [1, "1.0 m, a face in a car"], [1.5, "1.5 m, a face"]].map(([v, t]) => `<option value="${v}" ${Number(X.pl || 0) === v ? "selected" : ""}>${t}</option>`).join("")}</select>`)}
    ${R.length ? `<div class="dw-tblw"><table class="dw-tbl"><thead><tr><th>Room</th><th>Lamps</th><th>Average</th><th>Least</th><th>W/m²</th></tr></thead><tbody>${R.map(r => `<tr><td>${_dwEsc([r.q.r.no, r.q.r.nm].filter(Boolean).join(" · ") || "Room")}</td><td>${r.n}</td><td><b>${dwLxFmt(r.av)}</b> lx</td><td>${dwLxFmt(r.mi)} lx</td><td>${r.q.area ? dwRound(r.w / r.q.area, 1) : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="dw-note">No room has a lamp. Outside, the lines show the light on the ground.</div>`}
    <div class="dw-note">An estimate to place lamps and cameras: each lamp's lumens (its watts × ${DW_LG.lt_pan[0]} unless typed on the lamp), its height, the walls, and half of the light back from the surfaces of a room, with 20 % off for age and dust. It does not read a manufacturer's photometric file, so it does not take the place of a lighting design.</div>
  </div><div class="dw-ft"><button type="button" class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`);
};
window.dwLuxSet = function(k, v){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); E.d.lux = Object.assign({}, E.d.lux, {[k]:k === "pl" ? Number(v) || 0 : !!v}); if(k !== "on" && k !== "pl" && !E.d.lux.on) E.d.lux.on = true; dwEdChanged(); dwEdRenderContent(); dwLuxOpen(); };
// A lamp's own light
const _dwLxItem0 = dwMepItemHTML;
dwMepItemHTML = function(it){
  const h = _dwLxItem0(it); if(!it || !DW_LG[it.k]) return h; const p = it.p || {}, w = dwLgLm(Object.assign({}, it, {p:Object.assign({}, p, {lm:0})}));
  return h + `<div class="dw-sec"><div class="dw-sh">Light</div><div class="dw-grid2">${_dwFld("Light output (lm)", _dwInp("p.lm", p.lm, "number", `placeholder="${Math.round(w)}"`))}${_dwFld("Colour", _dwSel("p.cct", String(dwLgK(it)), Object.keys(DW_LG_K).map(k => [k, k + " K" + ({2700:", warm", 3000:", warm white", 4000:", neutral", 5000:", cool", 6500:", daylight"})[k]]), true))}</div><div class="dw-note">Used by the light levels (⋯ › Light levels) and by the night in 3D.</div></div>`;
};
Object.assign(window, {dwLgMap, dwLgLamps, dwLgRooms, dwLgIso, dwLxPrims, dwLxDxf, dwLxRender});
