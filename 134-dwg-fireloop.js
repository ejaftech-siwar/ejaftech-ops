// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — the loops of a fire alarm panel (v375)
//
//  The cables of the detectors were drawn one by one, each as it came: often a
//  star from the panel, with no number, no order and no way back. An addressable
//  panel works with loops: one cable leaves the panel, goes from device to
//  device and comes back, so that one break loses nothing.
//   · "Wire the loop" lays it: the shortest way round past the chosen devices,
//     square to the walls, through as few walls as it can, beside the other
//     devices and not over them, and back. Too many devices make several loops.
//   · Each device gets its loop and its address along the cable and, where one
//     is due, a short-circuit isolator.
//   · On the plan: a heavier line with its direction on it, "L1 A" and "L1 B"
//     at the panel, one line of words for the whole loop, and the loop and the
//     address under the number of each device.
//   · A schedule in the order of the cable for the sheets and for Excel, what
//     there is to order, and checks: an open loop, a star, a spur, an address
//     used twice, too many devices without an isolator, too long a cable.
//   · Loops drawn by hand are read from the drawing and shown the same way.
//   · A device that is moved takes its cables along, one that is deleted leaves
//     the loop closed, and a new one goes into the loop with one tap.
//  Warnings only, never a block. The sizes of a loop are confirmed by the maker
//  of the panel.
//
//  A cable of a loop is a normal cable of the drawing with fl: {l: the loop,
//  p: the panel, i: its place in the loop, h: the points it was laid with}.
//  cd: {m, w}: it lies in a conduit of its own.
//
//  Wraps dwCablePrims, dwItemPrims (27, 71, 85), dwEdChanged, dwEdRenderSel (28),
//  dwRkItemHTML (41), dwMepCableHTML (33), dwRtPaletteHTML (47), dwCbAcc,
//  dwCbAllChecks (45), dwGsSheetPages, dwGsPaint, dwGsMenuItems, dwGsSheets,
//  dwGsBoq (46) and dwLegendRows (29).
// ═══════════════════════════════════════════════════════════════════════════
// max: devices on one loop unless something else is typed · iso: an isolator every so many · wall, sym, other, share, bend: what a way costs
// for each wall it goes through, fire device or other symbol it passes over, metre it shares with another leg and corner it has, in metres of
// cable; cross, name, num: for each leg it crosses and each name of a room or number of a device it runs over; out: for each metre outside the building · ohm: 1.5 mm² copper, one core, per km · far: the longest loop most panels take, m · en54: no more devices than this between two isolators
const DW_FL = {max:100, iso:20, wall:2.2, sym:3, other:0.8, share:0.9, bend:0.35, cross:0.6, name:0.6, num:0.35, out:2, ohm:12.1, far:2000, en54:32};
const DW_FL_CD = {"":"Clips", "pvc|20":"Red PVC conduit \u00D820", "pvc|25":"Red PVC conduit \u00D825", "emt|20":"Red EMT conduit \u00D820", "gi|20":"Red GI conduit \u00D820"};
const _flIs = it => !!it && it.k !== "fa_panel" && (dwKind(it.k) || {}).sys === "fa";
const _flPn = it => !!it && it.k === "fa_panel";
const _flC = c => !!c && dwCbFam(c.t) === "fr" && (c.pts || []).length >= 4;
const _flNum = v => { const n = parseInt(String(v == null ? "" : v).replace(/^\D+/, ""), 10); return n > 0 ? n : 0; };
const _fl2 = n => n < 10 ? "0" + n : String(n);
const _flPl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ════════════════════════════════════════════════════════════════════════════
//  1 · THE LOOPS OF A DRAWING, READ FROM ITS CABLES
// ════════════════════════════════════════════════════════════════════════════
// dwFlModel(d) → {P: [{id, it, far, L}] the panels, L: [{n, pn, legs: [{c, a, b, rev}], D: [ids in the order of the cable], sp: [spurs], closed, fl: laid by the
// tool}] all loops, leg: cable id → {L, i}, at: device id → {L, i, sp}, star: [{pn, D}] devices that have a cable each, off: [devices on no cable]}
// Read once for everything that is painted in one go
const _flMem = new WeakMap(); let _flTick = 0, _flWait = false;
function dwFlModel(d){
  const s = (d.items || []).length + "|" + (d.cables || []).length, m = _flMem.get(d); if(m && m.k === _flTick && m.s === s) return m.M;
  const M = _flRead(d); _flMem.set(d, {k:_flTick, s, M}); if(!_flWait){ _flWait = true; Promise.resolve().then(() => { _flTick++; _flWait = false; }); } return M;
}
// The panel on another floor to which a cable goes
function _flFar(c, d){ if(!c.xf || !c.xf.it || typeof dwBldXfOf !== "function") return null; const q = dwBldXfOf(c, d); return q && _flPn(q.it) ? {id:q.it.id, it:q.it, o:q.o} : null; }
function _flRead(d){
  const I = new Map((d.items || []).map(i => [i.id, i])), N = new Map(), F = new Map(), node = id => { let n = N.get(id); if(!n) N.set(id, n = {id, e:[]}); return n; }, isP = id => F.has(id) || _flPn(I.get(id)), oth = (e, id) => e.a === id ? e.b : e.a;
  const M = {P:[], L:[], leg:new Map(), at:new Map(), star:[], off:[]}, fine = it => it && (_flIs(it) || _flPn(it)) ? it.id : "";
  (d.cables || []).forEach(c => { if(!_flC(c)) return; const a = fine(I.get(c.from)); let b = fine(I.get(c.to)); if(a && !b){ const q = _flFar(c, d); if(q){ b = "X:" + q.id; F.set(b, q); } } if(!a || !b || a === b) return; const e = {c, a, b}; node(a).e.push(e); node(b).e.push(e); });
  (d.items || []).filter(_flPn).forEach(it => M.P.push({id:it.id, it, far:null, L:[]})); F.forEach((q, id) => M.P.push({id, it:q.it, far:q.o, L:[]}));
  const used = new Set(), rk = e => e.c.fl ? (Number(e.c.fl.l) || 0) * 1000 + (Number(e.c.fl.i) || 0) : 1e7, vote = L => { const m = new Map(); L.forEach(v => { if(v) m.set(v, (m.get(v) || 0) + 1); }); return ([...m].sort((a, b) => b[1] - a[1])[0] || [0])[0]; }, ad = id => _flNum((I.get(id).p || {}).addr);
  // along the cable from one end of a chain: where it comes back to the panel it is a loop, else the longest way out is the chain and the rest hangs on it
  const walk = (pn, e0, s) => {
    const from = new Map([[s, null]]), D0 = new Map([[s, 0]]), Q = [s]; let end = null;
    while(Q.length && !end){ const v = Q.shift(); for(const e of N.get(v).e){ if(e === e0 || used.has(e)) continue; const w = oth(e, v); if(pn && w === pn.id){ end = {v, e}; break; } if(isP(w) || from.has(w)) continue; from.set(w, {v, e}); D0.set(w, D0.get(v) + 1); Q.push(w); } }
    const L = []; let v = end ? end.v : [...D0].sort((a, b) => b[1] - a[1])[0][0]; if(end) L.push({c:end.e.c, e:end.e, a:v, b:pn.id}); while(from.get(v)){ const f = from.get(v); L.unshift({c:f.e.c, e:f.e, a:f.v, b:v}); v = f.v; } if(e0) L.unshift({c:e0.c, e:e0, a:pn.id, b:s});
    L.forEach(l => used.add(l.e)); const D = L.map(l => l.b).filter(id => !isP(id)); if(!pn && L.length) D.unshift(L[0].a); const sp = [], seen = new Set(D);
    D.forEach(at => { const W = [at]; while(W.length){ const x = W.shift(); N.get(x).e.forEach(e => { if(used.has(e)) return; const w = oth(e, x); if(isP(w)) return; used.add(e); sp.push({c:e.c, a:x, b:w, at}); if(!seen.has(w)){ seen.add(w); W.push(w); } }); } });
    return {pn, legs:L, D, sp, closed:!!end, fl:L.some(l => l.c.fl)};
  };
  const put = (P, G) => { const L = G.legs, f = L.map(l => l.c.fl && Number(l.c.fl.i)), w = f.filter(v => v != null); G.n = vote(L.map(l => l.c.fl && Number(l.c.fl.l))) || vote(G.D.map(id => _flNum((I.get(id).p || {}).loop))); const A = G.D.map(ad).filter(Boolean);
    if(G.closed && (w.length > 1 ? w[0] > w[w.length - 1] : A.length > 1 && A[0] > A[A.length - 1])){ L.reverse().forEach(l => { const a = l.a; l.a = l.b; l.b = a; }); G.D.reverse(); } L.forEach(l => { l.rev = l.c.from !== l.a; }); P.L.push(G); M.L.push(G); };
  M.P.forEach(P => {
    const n = N.get(P.id), one = []; if(!n) return; n.e.slice().sort((a, b) => rk(a) - rk(b)).forEach(e => { if(used.has(e)) return; const s = oth(e, P.id); if(isP(s)){ used.add(e); return; } const G = walk(P, e, s); if(!G.closed && G.D.length + G.sp.length < 2 && !G.fl) one.push(G); else put(P, G); });
    if(one.length === 1) put(P, one[0]); else if(one.length) M.star.push({pn:P, D:one.map(G => G.D[0]), legs:one.map(G => G.legs[0].c)});
    const nx = new Set(P.L.map(G => G.n).filter(Boolean)); P.L.forEach(G => { if(!G.n){ let k = 1; while(nx.has(k)) k++; nx.add(k); G.n = k; } }); P.L.sort((a, b) => a.n - b.n);
  });
  // cables from device to device that reach no panel
  N.forEach(n => { if(isP(n.id) || !n.e.some(e => !used.has(e))) return; const far = [n.id], seen = new Set(far); let s = n.id; while(far.length){ const v = far.shift(); s = v; N.get(v).e.forEach(e => { const w = oth(e, v); if(!used.has(e) && !isP(w) && !seen.has(w)){ seen.add(w); far.push(w); } }); } const G = walk(null, null, s); if(G.legs.length){ G.n = 0; G.legs.forEach(l => { l.rev = l.c.from !== l.a; }); M.L.push(G); } });
  M.L.forEach(G => { G.legs.forEach((l, i) => M.leg.set(l.c.id, {L:G, i})); G.D.forEach((id, i) => { if(!M.at.has(id)) M.at.set(id, {L:G, i}); }); G.sp.forEach(s => { M.leg.set(s.c.id, {L:G, i:-1}); if(!M.at.has(s.b)) M.at.set(s.b, {L:G, i:-1, sp:1}); }); });
  M.star.forEach(S => S.D.forEach(id => M.at.set(id, {star:S}))); M.off = (d.items || []).filter(it => _flIs(it) && !M.at.has(it.id)); return M;
}
// What is seen as a loop: one that comes back, or one the tool laid
const _flShow = G => !!G && !!G.pn && (G.closed || G.fl);
function dwFlLen(G, d){ const o = {ok:true, to:0, m:0, sp:0}; G.legs.concat(G.sp).forEach((l, i) => { const L = dwCableLen(l.c, d); if(!L.ok) o.ok = false; o.to += L.total; o.m += L.plan + L.vert; if(i >= G.legs.length) o.sp += L.plan + L.vert; }); o.r = 2 * DW_FL.ohm * (o.m - o.sp) / 1000; return o; }
const _flNm = G => `${G.closed ? "Loop" : "Circuit"} ${G.n}`;      // one that does not come back is a circuit of a conventional panel, or a loop that is not finished
const _flPnNm = P => (P && P.it && (P.it.tag || "Panel")) || "no panel";
// The loop and the address of a device as they are written under its number
function dwFlAdr(it, d){ if(!it || !it.p || !it.p.addr || !_flIs(it) || (d && d.faAdr === false)) return ""; const p = it.p, a = String(p.addr).trim(), l = String(p.loop == null ? "" : p.loop).trim(); return a ? (l ? l + "/" : "") + (/^\d$/.test(a) ? "0" + a : a) : ""; }

// ════════════════════════════════════════════════════════════════════════════
//  2 · THE WAY OF A LOOP
// ════════════════════════════════════════════════════════════════════════════
// n places, 0 is the panel, C(i, j) the way between two in metres → their order from 0. open: it need not come back
function _flTour(n, C, open, most){
  if(n < 3) return n === 2 ? [0, 1] : [0]; const K = open ? n + 1 : n, c = open ? (i, j) => i === n ? (j ? 0 : -1e6) : j === n ? (i ? 0 : -1e6) : C(i, j) : C, T = [0], left = new Uint8Array(n).fill(1); left[0] = 0;      // open: a last place that costs nothing and stands beside the panel
  for(let k = 1; k < n; k++){ const a = T[k - 1]; let b = -1, m = Infinity; for(let j = 1; j < n; j++) if(left[j]){ const v = C(a, j); if(v < m){ m = v; b = j; } } T.push(b); left[b] = 0; } if(open) T.push(n);
  for(let go = true, p = 0; go && p < (most || 60); p++){
    go = false;
    for(let i = 0; i < K - 1; i++) for(let j = i + 2; j < K; j++){ const a = T[i], b = T[i + 1], e = T[j], f = T[(j + 1) % K]; if(f === a) continue; if(c(a, e) + c(b, f) < c(a, b) + c(e, f) - 1e-6){ for(let x = i + 1, y = j; x < y; x++, y--){ const t = T[x]; T[x] = T[y]; T[y] = t; } go = true; } }      // a stretch the other way round
    for(let s = 3; s > 0; s--) for(let i = 1; i + s <= K; i++){      // one to three places to somewhere else
      const a = T[i - 1], b = T[i], e = T[i + s - 1], f = T[(i + s) % K], g = c(a, b) + c(e, f) - c(a, f); if(g < 1e-6) continue; let best = 1e-6, at = -1, rv = false;
      for(let j = 0; j < K; j++){ if(j >= i - 1 && j < i + s) continue; const x = T[j], y = T[(j + 1) % K], w = c(x, y), p0 = g - (c(x, b) + c(e, y) - w), p1 = g - (c(x, e) + c(b, y) - w); if(p0 > best){ best = p0; at = j; rv = false; } if(p1 > best){ best = p1; at = j; rv = true; } }
      if(at >= 0){ const S = T.splice(i, s); if(rv) S.reverse(); T.splice((at > i ? at - s : at) + 1, 0, ...S); go = true; }
    }
  }
  if(!open) return T; const L = T.filter(v => v !== n); return T[1] === n ? [0].concat(L.slice(1).reverse()) : L;
}
// The devices of one long round in k loops of about the same size, cut where the step is long
function _flSplit(T, k, C, max){
  const n = T.length, out = []; let a = 0;
  for(let j = 1; j <= k; j++){ let b = j === k ? n : Math.round(j * n / k); if(j < k){ const w = Math.floor(n / k * 0.12); let m = -1, at = b; for(let q = b - w; q <= b + w; q++){ if(q <= a || q >= n || q - a > max || n - q > (k - j) * max) continue; const v = C(T[q - 1], T[q]); if(v > m){ m = v; at = q; } } b = at; } out.push(T.slice(a, b)); a = b; }
  return out.filter(L => L.length);
}
// Where a cable comes to a device: its middle on the plan; q: a hand's breadth before the wall it hangs on, for counting walls; n: the way out of that wall
function _flAt(it, d, u){ const c = dwItemCenter(it, d); let n = null, q = c; try{ const e = _cwEnd(it, d); if(e && e.length > 3){ n = [e[2], e[3]]; q = [e[0] + e[2] * 0.15 * u, e[1] + e[3] * 0.15 * u]; } }catch(e){} return {id:it.id, it, x:c[0], y:c[1], q, n}; }
// The way between two places in metres, square to the walls, with what each wall on it costs; the walls are counted for near places only
function _flCost(P, W, u){
  const n = P.length; let k = 1, s = 0, m = 0; W.forEach(w => { if(w[7] > m){ m = w[7]; k = w[4]; s = w[5]; } }); const X = P.map(p => p.q[0] * k + p.q[1] * s), Y = P.map(p => -p.q[0] * s + p.q[1] * k), at = (x, y) => [x * k - y * s, x * s + y * k], man = (i, j) => (Math.abs(X[i] - X[j]) + Math.abs(Y[i] - Y[j])) / u;
  if(!W.length || n > 400) return man; const near = P.map((p, i) => new Set(P.map((q, j) => j).filter(j => j !== i).sort((a, b) => man(i, a) - man(i, b)).slice(0, 24))), M = new Float64Array(n * n).fill(-1);
  return (i, j) => { const h = i < j ? i * n + j : j * n + i; if(M[h] >= 0) return M[h]; const l = man(i, j); let w = l / 6; if(near[i].has(j) || near[j].has(i)){ const a = P[i].q, b = P[j].q, c = at(X[j], Y[i]), e = at(X[i], Y[j]); w = Math.min(_cwCross(W, a, c) + _cwCross(W, c, b), _cwCross(W, a, e) + _cwCross(W, e, b)); } return M[h] = l + DW_FL.wall * w; };
}
// One leg from A to B: straight, with a corner, with a step, or round what stands in its way; the cheapest of them.
// o: {d, W walls, u, r radius of a symbol, S [[x, y, cost, id, half as wide, half as high]] symbols and names, G: legs laid before, t: what stands for this one there} · ia, ib: the devices at its ends
function _flWay(A, B, o, ia, ib){
  const {W, u, r} = o; let [k, s] = _cwAxis(W, o.d, A, B, u) || [1, 0]; for(let i = 0; i < 4 && !(k > 0 && Math.abs(s) <= k + 1e-9); i++) [k, s] = [s, -k];
  const F = p => [p[0] * k + p[1] * s, -p[0] * s + p[1] * k], T = p => [p[0] * k - p[1] * s, p[0] * s + p[1] * k], a = F(A), b = F(B), dx = b[0] - a[0], dy = b[1] - a[1], e = 0.03 * u, ak = Math.round(Math.atan2(s, k) * 114.6), C = [];
  if(Math.abs(dx) < e || Math.abs(dy) < e) C.push([a, b]); else { C.push([a, [b[0], a[1]], b], [a, [a[0], b[1]], b]); [0.5, 0.25, 0.75].forEach(t => { const x = a[0] + dx * t, y = a[1] + dy * t; C.push([a, [x, a[1]], [x, b[1]], b], [a, [a[0], y], [b[0], y], b]); }); }
  const side = (q, w) => { C.push([a, [a[0], q], [b[0], q], b]); if(w != null) C.push([a, [w, a[1]], [w, b[1]], b]); }; [1.9, -1.9, 3, -3, 4.4, -4.4].forEach(t => { side(a[1] + t * r, a[0] + t * r); side(b[1] + t * r, b[0] + t * r); });
  const S = o.S.filter(q => { const l = 5 * r + q[4]; return q[0] > Math.min(A[0], B[0]) - l && q[0] < Math.max(A[0], B[0]) + l && q[1] > Math.min(A[1], B[1]) - l && q[1] < Math.max(A[1], B[1]) + l && q[3] !== ia && q[3] !== ib && Math.hypot(q[0] - A[0], q[1] - A[1]) > 0.3 * r && Math.hypot(q[0] - B[0], q[1] - B[1]) > 0.3 * r; }).map(q => { const f = F(q); return [f[0], f[1], q[2], q[4], q[5]]; }), G = o.G.filter(g => g.ak === ak), z3 = 0.3 * r;
  // only what is near can be in the way of the simple ones
  const b0 = [Math.min(a[0], b[0]) - 4.6 * r, Math.min(a[1], b[1]) - 4.6 * r, Math.max(a[0], b[0]) + 4.6 * r, Math.max(a[1], b[1]) + 4.6 * r], K4 = [T([b0[0], b0[1]]), T([b0[2], b0[1]]), T([b0[2], b0[3]]), T([b0[0], b0[3]])], bx = [0, 1].map(i => Math.min(...K4.map(p => p[i]))).concat([0, 1].map(i => Math.max(...K4.map(p => p[i]))));
  let gN = G.filter(g => g.l1 > b0[g.hz] && g.l0 < b0[g.hz + 2] && g.at > b0[1 - g.hz] - r && g.at < b0[3 - g.hz] + r), wN = W.filter(w => Math.min(w[0], w[2]) - w[6] < bx[2] && Math.max(w[0], w[2]) + w[6] > bx[0] && Math.min(w[1], w[3]) - w[6] < bx[3] && Math.max(w[1], w[3]) + w[6] > bx[1]), oN = o.O.length && (K4.some((p, i) => _flOut(o.O, p, K4[(i + 1) % 4]) > 0) || o.O.some(p => { for(let i = 0; i < p.length; i += 2) if(p[i] > bx[0] && p[i] < bx[2] && p[i + 1] > bx[1] && p[i + 1] < bx[3]) return true; return false; })) ? o.O : [];
  let best = null, m = Infinity;
  const test = P => {
    const Q = [P[0]]; for(let i = 1; i < P.length; i++){ const p = P[i], q = Q[Q.length - 1]; if(Math.hypot(p[0] - q[0], p[1] - q[1]) > e || i === P.length - 1) Q.push(p); } if(Q.length > 2 && Math.hypot(Q[Q.length - 1][0] - Q[Q.length - 2][0], Q[Q.length - 1][1] - Q[Q.length - 2][1]) <= e) return;
    let v = DW_FL.bend * (Q.length - 2); for(let i = 1; i < Q.length; i++) v += (Math.abs(Q[i][0] - Q[i - 1][0]) + Math.abs(Q[i][1] - Q[i - 1][1])) / u; if(v >= m) return;
    for(let i = 1; i < Q.length && v < m; i++){
      const p = Q[i - 1], q = Q[i], hz = Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]) ? 0 : 1, l0 = Math.min(p[hz], q[hz]), l1 = Math.max(p[hz], q[hz]), at = p[1 - hz];
      if(i > 1){ const w = Q[i - 2], h = Math.abs(p[0] - w[0]) >= Math.abs(p[1] - w[1]) ? 0 : 1; if(h === hz && (p[hz] - w[hz]) * (q[hz] - p[hz]) < 0) v += 1e3; }      // never back over itself
      S.forEach(z => { const w = z[3 + hz]; if(Math.abs(z[1 - hz] - at) < z[4 - hz] * 1.02 && z[hz] > l0 - w && z[hz] < l1 + w) v += z[2]; });
      gN.forEach(g => { if(g.hz !== hz){ if(g.at > l0 + z3 && g.at < l1 - z3 && at > g.l0 + z3 && at < g.l1 - z3) v += DW_FL.cross; return; } if(Math.abs(g.at - at) > r * 0.55) return; const c = Math.min(g.l1, l1) - Math.max(g.l0, l0); if(c > 0.12 * r) v += 0.5 + DW_FL.share * c / u; });
    }
    if(v >= m) return; let w = 0; const R = Q.map(T); if(oN.length) for(let i = 1; i < R.length && v < m; i++) v += DW_FL.out * _flOut(oN, R[i - 1], R[i]) / u; if(v >= m) return; for(let i = 1; i < R.length; i++) w += _cwCross(wN, R[i - 1], R[i]); v += DW_FL.wall * w; if(v < m){ m = v; best = {Q, R, w}; }
  };
  C.forEach(test); if(Math.abs(dx) + Math.abs(dy) > 8 * r){ const X = [], Y = []; [1.9, -1.9, 3, -3].forEach(t => { X.push(b[0] + t * r, a[0] + t * r); Y.push(b[1] + t * r, a[1] + t * r); }); X.forEach(x => Y.forEach(y => { test([a, [a[0], y], [x, y], [x, b[1]], b]); test([a, [x, a[1]], [x, y], [b[0], y], b]); })); }
  const l0 = (Math.abs(dx) + Math.abs(dy)) / u; if(o.deep && W.length && l0 > 6 && m > l0 + (l0 > 15 ? 4.5 : 7)){
    let f = o.fr.get(ak); if(!f) o.fr.set(ak, f = {W:W.map(w => [...F([w[0], w[1]]), ...F([w[2], w[3]]), w[6]]), O:o.O.map(p => { const q = []; for(let i = 0; i < p.length; i += 2) q.push(...F([p[i], p[i + 1]])); return q; }), S:o.S.map(z => [...F(z), z[2], z[4], z[5], z[3]])});
    const P = _flSeek(a, b, f, G, o, ia, ib); if(P && P.length > 1){ gN = G; wN = W; oN = o.O; test(P); }
  }
  const Q = best.Q; for(let i = 1; i < Q.length; i++){ const p = Q[i - 1], q = Q[i], hz = Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]) ? 0 : 1; o.G.push({ak, hz, at:p[1 - hz], l0:Math.min(p[hz], q[hz]), l1:Math.max(p[hz], q[hz]), t:o.t}); }
  return {pts:best.R.flatMap((p, i) => i && i < best.R.length - 1 ? [dwRound(p[0], 4), dwRound(p[1], 4)] : [dwRound((i ? B : A)[0], 4), dwRound((i ? B : A)[1], 4)]), w:best.w};
}
// What is inside: the outline of each building, or the box round the walls where no outline is closed. → [polygons], none where the devices stand outside anyway
function _flInside(d, W, P){
  if(!W.length || !P.length) return []; let O = []; try{ dwArchFaces(d); (dwArchModel(d)._outs || []).slice().sort((a, b) => _dwaArea(a) - _dwaArea(b)).forEach(p => { if(!O.some(q => _dwaInPoly((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, q))) O.push(p); }); }catch(e){}      // the widest first (they turn the other way: less than 0), without those inside another one
  const most = L => P.filter(c => L.some(p => _dwaInPoly(c[0], c[1], p))).length >= 0.9 * P.length; if(O.length && most(O)) return O;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; W.forEach(w => { x0 = Math.min(x0, w[0], w[2]); x1 = Math.max(x1, w[0], w[2]); y0 = Math.min(y0, w[1], w[3]); y1 = Math.max(y1, w[1], w[3]); }); const B = [[x0, y0, x1, y0, x1, y1, x0, y1]]; return most(B) ? B : [];
}
// How much of the way from A to B lies outside
function _flOut(O, A, B){
  const x = B[0] - A[0], y = B[1] - A[1], l = Math.hypot(x, y), T = [0, 1]; if(!O.length || !(l > 0)) return 0; let s = 0;
  O.forEach(p => { for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){ const ex = p[i] - p[j], ey = p[i + 1] - p[j + 1], q = x * ey - y * ex; if(Math.abs(q) < 1e-12) continue; const a = p[j] - A[0], b = p[j + 1] - A[1], t = (a * ey - b * ex) / q, k = (a * y - b * x) / q; if(t > 0 && t < 1 && k >= 0 && k <= 1) T.push(t); } });
  T.sort((a, b) => a - b); for(let i = 1; i < T.length; i++){ const g = T[i] - T[i - 1], m = (T[i] + T[i - 1]) / 2; if(g > 1e-6 && !O.some(p => _dwaInPoly(A[0] + x * m, A[1] + y * m, p))) s += g * l; } return s;
}
// A long way through a building: along the walls and the corridors, beside the cables that are there, through few walls. a, b: the ends in the frame of the walls;
// f: {W walls, O outline, S symbols and names} in that frame; G: legs laid before. The lanes are crossed like streets, and the cheapest way through them is taken (A*)
function _flSeek(a, b, f, G, o, ia, ib){
  const {u, r} = o, z3 = 0.3 * r, g0 = Math.max(0.15 * u, 0.7 * r), m = Math.max(6 * u, 0.25 * (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]))), lo = [0, 1].map(i => Math.min(a[i], b[i]) - m), hi = [0, 1].map(i => Math.max(a[i], b[i]) + m);
  const lanes = i => { const L = [], k = 1 - i, add = (v, w) => { if(v > lo[i] && v < hi[i]) L.push([v, w]); }, over = (p, q) => Math.min(Math.max(p, q), hi[k]) - Math.max(Math.min(p, q), lo[k]);
    f.W.forEach(w => { const l = over(w[k], w[k + 2]), c = (w[i] + w[i + 2]) / 2; if(l > 0.8 * u && Math.abs(w[i] - w[i + 2]) < 0.02 * Math.abs(w[k] - w[k + 2])){ add(c + w[4] + g0, l); add(c - w[4] - g0, l); } }); G.forEach(g => { if(g.hz !== k || g.l1 - g.l0 < 6 * r) return; const l = over(g.l0, g.l1); if(l > 0){ add(g.at + 0.62 * r, l * 0.7); add(g.at - 0.62 * r, l * 0.7); } });
    const sum = new Map(); L.forEach(q => { const h = Math.round(q[0] / z3); sum.set(h, (sum.get(h) || 0) + q[1]); }); L.forEach(q => { q[1] = sum.get(Math.round(q[0] / z3)); }); L.sort((p, q) => q[1] - p[1]); const out = [a[i]]; if(Math.abs(b[i] - a[i]) > 1e-9) out.push(b[i]); for(const q of L){ if(out.length > 51) break; if(out.every(v => Math.abs(v - q[0]) >= z3)) out.push(q[0]); } return out.sort((p, q) => p - q); };
  const X = lanes(0), Y = lanes(1), nx = X.length, ny = Y.length, bin = (P, p) => { let l = 0, h = P.length - 1; while(h - l > 1){ const c = l + h >> 1; if(P[c] <= p) l = c; else h = c; } return l; };
  // what it costs to go from one crossing to the next, along every lane
  const cost = i => { const P = i ? Y : X, n = P.length, k = 1 - i; return (i ? X : Y).map(q => {
    const E = new Float64Array(n), ev = (p, c) => { if(p <= P[0] || p >= P[n - 1]) return; const j = bin(P, p); if(p - P[j] < z3 && j){ E[j] += c / 2; E[j - 1] += c / 2; } else if(P[j + 1] - p < z3 && j < n - 2){ E[j] += c / 2; E[j + 1] += c / 2; } else E[j] += c; }, iv = (p, e, c) => { p = Math.max(p, P[0]); e = Math.min(e, P[n - 1]); if(!(e > p)) return; for(let j = bin(P, p); j < n - 1 && P[j] < e; j++) E[j] += c * (Math.min(e, P[j + 1]) - Math.max(p, P[j])) / u; };
    for(let j = 0; j < n - 1; j++) E[j] = (P[j + 1] - P[j]) / u;
    f.W.forEach(w => { const c0 = w[k], c1 = w[k + 2], e0 = w[i], e1 = w[i + 2]; if(Math.abs(c1 - c0) < 0.02 * Math.abs(e1 - e0)){ if(Math.abs((c0 + c1) / 2 - q) < w[4] + 0.05 * u) iv(Math.min(e0, e1), Math.max(e0, e1), 4); } else if((c0 - q) * (c1 - q) <= 0) ev(e0 + (e1 - e0) * (q - c0) / (c1 - c0), DW_FL.wall); });
    f.S.forEach(z => { if(Math.abs(z[k] - q) < z[4 - i] * 1.02 && z[5] !== ia && z[5] !== ib) ev(z[i], z[2]); }); G.forEach(g => { if(g.hz === i){ if(Math.abs(g.at - q) <= 0.55 * r) iv(g.l0, g.l1, DW_FL.share); } else if(q > g.l0 + z3 && q < g.l1 - z3) ev(g.at, DW_FL.cross); });
    if(f.O.length){ const T = [P[0], P[n - 1]]; f.O.forEach(p => { for(let x = 0, y = p.length - 2; x < p.length; y = x, x += 2){ const c0 = p[y + k], c1 = p[x + k]; if((c0 - q) * (c1 - q) < 0) T.push(p[y + i] + (p[x + i] - p[y + i]) * (q - c0) / (c1 - c0)); } }); T.sort((p, e) => p - e); for(let x = 1; x < T.length; x++){ const c = (T[x] + T[x - 1]) / 2; if(T[x] - T[x - 1] > 1e-6 && !f.O.some(p => _dwaInPoly(i ? q : c, i ? c : q, p))) iv(T[x - 1], T[x], DW_FL.out); } }
    return E; }); };
  const H = cost(0), V = cost(1), N = nx * ny * 2, D = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), at = p => Y.indexOf(p[1]) * nx + X.indexOf(p[0]), s0 = at(a), s1 = at(b), Q = [], h = v => (Math.abs(X[v % nx] - b[0]) + Math.abs(Y[v / nx | 0] - b[1])) / u;
  const push = (c, s) => { let i = Q.length; Q.push(null); while(i){ const p = i - 1 >> 1; if(Q[p][0] <= c) break; Q[i] = Q[p]; i = p; } Q[i] = [c, s]; }, pop = () => { const t = Q[0], e = Q.pop(), n = Q.length; if(n){ let i = 0; for(;;){ let c = 2 * i + 1; if(c >= n) break; if(c + 1 < n && Q[c + 1][0] < Q[c][0]) c++; if(Q[c][0] >= e[0]) break; Q[i] = Q[c]; i = c; } Q[i] = e; } return t; };
  [0, 1].forEach(w => { D[s0 * 2 + w] = 0; push(h(s0), s0 * 2 + w); }); let end = -1;
  while(Q.length){ const [c, s] = pop(), v = s >> 1, w = s & 1; if(v === s1){ end = s; break; } if(c > D[s] + h(v) + 1e-9) continue; const ix = v % nx, iy = v / nx | 0;
    const go = (x, y, k, e) => { if(x < 0 || y < 0 || x >= nx || y >= ny) return; const n = (y * nx + x) * 2 + k, t = D[s] + e + (k !== w && v !== s0 ? DW_FL.bend + 0.15 : 0); if(t < D[n] - 1e-9){ D[n] = t; from[n] = s; push(t + h(n >> 1), n); } };
    if(ix) go(ix - 1, iy, 0, H[iy][ix - 1]); if(ix < nx - 1) go(ix + 1, iy, 0, H[iy][ix]); if(iy) go(ix, iy - 1, 1, V[ix][iy - 1]); if(iy < ny - 1) go(ix, iy + 1, 1, V[ix][iy]); }
  if(end < 0) return null; const R = []; for(let s = end; s >= 0; s = from[s]){ const v = s >> 1, p = [X[v % nx], Y[v / nx | 0]], n = R.length; if(n > 1 && (Math.abs(R[n - 1][0] - p[0]) < 1e-9 && Math.abs(R[n - 2][0] - p[0]) < 1e-9 || Math.abs(R[n - 1][1] - p[1]) < 1e-9 && Math.abs(R[n - 2][1] - p[1]) < 1e-9)) R[n - 1] = p; else if(!n || Math.hypot(R[n - 1][0] - p[0], R[n - 1][1] - p[1]) > 1e-9) R.push(p); } return R.reverse();
}
// What stands on the plan, and the legs that stay: a new leg goes beside them
function _flGround(d, drop){
  const u = dwUpm(d) || 1, r = dwSymR(d), W = _cwWalls(d), S = (d.items || []).filter(it => { const K = dwKind(it.k); return K && !K.under; }).map(it => { const c = dwItemCenter(it, d); return [c[0], c[1], (dwKind(it.k) || {}).sys === "fa" ? DW_FL.sym : DW_FL.other, it.id, r, r]; }), h = dwTxtH(d), o = {d, u, r, W, S, G:[], t:null, deep:1, fr:new Map(), O:_flInside(d, W, (d.items || []).filter(it => _flIs(it) || _flPn(it)).map(it => dwItemCenter(it, d)))};
  (d.items || []).forEach(it => { const K = dwKind(it.k); if(!K || K.under || K.rack || !it.tag) return; const c = dwItemCenter(it, d), L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, w = 0.5 * h * Math.max(2.3, dwTextEm(String(it.tag), true)), t = _flIs(it) ? h : 0.5 * h; S.push([c[0] + L[0] * r + (L[2] === "l" ? w : L[2] === "r" ? -w : 0), c[1] + L[1] * r + (L[3] === "t" ? -t : L[3] === "b" ? t : 0), DW_FL.num, "", w, t]); });
  (d.rooms || []).forEach(q => { const n = String(q.nm || "").trim(); if(n) S.push([Number(q.x) || 0, (Number(q.y) || 0) + 0.15 * h, DW_FL.name, "", 0.6 * h * dwTextEm(n, true), 1.3 * h]); });
  (d.cables || []).forEach(c => { if(!_flC(c) || drop && drop.has(c.id)) return; _flMark(c.pts, o); }); return o;
}
// Many legs: one after the other, then each of them again with all the others in place, so that what runs over or along another one moves away. T: [{pa, pb: its ends, a, b: the devices there}] → w: its way
function _flWays(T, g){ g.deep = 0; T.forEach(t => { g.t = t; t.w = _flWay(t.pa, t.pb, g, t.a, t.b); }); for(let k = 0; k < 2; k++) T.forEach(t => { g.deep = k; g.t = t; g.G = g.G.filter(q => q.t !== t); t.w = _flWay(t.pa, t.pb, g, t.a, t.b); }); g.t = null; }
function _flMark(p, o){
  for(let i = 2; i < p.length; i += 2){ const A = [p[i - 2], p[i - 1]], B = [p[i], p[i + 1]]; let [k, s] = _cwAxis(o.W, o.d, A, B, o.u) || [1, 0]; for(let j = 0; j < 4 && !(k > 0 && Math.abs(s) <= k + 1e-9); j++) [k, s] = [s, -k];
    const a = [A[0] * k + A[1] * s, -A[0] * s + A[1] * k], b = [B[0] * k + B[1] * s, -B[0] * s + B[1] * k], hz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1; if(Math.abs(a[1 - hz] - b[1 - hz]) > 0.1 * o.u) continue; o.G.push({ak:Math.round(Math.atan2(s, k) * 114.6), hz, at:a[1 - hz], l0:Math.min(a[hz], b[hz]), l1:Math.max(a[hz], b[hz])}); }
}
// The points of a leg between its ends, in a few letters: other letters later mean that somebody drew it another way
function _flHash(p){ let h = 5381; for(let i = 2; i < p.length - 2; i++) h = (h * 33 ^ Math.round(p[i] * 1000)) >>> 0; return h.toString(36); }
// The metres a cable goes down at its ends, from its height at the ceiling. With "Add the vertical rise" the drawing counts that by itself
function _flRise(c, d){ if(d.autoRise){ delete c.vert; delete c.vt; return c; } const h = dwDgRouteH(d); let v = 0; [c.from, c.to].forEach(id => { const it = id && (d.items || []).find(x => x.id === id); if(it) v += Math.abs(h - dwDgEndH(it, d)); }); c.vert = dwRound(v, 2); c.vt = 1; return c; }

// ════════════════════════════════════════════════════════════════════════════
//  3 · WIRE THE LOOP
// ════════════════════════════════════════════════════════════════════════════
// The panels to choose from: those of this floor, then those of the other floors of the building
function _flPanels(d){
  const L = (d.items || []).filter(_flPn).map(it => ({id:it.id, it, o:null, lb:it.tag || "Fire alarm panel"}));
  if(d.bld && typeof dwBldFloors === "function") dwBldFloors(d.bld.id).forEach(f => { if(f.id !== d.id && dwUpm(f)) (f.items || []).filter(_flPn).forEach(it => L.push({id:it.id, it, o:f, lb:`${it.tag || "Fire alarm panel"} on ${dwBldLb(f)}`})); }); return L;
}
// The numbers of loops that a panel has already, on every floor
function _flTaken(pid, d, but){ const s = new Set(), rd = f => { (f.cables || []).forEach(c => { if(c.fl && c.fl.p === pid && !(but && but.has(c.id))) s.add(Number(c.fl.l)); }); }; rd(d); dwFlModel(d).P.forEach(P => { if(P.id === pid || P.id === "X:" + pid) P.L.forEach(G => { if(G.legs.some(l => !(but && but.has(l.c.id)))) s.add(G.n); }); }); if(d.bld && typeof dwBldRaw === "function") dwBldRaw(d.bld.id).forEach(f => { if(f.id !== d.id) rd(f); }); return s; }
// Whom the tool may take, with what the dialog says of it
function _flWho(d, pid){
  const M = dwFlModel(d), mine = it => { if(!_flIs(it)) return false; const q = M.at.get(it.id), h = q && (q.L ? q.L.pn : q.star.pn); return h ? h.id === pid || h.id === "X:" + pid : !((it.p || {}).pnl && it.p.pnl !== pid && (d.items || []).some(x => x.id === it.p.pnl)); }, own = (d.items || []).filter(mine), every = (d.items || []).filter(_flIs), all = own.length ? own : every, out = [{v:"all", L:all, lb:`All fire alarm devices (${all.length})`}], off = all.filter(it => !M.at.has(it.id)); if(every.length > all.length) out[0].lb = `All its fire alarm devices (${all.length})`; if(off.length && off.length < all.length) out.push({v:"off", L:off, lb:`Only those on no cable yet (${off.length})`});
  M.P.filter(P => P.id === pid || P.id === "X:" + pid).forEach(P => P.L.forEach(G => { const s = new Set(G.D.concat(G.sp.map(x => x.b))), L = (d.items || []).filter(it => s.has(it.id)); if(L.length && P.L.length > 1) out.push({v:"l:" + G.n, n:G.n, L, lb:`Loop ${G.n} again (${L.length})`}); }));
  (d.zones || []).filter(z => z.t === "zone" && (z.pts || []).length >= 6).forEach((z, i) => { const L = all.filter(it => { const c = dwItemCenter(it, d); return _dwaInPoly(c[0], c[1], z.pts); }); if(L.length && L.length < all.length) out.push({v:"z:" + z.id, L, lb:`${z.lb || "Detection zone " + (i + 1)} (${L.length})`}); }); if(every.length > all.length) out.push({v:"every", L:every, lb:`Those of other panels too (${every.length})`}); return out;
}
// Which devices get an isolator: every so many, and the first one behind the border of a detection zone
function _flIso(D, every, zone){ const s = new Set(); let k = 0, z0; D.forEach((id, i) => { const z = zone ? zone(id) : ""; if(i && z !== z0 || every > 0 && k >= every){ s.add(id); k = 0; } k++; z0 = z; }); return s; }
function _flZone(d){ const Z = (d.zones || []).filter(z => z.t === "zone" && (z.pts || []).length >= 6), I = new Map((d.items || []).map(i => [i.id, i])); return Z.length ? id => { const it = I.get(id), c = it ? dwItemCenter(it, d) : [0, 0], z = Z.find(q => _dwaInPoly(c[0], c[1], q.pts)); return z ? z.id : ""; } : null; }
// The whole plan, before anything is changed. o: {pid, who, off: {kind: 1} left out, max, way: "" | "one", t, cd, num, from, iso, zb, sh: the shaft to a panel on another floor}
function dwFlPlan(d, o){
  const u = dwUpm(d) || 1, X = _flPanels(d), P = X.find(x => x.id === o.pid) || X[0]; if(!P) return {err:"There is no fire alarm panel on this drawing. Add one from this list first."};
  const who = _flWho(d, P.id), Q = who.find(w => w.v === o.who) || who[0], kinds = {}; Q.L.forEach(it => { kinds[it.k] = (kinds[it.k] || 0) + 1; }); const D = Q.L.filter(it => !(o.off || {})[it.k]), out = {P, who, Q, kinds, D, loops:[], legs:[], drop:new Set(), open:o.way === "one"}; if(!D.length) return Object.assign(out, {err:"Choose at least one device."});
  // out go the fire cables of the chosen devices to other fire devices, to a panel or to nowhere. A loop that loses only some of its devices is closed again past them
  const In = new Set(D.map(it => it.id)), I = new Map((d.items || []).map(i => [i.id, i])), end = (id, c) => !id ? !c.xf || !!_flFar(c, d) : _flIs(I.get(id)) || _flPn(I.get(id)); (d.cables || []).forEach(c => { if(_flC(c) && (In.has(c.from) && end(c.to, c) || In.has(c.to) && end(c.from, {}))) out.drop.add(c.id); });
  out.heal = []; dwFlModel(d).L.forEach(G => { if(!_flShow(G) || !G.D.some(id => !In.has(id)) || !G.legs.some(l => out.drop.has(l.c.id))) return; let st = null; G.legs.forEach(l => { if(!out.drop.has(l.c.id)){ st = null; return; } if(!In.has(l.a)) st = l; if(!In.has(l.b) && st){ out.heal.push({u:st.a, v:l.b, l:st.c, e:l.c}); st = null; } }); });
  const g = _flGround(d, out.drop); let p0; if(P.o){ const S = typeof dwBldShafts === "function" ? dwBldShafts(d) : [], s = S[o.sh == null ? 0 : o.sh]; out.S = S; if(s) p0 = {x:s.x, y:s.y, q:[s.x, s.y], n:null, far:1}; else { const A = dwBldXf(P.o), B = dwBldXf(d), x = B.IX(A.X(P.it.x)), y = B.IY(A.Y(P.it.y)); p0 = {x, y, q:[x, y], n:null, far:1}; } } else p0 = _flAt(P.it, d, u);
  const A = [p0].concat(D.map(it => _flAt(it, d, u))), max = Math.max(2, Math.min(250, Math.round(Number(o.max)) || DW_FL.max)), n = D.length, k = Math.ceil(n / max); let sets;
  if(k < 2) sets = [A.slice(1).map((q, i) => i + 1)]; else { const C = _flCost(A, [], u), T = _flTour(A.length, C, false, 14).slice(1); sets = _flSplit(T, k, C, max); }
  const taken = _flTaken(P.id, d, out.drop), next = () => { let i = 1; while(taken.has(i)) i++; taken.add(i); return i; }, zone = _flZone(d);
  sets.forEach(S => { const B = [p0].concat(S.map(i => A[i])), C = _flCost(B, g.W, u), T = _flTour(B.length, C, out.open); let R = T.slice(1).map(i => B[i]); if(!out.open && R.length > 1 && C(0, T[1]) > C(0, T[T.length - 1]) + 1e-6) R.reverse(); out.loops.push({R}); });
  if(o.who && /^l:/.test(o.who) && out.loops.length === 1 && Q.n && !taken.has(Q.n)){ out.loops[0].n = Q.n; taken.add(Q.n); } out.loops.forEach(L => { if(!L.n) L.n = next(); });
  // the ends at the panel, side by side in the order in which they go off
  const t = p0.n ? [-p0.n[1], p0.n[0]] : [1, 0], ends = []; out.loops.forEach((L, i) => { const f = q => q.x * t[0] + q.y * t[1]; ends.push({i, e:0, v:f(L.R[0])}); if(!out.open) ends.push({i, e:1, v:f(L.R[L.R.length - 1]) + (L.R.length === 1 ? 1e-6 : 0)}); }); ends.sort((a, b) => a.v - b.v); const gap = Math.min(0.5, 1.8 / Math.max(1, ends.length - 1)) * g.r; ends.forEach((e, j) => { const s = (j - (ends.length - 1) / 2) * gap; e.p = [p0.x + t[0] * s, p0.y + t[1] * s]; });
  const at = (i, e) => ends.find(q => q.i === i && q.e === e).p, base = {t:DW_CABLES[o.t] ? o.t : "fph30", sys:"fa"}; if(o.cd) base.cd = {m:o.cd.split("|")[0], w:Number(o.cd.split("|")[1]) || 20};
  const T = []; out.loops.forEach((L, i) => {
    const m = L.R.length, add = (a, b, pa, pb, j) => T.push({L, j, p:!a, q:!b, a:a ? a.id : P.id, b:b ? b.id : P.id, pa, pb}), xy = q => [q.x, q.y]; add(null, L.R[0], at(i, 0), xy(L.R[0]), 0); for(let j = 1; j < m; j++) add(L.R[j - 1], L.R[j], xy(L.R[j - 1]), xy(L.R[j]), j); if(!out.open) add(L.R[m - 1], null, xy(L.R[m - 1]), at(i, 1), m);
    L.iso = _flIso(L.R.map(q => q.id), Math.max(0, Math.round(Number(o.iso)) || 0), o.zb === false ? null : zone);
  });
  _flWays(T, g); T.forEach(t => {
    const p = t.w.pts, c = Object.assign({id:"", pts:p, from:t.a, to:t.b, fl:{l:t.L.n, p:P.id, i:t.j, h:_flHash(p)}}, base); if(base.cd) c.cd = Object.assign({}, base.cd);
    if(P.o && (t.p || t.q)){ if(t.p){ c.pts = []; for(let q = p.length - 2; q >= 0; q -= 2) c.pts.push(p[q], p[q + 1]); c.from = t.b; c.fl.h = _flHash(c.pts); } c.to = ""; c.xf = {d:P.o.id, it:P.id}; } _flRise(c, d); out.legs.push({c, w:t.w.w, L:t.L});      // a cable to another floor is drawn from the device to where it goes up
  });
  out.w = out.legs.reduce((s, l) => s + l.w, 0); out.loops.forEach(L => { const G = out.legs.filter(l => l.L === L).map(l => dwCableLen(l.c, d)); L.ok = G.every(q => q.ok); L.to = G.reduce((s, q) => s + q.total, 0); L.m = G.reduce((s, q) => s + q.plan + q.vert, 0); }); return out;
}
// The tag of a leg: L1-04; with several panels their number in front
function _flTag(d, pid, l, i, it){ const many = (d.items || []).filter(_flPn).length > 1 || !(d.items || []).some(x => x.id === pid); return `${many && it && it.tag ? it.tag + "-" : ""}L${l}-${_fl2(i + 1)}`; }
// The legs of the loops the tool laid, numbered again in the order of the cable, with their tags
function _flNumber(d){ _flTick++; dwFlModel(d).L.forEach(G => { if(!G.fl || !G.pn) return; G.legs.forEach((l, i) => { const f = l.c.fl; if(!f) return; f.i = i; if(!l.c.tag || /L\d+-\d+$/.test(l.c.tag)) l.c.tag = _flTag(d, f.p, f.l, i, G.pn.it); }); }); _flTick++; }
function _flWrite(d, R, o){
  const I = new Map(d.items.map(i => [i.id, i])); if(R.drop.size) d.cables = d.cables.filter(c => !R.drop.has(c.id));
  R.heal.forEach(h => { const at = (id, c) => id.slice(0, 2) === "X:" || !I.has(id) ? c.pts.slice(-2) : dwItemCenter(I.get(id), d), X = id => id.slice(0, 2) === "X:", c = {id:dwId("c"), t:h.l.t, sys:"fa", from:X(h.u) ? h.v : h.u, to:X(h.u) || X(h.v) ? "" : h.v, pts:X(h.u) ? at(h.v).concat(at(h.u, h.l)) : at(h.u).concat(at(h.v, h.e))}; if(X(h.u)) c.xf = Object.assign({}, h.l.xf); if(X(h.v)) c.xf = Object.assign({}, h.e.xf); if(h.l.cd) c.cd = Object.assign({}, h.l.cd); if(h.l.fl) c.fl = Object.assign({}, h.l.fl); else c.tag = dwNextCableTag(d); d.cables.push(c); _flLay(d, c); });
  R.legs.forEach(l => { l.c.id = dwId("c"); d.cables.push(l.c); });
  const from = Math.max(1, Math.round(Number(o.from)) || 1); R.loops.forEach(L => { const used = new Set(); if(o.num === "fill") L.R.forEach(q => { const p = I.get(q.id).p || {}; if(_flNum(p.addr)) used.add(_flNum(p.addr)); }); let k = from;
    L.R.forEach(q => { const it = I.get(q.id), p = it.p = it.p || {}; if(!R.P.o) p.pnl = R.P.id; if(o.num !== "no"){ p.loop = String(L.n); if(o.num !== "fill" || !_flNum(p.addr)){ while(o.num === "fill" && used.has(k)) k++; p.addr = String(k++); } } if(L.iso.has(q.id)) p.iso = 1; else delete p.iso; }); });
  _flNumber(d);
}

// What a loop of this panel takes, with a fifth kept free
const _flCap = it => { const n = _flNum((it && it.p || {}).lmx); return n ? Math.max(2, Math.floor(n * 0.8)) : 0; };
// ── The dialog ──────────────────────────────────────────────────────────────
window.dwFlOpen = function(pid, who){
  const E = _dwE; if(!E || !E.canEdit) return; const d = E.d, X = _flPanels(d); if(!X.length) return toast("Add a fire alarm panel first"); if(!(d.items || []).some(_flIs)) return toast("Add the detectors first"); if(!dwUpm(d)) return toast("Set the scale of the drawing first");
  const s = d.flo || {}, W = _flWho(d, pid || X[0].id); window._dwFl = {pid:pid && X.some(x => x.id === pid) ? pid : X[0].id, who:who || (W.some(w => w.v === "off") && dwFlModel(d).L.some(_flShow) ? "off" : "all"), off:{}, max:s.max || _flCap((X.find(x => x.id === pid) || X[0]).it) || DW_FL.max, way:s.way || "", t:DW_CABLES[s.t] ? s.t : _dwCbDefFor("fa", d), cd:DW_FL_CD[s.cd] != null ? s.cd : "", num:(d.items || []).some(it => _flIs(it) && _flNum((it.p || {}).addr) && !dwFlModel(d).at.has(it.id)) ? "fill" : "", from:1, iso:s.iso == null ? DW_FL.iso : s.iso, zb:s.zb !== false, sh:0};
  _flDraw();
};
window.dwFlSet = function(k, v){ const S = window._dwFl; if(!S) return; if(k === "kind") S.off[v] ? delete S.off[v] : S.off[v] = 1; else S[k] = v; if(k === "pid"){ S.who = "all"; S.off = {}; } if(k === "who") S.off = {}; _flDraw(); };
function _flDraw(){
  const S = window._dwFl, E = _dwE; if(!S || !E) return; const d = E.d, X = _flPanels(d), R = S.R = dwFlPlan(d, S), v = x => _dwEsc(String(x)), opt = (L, at) => L.map(q => `<option value="${v(q[0])}" ${String(q[0]) === String(at) ? "selected" : ""}>${v(q[1])}</option>`).join(""), sel = (lb, k, L, at, w) => `<div${w ? ` class="fl-w"` : ""}><label class="dw-lbl" for="flF_${k}">${lb}</label><select id="flF_${k}" onchange="dwFlSet('${k}',this.value)">${opt(L, at)}</select></div>`, num = (lb, k, a, b) => `<div><label class="dw-lbl" for="flF_${k}">${lb}</label><input id="flF_${k}" type="number" inputmode="numeric" min="${a}" max="${b}" value="${v(S[k])}" onchange="dwFlSet('${k}',this.value)"></div>`;
  const add = S.who === "off" && dwFlModel(d).P.some(P => (P.id === S.pid || P.id === "X:" + S.pid) && P.L.some(_flShow)), old = document.querySelector("#dwSheet .dw-body"), top = old ? old.scrollTop : 0, kd = Object.keys(R.kinds || {}), m = R.err ? 0 : R.loops.reduce((s, L) => s + L.to, 0), i0 = R.err ? 0 : R.loops.reduce((s, L) => s + L.iso.size, 0);
  dwSheet(`${dwSheetHead("Wire the fire alarm loop", `One cable from the panel past every device${S.way === "one" ? "" : " and back"}`)}<div class="dw-body dw-fl">
    ${R.err ? `<div class="dw-warn">${v(R.err)}</div>` : `<div class="fl-map">${_flMap(d, R)}</div>
    <div class="dw-kv"><div><span>${R.open ? "Circuit" : "Loop"}${R.loops.length === 1 ? "" : "s"}</span><b>${R.loops.map(L => L.n).join(", ")}</b></div><div><span>Devices</span><b>${R.D.length}</b></div><div><span>Cable</span><b>${dwFmtLen(m)} m</b></div><div><span>Walls</span><b>${R.w}</b></div></div>`}
    <div class="dw-2">${X.length > 1 || X[0].o ? sel("Panel", "pid", X.map(x => [x.id, x.lb]), S.pid, 1) : ""}${sel("Devices", "who", (R.who || []).map(w => [w.v, w.lb]), S.who, 1)}${R.S && R.S.length ? sel("Goes up through", "sh", R.S.map((s, i) => [i, s.lb]), S.sh, 1) : ""}</div>
    ${kd.length > 1 ? `<div class="dw-tgs">${kd.map(k => `<label class="dw-tg"><input type="checkbox" ${S.off[k] ? "" : "checked"} onchange="dwFlSet('kind','${k}')"><span>${v((dwKind(k) || {}).lb || k)} <em>${R.kinds[k]}</em></span></label>`).join("")}</div>` : ""}
    ${add ? `<div class="dw-note">The panel has a loop already. <b>Add to the loop</b> puts ${R.D && R.D.length === 1 ? "it" : "them"} into it where the way is shortest. <b>Lay a new loop</b> gives ${R.D && R.D.length === 1 ? "it" : "them"} a loop of their own.</div>` : ""}
    <div class="dw-2">${sel("Cable", "t", dwCbTypesFor("fa", d).filter(t => dwCbFam(t) === "fr").map(t => [t, DW_CABLES[t].lb]), S.t, 1)}${sel("Fixed with", "cd", Object.keys(DW_FL_CD).map(k => [k, DW_FL_CD[k]]), S.cd)}
      ${sel("Way", "way", [["", "Loop, and back"], ["one", "One way"]], S.way)}${num("Most devices on one loop", "max", 2, 250)}
      ${sel("Addresses", "num", [["", "Along the cable"], ["fill", "Keep, fill the rest"], ["no", "As they are"]], S.num)}${S.num === "no" ? "" : num("First address", "from", 1, 250)}
      ${num("Isolator every (devices)", "iso", 0, 128)}</div>
    ${(d.zones || []).some(z => z.t === "zone") ? `<label class="dw-tg"><input type="checkbox" ${S.zb === false ? "" : "checked"} onchange="dwFlSet('zb',this.checked)"><span>An isolator at the border of every detection zone</span></label>` : ""}
    ${R.err ? "" : `<div class="dw-note">${[R.drop.size ? `${R.drop.size === 1 ? "The cable" : `The ${R.drop.size} cables`} that join${R.drop.size === 1 ? "s" : ""} these devices now ${R.drop.size === 1 ? "is" : "are"} taken out. Undo brings ${R.drop.size === 1 ? "it" : "them"} back.` : "", `${i0 ? _flPl(i0, "isolator") : "No isolator"} beside those in the panel. EN 54-2: one short circuit may not take out more than ${DW_FL.en54} devices.`, R.w ? `${R.w === 1 ? "One hole" : R.w + " holes"} through walls, each with a sleeve and fire stop.` : "", R.P.it.p && _flNum(R.P.it.p.lpn) && R.loops.some(L => L.n > _flNum(R.P.it.p.lpn)) ? `<b>The panel has ${_flPl(_flNum(R.P.it.p.lpn), "loop")} only.</b>` : "", "The maker of the panel confirms how many devices and how much cable a loop takes."].filter(Boolean).join(" ")}</div>`}</div>
    <div class="dw-ft dw-ft-wrap"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button>${add && !R.err ? `<button class="btn btn-secondary" onclick="dwFlGo(1)">Lay a new loop</button><button class="btn btn-primary" onclick="dwFlInto()">Add to the loop</button>` : `<button class="btn btn-primary" ${R.err ? "disabled" : ""} onclick="dwFlGo()">Lay ${R.err || R.loops.length === 1 ? `the ${R.open ? "circuit" : "loop"}` : `the ${R.loops.length} ${R.open ? "circuits" : "loops"}`}</button>`}</div>`);
  const b = document.querySelector("#dwSheet .dw-body"); if(b) b.scrollTop = top;
}
// A small picture of what will be laid
const _flInk = ["#D84315", "#1565C0", "#2E7D32", "#6A1B9A", "#00838F", "#AD1457", "#EF6C00", "#4E342E"];
function _flMap(d, R){
  const P = R.legs.flatMap(l => { const o = []; for(let i = 0; i < l.c.pts.length; i += 2) o.push([l.c.pts[i], l.c.pts[i + 1]]); return o; }).concat(R.D.map(it => dwItemCenter(it, d))), r = dwSymR(d); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }; P.forEach(p => grow(p[0], p[1]));
  const W = _cwWalls(d), m = 2.5 * r; W.forEach(w => { if(Math.min(w[0], w[2]) < x1 + 4 * m && Math.max(w[0], w[2]) > x0 - 4 * m && Math.min(w[1], w[3]) < y1 + 4 * m && Math.max(w[1], w[3]) > y0 - 4 * m) grow(Math.max(x0 - 4 * m, Math.min(x1 + 4 * m, w[0])), Math.max(y0 - 4 * m, Math.min(y1 + 4 * m, w[1]))); });
  x0 -= m; y0 -= m; x1 += m; y1 += m; const f = v => dwRound(v, 3), X = x => f(x - x0), Y = y => f(y1 - y), px = Math.max((x1 - x0) / 340, (y1 - y0) / 230), ln = (p, c, w, x) => `<polyline points="${p}" fill="none" stroke="${c}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"${x || ""}/>`;
  const wl = W.map(w => ln(`${X(w[0])},${Y(w[1])} ${X(w[2])},${Y(w[3])}`, "var(--fl-w,#9AA7B5)", 2.2)).join(""), I = new Map(d.items.map(i => [i.id, i]));
  const cb = R.legs.map(l => { const p = l.c.pts, o = []; for(let i = 0; i < p.length; i += 2) o.push(X(p[i]) + "," + Y(p[i + 1])); return ln(o.join(" "), _flInk[R.loops.indexOf(l.L) % _flInk.length], 2.2) + _flArrow(l.c.pts, 5.5 * px, l.c.xf && l.c.fl.i === 0).map(a => `<path d="M${X(a[0])} ${Y(a[1])}L${X(a[2])} ${Y(a[3])}L${X(a[4])} ${Y(a[5])}Z" fill="${_flInk[R.loops.indexOf(l.L) % _flInk.length]}"/>`).join(""); }).join("");
  const dv = R.loops.map((L, i) => L.R.map((q, j) => `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="${f(4.6 * px)}" fill="var(--card,#fff)" stroke="${_flInk[i % _flInk.length]}" stroke-width="1.8" vector-effect="non-scaling-stroke"/>${L.iso.has(q.id) ? `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="${f(2.2 * px)}" fill="${_flInk[i % _flInk.length]}"/>` : ""}`).join("")).join(""), p0 = R.legs[0].c, far = !!p0.xf, z = far ? [p0.pts[p0.pts.length - 2], p0.pts[p0.pts.length - 1]] : dwItemCenter(I.get(R.P.id), d);
  return `<svg viewBox="0 0 ${f(x1 - x0)} ${f(y1 - y0)}" role="img" aria-label="The way of the loop">${wl}${cb}${dv}<rect x="${f(X(z[0]) - 6.5 * px)}" y="${f(Y(z[1]) - 6.5 * px)}" width="${f(13 * px)}" height="${f(13 * px)}" rx="${f(2 * px)}" fill="#C62828"/><text x="${X(z[0])}" y="${Y(z[1])}" font-size="${f(8.5 * px)}" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${far ? "\u2195" : "P"}</text></svg>`;
}
window.dwFlGo = function(own){
  const S = window._dwFl, E = _dwE, a = document.activeElement; if(a && /^flF_/.test(a.id || "")) a.blur(); const R = S && S.R; if(!R || R.err || !E || !E.canEdit) return; void own; const d = E.d; dwEdBegin(); _flWrite(d, R, S);
  d.flo = {max:Math.round(Number(S.max)) || DW_FL.max, way:S.way, t:S.t, cd:S.cd, iso:Math.max(0, Math.round(Number(S.iso)) || 0), zb:S.zb !== false}; _flTick++; dwSheetClose(); E.sel = null; E.view.cab = true; dwEdChanged(); if(E.mode !== "select") dwSetMode("select"); dwEdPanel(); const L = R.loops; if(typeof dwEdApplyView === "function") dwEdApplyView();
  const wd = R.open ? "Circuit" : "Loop"; dwEdHint(L.length === 1 ? `${wd} ${L[0].n} of ${_dwEsc(R.P.it.tag || "the panel")}: ${_flPl(L[0].R.length, "device")}, ${dwFmtLen(L[0].to)} m of cable. Undo takes it back.` : `${L.length} ${wd.toLowerCase()}s, ${R.D.length} devices, ${dwFmtLen(L.reduce((s, q) => s + q.to, 0))} m of cable. Undo takes them back.`, 6500);
};

// ── Into a loop that is there ───────────────────────────────────────────────
// Puts devices into the loops of a panel, each where the way grows least. The cable there is cut in two. → [{it, L}]
function dwFlAdd(d, L0, pid){
  const u = dwUpm(d) || 1, W = _cwWalls(d), done = [], max = Math.max(2, Number((d.flo || {}).max) || DW_FL.max); let left = L0.slice();
  while(left.length){
    _flTick++; const M = dwFlModel(d), T = M.L.filter(G => _flShow(G) && (!pid || G.pn.id === pid || G.pn.id === "X:" + pid) && G.D.length < max), I = new Map(d.items.map(i => [i.id, i])); if(!T.length) break; let b = null;
    const end = (id, x, y) => { const it = I.get(id); return it && !_flPn(it) ? _flAt(it, d, u) : {x, y, q:[x, y]}; };
    left.forEach(it => { const p = _flAt(it, d, u); T.forEach(G => G.legs.forEach(({c}) => { const q = c.pts, n = q.length, A = end(c.from, q[0], q[1]), B = end(c.to, q[n - 2], q[n - 1]), C = _flCost([p, A, B], W, u), g = C(0, 1) + C(0, 2) - C(1, 2); if(!b || g < b.g) b = {g, it, p, G, c, A, B}; })); }); if(!b) break;
    const c = b.c, o = _flGround(d, new Set([c.id])), c2 = Object.assign({}, c, {id:dwId("c"), from:b.it.id, tag:c.fl ? "" : dwNextCableTag(d)}); ["cd", "xf", "fl"].forEach(k => { if(c[k]) c2[k] = Object.assign({}, c[k]); }); [c, c2].forEach(x => ["acc", "lm", "cv", "tr"].forEach(k => { delete x[k]; }));
    c.pts = _flWay([b.A.x, b.A.y], [b.p.x, b.p.y], o, c.from, b.it.id).pts; c2.pts = _flWay([b.p.x, b.p.y], [b.B.x, b.B.y], o, b.it.id, c2.to).pts; c.to = b.it.id; delete c.xf; [c, c2].forEach(x => { if(x.fl) x.fl.h = _flHash(x.pts); _flRise(x, d); }); d.cables.push(c2); _flNumber(d);
    const p = b.it.p = b.it.p || {}, ad = new Set(b.G.D.map(id => _flNum((I.get(id).p || {}).addr))); if(!b.G.pn.far) p.pnl = b.G.pn.id; if([...ad].some(Boolean) && !_flNum(p.addr)){ let k = 1; while(ad.has(k)) k++; p.loop = String(b.G.n); p.addr = String(k); } done.push({it:b.it, L:b.G.n}); left = left.filter(x => x !== b.it);
  }
  _flTick++; return done;
}
window.dwFlInto = function(iid){
  const E = _dwE; if(!E || !E.canEdit) return; const d = E.d, S = window._dwFl, L = iid ? (d.items || []).filter(x => x.id === iid) : S && S.R && S.R.D; if(!L || !L.length) return; dwEdBegin(); const n = dwFlAdd(d, L, iid ? "" : S.pid); if(!n.length){ E.undo.pop(); return toast("There is no loop with room for it"); }
  if(!iid) dwSheetClose(); dwEdChanged(); dwEdPanel(); const l = [...new Set(n.map(x => x.L))]; dwEdHint(`${n.length === 1 ? _dwEsc(n[0].it.tag || "The device") + " is" : n.length + " devices are"} on loop ${l.join(", ")} now. The other addresses stay as they are.`, 5000);
};
// One leg laid again, or a loop taken away
window.dwFlAgain = function(){ const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit || !c || E.sel.t !== "cable") return; dwEdBegin(); _flLay(E.d, c); dwEdChanged(); dwEdPanel(); };
window.dwFlDrop = function(){
  const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit || !c) return; const d = E.d, q = dwFlModel(d).leg.get(c.id); if(!q) return; const L = q.L, s = new Set(L.legs.concat(L.sp).map(l => l.c.id)); dwEdBegin(); d.cables = d.cables.filter(x => !s.has(x.id)); L.D.concat(L.sp.map(x => x.b)).forEach(id => { const it = d.items.find(x => x.id === id); if(it && it.p) delete it.p.iso; });
  _flTick++; E.sel = null; dwEdChanged(); dwEdPanel(); dwEdHint(`${_flNm(L)} is taken out: ${_flPl(s.size, "cable")}. The devices keep their addresses. Undo brings it back.`, 5000);
};
// Lays a cable between its two ends. At the panel it keeps its place beside the others
function _flLay(d, c){
  const u = dwUpm(d) || 1, I = id => (d.items || []).find(x => x.id === id), p = c.pts, n = p.length, a = I(c.from), b = I(c.to), g = _flGround(d, new Set([c.id])), A = a && !_flPn(a) ? dwItemCenter(a, d) : [p[0], p[1]], B = b && !_flPn(b) ? dwItemCenter(b, d) : [p[n - 2], p[n - 1]];
  [[a, A], [b, B]].forEach(([it, q]) => { if(!_flPn(it)) return; const f = _flAt(it, d, u), t = f.n ? [-f.n[1], f.n[0]] : [1, 0], T = (d.cables || []).filter(x => _flC(x) && (x.from === it.id || x.to === it.id)).map(x => { const o = I(x.from === it.id ? x.to : x.from), z = o ? dwItemCenter(o, d) : [f.x, f.y]; return {x, v:z[0] * t[0] + z[1] * t[1]}; }).sort((x, y) => x.v - y.v || ((x.x.fl || {}).i || 0) - ((y.x.fl || {}).i || 0)), k = T.length, s = (T.findIndex(x => x.x === c) - (k - 1) / 2) * Math.min(0.5, 1.8 / Math.max(1, k - 1)) * g.r; q[0] = f.x + t[0] * s; q[1] = f.y + t[1] * s; });
  c.pts = _flWay(A, B, g, c.from, c.to).pts; delete c.cv; if(c.fl) c.fl.h = _flHash(c.pts); return _flRise(c, d);
}

// ── A loop stays a loop while the drawing changes ───────────────────────────
// A device was deleted: the cable before it and the one after it become one. A device was moved: its cables are laid again, unless somebody drew them another way.
function dwFlTend(d){
  const L = (d.cables || []).filter(c => c.fl); if(!L.length) return 0; const I = new Map((d.items || []).map(i => [i.id, i])), by = new Map(); let n = 0; L.forEach(c => { const k = c.fl.p + "|" + c.fl.l; if(!by.has(k)) by.set(k, []); by.get(k).push(c); });
  // from where to where a leg goes in the order of the loop: "P" the panel, "" a device that is gone
  const ends = (c, first) => { const f = id => id && I.has(id) ? id === c.fl.p ? "P" : id : ""; return c.xf ? first ? ["P", f(c.from)] : [f(c.from), "P"] : [f(c.from), f(c.to)]; };
  by.forEach(G => {
    G.sort((a, b) => a.fl.i - b.fl.i); let gone = false; const out = c => { d.cables = d.cables.filter(x => x !== c); gone = true; };
    for(let i = 0; i + 1 < G.length; i++){
      const c = G[i], e = G[i + 1], a = ends(c, !i), b = ends(e, false); if(a[1] || b[0]) continue; if(a[0] === "P" && b[1] === "P"){ out(c); out(e); G.splice(i, 2); break; }      // the only device of the loop
      const p = c.pts, q = e.pts, z = q.slice(-2); if(c.xf){ c.from = b[1]; c.pts = z.concat(p.slice(-2)); } else { c.to = b[1] === "P" ? e.xf ? "" : c.fl.p : b[1]; if(e.xf) c.xf = e.xf; c.pts = p.slice(0, 2).concat(z); } out(e); G.splice(i + 1, 1); if(b[1]) _flLay(d, c); i--;
    }
    const e = G[G.length - 1]; if(e && G.length && ends(G[0], true)[0] && !ends(e, G.length === 1)[1]) out(e);      // the last device of a cable that does not come back
    if(gone) n++;
    G.forEach(c => { if(!d.cables.includes(c) || c.cv || _flHash(c.pts) !== c.fl.h) return; const p = c.pts, W = _cwWalls(d), u = dwUpm(d) || 1; let bad = false; for(let i = 2; i < p.length && !bad; i += 2){ const A = [p[i - 2], p[i - 1]], B = [p[i], p[i + 1]], ax = _cwAxis(W, d, A, B, u) || [1, 0], x = B[0] - A[0], y = B[1] - A[1]; bad = Math.min(Math.abs(x * ax[0] + y * ax[1]), Math.abs(-x * ax[1] + y * ax[0])) > 0.05 * u; } if(bad){ _flLay(d, c); n++; } });
  });
  if(n) _flNumber(d); return n;
}
const _flCh0 = dwEdChanged; dwEdChanged = function(o){ const E = _dwE; _flTick++; if(E && E.d && E.canEdit) try{ dwFlTend(E.d); }catch(e){ console.warn("loops", e); } return _flCh0(o); };

// ════════════════════════════════════════════════════════════════════════════
//  4 · ON THE PLAN
// ════════════════════════════════════════════════════════════════════════════
// The arrow on a leg: on its longest piece, in its middle; none where the piece is short. → [[tip, foot, foot]]
function _flArrow(p, h, rev){
  let b = 2, m = -1; for(let i = 2; i < p.length; i += 2){ const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if(l > m){ m = l; b = i; } } if(m < h * 3.2) return [];
  let x = (p[b] - p[b - 2]) / m, y = (p[b + 1] - p[b - 1]) / m; const cx = (p[b] + p[b - 2]) / 2, cy = (p[b + 1] + p[b - 1]) / 2; if(rev){ x = -x; y = -y; } return [[cx + x * h * 0.6, cy + y * h * 0.6, cx - x * h * 0.5 - y * h * 0.42, cy - y * h * 0.5 + x * h * 0.42, cx - x * h * 0.5 + y * h * 0.42, cy - y * h * 0.5 - x * h * 0.42]];
}
// Where the words of a loop stand: beside one of its long pieces, over the line or under it, where no wall, no other cable and no device is in the way.
// → {i: the leg, x, y: on the line, r: the turn of the text, l: how much room there is, s: 1 over the line, -1 under it}
function _flSpot(G, d){
  if(G.spot) return G.spot; const h = dwTxtH(d) * 0.8, R = dwSymR(d), need = dwTextEm(dwFlLb(G, d), false) * h, last = G.legs.length - 1, o = _flGap(d, h), X = [], P = [];
  G.legs.forEach((e, i) => { const p = e.c.pts, n = p.length; for(let j = 2; j < n; j += 2){ const l = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); if(l > 0.4 * need) P.push({i, c:e.c, x:p[j - 2], y:p[j - 1], ux:(p[j] - p[j - 2]) / l, uy:(p[j + 1] - p[j - 1]) / l, l, a:j === 2 ? R * 1.15 : 0, b:j === n - 2 ? R * 1.15 : 0, j}); } });
  P.sort((a, b) => b.l - a.l).splice(24); _cwWalls(d).forEach(w => X.push([w[0], w[1], w[2], w[3], w[6]]));
  dwFlModel(d).L.forEach(g => g.legs.concat(g.sp).forEach(l => { const p = l.c.pts; for(let j = 2; j < p.length; j += 2) X.push([p[j - 2], p[j - 1], p[j], p[j + 1], 0.12 * h, l.c, j]); })); (d.items || []).forEach(it => { const K = dwKind(it.k); if(!K || K.under) return; const c = dwItemCenter(it, d); X.push([c[0], c[1], c[0], c[1], R * 1.1]); });
  let b = null; P.forEach(q => [1, -1].forEach(sd => {
    let r = Math.atan2(q.uy, q.ux) * 180 / Math.PI, up = sd; if(r > 90.01 || r < -89.99){ r += r > 0 ? -180 : 180; up = -sd; } const lo = up > 0 ? o * 0.7 : -(o + 0.9 * h), hi = up > 0 ? o + 0.9 * h : -o * 0.7, T = [[0, q.a], [q.l - q.b, q.l]];      // the strip of the text, seen along the piece
    X.forEach(w => { if(w[5] === q.c && w[6] === q.j) return; const ax = w[0] - q.x, ay = w[1] - q.y, bx = w[2] - q.x, by = w[3] - q.y; let a0 = ax * q.ux + ay * q.uy, a1 = bx * q.ux + by * q.uy, c0 = ay * q.ux - ax * q.uy, c1 = by * q.ux - bx * q.uy; const m = w[4]; if(Math.max(c0, c1) + m <= lo || Math.min(c0, c1) - m >= hi || Math.max(a0, a1) + m <= 0 || Math.min(a0, a1) - m >= q.l) return;
      if(c0 > c1){ let t = c0; c0 = c1; c1 = t; t = a0; a0 = a1; a1 = t; } if(c1 - c0 > 1e-9){ const k = (a1 - a0) / (c1 - c0), f0 = Math.max(c0, lo - m), f1 = Math.min(c1, hi + m), z = a0 + k * (f0 - c0); a1 = a0 + k * (f1 - c0); a0 = z; } T.push([Math.min(a0, a1) - m, Math.max(a0, a1) + m]); });
    T.sort((a, c) => a[0] - c[0]); let at = 0; T.forEach(t => { const g = t[0] - at; if(g > 0){ const v = (g >= need ? 3 * need : 0) + Math.min(g, 1.6 * need) + g * 0.01 - need * ((sd > 0 ? 0 : 0.15) + (q.i && q.i < last ? 0 : 0.3)); if(!b || v > b.v) b = {v, i:q.i, x:q.x + q.ux * (at + g / 2), y:q.y + q.uy * (at + g / 2), r, l:g, s:sd}; } at = Math.max(at, t[1]); });
  })); return G.spot = b;
}
const _flGap = (d, h) => Math.max(0.42 * h, 0.4 * dwSymR(d));      // from the line to the text beside it: past the arrow
function dwFlLb(G, d){ const L = dwFlLen(G, d), c = G.legs[0].c; return [_flNm(G), _flPl(G.D.length + G.sp.length, "device"), L.ok ? dwFmtLen(L.to) + " m" : "", d.cabTy !== false && typeof dwRtCabShort === "function" ? dwRtCabShort(c, d) : ""].filter(Boolean).join(" \u00B7 "); }
// Whether the piece of a cable that ends with point b runs through a strip: from x, y along ux, uy for w, h wide on each side
function _flIn(p, b, x, y, ux, uy, w, h){ let t0 = 0, t1 = 1; const ax = p[b - 2] - x, ay = p[b - 1] - y, dx = p[b] - p[b - 2], dy = p[b + 1] - p[b - 1]; for(const [s, v, lo, hi] of [[ax * ux + ay * uy, dx * ux + dy * uy, 0, w], [ay * ux - ax * uy, dy * ux - dx * uy, -h, h]]){ if(Math.abs(v) < 1e-9){ if(s < lo || s > hi) return false; continue; } const a = (lo - s) / v, c = (hi - s) / v; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if(t0 > t1) return false; } return true; }
// Where the number of a device stands when nothing is in its way → [x0, y0, x1, y1]
function _flTagBox(it, d){ const c = dwItemCenter(it, d), r = _dwLblR(d), h = dwTxtH(d), L = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, w = dwTextEm(String(it.tag), true) * h, x = c[0] + L[0] * r, y = c[1] + L[1] * r, x0 = L[2] === "c" ? x - w / 2 : L[2] === "r" ? x - w : x, y0 = L[3] === "t" ? y - h : L[3] === "m" ? y - h / 2 : y; return [x0, y0, x0 + w, y0 + h * 0.9]; }
// Which end of the loop it is, at the panel: beside the first piece that is long enough, where no other cable, no wall and not the number of the panel is in the way
function _flEndMark(G, i, c, d, h, r, o){
  const key = i ? "mk1" : "mk0"; if(G[key] !== undefined) return G[key]; const l = G.legs[i], p = c.pts, n = p.length, at0 = !!i === !!l.rev, st = at0 ? 2 : -2, i0 = at0 ? 0 : n - 2; let b = i0, L = 0, x = 1, y = 0;
  for(let j = i0; j + st >= 0 && j + st < n; j += st){ const v = Math.hypot(p[j + st] - p[j], p[j + st + 1] - p[j + 1]); if(v > (j === i0 ? 2.6 : 2) * r){ b = j; L = v; x = (p[j + st] - p[j]) / v; y = (p[j + st + 1] - p[j + 1]) / v; break; } } if(!L) return G[key] = null;
  let a = Math.atan2(y, x) * 180 / Math.PI, al = "l"; if(a > 90.01 || a < -89.99){ a += a > 0 ? -180 : 180; al = "r"; } const t = a * Math.PI / 180, go = (b === i0 ? 1.7 : 0.5) * r, w = dwTextEm("L1 A", true) * h, fr = Math.max(0, Math.min(3 * w, L - go - 1.3 * r - w)), E = [o, -(o + 0.78 * h)], Z = _cwWalls(d).map(q => [q[0], q[1], q[2], q[3], q[6], 0.8]);
  dwFlModel(d).L.forEach(g => g.legs.concat(g.sp).forEach(q => { const z = q.c.pts; for(let j = 2; j < z.length; j += 2) if(q.c !== c || j !== Math.max(b, b + st)) Z.push([z[j - 2], z[j - 1], z[j], z[j + 1], 0, 1]); })); if(!G.pn.far && G.pn.it.tag){ const q = _flTagBox(G.pn.it, d), m = (q[1] + q[3]) / 2; Z.push([q[0], m, q[2], m, (q[3] - q[1]) / 2, 1.5]); }
  let best = null; for(let k = 0; k < 7 && k * 0.5 * w <= fr + 1e-9; k++) for(let v = 0; v < 2; v++){ const s = go + k * 0.5 * w, X = p[b] + x * s - Math.sin(t) * (E[v] + 0.39 * h), Y = p[b + 1] + y * s + Math.cos(t) * (E[v] + 0.39 * h); let c0 = k * 0.05 + v * 0.1; Z.forEach(z => { if(_flIn(z, 2, X, Y, x, y, w, 0.42 * h + z[4])) c0 += z[5]; }); if(!best || c0 < best.c0 - 1e-9) best = {c0, s, e:E[v], k:k * 0.5 * w}; }
  return G[key] = {t:"x", s:`L${G.n}${G.closed ? i ? " B" : " A" : ""}`, x:p[b] + x * best.s - Math.sin(t) * best.e, y:p[b + 1] + y * best.s + Math.cos(t) * best.e, h, r:a, al, va:"b", b:true, halo:true, lb:{p:4.7, L:0.01, fb:al === "r" ? [best.k, fr - best.k] : [fr - best.k, best.k], o:best.e < 0 ? -o : o}};
}
const _flCab0 = dwCablePrims;
dwCablePrims = function(c, d, opt){
  const out = _flCab0(c, d, opt); if(!d || !out.length || !_flC(c)) return out; const q = dwFlModel(d).leg.get(c.id); if(!q || !_flShow(q.L)) return out;
  const G = q.L, col = out[0].st, r = dwSymR(d), lbl = !(opt && opt.label === false), N = out.filter(P => !(P.t === "x" && P.lb && P.lb.p === 5)); N[0] = Object.assign({}, N[0], {lw:0.5}); if(q.i < 0) return N; const l = G.legs[q.i], last = G.legs.length - 1;
  _flArrow(c.pts, r * 0.75, l.rev).forEach(a => N.push({t:"p", pts:a, z:true, st:col, fi:col, lw:0.15})); if(!lbl) return N; const h = dwTxtH(d) * 0.8, p = c.pts, n = p.length, o = _flGap(d, h);
  if(!q.i || q.i === last && G.closed){ const m = _flEndMark(G, q.i, c, d, h, r, o); if(m) N.push(Object.assign({}, m, {co:col})); }
  // one line of words for the whole loop
  const b = _flSpot(G, d); if(b && b.i === q.i){ const t = b.r * Math.PI / 180; const e = b.s > 0 ? o : -(o + 0.78 * h); N.push({t:"x", s:dwFlLb(G, d), x:b.x - Math.sin(t) * e, y:b.y + Math.cos(t) * e, h, r:b.r, al:"c", va:"b", co:col, b:false, halo:true, lb:{p:4.6, L:b.l, o:b.s > 0 ? o : -o}}); }
  if(!G.closed && q.i === last){ const e = l.rev ? 0 : n - 2; N.push({t:"x", s:"EOL", x:p[e] - r * 1.15, y:p[e + 1] - r * 1.15, h:h * 0.9, r:0, al:"r", va:"t", co:col, b:true, halo:true, lb:{p:1.4, x:p[e], y:p[e + 1], R:r}}); }      // the end of line device sits in the last one
  return N;
};
// The loop and the address under the number of a device, and the mark of its isolator
function dwFlIsoPrims(it, d, col){
  if(!it || !it.p || !it.p.iso || !_flIs(it)) return []; const r = dwSymR(typeof dwSzD === "function" ? dwSzD(it, d) : d), x = (Number(it.x) || 0) - r * 1.02, y = (Number(it.y) || 0) + r * 0.98, k = r * 0.36, c = col || DW_SYS.fa.c;
  return [{t:"p", pts:[x - k, y - k, x + k, y - k, x + k, y + k, x - k, y + k], z:true, st:c, fi:"#FFFFFF", lw:0.25}, {t:"p", pts:[x, y - k * 0.6, x, y + k * 0.6], z:false, st:c, lw:0.5}];
}
const _flItem0 = dwItemPrims;
dwItemPrims = function(it, d, opt){
  const out = _flItem0(it, d, opt); if(!d || !it || !it.p || !_flIs(it)) return out; out.push(...dwFlIsoPrims(it, d, opt && opt.color));
  if(opt && opt.label === false) return out; const a = dwFlAdr(it, d), P = a || it.p.iso ? out.find(q => q.t === "x" && q.lb && q.lb.p === 1) : null; if(P){ if(a) P.s2 = a; if(it.p.iso) P.lb.mk = 1; } return out;
};
window.dwFlTogAdr = function(){ const E = _dwE; if(!E || !E.canEdit) return; dwEdBegin(); if(E.d.faAdr === false) delete E.d.faAdr; else E.d.faAdr = false; dwEdChanged(); if(document.getElementById("dwLayersBox")) dwLayersOpen(); };
// The whole loop lights up with the leg that is chosen
const _flSel0 = dwEdRenderSel;
dwEdRenderSel = function(){
  const r = _flSel0(), E = _dwE; if(!E || !E.els || !E.sel || E.sel.t !== "cable" || E.tb === "cad") return r; const q = dwFlModel(E.d).leg.get(E.sel.id); if(!q || !_flShow(q.L)) return r; const o = dwOrigin(E.d);
  E.els.sel.insertAdjacentHTML("afterbegin", q.L.legs.concat(q.L.sp).filter(l => l.c.id !== E.sel.id).map(l => { let s = ""; const p = l.c.pts; for(let i = 0; i < p.length; i += 2) s += (i ? "L" : "M") + _dwN(p[i] - o[0]) + " " + _dwN(p[i + 1] - o[1]); return `<path d="${s}" fill="none" stroke="#C9A84C" stroke-width="7" stroke-opacity=".28" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`; }).join("")); return r;
};
// The legend: the arrow, the address and the isolator
const _flLeg0 = dwLegendRows;
dwLegendRows = function(d, o){
  const R = _flLeg0(d, o), V = (o && o.view) || {}; if(!d || V.sys && V.sys.fa === false) return R; const M = dwFlModel(d), G = M.L.filter(_flShow); if(G.length && !(o && o.cab === false)) [[G.filter(g => g.closed), "Fire alarm loop, from A to B"], [G.filter(g => !g.closed), "Fire alarm circuit, away from the panel"]].forEach(([g, lb]) => { if(g.length) R.push({t:"fl", k:"dir", c:(DW_CABLES[g[0].legs[0].c.t] || {}).c || "#D84315", lb, n:String(g.length)}); });
  if((d.items || []).some(it => dwFlAdr(it, d))) R.push({t:"fl", k:"adr", lb:"Loop / address of a device", n:""}); const n = (d.items || []).filter(it => _flIs(it) && (it.p || {}).iso).length; if(n) R.push({t:"fl", k:"iso", lb:"Short-circuit isolator in it", n:String(n)}); return R;
};
const _flLegP0 = dwPaintLegendRow;
dwPaintLegendRow = function(P, d, r, x, y, w, rh, f){
  if(r.t !== "fl") return _flLegP0(P, d, r, x, y, w, rh, f); const sz = 2.1 * f, cy = y + rh / 2, m = x + 4.5 * f, c = r.c || DW_SYS.fa.c;
  if(r.k === "dir"){ P.style({stroke:c, lw:0.5}); P.path([[x, cy, x + 9 * f, cy]], false); P.style({fill:c, stroke:null}); P.path([[m + 1.3 * f, cy, m - 1.1 * f, cy + 0.95 * f, m - 1.1 * f, cy - 0.95 * f]], true); }
  else if(r.k === "adr") P.text("1/07", m, cy, {size:sz * 0.95, al:"c", va:"m", bold:true, color:c}); else { P.style({stroke:c, fill:"#FFFFFF", lw:0.25}); const k = 1.15 * f; P.path([[m - k, cy - k, m + k, cy - k, m + k, cy + k, m - k, cy + k]], true); P.style({stroke:c, lw:0.5}); P.path([[m, cy - k * 0.6, m, cy + k * 0.6]], false); }
  const tx = x + 11 * f, nw = r.n ? 12 * f : 0; P.text(dwFitText(r.lb, w - (tx - x) - nw - 1, sz, false), tx, cy, {size:sz, va:"m", color:DW_INK}); if(nw) P.text(r.n, x + w, cy, {size:sz, bold:true, al:"r", va:"m", color:DW_INK});
};

// ════════════════════════════════════════════════════════════════════════════
//  5 · IN THE PANELS
// ════════════════════════════════════════════════════════════════════════════
window.dwFlGoLoop = function(cid){ const E = _dwE; if(!E || !(E.d.cables || []).some(c => c.id === cid)) return; E.sel = {t:"cable", id:cid}; dwEdRenderSel(); dwEdPanel(); };
window.dwFlIso = function(iid, on){ const E = _dwE, it = E && E.d.items.find(x => x.id === iid); if(!it || !E.canEdit) return; dwEdBegin(); it.p = it.p || {}; if(on) it.p.iso = 1; else delete it.p.iso; dwEdChanged(); dwEdPanel(); };
const _flTg = (d, id) => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || (dwKind(it.k) || {}).lb || "" : id.slice(0, 2) === "X:" ? "the panel" : ""; };
function dwFlItemHTML(it){
  const E = _dwE, d = E.d, ed = E.canEdit, M = dwFlModel(d), wire = (t, who) => ed ? `<button type="button" class="btn btn-sm ${who ? "btn-secondary" : "btn-primary"}" onclick="dwFlOpen(${jsArg(_flPn(it) ? it.id : "")}${who ? "," + jsArg(who) : ""})">${t}</button>` : "";
  if(_flPn(it)){
    const P = M.P.find(p => p.id === it.id), S = M.star.find(s => s.pn === P), off = M.off.length, rows = P.L.map(G => { const L = dwFlLen(G, d); return `<button type="button" class="bl-xl" onclick="dwFlGoLoop(${jsArg(G.legs[0].c.id)})"><b>${G.closed || G.fl ? _flNm(G) : "Cable " + _dwEsc(G.legs[0].c.tag || "")}</b> ${_flPl(G.D.length + G.sp.length, "device")}${L.ok ? ` \u00B7 ${dwFmtLen(L.to)} m` : ""} \u00B7 ${G.closed ? "comes back \u2713" : "\u26A0 does not come back"}</button>`; }).join("");
    if(!rows && !S && !(d.items || []).some(_flIs)) return ""; return `<div class="dw-sec"><div class="dw-sh">Loops on this drawing</div>${rows}${S ? `<div class="dw-note">${S.D.length} devices have a cable of their own to this panel. An addressable panel wants one cable past all of them and back.</div>` : ""}${off ? `<div class="dw-note">${off === 1 ? "One fire alarm device is" : off + " fire alarm devices are"} on no cable yet.</div>` : ""}<div class="dw-acts">${wire(rows && !S && !off ? "\u27F2 Wire it again\u2026" : "\u27F2 Wire the loop\u2026")}</div></div>`;
  }
  if(!_flIs(it)) return ""; const q = M.at.get(it.id), p = it.p || {};
  if(!q || q.star){ const X = _flPanels(d); if(!ed || !X.length) return ""; const has = M.L.some(_flShow); return `<div class="dw-sec"><div class="dw-sh">Loop</div><div class="dw-note">${q ? "It has a cable of its own to the panel." : "It is on no fire alarm cable yet."}</div><div class="dw-acts">${has && !q ? `<button type="button" class="btn btn-sm btn-primary" onclick="dwFlInto(${jsArg(it.id)})">Add it to the loop</button>` : wire("\u27F2 Wire the loop\u2026")}</div></div>`; }
  const G = q.L; if(!G.pn) return `<div class="dw-sec"><div class="dw-sh">Loop</div><div class="dw-note">Its cable reaches no panel yet.</div><div class="dw-acts">${wire("\u27F2 Wire the loop\u2026")}</div></div>`; const a = q.sp ? null : G.legs[q.i], b = q.sp ? null : G.legs[q.i + 1], w = l => { const L = dwCableLen(l.c, d); return L.ok ? ` (${dwFmtLen(L.total)} m)` : ""; };
  return `<div class="dw-sec"><div class="dw-sh">${_flNm(G)} of ${_dwEsc(_flPnNm(G.pn))}</div><div class="dw-note">${q.sp ? "On a spur: a break in it loses this device." : `Device ${q.i + 1} of ${G.D.length}. Comes from ${_dwEsc(_flTg(d, a.a))}${w(a)}${b ? `, goes on to ${_dwEsc(_flTg(d, b.b))}${w(b)}` : ", the last one"}.`}</div>${ed ? `<label class="dw-tg"><input type="checkbox" ${p.iso ? "checked" : ""} onchange="dwFlIso(${jsArg(it.id)},this.checked)"><span>Short-circuit isolator in it</span></label>` : p.iso ? `<div class="dw-note">Has a short-circuit isolator.</div>` : ""}<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwFlGoLoop(${jsArg((a || G.legs[0]).c.id)})">Show the ${G.closed ? "loop" : "circuit"}</button></div></div>`;
}
const _flRk0 = dwRkItemHTML; dwRkItemHTML = function(it){ let h = ""; try{ h = dwFlItemHTML(it); }catch(e){ console.warn("loops", e); } return h + _flRk0(it); };
function dwFlCableHTML(c){
  const E = _dwE, d = E.d, q = dwFlModel(d).leg.get(c.id), ed = E.canEdit; if(!q || !_flShow(q.L)) return ""; const G = q.L, L = dwFlLen(G, d), hand = c.fl && _flHash(c.pts) !== c.fl.h, K = Object.keys(DW_FL_CD), at = c.cd ? `${c.cd.m}|${c.cd.w}` : "";
  return `<div class="dw-sec"><div class="dw-sh">${_flNm(G)} of ${_dwEsc(_flPnNm(G.pn))}</div><div class="dw-kv dw-kv3"><div><span>${q.i < 0 ? "Spur" : "Leg"}</span><b>${q.i < 0 ? "\u2014" : `${q.i + 1} of ${G.legs.length}`}</b></div><div><span>Devices</span><b>${G.D.length + G.sp.length}</b></div><div><span>Whole ${G.closed ? "loop" : "circuit"}</span><b>${L.ok ? dwFmtLen(L.to) + " m" : "\u2014"}</b></div></div>
    ${ed ? `<div class="dw-grid2">${_dwFld("Fixed with", `<select onchange="dwFlFix(this.value)">${(K.includes(at) ? K : K.concat([at])).map(k => `<option value="${k}" ${k === at ? "selected" : ""}>${_dwEsc(DW_FL_CD[k] || dwCdLb(c.cd))}</option>`).join("")}</select>`, "w")}</div>` : c.cd ? `<div class="dw-note">In ${_dwEsc(dwCdLb(c.cd))}.</div>` : ""}
    <div class="dw-note">${G.closed ? "It comes back to the panel: one break loses nothing." : "It does not come back: a break loses everything after it."}${L.ok ? ` About ${dwRound(L.r, 1)} \u03A9 for both cores of 1.5 mm\u00B2.` : ""}${hand ? " This leg was drawn another way by hand and stays so." : ""}</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwFlAgain()">Lay this leg again</button>${G.pn.far ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="dwFlOpen(${jsArg(G.pn.id)})">\u27F2 Wire again\u2026</button>`}<button type="button" class="btn btn-sm btn-secondary" onclick="dwFlDrop()">Take the ${G.closed ? "loop" : "circuit"} out</button></div>` : ""}</div>`;
}
window.dwFlFix = function(v){ const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit || !c) return; const q = dwFlModel(E.d).leg.get(c.id); dwEdBegin(); (q ? q.L.legs.concat(q.L.sp).map(l => l.c) : [c]).forEach(x => { if(v) x.cd = {m:v.split("|")[0], w:Number(v.split("|")[1]) || 20}; else delete x.cd; }); dwEdChanged(); dwEdPanel(); };
const _flMc0 = dwMepCableHTML; dwMepCableHTML = function(c){ let h = ""; try{ h = dwFlCableHTML(c); }catch(e){ console.warn("loops", e); } return h + _flMc0(c); };
// In the list of devices of the fire alarm
const _flPal0 = dwRtPaletteHTML;
dwRtPaletteHTML = function(sys){ const h = _flPal0(sys), E = _dwE; return sys !== "fa" || !h || !E || !E.canEdit ? h : h.replace('<div class="dw-rt-row">', `<div class="dw-rt-row"><button type="button" class="red" onclick="dwFlOpen()">\u27F2 Wire the loop</button>`); };

// ── A conduit of the cable's own ────────────────────────────────────────────
const DW_FL_RED = "#C62828";
function dwCdLb(q){ const M = DW_RT_CMAT[q && q.m] || DW_RT_CMAT.pvc; return `${M.sh} conduit \u00D8${Number(q && q.w) || 20}`; }
// How it looks in 3D (133): red, as fire alarm conduits are
function dwCdOf(c){ const q = c && c.cd; if(!q || !DW_RT_CMAT[q.m]) return null; return Object.assign(dwCkSkin({mat:q.m, w:Number(q.w) || 20}), {c:DW_FL_RED, m:/^(gi|emt|imc)$/.test(q.m) ? "paint" : "plastic", nm:"Fire alarm conduit " + DW_RT_CMAT[q.m].sh}); }
// No clips on a cable that lies in a conduit
const _flAcc0 = dwCbAcc; dwCbAcc = function(c, d){ const A = _flAcc0(c, d); if(c && c.cd) A.rows = A.rows.filter(r => r.k !== "clip" || r.set); return A; };

// ════════════════════════════════════════════════════════════════════════════
//  6 · CHECKS, QUANTITIES, SCHEDULE
// ════════════════════════════════════════════════════════════════════════════
function dwFlChecks(d){
  const M = dwFlModel(d), out = [], I = new Map((d.items || []).map(i => [i.id, i])), put = (t, std) => out.push({t, std:std || ""}), tg = L => { const q = L.map(id => _flTg(d, id)).filter(Boolean); return q.slice(0, 6).join(", ") + (q.length > 6 ? ` and ${q.length - 6} more` : ""); }; if(!M.L.length && !M.star.length) return out;
  M.P.forEach(P => { const n = _flNum((P.it.p || {}).lpn), k = P.L.filter(_flShow).length; if(n && k > n) put(`${_flPnNm(P)}: ${k} loops, the panel has ${n}.`); });
  M.star.forEach(S => { if(S.D.length > 1) put(`${_flPnNm(S.pn)}: ${S.D.length} devices have a cable of their own to the panel. That is right for a conventional panel with a zone on each; an addressable one needs one cable past all of them and back (Wire the loop).`, "BS 5839-1"); });
  M.L.forEach(G => {
    const nm = G.pn ? `${_flPnNm(G.pn)}, ${_flNm(G).toLowerCase()}` : "", all = G.D.concat(G.sp.map(s => s.b)), L = dwFlLen(G, d); if(!G.pn){ put(`The fire alarm cable past ${tg(G.D)} reaches no panel.`); return; }
    if(!G.closed && G.D.length > 1) put(`${nm}: it does not come back to the panel. One break loses every device after it. That is right for a zone of a conventional panel with an end of line device; the loop of an addressable one comes back.`, "EN 54-13, BS 5839-1");
    if(G.sp.length) put(`${nm}: ${tg(G.sp.map(s => s.b))} ${G.sp.length === 1 ? "hangs" : "hang"} on a spur. A break there loses ${G.sp.length === 1 ? "it" : "them"}: put an isolator where the spur leaves.`, "BS 5839-1");
    const cap = _flNum((G.pn.it.p || {}).lmx); if(cap ? all.length > cap : all.length > 126) put(`${nm}: ${all.length} devices${cap ? `, the panel takes ${cap} on a loop.` : ". Many panels take 126 addresses on a loop: check it, or make two loops."}`);
    if(G.closed){ let k = 0, m = 0; G.D.forEach(id => { if((I.get(id).p || {}).iso) k = 0; m = Math.max(m, ++k); }); if(m > DW_FL.en54) put(`${nm}: ${m} devices one after the other without an isolator. One short circuit may not take out more than ${DW_FL.en54}.`, "EN 54-2, EN 54-17"); }
    if(L.ok && L.m - L.sp > DW_FL.far) put(`${nm}: about ${dwFmtLen(L.m - L.sp)} m of cable, ${Math.round(L.r)} \u03A9 on 1.5 mm\u00B2. Most panels take about 2 km and 50 \u03A9: ask the maker, use 2.5 mm\u00B2 or make two loops.`);
  });
  const by = new Map(); (d.items || []).forEach(it => { if(!_flIs(it)) return; const p = it.p || {}, a = _flNum(p.addr); if(!a) return; const q = M.at.get(it.id), P = q && q.L && q.L.pn ? q.L.pn.id : p.pnl || "", k = `${P}|${_flNum(p.loop) || 1}|${a}`; if(!by.has(k)) by.set(k, []); by.get(k).push(it); }); by.forEach((L, k) => { if(L.length > 1) put(`Address ${k.split("|")[1]}/${_fl2(Number(k.split("|")[2]))} is used ${L.length} times: ${tg(L.map(i => i.id))}.`); });
  if(M.off.length && M.L.some(_flShow)) put(`${M.off.length === 1 ? "One fire alarm device is" : M.off.length + " fire alarm devices are"} on no cable: ${tg(M.off.map(i => i.id))}.`); return out;
}
if(typeof dwCbAllChecks === "function"){ const _flChk0 = dwCbAllChecks; dwCbAllChecks = function(d){ return _flChk0(d).concat(dwFlChecks(d).map(w => ({c:null, lb:"Fire alarm loop", w}))); }; }
// Walls that the cables of a loop go through: a sleeve and fire stop each
function dwFlHoles(d){ const W = _cwWalls(d); if(!W.length) return 0; let n = 0; (d.cables || []).forEach(c => { if(!c.fl || !_flC(c)) return; const p = c.pts; for(let i = 2; i < p.length; i += 2) n += _cwCross(W, [p[i - 2], p[i - 1]], [p[i], p[i + 1]]) % 4; }); return n; }
const _flBoq0 = dwGsBoq;
dwGsBoq = function(d, add){
  _flBoq0(d, add); const sys = DW_SYS.fa.lb, put = (k, lb, u, q) => { if(q > 0) add(k, ["", _dwCbLbOv(d, k) || lb, _dwCbModel(d, k), sys, u, q]); }, L = (d.cables || []).filter(c => c.fl || c.cd), cd = new Map();
  put("fl|iso", "Short-circuit isolator of the fire alarm loop, in the base or as a module (EN 54-17)", "No.", (d.items || []).filter(it => _flIs(it) && (it.p || {}).iso).length); if(!L.length) return; put("fl|slv", "Sleeve through a wall for a fire alarm cable, closed with fire stop on both faces", "No.", dwFlHoles(d));
  if(L.some(c => c.fl)) put("fl|eol", "End of line device of a fire alarm circuit", "No.", dwFlModel(d).L.filter(G => G.fl && G.pn && !G.closed).length);
  L.forEach(c => { if(!c.cd) return; const l = dwCableLen(c, d); if(!l.ok) return; const k = c.cd.m + "|" + (Number(c.cd.w) || 20), q = cd.get(k) || {m:0, s:new Set()}; q.m += l.plan + l.vert; [c.from, c.to].forEach(id => { if(_flIs((d.items || []).find(x => x.id === id))) q.s.add(id); }); cd.set(k, q); });
  cd.forEach((q, k) => { const [m, w] = k.split("|"), M = DW_RT_CMAT[m] || DW_RT_CMAT.pvc; put("fl|cd|" + k, `Conduit \u00D8${w} mm, ${_dwPoLc(M.lb)}, red, for the fire alarm (${M.std})`, "m", Math.ceil(q.m)); put("fl|cc|" + k, `Coupler ${M.sh} \u00D8${w} mm, red (estimate)`, "No.", Math.ceil(q.m / 3)); put("fl|cs|" + k, `Saddle for conduit \u00D8${w} mm, every 1.2 m (estimate)`, "No.", Math.ceil(q.m / 1.2)); put("fl|cb|" + k, `Conduit box \u00D8${w} mm at each device, red`, "No.", q.s.size); });
};
// The schedule: every loop in the order of its cable
function dwFlRows(d){
  const M = dwFlModel(d), rows = [], I = new Map((d.items || []).map(i => [i.id, i])), zone = _flZone(d), zn = id => { const z = zone && zone(id); const q = z && (d.zones || []).find(x => x.id === z); return q ? q.lb || "" : ""; }, G0 = M.L.filter(G => G.pn && (_flShow(G) || G.D.length > 1));
  G0.forEach(G => {
    const L = dwFlLen(G, d); let run = 0; rows.push({sec:`${_flNm(G)} of ${_flPnNm(G.pn)}${G.pn.far && typeof dwBldLb === "function" ? " on " + dwBldLb(G.pn.far) : ""}: ${_flPl(G.D.length + G.sp.length, "device")}${L.ok ? `, ${dwFmtLen(L.to)} m of ${typeof dwRtCabShort === "function" ? dwRtCabShort(G.legs[0].c, d) : ""} to order, ${dwRound(L.r, 1)} \u03A9` : ""}, ${G.closed ? "comes back to the panel" : "does not come back"}`}, {hd:["ADDRESS", "DEVICE", "TYPE", "ROOM", "ZONE", "CABLE TO IT", "LENGTH (m)", "FROM A (m)", "ISOLATOR", "NOTE"]});
    const one = (l, id, sp) => { const it = I.get(id), len = dwCableLen(l.c, d); if(!sp) run += len.plan + len.vert; const adr = it ? dwFlAdr(it, null) : ""; rows.push([adr || "\u2014", it ? it.tag || "" : _flPnNm(G.pn), it ? _flPn(it) ? "Back to the panel, end B" : (dwKind(it.k) || {}).lb || "" : "Back to the panel, end B", it ? _dwrkRoom(d, it) : "", it ? zn(id) : "", l.c.tag || "", len.ok ? dwRound(len.plan + len.vert, 1) : "", len.ok && !sp ? dwRound(run, 1) : "", it && (it.p || {}).iso ? "Yes" : "", sp ? "On a spur" : ""]); };
    G.legs.forEach(l => one(l, l.b)); G.sp.forEach(s => one(s, s.b, 1));
  });
  return {w:[0.07, 0.11, 0.17, 0.17, 0.12, 0.11, 0.08, 0.08, 0.07, 0.08], rows};
}
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.fls = {lb:"Fire alarm loops", table:true, ck:"Fire alarm loops", off:true};
if(typeof dwGsSheetPages === "function"){
  const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems, sh = dwGsSheets, has = d => dwFlModel(d).L.some(G => G.pn && (_flShow(G) || G.D.length > 1));
  dwGsSheetPages = function(d, kind, per){ return kind === "fls" ? (has(d) ? dwMepChunks(dwFlRows(d).rows, per) : []) : pg(d, kind, per); };
  dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "fls") dwMepTable(P, dwFlRows(d).w, chunk, A, f); else pt(P, d, kind, chunk, A, f); };
  dwGsEmptyNote = function(kind){ return kind === "fls" ? "No fire alarm loop yet. Lay one with Wire the loop, in the list of fire alarm devices." : em(kind); };
  dwGsMenuItems = function(d, ed){ const out = mi(d, ed), n = has(d) ? dwFlModel(d).L.filter(G => G.pn && (_flShow(G) || G.D.length > 1)).length : 0; if(n) out.push({v:"cb_fls", label:`\u27F2 Fire alarm loops (${n})`}); return out; };
  dwGsSheets = function(d, sheet){
    sh(d, sheet); if(!has(d)) return; const M = dwFlModel(d), R = dwFlRows(d).rows; let cur = "";
    sheet("Fire alarm loops", "Fire alarm loops: devices, cable and resistance", ["Panel", "Loop", "Devices", "Closed", "Spurs", "Isolators", "Cable", "Installed (m)", "To order (m)", "Resistance (\u03A9, 1.5 mm\u00B2)"], M.L.filter(G => G.pn && (_flShow(G) || G.D.length > 1)).map(G => { const L = dwFlLen(G, d), all = G.D.concat(G.sp.map(s => s.b)); return [_flPnNm(G.pn), G.n, all.length, G.closed ? "Yes" : "No", G.sp.length || "", all.filter(id => ((d.items.find(x => x.id === id) || {}).p || {}).iso).length || "", dwCbLabel(G.legs[0].c), L.ok ? dwRound(L.m, 1) : "", L.ok ? dwRound(L.to, 1) : "", L.ok ? dwRound(L.r, 2) : ""]; }));
    sheet("Loop devices", "Every device in the order of its loop", ["Loop", "Address", "Device", "Type", "Room", "Zone", "Cable to it", "Length (m)", "From A (m)", "Isolator", "Note"], R.map(r => { if(r.sec){ cur = r.sec.split(":")[0]; return null; } return Array.isArray(r) ? [cur].concat(r) : null; }).filter(Boolean));
  };
}
Object.assign(window, {DW_FL, dwFlIsoPrims, dwFlModel, dwFlPlan, dwFlAdd, dwFlTend, dwFlChecks, dwFlRows, dwFlLen, dwFlAdr, dwFlLb, dwFlHoles, dwCdOf, dwCdLb});
window._dwNetReady = _dwNetReady;
// The mark that every drawing file has arrived (01-core waits for it): it stands in the last one
function _dwNetReady(){ return true; }
