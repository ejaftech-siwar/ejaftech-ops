// ═══════════════════════════════════════════════════════════════════════════
// 83 · DRAWINGS — STAIRS AND LIFTS OF AN AUTOCAD PLAN, AND THE FLOORS OVER EACH OTHER (v351)
//   _dwBgGeo      an imported plan as the lines, texts and circles that 80 reads: lifts, stairs, columns, grid
//   _dwVtRead     its stairs, lifts and shafts as Girêk's own objects, fitted between the walls that were read
//   on screen     they are part of the walls' review (78): drawn over the plan, switched off by a tap, one Undo
//   dwFlPlace     a floor of a building already made is moved over the one below, with its walls and devices
//   dwFlNext      what each floor of a building still waits for: walls, devices, its place
// ═══════════════════════════════════════════════════════════════════════════

// ── the plan as plain lines ──────────────────────────────────────────────────
// area: [x0, y0, x1, y1] in the drawing's units, or nothing for all of it.
function _dwBgGeo(bg, u, area){
  if(!bg || !bg.layers || typeof _dwShGeo !== "function") return null; const o = bg.o || [0, 0]; let q = area;
  if(!q){ const e = bg.ext; if(!e) return null; q = [e.minX, e.minY, e.maxX, e.maxY]; }
  const X = q[0], Y = q[1], W = q[2] - q[0], H = q[3] - q[1], ax = o[0] - X, ay = o[1] - Y, b = {x:X, y:Y, n:0, s:null, l:null, t:[], c:[]}, S = [], L = [], pad = 0.02 * Math.max(W, H);
  bg.layers.forEach((G, li) => {
    G.polys.forEach(g => {
      if(g.f || g.w || S.length > 6e6) return; const p = g.p, n = p.length >> 1; if(n < 2) return; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for(let i = 0; i < 2 * n; i += 2){ const x = p[i] + ax, y = p[i + 1] + ay; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
      if(!(x1 > -pad && x0 < W + pad && y1 > -pad && y0 < H + pad)) return;
      if(n >= 12 && Math.abs((x1 - x0) - (y1 - y0)) < 0.02 * (x1 - x0) && x1 - x0 < 4 * u){                        // a circle
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = (x1 - x0) / 2; let ok = r > 0; for(let i = 0; i < 2 * n && ok; i += 2) if(Math.abs(Math.hypot(p[i] + ax - cx, p[i + 1] + ay - cy) - r) > 0.03 * r) ok = false;
        if(ok && (g.z || Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 0.1 * r)){ b.c.push([cx, cy, r, li]); return; }
      }
      for(let i = 0; i < (g.z ? n : n - 1); i++){ const j = (i + 1) % n; S.push(p[2 * i] + ax, p[2 * i + 1] + ay, p[2 * j] + ax, p[2 * j + 1] + ay); L.push(li); }
    });
    (G.texts || []).forEach(t => { const x = t.x + ax, y = t.y + ay; if(x > -pad && x < W + pad && y > -pad && y < H + pad && b.t.length < 8000) b.t.push([x, y, t.h, String(t.s || "").slice(0, 60), li]); });
  });
  b.s = Float64Array.from(S); b.l = Int32Array.from(L); b.n = L.length; if(!b.n) return null;
  const T = []; // lines that run on past the drawing on both sides
  if(area) for(let i = 0; i < b.n; i++){ const j = 4 * i, dx = Math.abs(S[j + 2] - S[j]), dy = Math.abs(S[j + 3] - S[j + 1]); if(dy < 0.004 * u && dx > W * 1.05) T.push({v:0, c:S[j + 1] + Y, a:Math.min(S[j], S[j + 2]) + X, b:Math.max(S[j], S[j + 2]) + X}); else if(dx < 0.004 * u && dy > H * 1.05) T.push({v:1, c:S[j] + X, a:Math.min(S[j + 1], S[j + 3]) + Y, b:Math.max(S[j + 1], S[j + 3]) + Y}); }
  try{ return _dwShGeo(b, {a:q.slice(), p:q.slice(), fr:0}, T, u); }catch(e){ console.warn("plan", e); return null; }
}

// ── stairs, lifts and shafts, fitted between the walls ───────────────────────
// g: what _dwBgGeo gave; R, In: the walls as 78 read them; H: the height of the floor in metres. Answers
// [{k, x, y (world), a, w, dp (metres), p, on, ask: what is not sure, "" when it is}]
function _dwVtRead(g, u, R, In, H, o){
  if(!g) return []; o = o || {}; const an = g.ang * Math.PI / 180, ca = Math.cos(an), sa = Math.sin(an), out = [];
  const W = (R && R.walls || []).filter(w => !w.off).map(w => { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1e-9; return {w, L, ux:(w.b[0] - w.a[0]) / L, uy:(w.b[1] - w.a[1]) / L, op:[]}; }), ix = new Map(W.map(q => [q.w, q]));
  (R && R.opens || []).forEach(q => { const v = ix.get(R.walls[q.w]); if(v) v.op.push([q.at - q.wd / 2, q.at + q.wd / 2, q.k]); });
  // metres of the plan's own axes → the metres of the walls
  const P = (x, y) => [(x * ca - y * sa - In.cx) / u, (x * sa + y * ca - In.cy) / u], D = (x, y) => [x * ca - y * sa, x * sa + y * ca];
  // how far it is to a wall from (x, y), looking along (dx, dy); a door in that wall counts as open
  const ray = (p, d, max) => {
    let best = null; for(const v of W){
      const ds = d[0] * v.ux + d[1] * v.uy, dc = -d[0] * v.uy + d[1] * v.ux; if(Math.abs(dc) < 0.3) continue; const X = p[0] - v.w.a[0], Y = p[1] - v.w.a[1], s = X * v.ux + Y * v.uy, c = -X * v.uy + Y * v.ux, h = v.w.t / 2;
      let t = (c > 0 ? h - c : -h - c) / dc; if(Math.abs(c) <= h) t = 0; if(t < -1e-6 || t > max) continue; const at = s + ds * t; if(at < -0.05 || at > v.L + 0.05) continue; if(!best || t < best.d) best = {d:t, v, at};
    }
    if(best && best.v.op.some(q => q[2] !== "win" && best.at > q[0] - 0.05 && best.at < q[1] + 0.05)) best.open = 1; return best;
  };
  const gapAt = (p, r) => (R && R.gaps || []).some(q => Math.hypot((q[0] + q[2]) / 2 - p[0], (q[1] + q[3]) / 2 - p[1]) < r), deg = v => { v = Math.round((((v + g.ang) % 360) + 360) % 360 * 100) / 100; return v >= 359.99 ? 0 : v; }, wd = (x, y) => [x * ca - y * sa, x * sa + y * ca], r2 = v => Math.round(v * 100) / 100;
  // ── lifts and shafts ──
  g.lifts.forEach(l => {
    const c = P(l.x, l.y), hw = l.w / 2 / u, hd = l.d / 2 / u, side = [[0, -1, hd], [1, 0, hw], [0, 1, hd], [-1, 0, hw]].map(q => { const d = D(q[0], q[1]), h = ray(c, d, q[2] + 1.6); return {h:q[2], d, hit:h, e:h ? h.d : Infinity}; });
    const lift = l.k === "lift", reach = lift ? 0.95 : 0.35, near = side.filter(s => s.e < s.h + reach).length, ex = side.map(s => (s.e < s.h + reach ? Math.max(s.e, s.h - 0.12) : s.h + (lift && near ? 0.04 : 0)));
    let w = ex[1] + ex[3], d = ex[0] + ex[2]; if(w > 2 * hw * 1.9 + 0.2){ ex[1] = Math.min(ex[1], hw + 0.35); ex[3] = Math.min(ex[3], hw + 0.35); w = ex[1] + ex[3]; } if(d > 2 * hd * 1.9 + 0.2){ ex[0] = Math.min(ex[0], hd + 0.35); ex[2] = Math.min(ex[2], hd + 0.35); d = ex[0] + ex[2]; }
    const x = l.x + (ex[1] - ex[3]) / 2 * u, y = l.y + (ex[2] - ex[0]) / 2 * u, p = wd(x, y);
    if(!lift){ if(Math.max(w, d) > 6) return; const sure = near > 2 || l.no; out.push({k:"shaft", x:p[0], y:p[1], a:deg(0), w:r2(Math.max(0.2, w - 0.02)), dp:r2(Math.max(0.2, d - 0.02)), on:sure ? 1 : 0, ask:sure ? "" : "shaft"}); return; }
    // the door: a gap or an opening on that side, else the side with no wall
    const door = side.map((s, i) => { let v = 0; if(s.hit && s.hit.open) v = 3; const q = [c[0] + s.d[0] * ex[i], c[1] + s.d[1] * ex[i]]; if(gapAt(q, 0.9)) v = Math.max(v, 2.5); if(s.e >= s.h + reach) v = Math.max(v, 1.5); [-0.3, 0.3].forEach(f => { const z = ray([c[0] - s.d[1] * f, c[1] + s.d[0] * f], s.d, s.h + 1.6); if(!z || z.d > s.h + reach) v = Math.max(v, 1); }); return v; });
    const m = Math.max(...door), f = door.indexOf(m), a = [0, 90, 180, 270][f], turn = f % 2; if(!near && !l.nm && l.same > 2) return;                                          // a cross in a box that stands free, many times: equipment
    out.push({k:"lift", x:p[0], y:p[1], a:deg(m ? a : 0), w:r2(Math.max(0.8, (m && turn ? d : w) - 0.04)), dp:r2(Math.max(0.8, (m && turn ? w : d) - 0.04)), on:near > 0 || l.nm ? 1 : 0, ask:!near && !l.nm ? "lift" : door.filter(v => v === m).length > 1 || !m ? "door" : ""});
  });
  // ── stairs ──
  g.stairs.forEach(s => {
    const up = s.ax === "y", w0 = (s.b - s.a) / u, L = (s.d - s.c) / u, F = s.fl && s.fl.length === 2 ? s.fl.slice().sort((p, q) => p[0] - q[0]) : null; if(w0 < 0.65 || L < 0.8) return;
    // (across, along) → the plan's axes; the directions as seen from the walls
    const M = (c, l) => up ? P(c, l) : P(l, c), dA = up ? D(1, 0) : D(0, 1), dG = up ? D(0, 1) : D(1, 0), neg = d => [-d[0], -d[1]], mid = (s.c + s.d) / 2;
    const cl = (c, l, d, max) => { const h = ray(M(c, l), d, max); return h ? (h.open ? max + 1 : h.d) : max + 1; }, sideR = Math.min(cl(s.b - 0.05 * u, s.c + 0.3 * (s.d - s.c), dA, 4), cl(s.b - 0.05 * u, s.c + 0.7 * (s.d - s.c), dA, 4)) - 0.05, sideL = Math.min(cl(s.a + 0.05 * u, s.c + 0.3 * (s.d - s.c), neg(dA), 4), cl(s.a + 0.05 * u, s.c + 0.7 * (s.d - s.c), neg(dA), 4)) - 0.05;
    let A = s.a, B = s.b, two = !!F, half = 0, k;
    if(!two && w0 >= 0.8 && w0 < 1.9){ // one flight is drawn (the other lies above the cut): there is room for it beside
      if(sideR > 0.85 * w0 && sideR < 1.45 * w0 + 0.35 && sideL < 0.4){ B = s.b + sideR * u - 0.01 * u; two = true; half = -1; } else if(sideL > 0.85 * w0 && sideL < 1.45 * w0 + 0.35 && sideR < 0.4){ A = s.a - sideL * u + 0.01 * u; two = true; half = 1; }
    }
    const ends = [[s.c, neg(dG)], [s.d, dG]].map(([l, d]) => { const v = [0.22, 0.5, 0.78].map(f => cl(A + f * (B - A), l + (l === s.c ? 0.03 : -0.03) * u, d, 5) - 0.03), wall = v.filter(q => q < 3.3); return {v, open:v.some(q => q > 3.3), min:wall.length ? Math.min(...wall) : 9}; });
    const w = (B - A) / u; if(!two && w >= 2 && (ends[0].min < 3.3 || ends[1].min < 3.3)) two = true;
    if(half && !(ends[0].min > 0.55 || ends[1].min > 0.55)) { two = false; A = s.a; B = s.b; }
    const wm = (B - A) / u, tx = (g.tx || []).filter(t => { const c = up ? t[0] : t[1], l = up ? t[1] : t[0]; return c > A - 0.4 * u && c < B + 0.4 * u && l > s.c - 1.2 * u && l < s.d + 1.2 * u; }), word = re => tx.find(t => re.test(String(t[3]).trim())), tU = word(/^\W*(up|صعود|سەرەوە)\b/i) || word(/^\W*(صعود)/), tD = word(/^\W*(dn|down|نزول)/i);
    let N, x, y, a, dp, ask = "", on = 1, fl = 0;
    if(two){
      const fw = Math.max(0.6, (wm - 0.1) / 2); let top;                                                        // the landing: away from the way in
      if(ends[0].open !== ends[1].open) top = ends[0].open ? 1 : 0; else { top = ends[1].min > ends[0].min ? 1 : 0; if(ends[top].min > 5 || Math.abs(ends[1].min - ends[0].min) < 0.25) ask = "turn"; }
      const land = Math.max(0.6, Math.min(fw, ends[top].min > 5 ? fw : ends[top].min)); dp = L + land; const c = (A + B) / 2, l = top ? s.c + dp / 2 * u : s.d - dp / 2 * u;
      N = 2 * Math.max(4, s.n); if(!(H / N > 0.13 && H / N < 0.2)) N = 2 * Math.max(4, Math.round(H / 0.17 / 2)); k = "stairU"; const q = up ? wd(c, l) : wd(l, c); x = q[0]; y = q[1]; a = up ? (top ? 0 : 180) : (top ? 270 : 90);
      if(tU || tD){ const t = tU || tD, right = (up ? t[0] : t[1]) > c, sg = up ? (top ? 1 : -1) : (top ? -1 : 1); if((sg > 0 ? right : !right) === !!tU) fl = 1; }                  // the flight that says UP goes up first
      on = 1;
    } else {
      let top; const mark = tU || tD; if(mark){ const near = Math.abs((up ? mark[1] : mark[0]) - s.c) < Math.abs((up ? mark[1] : mark[0]) - s.d) ? 0 : 1; top = tU ? 1 - near : near; } else if(ends[0].open !== ends[1].open) top = ends[0].open ? 1 : 0; else { top = 1; ask = "turn"; }
      N = s.n; const part = N * 0.205 < 0.8 * H; if(part){ on = 0; ask = "part"; } if(!(H / N > 0.12 && H / N < 0.21)) N = Math.max(3, Math.round(H / 0.17));
      dp = L; k = "stair"; const q = up ? wd((A + B) / 2, mid) : wd(mid, (A + B) / 2); x = q[0]; y = q[1]; a = up ? (top ? 0 : 180) : (top ? 270 : 90);
    }
    if(o.top) on = on && two ? 1 : 0;
    const f = {k, x, y, a:deg(a), w:r2(wm), dp:r2(dp), p:{n:N}, on, ask}; if(fl) f.fl = 1; if(o.top) f.p.dn = 1; out.push(f);
  });
  const e = dwRound ? v => dwRound(v, 4) : v => v; out.forEach(f => { f.x = e(f.x); f.y = e(f.y); });
  return out.sort((p, q) => DW_VT_ORD.indexOf(p.k) - DW_VT_ORD.indexOf(q.k)).slice(0, 40);
}
const DW_VT_ORD = ["stairU", "stair", "lift", "shaft"];

// ── in the walls' review ─────────────────────────────────────────────────────
// X.V: what was read; X.vo: what the person said of single ones [{x, y, on, a, seen}]
const _dwVtGrp = k => (k === "stair" || k === "stairU" ? "s" : k === "lift" ? "l" : "h");
// The rail between two flights, drawn on the walls' layer while the treads are on another: Girêk's stair brings its own.
function _dwVtRail(R, V, In, u){
  let n = 0; V.forEach(v => {
    if(v.k !== "stairU" || !v.on) return; const a = v.a * Math.PI / 180, ax = [Math.cos(a), Math.sin(a)], up = [-ax[1], ax[0]], c = [(v.x - In.cx) / u, (v.y - In.cy) / u], q = p => [(p[0] - c[0]) * ax[0] + (p[1] - c[1]) * ax[1], (p[0] - c[0]) * up[0] + (p[1] - c[1]) * up[1]];
    R.walls.forEach((w, z) => { if(w.off || w.t > 0.31 || R.opens.some(o => o.w === z)) return; const s = q(w.a), e = q(w.b), h = v.dp / 2 + 0.3; if(Math.abs(s[0]) < 0.18 && Math.abs(e[0]) < 0.18 && Math.abs(s[1]) < h && Math.abs(e[1]) < h && Math.abs(e[1] - s[1]) > 0.4 * v.dp){ w.off = "small"; n++; } });
  });
  return n;
}
function dwVtOf(E, X){
  const key = String(X.o.area || ""), H = E.d.bld ? dwBldHt(E.d) : Math.max(2.4, X.o.h + 0.2), u = X.u;
  const src = typeof _dwWlBg === "function" && _dwWlBg(E) || E.bg; if(X.gBg !== src || X.gKey !== key){ X.gBg = src; X.gKey = key; X.G = _dwBgGeo(src, u, X.o.area); }
  const F = E.d.bld && typeof dwBldFloors === "function" ? dwBldFloors(E.d.bld.id) : [], me = F.findIndex(d => d.id === E.id), last = F.length > 1 && me === F.length - 1;
  X.V = _dwVtRead(X.G, u, X.R, X.In, H, {top:last || !!(E.d.bld && E.d.bld.rf)}); _dwVtRail(X.R, X.V, X.In, u);
  // the same stair or lift on a floor that has it already: it stands the same way there
  const A = E.d.bld ? dwBldXf(E.d) : null, near = A ? F.filter(d => d.id !== E.id && dwUpm(d) && (d.fx || []).length).sort((p, q) => Math.abs((p.bld.i || 0) - (E.d.bld.i || 0)) - Math.abs((q.bld.i || 0) - (E.d.bld.i || 0))) : [];
  X.V.forEach(v => {
    // v370: or one that lies in the other: read with its landing at the other end it was more than 1.1 m off, and added a second time
    const g = _dwVtGrp(v.k), in_ = (a, b) => { const r = (Number(b.a) || 0) * Math.PI / 180, dx = (a.x - b.x) / u, dy = (a.y - b.y) / u; return Math.abs(dx * Math.cos(r) + dy * Math.sin(r)) < b.w / 2 && Math.abs(dy * Math.cos(r) - dx * Math.sin(r)) < b.dp / 2; }, have = (E.d.fx || []).find(f => _dwVtGrp(f.k) === g && (Math.hypot(f.x - v.x, f.y - v.y) < 1.1 * u || in_(f, v) || in_(v, f))); if(have){ v.had = 1; return; }
    if(A) for(const d of near){ const B = dwBldXf(d), f = (d.fx || []).find(f => f.k === v.k && Math.hypot(B.X(f.x) - A.X(v.x), B.Y(f.y) - A.Y(v.y)) < 1.1 && (v.k === "lift" || Math.abs((((Number(f.a) || 0) - v.a) % 180 + 270) % 180 - 90) < 5)); if(!f) continue; if(v.ask === "turn" || v.ask === "door"){ _dwVtRot(v, Number(f.a) || 0); v.ask = ""; } if(f.fl) v.fl = 1; else delete v.fl; break; }
  });
  (X.vo || []).forEach(q => { const v = X.V.find(v => Math.hypot(v.x - q.x, v.y - q.y) < 0.05 * u && _dwVtGrp(v.k) === q.g); if(!v) return; if(q.on != null) v.on = q.on; if(q.a) _dwVtRot(v, v.a + q.a); if(q.seen) v.seen = 1; });
}
function _dwVtRot(v, a){ a = ((a % 360) + 360) % 360; if(v.k === "lift" && Math.abs((((a - v.a) % 180) + 180) % 180 - 90) < 45){ const w = v.w; v.w = v.dp; v.dp = w; } v.a = a; }      // the place it takes on the plan stays
function _dwVtSet(X, v, o){ const L = X.vo = (X.vo || []).slice(), g = _dwVtGrp(v.k), i = L.findIndex(q => q.g === g && Math.hypot(q.x - v.x, q.y - v.y) < 0.05 * X.u), was = i >= 0 ? L[i] : {x:v.x, y:v.y, g}; const n = Object.assign({}, was, o); if(o.a) n.a = ((was.a || 0) + o.a) % 360; if(i >= 0) L[i] = n; else L.push(n); }
function dwVtSum(L){ const n = k => L.filter(f => k.includes(f.k)).length, s = n(["stair", "stairU"]), l = n(["lift"]), h = n(["shaft"]); return [s ? `${s} stair${s === 1 ? "" : "s"}` : "", l ? `${l} lift${l === 1 ? "" : "s"}` : "", h ? `${h} shaft${h === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and "); }
function dwVtFx(L){ return L.map(v => { const f = {k:v.k, x:v.x, y:v.y, a:dwRound(v.a, 2), w:v.w, dp:v.dp}; if(v.fl) f.fl = 1; if(v.p) f.p = Object.assign({}, v.p); return f; }); }
const _dwVtNm = v => (v.k === "stairU" ? "Stair, two flights" : v.k === "stair" ? "Stair, one flight" : v.k === "lift" ? "Lift" : "Shaft");
function dwVtChips(X, chip, chips){
  const L = (X.V || []).filter(v => !v.had); if(!L.length) return ""; const n = {};
  return `<div class="dw-sh">Stairs and lifts</div>${chips(L.map(v => { const i = X.V.indexOf(v), nm = _dwVtNm(v); n[nm] = (n[nm] || 0) + 1; const many = L.filter(q => _dwVtNm(q) === nm).length > 1; return chip(!!v.on, `${nm}${many ? " " + n[nm] : ""} \u00B7 ${dwRound(v.w, 1)} \u00D7 ${dwRound(v.dp, 1)} m`, `dwVtTog(${i})`); }))}`;
}
window.dwVtTog = function(i){ const E = _dwE, X = E && E.wl, v = X && X.V[i]; if(!v) return; _dwWlPast(); _dwVtSet(X, v, {on:v.on ? 0 : 1, seen:1}); const o = v.on; _dwWlAgain(); if(!o){ const r = Math.max(5, v.dp * 2.2) * X.u; _dwWlTo(v.x, v.y, r, r); dwWlShow(); } };
// over the plan: the object as it will be drawn, and an arrow the way up
function dwVtPaint(E, X, N){
  let on = "", off = "", ar = ""; const u = X.u;
  (X.V || []).forEach(v => {
    if(v.had) return; const a = v.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), f = v.fl ? -1 : 1, w = v.w / 2, h = v.dp / 2, q = (x, y) => N(v.x + (x * f * c - y * s) * u, v.y + (x * f * s + y * c) * u);
    let p = `M${q(-w, -h)}L${q(w, -h)}L${q(w, h)}L${q(-w, h)}Z`; if(!v.on){ off += p; return; }
    if(v.k === "lift" || v.k === "shaft") p += `M${q(-w, -h)}L${q(w, h)}M${q(-w, h)}L${q(w, -h)}`;
    if(v.k === "stairU"){ const fw = Math.max(0.6, (v.w - 0.1) / 2), ld = Math.min(fw, v.dp * 0.45); p += `M${q(-w, h - ld)}L${q(w, h - ld)}`; ar += `M${q(-w + fw / 2, -h + 0.2)}L${q(-w + fw / 2, h - ld / 2)}L${q(w - fw / 2, h - ld / 2)}L${q(w - fw / 2, -h + 0.3)}L${q(w - fw / 2 - 0.18, -h + 0.62)}M${q(w - fw / 2, -h + 0.3)}L${q(w - fw / 2 + 0.18, -h + 0.62)}`; }
    if(v.k === "stair") ar += `M${q(0, -h + 0.2)}L${q(0, h - 0.25)}L${q(-0.18, h - 0.6)}M${q(0, h - 0.25)}L${q(0.18, h - 0.6)}`;
    if(v.k === "lift"){ const d = Math.min(0.5, v.w * 0.26); ar += `M${q(-d, -h)}L${q(d, -h)}`; }
    on += p;
  });
  return (on ? `<path d="${on}" fill="#6A1B9A" fill-opacity=".22" stroke="#6A1B9A" stroke-width="1.8" vector-effect="non-scaling-stroke"/>` : "") + (ar ? `<path d="${ar}" fill="none" stroke="#4A148C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : "") + (off ? `<path d="${off}" fill="none" stroke="${DW_WL_C.x}" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>` : "");
}
function dwVtTap(E, X, x, y){
  const u = X.u, v = (X.V || []).find(v => { if(v.had) return false; const a = v.a * Math.PI / 180, dx = (x - v.x) / u, dy = (y - v.y) / u; return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < v.w / 2 && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < v.dp / 2; }); if(!v) return false;
  _dwWlPast(); _dwVtSet(X, v, {on:v.on ? 0 : 1, seen:1}); const at = X.V.indexOf(v); X.said = `<span>${_dwVtNm(v)} ${v.on ? "left out" : "added"}</span>${v.on ? "" : `<button type="button" onclick="dwVtTurn(${at})">Turn it round</button>`}<button type="button" onclick="dwWlBack()">Undo</button>`; _dwWlAgain(); return true;
}
window.dwVtTurn = function(i){ const X = _dwE && _dwE.wl, v = X && X.V[i]; if(!v) return; _dwWlPast(); const st = _dwVtGrp(v.k) === "s"; _dwVtSet(X, v, {a:st ? 180 : 90}); X.said = `<span>Turned</span><button type="button" onclick="dwVtTurn(${i})">Again</button><button type="button" onclick="dwWlBack()">Undo</button>`; _dwWlAgain(); };
function dwVtAsk(v){
  if(v.ask === "turn") return ["Which way does this stair go up?", "The arrow shows the way up. The plan does not say it clearly."];
  if(v.ask === "door") return ["Which side is the lift's door on?", "The thick line is the door. The plan shows no opening, or more than one."];
  if(v.ask === "part") return ["A stair that is shorter than the floor is high", "It may be steps outside, or a part of a stair."];
  return ["Is this a lift?", "A box with a cross that no wall stands beside."];
}
function dwVtSays(v){ return v.ask === "turn" || v.ask === "door" ? [["It is right", "ok"], ["Turn it", "turn"], ["Leave it out", "out"]] : [["Keep it", "ok"], ["Leave it out", "out"]]; }
function dwVtSay(X, v, say){ if(say === "turn") _dwVtSet(X, v, {a:_dwVtGrp(v.k) === "s" ? 180 : 90, seen:0}); else _dwVtSet(X, v, {on:say === "out" ? 0 : 1, seen:1}); }

// ── the walls of a roof ──────────────────────────────────────────────────────
// Round the stair, the lift and the closed rooms they are as high as a floor; at the edge of the roof they are a low wall. A long wall
// that does both is cut where it changes. n: {walls, opens, fx} as they will be kept; hp: height of the low ones; gaps: [[x0, y0, x1, y1]].
function dwRfWalls(n, u, hp, gaps, fx0){
  const W = n.walls; if(!W.length) return n; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  W.forEach(w => [w.a, w.b].forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
  const k = Math.max(0.1, Math.max(x1 - x0, y1 - y0) / u / 1400) * u, ox = x0 - 6 * k, oy = y0 - 6 * k, nx = Math.ceil((x1 - ox) / k) + 7, ny = Math.ceil((y1 - oy) / k) + 7, G = new Int32Array(nx * ny);
  const bar = (a, b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, r = Math.max(t / 2, 0.75 * k); for(let i = Math.floor((Math.min(a[0], b[0]) - r - ox) / k); i <= Math.ceil((Math.max(a[0], b[0]) + r - ox) / k); i++) for(let j = Math.floor((Math.min(a[1], b[1]) - r - oy) / k); j <= Math.ceil((Math.max(a[1], b[1]) + r - oy) / k); j++){ if(i < 0 || j < 0 || i >= nx || j >= ny) continue; const vx = ox + i * k - a[0], vy = oy + j * k - a[1], s = vx * dx + vy * dy, q = Math.abs(vy * dx - vx * dy); if(q <= r && s >= -r && s <= L + r) G[j * nx + i] = -1; } };
  W.forEach(w => bar(w.a, w.b, w.t * u)); (gaps || []).forEach(g => { if(Math.hypot(g[2] - g[0], g[3] - g[1]) < 2.6 * u) bar([g[0], g[1]], [g[2], g[3]], 0.1 * u); });
  // the spaces: the outside, the open roof, the rooms
  const R = [null], st = []; for(let s = 0; s < G.length; s++){ if(G[s]) continue; const id = R.length; let m = 0, edge = false; G[s] = id; st.push(s); while(st.length){ const c = st.pop(), i = c % nx, j = (c - i) / nx; m++; if(!i || !j || i === nx - 1 || j === ny - 1) edge = true; if(i && !G[c - 1]){ G[c - 1] = id; st.push(c - 1); } if(i < nx - 1 && !G[c + 1]){ G[c + 1] = id; st.push(c + 1); } if(j && !G[c - nx]){ G[c - nx] = id; st.push(c - nx); } if(j < ny - 1 && !G[c + nx]){ G[c + nx] = id; st.push(c + nx); } } R.push({m:m * k * k / u / u, edge, hi:0}); }
  const at = (x, y) => { const i = Math.round((x - ox) / k), j = Math.round((y - oy) / k); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : G[j * nx + i]; }, big = R.reduce((s, r) => (r && !r.edge && r.m > s ? r.m : s), 0), sum = R.reduce((s, r) => s + (r && !r.edge ? r.m : 0), 0);
  const F = (n.fx || []).concat((fx0 || []).filter(f => ["stair", "stairU", "lift", "shaft"].includes(f.k))), box = [];
  F.forEach(f => { const a = (Number(f.a) || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = (Number(f.w) || 1) / 2 * u, h = (Number(f.dp) || 1) / 2 * u, ex = w * c + h * s, ey = w * s + h * c, id = [[0, 0], [ex / 2, ey / 2], [-ex / 2, -ey / 2]].map(q => at(f.x + q[0], f.y + q[1])).find(v => v > 0) || 0, r = R[id]; if(r && !r.edge && (r.m < 0.4 * sum || r.m < 40)) r.hi = 1; else box.push([f.x - ex - 0.45 * u, f.y - ey - 0.45 * u, f.x + ex + 0.45 * u, f.y + ey + 0.45 * u]); });
  const wo = new Map(); n.opens.forEach(o => { if(!wo.has(o.w)) wo.set(o.w, []); wo.get(o.w).push(o); });
  // a closed room: small beside the roof, with a door, or as small as a plant room is
  const dr = new Set(); W.forEach(w => (wo.get(w.id) || []).forEach(o => { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, dx = (w.b[0] - w.a[0]) / L, dy = (w.b[1] - w.a[1]) / L, x = w.a[0] + dx * o.at, y = w.a[1] + dy * o.at, e = (w.t / 2 + 0.3) * u; [1, -1].forEach(s => { const v = at(x - dy * e * s, y + dx * e * s); if(v > 0) dr.add(v); }); }));
  R.forEach((r, i) => { if(r && !r.edge && r.m > 0.6 && r.m < big && r.m < 0.3 * sum && (dr.has(i) || r.m < 12)) r.hi = 1; });
  const out = []; W.forEach(w => { w._a = w.a; w._b = w.b; w._h = w.h; });
  W.forEach(w => {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if(!(L > 0)) return out.push(w); const dx = (w.b[0] - w.a[0]) / L, dy = (w.b[1] - w.a[1]) / L, e = (w.t / 2) * u + 1.7 * k, N = Math.max(1, Math.round(L / k)), H = new Uint8Array(N), O = wo.get(w.id) || [];
    for(let i = 0; i < N; i++){ const s = (i + 0.5) * L / N, x = w.a[0] + dx * s, y = w.a[1] + dy * s; H[i] = [1, -1].some(q => { const r = R[Math.max(0, at(x - dy * e * q, y + dx * e * q))]; return r && r.hi; }) || box.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) || O.some(o => Math.abs(o.at - s) < (o.wd / 2 + 0.15) * u) ? 1 : 0; }
    // short changes are no changes; a high part reaches over the wall that meets it
    const run = () => { const q = []; for(let i = 0; i < N; i++) if(!i || H[i] !== H[i - 1]) q.push([i, i + 1, H[i]]); else q[q.length - 1][1] = i + 1; return q; };
    let q = run(); q.forEach(p => { if(p[2]){ const g = Math.round(0.12 * u / (L / N)); for(let i = Math.max(0, p[0] - g); i < Math.min(N, p[1] + g); i++) H[i] = 1; } }); q = run(); q.forEach(p => { if(!p[2] && (p[1] - p[0]) * L / N < 0.55 * u) for(let i = p[0]; i < p[1]; i++) H[i] = 1; }); q = run();
    if(q.length === 1){ if(!q[0][2]) w.h = Math.min(w.h, hp); return out.push(w); }
    q.forEach((p, i) => { const s0 = p[0] * L / N, s1 = p[1] * L / N, v = i ? Object.assign({}, w, {id:dwId("w")}) : w, a = [dwRound(w._a[0] + dx * s0, 4), dwRound(w._a[1] + dy * s0, 4)], b = [dwRound(w._a[0] + dx * s1, 4), dwRound(w._a[1] + dy * s1, 4)]; v.a = i ? a : w._a; v.b = i === q.length - 1 ? w._b : b; if(!p[2]) v.h = Math.min(w._h, hp); else v.h = w._h; O.forEach(o => { if(o._d) return; if(o.at >= s0 && o.at <= s1){ o._d = 1; o.w = v.id; o.at = dwRound(o.at - s0, 4); } }); out.push(v); });
  });
  out.forEach(w => { delete w._a; delete w._b; delete w._h; }); n.opens.forEach(o => { delete o._d; }); n.walls = out; return n;
}

// ════════════════════════════════════════════════════════════════════════════
//  THE FLOORS OF A BUILDING OVER EACH OTHER
// ════════════════════════════════════════════════════════════════════════════
// What a floor is compared by, in its own metres: its AutoCAD plan, or the walls, stairs and lifts drawn on it.
function _dwFlScale(g, k){
  if(!g) return null; const m = v => v * k;
  return {a:g.a.map(m), fr:0, ang:g.ang, n:g.n, acs:0, tx:[], lifts:g.lifts.map(l => Object.assign({}, l, {x:m(l.x), y:m(l.y), w:m(l.w), d:m(l.d)})), stairs:g.stairs.map(t => ({ax:t.ax, a:m(t.a), b:m(t.b), c:m(t.c), d:m(t.d), n:t.n, st:m(t.st)})),
    cols:g.cols.map(c => Object.assign({}, c, {x:m(c.x), y:m(c.y), w:m(c.w), d:m(c.d)})), grid:g.grid.map(q => ({s:q.s, x:m(q.x), y:m(q.y)})), L:g.L.map(l => [l[0], m(l[1]), m(l[2]), m(l[3]), m(l[4])])};
}
function _dwFlDrawn(d){
  const u = dwUpm(d) || 1, m = dwArchModel(d), L = []; let a = [Infinity, Infinity, -Infinity, -Infinity];
  for(let i = 0; i < m.lines.length; i += 4){ const x0 = m.lines[i] / u, y0 = m.lines[i + 1] / u, x1 = m.lines[i + 2] / u, y1 = m.lines[i + 3] / u, dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0); a = [Math.min(a[0], x0, x1), Math.min(a[1], y0, y1), Math.max(a[2], x0, x1), Math.max(a[3], y0, y1)]; if(dy < 0.004 && dx > 0.4) L.push([0, (y0 + y1) / 2, Math.min(x0, x1), Math.max(x0, x1), Math.min(dx, 6)]); else if(dx < 0.004 && dy > 0.4) L.push([1, (x0 + x1) / 2, Math.min(y0, y1), Math.max(y0, y1), Math.min(dy, 6)]); }
  if(!L.length) return null; L.sort((p, q) => q[4] - p[4]); const G = {a, fr:0, ang:0, n:L.length, acs:0, tx:[], lifts:[], stairs:[], cols:[], grid:[], L:L.slice(0, 2600)};
  (d.fx || []).forEach(f => { const w = Number(f.w) || (DW_FX[f.k] || {}).w || 1, h = Number(f.dp) || (DW_FX[f.k] || {}).dp || 1, t = Math.round((Number(f.a) || 0) / 90) % 2 !== 0, x = f.x / u, y = f.y / u; if(f.k === "lift") G.lifts.push({x, y, w:t ? h : w, d:t ? w : h, k:"lift", nm:1, same:1}); else if(f.k === "stair" || f.k === "stairU") G.stairs.push(t ? {ax:"x", a:y - w / 2, b:y + w / 2, c:x - h / 2, d:x + h / 2, n:12, st:0.28} : {ax:"y", a:x - w / 2, b:x + w / 2, c:y - h / 2, d:y + h / 2, n:12, st:0.28}); });
  (d.cols || []).forEach(c => G.cols.push({x:c.x / u, y:c.y / u, w:Number(c.w) || 0.4, d:Number(c.dp) || Number(c.w) || 0.4}));
  const V = (d.grids || []).filter(g => g.a && g.b && g.lb && Math.abs(g.b[0] - g.a[0]) < 0.01 * Math.abs(g.b[1] - g.a[1])), Z = (d.grids || []).filter(g => g.a && g.b && g.lb && Math.abs(g.b[1] - g.a[1]) < 0.01 * Math.abs(g.b[0] - g.a[0])); V.forEach(v => Z.forEach(z => G.grid.push({s:v.lb + "/" + z.lb, x:v.a[0] / u, y:z.a[1] / u})));
  return G;
}
async function _dwFlGeo(d){
  const u = dwUpm(d); if(!(u > 0)) return null; let g = null;
  if(d.bg && d.bg.fid && d.bg.kind === "dxf") try{ const E = _dwE && _dwE.id === d.id ? _dwE : null, bg = E && E.bg ? E.bg : await dwBgLoad(d); if(bg && bg.kind === "dxf"){ if(!bg._fg || bg._fu !== u) Object.defineProperties(bg, {_fg:{value:_dwFlScale(_dwBgGeo(bg, u, null), 1 / u), enumerable:false, configurable:true, writable:true}, _fu:{value:u, enumerable:false, configurable:true, writable:true}}); g = bg._fg; } }catch(e){ console.warn("plan of " + dwBldLb(d), e); }
  return g && g.L.length ? g : _dwFlDrawn(d);
}
// ── the check, and the picture to move a floor in ──
let _dwFP = null;
const _dwFpOn = () => _dwFP && _dwFP.F.find(q => q.id === _dwFP.at);
window.dwFlPlace = async function(id, did){
  if(!dwCanEdit()) return toast("Needs edit rights"); const F = dwBldFloors(id).filter(d => dwUpm(d) > 0); if(F.length < 2) return toast("Nothing to line up yet");
  dwBusy("The floors over each other", "Looking for the lift, the stairs and the columns they share\u2026"); const X = {id, F:[], at:"", step:0.1, z:1, pan:null}; let n = 0;
  for(const d of F){ dwBusyMsg(`${++n} of ${F.length}\u2026`); await new Promise(r => setTimeout(r, 0)); const g = await _dwFlGeo(d), ox = Number(d.bld.ox) || 0, oy = Number(d.bld.oy) || 0; X.F.push({id:d.id, i:Number(d.bld.i) || 0, lb:dwBldLb(d), g, ox, oy, x0:ox, y0:oy, alt:[], how:"", on:[], was:d.bld.sit || ""}); }
  const has = X.F.filter(q => q.g); if(has.length < 2){ dwSheetClose(); return toast("There is nothing on these floors to compare: no plan and no walls"); }
  const ref = has.find(q => q.i === 0) || has.reduce((a, b) => (Math.abs(b.i) < Math.abs(a.i) ? b : a)); ref.how = "ref"; X.ref = ref.id;
  const L = has.filter(q => q !== ref).sort((a, b) => Math.abs(a.i - ref.i) - Math.abs(b.i - ref.i)), sure = [ref];
  const one = q => {
    let R = []; try{ R = dwShFit(q.g, sure.map(s => ({g:s.g, dx:s.ox, dy:s.oy})), 1); }catch(e){ console.warn("fit", e); } q.alt = R.map(r => [r.dx, r.dy, r.by]); const r = R[0]; if(!r){ q.how = "none"; return; }
    const off = Math.hypot(r.dx - q.x0, r.dy - q.y0); q.off = off; q.s = r.s; if(!r.ok){ const h = R.find(z => Math.hypot(z.dx - q.x0, z.dy - q.y0) < 0.08); q.how = q.was === "hand" ? "hand" : "guess"; q.on = h ? h.by : []; return; }
    q.on = r.by; if(off < 0.06){ q.how = "sits"; sure.push(q); return; } q.how = "moves"; q.ox = dwRound(r.dx, 4); q.oy = dwRound(r.dy, 4); sure.push(q);
  };
  for(const q of L){ await new Promise(r => setTimeout(r, 0)); one(q); } for(const q of L) if(q.how === "guess" && sure.length > 1){ await new Promise(r => setTimeout(r, 0)); one(q); }
  L.forEach(q => { q.auto = [q.ox, q.oy, q.how, q.on]; }); _dwFP = X; X.at = (L.find(q => q.id === did) || L.find(q => q.how === "moves") || L.find(q => q.how === "guess" || q.how === "none") || L[0]).id; dwFlPanel();
};
const _dwFpDir = (x, y) => [Math.abs(x) >= 0.005 ? `${dwFmtM(Math.abs(x))} m to the ${x > 0 ? "right" : "left"}` : "", Math.abs(y) >= 0.005 ? `${dwFmtM(Math.abs(y))} m ${y > 0 ? "up" : "down"}` : ""].filter(Boolean).join(" and ") + " on the plan";
// the floor under it that is shown in grey: the nearest one that sits, on the side of the ground floor
function _dwFpRef(X, q){ const r = X.F.find(f => f.id === X.ref), L = X.F.filter(f => f !== q && f.g && (f.i - r.i) * (q.i - r.i) >= 0 && Math.abs(f.i - r.i) < Math.abs(q.i - r.i)).sort((a, b) => Math.abs(b.i - r.i) - Math.abs(a.i - r.i)); return L.find(f => f.how === "sits" || f.how === "moves" || f.how === "ref" || f.how === "hand") || r; }
function dwFlPanel(){
  const X = _dwFP; if(!X) return; const q = _dwFpOn(), t = _dwFpRef(X, q), L = X.F.filter(f => f.id !== X.ref && f.g).slice().reverse(), dx = q.ox - q.x0, dy = q.oy - q.y0, mv = Math.hypot(dx, dy) >= 0.005, none = X.F.filter(f => !f.g).map(f => f.lb), ch = X.F.filter(f => Math.hypot(f.ox - f.x0, f.oy - f.y0) >= 0.005);
  const meet = dwShMeet(q.on), say = {sits:`${q.lb} stands where it should. ${meet}`, moves:`${q.lb} stood out of line. It moves ${_dwFpDir(dx, dy)}. ${meet}`, guess:`Not sure about ${q.lb}: too little of it is found on the floors below. Stairs, lift and columns have to meet.`, none:`Nothing of ${q.lb} is found on the floors below. Move it to its place.`, hand:mv ? `Placed by you: ${_dwFpDir(dx, dy)}.` : "Placed by you."}[q.how] || "";
  dwSheet(`${dwSheetHead("The floors over each other", (dwBldRaw(X.id)[0] || {bld:{}}).bld.nm || "")}<div class="dw-body" id="flPlace">
    <div class="bg-chips">${L.map(f => `<button type="button" class="${f === q ? "on" : ""}" onclick="dwFlPick(${jsArg(f.id)})">${f.how === "moves" ? "\u2194 " : f.how === "guess" || f.how === "none" ? "\u26A0 " : "\u2713 "}${escapeHtml(f.lb)}</button>`).join("")}</div>
    <canvas id="flCv" class="sh-cv" role="img" aria-label="${escapeHtml(q.lb)} over ${escapeHtml(t.lb)}"></canvas>
    <div class="sh-key"><span><i style="background:#8D99A6"></i>${escapeHtml(t.lb)}</span><span><i style="background:#E65100"></i>${escapeHtml(q.lb)}</span><button type="button" aria-label="Smaller" onclick="dwFlZoom(.7)">\u2212</button><button type="button" aria-label="Larger" onclick="dwFlZoom(1.43)">+</button></div>
    <div class="${q.how === "guess" || q.how === "none" ? "dw-warn" : "dw-note"}">${escapeHtml(say.trim())}${q.how === "sits" ? "" : " Drag it on the picture, or use the arrows."}</div>
    <div class="sh-nud"><button type="button" aria-label="Left" onclick="dwFlNud(-1,0)">\u25C0</button><button type="button" aria-label="Up" onclick="dwFlNud(0,1)">\u25B2</button><button type="button" aria-label="Down" onclick="dwFlNud(0,-1)">\u25BC</button><button type="button" aria-label="Right" onclick="dwFlNud(1,0)">\u25B6</button>
      <select aria-label="Step" onchange="_dwFlStep(+this.value)">${[[1, "1 m"], [0.1, "10 cm"], [0.01, "1 cm"]].map(v => `<option value="${v[0]}" ${v[0] === X.step ? "selected" : ""}>${v[1]}</option>`).join("")}</select></div>
    <div class="sh-nud">${q.alt.length > 1 ? `<button type="button" class="tx" onclick="dwFlAlt()">Another likely place</button>` : ""}<button type="button" class="tx" onclick="dwFlBack()">Where it was</button>${q.auto && q.auto[2] === "moves" ? `<button type="button" class="tx" onclick="dwFlAuto()">As found</button>` : ""}</div>
    ${none.length ? `<div class="dw-note">${escapeHtml(none.join(", "))}: no plan and no walls to compare.</div>` : ""}
    <div class="dw-note">The walls, devices and cables of a floor move with it. The plans themselves do not change.</div>
  </div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwFlClose()">Cancel</button><button class="btn btn-primary" id="flGo" onclick="dwFlSave()">${ch.length ? `Move ${ch.length === 1 ? escapeHtml(ch[0].lb) : ch.length + " floors"}` : "They are right"}</button></div>`, {sticky:true, wide:true});
  const x = document.querySelector("#dwSheet .dw-x"); if(x) x.setAttribute("onclick", "dwFlClose()"); _dwFpCvOn(); _dwFpDraw();
}
window.dwFlClose = function(){ _dwFP = null; dwSheetClose(); };
window._dwFlStep = v => { if(_dwFP) _dwFP.step = v; };
window.dwFlPick = function(id){ const X = _dwFP; if(!X) return; X.at = id; X.z = 1; X.pan = null; dwFlPanel(); };
window.dwFlZoom = function(f){ const X = _dwFP; if(!X) return; X.z = Math.max(0.5, Math.min(40, X.z * f)); _dwFpDraw(); };
window.dwFlNud = function(x, y){ const X = _dwFP, q = _dwFpOn(); if(!q) return; q.ox = dwRound(q.ox + x * X.step, 4); q.oy = dwRound(q.oy + y * X.step, 4); q.how = "hand"; dwFlPanel(); };
window.dwFlBack = function(){ const q = _dwFpOn(); if(!q) return; q.ox = q.x0; q.oy = q.y0; q.how = "hand"; dwFlPanel(); };
window.dwFlAuto = function(){ const q = _dwFpOn(); if(!q || !q.auto) return; [q.ox, q.oy, q.how, q.on] = q.auto; dwFlPanel(); };
window.dwFlAlt = function(){ const q = _dwFpOn(); if(!q || q.alt.length < 2) return; q.ai = ((q.ai == null ? (q.how === "moves" || q.how === "sits" ? 0 : -1) : q.ai) + 1) % q.alt.length; const a = q.alt[q.ai]; q.ox = dwRound(a[0], 4); q.oy = dwRound(a[1], 4); q.on = a[2]; q.how = "hand"; dwFlPanel(); };
function _dwFpV(X, cv){ const q = _dwFpOn(), t = _dwFpRef(X, q), a = t.g.a, w = cv.clientWidth || 300, h = cv.clientHeight || 260, k = Math.min((w - 12) / (a[2] - a[0]), (h - 12) / (a[3] - a[1])) * X.z, c = X.pan || [(a[0] + a[2]) / 2 + t.ox, (a[1] + a[3]) / 2 + t.oy]; return {w, h, k, x:w / 2 - k * c[0], y:h / 2 + k * c[1], t, q}; }
function _dwFpDraw(){
  const X = _dwFP, cv = document.getElementById("flCv"); if(!X || !cv) return; const v = _dwFpV(X, cv), dpr = Math.min(3, window.devicePixelRatio || 1); if(cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)){ cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
  const g = cv.getContext("2d"), PX = x => x * v.k + v.x, PY = y => v.y - y * v.k; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, v.w, v.h); dwShInk(g, v.t.g, PX, PY, v.t.ox, v.t.oy, "#8D99A6", 1.8); dwShInk(g, v.q.g, PX, PY, v.q.ox, v.q.oy, "#E65100", 0.9);
}
function _dwFpCvOn(){
  const cv = document.getElementById("flCv"); if(!cv) return; const P = new Map(); let d0 = 0, z0 = 1, moved = false; cv.style.touchAction = "none";
  cv.onpointerdown = ev => { ev.preventDefault(); try{ cv.setPointerCapture(ev.pointerId); }catch(e){} P.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = false; if(P.size === 2){ const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = _dwFP.z; } };
  cv.onpointermove = ev => {
    const X = _dwFP, p = P.get(ev.pointerId); if(!X || !p) return; const v = _dwFpV(X, cv), dx = (ev.clientX - p[0]) / v.k, dy = -(ev.clientY - p[1]) / v.k; P.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if(P.size === 2){ const [a, b] = [...P.values()], c = [(v.w / 2 - v.x) / v.k, (v.y - v.h / 2) / v.k]; X.pan = [c[0] - dx / 2, c[1] - dy / 2]; X.z = Math.max(0.5, Math.min(40, z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (d0 || 1))); }
    else { v.q.ox += dx; v.q.oy += dy; v.q.how = "hand"; moved = true; }
    _dwFpDraw();
  };
  cv.onpointerup = cv.onpointercancel = ev => { P.delete(ev.pointerId); if(_dwFP && !P.size && moved){ const q = _dwFpOn(); q.ox = dwRound(q.ox, 3); q.oy = dwRound(q.oy, 3); dwFlPanel(); } };
}
window.dwFlSave = async function(){
  const X = _dwFP; if(!X) return; const mv = q => Math.hypot(q.ox - q.x0, q.oy - q.y0) >= 0.0005, right = !X.F.some(mv);      // v370: "They are right" is an answer for every floor: one the app was not sure of was asked about for ever
  const L = X.F.filter(q => q.g).map(q => { const go = mv(q), sit = q.how === "guess" || q.how === "none" ? right ? "hand" : "ask" : q.how === "hand" ? "hand" : "ok"; return go || sit !== q.was ? {id:q.id, go, mut:d => { if(q.ox) d.bld.ox = dwRound(q.ox, 4); else delete d.bld.ox; if(q.oy) d.bld.oy = dwRound(q.oy, 4); else delete d.bld.oy; d.bld.sit = sit; }} : null; }).filter(Boolean);
  const n = L.filter(q => q.go).length; dwFlClose(); if(!L.length) return toast("Every floor sits over the one below \u2713");
  const r = await dwBldPatch(L, "Moving the floors"); dwSheetClose(); if(!r.bad){ if(n) _dwBUndo(r.was, n === 1 ? "One floor moved" : `${n} floors moved`); else saveToast("Every floor sits over the one below \u2713"); } if(typeof _dwBldAgain === "function") _dwBldAgain();
};

// ════════════════════════════════════════════════════════════════════════════
//  WHAT EACH FLOOR STILL WAITS FOR
// ════════════════════════════════════════════════════════════════════════════
// A floor that came out of an AutoCAD file: its walls, its devices, its place. bld.rv says what was looked at and holds nothing.
function dwFlWait(d){
  const b = d && d.bld; if(!b || !d.bg || !d.bg.fid || d.bg.kind !== "dxf" || !d.bg.nw) return []; const rv = String(b.rv || ""), out = [];
  if(!(d.walls || []).length && !rv.includes("w")) out.push("walls");
  if(d.bg.cad && !d.bg.pdf && !(d.items || []).length && !(d.cad && (d.cad.hd || []).length) && !rv.includes("d")) out.push("devices");
  return out;
}
function dwFlWaiting(id){ const F = dwBldRaw(id).map(d => (_dwE && _dwE.id === d.id ? _dwE.d : d)), W = [], D = [], P = []; F.forEach(d => { const w = dwFlWait(d); if(w.includes("walls")) W.push(d); if(w.includes("devices")) D.push(d); if(d.bg && d.bg.nw && (d.bld.sit === "ask" || (!d.bld.sit && (Number(d.bld.i) || 0) !== 0))) P.push(d); }); return {F, W, D, P, n:W.length + D.length}; }
const _dwFlNames = L => { const n = L.map(dwBldLb); return n.length > 4 ? `${n.length} floors` : n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0]; };
// the next thing to do: this floor's own devices, then the other floors from the lowest up
function _dwFlStepNext(id, did){ const X = dwFlWaiting(id), me = X.F.find(d => d.id === did), L = (me ? [me] : []).concat(X.F.filter(d => d !== me)); for(const d of L){ const w = dwFlWait(d); if(w.length) return {d, k:w[0]}; } return null; }
function dwFlNextBtn(E, pri){ const b = E && E.d.bld; if(!b) return ""; const q = _dwFlStepNext(b.id, E.id); return q ? `<button type="button" ${pri ? 'class="pri" ' : ""}onclick="dwFlGo(${jsArg(q.d.id)},'${q.k}')">Next: ${q.d.id === E.id ? "its " + q.k : `${q.k} of ${escapeHtml(dwBldLb(q.d))}`}</button>` : dwBldRaw(b.id).some(d => d.bg && d.bg.nw) ? `<button type="button" ${pri ? 'class="pri" ' : ""}onclick="dwFl3d(${jsArg(b.id)})">See the building in 3D</button>` : ""; }
window.dwFl3d = async function(id){ if(_dwE && _dwE.dirty && _dwE.canEdit && !await dwSave(true)) return; dwBld3dOpen(id); };
window.dwFlGo = async function(did, k){
  if(document.getElementById("dwBld") && typeof _dwBLeave === "function") await _dwBLeave(); if(_dw3) try{ dw3dClose(); }catch(e){}
  if(!_dwE) await dwOpen(did); else if(_dwE.id !== did) await dwBldGo(did); const E = _dwE; if(!E || E.id !== did) return; E.wlAsk = "";
  for(let i = 0; i < 120 && _dwE === E && !E.bg && !E.bgErr; i++) await new Promise(r => setTimeout(r, 100)); if(_dwE !== E || E.wl || E.dv) return; dwEdFit(); if(k === "devices") dwDvOpen(); else dwWlOpen();
};
window.dwFlNext = function(id){ const q = _dwFlStepNext(id); if(q) dwFlGo(q.d.id, q.k); else toast("Every floor has been looked at \u2713"); };
// looked at, and there is nothing of it on this floor
window.dwFlSeen = async function(k, quiet){ const E = _dwE; if(!E || !E.d.bld || !E.canEdit) return; const c = k === "walls" ? "w" : "d", id = E.id; if(String(E.d.bld.rv || "").includes(c)) return; const r = await dwBldPatch([{id, mut:d => { if(d.bld) d.bld.rv = String(d.bld.rv || "") + c; }}]); if(!r.bad && !quiet && _dwE === E) dwEdHint(`<span>Noted: no ${k} on ${escapeHtml(dwBldLb(E.d))}.</span>${dwFlNextBtn(E, true)}`, 12000); };
// in the list of floors
function dwFlBanner(id){
  const X = dwFlWaiting(id), a = jsArg(id), L = []; if(X.W.length) L.push(`${escapeHtml(_dwFlNames(X.W))} ${X.W.length === 1 ? "waits" : "wait"} for ${X.W.length === 1 ? "its" : "their"} walls, stairs and lifts`); if(X.D.length) L.push(`${escapeHtml(_dwFlNames(X.D))} ${X.D.length === 1 ? "waits" : "wait"} for ${X.D.length === 1 ? "its" : "their"} cameras and access devices`);
  const q = _dwFlStepNext(id); return (X.n ? `<div class="dw-warn" data-wait="1"><b>Not taken from the ${q && q.d.bg && q.d.bg.pdf ? "PDF" : "AutoCAD file"} yet</b><br>${L.join("<br>")}<div class="dwx-btns"><button type="button" class="btn btn-primary btn-sm" onclick="dwFlNext(${a})">${q ? `Go on: ${q.k} of ${escapeHtml(dwBldLb(q.d))}` : "Go on"}</button></div></div>` : "")
    + (X.P.length ? `<div class="dw-warn" data-wait="1">${escapeHtml(_dwFlNames(X.P))}: check that ${X.P.length === 1 ? "it stands" : "they stand"} over the floor below.<div class="dwx-btns"><button type="button" class="btn btn-secondary btn-sm" onclick="dwFlPlace(${a})">Check their places</button></div></div>` : "");
}
// before 3D and before a print: said once for each state of the building
const _dwFlAsked = new Map();
const _dwFlKey = X => X.W.map(d => d.id).join() + "|" + X.D.map(d => d.id).join();
function dwFlAskDue(id){ if(!dwCanEdit()) return false; const X = dwFlWaiting(id); return X.n > 0 && _dwFlAsked.get(id) !== _dwFlKey(X); }
async function dwFlAskFirst(id, what){
  if(!dwCanEdit()) return true; const X = dwFlWaiting(id); if(!X.n) return true; const key = _dwFlKey(X); if(_dwFlAsked.get(id) === key) return true; _dwFlAsked.set(id, key); const q = _dwFlStepNext(id), L = [];
  if(X.W.length) L.push(`${_dwFlNames(X.W)}: walls, stairs and lifts`); if(X.D.length) L.push(`${_dwFlNames(X.D)}: cameras and access devices`);
  const v = await uiChoose(`Some of the ${q && q.d.bg && q.d.bg.pdf ? "PDF" : "AutoCAD file"} has not been taken over yet, so ${what} will not show it:\n\n${L.join("\n")}`, [{v:"go", label:`Go on: ${q.k} of ${dwBldLb(q.d)}`, primary:true}, {v:"as", label:`${what[0].toUpperCase() + what.slice(1)} as it is`}], {title:"Not everything is in yet"});
  if(v === "go"){ dwFlGo(q.d.id, q.k); return false; } return v === "as";
}
Object.assign(window, {_dwBgGeo, _dwVtRead, dwVtOf, dwFlWait, dwFlWaiting, dwFlNextBtn, dwFlBanner, dwRfWalls, dwFlAskDue, dwFlAskFirst, dwFlPanel});
