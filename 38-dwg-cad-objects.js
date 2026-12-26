// Girêk — ELV Drawings (v301) · CAD: dimensions, hatches and blocks as real objects
// ═══════════════════════════════════════════════════════════════════════════
//  DIMENSIONS, HATCHES, BLOCKS
//  Until v300 an AutoCAD dimension or hatch was kept exactly as read and could
//  only be erased or re-layered. Here they are objects of their own:
//    Dimension (t "DM")  linear, aligned, radius and diameter: its measured
//        points, where the text sits, the text (or the measured value), its
//        height and decimals. Moved or turned, it keeps the look AutoCAD gave
//        it; scaled, mirrored or edited, it is drawn here from its points and
//        measures itself again. It goes back to AutoCAD as a DIMENSION.
//    Hatch (t "H")       its boundary loops, solid or a pattern (AutoCAD's own
//        pattern lines, with dashes), drawn on screen and on paper. It goes back
//        as AutoCAD R12 itself writes a hatch: a block of its lines or fills.
//    Blocks              make a block from what is picked, insert any block of
//        the drawing, explode a block, a dimension or a hatch into its parts.
//  New tools on the CAD bar's More list: Dimension, Radius/Diameter, Hatch,
//  Insert block, Make block, Explode.
// ═══════════════════════════════════════════════════════════════════════════

// ── Dimensions ───────────────────────────────────────────────────────────────
const _dwDmSt = new WeakMap();
// Height, arrow size, decimals and length factor: from the entity itself when
// it carries them, otherwise from the text AutoCAD drew in its block.
function _dwDmStyle(e, base){
  if(e.h > 0) return {h:e.h, as:e.as > 0 ? e.as : e.h, dp:e.dp != null ? e.dp : 2, lf:e.lf || 1};
  let S = _dwDmSt.get(e);
  if(S) return S;
  let h = 0, dp = null;
  const B = e.bn && base && base.blocks && base.blocks[e.bn];
  if(B) for(const s of B.e){
    if((s.t === "T" || s.t === "M") && s.h > 0){
      h = s.h;
      const m = /(\d)[.,](\d+)/.exec(s.t === "M" ? dwCadMtextPlain(s.s) : _dwCPct(s.s));
      dp = m ? m[2].length : 0;
      break;
    }
  }
  if(!(h > 0)){ const ext = base && base.ext; h = ext ? Math.max(ext.maxX - ext.minX, ext.maxY - ext.minY) / 300 : 2.5; }
  const g = _dwDmLen(e);
  let lf = 1;
  if(e.m > 0 && g > 1e-12){ const r = e.m / g; if(Math.abs(r - 1) > 1e-6) lf = +r.toPrecision(6); }
  S = {h, as:h, dp:dp == null ? (e.m != null && Math.abs(e.m - Math.round(e.m)) < 1e-9 ? 0 : 2) : dp, lf};
  _dwDmSt.set(e, S);
  return S;
}
function _dwDmDir(e){
  if(e.k === 0){ const a = (e.ra || 0) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }
  const dx = e.p14[0] - e.p13[0], dy = e.p14[1] - e.p13[1], L = Math.hypot(dx, dy);
  return L > 1e-12 ? [dx / L, dy / L] : [1, 0];
}
// The geometric length the dimension measures, before its length factor.
function _dwDmLen(e){
  if(e.k === 0 || e.k === 1){ const d = _dwDmDir(e); return Math.abs((e.p14[0] - e.p13[0]) * d[0] + (e.p14[1] - e.p13[1]) * d[1]); }
  if(e.k === 4 || e.k === 3) return Math.hypot(e.p15[0] - e.p10[0], e.p15[1] - e.p10[1]);
  return 0;
}
function _dwDmText(e, st){
  const v = _dwDmLen(e) * st.lf, f = v.toFixed(Math.max(0, Math.min(8, st.dp | 0)));
  const meas = (e.k === 4 ? "R" : e.k === 3 ? "Ø" : "") + f;
  if(e.s == null || e.s === "" || e.s === "<>") return meas;
  if(e.s === " ") return "";
  const s = dwCadMtextPlain(String(e.s)).replace(/\n/g, " ");
  return s.indexOf("<>") >= 0 ? s.replace(/<>/g, meas) : s;
}
// A readable angle: text never upside down.
function _dwDmRead(deg){ let a = ((deg % 360) + 360) % 360; if(a > 90.5 && a <= 270.5) a -= 180; return a; }
// The lines, arrows and text of a dimension drawn from its own points.
function _dwDmGeom(e, st){
  const P = [], X = [], h = st.h, as = st.as, exo = h * 0.25, exe = h * 0.5;
  const arrow = (tip, ux, uy) => {          // u points from the tail to the tip
    const nx = -uy, ny = ux, bx = tip[0] - ux * as, by = tip[1] - uy * as;
    P.push({p:[tip[0], tip[1], bx + nx * as / 6, by + ny * as / 6, bx - nx * as / 6, by - ny * as / 6], z:1, f:1});
  };
  const txt = (s, x, y, deg) => { if(s) X.push({x, y, h, r:_dwDmRead(deg), al:"c", va:"m", s}); };
  if(e.k === 0 || e.k === 1){
    const d = _dwDmDir(e), q = e.p10;
    const foot = p => { const t = (p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]; return [q[0] + d[0] * t, q[1] + d[1] * t]; };
    const f1 = foot(e.p13), f2 = foot(e.p14);
    [[e.p13, f1], [e.p14, f2]].forEach(([o, f]) => {
      const vx = f[0] - o[0], vy = f[1] - o[1], L = Math.hypot(vx, vy);
      if(L > exo) P.push({p:[o[0] + vx / L * exo, o[1] + vy / L * exo, f[0] + vx / L * exe, f[1] + vy / L * exe], z:0});
    });
    const dx = f2[0] - f1[0], dy = f2[1] - f1[1], L = Math.hypot(dx, dy);
    if(L > 1e-12){
      const ux = dx / L, uy = dy / L;
      if(L >= 2.5 * as){ P.push({p:[f1[0], f1[1], f2[0], f2[1]], z:0}); arrow(f1, -ux, -uy); arrow(f2, ux, uy); }
      else { P.push({p:[f1[0] - ux * as * 2, f1[1] - uy * as * 2, f2[0] + ux * as * 2, f2[1] + uy * as * 2], z:0}); arrow(f1, ux, uy); arrow(f2, -ux, -uy); }
    }
    txt(_dwDmText(e, st), e.p11[0], e.p11[1], Math.atan2(d[1], d[0]) * 180 / Math.PI);
  } else if(e.k === 4){
    const c = e.p10, q = e.p15, dx = q[0] - c[0], dy = q[1] - c[1], R = Math.hypot(dx, dy);
    if(R > 1e-12){
      const ux = dx / R, uy = dy / R, t = e.p11, tr = Math.hypot(t[0] - c[0], t[1] - c[1]);
      if(tr > R) P.push({p:[q[0], q[1], t[0], t[1]], z:0}); else P.push({p:[c[0], c[1], q[0], q[1]], z:0});
      arrow(q, tr > R ? -ux : ux, tr > R ? -uy : uy);
      txt(_dwDmText(e, st), t[0], t[1], Math.atan2(dy, dx) * 180 / Math.PI);
    }
  } else if(e.k === 3){
    const a = e.p15, b = e.p10, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    if(L > 1e-12){
      const ux = dx / L, uy = dy / L;
      P.push({p:[a[0], a[1], b[0], b[1]], z:0}); arrow(a, -ux, -uy); arrow(b, ux, uy);
      txt(_dwDmText(e, st), e.p11[0], e.p11[1], Math.atan2(dy, dx) * 180 / Math.PI);
    }
  }
  return {P, X};
}
// Drawn as AutoCAD drew it (its block, moved with it) until its shape changes.
function _dwDmTess(e, base, push, pushT, P, X, M, stack, lay, col){
  const B = e.bn && base && base.blocks && base.blocks[e.bn];
  if(B && stack.indexOf(e.bn) < 0){
    const myL = lay == null ? e.l : lay, myC = e.c != null ? e.c : col, Mi = e.mt ? _dwCMul(M, e.mt) : M;
    for(const s of B.e) _dwCTessInto(s, base, P, X, Mi, stack.concat([e.bn]), myL, myC);
    return;
  }
  const G = _dwDmGeom(e, _dwDmStyle(e, base));
  G.P.forEach(g => push(g.p, g.z, g.f));
  G.X.forEach(pushT);
}

// ── Hatches ──────────────────────────────────────────────────────────────────
// Pattern lines as in an AutoCAD .pat file, at scale 1 and angle 0:
// [angle, base x, base y, offset along, offset across, dashes…]
const DW_HATCH_PAT = {
  SOLID:{lb:"Solid fill", f:[]},
  ANSI31:{lb:"Diagonal lines (ANSI31)", f:[[45, 0, 0, 0, 3.175]]},
  ANSI37:{lb:"Cross-hatch (ANSI37)", f:[[45, 0, 0, 0, 3.175], [135, 0, 0, 0, 3.175]]},
  ANSI32:{lb:"Steel (ANSI32)", f:[[45, 0, 0, 0, 9.525], [45, 4.49013, 0, 0, 9.525]]},
  NET:{lb:"Grid (NET)", f:[[0, 0, 0, 0, 3.175], [90, 0, 0, 0, 3.175]]},
  DOTS:{lb:"Dots (DOTS)", f:[[0, 0, 0, 0.79375, 1.5875, 0, -1.5875]]},
  DASH:{lb:"Dashes (DASH)", f:[[0, 0, 0, 3.175, 3.175, 3.175, -3.175]]}
};
// A pattern's lines in drawing coordinates, at a scale and an angle.
function dwHatchFamilies(name, ps, pa){
  const P = DW_HATCH_PAT[name]; if(!P) return [];
  const k = ps || 1, A = (pa || 0) * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A);
  return P.f.map(r => {
    const a = r[0] + (pa || 0), ar = a * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar);
    return {a, x:k * (r[1] * ca - r[2] * sa), y:k * (r[1] * sa + r[2] * ca), ox:k * (r[3] * c - r[4] * s), oy:k * (r[3] * s + r[4] * c), d:r.slice(5).map(v => v * k)};
  });
}
// A hatch's pattern lines, clipped to its loops (odd–even, so islands stay
// clear), with their dashes. Flat [x0, y0, x1, y1, …]; null when too dense.
const _dwHLine = new WeakMap();
function dwHatchLines(e, cap){
  const key = e;
  if(_dwHLine.has(key)) return _dwHLine.get(key);
  const out = [], lim = cap || 60000, E = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const lp of e.lp || []){
    const n = lp.length;
    for(let i = 0; i + 1 < n; i += 2){
      const ax = lp[i], ay = lp[i + 1], j = (i + 2) % n, bx = lp[j], by = lp[j + 1];
      E.push(ax, ay, bx, by);
      if(ax < x0) x0 = ax; if(ax > x1) x1 = ax; if(ay < y0) y0 = ay; if(ay > y1) y1 = ay;
    }
  }
  let dense = false;
  // a hatch saved without its pattern lines: AutoCAD's own pattern of that name
  const fams = e.sf ? [] : (e.fm && e.fm.length ? e.fm : dwHatchFamilies(String(e.pn || "").toUpperCase(), e.ps, e.pa));
  for(const F of fams){
    const ar = F.a * Math.PI / 180, dx = Math.cos(ar), dy = Math.sin(ar), nx = -dy, ny = dx;
    const step = F.ox * nx + F.oy * ny;
    if(!(Math.abs(step) > 1e-12)) continue;
    const s0 = F.x * nx + F.y * ny;
    let smin = Infinity, smax = -Infinity;
    for(const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]){ const s = px * nx + py * ny; if(s < smin) smin = s; if(s > smax) smax = s; }
    let k0 = Math.ceil((smin - s0) / step), k1 = Math.floor((smax - s0) / step);
    if(k0 > k1){ const t = k0; k0 = k1; k1 = t; }
    if(k1 - k0 > 4000 || (k1 - k0 + 1) * E.length / 4 > 6e6){ dense = true; continue; }
    const D = F.d || [], Lp = D.reduce((s, v) => s + Math.abs(v), 0), ts = [];
    for(let k = k0; k <= k1; k++){
      const ox = F.x + F.ox * k, oy = F.y + F.oy * k;
      ts.length = 0;
      for(let i = 0; i < E.length; i += 4){
        const da = (E[i] - ox) * nx + (E[i + 1] - oy) * ny, db = (E[i + 2] - ox) * nx + (E[i + 3] - oy) * ny;
        if((da > 0) === (db > 0)) continue;
        const ta = (E[i] - ox) * dx + (E[i + 1] - oy) * dy, tb = (E[i + 2] - ox) * dx + (E[i + 3] - oy) * dy;
        ts.push(ta + (tb - ta) * da / (da - db));
      }
      if(ts.length < 2) continue;
      ts.sort((a, b) => a - b);
      for(let i = 0; i + 1 < ts.length; i += 2){
        const t0 = ts[i], t1 = ts[i + 1];
        if(!(Lp > 1e-12)){ out.push(ox + dx * t0, oy + dy * t0, ox + dx * t1, oy + dy * t1); }
        else {
          // the dash pattern starts at each line's own origin
          let c = Math.floor(t0 / Lp) * Lp, guard = 0;
          while(c < t1 && guard++ < 100000){
            for(const v of D){
              const L = Math.abs(v), a = c, b = c + (v === 0 ? Lp * 0.004 : L);
              if(v >= 0){ const p = Math.max(a, t0), q = Math.min(b, t1); if(q > p) out.push(ox + dx * p, oy + dy * p, ox + dx * q, oy + dy * q); }
              c += L;
              if(c >= t1) break;
            }
            if(out.length > lim * 4) break;
          }
        }
        if(out.length > lim * 4) break;
      }
      if(out.length > lim * 4){ dense = true; break; }
    }
    if(out.length > lim * 4) break;
  }
  const res = dense && !out.length ? null : out;
  _dwHLine.set(key, res);
  return res;
}
// Solid fill as SOLID strips (for AutoCAD R12, which has no fill of its own):
// each band between two corner heights is cut into trapezoids, odd–even.
function dwHatchStrips(e, cap){
  const E = [], ys = new Set(), out = [];
  for(const lp of e.lp || []){
    const n = lp.length;
    for(let i = 0; i + 1 < n; i += 2){ const j = (i + 2) % n; E.push(lp[i], lp[i + 1], lp[j], lp[j + 1]); ys.add(lp[i + 1]); }
  }
  const Y = [...ys].sort((a, b) => a - b);
  const xAt = (i, y) => { const ay = E[i + 1], by = E[i + 3]; return E[i] + (E[i + 2] - E[i]) * (y - ay) / (by - ay); };
  for(let b = 0; b + 1 < Y.length; b++){
    const ya = Y[b], yb = Y[b + 1], ym = (ya + yb) / 2;
    if(!(yb - ya > 1e-12)) continue;
    const xs = [];
    for(let i = 0; i < E.length; i += 4){
      const lo = Math.min(E[i + 1], E[i + 3]), hi = Math.max(E[i + 1], E[i + 3]);
      if(ym > lo && ym < hi) xs.push([xAt(i, ym), xAt(i, ya), xAt(i, yb)]);
    }
    xs.sort((p, q) => p[0] - q[0]);
    for(let i = 0; i + 1 < xs.length; i += 2){
      out.push([xs[i][1], ya, xs[i + 1][1], ya, xs[i][2], yb, xs[i + 1][2], yb]);
      if(out.length > (cap || 20000)) return null;
    }
  }
  return out;
}
function _dwHTess(e, push){
  if(e.sf){ (e.lp || []).forEach(lp => push(lp, 1, 1)); return; }
  // the boundary: not drawn (as in AutoCAD), but it can be tapped and selected
  (e.lp || []).forEach(lp => push(lp, 1, 2));
  const L = dwHatchLines(e);
  if(!L || !L.length){ (e.lp || []).forEach(lp => push(lp, 1, 0)); return; }   // too dense, or a pattern not known here: its outline
  for(let i = 0; i + 3 < L.length; i += 4) push([L[i], L[i + 1], L[i + 2], L[i + 3]], 0, 0);
}
// Scale and turn a hatch's pattern (about the drawing's 0,0, as AutoCAD keeps it).
function _dwHRescale(n, k, da){
  const a = da * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const R = (x, y) => [k * (x * c - y * s), k * (x * s + y * c)];
  (n.fm || []).forEach(F => {
    const b = R(F.x, F.y), o = R(F.ox, F.oy);
    F.x = b[0]; F.y = b[1]; F.ox = o[0]; F.oy = o[1]; F.a = _dwCAng(F.a + da); F.d = (F.d || []).map(v => v * k);
  });
  n.ps = (n.ps || 1) * k; n.pa = _dwCAng((n.pa || 0) + da);
}
function _dwPolyArea(p){ let A = 0; for(let i = 0, n = p.length; i + 1 < n; i += 2){ const j = (i + 2) % n; A += p[i] * p[j + 1] - p[j] * p[i + 1]; } return A / 2; }
function _dwPtIn(p, x, y){
  let inside = false;
  for(let i = 0, n = p.length, j = n - 2; i + 1 < n; j = i, i += 2){
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// Inside one of a hatch's loops (odd–even)?
function dwHatchInside(e, x, y){
  let k = 0;
  (e.lp || []).forEach(lp => { if(_dwPtIn(lp, x, y)) k++; });
  return k % 2 === 1;
}

// ── Moving, turning, scaling, mirroring ──────────────────────────────────────
function dwCadObjXform(n, M){
  const P = (p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const s = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])), det = M[0] * M[3] - M[1] * M[2];
  const rot = Math.atan2(M[1], M[0]) * 180 / Math.PI;
  if(n.t === "DM"){
    const base = _dwE && _dwE.bg && _dwE.bg.cad ? _dwE.bg.cad.base : null;
    const rigid = Math.abs(s - 1) < 1e-9 && det > 0;
    if(!rigid || !n.bn){
      const st = _dwDmStyle(n, base);
      n.h = st.h * s; n.as = st.as * s; n.dp = st.dp; n.lf = st.lf;
      delete n.bn; delete n.mt;
    } else n.mt = n.mt ? _dwCMul(M, n.mt) : M.slice();
    ["p10", "p11", "p13", "p14", "p15"].forEach(k => { if(n[k]) n[k] = P(n[k]); });
    if(n.k === 0){ const a = (n.ra || 0) * Math.PI / 180, vx = M[0] * Math.cos(a) + M[2] * Math.sin(a), vy = M[1] * Math.cos(a) + M[3] * Math.sin(a); n.ra = _dwCAng(Math.atan2(vy, vx) * 180 / Math.PI); }
    return n;
  }
  if(n.t === "H"){
    n.lp = (n.lp || []).map(lp => { const o = new Array(lp.length); for(let i = 0; i + 1 < lp.length; i += 2){ const q = P([lp[i], lp[i + 1]]); o[i] = q[0]; o[i + 1] = q[1]; } return o; });
    (n.fm || []).forEach(F => {
      const b = P([F.x, F.y]), ar = F.a * Math.PI / 180, vx = M[0] * Math.cos(ar) + M[2] * Math.sin(ar), vy = M[1] * Math.cos(ar) + M[3] * Math.sin(ar);
      const ox = M[0] * F.ox + M[2] * F.oy, oy = M[1] * F.ox + M[3] * F.oy;
      F.x = b[0]; F.y = b[1]; F.ox = ox; F.oy = oy; F.a = _dwCAng(Math.atan2(vy, vx) * 180 / Math.PI); F.d = (F.d || []).map(v => v * s);
    });
    n.ps = (n.ps || 1) * s; n.pa = _dwCAng((n.pa || 0) + rot);
    return n;
  }
  return null;
}
// The mirror tool's line a→b as a matrix.
function _dwMirM(a, b){
  const phi = Math.atan2(b[1] - a[1], b[0] - a[0]), c2 = Math.cos(2 * phi), s2 = Math.sin(2 * phi);
  return [c2, s2, s2, -c2, a[0] - c2 * a[0] - s2 * a[1], a[1] - s2 * a[0] + c2 * a[1]];
}

// ── Back to AutoCAD (DXF R12) ────────────────────────────────────────────────
// X is the writer's toolkit from dwCadDxfInto: {W, g, N, T, head, one, base, lname, textTail}.
function dwCadObjDxf(a, e, X){
  const {W, g, N, T, head, one, base} = X;
  const anon = pre => { W._an = W._an || {}; let n = W._an[pre] || 1; while(W.blocks.has(pre + n)) n++; W._an[pre] = n + 1; return pre + n; };
  if(e.t === "DM"){
    const name = anon("*D"), body = [];
    W.blocks.set(name, body); W.bflag.set(name, 1); W.bbase.set(name, [0, 0]);
    const B = e.bn && base.blocks[e.bn];
    if(B){
      for(const s of B.e){ const q = e.mt ? dwCadXform(s, e.mt) : s; if(q) one(body, q); }
    } else {
      const st = _dwDmStyle(e, base), G = _dwDmGeom(e, st), byb = {l:"0", c:0};
      G.P.forEach(p => {
        const v = p.p;
        if(p.f && v.length === 6){ head(body, "SOLID", byb); [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]], [v[4], v[5]]].forEach((q, k) => { g(body, 10 + k, N(q[0])); g(body, 20 + k, N(q[1])); g(body, 30 + k, "0.0"); }); }
        else for(let i = 2; i < v.length; i += 2){ head(body, "LINE", byb); g(body, 10, N(v[i - 2])); g(body, 20, N(v[i - 1])); g(body, 30, "0.0"); g(body, 11, N(v[i])); g(body, 21, N(v[i + 1])); g(body, 31, "0.0"); }
      });
      G.X.forEach(t => { head(body, "TEXT", byb); g(body, 10, N(t.x)); g(body, 20, N(t.y)); g(body, 30, "0.0"); g(body, 40, N(t.h)); g(body, 1, T(t.s)); if(t.r) g(body, 50, N(t.r)); g(body, 72, 1); g(body, 11, N(t.x)); g(body, 21, N(t.y)); g(body, 31, "0.0"); g(body, 73, 2); });
      if(!W.dimH) W.dimH = st.h;
    }
    W.dimst = true;
    head(a, "DIMENSION", e); g(a, 2, name); g(a, 3, "STANDARD");
    g(a, 10, N(e.p10[0])); g(a, 20, N(e.p10[1])); g(a, 30, "0.0");
    g(a, 11, N(e.p11[0])); g(a, 21, N(e.p11[1])); g(a, 31, "0.0");
    g(a, 70, e.k);
    if(e.s != null && e.s !== "") g(a, 1, T(e.s));
    if(e.k === 0 || e.k === 1){
      g(a, 13, N(e.p13[0])); g(a, 23, N(e.p13[1])); g(a, 33, "0.0");
      g(a, 14, N(e.p14[0])); g(a, 24, N(e.p14[1])); g(a, 34, "0.0");
      if(e.k === 0 && e.ra) g(a, 50, N(e.ra));
    } else { g(a, 15, N(e.p15[0])); g(a, 25, N(e.p15[1])); g(a, 35, "0.0"); g(a, 40, "0.0"); }
    return true;
  }
  if(e.t === "H"){
    const body = [], byb = {l:"0", c:0};
    if(e.sf){
      const S = dwHatchStrips(e);
      if(!S) return false;
      S.forEach(q => { head(body, "SOLID", byb); for(let k = 0; k < 4; k++){ g(body, 10 + k, N(q[2 * k])); g(body, 20 + k, N(q[2 * k + 1])); g(body, 30 + k, "0.0"); } });
    } else {
      const L = dwHatchLines(e);
      if(!L) return false;
      for(let i = 0; i + 3 < L.length; i += 4){ head(body, "LINE", byb); g(body, 10, N(L[i])); g(body, 20, N(L[i + 1])); g(body, 30, "0.0"); g(body, 11, N(L[i + 2])); g(body, 21, N(L[i + 3])); g(body, 31, "0.0"); }
    }
    if(!body.length) return false;
    const name = anon("*X");
    W.blocks.set(name, body); W.bflag.set(name, 1); W.bbase.set(name, [0, 0]);
    head(a, "INSERT", e); g(a, 2, name); g(a, 10, "0.0"); g(a, 20, "0.0"); g(a, 30, "0.0");
    return true;
  }
  return false;
}
// R12 DIMSTYLE table, written only when the file has dimensions.
function dwDxfDimStyle(W, g, N, a){
  const h = W.dimH > 0 ? W.dimH : 2.5;
  g(a, 0, "TABLE"); g(a, 2, "DIMSTYLE"); g(a, 70, 1);
  g(a, 0, "DIMSTYLE"); g(a, 2, "STANDARD"); g(a, 70, 0);
  ["3", "4", "5", "6", "7"].forEach(c => g(a, +c, ""));
  [[40, 1], [41, h], [42, h * 0.25], [43, h * 1.5], [44, h * 0.5], [45, 0], [46, 0], [47, 0], [48, 0], [140, h], [141, h * 0.36], [142, 0], [143, 25.4], [144, 1], [145, 0], [146, 1], [147, h * 0.25]].forEach(([c, v]) => g(a, c, N(v)));
  [[71, 0], [72, 0], [73, 0], [74, 0], [75, 0], [76, 0], [77, 1], [78, 0], [170, 0], [171, 2], [172, 0], [173, 0], [174, 0], [175, 0], [176, 0], [177, 0], [178, 0]].forEach(([c, v]) => g(a, c, v));
  g(a, 0, "ENDTAB");
}

// ── The panel ────────────────────────────────────────────────────────────────
function dwCadObjPanel(one){
  const E = _dwE, base = E.bg.cad.base, U = E.d.units || "units";
  if(one.t === "DM"){
    const st = _dwDmStyle(one, base), kind = {0:"Linear", 1:"Aligned", 3:"Diameter", 4:"Radius"}[one.k];
    return `<div class="dw-sec"><div class="dw-note">${kind} dimension · measures ${_dwEsc(_dwDmText(Object.assign({}, one, {s:""}), st))}${one.bn ? " · drawn as AutoCAD drew it" : ""}</div>
      ${_dwFld("Text (empty = the measured value; &lt;&gt; = the value inside your words)", `<input id="dwDmS" type="text" value="${_dwEsc(one.s == null ? "" : dwCadMtextPlain(one.s))}">`, "w")}
      <div class="dw-grid2">${_dwFld("Text height (" + _dwEsc(U) + ")", `<input id="dwDmH" type="text" inputmode="decimal" value="${dwRound(st.h, 4)}">`)}
      ${_dwFld("Decimals", `<input id="dwDmP" type="text" inputmode="numeric" value="${st.dp}">`)}</div>
      <div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwCadDimApply()">Apply</button></div></div>`;
  }
  if(one.t === "H"){
    const pn = String(one.pn || (one.sf ? "SOLID" : "")).toUpperCase(), known = !!DW_HATCH_PAT[pn];
    return `<div class="dw-sec"><div class="dw-note">Hatch · ${(one.lp || []).length} boundary loop${(one.lp || []).length === 1 ? "" : "s"}${one.sa ? " · a curved edge is drawn through its control points" : ""}</div>
      ${_dwFld("Pattern", `<select id="dwHp">${known ? "" : `<option value="" selected>${_dwEsc(pn || "As in AutoCAD")}</option>`}${Object.keys(DW_HATCH_PAT).map(k => `<option value="${k}" ${k === pn ? "selected" : ""}>${_dwEsc(DW_HATCH_PAT[k].lb)}</option>`).join("")}</select>`, "w")}
      <div class="dw-grid2">${_dwFld("Scale", `<input id="dwHs" type="text" inputmode="decimal" value="${dwRound(one.ps || 1, 6)}">`)}
      ${_dwFld("Angle (°)", `<input id="dwHa" type="text" inputmode="decimal" value="${dwRound(one.pa || 0, 2)}">`)}</div>
      <div class="dw-acts"><button type="button" class="btn btn-sm btn-primary" onclick="dwCadHatchApply()">Apply</button></div></div>`;
  }
  return "";
}
window.dwCadDimApply = function(){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const sv = (document.getElementById("dwDmS") || {}).value, h = _dwCNum("dwDmH"), dp = _dwCNum("dwDmP");
  dwEdBegin();
  const base = E.bg.cad.base;
  dwCadEach(E.cs, x => {
    if(x.t !== "DM") return false;
    const st = _dwDmStyle(x, base);
    x.h = h > 0 ? h : st.h; x.as = h > 0 ? h : st.as; x.dp = dp != null && dp >= 0 ? Math.min(8, Math.round(dp)) : st.dp; x.lf = st.lf;
    if(sv != null) x.s = sv;
    delete x.bn; delete x.mt;
  });
  dwEdChanged(); dwEdPanel();
};
window.dwCadHatchApply = function(){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const pn = (document.getElementById("dwHp") || {}).value || "", ps = _dwCNum("dwHs"), pa = _dwCNum("dwHa");
  dwEdBegin();
  dwCadEach(E.cs, x => {
    if(x.t !== "H") return false;
    const k = ps > 0 ? ps / (x.ps || 1) : 1, da = pa != null ? pa - (x.pa || 0) : 0;
    if(pn && pn !== String(x.pn || "").toUpperCase()){
      x.pn = pn; x.sf = pn === "SOLID" ? 1 : 0;
      x.ps = ps > 0 ? ps : (x.ps || 1); x.pa = pa != null ? pa : (x.pa || 0);
      x.fm = dwHatchFamilies(pn, x.ps, x.pa);
    } else if(Math.abs(k - 1) > 1e-12 || Math.abs(da) > 1e-12) _dwHRescale(x, k, da);
  });
  dwEdChanged(); dwEdPanel();
};

// ── The tools ────────────────────────────────────────────────────────────────
const DW_OMODES = new Set(["cdim", "crad", "chat", "cins", "cblk"]);
DW_OMODES.forEach(m => DW_CMODES.add(m));
const _DWO_NAME = {cdim:"Dimension", crad:"Radius", chat:"Hatch", cins:"Insert", cblk:"Make block"};
function _dwOS(){ return typeof _dwKS === "function" ? _dwKS() : null; }
function _dwODefaults(){
  const E = _dwE, u = dwUpm(E.d);
  const h = E.bgTxtH > 0 ? E.bgTxtH : 12 / (E.s || 1);
  return {h, as:h, dp:u >= 100 ? 0 : 2, lf:1};
}
function dwCadOOnMode(m){
  const E = _dwE; if(!E) return;
  if(!DW_OMODES.has(m)){ E.cot = null; return; }
  E.ct = null; E.kt = null;
  E.cot = {k:m, pts:[]};
  if(m === "cins" && !E.oblk) setTimeout(dwCadInsPick, 0);
}
function dwCadOWantsHover(){ const E = _dwE; return !!(E && E.tb === "cad" && E.cot && DW_OMODES.has(E.mode)); }
function dwCadOHover(w){
  const E = _dwE, ot = E.cot; if(!ot) return;
  if(ot.k === "chat" || (ot.k === "crad" && !ot.c)){ ot.hover = w; ot.snap = null; }
  else { const s = _dwKPoint(w, _dwOFrom(ot)); ot.hover = s.p; ot.snap = s.k; }
  dwEdRenderTmp();
}
// v347: with Linear on, a tap is squared to the point before it. That is right for the second point; the place of the
// dimension line was squared to it too, and landed on the measured wall itself unless tapped steeply above or below its end.
function _dwOFrom(ot){ return ot.k === "cdim" && ot.pts.length > 1 ? null : ot.pts[ot.pts.length - 1]; }
// The dimension that the taps so far, and p (the pointer), would make.
function _dwONewDim(ot, p){
  const D = _dwODefaults();
  if(ot.k === "crad"){
    if(!ot.c) return null;
    const c = ot.c.c, r = ot.c.r, dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    if(ot.dia) return Object.assign({t:"DM", k:3, p15:[c[0] - ux * r, c[1] - uy * r], p10:[c[0] + ux * r, c[1] + uy * r], p11:p.slice()}, D);
    return Object.assign({t:"DM", k:4, p10:c.slice(), p15:[c[0] + ux * r, c[1] + uy * r], p11:p.slice()}, D);
  }
  if(ot.pts.length < 2) return null;
  const a = ot.pts[0], b = ot.pts[1];
  let k = 1, ra = 0, d;
  if(_dwE.kortho){
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    k = 0; ra = Math.abs(p[1] - my) * Math.abs(b[0] - a[0]) >= Math.abs(p[0] - mx) * Math.abs(b[1] - a[1]) ? 0 : 90;
    d = ra ? [0, 1] : [1, 0];
  } else { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  const n = [-d[1], d[0]], off = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const ta = (a[0] - p[0]) * d[0] + (a[1] - p[1]) * d[1], tb = (b[0] - p[0]) * d[0] + (b[1] - p[1]) * d[1];
  const f1 = k === 0 ? [p[0] + d[0] * ta, p[1] + d[1] * ta] : [a[0] + n[0] * off, a[1] + n[1] * off];
  const f2 = k === 0 ? [p[0] + d[0] * tb, p[1] + d[1] * tb] : [b[0] + n[0] * off, b[1] + n[1] * off];
  // the text sits above the line, as read
  const rd = _dwDmRead(Math.atan2(d[1], d[0]) * 180 / Math.PI) * Math.PI / 180, up = [-Math.sin(rd), Math.cos(rd)], g = D.h * 0.75;
  const p11 = [(f1[0] + f2[0]) / 2 + up[0] * g, (f1[1] + f2[1]) / 2 + up[1] * g];
  return Object.assign({t:"DM", k, ra, p13:a.slice(), p14:b.slice(), p10:f2, p11}, D);
}
// Closed outlines near a point (polylines, circles, closed ellipses and splines).
function _dwOLoops(w){
  const S = _dwOS(); if(!S) return [];
  const vis = _dwKVisible(S.V), out = [];
  for(const e of S.C.ents){
    if(!vis(e.l)) continue;
    const closed = (e.t === "P" && e.z) || e.t === "C" || (e.t === "E" && Math.abs((e.t1 - e.t0) - 2 * Math.PI) < 1e-6) || (e.t === "S" && (e.f & 1));
    if(!closed) continue;
    const T = dwCadTess(e, S.C.base);
    T.P.forEach(g => { if(g.p.length >= 6) out.push({id:e.id, p:g.p, A:Math.abs(_dwPolyArea(g.p)), bb:T.bb}); });
  }
  return out;
}
function _dwONewHatch(w){
  const E = _dwE, L = _dwOLoops(w);
  const holds = L.filter(o => w[0] >= o.bb[0] && w[0] <= o.bb[2] && w[1] >= o.bb[1] && w[1] <= o.bb[3] && _dwPtIn(o.p, w[0], w[1]));
  if(!holds.length) return null;
  holds.sort((a, b) => a.A - b.A);
  const outer = holds[0], lp = [outer.p.slice()];
  // islands: outlines inside it that the tap is not in
  L.forEach(o => { if(o === outer || o.A >= outer.A || holds.indexOf(o) >= 0) return; if(_dwPtIn(outer.p, o.p[0], o.p[1]) && lp.length < 200) lp.push(o.p.slice()); });
  const pn = E.ohp || "ANSI31";
  let ps = E.ohs;
  if(!(ps > 0)){ const b = outer.bb, sz = Math.max(b[2] - b[0], b[3] - b[1]); const raw = sz / 40 / 3.175, m = Math.pow(10, Math.floor(Math.log10(raw))); ps = Math.max(1e-9, Math.round(raw / m) * m); }
  return {t:"H", lp, pn, sf:pn === "SOLID" ? 1 : 0, ps, pa:0, fm:dwHatchFamilies(pn, ps, 0)};
}
function dwCadOTap(g, dbl){
  const E = _dwE, ot = E.cot;
  if(!ot || !DW_OMODES.has(E.mode)) return false;
  const S = _dwOS(); if(!S) return true;
  const w = g.w;
  switch(ot.k){
    case "cdim": {
      const p = _dwKPoint(w, _dwOFrom(ot)).p;
      if(ot.pts.length < 2){ ot.pts.push(p); dwEdRenderTmp(); dwEdModeHint(); return true; }
      const d = _dwONewDim(ot, p);
      if(d && _dwDmLen(d) > 1e-9){ dwEdBegin(); _dwKAdd(Object.assign(_dwKNew("DM", {}), d)); _dwKCommit(); }
      ot.pts = []; dwEdRenderTmp(); dwEdModeHint();
      return true;
    }
    case "crad": {
      if(!ot.c){
        // the nearest circle or arc (a dimension on top of it does not get in the way)
        const tol = (g.mouse ? 10 : 16) / (E.s || 1), vis = _dwKVisible(S.V);
        let e = null, bd = tol;
        for(const o of S.C.ents){
          if((o.t !== "C" && o.t !== "A") || !vis(o.l)) continue;
          const dd = Math.abs(Math.hypot(w[0] - o.x, w[1] - o.y) - o.r);
          if(dd > bd) continue;
          if(o.t === "A"){ const a = _dwCAng(Math.atan2(w[1] - o.y, w[0] - o.x) * 180 / Math.PI), a0 = _dwCAng(o.a0), sw = _dwCAng(o.a1 - o.a0) || 360; if(_dwCAng(a - a0) > sw + 1e-9) continue; }
          bd = dd; e = o;
        }
        if(!e) return toast("Tap a circle or an arc"), true;
        ot.c = {c:[e.x, e.y], r:e.r}; E.cs = [e.id]; dwEdRenderSel(); dwEdModeHint();
        return true;
      }
      const d = _dwONewDim(ot, w);
      if(d){ dwEdBegin(); _dwKAdd(Object.assign(_dwKNew("DM", {}), d)); _dwKCommit(); }
      ot.c = null; E.cs = []; dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint();
      return true;
    }
    case "chat": {
      const h = _dwONewHatch(w);
      if(!h) return toast("Tap inside a closed outline (a closed polyline, circle or ellipse)"), true;
      dwEdBegin(); const id = _dwKAdd(Object.assign(_dwKNew("H", {}), h)); _dwKCommit();
      E.cs = [id]; dwEdRenderSel(); dwEdPanel();
      return true;
    }
    case "cins": {
      if(!E.oblk) return dwCadInsPick(), true;
      const p = _dwKPoint(w).p, sc = E.oisc > 0 ? E.oisc : 1, B = S.C.base.blocks[E.oblk];
      if(!B) return toast("That block is no longer in the drawing"), true;
      const at = B.e.filter(s => s.t === "AD" && !(s.f & 1)).map(s => { const q = Object.assign({}, s, {s:s.s || ""}); delete q.t; delete q.id; delete q.pr; delete q.f; return q; });
      const I = _dwKNew("I", {n:E.oblk, x:p[0], y:p[1], sx:sc, sy:sc, r:E.oirot || 0});
      if(at.length){
        // attributes at their places in the block, moved with it
        const M = _dwCInsM(I, B, 0, 0);
        I.at = at.map(a => { const t = _dwCApplyT(M, a); const o = Object.assign({}, a, {x:t.x, y:t.y, h:t.h, r:t.r}); if(a.ax != null){ o.ax = M[0] * a.ax + M[2] * a.ay + M[4]; o.ay = M[1] * a.ax + M[3] * a.ay + M[5]; } return o; });
      }
      dwEdBegin(); _dwKAdd(I); _dwKCommit();
      return true;
    }
    case "cblk": {
      const p = _dwKPoint(w).p;
      _dwOMakeBlock(ot.name, p);
      return true;
    }
  }
  return false;
}
function dwCadOHint(){
  const E = _dwE, ot = E.cot;
  if(!ot || !DW_OMODES.has(E.mode)) return false;
  const U = _dwKUnit();
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const done = btn("Done", "dwSetMode('cselect')");
  const ortho = btn(E.kortho ? "⊞ Linear" : "∕ Aligned", "dwCadKOrtho()", E.kortho ? "pri" : "");
  switch(ot.k){
    case "cdim":
      dwEdHint(`<span><b>Dimension:</b> ${["tap the first point", "tap the second point", "tap where the dimension line goes"][Math.min(2, ot.pts.length)]}</span>${ortho}${ot.pts.length ? btn("↶", "dwCadOBack()") : ""}${done}`);
      return true;
    case "crad":
      dwEdHint(`<span><b>${ot.dia ? "Diameter" : "Radius"}:</b> ${ot.c ? "tap where the text goes" : "tap a circle or an arc"}</span>${btn(ot.dia ? "⌀ Diameter" : "R Radius", "dwCadORadDia()", "pri")}${done}`);
      return true;
    case "chat": {
      const pn = E.ohp || "ANSI31";
      dwEdHint(`<span><b>Hatch:</b> tap inside a closed outline</span><select onchange="_dwE.ohp=this.value;dwEdModeHint()">${Object.keys(DW_HATCH_PAT).map(k => `<option value="${k}" ${k === pn ? "selected" : ""}>${_dwEsc(DW_HATCH_PAT[k].lb)}</option>`).join("")}</select>
        ${pn === "SOLID" ? "" : `<label class="dw-num">Scale<input id="dwOhs" type="text" inputmode="decimal" placeholder="auto" value="${E.ohs > 0 ? dwRound(E.ohs, 6) : ""}" onchange="const v=parseFloat(String(this.value).replace(',','.'));_dwE.ohs=v>0?v:0"></label>`}${done}`);
      return true;
    }
    case "cins":
      dwEdHint(`<span><b>Insert ${_dwEsc(E.oblk || "")}:</b> tap where it goes</span>${btn("Block…", "dwCadInsPick()")}<label class="dw-num">Scale<input type="text" inputmode="decimal" value="${E.oisc > 0 ? dwRound(E.oisc, 6) : 1}" onchange="const v=parseFloat(String(this.value).replace(',','.'));_dwE.oisc=v>0?v:1"></label><label class="dw-num">°<input type="text" inputmode="decimal" value="${dwRound(E.oirot || 0, 2)}" onchange="const v=parseFloat(String(this.value).replace(',','.'));_dwE.oirot=v===v?v:0"></label>${done}`);
      return true;
    case "cblk":
      dwEdHint(`<span><b>Make block ${_dwEsc(ot.name || "")}:</b> tap its base point (where it will be held when inserted)</span>${btn("Cancel", "dwSetMode('cselect')")}`);
      return true;
  }
  return false;
}
window.dwCadOBack = function(){ const E = _dwE; if(!E || !E.cot) return; E.cot.pts.pop(); dwEdRenderTmp(); dwEdModeHint(); };
window.dwCadORadDia = function(){ const E = _dwE; if(!E || !E.cot) return; E.cot.dia = !E.cot.dia; dwEdRenderTmp(); dwEdModeHint(); };
function dwCadOTmpSVG(){
  const E = _dwE, ot = E.cot;
  if(!ot || !DW_OMODES.has(E.mode)) return "";
  const S = _dwOS(); if(!S) return "";
  const o = dwOrigin(E.d), px = 1 / E.s, N = _dwN, parts = [], h = ot.hover;
  const dot = p => `<circle cx="${N(p[0] - o[0])}" cy="${N(p[1] - o[1])}" r="${N(4 * px)}" fill="#C62828" stroke="#FFFFFF" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  ot.pts.forEach(p => parts.push(dot(p)));
  if(h && (ot.k === "cdim" || ot.k === "crad")){
    const d = _dwONewDim(ot, h);
    if(d){ const G = _dwDmGeom(d, _dwDmStyle(d, S.C.base)); parts.push(`<path d="${_dwCPathOf({P:G.P, X:[]}, null, o)}" fill="none" stroke="#C62828" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`); G.X.forEach(t => parts.push(_dwTextSVG(t.s, t.x - o[0], t.y - o[1], t.h, t.r, "c", "m", "#C62828", false))); }
    else if(ot.k === "cdim" && ot.pts.length === 1) parts.push(`<line x1="${N(ot.pts[0][0] - o[0])}" y1="${N(ot.pts[0][1] - o[1])}" x2="${N(h[0] - o[0])}" y2="${N(h[1] - o[1])}" stroke="#C62828" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
  }
  if(h && ot.snap && typeof _dwKMarkSVG === "function") parts.push(_dwKMarkSVG(h, ot.snap, o));
  return parts.join("");
}
function dwCadOKey(ev){
  const E = _dwE, ot = E.cot;
  if(!ot || !DW_OMODES.has(E.mode)) return false;
  if(ev.key === "Escape"){
    if(document.getElementById("dwSheet")) return false;
    if(ot.pts.length || ot.c){ ot.pts = []; ot.c = null; dwEdRenderTmp(); dwEdModeHint(); return true; }
    dwSetMode("cselect"); return true;
  }
  return false;
}
// The blocks that can be inserted: named ones (not AutoCAD's own *D, *X …).
function dwCadBlockNames(){
  const S = _dwOS(); if(!S) return [];
  return Object.keys(S.C.base.blocks || {}).filter(n => n && !/^[*_]/.test(n) && !/^A\$C/.test(n)).sort((a, b) => a.localeCompare(b));
}
window.dwCadInsPick = async function(){
  const E = _dwE; if(!E) return;
  const names = dwCadBlockNames();
  if(!names.length){ toast("This drawing has no blocks yet — pick objects and use Make block"); dwSetMode("cselect"); return; }
  const v = await uiChoose("Which block?", names.slice(0, 120).map(n => ({v:n, label:n})), {title:"Insert block"});
  if(!v){ if(!E.oblk) dwSetMode("cselect"); return; }
  E.oblk = v;
  if(E.mode !== "cins") dwSetMode("cins"); else dwEdModeHint();
};
window.dwCadMakeBlock = async function(){
  const E = _dwE; if(!E || !dwCadReady()) return;
  if(!(E.cs || []).length) return toast("Pick the objects for the block first");
  let nm = await uiPrompt("Name of the new block", "", {title:"Make block", placeholder:"e.g. DOOR-900"});
  if(nm == null) return;
  nm = String(nm).trim().toUpperCase().replace(/[^A-Z0-9_\-$ ]+/g, "_").replace(/\s+/g, "_").slice(0, 31);
  if(!nm || /^[*_]/.test(nm)) return toast("Give the block a name that starts with a letter or number");
  if(E.bg.cad.base.blocks[nm]) return toast("A block called " + nm + " is already in this drawing — choose another name");
  dwSetMode("cblk");
  E.cot.name = nm;
  dwEdModeHint();
};
function _dwOMakeBlock(nm, p){
  const E = _dwE, S = _dwOS(), ids = (E.cs || []).slice();
  if(!nm || !ids.length) return dwSetMode("cselect");
  const ents = ids.map(id => _dwCCur(S.c, S.C, id)).filter(Boolean).map(e => { const q = JSON.parse(JSON.stringify(e)); delete q.id; return q; });
  if(!ents.length) return dwSetMode("cselect");
  dwEdBegin();
  S.c.bk = S.c.bk || {};
  S.c.bk[nm] = {bx:p[0], by:p[1], f:0, e:ents};
  dwCadEraseIds(ids);
  const I = _dwKNew("I", {n:nm, x:p[0], y:p[1]});
  I.l = ents[0].l || I.l;
  _dwKAdd(I);
  _dwKCommit();
  E.cs = [I.id];
  dwSetMode("cselect");
  dwEdRenderSel(); dwEdPanel();
  saveToast("Block " + nm + " made ✓");
}
// Explode: a block into what it is made of, a dimension or a hatch into
// lines and texts. Returns the new objects.
function dwCadExplodeOne(e, base){
  const out = [];
  if(e.t === "I"){
    const B = base.blocks[e.n];
    if(!B) return null;
    const sx = e.sx == null ? 1 : e.sx, sy = e.sy == null ? 1 : e.sy;
    if(Math.abs(Math.abs(sx) - Math.abs(sy)) > 1e-9 * Math.max(1, Math.abs(sx))) return null;
    const nc = e.nc || 1, nr = e.nr || 1;
    if(nc * nr > 400) return null;
    for(let rr = 0; rr < nr; rr++) for(let cc = 0; cc < nc; cc++){
      const M = _dwCInsM(e, B, cc, rr);
      for(const s of B.e){
        if(s.t === "AD" || s.inv) continue;
        let q;
        if(sx * sy < 0){
          // a mirrored block: its parts are mirrored first, then placed
          const m1 = typeof _dwKMirrorEnt === "function" ? _dwKMirrorEnt(s, [0, 0], [1, 0]) : null;
          q = m1 ? dwCadXform(m1, _dwCMul(M, [1, 0, 0, -1, 0, 0])) : null;
        } else q = dwCadXform(s, M);
        if(!q) continue;
        if(q.l === "0") q.l = e.l;
        if(q.c === 0) q.c = e.c != null ? e.c : null;
        if(q.c == null) delete q.c;
        out.push(q);
      }
    }
    (e.at || []).forEach(a => { if(a.inv || !String(a.s || "").trim()) return; const t = Object.assign({}, a, {t:"T", l:a.l || e.l}); delete t.tg; delete t.inv; if(e.c != null && t.c == null) t.c = e.c; out.push(t); });
    return out;
  }
  if(e.t === "DM" || e.t === "X" || e.t === "H"){
    if(e.t === "H" && e.sf) return null;
    const T = dwCadTess(e, base);
    T.P.forEach(g => {
      if(g.f === 2) return;
      const p = g.p, o = {l:g.l || e.l};
      if(g.c != null) o.c = g.c; else if(e.c != null) o.c = e.c;
      if(g.f === 1 && p.length === 6) out.push(Object.assign({t:"D", k:"SOLID", p:[p[0], p[1], p[2], p[3], p[4], p[5], p[4], p[5]]}, o));
      else if(p.length === 4) out.push(Object.assign({t:"L", p:p.slice()}, o));
      else out.push(Object.assign({t:"P", v:p.slice()}, o, g.z ? {z:1} : {}));
    });
    T.X.forEach(t => {
      const al = t.al === "c" ? 1 : t.al === "r" ? 2 : 0, va = t.va === "m" ? 2 : t.va === "t" ? 3 : 0;
      const o = {t:"T", l:t.l || e.l, x:t.x, y:t.y, h:t.h, r:t.r || 0, s:t.s};
      if(al || va){ o.al = al; o.va = va; o.ax = t.x; o.ay = t.y; }
      if(t.c != null) o.c = t.c; else if(e.c != null) o.c = e.c;
      out.push(o);
    });
    return out.length > 50000 ? null : out;
  }
  return null;
}
window.dwCadExplode = function(){
  const E = _dwE; if(!E || !dwCadReady()) return;
  const S = _dwOS(), ids = (E.cs || []).slice();
  if(!ids.length) return toast("Pick the blocks, dimensions or hatches to explode");
  const del = [], add = [];
  let skipped = 0;
  ids.forEach(id => {
    const e = _dwCCur(S.c, S.C, id); if(!e) return;
    const r = dwCadExplodeOne(e, S.C.base);
    if(!r){ skipped++; return; }
    del.push(id);
    r.forEach(q => { q.id = dwCadNewId(); add.push(q); });
  });
  if(!del.length) return toast(skipped ? "Nothing here can be exploded (an external block, one stretched unevenly, a solid fill, or plain lines)" : "Nothing to explode");
  dwEdBegin();
  dwCadEraseIds(del);
  add.forEach(q => S.c.add.push(q));
  _dwKCommit();
  E.cs = add.slice(0, 2000).map(q => q.id);
  dwEdRenderSel(); dwEdPanel(); dwEdModeHint();
  saveToast(`Exploded into ${add.length} object${add.length === 1 ? "" : "s"}${skipped ? ` · ${skipped} left as they were` : ""}`);
};

Object.assign(window, {dwHatchFamilies, dwHatchLines, dwHatchStrips, dwHatchInside, dwCadObjXform, dwCadExplodeOne, dwCadBlockNames, DW_HATCH_PAT});
