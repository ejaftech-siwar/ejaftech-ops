// Girêk — ELV Drawings (v348) · realistic 3D, part 2: stairs, lifts, sanitary ware, furniture, doors and windows
// ═══════════════════════════════════════════════════════════════════════════
//  Up to v347 the fixtures of a plan were plain blocks in 3D: a chair was two
//  boxes, a stair a pile of them. Here each one is built as it is made: a
//  stair has treads with nosings on a sloped slab and railings, a WC its bowl,
//  seat and cistern, a door its frame, hinges, closer and lever handle.
//  Sizes come from the drawing (width, depth, steps, rise), so nothing here
//  changes a quantity: the BOQ still counts the same objects.
//  Local axes: the front of a fixture is −y, its back +y, z up, in metres.
// ═══════════════════════════════════════════════════════════════════════════
const _dwRf = {};
// A handrail with posts and bars: P = [[x,y,z]…] the line at floor level
_dwRf.rail = function(K, g, P, o){
  o = o || {}; const h = o.h || 0.95, up = P.map(p => [p[0], p[1], p[2] + h]), mt = o.m || "steel";
  K.tube(g, up, 0.021, mt, {bend:0.08});
  const L = []; let tot = 0; for(let i = 0; i + 1 < P.length; i++){ const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]); L.push(l); tot += l; }
  const at = s => { let i = 0; while(i < L.length - 1 && s > L[i]){ s -= L[i]; i++; } const t = L[i] ? Math.min(1, s / L[i]) : 0; return [0, 1, 2].map(k => P[i][k] + (P[i + 1][k] - P[i][k]) * t); };
  const n = Math.max(1, Math.round(tot / (o.post || 1.0)));
  for(let i = 0; i <= n; i++){ const p = at(Math.min(tot - 0.012, Math.max(0.012, tot * i / n))); K.cyl(g, p[0], p[1], p[2], 0.016, h - 0.01, mt, "z"); K.cyl(g, p[0], p[1], p[2], 0.036, 0.008, mt, "z"); }
  if(o.glass){ for(let i = 0; i + 1 < P.length; i++){ const a = P[i], b = P[i + 1], l = L[i], an = Math.atan2(b[1] - a[1], b[0] - a[0]); if(l < 0.2) continue; const q = new THREE.Group(); q.position.set(a[0], a[1], a[2]); q.rotation.z = an; g.add(q); const dz = b[2] - a[2], hx = Math.hypot(b[0] - a[0], b[1] - a[1]);
      K.ext(q, 0, 0, 0, [0.03, 0.09, hx - 0.03, 0.09 + dz, hx - 0.03, h - 0.09 + dz, 0.03, h - 0.09], -0.005, 0.005, K.gl("#CFE4EC", 0.3), {ax:"y"}); } }
  else { const nb = K.det() > 1 ? (o.bars || 3) : 2; for(let k = 1; k <= nb; k++) K.tube(g, P.map(p => [p[0], p[1], p[2] + h * k / (nb + 1) + 0.03]), 0.0075, mt, {bend:0.05, seg:6}); }
};
// A flight of n steps from (x, y0) up along +y (dir 1) or −y, width fw
_dwRf.flight = function(K, g, x, y0, dir, fw, run, n, z0, rise){
  const t = run / n, r = rise / n, sl = r / t, wst = 0.15, Y = v => y0 + dir * v;
  // the sloped concrete slab with its step profile, seen from the side
  const p = [0, z0]; for(let i = 0; i < n; i++) p.push(i * t, z0 + (i + 1) * r - 0.03, (i + 1) * t, z0 + (i + 1) * r - 0.03);
  p.push(run, z0 + rise - wst - 0.03 - r * 0.2); const foot = Math.min(run * 0.5, (wst + 0.03) / sl); p.push(foot, z0);
  const q = []; for(let i = 0; i < p.length; i += 2) q.push(Y(p[i]), p[i + 1]);
  K.ext(g, x, 0, 0, q, -fw / 2 + 0.012, fw / 2 - 0.012, "conc", {ax:"x"});
  // stone treads with a rounded nosing and an anti-slip strip, and their risers
  for(let i = 0; i < n; i++){
    const z = z0 + (i + 1) * r, y = Y((i + 0.5) * t - 0.012);
    K.box(g, x, y, z - 0.03, fw, t + 0.024, 0.03, "terr", {r:0.009});
    if(K.det() > 1){ K.box(g, x, Y(i * t + 0.022), z - 0.0005, fw - 0.1, 0.03, 0.0025, "rub"); }
    K.box(g, x, Y(i * t + 0.006), z - r, fw - 0.02, 0.012, r - 0.03, "lamg", {r:0.001});
  }
};
_dwRf.stair = function(K, g, w, dp, p, H){
  const n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) : dp / 0.28)), hd = dp / 2, i = 0.045;
  _dwRf.flight(K, g, 0, -hd, 1, w, dp, n, 0, H);
  const r = H / n; [-1, 1].forEach(s => { if(w < 0.7 && s > 0) return; _dwRf.rail(K, g, [[s * (w / 2 - i), -hd + 0.06, r], [s * (w / 2 - i), hd - 0.02, H]], {}); });
};
_dwRf.stairU = function(K, g, w, dp, p, H){
  const fw = Math.max(0.6, (w - 0.1) / 2), ld = Math.min(fw, dp * 0.45), run = dp - ld, n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) / 2 : run / 0.28)), mid = H / 2, hw = w / 2, hd = dp / 2, r = mid / n, i = 0.045;
  _dwRf.flight(K, g, -hw + fw / 2, -hd, 1, fw, run, n, 0, mid);
  _dwRf.flight(K, g, hw - fw / 2, hd - ld, -1, fw, run, n, mid, mid);
  K.box(g, 0, hd - ld / 2, mid - 0.2, w, ld, 0.17, "conc", {r:0.004}); K.box(g, 0, hd - ld / 2 - 0.006, mid - 0.03, w, ld + 0.012, 0.03, "terr", {r:0.009});
  const a = -hw + fw - i, b = hw - fw + i, yl = hd - ld + 0.07;
  _dwRf.rail(K, g, [[a, -hd + 0.06, r], [a, hd - ld, mid], [a, yl, mid], [b, yl, mid], [b, hd - ld, mid + r], [b, -hd + 0.02, H]], {});
  _dwRf.rail(K, g, [[-hw + i, -hd + 0.06, r], [-hw + i, hd - ld, mid], [-hw + i, hd - i, mid], [hw - i, hd - i, mid], [hw - i, hd - ld, mid + r], [hw - i, -hd + 0.02, H]], {bars:2});
};
_dwRf.lift = function(K, g, w, dp, p, H){
  // a shaft of light panels, its stainless landing doors and frame, the call panel and the floor display; a car behind open sides
  const hw = w / 2, hd = dp / 2, dw = Math.min(1.1, w * 0.52), dh = 2.1, t = 0.08, wall = K.F("#D9DCDE", "plaster", "", "Lift shaft"), y = -hd + t / 2;
  K.box(g, 0, hd - t / 2, 0, w, t, H, wall); K.box(g, -hw + t / 2, 0, 0, t, dp - 2 * t, H, wall); K.box(g, hw - t / 2, 0, 0, t, dp - 2 * t, H, wall);
  const s = (w - dw) / 2 - 0.0; K.box(g, -hw + s / 2, y, 0, s, t, H, wall); K.box(g, hw - s / 2, y, 0, s, t, H, wall); K.box(g, 0, y, dh, dw, t, H - dh, wall);
  const f = -hd - 0.012; [-1, 1].forEach(k => K.box(g, k * (dw / 2 + 0.04), f, 0, 0.1, 0.045, dh + 0.1, "steel", {r:0.004})); K.box(g, 0, f, dh, dw + 0.18, 0.045, 0.1, "steel", {r:0.004});
  [-1, 1].forEach(k => K.box(g, k * dw / 4, -hd + 0.03, 0.01, dw / 2 - 0.004, 0.025, dh - 0.01, K.F("#CDD2D6", "steel", "brush", "Stainless steel"), {r:0.003}));
  K.box(g, 0, -hd + 0.01, 0, dw, 0.09, 0.012, "alu");
  const px = dw / 2 + 0.2; if(px + 0.06 < hw){ K.slab(g, px, -hd - 0.012, 0.95, 0.09, 0.02, 0.24, 0.008, "steel"); [1.03, 1.11].forEach(z => K.cyl(g, px, -hd - 0.026, z, 0.017, 0.008, "glow", "y")); }
  K.box(g, 0, -hd - 0.02, dh + 0.17, 0.26, 0.03, 0.1, "blk"); K.box(g, 0, -hd - 0.037, dh + 0.195, 0.1, 0.004, 0.05, "#E8542E", {glow:1});
  // the car: floor, walls, handrail, mirror, ceiling light (seen when the model is cut)
  const cw = w - 0.36, cd = dp - 0.36, ci = -0.0; K.box(g, 0, ci, 0.02, cw, cd, 0.05, "walnut"); K.box(g, 0, ci + cd / 2 - 0.02, 0.07, cw, 0.03, 2.25, "steel"); [-1, 1].forEach(k => K.box(g, k * (cw / 2 - 0.02), ci, 0.07, 0.03, cd, 2.25, "steel"));
  K.box(g, 0, ci + cd / 2 - 0.04, 1.0, cw * 0.8, 0.008, 1.1, "mir"); K.tube(g, [[-cw * 0.4, ci + cd / 2 - 0.09, 0.9], [cw * 0.4, ci + cd / 2 - 0.09, 0.9]], 0.018, "chrome"); K.box(g, 0, ci, 2.3, cw, cd, 0.06, "lam"); K.box(g, 0, ci, 2.29, cw * 0.7, cd * 0.7, 0.012, "glow");
};
_dwRf.ramp = function(K, g, w, dp, p){
  const r = Math.max(0.03, Number(p.rise) > 0 ? Number(p.rise) : 0.5), hw = w / 2, hd = dp / 2;
  K.ext(g, 0, 0, 0, [-hd, 0, hd, 0, hd, r], -hw, hw, "conc", {ax:"x"});
  // edge upstands, and grip strips across the slope
  [-1, 1].forEach(s => K.ext(g, s * (hw - 0.05), 0, 0, [-hd, 0, hd, 0, hd, r + 0.1, -hd, 0.1], -0.05, 0.05, "lamg", {ax:"x"}));
  const n = Math.max(2, Math.floor(dp / 0.45)), a = Math.atan2(r, dp); for(let i = 1; i < n; i++){ const y = -hd + dp * i / n, m = K.box(g, 0, y, 0, w - 0.24, 0.05, 0.004, "rub"); if(m){ m.position.z = r * i / n + 0.002; m.rotation.x = a; m.userData.bx = null; } }
  if(r > 0.18) [-1, 1].forEach(s => _dwRf.rail(K, g, [[s * (hw - 0.05), -hd + 0.05, 0.1], [s * (hw - 0.05), hd - 0.05, r + 0.1]], {h:0.85, bars:1, post:1.3}));
};
// what runs up a service shaft: pipes with flanges, a duct and a cable ladder
_dwRf.shaft = function(K, g, w, dp, p, H, open){
  const hw = w / 2, hd = dp / 2, fl = K.F("#59616B", "matt", "", "Shaft"); if(!open){ const m = K.put(g, new THREE.PlaneGeometry(w, dp), fl, null, 0, 0, 0.008); m.geometry.type = "ShapeGeometry"; }
  const e = 0.03; [[0, -hd + e / 2, w, e], [0, hd - e / 2, w, e], [-hw + e / 2, 0, e, dp], [hw - e / 2, 0, e, dp]].forEach(([x, y, a, b]) => K.box(g, x, y, 0, a, b, 0.05, "galv"));
  if(w < 0.35 || dp < 0.3 || p.bare) return; const lay = w >= dp, L = Math.max(w, dp) - 0.16, D = Math.min(w, dp) - 0.14, G = new THREE.Group(); if(!lay) G.rotation.z = Math.PI / 2; g.add(G);
  const cols = ["#2F6DB5", "#2F6DB5", "#C0392B", "#4B8B3B"], r0 = Math.min(0.055, D * 0.2), np = Math.max(1, Math.min(4, Math.floor(L * 0.45 / (r0 * 3.2)))); for(let i = 0; i < np; i++){ const x = -L / 2 + r0 + i * r0 * 3.1; K.cyl(G, x, D / 2 - r0 - 0.01, 0, r0, H, K.F(cols[i], "paint", "", "Pipes"), "z"); for(let z = 0.9; z < H; z += 1.4) K.cyl(G, x, D / 2 - r0 - 0.01, z, r0 * 1.45, 0.03, "galv", "z"); }
  const dx = Math.min(0.4, L * 0.3), x0 = L / 2 - dx / 2; K.box(G, x0, 0, 0, dx, Math.min(D, 0.3), H, "galv"); for(let z = 0.6; z < H; z += 1.2) K.box(G, x0, 0, z, dx + 0.05, Math.min(D, 0.3) + 0.05, 0.03, "galv");
  const lx = L * 0.08, lw = Math.min(0.3, L * 0.22); [-1, 1].forEach(s => K.box(G, lx + s * lw / 2, D / 2 - 0.03, 0, 0.02, 0.05, H, "galv")); for(let z = 0.2; z < H; z += 0.3) K.box(G, lx, D / 2 - 0.03, z, lw, 0.02, 0.02, "galv"); for(let i = 0; i < 4; i++) K.cyl(G, lx - lw * 0.32 + i * lw * 0.21, D / 2 - 0.055, 0, 0.012, H, i % 2 ? "blk" : "#2B6CB0", "z");
};
_dwRf.well = function(K, g, w, dp, p, H, open){ if(!open){ const m = K.put(g, new THREE.PlaneGeometry(w, dp), K.F("#D8DAD6", "stone", "gravel", "Gravel"), null, 0, 0, 0.008); m.geometry.type = "ShapeGeometry"; } _dwRf.edge(K, g, w, dp); };
_dwRf.void = function(K, g, w, dp, p, H, open){ if(!open){ const m = K.put(g, new THREE.PlaneGeometry(w, dp), K.F("#4C5561", "matt", "", "Opening"), null, 0, 0, 0.008); m.geometry.type = "ShapeGeometry"; } _dwRf.edge(K, g, w, dp); };
_dwRf.edge = function(K, g, w, dp){ const e = 0.06; [[0, -dp / 2 + e / 2, w, e], [0, dp / 2 - e / 2, w, e], [-w / 2 + e / 2, 0, e, dp - 2 * e], [w / 2 - e / 2, 0, e, dp - 2 * e]].forEach(([x, y, a, b]) => K.box(g, x, y, 0, a, b, 0.035, "steel")); };
_dwRf.balcony = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; K.box(g, 0, 0, -0.18, w, dp, 0.165, "conc", {r:0.01}); K.box(g, 0, 0, -0.015, w - 0.02, dp - 0.02, 0.015, K.F("#DAD5CB", "floor", "tile30", "Balcony tiles")); K.box(g, 0, -hd + 0.01, -0.2, w, 0.03, 0.06, "lamg");
  _dwRf.rail(K, g, [[-hw + 0.04, hd - 0.02, 0], [-hw + 0.04, -hd + 0.04, 0], [hw - 0.04, -hd + 0.04, 0], [hw - 0.04, hd - 0.02, 0]], {h:1.08, glass:1, post:1.1});
};
// ── Sanitary ware ───────────────────────────────────────────────────────────
_dwRf.wc = function(K, g, w, dp){
  const hd = dp / 2, a = Math.min(0.19, w * 0.46), yB = hd - 0.17, len = dp - 0.17, cy = yB - len * 0.5, b = len * 0.5, egg = (z, s, k, y) => _rlSe(0, y != null ? y : cy, z, a * s, b * k, 2.35, 28);
  K.loft(g, 0, 0, 0, "wcb" + w + "," + dp, () => [egg(0, 0.62, 0.62, cy + b * 0.2), egg(0.03, 0.6, 0.6, cy + b * 0.2), egg(0.16, 0.6, 0.64, cy + b * 0.14), egg(0.27, 0.78, 0.82, cy + b * 0.06), egg(0.35, 0.95, 0.97), egg(0.385, 0.97, 0.99), egg(0.395, 0.95, 0.97), egg(0.395, 0.74, 0.78), egg(0.35, 0.68, 0.7), egg(0.26, 0.46, 0.5, cy - b * 0.02), egg(0.2, 0.24, 0.28, cy)], "cer", {crease:1.0});
  K.loft(g, 0, 0, 0, "wcs" + w + "," + dp, () => [egg(0.395, 0.99, 1.0), egg(0.41, 1.0, 1.01), egg(0.416, 0.98, 0.99), egg(0.416, 0.7, 0.72), egg(0.395, 0.68, 0.7)], "lam", {crease:1.0, c0:false, c1:false});
  // the lid stands against the cistern
  const lid = new THREE.Group(); lid.position.set(0, yB + 0.004, 0.42); lid.rotation.x = -1.42; g.add(lid); K.loft(lid, 0, 0, 0, "wcl" + w + "," + dp, () => [_rlSe(0, -b, 0, a * 0.96, b * 0.97, 2.35, 28), _rlSe(0, -b, 0.012, a * 0.98, b * 0.99, 2.35, 28), _rlSe(0, -b, 0.018, a * 0.94, b * 0.95, 2.35, 28)], "lam", {crease:0.9});
  K.slab(g, 0, hd - 0.085, 0.4, Math.min(0.38, w * 0.95), 0.165, 0.36, 0.03, "cer", {b:0.012}); K.slab(g, 0, hd - 0.085, 0.76, Math.min(0.4, w), 0.18, 0.032, 0.035, "cer", {b:0.009}); K.cyl(g, 0, hd - 0.085, 0.79, 0.024, 0.008, "chrome", "z"); K.box(g, 0, hd - 0.1, 0.02, a * 0.9, 0.16, 0.37, "cer", {r:0.03});
};
_dwRf.tap = function(K, g, x, y, z, s, reach, h){ // spout forward along −y·s
  h = h || 0.13; K.cyl(g, x, y, z, 0.024, 0.012, "chrome", "z"); K.tube(g, [[x, y, z], [x, y, z + h], [x, y - s * reach, z + h], [x, y - s * reach, z + h - 0.035]], 0.0125, "chrome", {bend:0.05, seg:10}); K.tube(g, [[x, y, z + h * 0.55], [x + 0.02, y, z + h * 0.6], [x + 0.075, y, z + h * 0.72]], 0.007, "chrome", {seg:8});
};
_dwRf.basin = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2, q = (z, s, y, n) => _rlSe(0, y || 0, z, hw * s, hd * s, n || 4, 28);
  K.loft(g, 0, 0, 0, "bas" + w + "," + dp, () => [q(0.66, 0.4, hd * 0.35), q(0.7, 0.62, hd * 0.2), q(0.78, 0.94, 0.0), q(0.845, 1, 0, 5), q(0.85, 0.985, 0, 5), q(0.85, 0.82, -hd * 0.1, 3), q(0.82, 0.76, -hd * 0.1, 3), q(0.74, 0.5, -hd * 0.06, 2.4), q(0.725, 0.1, -hd * 0.04, 2)], "cer", {crease:1.0});
  K.cyl(g, 0, -hd * 0.04, 0.724, 0.022, 0.006, "chrome", "z"); _dwRf.tap(K, g, 0, hd - 0.06, 0.85, 1, Math.min(0.13, dp * 0.3));
  K.loft(g, 0, 0, 0, "basp" + dp, () => [_rlSe(0, hd * 0.42, 0, 0.1, 0.09, 3, 24), _rlSe(0, hd * 0.42, 0.05, 0.085, 0.078, 3, 24), _rlSe(0, hd * 0.42, 0.4, 0.075, 0.07, 3, 24), _rlSe(0, hd * 0.38, 0.7, 0.11, 0.1, 3, 24)], "cer", {crease:1});
};
_dwRf.urinal = function(K, g, w, dp){
  const hd = dp / 2, hw = Math.min(0.19, w * 0.48), seg = 28, R = (z, s, d) => _rlSe(0, hd - d / 2, z, hw * s, d / 2, 3, seg);
  K.loft(g, 0, 0, 0, "ur" + w + "," + dp, () => [R(0.5, 0.42, dp * 0.42), R(0.56, 0.72, dp * 0.78), R(0.64, 0.94, dp), R(0.72, 0.97, dp * 0.9), R(0.86, 0.9, dp * 0.62), R(1.02, 0.84, dp * 0.5), R(1.13, 0.76, dp * 0.46), R(1.16, 0.6, dp * 0.4)], "cer", {crease:1.0});
  K.loft(g, 0, 0, 0, "uri" + w + "," + dp, () => { const f = (z, s, y) => _rlSe(0, y, z, hw * s, 0.012, 3, seg); return [f(0.66, 0.5, -hd + dp * 0.06), f(0.72, 0.72, -hd + dp * 0.12), f(0.86, 0.74, hd - dp * 0.6), f(1.02, 0.62, hd - dp * 0.49), f(1.08, 0.4, hd - dp * 0.46)]; }, K.F("#DADEDF", "ceramic", "", "Ceramic inside"), {crease:1.0});
  K.tube(g, [[0, hd - 0.04, 1.14], [0, hd - 0.04, 1.32]], 0.012, "chrome"); K.box(g, 0, hd - 0.05, 1.3, 0.07, 0.07, 0.1, "chrome", {r:0.012}); K.tube(g, [[0, hd - 0.1, 0.52], [0, hd - 0.1, 0.42], [0, hd, 0.42]], 0.018, "chrome", {bend:0.04});
};
_dwRf.shower = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2, r = 0.05; K.ext(g, 0, 0, 0, _rlRect(w, dp, r, 4), 0, 0.045, "cer", {b:0.006}); K.ext(g, 0, 0, 0.0452, _rlRect(w - 0.1, dp - 0.1, r, 4), 0, 0.001, K.F("#E4E8EA", "ceramic", "", "Tray"), {b:0}); K.cyl(g, 0, hd - 0.18, 0.046, 0.045, 0.004, "chrome", "z");
  // glass on the open sides, the column with its head and mixer at the back
  K.box(g, -hw + 0.02, 0, 0.05, 0.008, dp - 0.04, 1.9, K.gl("#CFE4EC", 0.26)); K.box(g, -hw + 0.02, 0, 1.95, 0.022, dp - 0.03, 0.022, "chrome"); K.box(g, -hw + 0.02, -hd + 0.02, 0.05, 0.022, 0.022, 1.92, "chrome");
  const y = hd - 0.05; K.tube(g, [[0, y, 1.0], [0, y, 2.12], [0, y - Math.min(0.32, dp * 0.36), 2.12]], 0.011, "chrome", {bend:0.09}); K.lathe(g, 0, y - Math.min(0.32, dp * 0.36), 2.085, [[0, 0], [0.105, 0], [0.11, 0.006], [0.09, 0.013], [0.018, 0.02], [0.015, 0.04], [0, 0.04]], "chrome");
  K.box(g, 0, y, 1.02, 0.26, 0.05, 0.05, "chrome", {r:0.018}); [-1, 1].forEach(s => K.cyl(g, s * 0.145, y, 1.045, 0.024, 0.035, "chrome", "x")); K.tube(g, [[0.05, y - 0.03, 1.02], [0.1, y - 0.06, 0.72], [0.14, y - 0.04, 1.1], [0.13, y - 0.03, 1.5]], 0.006, "steel", {bend:0.15, seg:6}); K.rod(g, [0.13, y - 0.03, 1.5], [0, -0.5, 0.86], 0.16, 0.014, "chrome");
};
_dwRf.bath = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2, q = (z, a, b, n) => _rlSe(0, 0, z, a, b, n || 7, 36);
  K.loft(g, 0, 0, 0, "bath" + w + "," + dp, () => [q(0, hw - 0.05, hd - 0.05), q(0.05, hw - 0.04, hd - 0.04), q(0.5, hw - 0.015, hd - 0.015), q(0.53, hw, hd), q(0.55, hw, hd), q(0.556, hw - 0.012, hd - 0.012), q(0.556, hw - 0.075, hd - 0.075, 5), q(0.54, hw - 0.09, hd - 0.09, 5), q(0.3, hw - 0.14, hd - 0.115, 4.5), q(0.17, hw - 0.2, hd - 0.15, 4), q(0.14, hw - 0.3, hd - 0.2, 3.5)], "cer", {crease:0.95});
  const e = new THREE.Group(); e.rotation.z = Math.PI; g.add(e);      // v370: the taps and the drain at the end where the plan draws them (they were at the other one)
  K.cyl(e, hw - 0.34, 0, 0.139, 0.028, 0.005, "chrome", "z"); K.cyl(e, hw - 0.125, 0, 0.42, 0.03, 0.012, "chrome", "x"); K.tube(e, [[hw - 0.045, -0.06, 0.556], [hw - 0.045, -0.06, 0.62], [hw - 0.045, 0.06, 0.62], [hw - 0.045, 0.06, 0.556]], 0.016, "chrome", {bend:0.02}); K.tube(e, [[hw - 0.045, 0, 0.62], [hw - 0.045, 0, 0.66], [hw - 0.17, 0, 0.66], [hw - 0.17, 0, 0.62]], 0.013, "chrome", {bend:0.03});
};
// a run of cupboards: doors with handles, a recessed plinth
_dwRf.unit = function(K, g, w, dp, z0, z1, o){
  o = o || {}; const hw = w / 2, hd = dp / 2, pl = z0 === 0 ? (o.pl != null ? o.pl : 0.09) : 0, body = o.body || "lam", door = o.door || body, t = 0.02;
  if(pl) K.box(g, 0, 0.03, 0, w - 0.02, dp - 0.08, pl, "anth", {r:0.002}); K.box(g, 0, t / 2, z0 + pl, w, dp - t, z1 - z0 - pl, body, {r:0.003});
  const n = Math.max(1, Math.round(w / (o.dw || 0.5))), dwd = w / n, dr = o.drw ? 0.16 : 0, zt = z1 - 0.004, zb = z0 + pl + 0.004;
  for(let i = 0; i < n; i++){ const x = -hw + dwd * (i + 0.5); if(dr){ K.box(g, x, -hd + t / 2 - 0.002, zt - dr + 0.004, dwd - 0.005, t, dr - 0.004, door, {r:0.0025}); K.box(g, x, -hd - 0.012, zt - dr / 2 - 0.004, Math.min(0.16, dwd * 0.5), 0.012, 0.012, "alu", {r:0.004}); }
    const zz = dr ? zt - dr - 0.001 : zt; K.box(g, x, -hd + t / 2 - 0.002, zb, dwd - 0.005, t, zz - zb, door, {r:0.0025});
    const s = n === 1 ? 1 : i % 2 ? -1 : 1, hx = x + s * (dwd / 2 - 0.045), hl = Math.min(0.32, (zz - zb) * 0.35), hz = o.tall ? z0 + 0.95 : zz - hl - 0.05; K.tube(g, [[hx, -hd, hz], [hx, -hd - 0.032, hz], [hx, -hd - 0.032, hz + hl], [hx, -hd, hz + hl]], 0.0055, "alu", {bend:0.012, seg:8}); }
};
_dwRf.sink = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; _dwRf.unit(K, g, w, dp - 0.02, 0, 0.86, {drw:0});
  const bw = Math.min(0.5, w * 0.5), bd = Math.min(0.4, dp * 0.68), bx = w > 0.75 ? -hw + bw / 2 + 0.06 : 0, o = _rlRect(w, dp, 0.004, 1), hl = _rlRect(bw, bd, 0.05, 4, bx, -0.01);
  K.ext(g, 0, 0, 0.86, o, 0, 0.038, "top", {holes:[hl], b:0}); const S = K.F("#C9CED2", "steel", "", "Stainless steel");
  K.loft(g, bx, -0.01, 0, "snk" + bw + "," + bd, () => [_rlSe(0, 0, 0.902, bw / 2 + 0.012, bd / 2 + 0.012, 8, 32), _rlSe(0, 0, 0.904, bw / 2, bd / 2, 8, 32), _rlSe(0, 0, 0.88, bw / 2 - 0.012, bd / 2 - 0.012, 7, 32), _rlSe(0, 0, 0.74, bw / 2 - 0.03, bd / 2 - 0.03, 6, 32), _rlSe(0, 0, 0.72, bw / 2 - 0.06, bd / 2 - 0.06, 4, 32)], S, {c0:false, crease:0.9, inv:true});
  K.cyl(g, bx, -0.01, 0.721, 0.035, 0.005, "chrome", "z"); if(w > 0.75){ const dx0 = bx + bw / 2 + 0.05, dl = hw - 0.05 - dx0; if(dl > 0.12){ K.slab(g, dx0 + dl / 2, -0.01, 0.898, dl, bd, 0.004, 0.02, S); for(let i = 0; i < 6; i++) K.box(g, dx0 + dl / 2, -0.01 - bd / 2 + bd * (i + 0.5) / 6, 0.902, dl - 0.05, 0.008, 0.003, S); } }
  _dwRf.tap(K, g, bx, hd - 0.06, 0.898, 1, Math.min(0.2, dp * 0.36), 0.28);
};
// ── Furniture ───────────────────────────────────────────────────────────────
_dwRf.leg = function(K, g, x, y, h, m){ K.cyl(g, x, y, 0, 0.016, 0.012, "blk", "z"); K.box(g, x, y, 0.01, 0.045, 0.045, h - 0.01, m || "alu", {r:0.006}); };
_dwRf.desk = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; K.slab(g, 0, 0, 0.725, w, dp, 0.026, 0.02, "oak", {b:0.004});
  // side frames, back beam, modesty panel, drawers on one side
  [-1, 1].forEach(s => { const x = s * (hw - 0.05); K.box(g, x, 0, 0, 0.05, dp - 0.08, 0.025, "alu", {r:0.006}); K.box(g, x, hd * 0.25, 0.02, 0.05, 0.09, 0.69, "alu", {r:0.008}); K.box(g, x, 0, 0.7, 0.05, dp - 0.1, 0.025, "alu", {r:0.005}); });
  K.box(g, 0, hd * 0.25, 0.66, w - 0.14, 0.05, 0.05, "alu", {r:0.005}); K.box(g, 0, hd * 0.25 + 0.04, 0.3, w - 0.2, 0.016, 0.37, "lam", {r:0.002});
  if(w >= 1.1){ const x = hw - 0.31, d2 = Math.min(0.56, dp - 0.1); K.box(g, x, 0, 0.05, 0.4, d2, 0.56, "lam", {r:0.004}); [0.06, 0.25, 0.43].forEach((z, i) => { K.box(g, x, -d2 / 2 - 0.008, z, 0.39, 0.016, i === 2 ? 0.17 : 0.18, "lam", {r:0.002}); K.box(g, x, -d2 / 2 - 0.024, z + 0.12, 0.13, 0.012, 0.012, "alu", {r:0.004}); }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(g, x + a * 0.16, b * (d2 / 2 - 0.05), 0.026, 0.026, 0.018, "blk", "x")); }
  K.cyl(g, -hw * 0.55, hd - 0.09, 0.75, 0.032, 0.003, "blk", "z");
};
// a swivel chair: five-star base on castors, gas lift, foam seat, curved mesh back, arms
_dwRf.swivel = function(K, g, w, dp, o){
  o = o || {}; const s = Math.min(w, dp) / 0.62, sw = Math.min(0.5, w * 0.92), sd = Math.min(0.48, dp * 0.86), sh = 0.45, fr = o.fr || "blk", cl = o.c || "fab", D = K.det() > 1, R = Math.min(0.31, Math.min(w, dp) * 0.52), y0 = -0.02;
  for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), q = Math.sin(a); K.tube(g, [[c * 0.03, y0 + q * 0.03, 0.105], [c * R * 0.6, y0 + q * R * 0.6, 0.085], [c * R, y0 + q * R, 0.062]], 0.018, o.base || "alu", {seg:D ? 8 : 5}); if(D){ const w2 = K.cyl(g, c * R, y0 + q * R, 0.028, 0.028, 0.034, "blk", "y"); if(w2) w2.rotation.z = a; } else K.box(g, c * R, y0 + q * R, 0, 0.04, 0.04, 0.05, "blk"); }
  K.lathe(g, 0, y0, 0.07, [[0, 0], [0.036, 0], [0.036, 0.06], [0.026, 0.065], [0.026, 0.2], [0.015, 0.203], [0.015, sh - 0.14], [0, sh - 0.14]], "blk", {seg:D ? 16 : 10}); K.box(g, 0, y0, sh - 0.075, 0.2, 0.22, 0.03, "blk", {r:0.008});
  K.cush(g, 0, y0, sh - 0.045, sw, sd, 0.085, cl, {n:5, soft:0.9});
  // the back, curved round the sitter
  const bw = sw * 0.46, bh = o.lo ? 0.4 : 0.52, zb = sh + 0.13, yb = sd / 2 - 0.02, seg = D ? 10 : 6, th = o.pad ? 0.05 : 0.022;
  K.loft(g, 0, y0, 0, "swb" + [bw, bh, yb, th, seg].join(), () => { const lv = D ? 7 : 4, rg = []; for(let k = 0; k <= lv; k++){ const t = k / lv, z = zb + bh * t, ww = bw * (0.86 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (t > 0.92 ? 0.9 : 1), yy = yb + 0.1 * t * t + 0.02 * Math.sin(t * Math.PI) * -1, r = []; for(let i = 0; i <= seg; i++){ const u = i / seg * 2 - 1; r.push([u * ww, yy - 0.055 * u * u + 0.0, z]); } for(let i = seg; i >= 0; i--){ const u = i / seg * 2 - 1; r.push([u * ww, yy - 0.055 * u * u + th, z]); } rg.push(r); } return rg; }, o.mesh ? K.F("#30353B", "fabric", "mesh", "Mesh back") : cl, {crease:1.0});
  K.tube(g, [[0, y0 + 0.08, sh - 0.06], [0, y0 + yb + 0.07, sh - 0.05], [0, y0 + yb + 0.075, sh + 0.12], [0, y0 + yb + 0.1, zb + bh * 0.55]], 0.018, fr, {bend:0.06, seg:8, ry:0.028});
  if(o.arm !== false) [-1, 1].forEach(k => { const x = k * (sw / 2 + 0.012); K.tube(g, [[k * sw * 0.3, y0 + 0.02, sh - 0.06], [x, y0 + 0.02, sh - 0.055], [x, y0 + 0.02, sh + 0.2]], 0.012, fr, {bend:0.03, seg:7}); K.slab(g, x, y0 - 0.0, sh + 0.195, 0.055, 0.24, 0.024, 0.024, "blk", {b:0.007}); });
};
_dwRf.chair = function(K, g, w, dp){ _dwRf.swivel(K, g, w, dp, {mesh:1}); };
_dwRf.table = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; K.slab(g, 0, 0, 0.72, w, dp, 0.03, 0.03, "oak", {b:0.008}); [-1, 1].forEach(s => { K.box(g, 0, s * (hd - 0.07), 0.64, w - 0.18, 0.02, 0.08, "beech", {r:0.003}); K.box(g, s * (hw - 0.07), 0, 0.64, 0.02, dp - 0.18, 0.08, "beech", {r:0.003}); });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.loft(g, a * (hw - 0.07), b * (hd - 0.07), 0, "tleg", () => [_rlSe(0, 0, 0, 0.018, 0.018, 5, 12), _rlSe(0, 0, 0.62, 0.03, 0.03, 5, 12), _rlSe(0, 0, 0.72, 0.03, 0.03, 5, 12)], "beech", {crease:0.6}));
};
_dwRf.rtable = function(K, g, w, dp){
  const r = w / 2, e = dp / w; const q = new THREE.Group(); q.scale.y = e; g.add(q); const s = K.det() > 1 ? 48 : 28;
  K.lathe(q, 0, 0, 0.718, [[0, 0], [r - 0.02, 0], [r, 0.014], [r, 0.022], [r - 0.006, 0.03], [0, 0.03]], "oak", {seg:s}); const b = Math.min(0.36, r * 0.62);
  K.lathe(g, 0, 0, 0, [[0, 0], [b, 0], [b, 0.012], [b * 0.7, 0.024], [0.05, 0.04], [0.038, 0.08], [0.034, 0.6], [0.045, 0.66], [b * 0.6, 0.715], [0, 0.718]], "alu", {seg:32});
};
_dwRf.meet = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2, boat = [], n = 14; for(let i = 0; i <= n; i++){ const u = i / n * 2 - 1; boat.push(hw * u * -1, hd * (1 - 0.13 * u * u)); } for(let i = 0; i <= n; i++){ const u = i / n * 2 - 1; boat.push(hw * u, -hd * (1 - 0.13 * u * u)); }
  K.ext(g, 0, 0, 0.71, boat, 0, 0.035, "walnut", {b:0.007});
  [-1, 1].forEach(s => { K.box(g, s * hw * 0.52, 0, 0, 0.09, dp * 0.52, 0.71, "anth", {r:0.01}); K.box(g, s * hw * 0.52, 0, 0, 0.16, dp * 0.6, 0.03, "alu", {r:0.008}); }); K.box(g, 0, 0, 0.5, hw * 0.95, 0.04, 0.16, "anth");
  K.slab(g, 0, 0, 0.745, Math.min(0.5, w * 0.2), 0.12, 0.006, 0.012, "alu"); K.box(g, 0, 0, 0.7505, Math.min(0.46, w * 0.18), 0.08, 0.002, "blk");
  const one = (x, y, a) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.rotation.z = a; g.add(q); _dwRf.swivel(K, q, 0.56, 0.56, {c:"fabd", pad:1, lo:1}); };
  [-hw * 2 / 3, 0, hw * 2 / 3].forEach(x => { one(x, hd + 0.24, 0); one(x, -hd - 0.24, Math.PI); }); one(hw + 0.26, 0, -Math.PI / 2); one(-hw - 0.26, 0, Math.PI / 2);
};
_dwRf.sofa = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2, aw = Math.min(0.17, w * 0.14), iw = w - 2 * aw, n = Math.max(1, Math.round(iw / 0.68)), c = "fab";
  K.slab(g, 0, 0, 0.1, w - 0.02, dp - 0.03, 0.16, 0.03, c, {b:0.015}); K.cush(g, 0, hd - 0.1, 0.14, w - 0.02, 0.19, 0.6, c, {n:7, soft:0.7});
  [-1, 1].forEach(s => { K.cush(g, s * (hw - aw / 2), -0.0, 0.12, aw, dp - 0.01, 0.48, c, {n:7, soft:0.8}); });
  for(let i = 0; i < n; i++){ const x = -iw / 2 + iw / n * (i + 0.5); K.cush(g, x, -0.09, 0.26, iw / n - 0.008, dp - 0.24, 0.17, c, {n:6, soft:0.85}); const q = new THREE.Group(); q.position.set(x, hd - 0.22, 0.41); q.rotation.x = -0.2; g.add(q); K.cush(q, 0, 0, 0, iw / n - 0.02, 0.17, 0.4, c, {n:5, soft:0.95}); }
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(g, a * (hw - 0.07), b * (hd - 0.07), 0, 0.018, 0.105, "walnut", "z"));
};
_dwRf.bed = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; K.box(g, 0, -0.02, 0.1, w, dp - 0.08, 0.2, "oak", {r:0.01}); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * (hw - 0.07), b * (hd - 0.1), 0, 0.06, 0.06, 0.1, "blk"));
  K.box(g, 0, hd - 0.03, 0.05, w + 0.04, 0.055, 0.95, "oak", {r:0.012}); K.cush(g, 0, hd - 0.075, 0.45, w - 0.06, 0.07, 0.48, "fabl", {n:9, soft:0.8});
  K.cush(g, 0, -0.045, 0.28, w - 0.04, dp - 0.13, 0.22, "lin", {n:14, soft:0.45});
  // the cover over the lower two thirds, hanging over the sides, its edge folded back
  const cl = dp * 0.62; K.cush(g, 0, -hd + cl / 2 + 0.005, 0.2, w + 0.03, cl, 0.335, "duv", {n:16, soft:0.16}); K.cush(g, 0, -hd + cl + 0.01, 0.41, w + 0.034, 0.24, 0.14, "lin", {n:10, soft:0.6});
  const np = w > 1.25 ? 2 : 1, pw = Math.min(0.68, (w - 0.1) / np); for(let i = 0; i < np; i++){ const q = new THREE.Group(); q.position.set((i - (np - 1) / 2) * (w / np), hd - 0.33, 0.49); q.rotation.x = 0.16; g.add(q); K.cush(q, 0, 0, 0, pw - 0.04, 0.4, 0.14, "lin", {n:4.5, soft:1}); }
};
_dwRf.cab = function(K, g, w, dp, p, H, open, h){ _dwRf.unit(K, g, w, dp, 0, h || 2, {body:"oak", door:"oak", tall:1, dw:0.55, pl:0.07}); };
_dwRf.counter = function(K, g, w, dp){
  const hw = w / 2, hd = dp / 2; K.box(g, 0, 0.03, 0, w - 0.06, dp - 0.12, 0.08, "anth"); K.box(g, 0, -hd + 0.06, 0.08, w, 0.06, 0.95, "oak", {r:0.004});
  const n = Math.max(2, Math.round(w / 0.6)); for(let i = 0; i < n; i++) K.box(g, -hw + w * (i + 0.5) / n, -hd + 0.022, 0.12, w / n - 0.012, 0.02, 0.86, i % 2 ? "oak" : "lam", {r:0.003});
  K.box(g, 0, -hd + 0.024, 0.085, w - 0.03, 0.012, 0.018, "glow"); [-1, 1].forEach(s => K.box(g, s * (hw - 0.02), 0.03, 0.0, 0.04, dp - 0.08, 1.01, "oak", {r:0.004}));
  K.slab(g, 0, -hd + 0.15, 1.02, w + 0.02, 0.32, 0.032, 0.012, "top", {b:0.005}); K.slab(g, 0, 0.08, 0.72, w - 0.08, dp - 0.2, 0.026, 0.004, "lam");
  if(w > 1.6) [-1, 1].forEach(s => K.box(g, s * (hw - 0.28), hd - 0.28, 0.04, 0.42, 0.44, 0.67, "lam", {r:0.004}));
};

// ── The fixtures of a plan ──────────────────────────────────────────────────
// What stands above the cut height is taken off: blocks and posts are shortened
// and stay closed, the rest is trimmed along the cut.
function _dwRfCut(root, cut){
  const T = THREE, M = new T.Matrix4(), inv = new T.Matrix4(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], L = [];
  root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); root.traverse(o => { if(o.isMesh) L.push(o); });
  L.forEach(o => {
    M.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry; if(!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(M);
    if(b.max.z <= cut + 1e-4) return; if(b.min.z >= cut - 1e-4){ o.parent.remove(o); return; }
    const bx = o.userData && o.userData.bx, e = M.elements;
    if(bx && Math.abs(e[10]) > 0.999){ const h = cut - b.min.z; o.geometry = _rlBox(bx[0], bx[1], h, Math.min(0.004, h * 0.2, bx[0] * 0.2, bx[1] * 0.2)); o.position.z -= (bx[2] - h) / 2; return; }
    const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, out = [], Mi = M.clone().invert();
    for(let i = 0; i < n; i += 3){
      const q = [0, 1, 2].map(k => v[k].fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(M).clone()), up = q.map(p => p.z > cut), c = up.filter(Boolean).length;
      if(c === 3) continue; if(!c){ out.push(...q); continue; }
      const poly = []; for(let k = 0; k < 3; k++){ const a = q[k], d = q[(k + 1) % 3]; if(!up[k]) poly.push(a); if(up[k] !== up[(k + 1) % 3]) poly.push(a.clone().lerp(d, (cut - a.z) / (d.z - a.z))); }
      for(let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
    }
    const pos = []; out.forEach(p => { const q = p.clone().applyMatrix4(Mi); pos.push(q.x, q.y, q.z); });   /* a copy: one corner serves two triangles */ const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g2.computeVertexNormals(); o.geometry = g2;
    const m = o.material.clone(); m.side = T.DoubleSide; m.userData = o.material.userData; m.name = o.material.name; o.material = m;
  });
}
const _dwRfFx0 = _dw3Fx;
_dw3Fx = function(f, root, X, Y, mat, cut){
  if(dw3FxDown(f, _dw3.d)){ if(_dw3.opt && _dw3.opt.noFloor) return; const q = DW_FX[f.k]; f = Object.assign({}, f, {k:"void", w:Number(f.w) > 0 ? f.w : q.w, dp:Number(f.dp) > 0 ? f.dp : q.dp, p:{}}); }      // v370: see 32
  const K0 = DW_FX[f.k], F = _dwRf[f.k]; if(!K0 || !F || !dwRlOk() || _dwRlDet < 1) return _dwRfFx0(f, root, X, Y, mat, cut);
  const T = THREE, K = _dw3MdKit(mat), d = _dw3.d, w = Number(f.w) > 0 ? Number(f.w) : K0.w, dp = Number(f.dp) > 0 ? Number(f.dp) : K0.dp, H = d.bld && typeof dwBldHt === "function" ? dwBldHt(d) : 3, open = !!(_dw3.opt && _dw3.opt.noFloor);
  const grp = new T.Group(); grp.position.set(X(Number(f.x)), Y(Number(f.y)), 0); grp.rotation.z = (Number(f.a) || 0) * Math.PI / 180; if(f.fl) grp.scale.x = -1;
  try{
    // the same fixture again: the same parts, placed again
    const C = K.fxc || (K.fxc = new Map()), k = [f.k, w, dp, JSON.stringify(f.p || {}), H, open, _dwRlDet, isFinite(cut) ? cut : ""].join("|"); let q = C.get(k);
    if(!q){ q = new T.Group(); F(K, q, w, dp, f.p || {}, f.k === "lift" && H !== 3 ? H - 0.3 : f.k === "shaft" && H === 3 ? 2.7 : H, open, K0.h3); if(isFinite(cut)) _dwRfCut(q, cut); C.set(k, q); grp.add(q); } else grp.add(q.clone());
    root.add(grp);
  }catch(e){ console.warn("3d fixture", f.k, e); _dwRfFx0(f, root, X, Y, mat, cut); }
};

// ── Doors and windows ───────────────────────────────────────────────────────
// One opening, in its own axes: x along the wall from the middle of the
// opening, y across it (0 = the middle of the wall), z up. Everything stands in
// the opening the plan drew; a fire door shows the parts its schedule counts.
function dwRfOpen(S, root, X, Y, mat, oi, o, r, u, H, ht, sill, win){
  const T = THREE, K = _dw3MdKit(mat), G = new T.Group(), c = (r.L - r.R) / 2, P = _dwaPt(r, (oi.s0 + oi.s1) / 2, c), W = (oi.s1 - oi.s0) / u, th = Math.max(0.03, (r.L + r.R) / u), hw = W / 2, sg = r.nrm[0] * -r.dir[1] + r.nrm[1] * r.dir[0] >= 0 ? 1 : -1;
  G.position.set(X(P[0]), Y(P[1]), 0); G.rotation.z = Math.atan2(r.dir[1], r.dir[0]); root.add(G);
  const gl = K.gl("#C4DCE6", 0.3), AL = K.F("#A4ABB1", "alu", "", "Aluminium frames"), D = K.det() > 1, cut = isFinite(H) ? H : 99;
  if(win && o.st === "cable"){ if(sill < cut && typeof dwRfTransit === "function") dwRfTransit(K, G, W, Math.min(ht, cut - sill), sill, th); return true; }      // v380: a cable transit (148)
  if(win){
    const top = Math.min(sill + ht, cut); if(sill >= cut) return true;
    const h = top - sill, fd = Math.min(0.075, Math.max(0.045, th * 0.6)), fw = Math.min(0.055, W * 0.12), hh = sill + ht <= cut + 1e-6;
    const fr = (x0, x1, z0, z1, y, d, w2, m, lid) => { K.box(G, x0 + w2 / 2, y, z0, w2, d, z1 - z0, m, {r:0.005}); K.box(G, x1 - w2 / 2, y, z0, w2, d, z1 - z0, m, {r:0.005}); K.box(G, (x0 + x1) / 2, y, z0, x1 - x0 - 2 * w2, d, w2, m, {r:0.005}); if(lid !== false) K.box(G, (x0 + x1) / 2, y, z1 - w2, x1 - x0 - 2 * w2, d, w2, m, {r:0.005}); };
    const pane = (x0, x1, z0, z1, y) => K.box(G, (x0 + x1) / 2, y, z0, x1 - x0, 0.012, z1 - z0, gl);
    fr(-hw, hw, sill, top, 0, fd, fw, AL, hh);
    const i = fw + 0.002, z0 = sill + fw, z1 = hh ? top - fw : top;
    if(o.st === "casement" && W > 0.5){ [-1, 1].forEach(s => { const a = s < 0 ? -hw + i : 0.002, b = s < 0 ? -0.002 : hw - i; fr(a, b, z0, z1, 0, fd * 0.85, 0.05, AL, hh); pane(a + 0.045, b - 0.045, z0 + 0.045, z1 - (hh ? 0.045 : 0), 0); }); const hz = z0 + (z1 - z0) * 0.45; [-1, 1].forEach(s => { K.box(G, 0.03, s * (fd * 0.43 + 0.006), hz - 0.035, 0.024, 0.012, 0.07, "alu", {r:0.004}); K.box(G, 0.03, s * (fd * 0.43 + 0.024), hz - 0.012, 0.018, 0.012, 0.11, "alu", {r:0.004}); }); }
    else if(o.st === "slide" && W > 0.5){ const y = fd * 0.24; [[-hw + i, 0.03, y], [-0.03, hw - i, -y]].forEach(([a, b, yy]) => { fr(a, b, z0, z1, yy, fd * 0.42, 0.045, AL, hh); pane(a + 0.04, b - 0.04, z0 + 0.04, z1 - (hh ? 0.04 : 0), yy); }); K.box(G, 0.0, y + 0.02, z0 + (z1 - z0) * 0.4, 0.02, 0.012, 0.14, "blk", {r:0.004}); }
    else { const n = Math.max(1, Math.round(W / 1.5)); pane(-hw + fw * 0.8, hw - fw * 0.8, z0 - 0.01, z1 + (hh ? 0.01 : 0), 0); for(let k = 1; k < n; k++) K.box(G, -hw + W * k / n, 0, z0, 0.05, fd, z1 - z0, AL, {r:0.005}); if(ht > 2.2 && hh) K.box(G, 0, 0, sill + ht * 0.62, W - 2 * fw, fd, 0.05, AL, {r:0.005}); }
    if(sill > 0.15 && r.ty !== "glass") [-1, 1].forEach(s => K.box(G, 0, s * (th / 4 + fd / 4 + 0.012), sill - 0.012, W + 0.05, th / 2 - fd / 2 + 0.03, 0.026, "terr", {r:0.006}));
    return true;
  }
  const st = o.st || "single", lh = Math.min(ht, cut), whole = ht <= cut + 1e-6; if(st === "open"){ return true; }
  const gw = r.ty === "glass", col = typeof dwDoorCol === "function" ? dwDoorCol(o) : "#B98A57", key = typeof _dw3pDoorKey === "function" ? _dw3pDoorKey(o) : "wood", O = o.fr && typeof dwFdOpts === "function" ? dwFdOpts(o, S.d, oi) : null, glazed = (gw && !o.col) || (O && O.mat === "glazed");
  const wood = key === "wood" || (O && O.mat === "timber" && !o.col), M = wood ? K.F(o.col && key !== "wood" ? col : "#B98A57", "wood", "wood", "Wood doors") : K.F(col, "paint", "", "Painted doors"), FM = gw || (st === "slide" && !o.fr && !o.col) ? AL : wood ? K.F("#A97B4B", "wood", "wood", "Door frames") : K.F(col, "paint", "", "Door frames");
  const ang = (typeof dwDoorOpenAng === "function" ? dwDoorOpenAng(o, S.d) : 90) * Math.PI / 180;
  if(st === "roller"){
    // guides, the coil housing over the opening, and the curtain of slats: rolled up as far as the doors are open
    const y = -sg * (Number(o.sw) === -1 ? -1 : 1) * (th / 2 + 0.05), sh = _dsRec ? 1 : 1 - ang / (Math.PI / 2), hd = Math.min(ht - 0.02, Math.max(0.28, ht * sh)), S1 = K.F("#B7BDC2", "galv", "", "Roller shutter");
    [-1, 1].forEach(s => K.box(G, s * (hw + 0.02), y, 0, 0.09, 0.07, lh, "galv")); if(ht + 0.02 < cut){ K.box(G, 0, y - Math.sign(-y) * 0.09, ht + 0.0, W + 0.2, 0.3, 0.32, K.F("#C7CCD0", "paint", "", "Shutter housing"), {r:0.02}); }
    const n0 = G.children.length, n = Math.max(1, Math.round(hd / 0.095)); for(let i = 0; i < n; i++){ const z = ht - (i + 1) * 0.095; if(z < 0 || z > lh - 0.02) continue; K.box(G, 0, y, z, W, 0.022, 0.089, S1, {r:0.009}); } if(ht - hd < lh) K.box(G, 0, y, Math.max(0, ht - hd - 0.03), W, 0.04, 0.06, "blk", {r:0.006});
    if(_dsRec) dsTag(root, G.children.slice(n0), {t:"roll", o:o.id, h:hd - 0.28, top:ht + 0.02});
    return true;
  }
  // the frame: a lining in the wall and an architrave on both faces
  const ft = 0.02, aw = gw ? 0.04 : 0.065, ad = 0.014;
  if(st === "slide" && !gw){ }
  [-1, 1].forEach(s => K.box(G, s * (hw - ft / 2), 0, 0, ft, th + 0.004, lh, FM, {r:0.002})); if(whole) K.box(G, 0, 0, ht - ft, W - 2 * ft, th + 0.004, ft, FM, {r:0.002});
  [-1, 1].forEach(f => { const y = f * (th / 2 + ad / 2); [-1, 1].forEach(s => K.box(G, s * (hw + aw / 2 - 0.008), y, 0, aw, ad, whole ? ht + aw - 0.008 : lh, FM, {r:0.004})); if(whole && ht + aw < cut) K.box(G, 0, y, ht - 0.008, W - 0.016, ad, aw, FM, {r:0.004}); });
  if(!gw && st !== "slide") K.box(G, 0, 0, 0, W - 2 * ft, Math.min(0.12, th), 0.006, "alu");
  const handle = (g, x, yf, dir) => { K.cyl(g, x, yf * 0.021 + (yf > 0 ? 0 : 0), 1.03, 0.026, 0.006, "steel", "y"); K.tube(g, [[x, yf * 0.02, 1.03], [x, yf * 0.066, 1.03], [x - dir * 0.125, yf * 0.066, 1.03]], 0.0095, "steel", {bend:0.018, seg:8}); K.cyl(g, x, yf * 0.021, 0.93, 0.021, 0.006, "steel", "y"); K.cyl(g, x, yf * 0.0245, 0.93, 0.007, 0.008, "blk", "y"); };
  // a leaf in its own axes: x from the hinge to the lock, y through it, the face it opens to on side sw
  const leaf = (th0, k, len, sw, act) => {
    const vf = sw > 0 ? r.L : -r.R, H0 = _dwaPt(r, th0 + k * 0.02 * u, vf - sw * 0.02 * u), ca = Math.cos(ang), sa = Math.sin(ang), dir = [k * r.dir[0] * ca + r.nrm[0] * sw * sa, k * r.dir[1] * ca + r.nrm[1] * sw * sa];
    const g = new T.Group(); g.position.set(X(H0[0]), Y(H0[1]), 0); g.rotation.z = Math.atan2(dir[1], dir[0]); root.add(g);
    const L = len / u, t = 0.04, h = lh - 0.024, z0 = 0.008, yo = Math.sign(-dir[1] * r.nrm[0] * sw + dir[0] * r.nrm[1] * sw || 1) || 1;       // yo: the side the hinges and the closer are on
    if(glazed){ const f = 0.075; [[f / 2, 0], [L - f / 2, 0]].forEach(([x]) => K.box(g, x, 0, z0, f, t, h, gw && !o.fr ? AL : M, {r:0.004})); K.box(g, L / 2, 0, z0, L - 2 * f, t, 0.12, gw && !o.fr ? AL : M, {r:0.004}); if(whole) K.box(g, L / 2, 0, z0 + h - f, L - 2 * f, t, f, gw && !o.fr ? AL : M, {r:0.004}); K.box(g, L / 2, 0, z0 + 0.12, L - 2 * f, 0.012, h - 0.12 - (whole ? f : 0), gl); }
    else if(O && O.vp && lh > 1.75 && L > 0.45){ const vx = L - 0.24, vw = 0.2, a = 1.02, b = Math.min(1.72, lh - 0.1); K.box(g, vx / 2 - vw / 4, 0, z0, vx - vw / 2, t, h, M, {r:0.003}); K.box(g, (vx + vw / 2 + L) / 2, 0, z0, L - vx - vw / 2, t, h, M, {r:0.003}); K.box(g, vx, 0, z0, vw, t, a - z0, M, {r:0.001}); K.box(g, vx, 0, b, vw, t, z0 + h - b, M, {r:0.001}); K.box(g, vx, 0, a, vw, 0.014, b - a, gl); [-1, 1].forEach(s => { K.box(g, vx - vw / 2, s * 0.021, a - 0.012, 0.022, 0.008, b - a + 0.024, "steel"); K.box(g, vx + vw / 2, s * 0.021, a - 0.012, 0.022, 0.008, b - a + 0.024, "steel"); K.box(g, vx, s * 0.021, a - 0.012, vw, 0.008, 0.022, "steel"); K.box(g, vx, s * 0.021, b - 0.01, vw, 0.008, 0.022, "steel"); }); }
    else K.box(g, L / 2, 0, z0, L, t, h, M, {r:0.003});
    if(D && !glazed && wood && !O) [0.62, 0.98, 1.34].forEach(z => { if(z < lh - 0.2) [-1, 1].forEach(s => K.box(g, L / 2, s * 0.0201, z, L - 0.008, 0.0012, 0.007, K.F("#7B5733", "wood", "", "Door grooves"))); });
    const nh = O && O.swing ? (ht > 2.1 ? 4 : 3) : 3; for(let i = 0; i < nh; i++){ const z = 0.2 + (ht - 0.5) * i / (nh - 1); if(z + 0.1 < lh) K.cyl(g, -0.004, yo * 0.024, z, 0.008, 0.1, "steel", "z"); }
    if(lh > 1.1){
      if(O && O.exit === "panic" && O.swing){ const f = -yo; K.box(g, 0.09, f * 0.045, 0.96, 0.05, 0.05, 0.09, "steel", {r:0.006}); K.box(g, L - 0.09, f * 0.045, 0.96, 0.06, 0.05, 0.09, "steel", {r:0.006}); K.tube(g, [[0.09, f * 0.085, 1.0], [L - 0.09, f * 0.085, 1.0]], 0.014, K.F("#C62828", "paint", "", "Panic bar")); if(act) handle(g, L - 0.065, yo, 1); }
      else if(glazed && gw){ [-1, 1].forEach(s => K.tube(g, [[L - 0.04, s * 0.02, 0.8], [L - 0.04, s * 0.06, 0.8], [L - 0.04, s * 0.06, 1.35], [L - 0.04, s * 0.02, 1.35]], 0.011, "steel", {bend:0.02})); }
      else if(act) [-1, 1].forEach(s => handle(g, L - 0.065, s, 1));
    }
    if(!wood && !glazed && lh > 0.3) [-1, 1].forEach(s => K.box(g, L / 2, s * 0.021, 0.02, L - 0.06, 0.0015, 0.22, "steel", {r:0.0005}));
    if(O && O.swing && whole){ K.box(g, 0.17, yo * 0.045, ht - 0.115, 0.24, 0.05, 0.06, "alu", {r:0.007}); const e = ang > 0.3 ? 0.16 : 0.2; K.tube(g, [[0.2, yo * 0.05, ht - 0.05], [0.2 + e * 0.5, yo * (0.05 + e * 0.6 * Math.sin(ang) + 0.02), ht - 0.045], [0.06, yo * (0.05 + 0.18 * Math.sin(ang)), ht - 0.04]], 0.007, "alu", {seg:6}); }
    if(_dwMx) _dwMx.push({g, nm:`${o.tag || "Door"} leaf${st === "double" ? k > 0 ? " A" : " B" : ""}`, a0:ang, A:q => Math.atan2(k * r.dir[1] * Math.cos(q) + r.nrm[1] * sw * Math.sin(q), k * r.dir[0] * Math.cos(q) + r.nrm[0] * sw * Math.sin(q))});      // v371: its hinge, for the files (128)
    if(_dsRec) dsTag(root, [g], {t:"leaf", o:o.id, x:g.position.x, y:g.position.y, a0:ang, len:L, A:q => Math.atan2(k * r.dir[1] * Math.cos(q) + r.nrm[1] * sw * Math.sin(q), k * r.dir[0] * Math.cos(q) + r.nrm[0] * sw * Math.sin(q))});
  };
  if(st === "single"){ const hb = o.hg === "b"; leaf(hb ? oi.s1 : oi.s0, hb ? -1 : 1, Math.max(0.1 * u, W * u - 0.04 * u), Number(o.sw) === -1 ? -1 : 1, true); }
  else if(st === "double"){ const hl = Math.max(0.05 * u, W * u / 2 - 0.022 * u), sw = Number(o.sw) === -1 ? -1 : 1; leaf(oi.s0, 1, hl, sw, true); leaf(oi.s1, -1, hl, sw, true); }
  else if(st === "slide"){
    const op = 0, LM = o.fr ? M : AL, y = Math.min(0.03, th / 5); if(whole) K.box(G, 0, 0, ht - 0.1, W - 2 * ft, Math.min(th, 0.16), 0.08, AL, {r:0.004});
    [[-hw + ft, -hw + W * 0.55, y], [hw - W * 0.55, hw - ft, -y]].forEach(([a, b, yy], i) => { const n0 = G.children.length, f = 0.05, h = lh - (whole ? 0.1 : 0) - 0.01; if(o.fr){ K.box(G, (a + b) / 2, yy, 0.008, b - a, 0.045, h, LM, {r:0.004}); } else { [a + f / 2, b - f / 2].forEach(x => K.box(G, x, yy, 0.008, f, 0.036, h, LM, {r:0.004})); K.box(G, (a + b) / 2, yy, 0.008, b - a - 2 * f, 0.036, 0.09, LM, {r:0.004}); if(whole) K.box(G, (a + b) / 2, yy, h - 0.042, b - a - 2 * f, 0.036, 0.05, LM, {r:0.004}); K.box(G, (a + b) / 2, yy, 0.098, b - a - 2 * f, 0.01, h - 0.098 - (whole ? 0.042 : 0), gl); }
      if(lh > 1.4){ const x = i ? a + 0.025 : b - 0.025; [-1, 1].forEach(s => K.tube(G, [[x, yy + s * 0.018, 0.85], [x, yy + s * 0.05, 0.85], [x, yy + s * 0.05, 1.25], [x, yy + s * 0.018, 1.25]], 0.008, "steel", {bend:0.015, seg:8})); }
      if(_dsRec && !i) dsTag(root, G.children.slice(n0), {t:"slide", o:o.id, dx:Math.cos(G.rotation.z) * W * 0.42, dy:Math.sin(G.rotation.z) * W * 0.42}); });
    K.box(G, 0, 0, 0, W - 2 * ft, 0.1, 0.007, "alu");
  }
  return true;
}
// The floor of a room, by its name: carpet, tiles, or a sealed concrete floor
function dwRfFloorTx(r){
  const n = String(r && r.nm || "").toLowerCase();
  if(/wc|toilet|bath|shower|kitchen|wudu|ablution|pantry|clean|lab|operat|ward|treat|icu|isolation/.test(n)) return "tile30";
  if(/office|meeting|prayer|manager|bed|lounge|board|training|library/.test(n)) return "carpet";
  if(/store|plant|electric|parking|garage|hall|factory|workshop|ware|generator|pump|mechan|loading|dock|roof|yard|production/.test(n)) return "conc";
  return "tile60";
}

// ── Cable containment ───────────────────────────────────────────────────────
// A ladder has rails and rungs, a basket its wires, a tray its holes and lips,
// a trunking its lid; all hang from trapeze hangers under the ceiling.
const _dwRfTrays0 = dw3MepTrays;
dw3MepTrays = function(root, X, Y, mat){
  const S = _dw3, d = S && S.d; if(!dwRlOk() || _dwRlDet < 1 || !d || !(d.trays || []).length) return _dwRfTrays0(root, X, Y, mat);
  const keep = d.trays, cond = keep.filter(t => t.t === "conduit"), cut = dw3CutH(), K = _dw3MdKit(mat); let budget = K.det() > 1 ? 5200 : 2200;
  d.trays = cond; try{ _dwRfTrays0(root, X, Y, mat); } finally { d.trays = keep; }      // conduits and raised floors as before
  keep.forEach(t => {
    const p = t.pts || []; if(t.t === "conduit" || p.length < 4) return;
    const T = DW_TRAY[t.t] || DW_TRAY.tray, w = (Number(t.w) || T.dw) / 1000, h = (Number(t.h) || T.dh) / 1000, z = dwTrayZ(t); if(z > cut) return;
    const ty = DW_TRAY[t.t] ? t.t : "tray", C = ty === "trunk" ? K.F("#DDE0E0", "paint", "", "Trunking") : K.F("#AEB6BC", "galv", "", T.lb), Pf = K.F("#AEB6BC", "galv", "perf", T.lb);
    const run = (g, L, x0) => { // along +x from x0, its bottom at 0
      const xc = x0 + L / 2;
      if(ty === "trunk"){ K.box(g, xc, 0, 0, L, w, h * 0.86, C, {r:0.002}); K.box(g, xc, 0, h * 0.84, L, w + 0.004, h * 0.16, C, {r:0.003}); return; }
      if(ty === "ladder"){ [-1, 1].forEach(s => { K.box(g, xc, s * (w / 2 - 0.0015), 0, L, 0.003, h, C, {r:0}); K.box(g, xc, s * (w / 2 - 0.011), 0, L, 0.02, 0.003, C, {r:0}); K.box(g, xc, s * (w / 2 - 0.011), h - 0.003, L, 0.02, 0.003, C, {r:0}); }); const n = Math.max(1, Math.min(Math.round(L / 0.3), Math.max(1, budget))); budget -= n; for(let i = 0; i < n; i++) K.box(g, x0 + L * (i + 0.5) / n, 0, 0.012, 0.04, w - 0.006, 0.02, C, {r:0.002}); return; }
      if(ty === "basket"){ const r = 0.0028, nl = Math.max(2, Math.min(10, Math.round(w / 0.05))), nz = Math.max(1, Math.round(h / 0.045)); for(let i = 0; i <= nl; i++) K.box(g, xc, -w / 2 + w * i / nl, 0, L, r * 2, r * 2, C, {r:0}); for(let k = 1; k <= nz; k++) [-1, 1].forEach(s => K.box(g, xc, s * w / 2, h * k / nz - r, L, r * 2, r * 2, C, {r:0})); const n = Math.max(1, Math.min(Math.round(L / 0.1), Math.max(1, Math.round(budget / 2)))); budget -= n * 2; for(let i = 0; i <= n; i++){ const x = x0 + L * i / n; K.box(g, x, 0, -r, r * 2, w, r * 2, C, {r:0}); [-1, 1].forEach(s => K.box(g, x, s * w / 2, 0, r * 2, r * 2, h, C, {r:0})); } return; }
      K.box(g, xc, 0, 0, L, w, 0.0025, Pf, {r:0}); [-1, 1].forEach(s => { K.box(g, xc, s * (w / 2 - 0.0012), 0, L, 0.0025, h, C, {r:0}); K.box(g, xc, s * (w / 2 - 0.007), h - 0.0025, L, 0.014, 0.0025, C, {r:0}); });
    };
    let acc = 0; const sup = T.sup || 1.5;
    for(let i = 2; i < p.length; i += 2){
      const ax = X(p[i - 2]), ay = Y(p[i - 1]), bx = X(p[i]), by = Y(p[i + 1]), L = Math.hypot(bx - ax, by - ay); if(L < 0.01) continue;
      const g = new THREE.Group(); g.position.set(ax, ay, z); g.rotation.z = Math.atan2(by - ay, bx - ax); root.add(g);
      const e0 = i > 2 ? w / 2 : 0, e1 = i + 2 < p.length ? w / 2 : 0; run(g, Math.max(0.02, L + e1 - e0), e0);
      // trapeze hangers: a channel under the run and two rods to the ceiling
      const top = s => { const x = p[i - 2] + (p[i] - p[i - 2]) * s / L, y = p[i - 1] + (p[i + 1] - p[i - 1]) * s / L; return typeof dwHdTop === "function" ? dwHdTop(d, x, y, z) : typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : 0; }; if(!isFinite(cut)) for(let s = sup / 2 - acc; s < L; s += sup){ if(s < 0.05 || budget < 0) continue; const ce = top(s); if(!(ce > z + h + 0.08 && ce - z < 4)) continue;      // v376: over a false ceiling they go up to the slab
        budget -= 2; K.box(g, s, 0, -0.026, 0.041, w + 0.12, 0.024, "galv", {r:0}); [-1, 1].forEach(q => K.cyl(g, s, q * (w / 2 + 0.035), -0.03, 0.0045, ce - z + 0.03, "galv", "z")); }
      acc = (acc + L) % sup;
    }
    const vt = Math.max(0, Number(t.vert) || 0); if(vt > 0){ const n = p.length, dx = X(p[n - 2]) - X(p[n - 4]), dy = Y(p[n - 1]) - Y(p[n - 3]), g = new THREE.Group(), q = new THREE.Group(); g.position.set(X(p[n - 2]), Y(p[n - 1]), z); g.rotation.z = Math.atan2(dy, dx); q.rotation.y = Math.PI / 2; g.add(q); root.add(g); run(q, Math.min(vt, z), 0); }
  });
};
