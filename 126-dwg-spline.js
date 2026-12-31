// Girêk — ELV Drawings (v371) · splines: curved cables, curved areas, ground of any shape
// ═══════════════════════════════════════════════════════════════════════════
//  A cable or an area can be a curve through its points (Catmull-Rom). The
//  points one drags are kept in `cv`; `pts` holds the curve itself, cut fine
//  enough that no eye sees corners. So everything that reads a route goes on
//  as before and is exact on the curve: its length, the drawing on screen and
//  paper, the DXF, the quantities, the 3D view, and an older app too.
//  · A cable's 3D is one tube bent round its corners, not rods end to end.
//  · A new kind of area, Ground of any shape: grass, paving, asphalt, gravel,
//    soil or water with a curved edge and a kerb along it, in m² and metres
//    in the BOQ, a real surface in 3D.
// ═══════════════════════════════════════════════════════════════════════════
// The curve through p (flat x, y list); z closed. No corner of it is farther than tol off.
function dwSpFlat(p, z, tol){
  const n = p.length / 2; if(n < 3) return p.slice(); let ln = z ? Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) : 0; for(let i = 2; i < p.length; i += 2) ln += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);   // the same however it is turned
  const e = tol > 0 ? tol : Math.max(ln, 1e-6) * 0.0003, P = i => { if(z) i = ((i % n) + n) % n; else if(i < 0) return [2 * p[0] - p[2], 2 * p[1] - p[3]]; else if(i >= n) return [2 * p[2 * n - 2] - p[2 * n - 4], 2 * p[2 * n - 1] - p[2 * n - 3]]; return [p[2 * i], p[2 * i + 1]]; }, out = [], rd = v => Math.round(v * 1e4) / 1e4;
  for(let i = 0; i < (z ? n : n - 1); i++){
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), D = (u, v) => Math.max(1e-6, Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1]))), t1 = D(a, b), t2 = t1 + D(b, c), t3 = t2 + D(c, d);
    const at = s => { const t = t1 + (t2 - t1) * s, L = (u, v, ta, tb) => { const w = (t - ta) / (tb - ta); return [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w]; }, A1 = L(a, b, 0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
    out.push(rd(b[0]), rd(b[1])); const go = (s0, q0, s1, q1, k) => { const s = (s0 + s1) / 2, m = at(s), l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), h = l > 1e-9 ? Math.abs((m[0] - q0[0]) * (q1[1] - q0[1]) - (m[1] - q0[1]) * (q1[0] - q0[0])) / l : Math.hypot(m[0] - q0[0], m[1] - q0[1]); if(k < 2 || h > e && k < 7){ go(s0, q0, s, m, k + 1); if(k > 0 || h > e * 0.02) out.push(rd(m[0]), rd(m[1])); go(s, m, s1, q1, k + 1); } };
    if(l2(a, b, c, d) > 1e-7) go(0, b, 1, c, 0);
  }
  if(!z) out.push(p[2 * n - 2], p[2 * n - 1]); return out;
  function l2(a, b, c, d){ const cr = (u, v, w) => Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])) / (Math.hypot(w[0] - u[0], w[1] - u[1]) + 1e-9); return Math.max(cr(a, b, c), cr(b, c, d)); }
}
const _dwSpZone = o => !!(o && (DW_ZONE_KIND[o.t] && !DW_CABLES[o.t] || o.t === "zone"));
function dwSpSet(o, z){ o.pts = dwSpFlat(o.cv, z); return o; }
// A device moved with its cable, a floor turned or scaled: whatever moved the curve has to move its points too.
function dwSpSync(o, z){
  const cv = o && o.cv, p = o && o.pts; if(!Array.isArray(cv) || !Array.isArray(p)) return; const F = dwSpFlat(cv, z), n = p.length, same = (a, b) => Math.abs(a - b) < 2e-4 * (1 + Math.abs(b) * 1e-6); if(F.length === n && F.every((v, i) => same(v, p[i]))) return;
  if(F.length === n && n >= 6){
    const fit = q => { // turned, moved, scaled (and mirrored): p = a·q + b in complex numbers
      for(const mi of [1, -1]){ let mx = 0, my = 0, px = 0, py = 0, m = n / 2; for(let i = 0; i < n; i += 2){ mx += q[i]; my += mi * q[i + 1]; px += p[i]; py += p[i + 1]; } mx /= m; my /= m; px /= m; py /= m; let ar = 0, ai = 0, s = 0, big = 0; for(let i = 0; i < n; i += 2){ const x = q[i] - mx, y = mi * q[i + 1] - my, u = p[i] - px, v = p[i + 1] - py; ar += x * u + y * v; ai += x * v - y * u; s += x * x + y * y; big = Math.max(big, Math.abs(u), Math.abs(v)); } if(!(s > 0)) continue; ar /= s; ai /= s; const T = (x, y) => { x -= mx; y = mi * y - my; return [px + ar * x - ai * y, py + ai * x + ar * y]; }; let er = 0; for(let i = 0; i < n; i += 2){ const t = T(q[i], q[i + 1]); er = Math.max(er, Math.abs(t[0] - p[i]), Math.abs(t[1] - p[i + 1])); } if(er < big * 2e-3 + 1e-3) return T; } return null; };
    const put = (T, c) => { const o2 = []; for(let i = 0; i < c.length; i += 2){ const t = T(c[i], c[i + 1]); o2.push(Math.round(t[0] * 1e4) / 1e4, Math.round(t[1] * 1e4) / 1e4); } o.cv = o2; dwSpSet(o, z); }, rev = a => { const r = []; for(let i = a.length - 2; i >= 0; i -= 2) r.push(a[i], a[i + 1]); return r; };
    let T = fit(F); if(T) return put(T, cv); T = fit(rev(F)); if(T) return put(T, rev(cv));
    let k = 0; for(let i = 2; i < n - 2; i++) if(!same(F[i], p[i])) k++; if(!k && !z){ const c = cv.slice(); c[0] = p[0]; c[1] = p[1]; c[c.length - 2] = p[n - 2]; c[c.length - 1] = p[n - 1]; o.cv = c; dwSpSet(o, z); return; }
  }
  delete o.cv;      // changed in some other way: it stays as it stands, a line of many points
}
function dwSpSyncAll(d){ if(!d) return; (d.cables || []).forEach(c => { if(c.cv) dwSpSync(c, false); }); (d.zones || []).forEach(z => { if(z.cv) dwSpSync(z, true); }); }
const _dwSpChanged0 = dwEdChanged;
dwEdChanged = function(o){ const E = _dwE; if(E && E.d) try{ dwSpSyncAll(E.d); }catch(e){ console.warn("curves", e); } return _dwSpChanged0(o); };

// ── The handles of a curve ──────────────────────────────────────────────────
const _dwSpCur = () => { const E = _dwE, o = E && E.sel && /^(cable|zone)$/.test(E.sel.t) ? _dwSelObj() : null; return o && Array.isArray(o.cv) ? o : null; };
function _dwSpWith(o, f){ const z = _dwE.sel.t === "zone", p0 = o.pts; o.pts = o.cv; let r; try{ r = f(); } finally { if(o.pts !== p0){ o.cv = o.pts; dwSpSet(o, z); } } return r; }
const _dwSpHandles0 = dwEdHandles;
dwEdHandles = function(){ const o = _dwSpCur(); if(!o) return _dwSpHandles0(); const z = _dwE.sel.t === "zone", p = o.pts, n = o.cv.length / 2; o.pts = o.cv; let H; try{ H = _dwSpHandles0(); } finally { o.pts = p; }
  // the + of a stretch lies on the curve
  H.forEach(h => { if(h.k !== "mid") return; const j = (h.i + 1) % n, a = [o.cv[2 * h.i], o.cv[2 * h.i + 1]], b = [o.cv[2 * j], o.cv[2 * j + 1]], near = q => { let k = 0, m = Infinity; for(let i = 0; i < p.length; i += 2){ const e = Math.hypot(p[i] - q[0], p[i + 1] - q[1]); if(e < m){ m = e; k = i / 2; } } return k; }; let i0 = near(a), i1 = near(b); const N = p.length / 2; if(z && i1 <= i0) i1 += N; const c = Math.round((i0 + i1) / 2) % N; h.x = p[2 * c]; h.y = p[2 * c + 1]; }); return H; };
const _dwSpIns0 = _dwInsertVertex; _dwInsertVertex = function(h){ const o = _dwSpCur(); return o ? _dwSpWith(o, () => _dwSpIns0(h)) : _dwSpIns0(h); };
const _dwSpRem0 = _dwRemoveVertex; _dwRemoveVertex = function(h){
  const o = _dwSpCur(); if(!o) return _dwSpRem0(h); const z = _dwE.sel.t === "zone", n = o.cv.length / 2; if(n <= (z ? 3 : 2)) return toast(`A ${_dwE.sel.t} keeps at least ${z ? 3 : 2} points`);
  dwEdBegin(); o.cv.splice(h.i * 2, 2); dwSpSet(o, z); if(!z){ if(h.i === 0) o.from = ""; if(h.i === n - 1) o.to = ""; } dwEdChanged(); dwEdPanel(); dwEdHint("Point removed — Undo brings it back", 2500);
};
const _dwSpTo0 = _dwVertexTo; _dwVertexTo = function(g, w){
  const o = _dwSpCur(); if(!o) return _dwSpTo0(g, w); const z = _dwE.sel.t === "zone", n = o.cv.length / 2; let p = w; if(!z && (g.h.i === 0 || g.h.i === n - 1)){ const s = _dwSnapItem(w); if(s) p = s.pos; }
  o.cv[g.h.i * 2] = dwRound(p[0], 4); o.cv[g.h.i * 2 + 1] = dwRound(p[1], 4); dwSpSet(o, z); dwEdRenderContent();
};
const _dwSpDone0 = _dwVertexDone; _dwVertexDone = function(g){ const o = _dwSpCur(); if(!o) return _dwSpDone0(g); const p = o.pts; o.pts = o.cv; try{ _dwSpDone0(g); } finally { o.pts = p; } };
window.dwSpToggle = function(on){
  const E = _dwE, o = _dwSelObj(); if(!E || !E.canEdit || !o || !/^(cable|zone)$/.test(E.sel.t)) return; const z = E.sel.t === "zone"; if(on && (o.pts || []).length < 6) return toast("A curve needs a point between its ends: add one with the small +"), dwEdPanel();
  dwEdBegin(); if(on){ o.cv = o.pts.slice(); dwSpSet(o, z); } else { o.pts = o.cv; delete o.cv; } dwEdChanged(); dwEdPanel();
};
const _dwSpChk = o => `<div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${o.cv ? "checked" : ""}${_dwE && _dwE.canEdit ? "" : " disabled"} onchange="dwSpToggle(this.checked)"> <span>Curved: a smooth line through the points</span></label></div>`;
const _dwSpCabP0 = dwPropsCableHTML; dwPropsCableHTML = function(c){ return _dwSpCabP0(c).replace('<div class="dw-note">Drag a point', _dwSpChk(c) + '<div class="dw-note">Drag a point'); };

// ── Ground of any shape ─────────────────────────────────────────────────────
DW_ZONE_KIND.gnd = {lb:"Ground of any shape (grass, paving, water…)", c:"#6D8B4E", fill:0.7};
const DW_SP_WATER = {lb:"Water", c:"#8FC7E8", c3:"#4F9CC4", h:0.02, boq:"Water basin or channel, lined (depth to be designed)"};
const DW_SP_S = ["grass", "path", "pave", "asph", "conc", "gravel", "soil", "sand"];
function dwSpGnd(z){ const k = DW_SP_S.includes(z.gs) ? z.gs : z.gs === "water" ? "water" : "grass"; return Object.assign({k}, k === "water" ? DW_SP_WATER : DW_SITE_SURF[k]); }
// A pond in a lawn, a bed in a paved yard. What lies wholly inside another piece of ground is cut out of it, so both are seen and no
// square metre is counted twice. What only lies over its edge goes on top. -> Map: zone -> {a area, in [those cut out of it], up [those it lies on]}
function dwSpOver(d){
  const L = ((d && d.zones) || []).filter(z => z && z.t === "gnd" && (z.pts || []).length >= 6).map(z => { const p = z.pts, b = [Infinity, Infinity, -Infinity, -Infinity]; for(let i = 0; i < p.length; i += 2){ b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return {z, p, b, a:_dwArea(p), in:[], up:[]}; }).sort((x, y) => y.a - x.a);
  const near = (x, y) => x.b[0] < y.b[2] && y.b[0] < x.b[2] && x.b[1] < y.b[3] && y.b[1] < x.b[3], some = (x, y) => { for(let i = 0; i < x.p.length; i += 2) if(_dwaInPoly(x.p[i], x.p[i + 1], y.p)) return true; return false; }, all = (x, y) => { for(let i = 0; i < x.p.length; i += 2) if(!_dwaInPoly(x.p[i], x.p[i + 1], y.p)) return false; return true; }, meet = (x, y) => near(x, y) && (some(x, y) || some(y, x));
  L.forEach((s, i) => { for(let j = i - 1, into = null; j >= 0; j--){ const w = L[j]; if(!meet(s, w)) continue; if(!into && s.a < w.a * 0.98 && all(s, w) && !some(w, s) && !w.in.some(q => meet(q, s))){ into = w; w.in.push(s); continue; } if(!(into && all(into, w))) s.up.push(w); } });
  return new Map(L.map(q => [q.z, q]));
}
const dwSpNet = q => Math.max(0, q.a - q.in.reduce((s, w) => s + w.a, 0));
const _dwSpZP0 = dwZonePrims;
dwZonePrims = function(z, d){
  if(!z || z.t !== "gnd") return _dwSpZP0(z, d); const p = z.pts || []; if(p.length < 6) return []; const G = dwSpGnd(z), out = [{t:"p", pts:p, z:true, st:_dwSpInk(G.c), fi:G.c, op:0.5, lw:z.kb ? 0.5 : 0.25}]; const [cx, cy] = _dwSpIn(z);
  const u = dwUpm(d), th = dwTxtH(d); out.push({t:"x", s:z.lb || G.lb, x:cx, y:cy, h:th, r:Number(z.r) || 0, al:"c", va:"m", co:_dwSpInk(G.c), lb:{p:3}}); if(u) out.push({t:"x", s:dwFmtM((q => q ? dwSpNet(q) : _dwArea(p))(((d && d.zones) || []).length > 1 ? dwSpOver(d).get(z) : null) / (u * u)) + " m²", x:cx, y:cy - th * 1.5, h:th * 0.8, r:Number(z.r) || 0, al:"c", va:"m", co:_dwSpInk(G.c), lb:{p:2}}); return out;
};
// where its name sits: the point inside that is farthest from its edge
const _dwSpInM = new WeakMap();
function _dwSpIn(z){
  const p = z.pts, m = _dwSpInM.get(p); let c = p.length; for(let i = 0; i < p.length; i++) c = (c * 1.0009 + p[i] * (i % 7 + 1)) % 1e9; if(m && m[2] === c) return m; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for(let i = 0; i < p.length; i += 2){ x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  let b = [(x0 + x1) / 2, (y0 + y1) / 2], bd = -1; for(let i = 1; i < 16; i++) for(let j = 1; j < 16; j++){ const x = x0 + (x1 - x0) * i / 16, y = y0 + (y1 - y0) * j / 16; if(!_dwaInPoly(x, y, p)) continue; let e = Infinity; for(let k = 0, l = p.length - 2; k < p.length; l = k, k += 2) e = Math.min(e, _dwSpSeg(x, y, p[l], p[l + 1], p[k], p[k + 1])); if(e > bd * 1.02){ bd = e; b = [x, y]; } } b[2] = c; _dwSpInM.set(p, b); return b;
}
const _dwSpSeg = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * t - x, b + v * t - y); };
const _dwSpInk = c => "#" + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.48).toString(16).padStart(2, "0")).join("");
const _dwSpZoneP0 = dwPropsZoneHTML;
dwPropsZoneHTML = function(z){
  let h = _dwSpZoneP0(z); const E = _dwE, ed = E && E.canEdit, G = z.t === "gnd" ? dwSpGnd(z) : null, u = E ? dwUpm(E.d) : 0;
  const x = `<div class="dw-sec">${_dwSpChk(z)}${G ? `<div class="dw-grid2">${_dwFld("Surface", _dwSel("gs", G.k, DW_SP_S.map(k => [k, DW_SITE_SURF[k].lb]).concat([["water", "Water"]]), true))}${G.k === "grass" ? _dwFld("Grass", _dwSel("gl", DW_GM_GRASS[z.gl] ? z.gl : "lawn", Object.keys(DW_GM_GRASS).map(k => [k, DW_GM_GRASS[k][0]]), true)) : ""}</div><div class="dw-tgs">${_dwChkF("kb", !!z.kb, "Kerb along the edge")}</div>${u ? `<div class="dw-kv"><div><span>Edge</span><b>${dwRound((dwPolyLen(z.pts) + Math.hypot(z.pts[0] - z.pts[z.pts.length - 2], z.pts[1] - z.pts[z.pts.length - 1])) / u, 1)} m</b></div>${(q => q && q.in.length ? `<div><span>Without what lies in it</span><b>${dwFmtM(dwSpNet(q) / (u * u))} m²</b></div>` : "")(dwSpOver(E.d).get(z))}</div>` : ""}` : ""}<div class="dw-note">Drag a point to move it, the small + to add one, tap a point to remove it.</div></div>`; void ed;
  const i = h.lastIndexOf(ed ? '<div class="dw-acts">' : "</div>"); return i < 0 ? h + x : h.slice(0, i) + x + h.slice(i);
};
const _dwSpBoq0 = dwMepBoq;
dwMepBoq = function(d, add){
  _dwSpBoq0(d, add); const u = dwUpm(d); if(!u) return; const V = dwSpOver(d); (d.zones || []).forEach(z => { if(!V.has(z)) return; const G = dwSpGnd(z), p = z.pts, a = dwRound(dwSpNet(V.get(z)) / (u * u), 1), e = dwRound((dwPolyLen(p) + Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1])) / u, 1), sys = DW_SYS.site.lb; if(a > 0) add("site|" + G.boq + "||m²", ["", G.boq, "", sys, "m²", a]); if(z.kb && e > 0) add("site|Kerb, precast concrete 150 × 300 mm, on concrete bed||m", ["", "Kerb, precast concrete 150 × 300 mm, on concrete bed", "", sys, "m", e]); });
};

// ── In 3D ───────────────────────────────────────────────────────────────────
const _dwSpXY = (p, X, Y) => { const q = []; for(let k = 0; k < p.length; k += 2){ const x = X(p[k]), y = Y(p[k + 1]), n = q.length; if(n < 2 || Math.hypot(x - q[n - 2], y - q[n - 1]) > 0.02) q.push(x, y); } return q; };
// Where no blade grows: on what lies on the grass, and in rooms. `z` is the piece of lawn, or nothing for a lawn of 57
const _dwSpOff = (d, V, z) => { const a = z ? V.get(z).a : Infinity, R = [...V.values()].filter(w => w.z !== z && w.a < a && dwSpGnd(w.z).k !== "grass").map(w => w.p); try{ if((d.rooms || []).length) for(const [, q] of dwRoomInfo(d)) if(q.poly && !q.dup) R.push(q.poly); }catch(e){} return R; };
// v376: nor on what is paved over a lawn of 57: other areas, parking bays, pools, roads (their tips stood out of the asphalt)
function _dwSpPave(d, it){
  const R = [], me = dwSiteGroundZ(it, d); (d.items || []).forEach(x => { if(x === it || (x.p || {}).sz === "sym") return;
    if(x.k === "site_area"){ const t = (x.p || {}).ty || "grass"; if(t === "bnd" || t === "grass" || !(dwSiteGroundZ(x, d) > me + 1e-6)) return; R.push(dwItemCorners(x, d).flat()); }
    else if(x.k === "pk_bays" || x.k === "site_pool" || x.k === "site_fountain") R.push(dwItemCorners(x, d).flat());
    else if(typeof dwRdBig === "function" && dwRdBig(x)){ const L = dwRdOf(x), to = _dwrFr(x, d).to; if(x.k === "rd_junc") [L.road, ...L.walks].forEach(p => R.push(p.map(to).flat())); else { const n = x.k === "rd_curve" ? 16 : 1, q = []; for(let k = 0; k <= n; k++) q.push(to(L.at(L.len * k / n, L.C.vL))); for(let k = n; k >= 0; k--) q.push(to(L.at(L.len * k / n, L.C.vR))); R.push(q.flat()); } }
  }); return R;
}
const _dwSpArea0 = _dw3sArea;
_dw3sArea = function(K, it, d){
  const g = _dwSpArea0(K, it, d), w = g && g.userData.lawn; if(!w || !d) return g; const u = dwUpm(d) || 1, r = (Number(it.a) || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), x0 = Number(it.x) || 0, y0 = Number(it.y) || 0, X = x => (x - x0) / u, Y = y => (y - y0) / u;
  try{ w.off = _dwSpOff(d, dwSpOver(d), null).concat(_dwSpPave(d, it)).map(p => { const q = []; for(let i = 0; i < p.length; i += 2){ const x = X(p[i]), y = Y(p[i + 1]); q.push(x * c + y * s, y * c - x * s); } return q; }); }catch(e){} return g;
};
const _dwSpTrays0 = dw3MepTrays;
dw3MepTrays = function(root, X, Y, mat){
  _dwSpTrays0(root, X, Y, mat); const S = _dw3, d = S && S.d; if(!d || typeof _dw3MdKit !== "function") return; const T = THREE, K = _dw3MdKit(mat), V = dwSpOver(d);
  [...V.values()].forEach(v => { try{
    const z = v.z, i = d.zones.indexOf(z), G = dwSpGnd(z), p = z.pts, q = _dwSpXY(p, X, Y); if(q.length < 6) return; const base = Math.max(dwSiteGroundTop(d, p.slice(0, 40)) + 0.004 + (i % 7) * 0.0009, ...v.up.map(w => (w.top || 0) + 0.006 - G.h)); v.top = base + G.h; const M = G.k === "water" ? K.F ? K.F("#2F7FA6", "water", "", "Water") : mat("#4F9CC4") : K.rl ? dwRlSurf(K, G.k === "gravel" ? "gravel" : G.k, G.c3) : mat(G.c3), sh = new T.Shape(); q.forEach((v, k) => { if(k % 2) return; sh[k ? "lineTo" : "moveTo"](v, q[k + 1]); }); v.in.forEach(w => { const r = _dwSpXY(w.p, X, Y); if(r.length < 6) return; const o = new T.Path(); r.forEach((e, k) => { if(k % 2) return; o[k ? "lineTo" : "moveTo"](e, r[k + 1]); }); sh.holes.push(o); });
    const g = new T.Group(); let ge = new T.ExtrudeGeometry(sh, {depth:Math.max(0.004, G.h), bevelEnabled:false}); if(ge.index == null && K.rl){ ge.deleteAttribute("uv"); } const m = new T.Mesh(ge, M); m.position.z = base; m.receiveShadow = true; m.castShadow = false; g.add(m); g.userData.gnd = z.id;
    if(K.rl && G.k === "grass") { g.userData.lawn = _dwSpLawn(z, q, base + G.h + 0.004); g.userData.lawn.off = _dwSpOff(d, V, z).map(r => _dwSpXY(r, X, Y)); }
    if(z.kb && K.tube){ const c = K.F("#B8B5AD", "stone", "conc", "Kerb"), P = []; for(let k = 0; k < q.length; k += 2) P.push([q[k], q[k + 1], base + G.h * 0.5]); g.add(_dwSpKerb(P, 0.12, 0.14, c)); }
    root.add(g);
  }catch(e){ console.warn("3d ground", e); } });
};
// Water: small waves, so that the sky and the sun break up on it (for pools and fountains too)
DW_FX_ADD.wave = {
  on:m => !!(m.isMeshStandardMaterial && m.userData && m.userData.cls === "water"),
  go(sh){
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
	{
		mat3 dwR = mat3( viewMatrix ); vec3 dwP = cameraPosition - vViewPosition * dwR; float far = length( vViewPosition );
		if ( abs( ( normal * dwR ).z ) > 0.7 ) {
			vec2 q = dwP.xy, s = vec2( 0.0 ); q += 0.35 * sin( q.yx * 1.3 + 0.7 );
			s += vec2( 0.9, 0.44 ) * cos( dot( q, vec2( 0.9, 0.44 ) ) * 6.1 ) * 0.05; s += vec2( -0.5, 0.87 ) * cos( dot( q, vec2( -0.5, 0.87 ) ) * 9.7 + 1.0 ) * 0.045; s += vec2( 0.28, -0.96 ) * cos( dot( q, vec2( 0.28, -0.96 ) ) * 17.0 + 2.2 ) * 0.035; s += vec2( -0.97, -0.22 ) * cos( dot( q, vec2( -0.97, -0.22 ) ) * 26.0 + 4.0 ) * 0.03;
			normal = normalize( ( viewMatrix * vec4( s * ( 1.0 - smoothstep( 14.0, 60.0, far ) ) * -1.0, 1.0, 0.0 ) ).xyz );
		}
	}`);
  }};
const _DW_SP_WET = new Set(["5fa8d3", "4fc3f7", "4d8c7a", "6fa8c8"]);   // the water of the fountains and pools of 57
const _dwSpConv0 = _dwRlConv;
_dwRlConv = function(mt, C){ if(mt && mt.isMeshLambertMaterial && mt.transparent && mt.opacity >= 0.6 && mt.opacity <= 0.85 && !(mt.userData && mt.userData.rl) && _DW_SP_WET.has(mt.color.getHexString())) mt.userData = Object.assign(mt.userData || {}, {rl:{m:"water"}}); return _dwSpConv0(mt, C); };
// an upstand along a closed line: four corners carried round it
function _dwSpKerb(P, w, h, mt){
  const n = P.length, V = [], N = [], I = []; for(let i = 0; i <= n; i++){ const a = P[(i + n - 1) % n], b = P[i % n], c = P[(i + 1) % n], t0 = Math.atan2(b[1] - a[1], b[0] - a[0]), t1 = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = t1 - t0; while(d > Math.PI) d -= 2 * Math.PI; while(d < -Math.PI) d += 2 * Math.PI; const t = t0 + d / 2, k = Math.min(2.5, 1 / Math.max(0.3, Math.cos(d / 2))), nx = -Math.sin(t), ny = Math.cos(t), o = w / 2 * k; [[o, 0, 1, 0], [o, h, 1, 0], [o, h, 0, 1], [-o, h, 0, 1], [-o, h, -1, 0], [-o, 0, -1, 0]].forEach(([s, z, m, up]) => { V.push(b[0] + nx * s, b[1] + ny * s, b[2] + z); N.push(nx * m, ny * m, up); }); if(i < n){ const e = i * 6; [[0, 1], [2, 3], [4, 5]].forEach(([p, q]) => I.push(e + p, e + p + 6, e + q + 6, e + p, e + q + 6, e + q)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); let ar = 0; for(let i = 0, j = n - 1; i < n; j = i++) ar += P[j][0] * P[i][1] - P[i][0] * P[j][1]; void ar; const J = []; for(let i = 0; i < I.length; i += 3) J.push(I[i], I[i + 1], I[i + 2], I[i], I[i + 2], I[i + 1]); g.setIndex(J); const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; return m;
}
function _dwSpLawn(z, q, h){ let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for(let i = 0; i < q.length; i += 2){ x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); } return {L:x1 - x0, W:y1 - y0, cx:(x0 + x1) / 2, cy:(y0 + y1) / 2, z:h, k:DW_GM_GRASS[z.gl] ? z.gl : "lawn", n:0, c:[DW_SITE_SURF.grass.c3, DW_SITE_SURF.grass.c3], poly:q}; }
// A cable as one bent tube. Answers true when it drew it (47 asks before it lays its rods).
function dwSpTube(K, root, p, X, Y, z, r, col, ends){
  if(!K || !K.rl || !K.tube) return false; const P = [], add = (x, y, h) => { const q = P[P.length - 1]; if(!q || Math.hypot(x - q[0], y - q[1], h - q[2]) > 0.004) P.push([x, y, h]); }; const n = p.length; const E = ends || [], drop = e => e && Math.abs(e.z - z) >= 0.05; if(drop(E[0])) add(E[0].x, E[0].y, E[0].z); if(E[0]) add(E[0].x, E[0].y, z); for(let i = 0; i < n; i += 2) add(X(p[i]), Y(p[i + 1]), z); if(E[1]) add(E[1].x, E[1].y, z); if(drop(E[1])) add(E[1].x, E[1].y, E[1].z);
  if(P.length < 2) return true; const c = typeof col === "string" ? K.F(col, "plastic", "", "Cable jacket") : col; const Q = P.length > 2 ? _rlBend(P, Math.max(0.06, r * 5), _dwRlDet > 1 ? 4 : 2) : P, m = new THREE.Mesh(_rlTube(Q, r, _dwRlDet > 1 ? 8 : 5), c); m.castShadow = m.receiveShadow = true; root.add(m); return true;
}
Object.assign(window, {dwSpFlat, dwSpSync, dwSpTube, dwSpGnd, dwSpOver, dwSpNet});
