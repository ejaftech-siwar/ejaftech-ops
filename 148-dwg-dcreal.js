// ════════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — data centres in 3D, close to (v380)
//
//  What stands in a data centre and its power room, as one sees it there:
//    · the cables on the ladders and baskets of a fitted-out room, one for each
//      feed of a rack in the colour of its source, one for each line to the
//      network rack, down into the roof of the rack they belong to;
//    · the back of a rack: the power units of its servers, their cords to PDU A
//      and PDU B as each unit is fed, the lines tied in a bundle at the side;
//    · the opening for cables between two rooms, closed with fire stop;
//    · the closed aisle of single racks: doors at its ends, a lid of glass;
//    · battery cabinets, open battery racks and lithium-ion cabinets.
//  Nothing is counted here: what is drawn follows from the feeds, the lines and
//  the equipment that the drawing has.
// ════════════════════════════════════════════════════════════════════════════
const _drMix = (c, t, k) => { const a = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16)); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const _drHex = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#2B3036";
const DR_NET = ["#2F6FB5", "#E9ECEE", "#C8423B"], DR_FIB = "#35B5A6";

// ── The opening for cables, sealed ──────────────────────────────────────────
// x along the wall, y across it, z from the floor: a steel frame on both faces, the coated boards between, its label
function dwRfTransit(K, G, W, h, sill, th){
  const f = 0.05, st = K.F("#9AA3AA", "galv", "", "Transit frame"), bd = K.F("#E4DED1", "plaster", "", "Fire stop"), ed = K.F("#A5523C", "rubber", "", "Fire sealant"), s0 = sill;
  K.box(G, 0, 0, s0 + 0.012, W - 0.03, Math.max(0.04, th - 0.05), h - 0.024, bd, {r:0});
  [-1, 1].forEach(s => { const y = s * (th / 2 - 0.012), o = s * (th / 2 + 0.006); [[0, s0, W, 0.014], [0, s0 + h - 0.014, W, 0.014]].forEach(q => K.box(G, q[0], y, q[1], q[2], 0.012, q[3], ed, {r:0})); [-1, 1].forEach(e => K.box(G, e * (W / 2 - 0.007), y, s0, 0.014, 0.012, h, ed, {r:0}));
    K.box(G, 0, o, s0 - f, W + 2 * f, 0.012, f, st, {r:0.001}); K.box(G, 0, o, s0 + h, W + 2 * f, 0.012, f, st, {r:0.001}); [-1, 1].forEach(e => { K.box(G, e * (W / 2 + f / 2), o, s0, f, 0.012, h, st, {r:0.001}); [0.15, 0.85].forEach(k => K.cyl(G, e * (W / 2 + f / 2), o + s * 0.007, s0 + h * k, 0.007, 0.004, "steel", "y")); });
    K.box(G, W / 2 - 0.13, o + s * 0.008, s0 + h + 0.008, 0.1, 0.002, 0.034, "wht", {r:0}); K.box(G, W / 2 - 0.13, o + s * 0.0095, s0 + h + 0.03, 0.1, 0.001, 0.01, "red", {r:0}); });
}

// ── The back of a rack ──────────────────────────────────────────────────────
function _drBack(K, g, it){
  const p = it.p || {}, L = (p.eq || []).filter(q => q.sd !== "r" && /^(server|storage|nvr|switch|router|ups|other)$/.test(q.t)), U = Number(p.u) || 42, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000, h = U * 0.0445 + 0.2;
  // the two PDUs as they are seen from behind: their outlets, and a stripe in the colour of the source that feeds each
  const fc = _dw3 && _dw3.d ? dwFeedCols(it, _dw3.d) : null, l = h - 0.4, xr = -dp / 2 + 0.08 - 0.0235; [-1, 1].forEach((s, i) => { const y = s * (w / 2 - 0.045), c = fc && fc[i]; if(c) K.box(g, xr, y - s * 0.017, 0.2, 0.002, 0.006, l, _drHex(c), {r:0}); for(let z = 0.25; z < 0.2 + l - 0.16; z += 0.07) K.box(g, xr, y + s * 0.004, z, 0.0016, 0.024, 0.024, "anth", {r:0}); });
  if(!L.length) return; const eqD = Math.min(dp - 0.18, 0.8), xb = dp / 2 - 0.08 - eqD, iw = Math.min(w - 0.12, 0.48), py = w / 2 - 0.045, px = -dp / 2 + 0.105, free = xb - px; if(free < 0.06) return;
  const line = !!p.up, plate = K.F("#30363C", "galv", "", "Rear panels"), psu = K.F("#7E878E", "galv", "", "Power units"), z0 = DW3_RK_Z0, bx = xb - Math.min(0.09, free * 0.45), by = Math.min(iw / 2 + 0.012, py - 0.04), bun = [[], []];
  L.forEach(q => {
    const u0 = Math.max(1, Number(q.u) || 1), uh = Math.max(1, Number(q.h) || 1); if(u0 + uh - 1 > U) return; const z = z0 + (u0 - 1) * 0.0445 + 0.002, H = uh * 0.0445 - 0.004, zc = z + H / 2, net = q.t === "switch" || q.t === "router", iW = iw - 0.03;
    K.box(g, xb - 0.002, 0, z, 0.004, iW, H, plate, {r:0});
    // two power units, each with its fan and handle; the cord goes to the PDU it is fed from
    const pw = net ? 0.05 : 0.075, ph = Math.min(H - 0.006, 0.04); [[-1, "A"], [1, "B"]].forEach(([s, f]) => {
      const y = s * (iW / 2 - pw / 2 - 0.006), zz = zc - ph / 2, on = q.pf === "AB" || q.pf === f; if(!on && net) return; K.box(g, xb - 0.006, y, zz, 0.006, pw, ph, psu, {r:0}); K.cyl(g, xb - 0.0095, y - s * pw * 0.18, zc, Math.min(0.015, ph * 0.42), 0.002, "blk", "x"); K.box(g, xb - 0.016, y + s * pw * 0.34, zz + 0.004, 0.014, 0.004, ph - 0.008, "steel", {r:0}); if(!on) return;
      K.box(g, xb - 0.02, y + s * pw * 0.12, zc - 0.008, 0.024, 0.02, 0.016, "blk", {r:0.002}); K.tube(g, [[xb - 0.03, y + s * pw * 0.12, zc], [xb - 0.06, y + s * 0.02, zc - 0.012], [px + 0.05, s * (py - 0.01), zc - 0.02], [px + 0.012, s * py, zc - 0.012]], 0.0038, "blk", {bend:0.02, seg:6}); K.box(g, px + 0.014, s * py, zc - 0.022, 0.024, 0.02, 0.018, "blk", {r:0.002});
    });
    if(!net && uh > 1) for(let i = 0; i < 6; i++) K.box(g, xb - 0.0045, -iW * 0.22 + i * iW * 0.088, z + H * 0.56, 0.002, iW * 0.07, H * 0.34, "blk", {r:0});
    if(net || !line) return; const k = [0, 1]; K.box(g, xb - 0.0055, 0, zc - 0.009, 0.004, 0.066, 0.014, "blk", {r:0});
    k.forEach(i => { const s = i ? 1 : -1, y = s * 0.014, j = bun[i].length, yb = s * (by - 0.004 * (j % 3)), xx = bx - 0.004 * (Math.floor(j / 3) % 3); bun[i].push(zc); K.tube(g, [[xb - 0.004, y, zc - 0.002], [xb - 0.03, y, zc - 0.004], [xx + 0.006, s * (by - 0.05), zc + 0.004], [xx, yb, zc + 0.05], [xx, yb, zc + 0.09]], 0.003, DR_NET[i], {bend:0.02, seg:5}); });
  });
  // the bundles, tied, up to the entry in the roof
  bun.forEach((B, i) => { if(!B.length) return; const s = i ? 1 : -1, z1 = Math.min(...B) + 0.06, r = 0.0042 * Math.sqrt(B.length) + 0.003, zt = h - 0.03; K.tube(g, [[bx, s * by, z1], [bx, s * by, zt - 0.1], [-dp * 0.24, s * 0.1, zt]], r, DR_NET[i], {bend:0.05, seg:8}); for(let z = z1 + 0.1; z < zt - 0.15; z += 0.32) K.cyl(g, bx, s * by, z, r + 0.0025, 0.014, "blk", "z"); });
}
{ const f0 = _dw3MdRack; _dw3MdRack = function(K, it){ const R = f0(K, it), rt = typeof dwEnType === "function" ? dwEnType(it) : "floor"; if(R && K.rl && K.det() > 1 && rt === "floor") try{ _drBack(K, R.g, it); }catch(e){ console.warn("3d rack back", e); } return R; }; }

// ── Batteries, and the UPS of a module ──────────────────────────────────────
function _dw3Batt(K, it, S){
  const g = new THREE.Group(), D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, B = dwBtOf(it), dk = !!it.mg || S.o && (S.o.li || S.o.id === "hc6"), bd = K.rl ? K.F(dk ? "#2B3138" : "#D9DCDC", "paint", "", dk ? "Dark cabinet" : "Light cabinet") : dk ? "#2B3138" : "#D9DCDC", dr = K.rl ? K.F(dk ? "#333A42" : "#E3E6E5", "paint", "", dk ? "Dark doors" : "Light doors") : dk ? "#333A42" : "#E3E6E5", bk = K.rl ? "blk" : "#24282D", red = K.rl ? "red" : "#C62828", f = D / 2;
  const block = (x, y, z, a, b, h) => { K.box(g, x, y, z, a, b, h * 0.86, K.rl ? K.F("#3C4248", "plastic", "", "Battery case") : "#3C4248", {r:0.004}); K.box(g, x, y, z + h * 0.86, a * 0.98, b * 0.98, h * 0.06, K.rl ? K.F("#5A6169", "plastic", "", "Battery lid") : "#5A6169", {r:0.002}); [[-1, red], [1, bk]].forEach(([s, c]) => K.cyl(g, x + a * 0.3, y + s * b * 0.3, z + h * 0.9, 0.008, h * 0.08, c, "z")); };
  if(S.o && S.o.rack){
    // an open rack: posts, shelves, the blocks on them; as many as were typed, else full shelves
    const st = K.rl ? K.F("#7C868E", "paint", "", "Rack steel") : "#7C868E", n = 5, sh = (H - 0.15) / n, per = Math.max(1, Math.floor((W - 0.08) / 0.19)), want = B.n || n * per; [-1, 1].forEach(a => [-1, 1].forEach(b => K.box(g, a * (f - 0.02), b * (W / 2 - 0.02), 0, 0.04, 0.04, H, st))); let k = 0;
    for(let i = 0; i < n; i++){ const z = 0.12 + i * sh; K.box(g, 0, 0, z, D - 0.02, W - 0.04, 0.025, st); const row = Math.min(per, want - k); for(let j = 0; j < row; j++){ block(0, -W / 2 + 0.04 + (W - 0.08) * (j + 0.5) / per, z + 0.026, D - 0.12, (W - 0.08) / per - 0.02, sh * 0.62); k++; } } K.box(g, 0, 0, H - 0.04, D, W, 0.04, st); return g;
  }
  K.box(g, 0, 0, 0, D - 0.03, W - 0.02, 0.1, bk); K.box(g, -0.008, 0, 0.1, D - 0.024, W, H - 0.12, bd); K.box(g, 0, 0, H - 0.024, D, W, 0.024, bd);
  const n = W > 1.0 ? 2 : 1, dw = W / n; for(let i = 0; i < n; i++){
    const y = -W / 2 + dw * (i + 0.5); K.box(g, f - 0.012, y, 0.12, 0.02, dw - 0.012, H - 0.16, dr); [[0.18, 9], [H - 0.42, 7]].forEach(([z, m]) => { for(let j = 0; j < m; j++) K.box(g, f - 0.001, y, z + j * 0.032, 0.003, dw - 0.16, 0.012, bk, {r:0}); });
    K.box(g, f + 0.008, y + dw / 2 - 0.06, H * 0.46, 0.018, 0.024, 0.2, bk); if(i) continue;
    // the warning sign and the switch of the battery
    if(K.ext && K.rl){ K.ext(g, f - 0.001, y, H * 0.62, [-0.055, 0, 0.055, 0, 0, 0.096], 0, 0.002, "yel", {ax:"x", b:0}); K.box(g, f + 0.0015, y, H * 0.62 + 0.026, 0.001, 0.007, 0.038, bk, {r:0}); K.box(g, f + 0.0015, y, H * 0.62 + 0.012, 0.001, 0.007, 0.007, bk, {r:0}); }
    K.box(g, f, y, H * 0.5, 0.012, 0.13, 0.17, bk); K.box(g, f + 0.012, y, H * 0.5 + 0.07, 0.022, 0.03, 0.05, red);
    if(B.li){ K.box(g, f, y, H * 0.76, 0.008, 0.16, 0.09, K.rl ? "scr" : "#12161B"); K.box(g, f + 0.005, y, H * 0.76 + 0.03, 0.002, 0.12, 0.02, "#59D08A", {glow:1}); }
  }
  return g;
}
{ const f0 = dw3MdItem; dw3MdItem = window.dw3MdItem = function(root, it, X, Y, mat){
  const bt = it && it.k === "pw_batt", up = it && it.mg && it.k === "dc_ups"; if(!bt && !up || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return f0(root, it, X, Y, mat); const S = dwMdSize(it); if(!S || S.sym) return f0(root, it, X, Y, mat);
  const d = typeof _dw3 !== "undefined" && _dw3 && _dw3.d, K = _dw3MdKit(mat); let g = null; try{ g = bt ? _dw3Batt(K, it, S) : _dw3MdCab(K, S.D / 1000, S.W / 1000, S.H / 1000, {dark:1, ups:1, sw:0.6}); }catch(e){ console.warn("3d battery", e); } if(!g) return f0(root, it, X, Y, mat);
  g.position.set(X(Number(it.x) || 0), Y(Number(it.y) || 0), d && typeof dw3pLift === "function" ? dw3pLift(it, d) : 0); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180; root.add(g); return true;
}; }

// ── The closed aisle ────────────────────────────────────────────────────────
// The aisle as a rectangle: {x, y its middle, a its direction, L, W} in drawing units, or null for one that is no rectangle
function _drQuad(p){ if(!p || p.length !== 8) return null; const v = [[p[2] - p[0], p[3] - p[1]], [p[4] - p[2], p[5] - p[3]]], l = v.map(q => Math.hypot(q[0], q[1])); if(!(l[0] > 0 && l[1] > 0) || Math.abs(v[0][0] * v[1][0] + v[0][1] * v[1][1]) > 0.02 * l[0] * l[1]) return null; const k = l[0] >= l[1] ? 0 : 1; return {x:(p[0] + p[4]) / 2, y:(p[1] + p[5]) / 2, a:Math.atan2(v[k][1], v[k][0]), L:l[k], W:l[1 - k]}; }
function dw3Contain(root, X, Y, mat){
  const S = _dw3, d = S.d, u = dwUpm(d) || 1, K0 = _dw3MdKit(mat), cut = dw3CutH(), K = K0.rl ? K0 : Object.assign({}, K0, {box:(G, x, y, z, a, b, c, m, o) => K0.box(G, x, y, z, a, b, c, typeof m === "string" ? _dmHex(K0, m) : m, o)});
  (d.zones || []).filter(z => z.cont && !z.mg && (z.t === "cold" || z.t === "hot")).forEach(z => {
    const Q = _drQuad(z.pts); if(!Q || Q.L / u < 1 || Q.W / u < 0.5 || Q.W / u > 4) return; const ca = Math.cos(Q.a), sa = Math.sin(Q.a), L = Q.L / u, W = Q.W / u; let h = 0; const side = [0, 0];
    // the racks and coolers that close it on each side, and how high they stand
    (d.items || []).forEach(it => { const R = (dwKind(it.k) || {}).rack, C = it.k === "dc_crac"; if(!R && !C) return; const x = (it.x - Q.x) / u, y = (it.y - Q.y) / u, l = x * ca + y * sa, v = -x * sa + y * ca, M = C ? dwMdSize(it) : null, dp = C ? M.D / 1000 : (Number((it.p || {}).d) || 1000) / 1000; if(Math.abs(l) > L / 2 || Math.abs(Math.abs(v) - W / 2 - dp / 2) > 0.2) return; side[v > 0 ? 1 : 0]++; h = Math.max(h, C ? M.H / 1000 : (Number((it.p || {}).u) || 42) * 0.0445 + 0.2); });
    if(!side[0] && !side[1]) return; h = Math.max(h, 2.0); const base = typeof dw3pLift === "function" ? dw3pLift({k:"dc_rack", x:Q.x, y:Q.y, p:{}}, d) : 0; if(base + h > cut) return; const g = new THREE.Group(), fr = "#1D2126", top = h + 0.22, dh = Math.min(h - 0.02, 2.1), led = "#7FD3FF"; g.position.set(X(Q.x), Y(Q.y), base); g.rotation.z = Q.a;
    [-1, 1].forEach((s, k) => { const y = s * (W / 2 + 0.03); if(side[k]){ K.box(g, 0, y, h + 0.004, L, 0.06, top - h - 0.004, fr); K.box(g, 0, y - s * 0.034, h + 0.05, L - 0.1, 0.006, 0.014, led, {glow:1}); } else { const n = Math.max(1, Math.round(L / 1.2)), l = L / n; for(let i = 0; i < n; i++) _dmLeaf(K, g, "x", -L / 2 + l * (i + 0.5), y, 0, l - 0.01, top - 0.08, "#30363D", {kick:2}); K.box(g, 0, y, top - 0.08, L, 0.06, 0.08, fr); } });
    [-1, 1].forEach(s => { const x = s * (L / 2 - 0.03); [-1, 1].forEach(k => K.box(g, x, k * (W / 2 - 0.03), 0, 0.08, 0.06, top, fr)); K.box(g, x, 0, dh, 0.08, W - 0.12, top - dh, fr); const lw = (W - 0.12) / 2; [-1, 1].forEach(k => _dmLeaf(K, g, "y", x, k * lw / 2, 0.02, lw - 0.006, dh - 0.03, "#30363D", {hd:-k, out:s})); K.box(g, x + s * 0.044, 0, dh + 0.1, 0.008, W * 0.4, 0.024, z.t === "hot" ? "#FF9C73" : led, {glow:1}); });
    const n = Math.max(1, Math.round(L / 1.2)), l = L / n; for(let i = 0; i <= n; i++) K.box(g, -L / 2 + l * i, 0, top - 0.05, 0.045, W, 0.05, fr); for(let i = 0; i < n; i++){ const q = K.box(g, -L / 2 + l * (i + 0.5), 0, top - 0.03, l - 0.045, W, 0.01, _dmGlass(K, "#CFE0EA", 0.2)); if(q) q.castShadow = false; } root.add(g);
  });
}

// ── The cables on the runs of a fitted-out room ─────────────────────────────
// How far along a line a point lies, and how far from it: {s, d, L}
function _drAlong(P, x, y){ let b = null, s0 = 0; for(let i = 1; i < P.length; i++){ const ax = P[i - 1][0], ay = P[i - 1][1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = Math.hypot(dx, dy) || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), e = Math.hypot(x - ax - dx * t, y - ay - dy * t); if(!b || e < b.d) b = {s:s0 + t * l, d:e}; s0 += l; } b.L = s0; return b; }
// The line shifted by o to its left and ended after s
function _drLane(P, o, s){ const N = [], n = P.length; for(let i = 0; i < n; i++){ const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(n - 1, i + 1)], u1 = [b[0] - a[0], b[1] - a[1]], u2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2), d1 = l1 ? [u1[0] / l1, u1[1] / l1] : null, d2 = l2 ? [u2[0] / l2, u2[1] / l2] : null, m = d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : d1 || d2, ml = Math.hypot(...m) || 1, k = d1 && d2 ? Math.max(0.5, ml / 2) : 1; N.push([b[0] - m[1] / ml * o / k, b[1] + m[0] / ml * o / k]); } if(s == null) return N; const R = [N[0]]; let q = 0; for(let i = 1; i < n; i++){ const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if(q + l >= s){ const t = l ? (s - q) / l : 0; R.push([N[i - 1][0] + (N[i][0] - N[i - 1][0]) * t, N[i - 1][1] + (N[i][1] - N[i - 1][1]) * t]); return R; } R.push(N[i]); q += l; } return R; }
function dw3DcCables(root, X, Y, mat){
  const S = _dw3, d = S.d, u = dwUpm(d) || 1, T = (d.trays || []).filter(t => t.fo && /^(pwr|elv)$/.test(t.svc || "") && t.t !== "conduit" && t.t !== "trench" && (t.pts || []).length >= 4); if(!T.length) return; const K = _dw3MdKit(mat), cut = dw3CutH(); if(!K.rl || K.det() < 1) return;
  const g = new THREE.Group(), RK = (d.items || []).filter(it => it.fo && (dwKind(it.k) || {}).rack), cols = new Map(RK.map(it => [it.id, dwFeedCols(it, d) || (it.p && it.p.db ? ["#3A4148", it.p.db2 ? "#3A4148" : ""] : ["", ""])])), HL = [...dwArchModel(d).O.values()].filter(q => q.o.st === "cable").map(q => { const r = q.r, P = _dwaPt(r, (q.s0 + q.s1) / 2, (r.L - r.R) / 2); return {x:X(P[0]), y:Y(P[1]), n:[-r.dir[1], r.dir[0]], z:Number(q.o.sill) || 2, h:Number(q.o.ht) || 0.4, w:(q.s1 - q.s0) / u, th:(r.L + r.R) / u}; });
  const H = it => typeof dw3pLift === "function" ? dw3pLift(it, d) : 0, fine = K.det() > 1; let left = fine ? 900 : 300;
  T.forEach(t => {
    const z = dwTrayZ(t), p = t.pts, P = []; if(z > cut) return; for(let i = 0; i < p.length; i += 2) P.push([X(p[i]), Y(p[i + 1])]); const pwr = t.svc === "pwr", w = (Number(t.w) || 300) / 1000 - 0.05, mine = RK.filter(it => it.fo === t.fo), near = mine.map(it => ({it, q:_drAlong(P, X(it.x), Y(it.y))})).filter(z => z.q.d < 0.75 && z.q.s > 0.05).sort((a, b) => b.q.s - a.q.s), A = [];
    if(near.length) near.forEach(({it, q}) => { const C = cols.get(it.id); if(pwr) [0, 1].forEach(k => { if(C[k]) A.push({c:_drMix(_drHex(C[k]), "#15181B", 0.18), r:0.0085, it, s:q.s, k}); }); else if(it.p.net){ A.push({c:DR_FIB, r:0.005, it, s:q.s, k:0}, {c:DR_FIB, r:0.005, it, s:q.s, k:1}); } else if(it.p.up) [0, 1].forEach(k => A.push({c:DR_NET[k], r:0.0065, it, s:q.s, k})); });
    else if(mine.length) mine.forEach(it => { const C = cols.get(it.id); if(pwr) [0, 1].forEach(k => { if(C[k]) A.push({c:_drMix(_drHex(C[k]), "#15181B", 0.18), r:0.0085}); }); else if(it.p.net) A.push({c:DR_FIB, r:0.005}, {c:DR_FIB, r:0.005}); });
    else if(pwr){ const B = (d.items || []).filter(it => it.fo === t.fo && /^(dc_pdu|dc_ups|pw_mdb)$/.test(it.k) && _drAlong(P, X(it.x), Y(it.y)).d < 1.2), ids = new Set(B.map(b => b.id)); RK.forEach(it => { [[it.p.db, 0], [it.p.db2, 1]].forEach(([id, k]) => { if(ids.has(id)) A.push({c:_drMix(_drHex(cols.get(it.id)[k]), "#15181B", 0.18), r:0.0085}); }); }); }
    if(!A.length) return; const pit = Math.max(...A.map(q => q.r)) * 2 + 0.002, per = Math.max(1, Math.floor(w / pit)), n = Math.min(A.length, per * 3); A.sort((a, b) => (a.k || 0) - (b.k || 0));
    // an end at an opening goes on through the wall
    const thru = e => { const h = HL.find(h => Math.hypot(h.x - e[0], h.y - e[1]) < h.w / 2 + 0.5); if(!h) return null; const v = (e[0] - h.x) * h.n[0] + (e[1] - h.y) * h.n[1], s = v > 0 ? -1 : 1; return {h, s, v:Math.abs(v)}; };
    for(let i = 0; i < n && left > 0; i++){
      const q = A[i], row = Math.floor(i / per), inR = Math.min(per, n - row * per), o = ((i % per) - (inR - 1) / 2) * pit, zz = z + 0.008 + q.r + row * pit * 0.88, L = _drLane(P, o, q.s != null ? Math.max(0.06, q.s + ((q.k || 0) ? 0.06 : -0.06)) : null), V = L.map(a => [a[0], a[1], zz]); left--;
      [[0, 1], q.it ? null : [1, 0]].filter(Boolean).forEach(([a]) => { const e = a ? V[0] : V[V.length - 1], f = q.it && a === 0 ? null : thru(e); if(!f) return; const D = [e[0] + f.h.n[0] * f.s * (f.v + f.h.th / 2 + 0.22), e[1] + f.h.n[1] * f.s * (f.v + f.h.th / 2 + 0.22), Math.max(f.h.z + 0.06, Math.min(f.h.z + f.h.h - 0.06, zz))], M = [e[0] + f.h.n[0] * f.s * Math.max(0, f.v - f.h.th / 2 - 0.05), e[1] + f.h.n[1] * f.s * Math.max(0, f.v - f.h.th / 2 - 0.05), D[2]]; if(a){ V.unshift(M); V.unshift(D); } else { V.push(M); V.push(D); } });
      if(q.it && !a0(q.it)){ const it = q.it, ip = it.p || {}, an = (Number(it.a) || 0) * Math.PI / 180, dp = (Number(ip.d) || 1000) / 1000, rh = H(it) + (Number(ip.u) || 42) * 0.0445 + 0.2, lx = -dp * 0.24 + (pwr ? -0.03 : 0.03), ly = (q.k ? 1 : -1) * 0.07, ex = X(it.x) + lx * Math.cos(an) - ly * Math.sin(an), ey = Y(it.y) + lx * Math.sin(an) + ly * Math.cos(an), e = V[V.length - 1]; if(rh < z){ V.push([ex, ey, zz + 0.004]); V.push([ex, ey, rh - 0.01]); } }
      K.tube(g, V.filter((a, j) => !j || Math.hypot(a[0] - V[j - 1][0], a[1] - V[j - 1][1], a[2] - V[j - 1][2]) > 0.012), q.r, K.F(q.c, "plastic", "", pwr ? "Power cables" : "Data cables"), {bend:0.07, seg:fine ? 6 : 4});
    }
  });
  function a0(it){ const rt = typeof dwEnType === "function" ? dwEnType(it) : "floor"; return rt === "wall"; }
  if(g.children.length) root.add(g);
}
{ const f0 = dw3MepTrays; dw3MepTrays = window.dw3MepTrays = function(root, X, Y, mat){ const r = f0(root, X, Y, mat); if(typeof THREE !== "undefined" && _dw3 && _dw3.d) [dw3Contain, dw3DcCables].forEach(f => { try{ f(root, X, Y, mat); }catch(e){ console.warn("3d data centre", e); } }); return r; }; }

Object.assign(window, {dwRfTransit, dw3Contain, dw3DcCables});

window._dwNetReady = _dwNetReady;
// The mark that every drawing file has arrived (01-core waits for it): it stands in the last one
function _dwNetReady(){ return true; }
