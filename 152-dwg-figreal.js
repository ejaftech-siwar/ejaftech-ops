// Girêk — ELV Drawings (v381) · The figure: light and shade, hands at rest, arms, sleeves
// ═══════════════════════════════════════════════════════════════════════════
//  The figure of 129 took the light of the room as if nothing of it stood in the
//  way of the rest: no shade under the chin, between arm and body, inside a
//  sleeve, and none on the floor but one round spot. Here
//  · the body is also seventeen round bars (FR_CP) that go along with its bones:
//    how much of the light of a room they hold back is worked out for every point
//    of the figure, and for the floor round its feet, in every pose
//  · what lies close under a cloth (an arm in its sleeve, the neck in a collar, a
//    shoe under the trousers) is darker, worked out once when it is dressed
//  · hands hang open, thumb along the side; before they were half closed
//  · arms have hair, veins, folds of the skin; sleeves have folds and a seam
// ═══════════════════════════════════════════════════════════════════════════
const _frLen = a => Math.hypot(a[0], a[1], a[2]) || 1;
const _frSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ── Hands ───────────────────────────────────────────────────────────────────
// The left hand as it lies in the file: the joints of each finger from the palm to the tip, how thick it is, and how far each joint opens (radians)
const FR_FG = [
  {r:0.0125, j:[[0.0725, 0.2225, 0.842], [0.098, 0.202, 0.8274], [0.1097, 0.1785, 0.811], [0.1193, 0.1639, 0.7968]], a:[0.34, 0.36, -0.12], to:[0.3, -0.2, -0.93]},
  {r:0.0105, j:[[0.0775, 0.23, 0.7815], [0.0885, 0.2093, 0.7535], [0.0894, 0.1877, 0.7424], [0.093, 0.1698, 0.739]], a:[0.34, 0.1, 0.04]},
  {r:0.0105, j:[[0.054, 0.2335, 0.774], [0.0526, 0.2103, 0.7464], [0.0522, 0.185, 0.734], [0.0515, 0.1646, 0.7285]], a:[0.26, 0.06, 0.04]},
  {r:0.0098, j:[[0.036, 0.2318, 0.772], [0.0235, 0.213, 0.756], [0.0214, 0.1877, 0.7465], [0.0184, 0.1683, 0.744]], a:[0.2, 0.04, 0.02]},
  {r:0.0088, j:[[0.0178, 0.23, 0.79], [0.0045, 0.2175, 0.7762], [0.0022, 0.2, 0.7725], [-0.0009, 0.1845, 0.773]], a:[0.18, 0.02, 0]}], FR_WR = [0.044, 0.244, 0.887];
function _frTurn(p, o, k, a){ const s = Math.sin(a), c = Math.cos(a), v = _frSub(p, o), x = _frCr(k, v), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [0, 1, 2].map(e => o[e] + v[e] * c + x[e] * s + k[e] * d); }
const _frCr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// How far each point of the arms moves until the hands hang at rest: {i: where, d: how far}; worked out once
function frRest(F, pa0){
  if(_fg.rest) return _fg.rest; const n = pa0.length / 3, D = new Float32Array(pa0.length), T = new Float32Array(n).fill(9), G = FR_FG.map(g => { const J = g.j, u = _frSub(J[3], J[0]), to = g.to || _frSub(J[0], FR_WR), k = _frCr(u, to), l = _frLen(k), t = [0]; for(let i = 1; i < 4; i++) t.push(t[i - 1] + _frLen(_frSub(J[i], J[i - 1]))); return {r:g.r, J, a:g.a, k:k.map(v => v / l), t}; });
  for(let i = 0; i < n; i++){
    const s = pa0[i * 3 + 1] < 0 ? -1 : 1, p = [pa0[i * 3], pa0[i * 3 + 1] * s, pa0[i * 3 + 2]]; if(p[1] < 0.13 || p[2] > 0.9) continue; let b = null, bd = 9, bt = 0;
    G.forEach(g => { for(let q = 0; q < 3; q++){ const a = g.J[q], e = _frSub(g.J[q + 1], a), v = _frSub(p, a), l = g.t[q + 1] - g.t[q]; let h = (v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / (l * l); h = Math.max(q ? 0 : -1.2, Math.min(1, h)); const d = Math.hypot(v[0] - e[0] * h, v[1] - e[1] * h, v[2] - e[2] * h) - g.r; if(d < bd){ bd = d; b = g; bt = g.t[q] + h * l; } } });
    let r = p; for(let q = 2; q >= 0; q--){ const w = q ? 0.007 : 0.016, k = _meS(-w, w, bt - b.t[q]); if(k) r = _frTurn(r, b.J[q], b.k, b.a[q] * k); } T[i] = bt; for(let e = 0; e < 3; e++) D[i * 3 + e] = (r[e] - p[e]) * (e === 1 ? s : 1);
  }
  // where one finger ends and the next begins the skin gives way softly
  const V = F.A["arm.v"], I = F.A["arm.f"], N = new Map(), add = (a, b) => { if(T[a] < 0.03){ let q = N.get(a); if(!q) N.set(a, q = new Set()); q.add(b); } }; for(let i = 0; i < I.length; i += 3){ const a = V[I[i]], b = V[I[i + 1]], c = V[I[i + 2]]; add(a, b); add(a, c); add(b, a); add(b, c); add(c, a); add(c, b); }
  for(let k = 0; k < 7; k++){ const W = D.slice(); N.forEach((Q, a) => { const f = 0.6 * _meS(0.03, 0.012, T[a]); for(let e = 0; e < 3; e++){ let s = 0; Q.forEach(b => { s += W[b * 3 + e]; }); D[a * 3 + e] = _meL(W[a * 3 + e], s / Q.size, f); } }); }
  const M = new Map(); for(let i = 0; i < n; i++) if(Math.abs(D[i * 3]) + Math.abs(D[i * 3 + 1]) + Math.abs(D[i * 3 + 2]) > 2e-5) M.set(i, [D[i * 3], D[i * 3 + 1], D[i * 3 + 2]]); return (_fg.rest = M);
}
function frHands(F, pa, pa0){ frRest(F, pa0).forEach((d, i) => { for(let e = 0; e < 3; e++) pa[i * 3 + e] += d[e]; }); }
// The fist and the pointing hand are kept as ways from the hand of the file: from the hand at rest the way is another one
function frWay(v){ const M = _fg.rest, s = v.s; if(!M || !s.mp) return v; const Q = new Map(); for(let i = 0; i < v.i.length; i++) Q.set(v.i[i], [v.d[i * 3], v.d[i * 3 + 1], v.d[i * 3 + 2]]); M.forEach((d, j) => { const p = s.mp[j] * 3; if(p < 0) return; const q = Q.get(p) || [0, 0, 0]; Q.set(p, [q[0] - d[0], q[1] - d[1], q[2] - d[2]]); }); v.i = [...Q.keys()]; v.d = [].concat(...Q.values()); return v; }

// ── Where on the arm a point lies ───────────────────────────────────────────
// [cosine, sine of the way round (outer side, front), how far down from the shoulder 0…1, whether it is an arm at all]
const FR_AX = [[0.022, 0.196, 1.397], [0.014, 0.23, 1.147], [0.044, 0.244, 0.887], [0.05, 0.236, 0.775]], FR_AL = 0.628;
function _frArm(P0, V){
  const n = V.length, o = new Float32Array(n * 4); for(let i = 0; i < n; i++){
    const j = V[i] * 3, s = P0[j + 1] < 0 ? -1 : 1, p = [P0[j], P0[j + 1] * s, P0[j + 2]]; let bd = 9, t = 0, d = null, L = 0; for(let q = 0; q < 3; q++){ const a = FR_AX[q], e = _frSub(FR_AX[q + 1], a), l = _frLen(e), v = _frSub(p, a); let h = (v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / (l * l); h = Math.max(q ? 0 : -0.5, Math.min(q === 2 ? 1.4 : 1, h)); const r = _frSub(v, e.map(x => x * h)), m = _frLen(r); if(m < bd){ bd = m; t = (L + h * l) / FR_AL; d = r; } L += l; }
    const l = Math.hypot(d[0], d[1]) || 1; o[i * 4] = d[1] / l; o[i * 4 + 1] = d[0] / l; o[i * 4 + 2] = t; o[i * 4 + 3] = _meS(0.15, 0.175, p[1]) * _meS(1.5, 1.46, p[2]) * _meS(0.01, 0.09, t);
  } return o;
}
// The picture of an arm unrolled, 512 round, 1024 down. Red: lighter or darker, green: redder or paler, blue: how high
function _frArmPic(hair, much){
  if(_fg.armPic && _fg.armK === hair + much) return _fg.armPic; const W = 512, H = 1024, N = W * H, R = _fgRnd(41), A = new Float32Array(N).fill(0.5), B = new Float32Array(N).fill(0.5), C = new Float32Array(N).fill(0.5), at = (x, y) => (Math.min(H - 1, Math.max(0, y | 0)) * W + ((x | 0) % W + W) % W);
  const soft = (n, s, M, k) => { const w = n, h = n * 2, g = Float32Array.from({length:w * h}, () => R() * 2 - 1); for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ const u = x / W * w, v = y / H * (h - 1), i = u | 0, j = v | 0, a = u - i, b = v - j, a2 = a * a * (3 - 2 * a), b2 = b * b * (3 - 2 * b), p = (i + 1) % w, q = Math.min(h - 1, j + 1); M[y * W + x] += k * ((g[j * w + i] * (1 - a2) + g[j * w + p] * a2) * (1 - b2) + (g[q * w + i] * (1 - a2) + g[q * w + p] * a2) * b2); } };
  soft(5, 1, A, 0.028); soft(13, 1, A, 0.02); soft(40, 1, A, 0.014); soft(7, 1, B, 0.05); soft(22, 1, B, 0.045); soft(60, 1, B, 0.03); soft(130, 1, C, 0.09); soft(64, 1, C, 0.05);
  const dab = (x, y, r, f) => { for(let j = Math.floor(y - r); j <= y + r; j++) for(let i = Math.floor(x - r); i <= x + r; i++){ if(j < 0 || j >= H) continue; const d = Math.hypot(i - x, j - y) / r; if(d < 1) f(at(i, j), 1 - d * d * (3 - 2 * d)); } }, way = (L, r, f) => { for(let k = 1; k < L.length; k++){ const [a, b] = [L[k - 1], L[k]], n = Math.ceil(Math.hypot((b[0] - a[0]) * W, (b[1] - a[1]) * H) / Math.max(1, r * 0.5)); for(let i = 0; i < n; i++){ const t = i / n, q = 0.5 - 0.5 * Math.cos(t * Math.PI); dab(_meL(a[0], b[0], q) * W, _meL(a[1], b[1], t) * H, r, f); } } };
  // veins under the skin: down the inside of the arm, over the forearm, over the back of the hand
  const VN = [[[0.24, 0.16], [0.26, 0.26], [0.3, 0.36], [0.24, 0.46], [0.2, 0.56], [0.14, 0.66], [0.1, 0.76], [0.06, 0.84]], [[0.3, 0.36], [0.4, 0.46], [0.42, 0.56], [0.38, 0.68]], [[0.2, 0.56], [0.3, 0.63], [0.34, 0.74]], [[0.1, 0.76], [0, 0.82], [-0.03, 0.88]], [[0.06, 0.8], [0.1, 0.86], [0.09, 0.9]], [[0, 0.82], [-0.09, 0.86]]]; VN.forEach((L, i) => { const r = i > 2 ? 9 : 7.5, on = new Set(); way(L.map(([x, y]) => [x + (R() - 0.5) * 0.02, y]), r, (k, w) => { on.add(k); C[k] = Math.max(C[k], 0.5 + 0.34 * w); }); on.forEach(k => { B[k] -= 0.07; A[k] -= 0.012; }); });
  // the elbow behind, its fold in front, the folds of the wrist, the knuckles
  dab(0.76 * W, 0.4 * H, 62, (k, w) => { A[k] -= 0.07 * w; B[k] += 0.12 * w; }); for(let i = 0; i < 9; i++) way([[0.68 + R() * 0.03, 0.372 + i * 0.0068], [0.76, 0.376 + i * 0.0068], [0.85 - R() * 0.03, 0.371 + i * 0.0068]], 2.2, (k, w) => { C[k] -= 0.05 * w; A[k] -= 0.008 * w; });
  [[0.385, 0.2, 0.44], [0.395, 0.22, 0.4]].forEach(([y, a, b]) => way([[a, y], [(a + b) / 2, y + 0.004], [b, y - 0.002]], 2.4, (k, w) => { C[k] -= 0.07 * w; A[k] -= 0.012 * w; B[k] += 0.012 * w; })); [0.808, 0.818].forEach(y => way([[0.33, y], [0.5, y + 0.002], [0.66, y]], 2, (k, w) => { C[k] -= 0.07 * w; A[k] -= 0.012 * w; }));
  for(let i = 0; i < 26; i++) dab(R() * W, R() * 0.8 * H, 1.6 + R() * 1.8, (k, w) => { A[k] -= 0.09 * w; B[k] += 0.05 * w; });
  // hair: dense on the outer and hinder side of the forearm, thin inside and over the elbow; it lies downwards and to the little finger's side
  const h = _fgRgb(hair), dk = 0.16 + 0.24 * (1 - (0.3 * h[0] + 0.59 * h[1] + 0.11 * h[2]) / 255); for(let i = 0; i < 5200; i++){ const u = R(), v = 0.1 + R() * 0.75, a = u * 2 * Math.PI, side = 0.5 + 0.5 * Math.cos(a - 0.35 * Math.PI * 2 * -0.2), low = _meS(0.36, 0.5, v) * _meS(0.86, 0.79, v), p = low * (0.1 + 0.9 * side) + (1 - low) * 0.1 * _meS(0.86, 0.7, v); if(R() > p * much) continue; const L = (11 + R() * 17) * (low > 0.5 ? 1 : 0.7), dr = -0.35 - R() * 0.5; let x = u * W, y = v * H, q = dr; for(let t = 0; t < L; t++){ const w = Math.sin(Math.min(1, (t + 2) / L) * Math.PI) * 0.8 + 0.2, k = at(x, y); A[k] -= dk * w * 0.72; const f = x - Math.floor(x), k2 = at(x + 1, y); A[k2] -= dk * w * 0.3 * f; C[k] += 0.03 * w; x += Math.sin(q); y += Math.cos(q); q += (R() - 0.5) * 0.16; } }
  for(let y = Math.floor(0.76 * H); y < H; y++){ const k = _meL(1, 0.34, _meS(0.78, 0.88, y / H)), q = _meS(0.985, 0.93, y / H); for(let x = 0; x < W; x++){ const i = y * W + x; C[i] = 0.5 + (C[i] - 0.5) * k * q; A[i] = 0.5 + (A[i] - 0.5) * q; B[i] = 0.5 + (B[i] - 0.5) * q; } }
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = dw3Cv(c), D = g.createImageData(W, H), z = v => Math.max(0, Math.min(255, Math.round(v * 255))); for(let i = 0; i < N; i++){ D.data[i * 4] = z(A[i]); D.data[i * 4 + 1] = z(B[i]); D.data[i * 4 + 2] = z(C[i]); D.data[i * 4 + 3] = 255; } g.putImageData(D, 0, 0); _fg.armK = hair + much; return (_fg.armPic = c);
}
// The picture of a short sleeve: folds that run from the armpit outwards and down, the seam with its two rows of stitches (hem: where the sleeve ends)
function _frSlvPic(hem){
  if(_fg.slvPic && _fg.slvK === hem) return _fg.slvPic; const W = 512, H = 512, R = _fgRnd(77), C = new Float32Array(W * H).fill(0.5), A = new Float32Array(W * H).fill(0.5), Y = v => v / 0.5 * H, at = (x, y) => (Math.min(H - 1, Math.max(0, y | 0)) * W + ((x | 0) % W + W) % W);
  const fold = (u0, v0, u1, v1, r, k) => { const n = 90; for(let i = 0; i <= n; i++){ const t = i / n, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * k, x = _meL(u0, u1, t) * W, y = Y(_meL(v0, v1, t) + 0.018 * Math.sin(t * Math.PI)), q = r * (0.55 + 0.6 * t); for(let b = -Math.ceil(q); b <= q; b++) for(let a = -2; a <= 2; a++){ const d = b / q, f = (1 - d * d) * (1 - d * d) * w * 0.34; const p = at(x + a, y + b); C[p] = Math.max(-0.4, Math.min(1.4, C[p] + f)); } } };
  const T = new Float32Array(C), lay = (k, ...a) => { C.fill(0.5); fold(...a); for(let j = 0; j < T.length; j++) T[j] += (C[j] - 0.5) * k; };
  for(let i = 0; i < 22; i++){ const d = i % 2 ? 1 : -1, u = 0.5 - d * (0.13 + R() * 0.1), v = 0.07 + R() * 0.13; lay(0.8, u, v, u - d * (0.16 + R() * 0.2), Math.min(hem - 0.03, v + (R() - 0.12) * 0.2), 11 + R() * 15, (R() < 0.4 ? -1 : 1) * (0.4 + R() * 0.7)); }      // from the front and the hinder armpit over the outer side
  for(let i = 0; i < 9; i++){ const u = i / 9 + R() * 0.07; lay(0.7, u, hem * 0.5 + R() * 0.06, u + (R() - 0.5) * 0.12, hem + 0.02, 14 + R() * 14, (i % 2 ? -1 : 1) * (0.35 + R() * 0.4)); }      // the lower edge hangs in waves
  const y0 = Y(hem - 0.034); for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ const i = y * W + x; let h = 0.5 + 0.42 * Math.tanh((T[i] - 0.5) * 1.5), a = 0.5 + 0.22 * Math.max(-0.7, Math.min(0.1, T[i] - 0.5)); h += (R() - 0.5) * 0.045 + ((x + y) & 1 ? 0.012 : -0.012); if(y > y0) h += 0.05; const d1 = Math.abs(y - y0 - 3), d2 = Math.abs(y - y0 - 8); if(Math.min(d1, d2) < 1.2){ const on = x % 9 < 6; h += on ? 0.05 : -0.12; a -= on ? 0.05 : 0.1; } else if(y > y0 && y < y0 + 12) a -= 0.02; A[i] = a; C[i] = h; }
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = dw3Cv(c), D = g.createImageData(W, H), z = v => Math.max(0, Math.min(255, Math.round(v * 255))); for(let i = 0; i < W * H; i++){ D.data[i * 4] = z(A[i]); D.data[i * 4 + 1] = 128; D.data[i * 4 + 2] = z(C[i]); D.data[i * 4 + 3] = 255; } g.putImageData(D, 0, 0); _fg.slvK = hem; return (_fg.slvPic = c);
}
// A sleeve lies on the shoulder and hangs loose under the arm: the file's one stands off all round
function frSleeve(P, P0, N, k){ for(let i = 0; i < P.length; i += 3){ const s = P0[i + 1] < 0 ? -1 : 1, y = P0[i + 1] * s, z = P0[i + 2]; if(y < 0.165 || z < 1.15) continue; const up = N[i + 1] * s * 0.75 + N[i + 2] * 0.65, w = _meS(0.165, 0.2, y) * _meS(-0.1, 0.7, up) * (0.4 + 0.6 * _meS(1.2, 1.32, z)); if(w > 0) for(let e = 0; e < 3; e++) P[i + e] -= N[i + e] * 0.0095 * k * w; } }

// ── What lies close under something ─────────────────────────────────────────
// S: pieces {P, N, V, I}; gives each a list of how much light reaches a point, 0…1. Every point is a small disc as large as its share of the faces round it
function frNear(S, R){
  const L = [], c = R, G = new Map(), key = (x, y, z) => (Math.floor(x / c) + 64) * 1e6 + (Math.floor(y / c) + 64) * 1e3 + Math.floor(z / c) + 64; S.forEach((s, k) => { const n = s.P.length / 3, A = new Float32Array(n); for(let i = 0; i < s.I.length; i += 3){ const a = s.V[s.I[i]] * 3, b = s.V[s.I[i + 1]] * 3, d = s.V[s.I[i + 2]] * 3, u = [s.P[b] - s.P[a], s.P[b + 1] - s.P[a + 1], s.P[b + 2] - s.P[a + 2]], v = [s.P[d] - s.P[a], s.P[d + 1] - s.P[a + 1], s.P[d + 2] - s.P[a + 2]], f = Math.hypot(..._frCr(u, v)) / 6; A[a / 3] += f; A[b / 3] += f; A[d / 3] += f; } L.push(A); for(let i = 0; i < n; i++){ if(!A[i]) continue; const q = key(s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]), e = G.get(q); if(e) e.push(k, i); else G.set(q, [k, i]); } });
  return S.map((s, k) => { const n = s.P.length / 3, O = new Float32Array(n).fill(1), P = s.P, N = s.N; if(s.no) return O; for(let i = 0; i < n; i++){
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], d = N[i * 3 + 2]; let o = 0; for(let X = -1; X < 2; X++) for(let Y = -1; Y < 2; Y++) for(let Z = -1; Z < 2; Z++){ const E = G.get(key(x + X * c, y + Y * c, z + Z * c)); if(!E) continue; for(let q = 0; q < E.length; q += 2){ if(E[q] === k) continue; const t = S[E[q]], j = E[q + 1] * 3, u = t.P[j] - x, v = t.P[j + 1] - y, w = t.P[j + 2] - z, l2 = u * u + v * v + w * w; if(l2 > R * R || l2 < 1e-8) continue; const l = Math.sqrt(l2), g = (u * a + v * b + w * d) / l; if(g < 0.05) continue; const ar = L[E[q]][E[q + 1]]; o += (1 - 1 / Math.sqrt(ar / 3.1416 / l2 + 1)) * Math.min(1, g * 1.6) * (1 - l / R); } } O[i] = 1 / (1 + 2.6 * o); } return O; });
}

// ── The round bars ──────────────────────────────────────────────────────────
// [bone, from, to, thickness]: places of the plain figure; written for the left side, the right one is its mirror
const FR_CP = [["head", [0.03, 0, 1.605], [0.045, 0, 1.675], 0.088], ["neck", [0.03, 0, 1.5], [0.045, 0, 1.56], 0.056], ["chest", [0.0, -0.095, 1.36], [0.0, 0.095, 1.36], 0.118], ["spine", [0.008, -0.055, 1.13], [0.008, 0.055, 1.13], 0.118], ["hip", [-0.004, -0.075, 0.965], [-0.004, 0.075, 0.965], 0.112],
  ["arm", [0.02, 0.2, 1.38], [0.014, 0.228, 1.16], 0.05, 1], ["fore", [0.014, 0.23, 1.14], [0.042, 0.244, 0.9], 0.041, 1], ["hand", [0.046, 0.242, 0.87], [0.055, 0.222, 0.76], 0.034, 1], ["leg", [0.0, 0.1, 0.9], [0.012, 0.108, 0.54], 0.078, 1], ["shin", [0.01, 0.11, 0.5], [-0.012, 0.114, 0.12], 0.056, 1], ["foot", [-0.05, 0.115, 0.045], [0.13, 0.135, 0.032], 0.04, 1]], FR_N = 17;
const _frU = () => _frU.u || (_frU.u = {frC:{value:Array.from({length:FR_N * 2}, () => new THREE.Vector4(0, 0, -99, 0.001))}});
function _frCps(me){      // each bar for this figure: its bone, its ends, in the places of its own bones
  if(me.cp) return me.cp; const F = _fg.F, c = me.cfg, B0 = F.h.bn, w = 1 + 0.1 * c.bw + 0.04 * c.bm; const L = []; FR_CP.forEach(([b, p, q, r, two]) => (two ? [["L", 1], ["R", -1]] : [["", 1]]).forEach(([n, s]) => { const i = ME_BI[b + n], d = me.bn[i].map((v, e) => v - B0[i][e]), f = a => [a[0] + d[0], a[1] * s + d[1], a[2] + d[2]]; L.push({i, p:f(p), q:f(q), r:r * (b === "head" || b === "foot" || b === "hand" ? 1 : w)}); })); return (me.cp = L);
}
function frBars(me){      // sets the bars where the figure is now, in the world
  const L = _frCps(me), U = _frU().frC.value, M = me.g.matrixWorld, V = frBars.v || (frBars.v = [new THREE.Vector3(), new THREE.Matrix4(), new THREE.Matrix4()]), k = me.k; if(!me.B[0].userData.w) return; L.forEach((c, j) => { const n = me.bn[c.i]; V[1].makeTranslation(-n[0], -n[1], -n[2]).premultiply(me.B[c.i].userData.w).premultiply(M); [c.p, c.q].forEach((p, e) => { V[0].set(p[0], p[1], p[2]).applyMatrix4(V[1]); U[j * 2 + e].set(V[0].x, V[0].y, V[0].z, c.r * k); }); });
}
const _FR_BAR = `
uniform vec4 frC[ ${FR_N * 2} ];
float frOcc( const in vec3 p, const in vec3 n, const in float s ) {
	float o = 1.0;
	for ( int i = 0; i < ${FR_N}; i ++ ) {
		vec3 a = frC[ i * 2 ].xyz, ba = frC[ i * 2 + 1 ].xyz - a, pa = p - a;
		vec3 d = pa - ba * clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
		float l = length( d ), r = frC[ i * 2 ].w, k = min( 1.0, r / max( l, 1e-4 ) );
		o *= 1.0 - s * max( 0.0, dot( - d, n ) / max( l, 1e-4 ) ) * k * k;
	}
	return o;
}
`;
// The shader of the figure's stuffs: the shade of the bars, and the picture of arm or sleeve (121 puts these parts in)
const _FR_ARM = {
  par:"\nvarying vec4 vFrA; uniform sampler2D frT; uniform vec3 frK;\nvec2 frUv() { float a = atan( vFrA.y, vFrA.x ) * 0.15915494, b = fract( a ); return vec2( fwidth( a ) <= fwidth( b ) + 1e-5 ? a : b, vFrA.z * frK.z ); }\n",
  col:"\nvec2 frQ = frUv(); vec4 frP = texture2D( frT, frQ ); float frM = smoothstep( 0.2, 0.9, vFrA.w );\ndiffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.5 + frP.r ) * ( vec3( 1.0 ) + ( frP.g - 0.502 ) * frK.y * vec3( 0.55, -0.35, -0.3 ) ), frM );\n",
  nor:"\n{ vec2 qx = dFdx( frQ ), qy = dFdy( frQ ); float h = frP.b, hx = texture2D( frT, frQ + qx ).b - h, hy = texture2D( frT, frQ + qy ).b - h; vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 ) * faceDirection; vec3 g = sign( dt ) * ( hx * r1 + hy * r2 ) * frK.x * frM; normal = normalize( abs( dt ) * normal - g ); }\n"};
DW_FX_ADD.fr = {on:m => !!m.userData.fr, key:m => (m.userData.frT ? "a" : "") + (m.userData.frS ? "s" : ""), go(sh, m){
  const u = m.userData, a = u.frT; Object.assign(sh.uniforms, _frU()); if(a){ sh.uniforms.frT = {value:a}; sh.uniforms.frK = {value:u.frK}; }
  sh.vertexShader = _FR_BAR + "varying float vFrO;\n" + (a ? "attribute vec4 frA; varying vec4 vFrA;\n" : "") + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 fw = modelMatrix * vec4( transformed, 1.0 ); vec3 fn = normalize( mat3( modelMatrix ) * objectNormal ); float fo = frOcc( fw.xyz, fn, 0.92 ); vFrO = 0.16 + 0.84 * fo * sqrt( fo ); }" + (a ? " vFrA = frA;" : ""));
  let f = "varying float vFrO;\n" + (a ? _FR_ARM.par : "") + sh.fragmentShader; if(a) f = f.replace("#include <map_fragment>", "#include <map_fragment>" + _FR_ARM.col).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + _FR_ARM.nor);
  // the lamps of a room (93) give a body more shape than a wall
  f = f.replace("max(.2,.25+.5*dot(dvN,dvT.rgb))", "max(.09,.14+.64*dot(dvN,dvT.rgb))");
  sh.fragmentShader = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n{ vec3 fo = " + (u.frS ? "pow( vec3( vFrO ), vec3( 0.7, 1.04, 1.12 ) )" : "vec3( vFrO )") + "; reflectedLight.indirectDiffuse *= fo; reflectedLight.indirectSpecular *= vFrO * vFrO; reflectedLight.directDiffuse *= mix( vec3( 1.0 ), fo, 0.4 ); reflectedLight.directSpecular *= mix( 1.0, vFrO, 0.6 ); }\n");
}};

// ── The shade on the floor ──────────────────────────────────────────────────
function frFloor(){
  const T = THREE, m = new T.ShaderMaterial({transparent:true, depthWrite:false, uniforms:Object.assign({frL:{value:new T.Vector4(0, 0, 1, 0.5)}, frD:{value:new T.Vector2(0.62, 0.5)}, frAt:{value:new T.Vector3()}}, _frU()),
    vertexShader:"varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader:_FR_BAR + `varying vec3 vW; uniform vec4 frL; uniform vec2 frD; uniform vec3 frAt;
void main() {
	vec3 L = frL.xyz; float s = 1.0;
	vec2 q = vW.xy - frAt.xy, sd = - L.xy / max( 0.15, L.z ) * 1.9; if ( length( q - sd * clamp( dot( q, sd ) / max( 1e-4, dot( sd, sd ) ), 0.0, 1.0 ) ) > 1.25 ) discard;      // nothing of the figure reaches further
	for ( int i = 0; i < ${FR_N}; i ++ ) {
		vec3 a = frC[ i * 2 ].xyz, ba = frC[ i * 2 + 1 ].xyz - a, oa = vW - a; float r = frC[ i * 2 ].w;
		float bb = dot( ba, ba ), bd = dot( ba, L ), bo = dot( ba, oa ), od = dot( L, oa );
		float h = clamp( ( bo - bd * od ) / max( 1e-5, bb - bd * bd ), 0.0, 1.0 ), t = max( 0.0, h * bd - od ), d = length( oa + t * L - h * ba ), w = frL.w * t + 0.012;
		float c = clamp( ( r + w - d ) / ( 2.0 * w ), 0.0, 1.0 ); s *= 1.0 - c * c * ( 3.0 - 2.0 * c ) * min( 1.0, 1.25 * r / w );
	}
	float o = frOcc( vW, vec3( 0.0, 0.0, 1.0 ), 1.0 ), e = 1.0 - smoothstep( 0.72, 1.0, length( vW.xy - frAt.xy ) / frAt.z ); e *= 1.0 - smoothstep( 0.9, 1.25, length( q - sd * clamp( dot( q, sd ) / max( 1e-4, dot( sd, sd ) ), 0.0, 1.0 ) ) );
	gl_FragColor = vec4( 0.0, 0.0, 0.0, ( 1.0 - ( 1.0 - frD.x * ( 1.0 - o ) ) * ( 1.0 - frD.y * ( 1.0 - s ) ) ) * e );
}`}); const q = new T.Mesh(new T.PlaneGeometry(1, 1), m); q.renderOrder = 1; q.onBeforeRender = () => {}; return q;
}
// S: the walk; the light comes from the lamps of the room, out of doors from the sun
function frFloorAt(q, S, x, y, z){
  const u = q.material.uniforms, L = u.frL.value, V = S && dvS(S), B = V && V.lB, r = 1.5; q.scale.set(r * 2, r * 2, 1); q.position.set(x, y, z); u.frAt.value.set(x, y, r); L.set(0.12, -0.08, 1, 0.42); u.frD.value.set(0.66, 0.42);
  if(S && S.walk){ let on = false; if(B){ const i = Math.floor((x - B.x0) / B.c), j = Math.floor((y - B.y0) / B.c), k = (j * B.w + i) * 4; if(i >= 0 && j >= 0 && i < B.w && j < B.h && B.D[k + 3] > 0){ on = true; L.set(B.D[k] * 0.6, B.D[k + 1] * 0.6, Math.max(0.5, B.D[k + 2]), 0.36); } } if(!on && !(S.walk.room && S.walk.room.top) && S.sun && V.tm !== "night"){ const a = S.sun.position, b = S.sun.target.position; L.set(a.x - b.x, a.y - b.y, Math.max(0.2, a.z - b.z), 0.025); u.frD.value.set(0.5, 0.5); } }
  const l = Math.hypot(L.x, L.y, L.z) || 1; L.x /= l; L.y /= l; L.z /= l; if(L.w < 0.1){ const h = Math.min(4, 1.9 * Math.hypot(L.x, L.y) / Math.max(0.2, L.z)); q.scale.set((h + 1) * 2, (h + 1) * 2, 1); u.frAt.value.z = h + 1; }
}

// ── Dressing ────────────────────────────────────────────────────────────────
function frDress(me, F, o){
  const T = THREE, lite = o && o.lite, c = me.cfg, G = new Map(), O = frNear(me.S.map(s => ({P:s.P, N:s.N, V:s.V, I:s.I, no:/zip|pull|logo|name|cargo|pk/.test(s.m.name)})), 0.05);
  me.S.forEach((s, k) => { const g = s.m.geometry, n = s.V.length, C = new Float32Array(n * 3), skin = s.k === "skin" || s.k === "skin2"; for(let i = 0; i < n; i++){ const a = O[k][s.V[i]]; C[i * 3] = skin ? Math.pow(a, 0.8) : a; C[i * 3 + 1] = skin ? Math.pow(a, 1.1) : a; C[i * 3 + 2] = skin ? Math.pow(a, 1.2) : a; } g.setAttribute("color", new T.BufferAttribute(C, 3)); G.set(s.k, 1); });
  Object.keys(me.M).forEach(k => { const m = me.M[k]; if(G.has(k)) m.vertexColors = true; if(!m.isMeshStandardMaterial) return; m.userData.fr = 1; m.userData.frS = k === "skin" || k === "skin2" ? 1 : 0; });
  me.H.g.traverse(e => { if(e.isMesh && e.material.vertexColors && !e.geometry.attributes.color){ e.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(e.geometry.attributes.position.count * 3).fill(1), 3)); } });
  const tex = (cv, k, m) => { const t = new T.CanvasTexture(cv); t.flipY = false; t.wrapS = T.RepeatWrapping; if(o && o.max) t.anisotropy = Math.min(8, o.max); m.userData.frT = t; m.userData.frK = k; };
  me.S.forEach(s => { const arm = s.m.name === "me-arm", slv = /^me-(tee|bibtee)$/.test(s.m.name); if(!arm && !slv) return; const k = arm ? "arm" : s.m.name.slice(3), P0 = _fgPts(F, k), W = new Float32Array(s.P.length); s.mp.forEach((p, j) => { if(p >= 0) for(let e = 0; e < 3; e++) W[p * 3 + e] = P0[j * 3 + e]; }); const a = _frArm(W, s.V); s.m.geometry.setAttribute("frA", new T.BufferAttribute(a, 4)); if(slv){ let hem = 0; for(let i = 0; i < a.length; i += 4) if(a[i + 3] > 0.5) hem = Math.max(hem, a[i + 2]); hem = Math.min(0.49, Math.round(hem * 100) / 100); if(!lite) tex(_frSlvPic(hem), new T.Vector3(0.015, 0, 2), me.M.top); } else if(!lite) tex(_frArmPic(_fgHex(_fgHr(c)), c.beard === "none" && !c.ph ? 0.3 : 1), new T.Vector3(0.0016, 1, 1), me.M.skin2); });
  const f = () => { if(me._bt !== me.p || me._bx !== me.g.matrixWorld.elements[12] || me._by !== me.g.matrixWorld.elements[13] || me._ba !== me.g.matrixWorld.elements[0] || _frU.me !== me){ frBars(me); _frU.me = me; me._bt = me.p; me._bx = me.g.matrixWorld.elements[12]; me._by = me.g.matrixWorld.elements[13]; me._ba = me.g.matrixWorld.elements[0]; } }; me.g.traverse(e => { if(e.isMesh) e.onBeforeRender = f; }); me.bars = f; return me;
}
