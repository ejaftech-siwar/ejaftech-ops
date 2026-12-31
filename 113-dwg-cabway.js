// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — the way of a cable (v367)
//
//  A cable drawn from a device straight to its panel is one slanted line. On
//  the plan that is a quick sketch; in 3D it hung across the room like a
//  string. A cable is laid along the walls and square to them, so that is how
//  it is shown: up from the panel, along its wall, then square to the device,
//  beside the others and never through them. The drawing itself is not changed;
//  "Along the walls" in the panel of a cable writes the way into the drawing,
//  with its true length.
//
//  Used by 47 (cables in 3D), 28 (the corner of a new cable, the panel of a
//  cable) and 96 (the way of a cable in the walk).
// ═══════════════════════════════════════════════════════════════════════════
const CW_TOL = 0.06;       // so far off its axis a leg still counts as straight, in metres
const CW_LANE = 0.042;     // cables that share a way lie so far apart
const _cwOut = k => /^(ugr_|site_|dt_|rd_|pk_|pole)/.test(k || "");
// Cables that keep the way they are drawn: pipes, buried ones, those in a conduit, those of the grounds
function dwCwKeeps(c, d, I, Tr){
  const T = DW_CABLES[c.t] || {}; if(T.pipe || c.cv || c.gr || Number(c.z) < 0 || (c.pts || []).length < 4) return true;      // v371: a cable drawn as a curve too
  if((c.tr || []).some(id => /^(conduit|trench)$/.test((Tr.get(id) || {}).t || ""))) return true;
  return [c.from, c.to].some(id => { const it = I.get(id); return it && (_cwOut(it.k) || (it.p || {}).pole); });
}
// The walls of the drawing as lines: [ax, ay, bx, by, dx, dy, half its thickness, length], in drawing units
function _cwWalls(d){ if(!(d.walls || []).length || typeof dwArchModel !== "function") return []; return dwArchModel(d).recs.map(r => [r.w.a[0], r.w.a[1], r.w.b[0], r.w.b[1], r.dir[0], r.dir[1], (r.T || 0.2 * (dwUpm(d) || 1)) / 2, Math.hypot(r.w.b[0] - r.w.a[0], r.w.b[1] - r.w.a[1])]); }
function _cwDist(w, x, y){ const t = Math.max(0, Math.min(w[7], (x - w[0]) * w[4] + (y - w[1]) * w[5])); return Math.hypot(x - w[0] - t * w[4], y - w[1] - t * w[5]); }
// The direction of the walls round two points: the longest near ones decide. null: it is outside a building
function _cwAxis(W, d, A, B, u){
  let q = null, m = 0, near = 1e9; W.forEach(w => { const e = Math.min(_cwDist(w, A[0], A[1]), _cwDist(w, B[0], B[1])), v = Math.min(w[7], 12 * u) / (u + e); near = Math.min(near, e); if(v > m){ m = v; q = w; } });
  if(!q) return null; if(near > 3 * u && typeof dwRoomOfPt === "function" && !dwRoomOfPt(d, A[0], A[1]) && !dwRoomOfPt(d, B[0], B[1])) return null; return [q[4], q[5]];
}
function _cwCross(W, P, Q){
  let n = 0; const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy); if(L < 1e-9) return 0;
  W.forEach(w => {
    const k = dx * w[5] - dy * w[4]; if(Math.abs(k) < 1e-6 * L){ const s = Math.abs((P[0] - w[0]) * w[5] - (P[1] - w[1]) * w[4]); if(s > w[6] * 0.9) return; const a = (P[0] - w[0]) * w[4] + (P[1] - w[1]) * w[5], b = (Q[0] - w[0]) * w[4] + (Q[1] - w[1]) * w[5]; if(Math.min(Math.max(a, b), w[7]) - Math.max(Math.min(a, b), 0) > w[6]) n += 4; return; }      // it would run inside the wall
    const t = ((w[0] - P[0]) * w[5] - (w[1] - P[1]) * w[4]) / k, s = ((w[0] - P[0]) * dy - (w[1] - P[1]) * dx) / k; if(t > 1e-6 && t < 1 - 1e-6 && s >= 0 && s <= w[7]) n++;
  }); return n;
}
// The corner of a slanted leg A to B, or null when it is straight enough. na, nb: which way a wall looks that carries that end
function dwCwCorner(d, A, B, o){
  o = o || {}; const u = o.u || dwUpm(d) || 1, W = o.W || _cwWalls(d), ax = o.na ? [-o.na[1], o.na[0]] : o.nb ? [-o.nb[1], o.nb[0]] : _cwAxis(W, d, A, B, u); if(!ax) return null;
  const vx = B[0] - A[0], vy = B[1] - A[1], a = vx * ax[0] + vy * ax[1], b = -vx * ax[1] + vy * ax[0]; if(Math.abs(a) < CW_TOL * u || Math.abs(b) < CW_TOL * u) return null;
  const C = [[A[0] + a * ax[0], A[1] + a * ax[1]], [A[0] - b * ax[1], A[1] + b * ax[0]]], off = (p, q, n) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return n ? Math.abs((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) / l : 0; };
  const S = C.map((c, i) => 3 * off(A, c, o.na) + 3 * off(c, B, o.nb) + 0.6 * (_cwCross(W, A, c) + _cwCross(W, c, B)) + (o.pre ? 0.4 * off(A, c, [-o.pre[1], o.pre[0]]) : 0) - (o.use ? 0.5 * (o.use(A, c) + o.use(c, B)) : 0) + i * 0.01); return S[0] <= S[1] ? C[0] : C[1];
}
function _cwTidy(P, e){ const o = []; P.forEach(p => { const n = o.length; if(n && Math.hypot(p[0] - o[n - 1][0], p[1] - o[n - 1][1]) < e) return; if(n > 1){ const a = o[n - 2], b = o[n - 1], l = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, k = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l, t = (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]); if(k < e && t > 0) o.pop(); } o.push(p); }); return o; }
// The points of a cable with its corners. ends: the places on the wall of its two ends, [x, y, nx, ny] or null
function dwCwPts(c, d, o){
  o = o || {}; const u = o.u || dwUpm(d) || 1, W = o.W || _cwWalls(d), E = o.ends || [null, null], P = []; for(let i = 0; i < c.pts.length; i += 2) P.push([c.pts[i], c.pts[i + 1]]);
  const n = P.length, nr = e => e && e.length > 3 ? [e[2], e[3]] : null; if(E[0]) P[0] = [E[0][0], E[0][1]]; if(E[1]) P[n - 1] = [E[1][0], E[1][1]];
  const R = [P[0]]; let pre = null; for(let i = 1; i < n; i++){ const A = R[R.length - 1], B = P[i], k = dwCwCorner(d, A, B, {u, W, na:i === 1 ? nr(E[0]) : null, nb:i === n - 1 ? nr(E[1]) : null, pre, use:o.use}); if(k) R.push(k); R.push(B); const a = R[R.length - 2], l = Math.hypot(B[0] - a[0], B[1] - a[1]); if(l > 1e-9) pre = [(B[0] - a[0]) / l, (B[1] - a[1]) / l]; }
  return _cwTidy(R, 0.004 * u);
}
// Where a cable ends at a device of a wall: the point at the wall and the way the wall looks
// v376: an outlet stays where it was drawn (84); the wall it is on: [x, y, out of the wall x, y]
function _cwOutlet(it, d){
  if(it.k !== "net_dp" && it.k !== "net_mu" || typeof _dwOwWall !== "function") return null; const u = dwUpm(d); if(!(u > 0)) return null;
  const W = _dwOwWall(d, Number(it.x) || 0, Number(it.y) || 0, (Number(it.a) || 0) * Math.PI / 180, 0.12 * u, 0); if(!W) return null; const P = _dwaPt(W.r, W.t, W.v); return [P[0] + W.n[0] * 0.02 * u, P[1] + W.n[1] * 0.02 * u, W.n[0], W.n[1]];
}
function _cwEnd(it, d){ if(!it || typeof dwOwEnd !== "function") return null; const q = dwOwEnd(it, d); if(!q) return _cwOutlet(it, d); const K = dwKind(it.k), F = K.cam ? dwOwCam(it, d) : dwOwFit(it, d), n = F && (F.n || F.W && F.W.n); return n ? [q[0], q[1], n[0], n[1]] : [q[0], q[1]]; }
// Which way the cables of a device lie side by side: along the wall it hangs on or stands at, else along its own width (v375). null: they all go to its middle
function _cwFan(it, W, u, e){
  if(e) return e.length > 3 ? [-e[3], e[2]] : null; const K = dwKind(it.k); if(!K || K.rack || K.cam || K.pole || K.door || K.under || typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(it.k)) return null;
  const x = Number(it.x) || 0, y = Number(it.y) || 0, a = (Number(it.a) || 0) * Math.PI / 180; let b = null, m = 0.5 * u; W.forEach(w => { const l = _cwDist(w, x, y) - w[6]; if(l < m){ m = l; b = w; } }); return b ? [b[4], b[5]] : [-Math.sin(a), Math.cos(a)];
}
// All cables of a drawing as they are laid: cable → {P: [[x, y]…], n: its lane, sq: it was given corners}
function dwCwLay(d){
  const out = new Map(), u = dwUpm(d) || 1, W = _cwWalls(d), I = new Map((d.items || []).map(i => [i.id, i])), Tr = new Map((d.trays || []).map(t => [t.id, t])), L = new Map(), ends = new Map(), key = (a, b) => { let x = b[0] - a[0], y = b[1] - a[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; if(x < -1e-6 || Math.abs(x) <= 1e-6 && y < 0){ x = -x; y = -y; } const s = (a[1] * x - a[0] * y) / u, p = a[0] * x + a[1] * y, q = b[0] * x + b[1] * y; return [Math.round(Math.atan2(y, x) * 57.3) % 180, Math.round(s / 0.05), Math.min(p, q), Math.max(p, q)]; };
  const on = (a, b, f) => { const k = key(a, b); if(k[3] - k[2] < 0.05 * u) return; for(let j = -1; j < 2; j++) (L.get(k[0] + "|" + (k[1] + j)) || []).forEach(q => { if(Math.min(q[1], k[3]) - Math.max(q[0], k[2]) > 0.05 * u) f(q[2]); }); }, use = (a, b) => { let y = 0; on(a, b, () => { y = 1; }); return y; };
  const C = (d.cables || []).filter(c => !dwCwKeeps(c, d, I, Tr)); C.forEach(c => [c.from, c.to].forEach((id, i) => { if(!id || !I.has(id)) return; if(!ends.has(id)) ends.set(id, {n:0, g:0.045, L:[], e:_cwEnd(I.get(id), d)}); const q = ends.get(id); q.n++; q.L.push([c, i]); if(c.cd) q.g = Math.max(q.g, (Number(c.cd.w) || 20) / 1000 + 0.028); }));
  // v375: those that come from the left go in at the left, those from the right at the right, so that none crosses another over its device
  ends.forEach((q, id) => {
    const it = I.get(id); q.t = q.n > 1 ? _cwFan(it, W, u, q.e) : null; if(!q.t) return; q.o = q.e || [Number(it.x) || 0, Number(it.y) || 0]; q.at = new Map();
    q.L.map(([c, i], k) => { const p = c.pts, n = p.length; let v = 0; for(let j = 2; j < n && !v; j += 2){ const m = i ? n - 2 - j : j, s = ((p[m] - q.o[0]) * q.t[0] + (p[m + 1] - q.o[1]) * q.t[1]) / u; if(Math.abs(s) > 0.15) v = s > 0 ? 1 : -1; } return [c, i, v, k]; }).sort((a, b) => a[2] - b[2] || (a[2] > 0 ? b[3] - a[3] : a[3] - b[3])).forEach((s, k) => { const a = q.at.get(s[0]) || []; a[s[1]] = k; q.at.set(s[0], a); });
  });
  C.forEach(c => {
    const E = [c.from, c.to].map((id, i) => { const q = ends.get(id); if(!q || !q.e && !q.t) return null; const e = (q.e || q.o).slice(); if(q.t){ const g = Math.min(q.g, (q.g > 0.045 ? 0.4 : 0.3) / q.n) * u, s = (q.at.get(c)[i] - (q.n - 1) / 2) * g; e[0] += q.t[0] * s; e[1] += q.t[1] * s; } return e; });      // side by side where several come down to one device
    const P = dwCwPts(c, d, {u, W, ends:E, use}); if(P.length < 2) return; const bad = new Set(); let n = 0; for(let i = 1; i < P.length; i++) on(P[i - 1], P[i], k => bad.add(k)); while(bad.has(n)) n++; n = Math.min(n, 7);
    for(let i = 1; i < P.length; i++){ const k = key(P[i - 1], P[i]), t = k[0] + "|" + k[1]; if(!L.has(t)) L.set(t, []); L.get(t).push([k[2], k[3], n]); } out.set(c, {P, n, ends:E, sq:P.length !== c.pts.length / 2});
  }); return out;
}
// Does a cable of the drawing have a slanted leg inside the building?
function dwCwSlant(c, d){ const I = new Map((d.items || []).map(i => [i.id, i])), Tr = new Map((d.trays || []).map(t => [t.id, t])); if(dwCwKeeps(c, d, I, Tr) || (c.tr || []).length || c.xf) return false; const W = _cwWalls(d), u = dwUpm(d) || 1; if(!W.length) return false; for(let i = 2; i < c.pts.length; i += 2) if(dwCwCorner(d, [c.pts[i - 2], c.pts[i - 1]], [c.pts[i], c.pts[i + 1]], {W, u})) return true; return false; }
// Writes the way along the walls into the drawing: one cable, or all
window.dwCwSquare = function(all){
  const E = _dwE, d = E && E.d; if(!E || !E.canEdit) return; const s = _dwSelObj(), L = (all ? d.cables : s ? [s] : []).filter(c => dwCwSlant(c, d)); if(!L.length) return toast("Already along the walls"); const n0 = L.reduce((a, c) => a + dwCableLen(c, d).total, 0); dwEdBegin();
  const lay = dwCwLay(Object.assign({}, d, {cables:d.cables.map(c => c)})), u = dwUpm(d) || 1; L.forEach(c => { const I = d.items.find(i => i.id === c.from), J = d.items.find(i => i.id === c.to), q = lay.get(c), nr = e => e && e.length > 3 ? [0, 0, e[2], e[3]] : null, at = (e, x, y) => { const r = nr(e); return r ? [x, y, r[2], r[3]] : null; }, p = c.pts, n = p.length; const P = dwCwPts(c, d, {u, ends:[I && q ? at(q.ends[0], p[0], p[1]) : null, J && q ? at(q.ends[1], p[n - 2], p[n - 1]) : null]}); c.pts = P.flatMap(v => [dwRound(v[0], 4), dwRound(v[1], 4)]); });
  dwEdChanged(); dwEdPanel(); const n1 = L.reduce((a, c) => a + dwCableLen(c, d).total, 0); toast(`${L.length === 1 ? L[0].tag || "Cable" : L.length + " cables"} laid along the walls${dwUpm(d) ? `, ${dwFmtLen(n0)} \u2192 ${dwFmtLen(n1)} m to order` : ""}`);
};
function dwCwHTML(c){ const E = _dwE, d = E && E.d; if(!E || !E.canEdit || !dwCwSlant(c, d)) return ""; const n = d.cables.filter(q => dwCwSlant(q, d)).length; return `<div class="dw-sec"><div class="dw-note">A leg of this cable is slanted. In 3D it is shown along the walls; its length here is still that of the straight line.</div><div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwCwSquare()">Along the walls</button>${n > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCwSquare(1)">All ${n} cables</button>` : ""}</div></div>`; }
// The corner that a new cable gets when it is ended on a device with the angle lock at 90°
function dwCwNew(d, pts, p){ const n = pts.length; if(n < 2 || (DW_CABLES[_dwE.cableType] || {}).pipe) return null; return dwCwCorner(d, [pts[n - 2], pts[n - 1]], p, {pre:n > 3 ? (() => { const x = pts[n - 2] - pts[n - 4], y = pts[n - 1] - pts[n - 3], l = Math.hypot(x, y) || 1; return [x / l, y / l]; })() : null}); }
Object.assign(window, {dwCwLay, dwCwPts, dwCwCorner, dwCwSlant, dwCwHTML, dwCwNew});
// While walking: cables and gas pipes are put on and off in View, and stay so when one leaves
const _cwBar0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
  _cwBar0(S, put, btn, tx); if(!S.walk || S.bl) return; const C = S.d.cables || [], pp = c => !!(DW_CABLES[c.t] || {}).pipe, off = !!S.walk.mr, L = [["cab", "Cables", C.some(c => !pp(c)) || (S.d.trays || []).length > 0], ["pipe", "Gas pipes", C.some(pp)]].filter(q => q[2]); if(!L.length) return;
  put("view", tx("Show")); L.forEach(([k, t]) => put("view", btn(S.opt[k] !== false, `dwCwShow('${k}')`, t, {off})));
};
window.dwCwShow = function(k){ const S = _dw3; if(!S || !S.walk || S.walk.mr) return; dw3dOpt(k); if(S.walk && S.walk.was) S.walk.was.opt[k] = S.opt[k]; };
