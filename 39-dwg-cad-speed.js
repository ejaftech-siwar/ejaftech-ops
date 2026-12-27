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
  for(const L of bg.layers){
    for(const p of L.polys){ const I = _dwSpPolyInfo(G, p), T = tileOf(I.t); T.P.push({k:L.k, g:p, bb:I.bb}); grow(T, I.bb); }
    for(const t of L.texts){ hs.push(t.h); const T = tileOf(_dwSpCell(G, t.x, t.y)); T.X.push({k:L.k, t}); grow(T, _dwSpTextBB(t)); }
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
  if(E.els.bg && E.els.bg.classList) { E.els.bg.classList.toggle("dw-nofine", E.s * S.G.fine < 1.2); if(S.G.big){ E.els.bg.classList.toggle("dw-nof1", E.s * S.G.fine < 0.6); E.els.bg.classList.toggle("dw-nof2", E.s * S.G.fine < 0.3); } }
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
  const added = [];
  for(const id of ch){
    const e = now.get(id); if(!e) continue;
    const Le = byK.get(e.l);
    if(Le) Le.ents++;
    if(C.hd && C.hd.has(String(id)) && !C.hd.get(String(id))) continue;
    const T = _dwCxOf(e, base, C.hd, mk, at ? at.get(id) : 0);
    for(const g of T.P){
      const N = byK.get(g.l || e.l), p = g.p, q = new Array(p.length);
      for(let i = 0; i < p.length; i += 2){ q[i] = p[i] - o[0]; q[i + 1] = p[i + 1] - o[1]; }
      const pg = {z:g.z, p:q, c:g.c, id:e.id}; if(g.f) pg.f = g.f; if(g.w) pg.w = 1;
      N.polys.push(pg); added.push({k:N.k, g:pg});
    }
    for(const t of T.X){ const N = byK.get(t.l || e.l), tx = {x:t.x - o[0], y:t.y - o[1], h:t.h, r:t.r, al:t.al, va:t.va, s:t.s, c:t.c, id:e.id}; N.texts.push(tx); added.push({k:N.k, t:tx}); }
  }
  const byId = new Map(C.byId); ch.forEach(id => { const e = now.get(id); if(e) byId.set(id, e); else byId.delete(id); });
  const v = {kind:"dxf", o:old.o, ext:old.ext, layers, cad:{base, ents:V.ents, src:V.src, byId, lays, bks, spg:C.spg, hd:C.hd, hk:C.hk, mk}};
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
  const G = S.G, ch = r.ch, dirty = new Set();
  S.tiles.forEach(T => {
    const n0 = T.P.length + T.X.length;
    T.P = T.P.filter(it => !ch.has(it.g.id)); T.X = T.X.filter(it => !ch.has(it.t.id));
    if(T.P.length + T.X.length !== n0) dirty.add(T.t);
  });
  for(const a of r.added){
    let t, bb;
    if(a.g){ const I = _dwSpPolyInfo(G, a.g); t = I.t; bb = I.bb; }
    else { t = _dwSpCell(G, a.t.x, a.t.y); bb = _dwSpTextBB(a.t); }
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
      el.setAttribute("data-t", String(t)); S.g.appendChild(el); T.el = el;
    }
    el.innerHTML = _dwSpTileHTML(nv, T, E.d, G);
    T.vis = undefined;
  }
  S.bg = nv;
  nv.cad.spg = G;
  dwEdApplyView();
  return true;
}

Object.assign(window, {dwSpRender, dwSpCull, dwCadViewPatch, dwSpPatch});
