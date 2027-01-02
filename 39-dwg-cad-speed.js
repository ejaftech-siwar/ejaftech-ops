// ═══════════════════════════════════════════════════════════════════════════
// 39 · DRAWINGS — SPEED ON LARGE AUTOCAD FILES (v302)
// The imported drawing is drawn in tiles. A tile off screen is hidden, so
// the phone paints only what is in view. Detail too small to see at the
// current zoom is hidden too. After an edit only the objects that changed
// are worked out again, and only their tiles are drawn again.
// ═══════════════════════════════════════════════════════════════════════════

const DW_SP_PTS = 20000;        // points aimed at per tile
const DW_SP_MAXN = 12;          // at most 12 × 12 tiles
const DW_SP_PATCH = 3000;       // more changed objects than this: draw it all again
const DW_SP_FINE = 1500;        // a shape smaller than 1/1500 of the drawing is fine detail
const DW_SP_BIG = 120000;       // v349: a plan of more points has smaller tiles, and its detail in three sizes, each shown from the zoom at which it can be seen

// Coordinates are written to a step far below anything that can be seen:
// a millionth of the drawing's size, and never finer than 0.001.
function _dwSpQ(sz){
  if(!(sz > 0)) return 0.001;
  const q = Math.pow(10, Math.floor(Math.log10(sz / 2e6)));
  return Math.max(0.001, q);
}
// Points are counted in whole steps, so each relative step is exact and the
// path never drifts; a step count divided by a power of ten prints as the
// short decimal itself.
function _dwSpPath(p, z, q){
  const inv = 1 / q, sc = q < 1 ? Math.round(1 / q) : 0;
  const f = sc ? (n => n / sc) : (n => n * q);
  let px = Math.round(p[0] * inv), py = Math.round(p[1] * inv), s = "M" + f(px) + " " + f(py), first = true;
  for(let j = 2; j < p.length; j += 2){
    const x = Math.round(p[j] * inv), y = Math.round(p[j + 1] * inv), dx = x - px, dy = y - py;
    s += (first ? "l" : " ") + f(dx) + (dy < 0 ? "" : " ") + f(dy);
    first = false; px = x; py = y;
  }
  if(z) s += "Z";
  return s;
}

// The tile grid for a view, kept with it.
function _dwSpGrid(bg){
  const C = bg.cad || bg;                              // v349: outlines too, once they are many
  if(C.spg) return C.spg;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, pts = 0;
  for(const L of bg.layers){
    for(const g of L.polys){ const p = g.p; pts += p.length / 2; for(let i = 0; i < p.length; i += 2){ const x = p[i], y = p[i + 1]; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } }
    for(const t of L.texts){ pts++; if(t.x < x0) x0 = t.x; if(t.x > x1) x1 = t.x; if(t.y < y0) y0 = t.y; if(t.y > y1) y1 = t.y; }
  }
  if(!isFinite(x0)){ x0 = y0 = 0; x1 = y1 = 1; }
  const big = pts > DW_SP_BIG, n = Math.max(1, Math.min(big ? 16 : DW_SP_MAXN, Math.round(Math.sqrt(pts / (big ? 6000 : DW_SP_PTS))))), sz = Math.max(x1 - x0, y1 - y0) || 1;
  C.spg = {x0, y0, n, cw:(x1 - x0) / n || 1, ch:(y1 - y0) / n || 1, q:_dwSpQ(sz), fine:sz / DW_SP_FINE, big};
  return C.spg;
}
function _dwSpCell(G, x, y){
  const i = Math.max(0, Math.min(G.n - 1, Math.floor((x - G.x0) / G.cw))), j = Math.max(0, Math.min(G.n - 1, Math.floor((y - G.y0) / G.ch)));
  return j * G.n + i;
}
// Which tile a shape goes in, and its box.
function _dwSpPolyInfo(G, g){
  const p = g.p;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(let i = 0; i < p.length; i += 2){ const x = p[i], y = p[i + 1]; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
  return {t:_dwSpCell(G, (x0 + x1) / 2, (y0 + y1) / 2), bb:[x0, y0, x1, y1]};
}
function _dwSpTextBB(t){
  const w = t.h * 0.62 * Math.max(1, String(t.s).length);
  return [t.x - w, t.y - w, t.x + w, t.y + w];
}

// Everything on screen, tile by tile. Each tile keeps a list of what is in
// it, so one tile can be drawn again by itself.
function dwSpRender(g, bg, d, o){
  const E = _dwE, G = _dwSpGrid(bg), tiles = new Map(), hs = [];
  const tileOf = t => { let T = tiles.get(t); if(!T){ T = {t, P:[], X:[], bb:[Infinity, Infinity, -Infinity, -Infinity]}; tiles.set(t, T); } return T; };
  const grow = (T, b) => { const B = T.bb; if(b[0] < B[0]) B[0] = b[0]; if(b[1] < B[1]) B[1] = b[1]; if(b[2] > B[2]) B[2] = b[2]; if(b[3] > B[3]) B[3] = b[3]; };
  if(bg.pl) _dwPlOrder(bg, G);                        // v388: a plotted page: what lies over what
  for(const L of bg.layers){
    for(const p of L.polys){ const I = _dwSpPolyInfo(G, p), T = tileOf(_dwPlKey(G, p, I.t)); T.P.push({k:L.k, g:p, bb:I.bb}); grow(T, I.bb); }
    for(const t of L.texts){ hs.push(t.h); const T = tileOf(_dwPlKey(G, t, _dwSpCell(G, t.x, t.y))); T.X.push({k:L.k, t}); grow(T, _dwSpTextBB(t)); }
  }
  if(hs.length){ hs.sort((a, b) => a - b); E.bgTxtH = hs[Math.floor(hs.length / 2)]; }
  const order = [...tiles.keys()].sort((a, b) => a - b), parts = [];
  for(const t of order){ const T = tiles.get(t); parts.push(`<g data-t="${t}">${_dwSpTileHTML(bg, T, d, G)}</g>`); }
  g.innerHTML = parts.join("");
  if(o && bg.o && (Math.abs(bg.o[0] - o[0]) > 1e-6 || Math.abs(bg.o[1] - o[1]) > 1e-6)) g.setAttribute("transform", `translate(${_dwN(bg.o[0] - o[0])} ${_dwN(bg.o[1] - o[1])})`);
  else g.removeAttribute("transform");
  // the tile elements, in the order they were written
  const kids = g.children, els = new Map();
  if(kids && kids.length === order.length) order.forEach((t, i) => { els.set(t, kids[i]); tiles.get(t).el = kids[i]; });
  E._sp = {g, bg, tiles, ok:!!(kids && kids.length === order.length), G};
  dwEdApplyView();
}
// One tile's shapes and texts, layer by layer in the drawing's own order.
function _dwSpTileHTML(bg, T, d, G){
  if(bg.pl) return _dwPlTile(bg, T, d, G);
  const E = _dwE, gray = d.bgMode !== "color", hid = E.view.lay || {}, out = [];
  const lays = new Map(); bg.layers.forEach((L, i) => lays.set(L.k, {L, i, by:new Map(), fill:new Map(), fine:new Map(), f1:new Map(), f2:new Map(), tx:[]}));
  for(const it of T.P){
    const S = lays.get(it.k); if(!S) continue;
    const L = S.L, g2 = it.g;
    if(hid[L.n] === false || g2.f === 2) continue;      // a hatch's boundary: picked, not drawn
    const lc = gray ? "#8D99A6" : dwAci(L.c), col = gray || g2.c == null ? lc : dwAci(g2.c === 0 ? 7 : g2.c);
    const size = g2.f !== 1 ? Math.max(it.bb[2] - it.bb[0], it.bb[3] - it.bb[1]) : 0;
    const tgt = g2.f === 1 ? S.fill : size < G.fine ? S.fine : G.big && size < 2 * G.fine ? S.f1 : G.big && size < 4 * G.fine ? S.f2 : S.by;
    let a = tgt.get(col); if(!a){ a = []; tgt.set(col, a); }
    a.push(_dwSpPath(g2.p, g2.z, G.q));
  }
  for(const it of T.X){ const S = lays.get(it.k); if(S && hid[S.L.n] !== false) S.tx.push(it.t); }
  [...lays.values()].sort((a, b) => a.i - b.i).forEach(S => {
    const L = S.L, dim = L.lock ? ` opacity=".5"` : "", lc = gray ? "#8D99A6" : dwAci(L.c);
    S.fill.forEach((a, col) => out.push(`<path d="${a.join("")}" fill="${col}" fill-opacity=".55" fill-rule="evenodd" stroke="${col}" stroke-width="0.5" vector-effect="non-scaling-stroke"${dim}/>`));
    S.by.forEach((a, col) => out.push(`<path d="${a.join("")}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"${dim}/>`));
    S.f2.forEach((a, col) => out.push(`<path class="dw-f2" d="${a.join("")}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"${dim}/>`));
    S.f1.forEach((a, col) => out.push(`<path class="dw-f1" d="${a.join("")}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"${dim}/>`));
    S.fine.forEach((a, col) => out.push(`<path class="dw-fine" d="${a.join("")}" fill="none" stroke="${col}" stroke-width="0.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"${dim}/>`));
    if(S.tx.length){
      const tl = [];
      for(const t of S.tx){
        let r = t.r || 0, al = t.al;
        r = ((r % 360) + 360) % 360;
        if(r > 90.5 && r <= 270.5){ r -= 180; al = al === "l" ? "r" : al === "r" ? "l" : al; }
        tl.push([t.h, _dwTextSVG(t.s, t.x, t.y, t.h, r, al, t.va, gray ? "#6B7785" : (t.c != null ? dwAci(t.c === 0 ? 7 : t.c) : lc), false)]);
      }
      out.push(_dwTxGroups(tl, dim));
    }
  });
  return out.join("");
}

// Hide the tiles off screen, and the fine detail when it is too small to see.
// Called on every move of the view, so it only touches tiles that change.
function dwSpCull(){
  const E = _dwE, S = E && E._sp;
  if(!S || !S.ok || !E.els || E.bg !== S.bg || typeof dwEdSize !== "function") return;
  const [W, H] = dwEdSize(), o = dwOrigin(E.d), bo = S.bg.o || [0, 0];
  // the screen in the tiles' own coordinates, with half a screen to spare
  const mx = W / 2 / E.s, my = H / 2 / E.s;
  const x0 = (0 - E.tx) / E.s + o[0] - bo[0] - mx, x1 = (W - E.tx) / E.s + o[0] - bo[0] + mx;
  const y0 = (E.ty - H) / E.s + o[1] - bo[1] - my, y1 = E.ty / E.s + o[1] - bo[1] + my;
  S.tiles.forEach(T => {
    const B = T.bb, show = !(B[2] < x0 || B[0] > x1 || B[3] < y0 || B[1] > y1);
    if(T.el && T.vis !== show){ T.vis = show; if(show) T.el.removeAttribute("display"); else T.el.setAttribute("display", "none"); }
  });
  if(E.els.bg && E.els.bg.classList) { const q = S.bg.pl ? 0.5 : 1.2; E.els.bg.classList.toggle("dw-nofine", E.s * S.G.fine < q); if(S.G.big){ E.els.bg.classList.toggle("dw-nof1", E.s * S.G.fine < q / 2); E.els.bg.classList.toggle("dw-nof2", E.s * S.G.fine < q / 4); } }
  if(S.bg.pl > 0 && E.els.bg && E.els.bg.style && E.els.bg.style.setProperty){ const pk = Number((E.s * S.bg.pl).toPrecision(3)); if(S.g._pk !== pk){ S.g._pk = pk; E.els.bg.style.setProperty("--pk", pk); } }      // v388: how many points of the screen a millimetre of the paper has: the lines are as wide as they were plotted
}

// ── v388: a page of a PDF, drawn as it was plotted ───────────────────────────
// Its own colours, its lines as wide as on the paper, and everything over each other as on the paper. To keep the drawing in a few hundred paths,
// what may lie at one height is put at one: the first areas lowest, the lines and texts on them, then an area that lies over those lines, and so on.
const DW_PL_MAX = 48;      // heights at most; what comes after lies at the topmost
function _dwPlOrder(bg, G){
  const I = new Map(), pl = bg.pl, kind = (g, t) => t ? 2 : g.f === 1 ? 1 : 0;
  for(const L of bg.layers){
    for(const g of L.polys){ if(g.f === 2) continue; let q = I.get(g.id); if(!q) I.set(g.id, q = {id:g.id, n:g.n, P:[], X:[], f:0}); q.P.push(g); if(g.f === 1) q.f = 1; }
    for(const t of L.texts){ let q = I.get(t.id); if(!q) I.set(t.id, q = {id:t.id, n:t.n, P:[], X:[], f:0}); q.X.push(t); }
  }
  const A = [...I.values()].sort((a, b) => a.n - b.n), N = Math.max(64, Math.min(512, Math.round(Math.sqrt(A.length) * 4))), sz = Math.max(G.cw, G.ch) * G.n || 1, c = sz / N, F = new Uint8Array(N * N), S = new Int32Array(N * N), M = new Uint8Array(N * N), C = new Int32Array(N * N);
  const cl = v => v < 0 ? 0 : v >= N ? N - 1 : v, ci = x => cl(Math.floor((x - G.x0) / c)), cj = y => cl(Math.floor((y - G.y0) / c)), st = new Map();
  const cells = q => { // where it lies, in squares
    const K = new Set(); for(const g of q.P){ const p = g.p, n = p.length >> 1, m = g.z ? n : n - 1;
      for(let i = 0; i < m; i++){ const a = 2 * i, b = 2 * ((i + 1) % n), x0 = (p[a] - G.x0) / c, y0 = (p[a + 1] - G.y0) / c, x1 = (p[b] - G.x0) / c, y1 = (p[b + 1] - G.y0) / c, s = Math.min(2 * N, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5)) || 1; for(let t = 0; t <= s; t++) K.add(cl(Math.floor(y0 + (y1 - y0) * t / s)) * N + cl(Math.floor(x0 + (x1 - x0) * t / s))); } }
    if(q.f){ let y0 = Infinity, y1 = -Infinity; for(const g of q.P) for(let i = 1; i < g.p.length; i += 2){ if(g.p[i] < y0) y0 = g.p[i]; if(g.p[i] > y1) y1 = g.p[i]; }
      for(let j = cj(y0); j <= cj(y1); j++){ const Y = G.y0 + (j + 0.5) * c, X = []; for(const g of q.P){ const p = g.p, n = p.length; for(let i = 0, k = n - 2; i < n; k = i, i += 2) if((p[i + 1] > Y) !== (p[k + 1] > Y)) X.push((p[k] - p[i]) * (Y - p[i + 1]) / (p[k + 1] - p[i + 1]) + p[i]); } X.sort((a, b) => a - b); for(let k = 0; k + 1 < X.length; k += 2) for(let i = ci(X[k]); i <= ci(X[k + 1]); i++) K.add(j * N + i); } }
    for(const t of q.X){ const w = t.w > 0 ? t.w : t.h * 0.62 * t.s.length, a = (t.r || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), s = Math.min(64, Math.ceil(w / c) + 1); for(let i = 0; i <= s; i++) for(const v of [0, 0.5, 1]) K.add(cj(t.y + uy * w * i / s + ux * t.h * v) * N + ci(t.x + ux * w * i / s - uy * t.h * v)); }
    return K;
  };
  G.key = new Map(); let top = 0;
  for(const q of A){
    const g = q.P[0] || q.X[0], col = _dwPlInk(g), K = cells(q); let lv = 0; q.sm = q.f && !q.X.length && _dwPlSmall(q.P, pl);
    if(q.f && !q.sm && !g.mu){ // an area: over the lines that came before it, and over an area of another colour
      const s = col * 128 + Math.round((g.op > 0 ? g.op : 1) * 100); let id = st.get(s); if(id === undefined) st.set(s, id = st.size + 1);
      for(const k of K){ if(M[k] && C[k] !== col && M[k] > lv) lv = M[k]; else if(M[k] && M[k] - 1 > lv) lv = M[k] - 1; if(F[k]){ const v = S[k] === id ? F[k] - 1 : F[k]; if(v > lv) lv = v; } } if(lv > DW_PL_MAX) lv = DW_PL_MAX;
      for(const k of K){ if(F[k] !== lv + 1){ F[k] = lv + 1; S[k] = id; } else if(S[k] !== id) S[k] = -1; }
    } else { for(const k of K) if(F[k] && F[k] - 1 > lv) lv = F[k] - 1; if(!g.mu) for(const k of K){ if(M[k] < lv + 1){ M[k] = lv + 1; C[k] = col; } else if(M[k] === lv + 1 && C[k] !== col) C[k] = -1; } }
    if(lv > top) top = lv; G.key.set(q.id, lv);
  }
  G.top = top; return G;
}
// An area under a millimetre on the paper: an arrow's head, a dot.
function _dwPlSmall(P, pl){ let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for(const g of P) for(let i = 0; i < g.p.length; i += 2){ const x = g.p[i], y = g.p[i + 1]; if(x < a) a = x; if(x > c) c = x; if(y < b) b = y; if(y > d) d = y; } return Math.max(c - a, d - b) < 1.1 * pl; }
// The tile of a shape: its height first, so that the tiles of one height are all drawn before those of the next. All outlines of one object go into one.
function _dwPlKey(G, g, t){ if(!G.key) return t; let v = G.key.get(g.id); if(v === undefined) v = G.top || 0; if(typeof v === "number" && v <= DW_PL_MAX){ v = "t" + (v * 4096 + t); G.key.set(g.id, v); } return Number(v.slice(1)); }
// The colour of a shape: its own where the page gave it one.
function _dwPlInk(g, L){ if(g.tc != null) return g.tc & 0xFFFFFF; const c = g.c != null ? (g.c === 0 ? 7 : g.c) : L ? L.c : 7, h = dwAci(c); return /^#[0-9a-f]{6}$/i.test(h) ? parseInt(h.slice(1), 16) : 0; }
// In grey: pale stays pale and dark stays darker, so that the plan can still be read under the devices.
function _dwPlCol(c, gray, fill){
  if(!gray) return "#" + c.toString(16).padStart(6, "0"); const l = Math.min(1, (0.299 * (c >> 16 & 255) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255)) / 255), a = fill ? [0xA4, 0xAE, 0xB9] : [0x74, 0x80, 0x8E], b = fill ? [0xFF, 0xFF, 0xFF] : [0xCC, 0xD3, 0xDA], k = Math.round(l * 12) / 12;
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
const _dwPlTurn = new WeakMap();      // the outlines of an area, each in the sense that fills it once: [[points, closed], …]
function _dwPlLoops(P){
  let R = _dwPlTurn.get(P[0]); if(R && R.n === P.length) return R; const ar = p => { let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a; }, inn = (p, x, y) => { let c = false; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const A = P.map(g => ar(g.p)), few = P.length <= 400; R = P.map((g, i) => { let d = 0; if(few && P.length > 1) for(let j = 0; j < P.length; j++) if(j !== i && Math.abs(A[j]) > Math.abs(A[i])){ const p = g.p, m = p.length >> 1; let c = 0; for(let q = 0; q < 3; q++){ const k = Math.floor(m * q / 3), e = (k + 1) % m; if(inn(P[j].p, (p[2 * k] + p[2 * e]) / 2, (p[2 * k + 1] + p[2 * e + 1]) / 2)) c++; } if(c >= 2) d++; }
    if((A[i] > 0) === (d % 2 === 0)) return g.p; const v = []; for(let k = g.p.length - 2; k >= 0; k -= 2) v.push(g.p[k], g.p[k + 1]); return v; }); R.n = P.length; _dwPlTurn.set(P[0], R); return R;
}
function _dwPlText(t, col, op){
  const f = t.pf || "", s = (typeof _dwBidi === "function" ? _dwBidi : String)(t.s), anc = t.al === "c" ? "middle" : t.al === "r" ? "end" : "start", bl = t.va === "m" ? "central" : t.va === "t" ? "hanging" : "auto", r = t.r || 0;
  return `<text transform="translate(${_dwN(t.x)} ${_dwN(t.y)}) scale(1 -1)${r ? ` rotate(${_dwN(-r)})` : ""}" font-size="${_dwN(t.h / 0.716)}" text-anchor="${anc}" dominant-baseline="${bl}" fill="${col}"${op}${t.w > 0 ? ` textLength="${_dwN(t.w)}" lengthAdjust="spacingAndGlyphs"` : ""}${/s/.test(f) ? ` font-family="Georgia, 'Times New Roman', serif"` : /m/.test(f) ? ` font-family="monospace"` : ""}${/b/.test(f) ? ` font-weight="700"` : /t/.test(f) ? ` font-weight="200"` : ""}${/i/.test(f) ? ` font-style="italic"` : ""}>${_dwEsc(s)}</text>`;
}
function _dwPlTile(bg, T, d, G){
  const E = _dwE, gray = d.bgMode !== "color", hid = E.view.lay || {}, LY = new Map(bg.layers.map(L => [L.k, L])), out = [], fill = new Map(), thin = [], line = new Map(), dots = new Map(), tx = new Map(), by = new Map(), add = (M, k, v) => { const a = M.get(k); if(a) a.push(v); else M.set(k, [v]); };
  for(const it of T.P){
    const L = LY.get(it.k), g = it.g; if(!L || hid[L.n] === false || g.f === 2) continue; const lk = L.lock ? 1 : 0;
    if(g.f === 1){ let q = by.get(g.id); if(!q) by.set(g.id, q = {P:[], g, L, lk}); q.P.push(g); continue; }
    const s = Math.max(it.bb[2] - it.bb[0], it.bb[3] - it.bb[1]), cls = s < G.fine ? " class=\"dw-fine\"" : G.big && s < 2 * G.fine ? " class=\"dw-f1\"" : G.big && s < 4 * G.fine ? " class=\"dw-f2\"" : "";
    add(line, [_dwPlCol(_dwPlInk(g, L), gray, 0), g.lw || 0, g.op > 0 ? g.op : 1, lk, cls].join("|"), _dwSpPath(g.p, g.z, G.q));
  }
  by.forEach(q => { const g = q.g, col = _dwPlCol(_dwPlInk(g, q.L), gray, 1), op = g.op > 0 ? g.op : 1, k = [col, op, q.lk].join("|"), s = _dwPlLoops(q.P).map(p => _dwSpPath(p, 1, G.q)).join(""); if(op < 1 && !g.mu) thin.push([k, s]); else add(!g.mu && _dwPlSmall(q.P, bg.pl) ? dots : fill, k + (g.mu ? "|m" : ""), s); });
  for(const it of T.X){ const L = LY.get(it.k); if(!L || hid[L.n] === false) continue; const t = it.t, lk = L.lock ? 1 : 0; add(tx, lk, [t.h, _dwPlText(t, _dwPlCol(_dwPlInk(t, L), gray, 0), t.op > 0 ? ` opacity="${t.op}"` : "")]); }
  const area = (k, s) => { const [c, o, l] = k.split("|"); out.push(`<path d="${s}" fill="${c}"${Number(o) < 1 ? ` fill-opacity="${o}"` : ` stroke="${c}" stroke-width="0.3" vector-effect="non-scaling-stroke"`}${l === "1" ? ` opacity=".5"` : ""}/>`); };
  fill.forEach((a, k) => { if(!/m$/.test(k)) area(k, a.join("")); }); fill.forEach((a, k) => { if(/m$/.test(k)) area(k, a.join("")); });
  if(thin.length <= 250) thin.forEach(q => area(q[0], q[1])); else { const M = new Map(); thin.forEach(q => add(M, q[0], q[1])); M.forEach((a, k) => area(k, a.join(""))); }      // see-through areas: where two lie over each other it is darker, as on the paper
  line.forEach((a, k) => { const [c, w, o, l, cls] = k.split("|"); out.push(`<path${cls} d="${a.join("")}" fill="none" stroke="${c}" ${Number(w) > 0 ? `style="stroke-width:max(0.7px,calc(var(--pk)*${Number(w) / 100}px))"` : `stroke-width="0.7"`} vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"${Number(o) < 1 ? ` stroke-opacity="${o}"` : ""}${l === "1" ? ` opacity=".5"` : ""}/>`); });
  dots.forEach((a, k) => area(k, a.join(""))); tx.forEach((a, l) => out.push(_dwTxGroups(a, l ? ` opacity=".5"` : "")));
  return out.join("");
}

// ── After an edit ────────────────────────────────────────────────────────────
// The new view from the old one: only what changed is worked out again.
// Returns null when it is simpler and safer to build it all again (layers or
// blocks changed, or a great many objects did).
function dwCadViewPatch(old, base, cad){
  const C = old && old.cad;
  if(!C || C.base !== base) return null;
  const bks = JSON.stringify((cad && cad.bk) || null);
  if(C.bks !== bks) return null;                 // a block was made or changed
  if((C.hk || "null") !== _dwCxHk(cad)) return null;      // v350: objects became devices, or came back
  const V = dwCadEnts(base, cad), lays = dwCadLayers(base, cad);
  if(JSON.stringify(lays) !== JSON.stringify(C.lays)) return null;
  const ch = new Set(), now = new Map();
  for(const e of V.ents){ now.set(e.id, e); if(C.byId.get(e.id) !== e) ch.add(e.id); if(ch.size > DW_SP_PATCH) return null; }
  C.byId.forEach((e, id) => { if(!now.has(id)) ch.add(id); });
  if(ch.size > DW_SP_PATCH) return null;
  const o = old.o || [0, 0], byK = new Map(), touched = new Set();
  const layers = old.layers.map(L => { const N = Object.assign({}, L); byK.set(L.k, N); return N; });
  // v350: a wipeout that changed uncovers and covers others: drawn again whole
  for(const id of ch) for(const e of [C.byId.get(id), now.get(id)]) if(e && dwCadTess(e, base).mk) return null;
  const mk = C.mk ? C.mk.again(V.ents) : null, at = mk ? new Map(V.ents.map((e, i) => [e.id, i])) : null;
  // the layers the old shapes were on, and the new ones go on
  const layOf = (e, T) => { const s = new Set([e.l]); T.P.forEach(g => s.add(g.l || e.l)); T.X.forEach(t => s.add(t.l || e.l)); return s; };
  for(const id of ch){
    const e0 = C.byId.get(id), e1 = now.get(id);
    if(e0){ layOf(e0, dwCadTess(e0, base)).forEach(k => touched.add(k)); const N = byK.get(e0.l); if(N) N.ents--; }
    if(e1){ const T = dwCadTess(e1, base); for(const k of layOf(e1, T)){ if(!byK.has(k)) return null; touched.add(k); } }
  }
  touched.forEach(k => { const N = byK.get(k); if(!N) return; N.polys = N.polys.filter(g => !ch.has(g.id)); N.texts = N.texts.filter(t => !ch.has(t.id)); });
  const added = [], at0 = base.pl ? at || new Map(V.ents.map((e, i) => [e.id, i])) : null;
  for(const id of ch){
    const e = now.get(id); if(!e) continue;
    const Le = byK.get(e.l);
    if(Le) Le.ents++;
    if(C.hd && C.hd.has(String(id)) && !C.hd.get(String(id))) continue;
    const T = _dwCxOf(e, base, C.hd, mk, at ? at.get(id) : 0);
    for(const g of T.P){
      const N = byK.get(g.l || e.l), p = g.p, q = new Array(p.length);
      for(let i = 0; i < p.length; i += 2){ q[i] = p[i] - o[0]; q[i + 1] = p[i + 1] - o[1]; }
      const pg = {z:g.z, p:q, c:g.c, id:e.id}; if(g.f) pg.f = g.f; if(g.w) pg.w = 1; if(base.pl){ _dwCPlot(pg, e, g.c, N, at0.get(id)); if(e.lw > 0 && !g.f) pg.lw = e.lw; }
      N.polys.push(pg); added.push({k:N.k, g:pg});
    }
    for(const t of T.X){ const N = byK.get(t.l || e.l), tx = {x:t.x - o[0], y:t.y - o[1], h:t.h, r:t.r, al:t.al, va:t.va, s:t.s, c:t.c, id:e.id}; if(base.pl) _dwCPlotT(tx, e, t, N, at0.get(id)); N.texts.push(tx); added.push({k:N.k, t:tx}); }
  }
  const byId = new Map(C.byId); ch.forEach(id => { const e = now.get(id); if(e) byId.set(id, e); else byId.delete(id); });
  const v = {kind:"dxf", o:old.o, ext:old.ext, layers, pl:old.pl || 0, cad:{base, ents:V.ents, src:V.src, byId, lays, bks, spg:C.spg, hd:C.hd, hk:C.hk, mk}};
  // the pick grid: the changed objects go into the cells they now cover
  if(C.grid){
    const Gp = C.grid;
    for(const id of ch){
      const e = now.get(id); if(!e) continue;
      const bb = dwCadTess(e, base).bb; if(!bb) continue;
      const i0 = Math.floor((bb[0] - Gp.x0) / Gp.cell), i1 = Math.floor((bb[2] - Gp.x0) / Gp.cell), j0 = Math.floor((bb[1] - Gp.y0) / Gp.cell), j1 = Math.floor((bb[3] - Gp.y0) / Gp.cell);
      if((i1 - i0 + 1) * (j1 - j0 + 1) > 256){ Gp.big.push(id); continue; }
      for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const key = i * 4096 + j; let a = Gp.map.get(key); if(!a){ a = []; Gp.map.set(key, a); } a.push(id); }
    }
    v.cad.grid = Gp;
  }
  return {v, ch, added};
}

// Draw again only the tiles that the changed objects were in or are now in.
// Returns false when the screen has to be drawn in full instead.
function dwSpPatch(old, nv, r){
  const E = _dwE, S = E && E._sp;
  if(!S || !S.ok || S.bg !== old || !E.els || S.g !== E.els.bg || !E.view.bg || typeof document === "undefined" || !document.createElementNS) return false;
  const G = S.G, ch = r.ch, dirty = new Set(), bg_pl = nv.pl > 0;
  S.tiles.forEach(T => {
    const n0 = T.P.length + T.X.length;
    T.P = T.P.filter(it => !ch.has(it.g.id)); T.X = T.X.filter(it => !ch.has(it.t.id));
    if(T.P.length + T.X.length !== n0) dirty.add(T.t);
  });
  for(const a of r.added){
    let t, bb;
    if(a.g){ const I = _dwSpPolyInfo(G, a.g); t = _dwPlKey(G, a.g, I.t); bb = I.bb; }
    else { t = _dwPlKey(G, a.t, _dwSpCell(G, a.t.x, a.t.y)); bb = _dwSpTextBB(a.t); }
    let T = S.tiles.get(t);
    if(!T){ T = {t, P:[], X:[], bb:[Infinity, Infinity, -Infinity, -Infinity]}; S.tiles.set(t, T); }
    if(a.g) T.P.push({k:a.k, g:a.g, bb}); else T.X.push({k:a.k, t:a.t});
    const B = T.bb; if(bb[0] < B[0]) B[0] = bb[0]; if(bb[1] < B[1]) B[1] = bb[1]; if(bb[2] > B[2]) B[2] = bb[2]; if(bb[3] > B[3]) B[3] = bb[3];
    dirty.add(t);
  }
  for(const t of dirty){
    const T = S.tiles.get(t);
    let el = T.el;
    if(!el){
      el = document.createElementNS("http://www.w3.org/2000/svg", "g");
      if(!el || typeof el.setAttribute !== "function") return false;
      el.setAttribute("data-t", String(t)); let next = null, nt = Infinity; if(bg_pl) S.tiles.forEach((q, k) => { if(k > t && k < nt && q.el){ nt = k; next = q.el; } }); if(next) S.g.insertBefore(el, next); else S.g.appendChild(el); T.el = el;
    }
    el.innerHTML = _dwSpTileHTML(nv, T, E.d, G);
    T.vis = undefined;
  }
  S.bg = nv;
  nv.cad.spg = G;
  dwEdApplyView();
  return true;
}

Object.assign(window, {dwSpRender, dwSpCull, dwCadViewPatch, dwSpPatch, _dwPlOrder, _dwPlTile, _dwPlKey, _dwPlInk, _dwPlCol, _dwPlLoops, _dwPlText});
