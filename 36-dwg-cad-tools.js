// Girêk — ELV Drawings (v300) · CAD tools: draw, trim, extend, offset, mirror, array, fillet
// ═══════════════════════════════════════════════════════════════════════════
//  CAD TOOLS
//  v299 made every object of an imported AutoCAD drawing editable as a whole
//  (move, copy, rotate, scale, erase, layers). This adds the commands that
//  change an object's shape, as AutoCAD names them:
//    Line     new lines, point by point, by tap or typed length and angle
//    Circle   a centre and a radius
//    Trim     tap the part of a line, arc, circle or polyline to cut away:
//             it stops at whatever crosses it (AutoCAD's quick trim)
//    Extend   tap near the end of a line, arc or polyline: it grows to the
//             next object it meets (v318: also a polyline that ends in an arc)
//    Offset   a parallel copy at a typed distance, on the side you tap
//    Mirror   a mirrored copy about a line you tap (or type the angle)
//    Array    copies in rows and columns, or around a centre
//    Fillet   two lines meet at a corner, or with an arc of a typed radius
//             (v318: also a polyline's end segment, an arc or a circle, and
//             a polyline's own corner — tap its two segments)
//  and precise snaps: end, middle, centre, quadrant, intersection,
//  perpendicular, insertion point and nearest, shown with AutoCAD's marks.
//  The edits go into the same short list in the drawing as v299's (d.cad),
//  so Undo, Save, the fold into the file and the DXF export all just work.
// ═══════════════════════════════════════════════════════════════════════════

const DW_KMODES = new Set(["cline", "ccirc", "ctrim", "cext", "coff", "cmir", "carr", "cfil", "ccha"]);
DW_KMODES.forEach(m => DW_CMODES.add(m));
const _DWK_NAME = {cline:"Line", ccirc:"Circle", ctrim:"Trim", cext:"Extend", coff:"Offset", cmir:"Mirror", carr:"Array", cfil:"Fillet", ccha:"Chamfer"};
const _DWK_EPS = 1e-9;

function _dwKS(){
  const E = _dwE;
  if(!E || !E.bg || !E.bg.cad) return null;
  return {E, V:E.bg, C:E.bg.cad, c:dwCadOf(E.d)};
}
function _dwKUnit(){ return _dwCUnit(); }
function _dwKVisible(V){
  const E = _dwE, hid = E.view.lay || {}, vis = new Map();
  V.cad.lays.forEach(l => vis.set(l.k, hid[l.n] !== false));
  return k => vis.get(k) !== false;
}
// Ids of the objects whose box comes near a box (grid lookup).
function _dwKIdsNear(V, x0, y0, x1, y1){
  const G = _dwCGrid(V), ids = new Set(G.big);
  const i0 = Math.floor((x0 - G.x0) / G.cell), i1 = Math.floor((x1 - G.x0) / G.cell);
  const j0 = Math.floor((y0 - G.y0) / G.cell), j1 = Math.floor((y1 - G.y0) / G.cell);
  if((i1 - i0 + 1) * (j1 - j0 + 1) > 40000){ V.cad.ents.forEach(e => ids.add(e.id)); return ids; }
  for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const a = G.map.get(i * 4096 + j); if(a) a.forEach(id => ids.add(id)); }
  return ids;
}
// Straight pieces of an object as drawn (curves in short chords), world coordinates.
// v347: cir, when asked for, gets the true circle [x, y, r] behind each chord (null
// for a straight piece). What was trimmed or extended to a curve stopped at the
// chord, up to 0.2 % of the radius from it (10 mm at 5 m); _dwKOnLine and
// _dwKOnCirc put the crossing on the curve itself.
function _dwKSegs(e, base, out, cir){
  const T = dwCadTess(e, base), n0 = out.length;
  for(const g of T.P){
    if(e.t === "H" && g.f !== 2 && g.f !== 1) continue;    // a hatch snaps to its outline, not its pattern
    const p = g.p, n = p.length;
    for(let i = 2; i < n; i += 2) out.push(p[i - 2], p[i - 1], p[i], p[i + 1]);
    if(g.z && n >= 6) out.push(p[n - 2], p[n - 1], p[0], p[1]);
  }
  if(cir){
    const m = (out.length - n0) / 4, L = [];
    if(e.t === "C" || e.t === "A") for(let i = 0; i < m; i++) L.push([e.x, e.y, e.r]);
    else if(e.t === "P" && e.b) for(let i = 0, ns = _dwKPN(e); i < ns; i++){
      const s = _dwKPSeg(e, i), c = s.b && Math.abs(s.b) >= 1e-9 ? [s.cx, s.cy, s.r] : null;
      for(let k = c ? Math.max(2, Math.ceil(Math.abs(s.th) / (Math.PI / 24))) : 1; k > 0; k--) L.push(c);
    }
    for(let i = 0; i < m; i++) cir.push(L.length === m ? L[i] : null);
  }
  return out;
}
// The crossing at t along a→b, moved from the chord onto its circle.
function _dwKOnLine(ax, ay, bx, by, t, c){
  if(!c) return t;
  let best = t, bd = 0.05 * c[2] / (Math.hypot(bx - ax, by - ay) || 1);
  _dwKCircSeg(c[0], c[1], c[2], ax, ay, bx, by).forEach(u => { if(Math.abs(u - t) < bd){ bd = Math.abs(u - t); best = u; } });
  return best;
}
// The same for a crossing [x, y] of the circle x, y, r with another circle's chord.
function _dwKOnCirc(x, y, r, p, c){
  if(!c) return p;
  let best = p, bd = 0.05 * Math.min(r, c[2]);
  _dwKCircCirc([x, y], r, [c[0], c[1]], c[2]).forEach(q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if(d < bd){ bd = d; best = q; } });
  return best;
}
function _dwKNew(t, props){
  const S = _dwKS();
  const e = Object.assign({t, id:dwCadNewId(), l:(S && S.c.cur && S.C.lays.some(l => l.k === S.c.cur)) ? S.c.cur : "0"}, props);
  return e;
}
function _dwKAdd(e){ const S = _dwKS(); S.c.add.push(e); return e.id; }
function _dwKPut(e){ const S = _dwKS(); _dwCPut(S.c, S.C, e); }
function _dwKCopyProps(src, e){ ["l", "c", "tc", "lt", "lw", "ls"].forEach(k => { if(src[k] != null) e[k] = src[k]; }); return e; }
function _dwKClone(o){ return JSON.parse(JSON.stringify(o)); }
function _dwKCommit(){ const S = _dwKS(); dwCadTouch(S.c); dwEdChanged(); dwEdPanel(); }

// ── Geometry ─────────────────────────────────────────────────────────────────
// Two segments a→b and c→d: [t on ab, u on cd], or null when parallel.
function _dwKSegX(ax, ay, bx, by, cx, cy, dx, dy){
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if(Math.abs(den) < 1e-12 * (Math.abs(rx) + Math.abs(ry) + 1e-30) * (Math.abs(sx) + Math.abs(sy) + 1e-30)) return null;
  const qx = cx - ax, qy = cy - ay;
  return [(qx * sy - qy * sx) / den, (qx * ry - qy * rx) / den];
}
// A circle and a segment c→d: the parameters u along cd where they meet.
function _dwKCircSeg(x, y, r, cx, cy, dx, dy){
  const fx = dx - cx, fy = dy - cy, gx = cx - x, gy = cy - y;
  const a = fx * fx + fy * fy, b = 2 * (gx * fx + gy * fy), c = gx * gx + gy * gy - r * r;
  if(a < 1e-24) return [];
  const disc = b * b - 4 * a * c;
  if(disc < 0) return [];
  const s = Math.sqrt(disc);
  return disc === 0 ? [-b / (2 * a)] : [(-b - s) / (2 * a), (-b + s) / (2 * a)];
}
function _dwKNorm(a){ a %= 360; return a < 0 ? a + 360 : a; }
function _dwKDeg(x, y){ return _dwKNorm(Math.atan2(y, x) * 180 / Math.PI); }
// A polyline's segment i: its ends and bulge; an arc segment also its circle.
function _dwKPSeg(e, i){
  const v = e.v, n = v.length / 2, j = (i + 1) % n;
  const s = {x0:v[2 * i], y0:v[2 * i + 1], x1:v[2 * j], y1:v[2 * j + 1], b:(e.b && e.b[i]) || 0};
  if(s.b){
    const th = 4 * Math.atan(s.b), dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy);
    if(L < 1e-12){ s.b = 0; return s; }
    const h = (L / 2) / Math.tan(th / 2);
    s.cx = (s.x0 + s.x1) / 2 - dy / L * h; s.cy = (s.y0 + s.y1) / 2 + dx / L * h;
    s.r = Math.abs(L / (2 * Math.sin(th / 2))); s.th = th; s.a0 = Math.atan2(s.y0 - s.cy, s.x0 - s.cx);
  }
  return s;
}
function _dwKPN(e){ const n = e.v.length / 2; return e.z ? n : n - 1; }
function _dwKSegAt(s, f){
  if(!s.b) return [s.x0 + (s.x1 - s.x0) * f, s.y0 + (s.y1 - s.y0) * f];
  const a = s.a0 + s.th * f; return [s.cx + s.r * Math.cos(a), s.cy + s.r * Math.sin(a)];
}
function _dwKPAt(e, t){
  const ns = _dwKPN(e);
  let i = Math.floor(t + 1e-12);
  if(!e.z && i >= ns) return [e.v[e.v.length - 2], e.v[e.v.length - 1]];
  const f = t - i; i = ((i % ns) + ns) % ns;
  return _dwKSegAt(_dwKPSeg(e, i), Math.max(0, f));
}
// The piece of a polyline from parameter a to b (b may pass the end of a closed one).
function _dwKPSub(e, a, b){
  const ns = _dwKPN(e), v = [], bl = [];
  let any = false;
  const p0 = _dwKPAt(e, a); v.push(p0[0], p0[1]);
  let t = a, guard = 0;
  while(t < b - 1e-9 && guard++ < 100000){
    const i = Math.floor(t + 1e-9), end = Math.min(b, i + 1), s = _dwKPSeg(e, ((i % ns) + ns) % ns);
    const f0 = Math.max(0, t - i), f1 = end - i;
    const bb = s.b ? Math.tan(s.th * (f1 - f0) / 4) : 0;
    if(bb) any = true;
    bl.push(bb);
    const q = _dwKSegAt(s, f1); v.push(q[0], q[1]);
    t = end;
  }
  bl.push(0);
  const o = {v};
  if(any) o.b = bl;
  return o;
}
// Where the tap falls along a polyline: [parameter, distance, segment].
function _dwKPProj(e, w){
  const ns = _dwKPN(e);
  let best = [0, Infinity, 0];
  for(let i = 0; i < ns; i++){
    const s = _dwKPSeg(e, i);
    let f, q;
    if(!s.b){
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy;
      f = L2 ? Math.max(0, Math.min(1, ((w[0] - s.x0) * dx + (w[1] - s.y0) * dy) / L2)) : 0;
    } else {
      let a = Math.atan2(w[1] - s.cy, w[0] - s.cx) - s.a0;
      if(s.th > 0){ while(a < 0) a += 2 * Math.PI; while(a > 2 * Math.PI) a -= 2 * Math.PI; }
      else { while(a > 0) a -= 2 * Math.PI; while(a < -2 * Math.PI) a += 2 * Math.PI; }
      f = a / s.th;
      if(f > 1) f = (f - 1) * Math.abs(s.th) < (2 * Math.PI - Math.abs(s.th)) / 2 ? 1 : 0;
      f = Math.max(0, Math.min(1, f));
    }
    q = _dwKSegAt(s, f);
    const d = Math.hypot(q[0] - w[0], q[1] - w[1]);
    if(d < best[1]) best = [i + f, d, i];
  }
  return best;
}
// v347: how far off a point may be: the drawing is kept with ten digits (1 mm on a
// site grid), so a slanted line that ends on another one missed it by less than
// that, was not seen as a cut, and Trim took away the whole line. As a share of a
// piece x0,y0→x1,y1, and never under the old 1e-9.
function _dwKFuzz(bb){ return Math.max(Math.abs(bb[0]), Math.abs(bb[1]), Math.abs(bb[2]), Math.abs(bb[3])) * 1e-9; }
function _dwKTol(fz, x0, y0, x1, y1){ return Math.max(1e-9, Math.min(0.01, fz / (Math.hypot(x1 - x0, y1 - y0) || 1))); }
// Where an object is crossed by the others near it, as parameters along it:
// a line 0…1, an arc 0…sweep (degrees from its start), a circle 0…360, a
// polyline 0…segments.
function _dwKCuts(S, e, self){
  const base = S.C.base, vis = _dwKVisible(S.V), T = dwCadTess(e, base), bb = T.bb;
  if(!bb) return [];
  const fz = _dwKFuzz(bb), pad = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 1e-6 + 1e-9 + fz;
  const ids = _dwKIdsNear(S.V, bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad);
  const segs = [], cir = [];
  for(const id of ids){
    if(id === self) continue;
    const o = S.C.byId.get(id);
    if(!o || !vis(o.l) || o.t === "T" || o.t === "M" || o.t === "AD" || o.t === "X" || o.t === "DM" || o.t === "H") continue;
    const ob = dwCadTess(o, base).bb;
    if(!ob || ob[2] < bb[0] - pad || ob[0] > bb[2] + pad || ob[3] < bb[1] - pad || ob[1] > bb[3] + pad) continue;
    _dwKSegs(o, base, segs, cir);
  }
  // a polyline also stops at itself where it crosses itself
  if(e.t === "P"){
    const ns = _dwKPN(e);
    for(let i = 0; i < ns; i++){ const s = _dwKPSeg(e, i); if(!s.b) segs.push(s.x0, s.y0, s.x1, s.y1, i); }
  }
  const out = [];
  const inU = (u, k) => { const m = _dwKTol(fz, segs[k], segs[k + 1], segs[k + 2], segs[k + 3]); return u >= -m && u <= 1 + m; };
  if(e.t === "L"){
    const p = e.p, me = _dwKTol(fz, p[0], p[1], p[2], p[3]);
    for(let k = 0; k + 3 < segs.length; k += 4){
      const r = _dwKSegX(p[0], p[1], p[2], p[3], segs[k], segs[k + 1], segs[k + 2], segs[k + 3]);
      if(r && inU(r[1], k) && r[0] > me && r[0] < 1 - me) out.push(Math.max(0, Math.min(1, _dwKOnLine(p[0], p[1], p[2], p[3], r[0], cir[k >> 2]))));
    }
  } else if(e.t === "C" || e.t === "A"){
    const sw = e.t === "A" ? _dwKNorm(e.a1 - e.a0) || 360 : 360, me = Math.max(1e-7, Math.min(1, fz / e.r * 60));
    for(let k = 0; k + 3 < segs.length; k += 4){
      for(const u of _dwKCircSeg(e.x, e.y, e.r, segs[k], segs[k + 1], segs[k + 2], segs[k + 3])){
        if(!inU(u, k)) continue;
        const [x, y] = _dwKOnCirc(e.x, e.y, e.r, [segs[k] + (segs[k + 2] - segs[k]) * u, segs[k + 1] + (segs[k + 3] - segs[k + 1]) * u], cir[k >> 2]);
        const a = e.t === "A" ? _dwKNorm(_dwKDeg(x - e.x, y - e.y) - e.a0) : _dwKDeg(x - e.x, y - e.y);
        if(e.t === "C" || (a > me && a < sw - me)) out.push(a);
      }
    }
  } else if(e.t === "P"){
    const ns = _dwKPN(e), own = [];
    // the polyline's own straight segments were appended with their index: 5 numbers each
    const others = [];
    let k = 0;
    const ownStart = segs.length - (() => { let c = 0; for(let i = 0; i < ns; i++) if(!_dwKPSeg(e, i).b) c++; return c * 5; })();
    for(k = 0; k + 3 < ownStart; k += 4) others.push(segs[k], segs[k + 1], segs[k + 2], segs[k + 3]);
    for(k = ownStart; k + 4 < segs.length + 1 && k < segs.length; k += 5) own.push(segs.slice(k, k + 5));
    for(let i = 0; i < ns; i++){
      const s = _dwKPSeg(e, i);
      const me = _dwKTol(fz, s.x0, s.y0, s.x1, s.y1);
      const test = (cx, cy, dx, dy, cc) => {
        const mc = _dwKTol(fz, cx, cy, dx, dy);
        if(!s.b){
          const r = _dwKSegX(s.x0, s.y0, s.x1, s.y1, cx, cy, dx, dy);
          if(r && r[1] >= -mc && r[1] <= 1 + mc && r[0] > -me && r[0] < 1 + me) out.push(i + Math.min(1, Math.max(0, _dwKOnLine(s.x0, s.y0, s.x1, s.y1, r[0], cc))));
        } else {
          for(const u of _dwKCircSeg(s.cx, s.cy, s.r, cx, cy, dx, dy)){
            if(u < -mc || u > 1 + mc) continue;
            const [x, y] = _dwKOnCirc(s.cx, s.cy, s.r, [cx + (dx - cx) * u, cy + (dy - cy) * u], cc);
            let a = Math.atan2(y - s.cy, x - s.cx) - s.a0;
            if(s.th > 0){ while(a < 0) a += 2 * Math.PI; } else { while(a > 0) a -= 2 * Math.PI; }
            const f = a / s.th;
            if(f > -me && f < 1 + me) out.push(i + Math.min(1, Math.max(0, f)));
          }
        }
      };
      for(let q = 0; q + 3 < others.length; q += 4) test(others[q], others[q + 1], others[q + 2], others[q + 3], cir[q >> 2]);
      for(const o of own){ if(Math.abs(o[4] - i) <= 1 || (e.z && Math.abs(o[4] - i) === ns - 1)) continue; test(o[0], o[1], o[2], o[3]); }
    }
    // a vertex is not a cut by itself; the ends of an open polyline are not cuts
    const m0 = _dwKTol(fz, e.v[0], e.v[1], e.v[2], e.v[3]), m1 = _dwKTol(fz, ...e.v.slice(-4));
    for(let q = out.length - 1; q >= 0; q--) if(!e.z && (out[q] < Math.max(1e-7, m0) || out[q] > ns - Math.max(1e-7, m1))) out.splice(q, 1);
  }
  out.sort((a, b) => a - b);
  const uniq = [];
  const gap = e.t === "P" ? 1e-7 : e.t === "L" ? _dwKTol(fz, ...e.p) : Math.max(1e-7, Math.min(1, fz / e.r * 60));
  out.forEach(t => { if(!uniq.length || t - uniq[uniq.length - 1] > gap) uniq.push(t); });
  return uniq;
}

// ── Precise snaps ────────────────────────────────────────────────────────────
// Each candidate: [x, y, kind]. End, Mid, Cen, Qua, Int, Per, Ins, Nea.
function dwCadSnapP(w, px, from){
  const S = _dwKS(); if(!S) return null;
  const tol = (px || 14) / S.E.s, base = S.C.base, vis = _dwKVisible(S.V);
  const ids = _dwKIdsNear(S.V, w[0] - tol, w[1] - tol, w[0] + tol, w[1] + tol);
  const cands = [], near = [];
  const add = (x, y, k) => { const d = Math.hypot(x - w[0], y - w[1]); if(d <= tol) cands.push([x, y, k, d]); };
  let n = 0;
  for(const id of ids){
    const e = S.C.byId.get(id);
    if(!e || !vis(e.l)) continue;
    const T = dwCadTess(e, base), bb = T.bb;
    if(!bb || w[0] < bb[0] - tol || w[0] > bb[2] + tol || w[1] < bb[1] - tol || w[1] > bb[3] + tol) continue;
    if(++n > 400) break;
    switch(e.t){
      case "L": add(e.p[0], e.p[1], "End"); add(e.p[2], e.p[3], "End"); add((e.p[0] + e.p[2]) / 2, (e.p[1] + e.p[3]) / 2, "Mid"); break;
      case "P": {
        for(let i = 0; i + 1 < e.v.length; i += 2) add(e.v[i], e.v[i + 1], "End");
        const ns = _dwKPN(e);
        for(let i = 0; i < ns; i++){ const s = _dwKPSeg(e, i), m = _dwKSegAt(s, 0.5); add(m[0], m[1], "Mid"); if(s.b) add(s.cx, s.cy, "Cen"); }
        break;
      }
      case "C": add(e.x, e.y, "Cen"); [0, 90, 180, 270].forEach(a => add(e.x + e.r * Math.cos(a * Math.PI / 180), e.y + e.r * Math.sin(a * Math.PI / 180), "Qua")); break;
      case "A": {
        const sw = _dwKNorm(e.a1 - e.a0) || 360, P = a => [e.x + e.r * Math.cos(a * Math.PI / 180), e.y + e.r * Math.sin(a * Math.PI / 180)];
        const s0 = P(e.a0), s1 = P(e.a1), m = P(e.a0 + sw / 2);
        add(s0[0], s0[1], "End"); add(s1[0], s1[1], "End"); add(m[0], m[1], "Mid"); add(e.x, e.y, "Cen");
        break;
      }
      case "E": add(e.x, e.y, "Cen"); break;
      case "I": case "T": case "M": case "AD": add(e.x, e.y, "Ins"); break;
      case "O": add(e.x, e.y, "End"); break;
    }
    if(e.t === "DM") ["p13", "p14", "p10", "p15"].forEach(k => { if(e[k]) add(e[k][0], e[k][1], "End"); });
    if(e.t === "H") (e.lp || []).forEach(lp => { for(let i = 0; i + 1 < lp.length && i < 6000; i += 2) add(lp[i], lp[i + 1], "End"); });
    if(e.t === "I" || e.t === "X" || e.t === "S" || e.t === "R" || e.t === "D"){
      let m = 0;
      for(const g of T.P){ for(let i = 0; i + 1 < g.p.length && m < 3000; i += 2, m++) add(g.p[i], g.p[i + 1], "End"); }
    }
    // the pieces close to the pointer: for crossings, perpendiculars and nearest
    const sg = [], cc = [];
    _dwKSegs(e, base, sg, cc);
    for(let k = 0; k + 3 < sg.length; k += 4){
      const d = _dwSegDist(w[0], w[1], sg[k], sg[k + 1], sg[k + 2], sg[k + 3]);
      if(d <= tol && near.length < 800) near.push([sg[k], sg[k + 1], sg[k + 2], sg[k + 3], d, id, cc[k >> 2]]);
    }
  }
  for(let i = 0; i < near.length; i++) for(let j = i + 1; j < near.length; j++){
    const a = near[i], b = near[j];
    const r = _dwKSegX(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3]);
    if(!r || r[0] < -1e-9 || r[0] > 1 + 1e-9 || r[1] < -1e-9 || r[1] > 1 + 1e-9) continue;
    let x = a[0] + (a[2] - a[0]) * r[0], y = a[1] + (a[3] - a[1]) * r[0];
    // two chords of one curve meet at their shared point: that is not a crossing
    if(a[5] === b[5] && ((Math.hypot(x - a[0], y - a[1]) < 1e-9 || Math.hypot(x - a[2], y - a[3]) < 1e-9))) continue;
    if(a[6] && b[6]) [x, y] = _dwKOnCirc(a[6][0], a[6][1], a[6][2], [x, y], b[6]);      // v347: on the curves, not on their chords
    else if(a[6] || b[6]){ const s = a[6] ? b : a, t = a[6] ? r[1] : r[0], u = _dwKOnLine(s[0], s[1], s[2], s[3], t, a[6] || b[6]); x = s[0] + (s[2] - s[0]) * u; y = s[1] + (s[3] - s[1]) * u; }
    add(x, y, "Int");
  }
  if(cands.length){
    const rank = {End:0, Int:0, Cen:1, Mid:1, Qua:1, Ins:1};
    cands.sort((a, b) => (a[3] - b[3]) || (rank[a[2]] - rank[b[2]]));
    // an end or crossing a hair further away wins over a middle point on top of it
    const c0 = cands[0];
    const strong = cands.find(c => rank[c[2]] === 0 && c[3] <= c0[3] + tol * 0.25);
    const c = strong || c0;
    return {p:[c[0], c[1]], k:c[2]};
  }
  // v347: square to, or nearest on, a curve: on its circle
  const onC = (c, q) => { const dx = q[0] - c[0], dy = q[1] - c[1], L = Math.hypot(dx, dy); return L > 1e-12 ? [c[0] + dx / L * c[2], c[1] + dy / L * c[2]] : q; };
  if(from && near.length){
    for(const s of near){
      if(s[6]){
        const c = s[6], p1 = onC(c, from), p = [p1, [2 * c[0] - p1[0], 2 * c[1] - p1[1]]].find(q => Math.hypot(q[0] - w[0], q[1] - w[1]) <= tol && _dwSegDist(q[0], q[1], s[0], s[1], s[2], s[3]) <= c[2] * 0.003);
        if(p) return {p, k:"Per"};
        continue;
      }
      const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy; if(!L2) continue;
      const t = ((from[0] - s[0]) * dx + (from[1] - s[1]) * dy) / L2;
      if(t < 0 || t > 1) continue;
      const x = s[0] + dx * t, y = s[1] + dy * t;
      if(Math.hypot(x - w[0], y - w[1]) <= tol) return {p:[x, y], k:"Per"};
    }
  }
  if(near.length){
    near.sort((a, b) => a[4] - b[4]);
    const s = near[0], dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((w[0] - s[0]) * dx + (w[1] - s[1]) * dy) / L2)) : 0;
    return {p:s[6] ? onC(s[6], [s[0] + dx * t, s[1] + dy * t]) : [s[0] + dx * t, s[1] + dy * t], k:"Nea"};
  }
  return null;
}
// Ortho: from a base point, straight across or straight up.
function _dwKOrtho(base, p){
  const dx = p[0] - base[0], dy = p[1] - base[1];
  return Math.abs(dx) >= Math.abs(dy) ? [p[0], base[1]] : [base[0], p[1]];
}
// The point a tap means in a tool: snapped, then held square if Ortho is on.
function _dwKPoint(w, from, lock){
  const E = _dwE;
  const s = dwCadSnapP(w, 14, from) || (typeof dwASnap === "function" ? (() => { try{ const r = dwASnap(w, {px:14, bg:false}); return r ? {p:r.p, k:r.k ? "End" : ""} : null; }catch(e){ return null; } })() : null);
  if(s && s.k && s.k !== "Nea") return {p:s.p, k:s.k};
  // v319: the Line tool follows the drawing's angle lock (0°/90° by default)
  if(from && lock && typeof dwAngStep === "function" && dwAngStep() > 0) return {p:dwAngSnap(from, w), k:""};
  if(from && E.kortho) return {p:_dwKOrtho(from, w), k:""};
  return s || {p:w, k:""};
}
// Snap marks, the size of a fingertip whatever the zoom.
function _dwKMarkSVG(p, k, o){
  const E = _dwE, px = 1 / E.s, r = 7 * px, x = p[0] - o[0], y = p[1] - o[1], N = _dwN;
  const st = `fill="none" stroke="#2E7D32" stroke-width="2" vector-effect="non-scaling-stroke"`;
  let m;
  switch(k){
    case "End": m = `<rect x="${N(x - r)}" y="${N(y - r)}" width="${N(2 * r)}" height="${N(2 * r)}" ${st}/>`; break;
    case "Mid": m = `<path d="M${N(x - r)} ${N(y - r * 0.8)}L${N(x + r)} ${N(y - r * 0.8)}L${N(x)} ${N(y + r)}Z" ${st}/>`; break;
    case "Cen": m = `<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" ${st}/>`; break;
    case "Qua": m = `<path d="M${N(x)} ${N(y - r)}L${N(x + r)} ${N(y)}L${N(x)} ${N(y + r)}L${N(x - r)} ${N(y)}Z" ${st}/>`; break;
    case "Int": m = `<path d="M${N(x - r)} ${N(y - r)}L${N(x + r)} ${N(y + r)}M${N(x - r)} ${N(y + r)}L${N(x + r)} ${N(y - r)}" ${st}/>`; break;
    case "Per": m = `<path d="M${N(x - r)} ${N(y + r)}L${N(x - r)} ${N(y - r)}L${N(x + r)} ${N(y - r)}M${N(x - r)} ${N(y)}L${N(x)} ${N(y)}L${N(x)} ${N(y - r)}" ${st}/>`; break;
    case "Ins": m = `<path d="M${N(x - r)} ${N(y - r)}h${N(r)}v${N(r)}h${N(r)}v${N(r)}h${N(-r)}v${N(-r)}h${N(-r)}Z" ${st}/>`; break;
    case "Nea": m = `<path d="M${N(x - r)} ${N(y - r)}L${N(x + r)} ${N(y - r)}L${N(x - r)} ${N(y + r)}L${N(x + r)} ${N(y + r)}Z" ${st}/>`; break;
    default: return "";
  }
  const lb = {End:"End", Mid:"Middle", Cen:"Centre", Qua:"Quadrant", Int:"Crossing", Per:"Perpendicular", Ins:"Insertion", Nea:"Nearest"}[k];
  return m + _dwTextSVG(lb, x + r * 1.4, y - r * 1.4, 11 * px, 0, "l", "t", "#2E7D32", true, true);
}

// ── The tools ────────────────────────────────────────────────────────────────
function dwCadKOnMode(m){
  const E = _dwE; if(!E) return;
  if(!DW_KMODES.has(m)){ E.kt = null; return; }
  E.ct = null;
  E.kt = {k:m, stage:{cline:"p", ccirc:"c", ctrim:"obj", cext:"obj", coff:"obj", cmir:(E.cs || []).length ? "a" : "pick", carr:(E.cs || []).length ? "kind" : "pick", cfil:"one", ccha:"one"}[m], pts:[]};
  if(m === "carr" && (E.cs || []).length) setTimeout(dwCadArrayOpen, 0);
}
function dwCadKWantsHover(){ const E = _dwE; return !!(E && E.tb === "cad" && E.kt && DW_KMODES.has(E.mode)); }
function dwCadKHover(w){
  const E = _dwE, kt = E.kt; if(!kt) return;
  const from = kt.k === "cline" && kt.pts.length ? kt.pts[kt.pts.length - 1] : kt.k === "ccirc" && kt.c ? kt.c : kt.k === "cmir" && kt.a ? kt.a : null;
  const pickish = kt.k === "ctrim" || kt.k === "cext" || (kt.k === "coff" && kt.stage === "obj") || kt.k === "cfil" || kt.k === "ccha" || kt.stage === "pick";
  if(pickish){ kt.hover = w; kt.snap = null; kt.hid = dwCadHit(w, 12); }
  else { const s = _dwKPoint(w, from, kt.k === "cline"); kt.hover = s.p; kt.snap = s.k; }
  dwEdRenderTmp();
}
function _dwKPickTap(g){
  const E = _dwE, id = dwCadHit(g.w, g.mouse ? 10 : 14);
  if(!id) return;
  if((E.cs || []).includes(id)) E.cs = E.cs.filter(x => x !== id); else E.cs = (E.cs || []).concat([id]);
  dwEdRenderSel(); dwEdPanel(); dwEdModeHint(); dwEdTools();
}
function dwCadKTap(g, dbl){
  const E = _dwE, kt = E.kt;
  if(!kt || !DW_KMODES.has(E.mode)) return false;
  const S = _dwKS(); if(!S) return true;
  const w = g.w;
  switch(kt.k){
    case "cline": {
      const from = kt.pts.length ? kt.pts[kt.pts.length - 1] : null;
      const p = _dwKPoint(w, from, true).p;
      if(dbl && kt.pts.length){ _dwKLineEnd(); return true; }
      _dwKLineTo(p);
      return true;
    }
    case "ccirc": {
      if(!kt.c){ kt.c = _dwKPoint(w).p; dwEdRenderTmp(); dwEdModeHint(); return true; }
      const p = _dwKPoint(w, kt.c).p, r = Math.hypot(p[0] - kt.c[0], p[1] - kt.c[1]);
      if(r > 1e-9) _dwKCircle(kt.c, r);
      return true;
    }
    case "ctrim": { const id = dwCadHit(w, g.mouse ? 10 : 16); if(!id) return toast("Tap the part to cut away"), true; _dwKTrim(id, w); return true; }
    case "cext": { const id = dwCadHit(w, g.mouse ? 10 : 16); if(!id) return toast("Tap near the end to lengthen"), true; _dwKExtend(id, w); return true; }
    case "coff": {
      if(kt.stage === "obj"){
        const id = dwCadHit(w, g.mouse ? 10 : 16);
        if(!id) return toast("Tap the line, arc, circle or polyline to offset"), true;
        const e = S.C.byId.get(id);
        if(!/^[LPCA]$/.test(e.t)) return toast("Offset works on lines, polylines, arcs and circles"), true;
        if(!(E.koff > 0)) return toast("Type the distance first"), true;
        kt.id = id; kt.stage = "side"; E.cs = [id]; dwEdRenderSel(); dwEdModeHint();
        return true;
      }
      _dwKOffset(kt.id, w, E.koff);
      kt.stage = "obj"; kt.id = null; E.cs = []; dwEdRenderSel(); dwEdModeHint();
      return true;
    }
    case "cmir": {
      if(kt.stage === "pick"){ _dwKPickTap(g); return true; }
      const p = _dwKPoint(w, kt.a).p;
      if(kt.stage === "a"){ kt.a = p; kt.stage = "b"; dwEdRenderTmp(); dwEdModeHint(); return true; }
      if(Math.hypot(p[0] - kt.a[0], p[1] - kt.a[1]) < 1e-9) return true;
      _dwKMirror(kt.a, p);
      return true;
    }
    case "carr": {
      if(kt.stage === "pick"){ _dwKPickTap(g); return true; }
      if(kt.stage === "centre"){ kt.cen = _dwKPoint(w).p; _dwKArrayPolar(); return true; }
      return true;
    }
    case "cfil": {
      const id = dwCadHit(w, g.mouse ? 10 : 16);
      if(!id) return toast("Tap a line"), true;
      const e = S.C.byId.get(id);
      if(!/^(L|P|A|C)$/.test(e.t)) return toast("Fillet works on lines, polylines, arcs and circles"), true;     // v318
      if(kt.stage === "one"){ kt.a = {id, w}; kt.stage = "two"; E.cs = [id]; dwEdRenderSel(); dwEdModeHint(); return true; }
      if(id === kt.a.id){
        if(e.t !== "P") return toast("Tap the other object"), true;
        _dwKFilCorner(id, kt.a.w, w, E.kfr || 0);                     // two segments of one polyline: round that corner
      } else if(e.t === "L" && S.C.byId.get(kt.a.id).t === "L") _dwKFillet(kt.a, {id, w}, E.kfr || 0);
      else _dwKFilletAny(kt.a, {id, w}, E.kfr || 0);
      kt.stage = "one"; kt.a = null; E.cs = []; dwEdRenderSel(); dwEdModeHint();
      return true;
    }
    case "ccha": {      // v323: Chamfer, two lines, or two segments of one polyline
      const id = dwCadHit(w, g.mouse ? 10 : 16);
      if(!id) return toast("Tap a line"), true;
      const e = S.C.byId.get(id);
      if(!/^(L|P)$/.test(e.t)) return toast("Chamfer works on lines and polyline corners"), true;
      if(kt.stage === "one"){ kt.a = {id, w}; kt.stage = "two"; E.cs = [id]; dwEdRenderSel(); dwEdModeHint(); return true; }
      if(id === kt.a.id){
        if(e.t !== "P") return toast("Tap the other line"), true;
        _dwKChaCorner(id, kt.a.w, w, E.kch1 || 0, E.kch2);
      } else if(e.t === "L" && S.C.byId.get(kt.a.id).t === "L") _dwKChamfer(kt.a, {id, w}, E.kch1 || 0, E.kch2);
      else toast("Chamfer joins two lines, or two segments of the same polyline");
      kt.stage = "one"; kt.a = null; E.cs = []; dwEdRenderSel(); dwEdModeHint();
      return true;
    }
  }
  return true;
}
window.dwCadKNext = function(){
  const E = _dwE, kt = E && E.kt; if(!kt) return;
  if(!(E.cs || []).length) return toast("Pick at least one object first");
  if(kt.k === "cmir"){ kt.stage = "a"; dwEdModeHint(); }
  if(kt.k === "carr"){ kt.stage = "kind"; dwCadArrayOpen(); }
};

// Line: each tap adds a line from the last point, as AutoCAD's LINE does.
function _dwKLineTo(p){
  const E = _dwE, kt = E.kt;
  if(kt.pts.length){
    const q = kt.pts[kt.pts.length - 1];
    if(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9) return;
    dwEdBegin();
    _dwKAdd(_dwKNew("L", {p:[q[0], q[1], p[0], p[1]]}));
    _dwKCommit();
  }
  kt.pts.push(p); kt.hover = null;
  dwEdRenderTmp(); dwEdModeHint();
}
function _dwKLineEnd(){ const E = _dwE; if(E.kt){ E.kt.pts = []; E.kt.hover = null; } dwEdRenderTmp(); dwEdModeHint(); }
window.dwCadKClose = function(){
  const E = _dwE, kt = E && E.kt; if(!kt || kt.pts.length < 3) return;
  _dwKLineTo(kt.pts[0]); _dwKLineEnd();
};
window.dwCadKUndoPt = function(){
  const E = _dwE, kt = E && E.kt; if(!kt || !kt.pts.length) return;
  if(kt.pts.length >= 2) dwUndo();
  kt.pts.pop(); dwEdRenderTmp(); dwEdModeHint();
};
function _dwKCircle(c, r){
  const E = _dwE;
  dwEdBegin(); _dwKAdd(_dwKNew("C", {x:c[0], y:c[1], r})); _dwKCommit();
  E.kt.c = null; dwEdRenderTmp(); dwEdModeHint();
}

// Trim: the part under the tap, between the crossings either side of it, goes.
function _dwKTrim(id, w){
  const S = _dwKS(), E = S.E, e = _dwCCur(S.c, S.C, id);
  if(!/^[LPCA]$/.test(e.t)) return toast("Trim works on lines, polylines, arcs and circles");
  const cuts = _dwKCuts(S, e, id);
  const side = (ts, t) => { let lo = null, hi = null; for(const x of ts){ if(x < t - 1e-9) lo = x; else if(x > t + 1e-9 && hi === null) hi = x; } return [lo, hi]; };
  dwEdBegin();
  let msg = "";
  if(e.t === "L"){
    const p = e.p, dx = p[2] - p[0], dy = p[3] - p[1], L2 = dx * dx + dy * dy;
    const t = L2 ? ((w[0] - p[0]) * dx + (w[1] - p[1]) * dy) / L2 : 0, [lo, hi] = side(cuts, t);
    const at = u => [p[0] + dx * u, p[1] + dy * u];
    if(lo === null && hi === null){ dwCadEraseIds([id]); msg = "Nothing crosses it — erased"; }
    else if(hi === null){ const n = _dwKClone(e), q = at(lo); n.p = [p[0], p[1], q[0], q[1]]; _dwKPut(n); }
    else if(lo === null){ const n = _dwKClone(e), q = at(hi); n.p = [q[0], q[1], p[2], p[3]]; _dwKPut(n); }
    else { const n = _dwKClone(e), a = at(lo), b = at(hi); n.p = [p[0], p[1], a[0], a[1]]; _dwKPut(n); const m = _dwKClone(e); m.id = dwCadNewId(); m.p = [b[0], b[1], p[2], p[3]]; _dwKAdd(m); }
  } else if(e.t === "A"){
    const t = _dwKNorm(_dwKDeg(w[0] - e.x, w[1] - e.y) - e.a0), [lo, hi] = side(cuts, t);
    if(lo === null && hi === null){ dwCadEraseIds([id]); msg = "Nothing crosses it — erased"; }
    else if(hi === null){ const n = _dwKClone(e); n.a1 = _dwKNorm(e.a0 + lo); _dwKPut(n); }
    else if(lo === null){ const n = _dwKClone(e); n.a0 = _dwKNorm(e.a0 + hi); _dwKPut(n); }
    else { const n = _dwKClone(e); n.a1 = _dwKNorm(e.a0 + lo); _dwKPut(n); const m = _dwKClone(e); m.id = dwCadNewId(); m.a0 = _dwKNorm(e.a0 + hi); _dwKAdd(m); }
  } else if(e.t === "C"){
    if(cuts.length < 2){ E.undo.pop(); return toast("A circle is trimmed between two crossings"); }
    const t = _dwKDeg(w[0] - e.x, w[1] - e.y);
    let lo = null, hi = null;
    for(const x of cuts){ if(x < t) lo = x; else if(hi === null) hi = x; }
    if(lo === null) lo = cuts[cuts.length - 1];
    if(hi === null) hi = cuts[0];
    const n = _dwKClone(e); n.t = "A"; n.a0 = hi; n.a1 = lo; _dwKPut(n);
  } else if(e.t === "P"){
    const ns = _dwKPN(e), t = _dwKPProj(e, w)[0];
    if(!e.z){
      const [lo, hi] = side(cuts, t);
      if(lo === null && hi === null){ dwCadEraseIds([id]); msg = "Nothing crosses it — erased"; }
      else {
        const parts = [];
        if(lo !== null) parts.push(_dwKPSub(e, 0, lo));
        if(hi !== null) parts.push(_dwKPSub(e, hi, ns));
        parts.forEach((q, i) => { const n = _dwKClone(e); delete n.b; delete n.z; n.v = q.v; if(q.b) n.b = q.b; if(i) n.id = dwCadNewId(); if(i) _dwKAdd(n); else _dwKPut(n); });
      }
    } else {
      if(cuts.length < 2){ E.undo.pop(); return toast("A closed polyline is trimmed between two crossings"); }
      let lo = null, hi = null;
      for(const x of cuts){ if(x < t) lo = x; else if(hi === null && x > t) hi = x; }
      if(lo === null) lo = cuts[cuts.length - 1] - ns;
      if(hi === null) hi = cuts[0] + ns;
      const q = _dwKPSub(e, hi, lo + ns), n = _dwKClone(e);
      delete n.b; delete n.z; n.v = q.v; if(q.b) n.b = q.b;
      _dwKPut(n);
    }
  }
  _dwKCommit();
  if(msg) dwEdHint(`<span>${_dwEsc(msg)}</span>`, 2500);
}
// Extend: the end nearer the tap grows to the next object in its way.
function _dwKExtend(id, w){
  const S = _dwKS(), E = S.E, e = _dwCCur(S.c, S.C, id), base = S.C.base, vis = _dwKVisible(S.V);
  let ray = null;            // {x, y, dx, dy, apply(t)}
  if(e.t === "L" || (e.t === "P" && !e.z)){
    let ax, ay, bx, by, setEnd;
    if(e.t === "L"){
      const p = e.p, atB = Math.hypot(w[0] - p[2], w[1] - p[3]) < Math.hypot(w[0] - p[0], w[1] - p[1]);
      ax = atB ? p[0] : p[2]; ay = atB ? p[1] : p[3]; bx = atB ? p[2] : p[0]; by = atB ? p[3] : p[1];
      setEnd = (x, y) => { const n = _dwKClone(e); if(atB){ n.p[2] = x; n.p[3] = y; } else { n.p[0] = x; n.p[1] = y; } return n; };
    } else {
      const v = e.v, n = v.length / 2, atEnd = _dwKPProj(e, w)[0] > _dwKPN(e) / 2;
      const i = atEnd ? n - 2 : 0, s = _dwKPSeg(e, i);
      if(s.b) return _dwKExtendPArc(S, e, id, atEnd);     // v318
      ax = atEnd ? s.x0 : s.x1; ay = atEnd ? s.y0 : s.y1; bx = atEnd ? s.x1 : s.x0; by = atEnd ? s.y1 : s.y0;
      setEnd = (x, y) => { const m = _dwKClone(e); if(atEnd){ m.v[2 * n - 2] = x; m.v[2 * n - 1] = y; } else { m.v[0] = x; m.v[1] = y; } return m; };
    }
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if(L < 1e-12) return;
    // look along the line, far enough to cross the whole drawing
    const ext = S.V.ext || base.ext || {minX:-1e6, minY:-1e6, maxX:1e6, maxY:1e6};
    const far = Math.hypot(ext.maxX - ext.minX, ext.maxY - ext.minY) * 2 + L;
    const fx = bx + dx / L * far, fy = by + dy / L * far;
    const ids = _dwKIdsNear(S.V, Math.min(bx, fx), Math.min(by, fy), Math.max(bx, fx), Math.max(by, fy));
    const fz = _dwKFuzz([ax, ay, bx, by]), min = Math.max(1e-7 * L, fz);      // v347
    let best = Infinity;
    for(const oid of ids){
      if(oid === id) continue;
      const o = S.C.byId.get(oid);
      if(!o || !vis(o.l) || o.t === "T" || o.t === "M" || o.t === "AD" || o.t === "X" || o.t === "DM" || o.t === "H") continue;
      const cc = [], sg = _dwKSegs(o, base, [], cc);
      for(let k = 0; k + 3 < sg.length; k += 4){
        const r = _dwKSegX(bx, by, fx, fy, sg[k], sg[k + 1], sg[k + 2], sg[k + 3]);
        if(!r || !(r[0] * far > min)) continue;
        const mc = _dwKTol(fz, sg[k], sg[k + 1], sg[k + 2], sg[k + 3]);
        if(r[1] < -mc || r[1] > 1 + mc) continue;
        const t = _dwKOnLine(bx, by, fx, fy, r[0], cc[k >> 2]);      // v347
        if(t * far > min && t < best) best = t;
      }
    }
    if(!isFinite(best)) return toast("Nothing in that direction to extend to");
    dwEdBegin();
    _dwKPut(setEnd(bx + (fx - bx) * best, by + (fy - by) * best));
    _dwKCommit();
    return;
  }
  if(e.t === "A"){
    const sw = _dwKNorm(e.a1 - e.a0), ta = _dwKNorm(_dwKDeg(w[0] - e.x, w[1] - e.y) - e.a0), atEnd = ta > sw / 2 && ta < sw + (360 - sw) / 2;
    const ids = _dwKIdsNear(S.V, e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r);
    let best = Infinity;
    for(const oid of ids){
      if(oid === id) continue;
      const o = S.C.byId.get(oid);
      if(!o || !vis(o.l) || o.t === "T" || o.t === "M" || o.t === "AD" || o.t === "X" || o.t === "DM" || o.t === "H") continue;
      const cc = [], sg = _dwKSegs(o, base, [], cc);
      for(let k = 0; k + 3 < sg.length; k += 4){
        for(const u of _dwKCircSeg(e.x, e.y, e.r, sg[k], sg[k + 1], sg[k + 2], sg[k + 3])){
          if(u < -1e-9 || u > 1 + 1e-9) continue;
          const q = _dwKOnCirc(e.x, e.y, e.r, [sg[k] + (sg[k + 2] - sg[k]) * u, sg[k + 1] + (sg[k + 3] - sg[k + 1]) * u], cc[k >> 2]);
          const a = _dwKDeg(q[0] - e.x, q[1] - e.y);
          const gap = atEnd ? _dwKNorm(a - e.a1) : _dwKNorm(e.a0 - a);
          if(gap > 1e-7 && gap < 360 - sw - 1e-7 && gap < best) best = gap;
        }
      }
    }
    if(!isFinite(best)) return toast("Nothing in that direction to extend to");
    dwEdBegin();
    const n = _dwKClone(e);
    if(atEnd) n.a1 = _dwKNorm(e.a1 + best); else n.a0 = _dwKNorm(e.a0 - best);
    _dwKPut(n); _dwKCommit();
    return;
  }
  toast("Extend works on lines, open polylines and arcs");
}
// Offset: a parallel copy, on the side of the tap.
function _dwKOffset(id, w, d){
  const S = _dwKS(), e = _dwCCur(S.c, S.C, id);
  let n = null;
  if(e.t === "L"){
    const p = e.p, dx = p[2] - p[0], dy = p[3] - p[1], L = Math.hypot(dx, dy); if(L < 1e-12) return;
    const sg = Math.sign(dx * (w[1] - p[1]) - dy * (w[0] - p[0])) || 1, nx = -dy / L * d * sg, ny = dx / L * d * sg;
    n = _dwKClone(e); n.p = [p[0] + nx, p[1] + ny, p[2] + nx, p[3] + ny];
  } else if(e.t === "C" || e.t === "A"){
    const inside = Math.hypot(w[0] - e.x, w[1] - e.y) < e.r, r = e.r + (inside ? -d : d);
    if(r <= 1e-9) return toast("The distance is larger than the radius");
    n = _dwKClone(e); n.r = r;
  } else if(e.t === "P"){
    const pr = _dwKPProj(e, w), s = _dwKPSeg(e, pr[2]);
    let left;
    if(!s.b) left = (s.x1 - s.x0) * (w[1] - s.y0) - (s.y1 - s.y0) * (w[0] - s.x0) > 0;
    else { const inside = Math.hypot(w[0] - s.cx, w[1] - s.cy) < s.r; left = s.th > 0 ? inside : !inside; }
    const q = _dwKOffsetP(e, left ? d : -d);
    if(!q) return toast("The distance is too large for the arcs in this polyline");
    // v342: more than half of a closed shape's width turned it inside out: a wrong, smaller shape was drawn
    if(e.z && !q.b && _dwInPoly(w[0], w[1], e.v)){
      const m = e.v.length, far = (x, y) => { for(let i = 0; i < m; i += 2){ const j = (i + 2) % m; if(_dwSegDist(x, y, e.v[i], e.v[i + 1], e.v[j], e.v[j + 1]) < d * 0.999) return false; } return true; };
      let fit = false; for(let i = 0; i < q.v.length && !fit; i += 2) fit = _dwInPoly(q.v[i], q.v[i + 1], e.v) && far(q.v[i], q.v[i + 1]);
      if(!fit) return toast("The distance is too large for this shape");
    }
    n = _dwKClone(e); n.v = q.v; if(q.b) n.b = q.b; else delete n.b;
  }
  if(!n) return;
  n.id = dwCadNewId();
  dwEdBegin(); _dwKAdd(n); _dwKCommit();
}
// A polyline offset to its left by d (negative: to its right).
function _dwKOffsetP(e, d){
  const ns = _dwKPN(e), n = e.v.length / 2, segs = [];
  for(let i = 0; i < ns; i++){
    const s = _dwKPSeg(e, i);
    if(!s.b){
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * d, ny = dx / L * d;
      segs.push({x0:s.x0 + nx, y0:s.y0 + ny, x1:s.x1 + nx, y1:s.y1 + ny, b:0});
    } else {
      const r = s.r - (s.th > 0 ? d : -d);
      if(r <= 1e-9) return null;
      const a1 = s.a0 + s.th;
      segs.push({x0:s.cx + r * Math.cos(s.a0), y0:s.cy + r * Math.sin(s.a0), x1:s.cx + r * Math.cos(a1), y1:s.cy + r * Math.sin(a1), b:s.b, c:[s.cx, s.cy], r, th:s.th});
    }
  }
  const joint = (A, B) => {
    if(!A.b && !B.b){
      const r = _dwKSegX(A.x0, A.y0, A.x1, A.y1, B.x0, B.y0, B.x1, B.y1);
      if(r) return [A.x0 + (A.x1 - A.x0) * r[0], A.y0 + (A.y1 - A.y0) * r[0]];
    }
    const M = [(A.x1 + B.x0) / 2, (A.y1 + B.y0) / 2];
    if((!A.b && !B.b) || Math.hypot(A.x1 - B.x0, A.y1 - B.y0) <= Math.abs(d) * 1e-6) return M;
    // v347: an arc that meets the next piece at an angle: where the two offset pieces
    // cross. The point half way was used, and the arc drawn through it lay nearer than
    // the distance typed (a D shape offset by 1 m: 0 m at the top of its arc)
    const X = A.b && B.b ? _dwKCircCirc(A.c, A.r, B.c, B.r) : A.b ? _dwKLineCirc([B.x0, B.y0], [B.x1, B.y1], A.c, A.r) : _dwKLineCirc([A.x0, A.y0], [A.x1, A.y1], B.c, B.r);
    X.sort((p, q) => Math.hypot(p[0] - M[0], p[1] - M[1]) - Math.hypot(q[0] - M[0], q[1] - M[1]));
    if(X[0]) return X[0];
    // they do not reach each other: too far on the inner side of the corner; on the
    // outer side a short straight piece closes the gap
    const dir = (S, end) => { if(!S.b) return [S.x1 - S.x0, S.y1 - S.y0]; const x = (end ? S.x1 : S.x0) - S.c[0], y = (end ? S.y1 : S.y0) - S.c[1]; return S.th > 0 ? [-y, x] : [y, -x]; }, p = dir(A, 1), q = dir(B, 0);
    return (p[0] * q[1] - p[1] * q[0]) * d > 0 ? null : [A.x1, A.y1, B.x0, B.y0];
  };
  const v = [], b = [], J = [];
  for(let i = 0; i < n; i++){
    let p;
    if(e.z) p = joint(segs[(i - 1 + ns) % ns], segs[i]);
    else if(i === 0) p = [segs[0].x0, segs[0].y0];
    else if(i === n - 1) p = [segs[ns - 1].x1, segs[ns - 1].y1];
    else p = joint(segs[i - 1], segs[i]);
    if(!p) return null;
    J.push(p);
  }
  for(let i = 0; i < n; i++){
    if(J[i].length > 2){ v.push(J[i][0], J[i][1]); b.push(0); }
    const p = J[i].slice(-2), g = segs[i];
    v.push(p[0], p[1]);
    if(i >= ns || !g.b){ b.push(0); continue; }
    // v347: each arc keeps its own centre between its new ends
    const q = J[(i + 1) % n], a0 = Math.atan2(p[1] - g.c[1], p[0] - g.c[0]), a1 = Math.atan2(q[1] - g.c[1], q[0] - g.c[0]);
    let th = a1 - a0; if(g.th > 0){ while(th <= 0) th += 2 * Math.PI; } else { while(th >= 0) th -= 2 * Math.PI; }
    if(Math.abs(th) - Math.abs(g.th) > Math.PI) return null;           // nothing is left of the arc
    b.push(Math.abs(th - g.th) > 1e-9 ? Math.tan(th / 4) : g.b);
  }
  return {v, b:b.some(x => x) ? b : null};
}
// Mirror about the line a→b: what can be mirrored becomes a mirrored copy.
function _dwKMirrorEnt(e, a, b){
  const phi = Math.atan2(b[1] - a[1], b[0] - a[0]), c2 = Math.cos(2 * phi), s2 = Math.sin(2 * phi), deg = 2 * phi * 180 / Math.PI;
  const P = (x, y) => { const dx = x - a[0], dy = y - a[1]; return [a[0] + c2 * dx + s2 * dy, a[1] + s2 * dx - c2 * dy]; };
  const pts = v => { for(let i = 0; i + 1 < v.length; i += 2){ const q = P(v[i], v[i + 1]); v[i] = q[0]; v[i + 1] = q[1]; } };
  const n = _dwKClone(e);
  // texts stay readable, as AutoCAD does by default (MIRRTEXT 0)
  // v347: in the mirrored place: the reading line is mirrored too, and what stood to the
  // right of its point stands to the left (or above, below). They kept their angle and
  // justification, so a room's name ran out of the mirrored room, and a name along a
  // slanted wall crossed it. Returns true: left and right changed over; false: top and bottom.
  const turn = o => { const r1 = _dwKNorm(deg - (o.r || 0)), back = r1 > 90.5 && r1 <= 270.5; o.r = _dwKNorm(back ? r1 - 180 : r1); if(o.r > 359.999999) o.r = 0; return back; };
  const txt = o => {
    const q = P(o.x, o.y); o.x = q[0]; o.y = q[1]; if(o.ax != null){ const q2 = P(o.ax, o.ay); o.ax = q2[0]; o.ay = q2[1]; }
    let al = o.al | 0, va = o.va | 0;
    const back = turn(o);
    if((al === 3 || al === 5) && o.ax != null){ if(back) [o.x, o.y, o.ax, o.ay] = [o.ax, o.ay, o.x, o.y]; return; }      // set between two points
    const A = (al || va) && o.ax != null ? [o.ax, o.ay] : [o.x, o.y];
    if(back) al = al === 0 ? 2 : al === 2 ? 0 : al; else if(al !== 4) va = va === 3 ? 0 : va === 2 ? 2 : 3;
    delete o.al; delete o.va; delete o.ax; delete o.ay;
    if(al) o.al = al; if(va) o.va = va;
    o.x = A[0]; o.y = A[1]; if(al || va){ o.ax = A[0]; o.ay = A[1]; }
  };
  const mtxt = o => { const q = P(o.x, o.y), at = o.at || 1, c = (at - 1) % 3, w = Math.floor((at - 1) / 3); o.x = q[0]; o.y = q[1]; o.at = turn(o) ? w * 3 + (2 - c) + 1 : (2 - w) * 3 + c + 1; };
  switch(n.t){
    case "L": pts(n.p); break;
    case "P": pts(n.v); if(n.b) n.b = n.b.map(x => -x); break;
    case "C": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; break; }
    case "A": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; const a0 = _dwKNorm(deg - n.a1), a1 = _dwKNorm(deg - n.a0); n.a0 = a0; n.a1 = a1; break; }
    case "E": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; const mx = c2 * n.mx + s2 * n.my, my = s2 * n.mx - c2 * n.my; n.mx = mx; n.my = my; const t0 = -n.t1, t1 = -n.t0; n.t0 = t0; n.t1 = t1; break; }
    case "S": pts(n.cp); if(n.fp) pts(n.fp); break;
    case "R": pts(n.v); break;
    case "D": pts(n.p); break;
    case "O": { const q = P(n.x, n.y); n.x = q[0]; n.y = q[1]; break; }
    case "T": case "AD": txt(n); break;
    case "M": mtxt(n); break;
    case "I": {
      const q = P(n.x, n.y); n.x = q[0]; n.y = q[1];
      n.r = _dwKNorm(deg - (n.r || 0)); n.sy = -(n.sy == null ? 1 : n.sy); if(n.rs) n.rs = -n.rs;   // v342: an array's rows are mirrored too
      (n.at || []).forEach(txt);
      break;
    }
    case "DM": case "H": return typeof dwCadObjXform === "function" ? dwCadObjXform(n, _dwMirM(a, b)) : null;
    default: return null;
  }
  return n;
}
function _dwKMirror(a, b){
  const E = _dwE, S = _dwKS(), keep = !E.kmirDel;
  let kept = 0;
  dwEdBegin();
  const ids = [];
  for(const id of E.cs || []){
    const e = _dwCCur(S.c, S.C, id); if(!e) continue;
    const n = _dwKMirrorEnt(e, a, b);
    if(!n){ kept++; continue; }
    if(keep){ n.id = dwCadNewId(); _dwKAdd(n); ids.push(n.id); }
    else { _dwKPut(n); ids.push(n.id); }
  }
  _dwKCommit();
  E.cs = []; E.kt = null; E.mode = "cselect";
  dwEdTools(); dwEdRenderSel(); dwEdRenderTmp(); dwEdModeHint();
  if(kept) _dwCKeptHint(kept);
  else dwEdHint(`<span>${ids.length} object${ids.length === 1 ? "" : "s"} mirrored${keep ? " (originals kept)" : ""}</span>`, 2500);
}
// Array: copies in rows and columns, or turned about a centre.
window.dwCadArrayOpen = function(){
  const E = _dwE; if(!E || !(E.cs || []).length) return;
  const U = _dwKUnit(), A = E.karr || {k:"rect", r:2, c:3, dr:1 * U.k, dc:1 * U.k, n:6, ang:360};
  E.karr = A;
  const f = (lb, id, v, ph) => _dwFld(lb, `<input id="${id}" type="text" inputmode="decimal" value="${_dwEsc(String(v))}" placeholder="${ph || ""}">`);
  dwSheet(`${dwSheetHead("Array", `${E.cs.length} object${E.cs.length === 1 ? "" : "s"} picked`)}<div class="dw-body">
    <div class="dw-tgs"><label class="dw-tg"><input type="radio" name="dwKak" value="rect" ${A.k === "rect" ? "checked" : ""} onchange="_dwE.karr.k='rect';dwCadArrayOpen()"><span>Rows and columns</span></label>
    <label class="dw-tg"><input type="radio" name="dwKak" value="polar" ${A.k === "polar" ? "checked" : ""} onchange="_dwE.karr.k='polar';dwCadArrayOpen()"><span>Around a centre</span></label></div>
    ${A.k === "rect" ? `<div class="dw-grid2">${f("Rows", "dwKar", A.r)}${f("Columns", "dwKac", A.c)}
      ${f(`Row spacing (${_dwEsc(U.lb)}, up)`, "dwKadr", dwRound(A.dr / U.k, 4))}${f(`Column spacing (${_dwEsc(U.lb)}, right)`, "dwKadc", dwRound(A.dc / U.k, 4))}</div>
      <div class="dw-note">The picked objects are the bottom-left copy. A negative spacing goes down or left.</div>`
    : `<div class="dw-grid2">${f("How many in all", "dwKan", A.n)}${f("Angle to fill (°)", "dwKaa", A.ang)}</div>
      <div class="dw-note">After OK, tap the centre. 360° spaces them all the way round; less spreads them over that angle, anticlockwise.</div>`}
  </div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose();dwSetMode('cselect')">Cancel</button>
    <button class="btn btn-primary" onclick="dwCadArrayGo()">OK</button></div>`);
};
window.dwCadArrayGo = function(){
  const E = _dwE; if(!E || !E.karr) return;
  const A = E.karr, U = _dwKUnit(), num = id => _dwCNum(id);
  if(A.k === "rect"){
    const r = Math.round(num("dwKar")), c = Math.round(num("dwKac")), dr = num("dwKadr"), dc = num("dwKadc");
    if(!(r >= 1) || !(c >= 1) || r * c < 2) return toast("At least two copies in all (rows × columns)");
    if(r * c * E.cs.length > 5000) return toast("That makes too many objects at once — fewer rows or columns");
    if(dr === null || dc === null) return toast("Type the spacing");
    A.r = r; A.c = c; A.dr = dr * U.k; A.dc = dc * U.k;
    dwSheetClose();
    dwEdBegin();
    let n = 0, kept = 0;
    for(let i = 0; i < r; i++) for(let j = 0; j < c; j++){
      if(!i && !j) continue;
      const res = dwCadApply(E.cs, _dwCMT(j * A.dc, i * A.dr), true); n += res.ids.length; kept = res.kept;
    }
    _dwKCommit();
    E.kt = null; E.mode = "cselect"; dwEdTools(); dwEdPanel(); dwEdRenderTmp();
    if(kept) _dwCKeptHint(kept); else dwEdHint(`<span>${n} copies made</span>`, 2500);
    return;
  }
  const n = Math.round(num("dwKan")), ang = num("dwKaa");
  if(!(n >= 2)) return toast("At least 2 in all");
  if(n * E.cs.length > 5000) return toast("That makes too many objects at once");
  if(ang === null || !ang) return toast("Type the angle to fill");
  A.n = n; A.ang = ang;
  dwSheetClose();
  E.kt = {k:"carr", stage:"centre", pts:[]};
  dwEdModeHint();
};
function _dwKArrayPolar(){
  const E = _dwE, A = E.karr, c = E.kt.cen;
  const step = Math.abs(Math.abs(A.ang) - 360) < 1e-9 ? 360 / A.n : A.ang / (A.n - 1);
  dwEdBegin();
  let m = 0, kept = 0;
  for(let i = 1; i < A.n; i++){ const r = dwCadApply(E.cs, _dwCMR(c[0], c[1], step * i), true); m += r.ids.length; kept = r.kept; }
  _dwKCommit();
  E.kt = null; E.mode = "cselect"; dwEdTools(); dwEdPanel(); dwEdRenderTmp();
  if(kept) _dwCKeptHint(kept); else dwEdHint(`<span>${m} copies made</span>`, 2500);
}
// Fillet: two lines meet at their corner, or round it with an arc.
function _dwKFillet(A, B, r){
  const S = _dwKS(), e1 = _dwCCur(S.c, S.C, A.id), e2 = _dwCCur(S.c, S.C, B.id);
  const p = e1.p, q = e2.p;
  const X = _dwKSegX(p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3]);
  if(!X) return toast("The two lines are parallel");
  const P = [p[0] + (p[2] - p[0]) * X[0], p[1] + (p[3] - p[1]) * X[0]];
  // the end of each line on the side that was tapped stays
  const keep = (e, w) => {
    const a = [e.p[0], e.p[1]], b = [e.p[2], e.p[3]], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const tP = ((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / L2, tw = ((w[0] - a[0]) * dx + (w[1] - a[1]) * dy) / L2;
    const far = tw >= tP ? b : a, len = Math.hypot(far[0] - P[0], far[1] - P[1]);
    return {far, len, u:len > 1e-12 ? [(far[0] - P[0]) / len, (far[1] - P[1]) / len] : null};
  };
  const k1 = keep(e1, A.w), k2 = keep(e2, B.w);
  if(!k1.u || !k2.u) return toast("Tap each line on the part to keep, away from the corner");
  dwEdBegin();
  const n1 = _dwKClone(e1), n2 = _dwKClone(e2);
  if(!(r > 0)){
    n1.p = [P[0], P[1], k1.far[0], k1.far[1]]; n2.p = [P[0], P[1], k2.far[0], k2.far[1]];
    _dwKPut(n1); _dwKPut(n2); _dwKCommit();
    return;
  }
  const cosA = Math.max(-1, Math.min(1, k1.u[0] * k2.u[0] + k1.u[1] * k2.u[1])), half = Math.acos(cosA) / 2;
  if(half < 1e-6 || Math.PI / 2 - half < 1e-9){ _dwKUndoPop(); return toast("These lines are in line with each other"); }
  const tl = r / Math.tan(half);
  if(tl > k1.len + 1e-9 || tl > k2.len + 1e-9){ _dwKUndoPop(); return toast("The radius is too large for these lines"); }
  const T1 = [P[0] + k1.u[0] * tl, P[1] + k1.u[1] * tl], T2 = [P[0] + k2.u[0] * tl, P[1] + k2.u[1] * tl];
  const bx = k1.u[0] + k2.u[0], by = k1.u[1] + k2.u[1], bl = Math.hypot(bx, by), dC = r / Math.sin(half);
  const Cx = P[0] + bx / bl * dC, Cy = P[1] + by / bl * dC;
  let a0 = _dwKDeg(T1[0] - Cx, T1[1] - Cy), a1 = _dwKDeg(T2[0] - Cx, T2[1] - Cy);
  if(_dwKNorm(a1 - a0) > 180){ const t = a0; a0 = a1; a1 = t; }
  n1.p = [T1[0], T1[1], k1.far[0], k1.far[1]]; n2.p = [T2[0], T2[1], k2.far[0], k2.far[1]];
  _dwKPut(n1); _dwKPut(n2);
  _dwKAdd(_dwKCopyProps(e1, {t:"A", id:dwCadNewId(), x:Cx, y:Cy, r, a0, a1}));
  _dwKCommit();
}
// ── v318: Fillet with polylines, arcs and circles; Extend of a polyline's arc end ──
// An object as one side of a fillet: a straight edge (a line, or the first or
// last straight segment of an open polyline) or a circle (an arc or a circle).
function _dwKFilEdge(e, w){
  if(e.t === "L") return {k:"L", a:[e.p[0], e.p[1]], b:[e.p[2], e.p[3]], e,
    put:(T, far) => { const n = _dwKClone(e); n.p = [T[0], T[1], far[0], far[1]]; return n; }};
  if(e.t === "P" && !e.z){
    const n = e.v.length / 2, ns = n - 1;
    if(ns < 1) return {err:"That polyline has no length"};
    const i = _dwKPProj(e, w)[2];
    if(ns > 1 && i !== 0 && i !== ns - 1) return {err:"Tap the first or the last segment of the polyline"};
    let atEnd = i === ns - 1;
    if(ns === 1) atEnd = Math.hypot(w[0] - e.v[2], w[1] - e.v[3]) < Math.hypot(w[0] - e.v[0], w[1] - e.v[1]);
    const s = _dwKPSeg(e, atEnd ? ns - 1 : 0);
    if(s.b) return {err:"That end of the polyline is an arc: fillet it to a line"};
    const inner = atEnd ? [s.x0, s.y0] : [s.x1, s.y1], end = atEnd ? [s.x1, s.y1] : [s.x0, s.y0];
    return {k:"L", a:inner, b:end, e, far:inner,
      put:T => { const m = _dwKClone(e); if(atEnd){ m.v[2 * n - 2] = T[0]; m.v[2 * n - 1] = T[1]; } else { m.v[0] = T[0]; m.v[1] = T[1]; } return m; }};
  }
  if(e.t === "P") return {err:"A closed polyline: tap two of its segments that meet to round that corner"};
  if(e.t === "A" || e.t === "C") return {k:"A", O:[e.x, e.y], R:e.r, e};
  return {err:"Fillet works on lines, polylines, arcs and circles"};
}
// Points on the line a→b at distance D from O.
function _dwKLineCirc(a, b, O, D){
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if(L < 1e-12) return [];
  const ux = dx / L, uy = dy / L, t = (O[0] - a[0]) * ux + (O[1] - a[1]) * uy;
  const px = a[0] + ux * t, py = a[1] + uy * t, h2 = D * D - ((O[0] - px) ** 2 + (O[1] - py) ** 2);
  if(h2 < -1e-9 * D * D) return [];
  const h = Math.sqrt(Math.max(0, h2));
  return h < 1e-12 ? [[px, py]] : [[px - ux * h, py - uy * h], [px + ux * h, py + uy * h]];
}
// Where two circles meet.
function _dwKCircCirc(O1, D1, O2, D2){
  const dx = O2[0] - O1[0], dy = O2[1] - O1[1], d = Math.hypot(dx, dy);
  if(d < 1e-12 || d > D1 + D2 + 1e-9 || d < Math.abs(D1 - D2) - 1e-9) return [];
  const a = (D1 * D1 - D2 * D2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, D1 * D1 - a * a));
  const mx = O1[0] + dx * a / d, my = O1[1] + dy * a / d;
  return h < 1e-12 ? [[mx, my]] : [[mx - dy * h / d, my + dx * h / d], [mx + dy * h / d, my - dx * h / d]];
}
// The point on a side nearest to P (a straight side as an endless line).
function _dwKFilFoot(E, P){
  if(E.k === "L"){
    const dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1], L2 = dx * dx + dy * dy, t = ((P[0] - E.a[0]) * dx + (P[1] - E.a[1]) * dy) / L2;
    return [E.a[0] + dx * t, E.a[1] + dy * t];
  }
  const dx = P[0] - E.O[0], dy = P[1] - E.O[1], L = Math.hypot(dx, dy) || 1;
  return [E.O[0] + dx / L * E.R, E.O[1] + dy / L * E.R];
}
// One side cut back (or carried on) to the point T, keeping the part that was tapped.
function _dwKFilCut(E, T, w){
  if(E.k === "L"){
    if(E.far) return E.put(T);
    const dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1], L2 = dx * dx + dy * dy;
    const tT = ((T[0] - E.a[0]) * dx + (T[1] - E.a[1]) * dy) / L2, tw = ((w[0] - E.a[0]) * dx + (w[1] - E.a[1]) * dy) / L2;
    return E.put(T, tw >= tT ? E.b : E.a);
  }
  if(E.e.t === "C") return null;                          // a circle stays whole, as in AutoCAD
  const e = E.e, aT = _dwKDeg(T[0] - e.x, T[1] - e.y), aw = _dwKDeg(w[0] - e.x, w[1] - e.y);
  const inArc = (a, a0, a1) => _dwKNorm(a - a0) <= _dwKNorm(a1 - a0) + 1e-9;
  const keepEnd = inArc(aw, aT, e.a1) && _dwKNorm(e.a1 - aT) > 1e-7, keepStart = inArc(aw, e.a0, aT) && _dwKNorm(aT - e.a0) > 1e-7;
  const n = _dwKClone(e);
  if(keepEnd && !keepStart){ n.a0 = aT; return n; }
  if(keepStart && !keepEnd){ n.a1 = aT; return n; }
  // the tap is on both or neither: keep the end on the tap's side of T
  if(_dwKNorm(aw - aT) < 180) n.a0 = aT; else n.a1 = aT;
  return n;
}
function _dwKFilScore(T1, T2, w1, w2){ return Math.hypot(T1[0] - w1[0], T1[1] - w1[1]) + Math.hypot(T2[0] - w2[0], T2[1] - w2[1]); }
// Fillet any two sides: straight–straight (a polyline end), straight–arc, arc–arc.
function _dwKFilletAny(A, B, r){
  const S = _dwKS(), e1 = _dwCCur(S.c, S.C, A.id), e2 = _dwCCur(S.c, S.C, B.id);
  const E1 = _dwKFilEdge(e1, A.w), E2 = _dwKFilEdge(e2, B.w);
  if(E1.err) return toast(E1.err);
  if(E2.err) return toast(E2.err);
  if(E1.k === "L" && E2.k === "L") return _dwKFilLL(E1, E2, A, B, r);
  // centres of fillet arcs: a straight side moved by r, an arc's circle grown or shrunk by r
  const offs = E => E.k === "L" ? [1, -1].map(sg => { const dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1], L = Math.hypot(dx, dy), nx = -dy / L * r * sg, ny = dx / L * r * sg;
      return {k:"L", a:[E.a[0] + nx, E.a[1] + ny], b:[E.b[0] + nx, E.b[1] + ny]}; })
    : (r > 0 ? [E.R + r, Math.abs(E.R - r)] : [E.R]).map(D => ({k:"A", O:E.O, D}));
  const cands = [];
  offs(E1).forEach(o1 => offs(E2).forEach(o2 => {
    const pts = o1.k === "L" && o2.k === "A" ? _dwKLineCirc(o1.a, o1.b, o2.O, o2.D)
      : o1.k === "A" && o2.k === "L" ? _dwKLineCirc(o2.a, o2.b, o1.O, o1.D)
      : o1.k === "A" && o2.k === "A" ? _dwKCircCirc(o1.O, o1.D, o2.O, o2.D) : [];
    pts.forEach(C => cands.push(C));
  }));
  let best = null;
  cands.forEach(C => {
    const T1 = r > 0 ? _dwKFilFoot(E1, C) : C, T2 = r > 0 ? _dwKFilFoot(E2, C) : C;
    if(r > 0 && (Math.abs(Math.hypot(T1[0] - C[0], T1[1] - C[1]) - r) > r * 1e-6 || Math.abs(Math.hypot(T2[0] - C[0], T2[1] - C[1]) - r) > r * 1e-6)) return;
    const sc = _dwKFilScore(T1, T2, A.w, B.w);
    if(!best || sc < best.sc) best = {C, T1, T2, sc};
  });
  if(!best) return toast(r > 0 ? "No arc of that radius touches both: try a smaller radius" : "These two do not meet");
  const n1 = _dwKFilCut(E1, best.T1, A.w), n2 = _dwKFilCut(E2, best.T2, B.w);
  dwEdBegin();
  if(n1) _dwKPut(n1);
  if(n2) _dwKPut(n2);
  if(r > 0){
    let a0 = _dwKDeg(best.T1[0] - best.C[0], best.T1[1] - best.C[1]), a1 = _dwKDeg(best.T2[0] - best.C[0], best.T2[1] - best.C[1]);
    if(_dwKNorm(a1 - a0) > 180){ const t = a0; a0 = a1; a1 = t; }
    _dwKAdd(_dwKCopyProps(e1, {t:"A", id:dwCadNewId(), x:best.C[0], y:best.C[1], r, a0, a1}));
  }
  _dwKCommit();
}
// Two straight sides, either of which may be a polyline's end segment.
function _dwKFilLL(E1, E2, A, B, r){
  const X = _dwKSegX(E1.a[0], E1.a[1], E1.b[0], E1.b[1], E2.a[0], E2.a[1], E2.b[0], E2.b[1]);
  if(!X) return toast("The two lines are parallel");
  const P = [E1.a[0] + (E1.b[0] - E1.a[0]) * X[0], E1.a[1] + (E1.b[1] - E1.a[1]) * X[0]];
  const keep = (E, w) => {
    let far = E.far;
    if(!far){ const dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1], L2 = dx * dx + dy * dy;
      far = ((w[0] - E.a[0]) * dx + (w[1] - E.a[1]) * dy) / L2 >= ((P[0] - E.a[0]) * dx + (P[1] - E.a[1]) * dy) / L2 ? E.b : E.a; }
    const len = Math.hypot(far[0] - P[0], far[1] - P[1]);
    return {far, len, u:len > 1e-12 ? [(far[0] - P[0]) / len, (far[1] - P[1]) / len] : null};
  };
  const k1 = keep(E1, A.w), k2 = keep(E2, B.w);
  if(!k1.u || !k2.u) return toast("Tap each one on the part to keep, away from the corner");
  if(!(r > 0)){
    dwEdBegin(); _dwKPut(E1.put(P, k1.far)); _dwKPut(E2.put(P, k2.far)); _dwKCommit(); return;
  }
  const cosA = Math.max(-1, Math.min(1, k1.u[0] * k2.u[0] + k1.u[1] * k2.u[1])), half = Math.acos(cosA) / 2;
  if(half < 1e-6 || Math.PI / 2 - half < 1e-9) return toast("These lines are in line with each other");
  const tl = r / Math.tan(half);
  if(tl > k1.len + 1e-9 || tl > k2.len + 1e-9) return toast("The radius is too large for these lines");
  const T1 = [P[0] + k1.u[0] * tl, P[1] + k1.u[1] * tl], T2 = [P[0] + k2.u[0] * tl, P[1] + k2.u[1] * tl];
  const bx = k1.u[0] + k2.u[0], by = k1.u[1] + k2.u[1], bl = Math.hypot(bx, by), dC = r / Math.sin(half);
  const Cx = P[0] + bx / bl * dC, Cy = P[1] + by / bl * dC;
  let a0 = _dwKDeg(T1[0] - Cx, T1[1] - Cy), a1 = _dwKDeg(T2[0] - Cx, T2[1] - Cy);
  if(_dwKNorm(a1 - a0) > 180){ const t = a0; a0 = a1; a1 = t; }
  dwEdBegin();
  _dwKPut(E1.put(T1, k1.far)); _dwKPut(E2.put(T2, k2.far));
  _dwKAdd(_dwKCopyProps(E1.e, {t:"A", id:dwCadNewId(), x:Cx, y:Cy, r, a0, a1}));
  _dwKCommit();
}
// Round one corner of a polyline: two of its straight segments that meet.
function _dwKFilCorner(id, w1, w2, r){
  const S = _dwKS(), e = _dwCCur(S.c, S.C, id), ns = _dwKPN(e), n = e.v.length / 2;
  let i = _dwKPProj(e, w1)[2], j = _dwKPProj(e, w2)[2];
  if(i === j) return toast("Tap the two segments on either side of the corner");
  if(!((j === i + 1) || (i === j + 1) || (e.z && ((i === ns - 1 && j === 0) || (j === ns - 1 && i === 0))))) return toast("Those segments do not meet: tap two that share a corner");
  if((j === i + 1) || (e.z && i === ns - 1 && j === 0)){ /* i comes first */ } else { const t = i; i = j; j = t; }
  const s1 = _dwKPSeg(e, i), s2 = _dwKPSeg(e, j);
  if(s1.b || s2.b) return toast("Only a corner between two straight segments can be rounded");
  if(!(r > 0)) return toast("Type a radius above 0 to round the corner");
  const k = (i + 1) % n, V = [e.v[2 * k], e.v[2 * k + 1]];
  const L1 = Math.hypot(s1.x1 - s1.x0, s1.y1 - s1.y0), L2 = Math.hypot(s2.x1 - s2.x0, s2.y1 - s2.y0);
  const u1 = [(s1.x0 - V[0]) / L1, (s1.y0 - V[1]) / L1], u2 = [(s2.x1 - V[0]) / L2, (s2.y1 - V[1]) / L2];
  const half = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))) / 2;
  if(half < 1e-6 || Math.PI / 2 - half < 1e-9) return toast("Those segments are in line: there is no corner");
  const tl = r / Math.tan(half);
  if(tl > L1 + 1e-9 || tl > L2 + 1e-9) return toast("The radius is too large for these segments");
  const T1 = [V[0] + u1[0] * tl, V[1] + u1[1] * tl], T2 = [V[0] + u2[0] * tl, V[1] + u2[1] * tl];
  const din = [-u1[0], -u1[1]], cross = din[0] * u2[1] - din[1] * u2[0];
  const bulge = Math.sign(cross) * Math.tan((Math.PI - 2 * half) / 4);
  const m = _dwKClone(e), b = (e.b ? e.b.slice() : new Array(n).fill(0));
  while(b.length < n) b.push(0);
  m.v = e.v.slice(0, 2 * k).concat([T1[0], T1[1], T2[0], T2[1]], e.v.slice(2 * k + 2));
  b.splice(k, 1, bulge, b[k] || 0);
  m.b = b;
  dwEdBegin(); _dwKPut(m); _dwKCommit();
}
// v323 · Chamfer: cut a corner with a straight line, d1 along the first line
// and d2 along the second (d2 left empty = d1). 0 brings the two lines to a
// sharp corner, as Fillet does with radius 0.
function _dwKChamfer(A, B, d1, d2){
  const S = _dwKS(), e1 = _dwCCur(S.c, S.C, A.id), e2 = _dwCCur(S.c, S.C, B.id);
  const p = e1.p, q = e2.p;
  const X = _dwKSegX(p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3]);
  if(!X) return toast("The two lines are parallel");
  const P = [p[0] + (p[2] - p[0]) * X[0], p[1] + (p[3] - p[1]) * X[0]];
  const keep = (e, w) => {
    const a = [e.p[0], e.p[1]], b = [e.p[2], e.p[3]], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const tP = ((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / L2, tw = ((w[0] - a[0]) * dx + (w[1] - a[1]) * dy) / L2;
    const far = tw >= tP ? b : a, len = Math.hypot(far[0] - P[0], far[1] - P[1]);
    return {far, len, u:len > 1e-12 ? [(far[0] - P[0]) / len, (far[1] - P[1]) / len] : null};
  };
  const k1 = keep(e1, A.w), k2 = keep(e2, B.w);
  if(!k1.u || !k2.u) return toast("Tap each line on the part to keep, away from the corner");
  const a = Math.max(0, Number(d1) || 0), b = d2 == null || d2 === "" ? a : Math.max(0, Number(d2) || 0);
  if(a > k1.len + 1e-9 || b > k2.len + 1e-9) return toast("The chamfer is longer than the lines");
  dwEdBegin();
  const n1 = _dwKClone(e1), n2 = _dwKClone(e2);
  const T1 = [P[0] + k1.u[0] * a, P[1] + k1.u[1] * a], T2 = [P[0] + k2.u[0] * b, P[1] + k2.u[1] * b];
  n1.p = [T1[0], T1[1], k1.far[0], k1.far[1]]; n2.p = [T2[0], T2[1], k2.far[0], k2.far[1]];
  _dwKPut(n1); _dwKPut(n2);
  if(a > 0 || b > 0) _dwKAdd(_dwKCopyProps(e1, {t:"L", id:dwCadNewId(), p:[T1[0], T1[1], T2[0], T2[1]]}));
  _dwKCommit();
}
function _dwKChaCorner(id, w1, w2, d1, d2){
  const S = _dwKS(), e = _dwCCur(S.c, S.C, id), ns = _dwKPN(e), n = e.v.length / 2;
  let i = _dwKPProj(e, w1)[2], j = _dwKPProj(e, w2)[2];
  if(i === j) return toast("Tap the two segments on either side of the corner");
  if(!((j === i + 1) || (i === j + 1) || (e.z && ((i === ns - 1 && j === 0) || (j === ns - 1 && i === 0))))) return toast("Those segments do not meet: tap two that share a corner");
  const first = (j === i + 1) || (e.z && i === ns - 1 && j === 0);
  if(!first){ const t = i; i = j; j = t; }
  const s1 = _dwKPSeg(e, i), s2 = _dwKPSeg(e, j);
  if(s1.b || s2.b) return toast("Only a corner between two straight segments can be chamfered");
  // the tapped order sets which distance goes on which side
  let a = Math.max(0, Number(d1) || 0), b = d2 == null || d2 === "" ? a : Math.max(0, Number(d2) || 0);
  if(!first){ const t = a; a = b; b = t; }
  if(!(a > 0 || b > 0)) return toast("Type a distance above 0 to chamfer the corner");
  const k = (i + 1) % n, V = [e.v[2 * k], e.v[2 * k + 1]];
  const L1 = Math.hypot(s1.x1 - s1.x0, s1.y1 - s1.y0), L2 = Math.hypot(s2.x1 - s2.x0, s2.y1 - s2.y0);
  if(a > L1 + 1e-9 || b > L2 + 1e-9) return toast("The chamfer is longer than these segments");
  const u1 = [(s1.x0 - V[0]) / L1, (s1.y0 - V[1]) / L1], u2 = [(s2.x1 - V[0]) / L2, (s2.y1 - V[1]) / L2];
  const T1 = [V[0] + u1[0] * a, V[1] + u1[1] * a], T2 = [V[0] + u2[0] * b, V[1] + u2[1] * b];
  const m = _dwKClone(e), bl = (e.b ? e.b.slice() : new Array(n).fill(0));
  while(bl.length < n) bl.push(0);
  m.v = e.v.slice(0, 2 * k).concat([T1[0], T1[1], T2[0], T2[1]], e.v.slice(2 * k + 2));
  bl.splice(k, 1, 0, bl[k] || 0);
  m.b = bl;
  dwEdBegin(); _dwKPut(m); _dwKCommit();
}
// Extend: an open polyline whose tapped end is an arc grows along its circle.
function _dwKExtendPArc(S, e, id, atEnd){
  const base = S.C.base, vis = _dwKVisible(S.V), n = e.v.length / 2, i = atEnd ? n - 2 : 0, s = _dwKPSeg(e, i);
  const dir = Math.sign(s.th);                                    // +1 counter-clockwise
  const aEnd = atEnd ? s.a0 + s.th : s.a0;                       // angle of the free end
  const ids = _dwKIdsNear(S.V, s.cx - s.r, s.cy - s.r, s.cx + s.r, s.cy + s.r);
  const room = 2 * Math.PI - Math.abs(s.th);
  let best = Infinity;
  for(const oid of ids){
    if(oid === id) continue;
    const o = S.C.byId.get(oid);
    if(!o || !vis(o.l) || o.t === "T" || o.t === "M" || o.t === "AD" || o.t === "X" || o.t === "DM" || o.t === "H") continue;
    const cc = [], sg = _dwKSegs(o, base, [], cc);
    for(let k = 0; k + 3 < sg.length; k += 4){
      for(const u of _dwKCircSeg(s.cx, s.cy, s.r, sg[k], sg[k + 1], sg[k + 2], sg[k + 3])){
        if(u < -1e-9 || u > 1 + 1e-9) continue;
        const q = _dwKOnCirc(s.cx, s.cy, s.r, [sg[k] + (sg[k + 2] - sg[k]) * u, sg[k + 1] + (sg[k + 3] - sg[k + 1]) * u], cc[k >> 2]);
        const a = Math.atan2(q[1] - s.cy, q[0] - s.cx);
        // how far past the free end, going on in the arc's own direction (backwards at the start)
        let g = (a - aEnd) * (atEnd ? dir : -dir);
        g = ((g % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        if(g > 1e-9 && g < room - 1e-9 && g < best) best = g;
      }
    }
  }
  if(!isFinite(best)) return toast("Nothing in that direction to extend to");
  const th = s.th + dir * best, m = _dwKClone(e), b = (e.b ? e.b.slice() : new Array(n).fill(0));
  while(b.length < n) b.push(0);
  if(atEnd){ const a = s.a0 + th; m.v[2 * n - 2] = s.cx + s.r * Math.cos(a); m.v[2 * n - 1] = s.cy + s.r * Math.sin(a); b[n - 2] = Math.tan(th / 4); }
  else { const a = s.a0 - dir * best; m.v[0] = s.cx + s.r * Math.cos(a); m.v[1] = s.cy + s.r * Math.sin(a); b[0] = Math.tan(th / 4); }
  m.b = b;
  dwEdBegin(); _dwKPut(m); _dwKCommit();
}
function _dwKUndoPop(){ const E = _dwE; if(E && E.undo.length) E.undo.pop(); }

// ── Typed values ─────────────────────────────────────────────────────────────
window.dwCadKTyped = function(){
  const E = _dwE, kt = E && E.kt; if(!kt) return;
  const U = _dwKUnit(), num = id => _dwCNum(id);
  if((kt.k === "cline" && !kt.pts.length) || (kt.k === "ccirc" && !kt.c)) return dwCadKFirst();
  if(kt.k === "cline"){
    const L = num("dwKlen"), a = num("dwKang");
    if(L === null || !(L > 0)) return toast("Type the length");
    const q = kt.pts[kt.pts.length - 1];
    let ang = a;
    if(ang === null){
      if(kt.hover){ ang = Math.atan2(kt.hover[1] - q[1], kt.hover[0] - q[0]) * 180 / Math.PI; if(E.kortho) ang = Math.round(ang / 90) * 90; }
      else ang = 0;
    }
    const r = ang * Math.PI / 180, d = L * U.k;
    _dwKLineTo([q[0] + d * Math.cos(r), q[1] + d * Math.sin(r)]);
    setTimeout(() => { const el = document.getElementById("dwKlen"); if(el) el.focus(); }, 0);
    return;
  }
  if(kt.k === "ccirc"){
    const r = num("dwKrad");
    if(!(r > 0)) return toast("Type the radius");
    _dwKCircle(kt.c, r * U.k);
    return;
  }
  if(kt.k === "coff"){
    const d = num("dwKdist"); if(!(d > 0)) return toast("Type a distance above 0");
    E.koff = d * U.k; dwEdModeHint(); dwEdHint(`<span>Offset ${dwRound(d, 4)} ${_dwEsc(U.lb)} — tap the object</span>`, 1800);
    setTimeout(dwEdModeHint, 1850);
    return;
  }
  if(kt.k === "ccha"){
    const a = num("dwKch1"); if(a === null || a < 0) return toast("Type the first distance (0 for a sharp corner)");
    const b = num("dwKch2");
    E.kch1 = a * U.k; E.kch2 = b === null ? null : Math.max(0, b) * U.k; dwEdModeHint();
    return;
  }
  if(kt.k === "cfil"){
    const r = num("dwKfr"); if(r === null || r < 0) return toast("Type the radius (0 for a sharp corner)");
    E.kfr = r * U.k; dwEdModeHint();
    return;
  }
  if(kt.k === "cmir" && kt.a){
    const a = num("dwKang"); if(a === null) return toast("Type the angle of the mirror line");
    const r = a * Math.PI / 180;
    _dwKMirror(kt.a, [kt.a[0] + Math.cos(r), kt.a[1] + Math.sin(r)]);
  }
};
window.dwCadKFirst = function(){
  const E = _dwE, kt = E && E.kt; if(!kt) return;
  const x = _dwCNum("dwKx"), y = _dwCNum("dwKy"), U = _dwKUnit();
  if(x === null || y === null) return toast("Type X and Y");
  // the drawing's own coordinates, as AutoCAD shows them
  const p = [x * U.k, y * U.k];
  if(kt.k === "ccirc"){ kt.c = p; dwEdRenderTmp(); dwEdModeHint(); return; }
  _dwKLineTo(p);
};
window.dwCadKOrtho = function(){ const E = _dwE; if(!E) return; E.kortho = !E.kortho; dwEdModeHint(); };
window.dwCadKCur = function(k){ const S = _dwKS(); if(!S) return; dwEdBegin(); S.c.cur = k; _dwKCommit(); dwEdModeHint(); };

// ── What the screen shows ────────────────────────────────────────────────────
function dwCadKHint(){
  const E = _dwE, kt = E.kt;
  if(!kt || !DW_KMODES.has(E.mode)) return false;
  const S = _dwKS(); if(!S) return false;
  const U = _dwKUnit(), n = (E.cs || []).length, name = _DWK_NAME[kt.k];
  const btn = (lb, fn, cls) => `<button type="button"${cls ? ` class="${cls}"` : ""} onclick="${fn}">${lb}</button>`;
  const inp = (id, ph, lb, v) => `<label class="dw-num">${lb}<input id="${id}" type="text" inputmode="decimal" placeholder="${ph}"${v != null ? ` value="${_dwEsc(String(v))}"` : ""} onkeydown="if(event.key==='Enter')dwCadKTyped()"></label>`;
  const done = btn("Done", "dwSetMode('cselect')");
  const ortho = btn(E.kortho ? "⊞ Ortho" : "∕ Free", "dwCadKOrtho()", E.kortho ? "pri" : "");
  const cur = S.c.cur && S.C.lays.some(l => l.k === S.c.cur) ? S.c.cur : "0";
  const laySel = `<select title="Layer for new objects" onchange="dwCadKCur(this.value)">${S.C.lays.map(l => `<option value="${_dwEsc(l.k)}" ${l.k === cur ? "selected" : ""}>${_dwEsc(l.n)}</option>`).join("")}${S.C.lays.some(l => l.k === "0") ? "" : `<option value="0" ${cur === "0" ? "selected" : ""}>0</option>`}</select>`;
  const u = `<span style="flex:0 0 auto;min-width:0">${_dwEsc(U.lb)}</span>`;
  switch(kt.k){
    case "cline":
      if(!kt.pts.length) dwEdHint(`<span><b>Line:</b> tap the first point, or type it</span>${inp("dwKx", "0", "X")}${inp("dwKy", "0", "Y")}${u}${btn("Start", "dwCadKFirst()")}${laySel}${done}`);
      else dwEdHint(`<span><b>Line:</b> tap the next point</span>${inp("dwKlen", "1", "Length")}${u}${inp("dwKang", "0", "°")}${btn("Add", "dwCadKTyped()", "pri")}${typeof dwAngSel === "function" ? dwAngSel() : ortho}
        ${btn("↶", "dwCadKUndoPt()")}${kt.pts.length >= 3 ? btn("Close", "dwCadKClose()") : ""}${btn("End", "dwCadKEnd()")}${laySel}${done}`);
      return true;
    case "ccirc":
      if(!kt.c) dwEdHint(`<span><b>Circle:</b> tap the centre</span>${inp("dwKx", "0", "X")}${inp("dwKy", "0", "Y")}${u}${btn("Set", "dwCadKFirst()")}${laySel}${done}`);
      else dwEdHint(`<span><b>Circle:</b> tap the edge, or type the radius</span>${inp("dwKrad", "1", "R")}${u}${btn("Draw", "dwCadKTyped()", "pri")}${done}`);
      return true;
    case "ctrim": dwEdHint(`<span><b>Trim:</b> tap each part to cut away — it stops where something crosses it</span>${done}`); return true;
    case "cext": dwEdHint(`<span><b>Extend:</b> tap near the end to lengthen — it grows to the next object</span>${done}`); return true;
    case "coff":
      if(kt.stage === "side") dwEdHint(`<span><b>Offset ${dwRound(E.koff / U.k, 4)} ${_dwEsc(U.lb)}:</b> tap the side for the copy</span>${btn("Cancel", "dwCadKOffObj()")}`);
      else dwEdHint(`<span><b>Offset:</b> ${E.koff > 0 ? "tap the object" : "type the distance"}</span>${inp("dwKdist", "0.5", "", E.koff > 0 ? dwRound(E.koff / U.k, 4) : null)}${u}${btn("Set", "dwCadKTyped()", E.koff > 0 ? "" : "pri")}${done}`);
      return true;
    case "cmir":
      if(kt.stage === "pick") dwEdHint(`<span><b>Mirror:</b> ${n ? n + " picked — tap more, or Next" : "tap the objects to mirror"}</span>${n ? btn("Next", "dwCadKNext()", "pri") : ""}${done}`);
      else if(kt.stage === "a") dwEdHint(`<span><b>Mirror:</b> tap the first point of the mirror line</span>${btn(E.kmirDel ? "Erase originals: on" : "Keep originals", "dwCadKMirDel()", E.kmirDel ? "pri" : "")}${done}`);
      else dwEdHint(`<span><b>Mirror:</b> tap the second point, or type its angle</span>${inp("dwKang", "90", "°")}${btn("Apply", "dwCadKTyped()")}${ortho}${done}`);
      return true;
    case "carr":
      if(kt.stage === "pick") dwEdHint(`<span><b>Array:</b> ${n ? n + " picked — tap more, or Next" : "tap the objects to repeat"}</span>${n ? btn("Next", "dwCadKNext()", "pri") : ""}${done}`);
      else if(kt.stage === "centre") dwEdHint(`<span><b>Array:</b> tap the centre to turn about</span>${btn("Cancel", "dwSetMode('cselect')")}`);
      else dwEdHint(`<span><b>Array</b></span>${btn("Settings", "dwCadArrayOpen()", "pri")}${done}`);
      return true;
    case "cfil":
      dwEdHint(`<span><b>Fillet:</b> ${kt.stage === "two" ? "tap the second line or arc (or the same polyline's next segment)" : "tap the first line, polyline end or arc, on the part to keep"}</span>${inp("dwKfr", "0", "R", E.kfr ? dwRound(E.kfr / U.k, 4) : 0)}${u}${btn("Set", "dwCadKTyped()")}${done}`);
      return true;
    case "ccha":
      dwEdHint(`<span><b>Chamfer:</b> ${kt.stage === "two" ? "tap the second line (or the same polyline's next segment)" : "tap the first line, on the part to keep"}</span>${inp("dwKch1", "0", "D1", E.kch1 ? dwRound(E.kch1 / U.k, 4) : 0)}${inp("dwKch2", "= D1", "D2", E.kch2 != null ? dwRound(E.kch2 / U.k, 4) : "")}${u}${btn("Set", "dwCadKTyped()")}${done}`);
      return true;
  }
  return false;
}
window.dwCadKEnd = function(){ _dwKLineEnd(); };
window.dwCadKOffObj = function(){ const E = _dwE; if(!E || !E.kt) return; E.kt.stage = "obj"; E.kt.id = null; E.cs = []; dwEdRenderSel(); dwEdModeHint(); };
window.dwCadKMirDel = function(){ const E = _dwE; if(!E) return; E.kmirDel = !E.kmirDel; dwEdModeHint(); };
function dwCadKTmpSVG(){
  const E = _dwE, kt = E.kt;
  if(!kt || !DW_KMODES.has(E.mode)) return "";
  const S = _dwKS(); if(!S) return "";
  const o = dwOrigin(E.d), px = 1 / E.s, N = _dwN, parts = [];
  const red = `stroke="#C62828" stroke-width="1.5" stroke-dasharray="6 4" fill="none" vector-effect="non-scaling-stroke"`;
  const dot = p => `<circle cx="${N(p[0] - o[0])}" cy="${N(p[1] - o[1])}" r="${N(4 * px)}" fill="#C62828" stroke="#FFFFFF" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  const h = kt.hover;
  if(kt.k === "cline" && kt.pts.length){
    const q = kt.pts[kt.pts.length - 1];
    parts.push(dot(q));
    if(h){
      parts.push(`<line x1="${N(q[0] - o[0])}" y1="${N(q[1] - o[1])}" x2="${N(h[0] - o[0])}" y2="${N(h[1] - o[1])}" ${red}/>`);
      const U = _dwKUnit(), L = Math.hypot(h[0] - q[0], h[1] - q[1]) / U.k, a = _dwKDeg(h[0] - q[0], h[1] - q[1]);
      parts.push(_dwTextSVG(`${dwFmtLen ? dwFmtLen(L) : dwRound(L, 3)} ${U.lb} · ${dwRound(a, 1)}°`, h[0] - o[0] + 12 * px, h[1] - o[1] + 12 * px, 12 * px, 0, "l", "b", "#C62828", true, true));
    }
  }
  if(kt.k === "ccirc" && kt.c){
    parts.push(dot(kt.c));
    if(h){ const r = Math.hypot(h[0] - kt.c[0], h[1] - kt.c[1]); parts.push(`<circle cx="${N(kt.c[0] - o[0])}" cy="${N(kt.c[1] - o[1])}" r="${N(r)}" ${red}/>`); }
  }
  if(kt.k === "cmir" && kt.a){
    parts.push(dot(kt.a));
    if(h && Math.hypot(h[0] - kt.a[0], h[1] - kt.a[1]) > 1e-9){
      const dx = h[0] - kt.a[0], dy = h[1] - kt.a[1], L = Math.hypot(dx, dy), k = 1e4 / E.s / L;
      parts.push(`<line x1="${N(kt.a[0] - dx * k - o[0])}" y1="${N(kt.a[1] - dy * k - o[1])}" x2="${N(kt.a[0] + dx * k - o[0])}" y2="${N(kt.a[1] + dy * k - o[1])}" stroke="#6A1B9A" stroke-width="1" stroke-dasharray="10 4 2 4" vector-effect="non-scaling-stroke"/>`);
      let dd = "";
      for(const id of E.cs || []){
        const e = _dwCCur(S.c, S.C, id); if(!e) continue;
        const n = _dwKMirrorEnt(e, kt.a, h); if(!n) continue;
        dd += _dwCPathOf(dwCadTess(n, S.C.base), null, o);
        if(dd.length > 400000) break;
      }
      if(dd) parts.push(`<path d="${dd}" ${red}/>`);
    }
  }
  if(kt.k === "carr" && kt.stage === "centre" && h) parts.push(dot(h));
  // what a tap would act on, under the pointer
  if((kt.k === "ctrim" || kt.k === "cext" || kt.k === "cfil" || kt.k === "ccha" || (kt.k === "coff" && kt.stage === "obj")) && kt.hid){
    const e = S.C.byId.get(kt.hid);
    if(e) parts.push(`<path d="${_dwCPathOf(dwCadTess(e, S.C.base), null, o)}" fill="none" stroke="${kt.k === "ctrim" ? "#C62828" : "#1565C0"}" stroke-width="4" stroke-opacity=".5" vector-effect="non-scaling-stroke"/>`);
  }
  if(h && kt.snap) parts.push(_dwKMarkSVG(h, kt.snap, o));
  return parts.join("");
}
function dwCadKKey(ev){
  const E = _dwE, kt = E.kt;
  if(!kt || !DW_KMODES.has(E.mode)) return false;
  if(ev.key === "Escape"){
    if(document.getElementById("dwSheet")) return false;
    if(kt.k === "cline" && kt.pts.length){ _dwKLineEnd(); return true; }
    if(kt.k === "ccirc" && kt.c){ kt.c = null; dwEdRenderTmp(); dwEdModeHint(); return true; }
    dwSetMode("cselect"); return true;
  }
  if(ev.key === "Enter"){
    if(kt.k === "cline" && kt.pts.length && !(ev.target && ev.target.tagName === "INPUT")){ _dwKLineEnd(); return true; }
    if((kt.k === "cmir" || kt.k === "carr") && kt.stage === "pick"){ dwCadKNext(); return true; }
  }
  return false;
}
// The "More" list of the CAD bar.
window.dwCadMore = async function(){
  const E = _dwE; if(!E) return;
  const n = (E.cs || []).length;
  const v = await uiChoose("More AutoCAD tools", [
    {v:"crot", label:"↻ Rotate"}, {v:"cscale", label:"⤢ Scale"}, {v:"cmir", label:"⇋ Mirror"}, {v:"carr", label:"▦ Array — rows, columns or round a centre"},
    {v:"cext", label:"⇥ Extend"}, {v:"cfil", label:"◜ Fillet — corner or round"}, {v:"ccha", label:"◸ Chamfer — cut a corner"}, {v:"ccirc", label:"◯ Circle"},
    typeof DW_OMODES !== "undefined" ? {v:"cdim", label:"↔ Dimension — linear or aligned"} : null,
    typeof DW_OMODES !== "undefined" ? {v:"crad", label:"⌀ Radius or diameter"} : null,
    typeof DW_OMODES !== "undefined" ? {v:"chat", label:"▨ Hatch — tap inside an outline"} : null,
    typeof DW_OMODES !== "undefined" ? {v:"cins", label:"⧉ Insert block"} : null,
    typeof DW_OMODES !== "undefined" && n ? {v:"mkblk", label:`▣ Make a block of the ${n} picked`} : null,
    typeof DW_OMODES !== "undefined" && n ? {v:"explode", label:`✂ Explode the ${n} picked`} : null,
    n ? {v:"erase", label:`🗑 Erase the ${n} picked`, danger:true} : null, {v:"layers", label:"▤ AutoCAD layers"}].filter(Boolean), {title:"CAD"});
  if(!v) return;
  if(v === "erase") return dwCadEraseSel();
  if(v === "mkblk") return dwCadMakeBlock();
  if(v === "explode") return dwCadExplode();
  if(v === "cins") return dwCadInsPick();
  if(v === "layers") return dwCadLayersOpen();
  dwSetMode(v);
};
