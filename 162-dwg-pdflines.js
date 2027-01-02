// ═══════════════════════════════════════════════════════════════════════════
// 162 · DRAWINGS — THE LINES OF A PDF (v385)
// A plan plotted to PDF keeps its lines: every wall, arc, hatch and text is
// still in the file, only the objects they belonged to are gone. Until v384 a
// page came in as a picture of itself. Here its lines are read and made into
// the same objects that come out of a DWG (35), so that the walls (78) and the
// CAD tools (36) work on it as they do on an AutoCAD plan. A PDF knows no blocks:
// a symbol comes in as its lines.
//
//   pdlPage    what one page draws: strokes, fills, texts, pictures, layers
//   _pdlTidy   broken lines, dashes, arcs, lettering and masks put together
//              again (on plain numbers; runs in a worker)
//   _pdlScale  which scale the page was plotted at, and what says so
//   pdlModel   the objects, in the units and at the place they are wanted
//   pdlDxf     the same as a DXF, for a building out of several pages (77, 80)
//
// All measures up to pdlModel are millimetres on the paper, y upwards, as the
// page is seen (turned pages are turned). Nothing is invented: a line that the
// PDF cuts at the edge of a viewport ends there, and what could not be read is
// counted and said on screen (163).
// ═══════════════════════════════════════════════════════════════════════════

const PDL_MM = 25.4 / 72;
const _pdlMul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const _pdlHue = a => a && a.length >= 3 ? (a[0] << 16) | (a[1] << 8) | a[2] : 0;

// ── cutting at the edge of a viewport ────────────────────────────────────────
// A clip is {b:[x0, y0, x1, y1], P:[outlines that are no upright rectangle]}.
function _pdlIn(P, x, y){ let c = false; for(let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }
// The pieces of the line p (closed: z) that lie inside. Gives [] , [p] itself, or open pieces.
function _pdlCut(p, z, C){
  const b = C.b, n = p.length >> 1; let in0 = true, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(let i = 0; i < n; i++){ const x = p[2 * i], y = p[2 * i + 1]; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; if(x < b[0] || x > b[2] || y < b[1] || y > b[3]) in0 = false; }
  if(x1 < b[0] || x0 > b[2] || y1 < b[1] || y0 > b[3]) return [];
  if(in0 && !C.P.length) return [{v:p, z}];
  let S = [{v:p, z}];
  if(!in0){
    const out = []; let cur = null; const m = z ? n : n - 1;
    for(let i = 0; i < m; i++){
      const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay; let t0 = 0, t1 = 1, ok = true;
      for(const [d, q] of [[-dx, ax - b[0]], [dx, b[2] - ax], [-dy, ay - b[1]], [dy, b[3] - ay]]){ if(Math.abs(d) < 1e-12){ if(q < 0){ ok = false; break; } } else { const r = q / d; if(d < 0){ if(r > t1){ ok = false; break; } if(r > t0) t0 = r; } else { if(r < t0){ ok = false; break; } if(r < t1) t1 = r; } } }
      if(!ok || t1 - t0 < 1e-9){ cur = null; continue; }
      const X0 = ax + dx * t0, Y0 = ay + dy * t0, X1 = ax + dx * t1, Y1 = ay + dy * t1;
      if(cur && t0 < 1e-9) cur.push(X1, Y1); else out.push(cur = [X0, Y0, X1, Y1]);
      if(t1 < 1 - 1e-9) cur = null;
    }
    S = out.map(v => ({v, z:0}));
  }
  C.P.forEach(Q => { const out = []; S.forEach(s => out.push(..._pdlCutBy(s.v, s.z, Q, true))); S = out; });
  return S;
}
// The pieces of a line inside (keep true) or outside (false) the outline Q.
function _pdlCutBy(p, z, Q, keep){
  const n = p.length >> 1, m = z ? n : n - 1, out = []; let cur = null, whole = true;
  for(let i = 0; i < m; i++){
    const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, T = [0, 1];
    for(let a = 0, c = Q.length - 2; a < Q.length; c = a, a += 2){ const ex = Q[a] - Q[c], ey = Q[a + 1] - Q[c + 1], d = dx * ey - dy * ex; if(Math.abs(d) < 1e-14) continue; const t = ((Q[c] - ax) * ey - (Q[c + 1] - ay) * ex) / d, s = ((Q[c] - ax) * dy - (Q[c + 1] - ay) * dx) / d; if(t > 1e-9 && t < 1 - 1e-9 && s >= 0 && s <= 1) T.push(t); }
    T.sort((a, c) => a - c);
    for(let k = 0; k + 1 < T.length; k++){
      if(T[k + 1] - T[k] < 1e-9) continue; const h = (T[k] + T[k + 1]) / 2;
      if(_pdlIn(Q, ax + dx * h, ay + dy * h) !== keep){ cur = null; whole = false; continue; }
      const X1 = ax + dx * T[k + 1], Y1 = ay + dy * T[k + 1]; if(cur) cur.push(X1, Y1); else out.push(cur = [ax + dx * T[k], ay + dy * T[k], X1, Y1]);
    }
  }
  return whole ? [{v:p, z}] : out.map(v => ({v, z:0}));
}
// A filled outline inside a convex one (Sutherland and Hodgman).
function _pdlFillCut(p, Q){
  let A = 0; for(let i = 0, j = Q.length - 2; i < Q.length; j = i, i += 2) A += Q[j] * Q[i + 1] - Q[i] * Q[j + 1]; const sg = A > 0 ? 1 : -1; let V = p;
  for(let i = 0, j = Q.length - 2; i < Q.length && V.length; j = i, i += 2){
    const ex = Q[i] - Q[j], ey = Q[i + 1] - Q[j + 1], side = (x, y) => sg * (ex * (y - Q[j + 1]) - ey * (x - Q[j])), O = [];
    for(let a = 0, c = V.length - 2; a < V.length; c = a, a += 2){ const s0 = side(V[c], V[c + 1]), s1 = side(V[a], V[a + 1]); if((s0 >= 0) !== (s1 >= 0)){ const t = s0 / (s0 - s1); O.push(V[c] + (V[a] - V[c]) * t, V[c + 1] + (V[a + 1] - V[c + 1]) * t); } if(s1 >= 0) O.push(V[a], V[a + 1]); }
    V = O;
  }
  return V;
}
const _pdlBox = p => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for(let i = 0; i < p.length; i += 2){ if(p[i] < a) a = p[i]; if(p[i] > c) c = p[i]; if(p[i + 1] < b) b = p[i + 1]; if(p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; };
function _pdlUpright(p){ // the box of an outline that is an upright rectangle, or null
  const n = p.length >> 1; if(n < 4 || n > 6) return null; const b = _pdlBox(p), e = 0.02 + 1e-4 * (b[2] - b[0] + b[3] - b[1]); let c = 0;
  for(let i = 0; i < n; i++){ const x = p[2 * i], y = p[2 * i + 1]; if(Math.min(Math.abs(x - b[0]), Math.abs(x - b[2])) > e || Math.min(Math.abs(y - b[1]), Math.abs(y - b[3])) > e) return null; c |= 1 << ((Math.abs(x - b[0]) <= e ? 0 : 1) + (Math.abs(y - b[1]) <= e ? 0 : 2)); }
  return c === 15 ? b : null;
}
function _pdlConvex(p){ let s = 0; const n = p.length; if(n < 6) return false; for(let i = 0; i < n; i += 2){ const ax = p[i], ay = p[i + 1], bx = p[(i + 2) % n], by = p[(i + 3) % n], cx = p[(i + 4) % n], cy = p[(i + 5) % n], k = (bx - ax) * (cy - by) - (by - ay) * (cx - bx); if(Math.abs(k) < 1e-9) continue; if(!s) s = Math.sign(k); else if(Math.sign(k) !== s) return false; } return s !== 0; }

// ── 1. what a page draws ─────────────────────────────────────────────────────
// {w, h: the page in mm, G: [{k: 0 a stroke, 1 a fill, v: its points or, for a fill, V: its outlines, z: closed, c: colour, w: line width,
//  d: dashes, l: layer}], in the order they are drawn, T: [{s, x, y, h, r, w, c, l, hid}], L: [{n, on}], I: [{b, w, h}] pictures,
//  N: [{s, b}] the words AutoCAD keeps with lettering drawn in lines, left: {…} what has no lines to read}
async function pdlPage(lib, pdf, no, say){
  const O = lib.OPS, page = await pdf.getPage(no), uu = Number(page.userUnit) > 0 ? Number(page.userUnit) : 1, vp = page.getViewport({scale:PDL_MM * uu}), W = vp.width, H = vp.height, t0 = vp.transform;
  const B = [t0[0], -t0[1], t0[2], -t0[3], t0[4], H - t0[5]], D = {w:W, h:H, no, rot:vp.rotation, G:[], T:[], L:[], I:[], N:[], left:{}}, lid = new Map(), skip = new Set(), miss = k => { D.left[k] = (D.left[k] || 0) + 1; };
  let OC = null; try{ OC = await pdf.getOptionalContentConfig(); }catch(e){}
  const layer = q => { // the layer a piece of the page belongs to
    const id = q && (q.id || (Array.isArray(q.ids) && q.ids[0]) || ""); if(!id) return -1; if(lid.has(id)) return lid.get(id);
    let n = "", on = true; try{ const g = OC && OC.getGroup(id); n = g && g.name ? String(g.name) : ""; on = !OC || OC.isVisible({type:"OCG", id}); }catch(e){}
    n = n.replace(/[\u0000-\u001f<>/\\":;?*|=`,]+/g, " ").replace(/\s+/g, " ").trim(); if(!n) return -1;
    let i = D.L.findIndex(l => l.n === n); if(i < 0) i = D.L.push({n, on}) - 1; else if(on) D.L[i].on = true; lid.set(id, i); return i;
  };
  let notes = []; try{ notes = await page.getAnnotations({intent:"display"}); }catch(e){}
  const str = q => typeof q === "string" ? q : q && typeof q.str === "string" ? q.str : "";
  notes.forEach(a => { if(!/autocad\s*shx\s*text/i.test(str(a.titleObj) || str(a.title)) || !Array.isArray(a.rect)) return; skip.add(a.id); const s = (str(a.contentsObj) || str(a.contents)).replace(/\s+/g, " ").trim(), p = []; if(!s) return;
    [[0, 1], [2, 1], [2, 3], [0, 3]].forEach(([i, j]) => p.push(B[0] * a.rect[i] + B[2] * a.rect[j] + B[4], B[1] * a.rect[i] + B[3] * a.rect[j] + B[5])); D.N.push({s, b:_pdlBox(p)}); });
  const Q = await page.getOperatorList({intent:"display", annotationMode:1}), fn = Q.fnArray, ar = Q.argsArray, name = []; Object.keys(O).forEach(k => { name[O[k]] = k; });

  const page0 = {b:[-0.5, -0.5, W + 0.5, H + 0.5], P:[]}, fresh = () => ({m:B.slice(), lw:1, sc:0, fc:0, sp:0, fp:0, da:null, a:1, A:1, C:page0, tm:0, fs:0, tc:0, tw:0, th:1, tl:0, ts:0});
  let S = fresh(), st = [], cur = null, mark = [], off = 0, clip = 0, TM = [1, 0, 0, 1, 0, 0], LM = TM; const runs = [], pt = (x, y) => [S.m[0] * x + S.m[2] * y + S.m[4], S.m[1] * x + S.m[3] * y + S.m[5]];
  const ly = () => { for(let i = mark.length - 1; i >= 0; i--) if(mark[i] >= 0) return mark[i]; return -1; }, size = () => Math.sqrt(Math.abs(S.m[0] * S.m[3] - S.m[1] * S.m[2]));
  const narrow = b => { const a = S.C.b; return [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; }, box4 = (x0, y0, x1, y1) => [...pt(x0, y0), ...pt(x1, y0), ...pt(x1, y1), ...pt(x0, y1)];
  const clipTo = p => { const u = _pdlUpright(p), e = 0.03; if(u) S.C = {b:narrow([u[0] - e, u[1] - e, u[2] + e, u[3] + e]), P:S.C.P}; else if(p.length >= 6){ const b = _pdlBox(p); S.C = {b:narrow([b[0] - e, b[1] - e, b[2] + e, b[3] + e]), P:p.length <= 1200 ? S.C.P.concat([p]) : S.C.P}; } };
  // the path, as points on the paper; a curve becomes as many short lines as keep it within a hundredth of a millimetre
  function path(ops, a){
    const P = cur || (cur = []); let i = 0, x = 0, y = 0, s = P.length ? P[P.length - 1] : null; if(s){ x = s.ux; y = s.uy; }
    const at = (X, Y) => { x = X; y = Y; const q = pt(X, Y); s.v.push(q[0], q[1]); s.ux = X; s.uy = Y; }, need = () => { if(!s || s.z){ const X = s ? s.sx : x, Y = s ? s.sy : y; s = {v:[], z:0, sx:X, sy:Y, ux:X, uy:Y}; P.push(s); at(X, Y); } };
    const bez = (x1, y1, x2, y2, x3, y3) => { need(); const p0 = pt(x, y), p1 = pt(x1, y1), p2 = pt(x2, y2), p3 = pt(x3, y3), d = Math.max(Math.hypot(p0[0] - 2 * p1[0] + p2[0], p0[1] - 2 * p1[1] + p2[1]), Math.hypot(p1[0] - 2 * p2[0] + p3[0], p1[1] - 2 * p2[1] + p3[1])); const n = Math.max(d < 0.004 ? 1 : 6, Math.min(48, Math.ceil(Math.sqrt(0.75 * d / 0.01))));
      for(let k = 1; k <= n; k++){ const t = k / n, r = 1 - t, A = r * r * r, B1 = 3 * r * r * t, C1 = 3 * r * t * t, E = t * t * t; s.v.push(A * p0[0] + B1 * p1[0] + C1 * p2[0] + E * p3[0], A * p0[1] + B1 * p1[1] + C1 * p2[1] + E * p3[1]); } x = x3; y = y3; s.ux = x; s.uy = y; s.cv = 1; };
    for(const o of ops) switch(o | 0){
      case O.moveTo: s = {v:[], z:0, sx:a[i], sy:a[i + 1], ux:0, uy:0}; P.push(s); at(a[i], a[i + 1]); i += 2; break;
      case O.lineTo: need(); at(a[i], a[i + 1]); i += 2; break;
      case O.curveTo: bez(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); i += 6; break;
      case O.curveTo2: bez(x, y, a[i], a[i + 1], a[i + 2], a[i + 3]); i += 4; break;
      case O.curveTo3: bez(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 2], a[i + 3]); i += 4; break;
      case O.closePath: if(s && s.v.length >= 4){ s.z = 1; x = s.sx; y = s.sy; s.ux = x; s.uy = y; } break;
      case O.rectangle: { const X = a[i], Y = a[i + 1], w = a[i + 2], h = a[i + 3]; i += 4; if(!w || !h){ s = {v:[...pt(X, Y), ...pt(X + w, Y + h)], z:0, sx:X, sy:Y, ux:X, uy:Y}; P.push(s); } else { s = {v:box4(X, Y, X + w, Y + h), z:1, sx:X, sy:Y, ux:X, uy:Y}; P.push(s); } x = X; y = Y; break; }
    }
  }
  const tidyLoop = v => { const n = v.length; return n >= 6 && Math.hypot(v[0] - v[n - 2], v[1] - v[n - 1]) < 1e-4 ? v.slice(0, n - 2) : v; };
  function stroke(){
    if(off || !cur || !(S.A > 0.02)) return; if(S.sp){ miss("pattern"); return; } const k = size(), w = S.lw * k, c = S.sc, l = ly(); let d = null;
    if(S.da && S.da.length){ const q = S.da.map(v => v * k); if(q.some(v => v > 0.02) && q.reduce((a, b) => a + b, 0) > 0.15) d = q; }
    for(const s of cur){
      let v = s.v, z = s.z; const n = v.length; if(n < 4){ continue; }
      if(!z && n >= 8 && Math.hypot(v[0] - v[n - 2], v[1] - v[n - 1]) < 1e-4) z = 1; if(z) v = tidyLoop(v); if(v.length < 4) continue;
      for(const q of _pdlCut(v, z, S.C)) if(q.v.length >= 4) D.G.push({k:0, v:q.v, z:q.z, c, w, d, l, cv:s.cv || 0});
    }
  }
  function fill(){
    if(off || !cur || !(S.a > 0.02)) return; if(S.fp){ miss("pattern"); return; } const V = [];
    for(const s of cur){ let v = tidyLoop(s.v); if(v.length < 6) continue; const b = _pdlBox(v), C = S.C; if(b[2] < C.b[0] || b[0] > C.b[2] || b[3] < C.b[1] || b[1] > C.b[3]) continue;
      if(b[0] < C.b[0] || b[2] > C.b[2] || b[1] < C.b[1] || b[3] > C.b[3]) v = _pdlFillCut(v, [C.b[0], C.b[1], C.b[2], C.b[1], C.b[2], C.b[3], C.b[0], C.b[3]]);
      for(const Q1 of C.P){ if(v.length < 6) break; const q = _pdlBox(Q1); if(_pdlConvex(Q1)) v = _pdlFillCut(v, Q1); else if(_pdlUpright(v) && b[0] <= q[0] + 0.05 && b[1] <= q[1] + 0.05 && b[2] >= q[2] - 0.05 && b[3] >= q[3] - 0.05) v = Q1.slice(); }
      if(v.length >= 6) V.push(v); }
    if(V.length) D.G.push({k:1, V, c:S.fc, l:ly(), a:S.a});
  }
  function done(){ if(clip && cur){ const P = cur.filter(s => s.v.length >= 6); if(P.length === 1) clipTo(tidyLoop(P[0].v)); else if(P.length > 1){ const b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach(s => { const q = _pdlBox(s.v); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }); S.C = {b:narrow(b), P:S.C.P}; } else S.C = {b:[0, 0, -1, -1], P:[]}; } clip = 0; cur = null; }
  const pic = (w, h, m) => { if(off) return; const q = m ? _pdlMul(S.m, m) : S.m, p = []; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y]) => p.push(q[0] * x + q[2] * y + q[4], q[1] * x + q[3] * y + q[5])); const b = _pdlBox(p), c = S.C.b, r = [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])]; if(r[2] > r[0] && r[3] > r[1]) D.I.push({b:r, w:w || 0, h:h || 0, l:ly()}); };
  const sub = [];
  for(let i = 0; i < fn.length; i++){
    if(i % 30000 === 29999){ if(say) say(i / fn.length); await new Promise(r => setTimeout(r, 0)); }
    const a = ar[i];
    switch(name[fn[i]]){
      case "save": st.push(S); S = Object.assign({}, S); break;
      case "restore": if(st.length) S = st.pop(); break;
      case "transform": S.m = _pdlMul(S.m, a); break;
      case "setLineWidth": S.lw = Number(a[0]) || 0; break;
      case "setDash": S.da = Array.isArray(a[0]) || ArrayBuffer.isView(a[0]) ? Array.from(a[0], Number) : null; break;
      case "setGState": (a[0] || []).forEach(q => { if(q[0] === "LW") S.lw = Number(q[1]) || 0; else if(q[0] === "CA") S.A = Number(q[1]); else if(q[0] === "ca") S.a = Number(q[1]); else if(q[0] === "D" && q[1]) S.da = Array.from(q[1][0] || [], Number); }); break;
      case "setStrokeRGBColor": S.sc = _pdlHue(a); S.sp = 0; break;
      case "setFillRGBColor": S.fc = _pdlHue(a); S.fp = 0; break;
      case "setStrokeColorN": S.sp = 1; break;
      case "setFillColorN": S.fp = 1; break;
      case "constructPath": path(a[0], a[1]); break;
      case "rectangle": path([O.rectangle], a); break;
      case "clip": case "eoClip": clip = 1; break;
      case "endPath": done(); break;
      case "closeStroke": if(cur && cur.length) cur[cur.length - 1].z = 1; stroke(); done(); break;
      case "stroke": stroke(); done(); break;
      case "fill": case "eoFill": fill(); done(); break;
      case "closeFillStroke": case "closeEOFillStroke": if(cur && cur.length) cur[cur.length - 1].z = 1; fill(); stroke(); done(); break;
      case "fillStroke": case "eoFillStroke": fill(); stroke(); done(); break;
      case "beginMarkedContentProps": mark.push(a && a[0] === "OC" ? layer(a[1]) : -1); break;
      case "beginMarkedContent": mark.push(-1); break;
      case "endMarkedContent": mark.pop(); break;
      case "paintFormXObjectBegin": st.push(S); S = Object.assign({}, S); if(Array.isArray(a[0]) && a[0].length === 6) S.m = _pdlMul(S.m, a[0]); if(a[1]){ const b = a[1]; clipTo(box4(b[0], b[1], b[2], b[3])); } break;
      case "paintFormXObjectEnd": if(st.length) S = st.pop(); break;
      case "beginAnnotation": sub.push([S, st, off, mark]); off = off || skip.has(a[0]) ? 1 : 0; S = fresh(); st = []; mark = [-1]; if(Array.isArray(a[1])) clipTo(box4(a[1][0], a[1][1], a[1][2], a[1][3])); if(a[2]) S.m = _pdlMul(S.m, a[2]); if(a[3]) S.m = _pdlMul(S.m, a[3]); mark = [_pdlNote(D)]; cur = null; break;
      case "endAnnotation": if(sub.length) [S, st, off, mark] = sub.pop(); cur = null; break;
      case "shadingFill": miss("shade"); break;
      case "paintImageXObject": case "paintJpegXObject": pic(a[1], a[2]); break;
      case "paintInlineImageXObject": pic(a[0] && a[0].width, a[0] && a[0].height); break;
      case "paintImageMaskXObject": pic(a[0] && a[0].width, a[0] && a[0].height); break;
      case "paintImageMaskXObjectGroup": case "paintInlineImageXObjectGroup": (a[0] && !Array.isArray(a[0]) ? a[1] || [] : a[0] || []).forEach(q => pic(q.width || q.w, q.height || q.h, q.transform)); break;
      case "paintImageXObjectRepeat": case "paintImageMaskXObjectRepeat": pic(0, 0); break;
      case "beginText": TM = LM = [1, 0, 0, 1, 0, 0]; break;
      case "setTextMatrix": TM = LM = (a.length === 6 ? a : a[0]).slice(); break;
      case "moveText": TM = LM = _pdlMul(LM, [1, 0, 0, 1, a[0], a[1]]); break;
      case "setLeadingMoveText": S.tl = -a[1]; TM = LM = _pdlMul(LM, [1, 0, 0, 1, a[0], a[1]]); break;
      case "nextLine": TM = LM = _pdlMul(LM, [1, 0, 0, 1, 0, -S.tl]); break;
      case "setLeading": S.tl = Number(a[0]) || 0; break;
      case "setFont": S.fs = Number(a[1]) || 0; break;
      case "setCharSpacing": S.tc = Number(a[0]) || 0; break;
      case "setWordSpacing": S.tw = Number(a[0]) || 0; break;
      case "setHScale": S.th = (Number(a[0]) || 100) / 100; break;
      case "setTextRise": S.ts = Number(a[0]) || 0; break;
      case "setTextRenderingMode": S.tm = Number(a[0]) || 0; break;
      case "showText": {
        let adv = 0; (a[0] || []).forEach(g => { if(g == null) return; if(typeof g === "number") adv -= g * S.fs / 1000; else adv += (Number(g.width) || 0) * S.fs / 1000 + S.tc + (g.isSpace ? S.tw : 0); });
        const q = _pdlMul(S.m, TM), x = q[2] * S.ts + q[4], y = q[3] * S.ts + q[5]; if(!off) runs.push({x, y, c:(S.tm & 3) === 1 ? S.sc : S.fc, l:ly(), hid:(S.tm & 3) === 3 ? 1 : 0, out:x < S.C.b[0] - 1 || x > S.C.b[2] + 1 || y < S.C.b[1] - 1 || y > S.C.b[3] + 1}); TM = _pdlMul(TM, [1, 0, 0, 1, adv * S.th, 0]); break; }
    }
  }
  // the texts, put into words by the reader of PDFs; their colour and layer come from the pieces above
  let tx = {items:[]}; try{ tx = await page.getTextContent(); }catch(e){}
  const H2 = new Map(), cell = 4, key = (x, y) => Math.floor(x / cell) + "|" + Math.floor(y / cell); runs.forEach(r => { const k = key(r.x, r.y); let A = H2.get(k); if(!A) H2.set(k, A = []); A.push(r); });
  tx.items.forEach(t => {
    const s0 = String(t.str || ""), s = s0.replace(/[\u0000-\u001f\u00ad]+/g, " ").replace(/\s+/g, " ").trim(); if(!s || !t.transform) return; const m = _pdlMul(B, t.transform), fs = Math.hypot(m[2], m[3]); if(!(fs > 0.05)) return;
    if((s.match(/[\ue000-\uf8ff\ufffd]/g) || []).length > 0.3 * s.length){ miss("glyph"); return; }
    let best = null, bd = Infinity; const cx = Math.floor(m[4] / cell), cy = Math.floor(m[5] / cell), n = Math.max(1, Math.ceil(fs / cell)); for(let i = -n; i <= n; i++) for(let j = -n; j <= n; j++) (H2.get((cx + i) + "|" + (cy + j)) || []).forEach(r => { const d = Math.hypot(r.x - m[4], r.y - m[5]); if(d < bd){ bd = d; best = r; } });
    if(best && bd > 1.2 * fs) best = null; if(best && best.out) return;
    D.T.push({s, x:m[4], y:m[5], h:fs * 0.716, r:Math.atan2(m[1], m[0]) * 180 / Math.PI, w:(Number(t.width) || 0) * PDL_MM * uu, c:best ? best.c : 0, l:best ? best.l : -1, hid:best ? best.hid : 0});
  });
  D.T = _pdlWords(D.T); try{ page.cleanup(); }catch(e){}
  return D;
}
// Many programs write a text letter by letter, or word by word. What stands on one line, in one size and colour, with no more than
// a space between, is one text. Arabic and Kurdish letters come as the shapes they have in a word, drawn from the right: they
// become letters again, in the order they are read.
function _pdlWords(T){
  const rtl = s => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(s), M = new Map(), out = [];
  T.forEach(t => { const a = t.r * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a); t.a = t.x * ux + t.y * uy; t.q = -t.x * uy + t.y * ux; const k = [Math.round(t.r * 2), Math.round(t.h * 20), t.c, t.l, t.hid ? 1 : 0].join(); if(!M.has(k)) M.set(k, []); M.get(k).push(t); });
  const join = R => {
    const t = R[0], e = R[R.length - 1], ar = R.some(q => rtl(q.s)), nf = s => s.replace(/[\ufb50-\ufdff\ufe70-\ufefc]+/g, z => { const n = z.normalize("NFKC"); return n; }); let L = R;
    if(ar){ L = []; let i = R.length - 1; while(i >= 0){ if(rtl(R[i].s) || !/[0-9A-Za-z]/.test(R[i].s)){ L.push(R[i--]); continue; } let j = i; while(j > 0 && !rtl(R[j - 1].s)) j--; for(let z = j; z <= i; z++) L.push(R[z]); i = j - 1; } }
    let s = ""; L.forEach((q, i) => { if(i){ const p = L[i - 1], g = Math.max(q.a - (p.a + p.w), p.a - (q.a + q.w)); if(g > 0.22 * t.h && !/ $/.test(s)) s += " "; } s += nf(q.s); }); const o = Object.assign({}, t, {s:s.replace(/\s+/g, " ").trim(), w:e.a + e.w - t.a}); delete o.a; delete o.q; out.push(o);
  };
  M.forEach(A => {
    A.sort((p, q) => p.q - q.q); for(let i = 0; i < A.length;){ let j = i + 1; while(j < A.length && A[j].q - A[j - 1].q < 0.06 * A[i].h && A[j].q - A[i].q < 0.2 * A[i].h) j++; const L = A.slice(i, j).sort((p, q) => p.a - q.a); i = j;
      let R = [L[0]]; for(let z = 1; z < L.length; z++){ const p = R[R.length - 1], g = L[z].a - (p.a + p.w), few = Math.min(p.s.length, L[z].s.length) <= 2 || (rtl(p.s) && rtl(L[z].s)); if(p.w > 0 && g > -0.3 * p.h && g < (few ? 0.5 : 0.42) * p.h && !(p.s === L[z].s && g < -0.1 * p.h)) R.push(L[z]); else { join(R); R = [L[z]]; } } join(R); }
  });
  return out;
}
function _pdlNote(D){ let i = D.L.findIndex(l => l.n === "PDF comments"); if(i < 0) i = D.L.push({n:"PDF comments", on:true}) - 1; return i; }

// What kind of page this is: "lines" a plan that can be edited, "scan" a picture of one, "both", or "none".
function pdlKind(D){
  const A = D.w * D.h || 1; let pic = 0, px = 0; D.I.forEach(q => { const a = (q.b[2] - q.b[0]) * (q.b[3] - q.b[1]); pic += a; if(a > 0.2 * A) px = Math.max(px, Math.round(Math.sqrt(q.w * (q.h || q.w) / a) * D.w)); });      // how many of its points go over the width of the page
  let n = 0; D.G.forEach(g => { if(g.k ? !(g.c >= 0xF8F8F8 && (g.c & 255) >= 0xF8) : 1) n++; }); const share = Math.min(1, pic / A);
  return {k:share > 0.45 ? n < 60 ? "scan" : "both" : n >= 12 ? "lines" : share > 0.15 && n < 60 ? "scan" : n ? "lines" : "none", n, share, px};
}

// ── 2. the lines put together again ──────────────────────────────────────────
// Runs in a worker: everything it needs stands inside it.
function _pdlTidy(D, o){
  o = o || {};
  var G = D.G, T = D.T.slice(), W = D.w, H = D.h, out = [], info = {dup:0, white:0, masked:0, shx:0, dash:0, arcs:0, joined:0}, i, j, k, work = 0, LIM = o.work || 4e7;
  function box(p){ var a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for(var i = 0; i < p.length; i += 2){ if(p[i] < a) a = p[i]; if(p[i] > c) c = p[i]; if(p[i + 1] < b) b = p[i + 1]; if(p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; }
  function lum(c){ return (0.299 * (c >> 16 & 255) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255)) / 255; }
  function inP(P, x, y){ var c = false; for(var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }
  function edge(P, x, y, e){ for(var i = 0, j = P.length - 2; i < P.length; j = i, i += 2){ var dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], L = dx * dx + dy * dy, t = L ? ((x - P[j]) * dx + (y - P[j + 1]) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; if(Math.hypot(x - P[j] - t * dx, y - P[j + 1] - t * dy) <= e) return true; } return false; }
  function areaOf(p){ var a = 0; for(var i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a) / 2; }

  // ── the paper itself, and what is drawn white on it ──
  var dark = 0, A = W * H;
  for(i = 0; i < G.length; i++){ var g = G[i]; g.o = i; if(!g.k) continue; var big = 0; g.V.forEach(function(v){ big = Math.max(big, areaOf(v)); }); g.A = big; if(big > 0.8 * A){ if(lum(g.c) < 0.3) dark = 1; else if(lum(g.c) > 0.5) dark = 0; g.off = 1; } }
  var R = [], M = [];
  G.forEach(function(g){
    if(g.off) return; var wh = lum(g.c) > 0.985;
    if(!dark && wh){ if(g.k){ if(g.V.length === 1) M.push({P:g.V[0], b:box(g.V[0]), o:g.o}); } info.white++; return; }
    if(dark){ if(!g.k && wh) g.c = 0; else if(lum(g.c) < 0.12 && g.k){ if(g.V.length === 1) M.push({P:g.V[0], b:box(g.V[0]), o:g.o}); return; } }
    if(g.k){ g.b = box(g.V[0]); for(var q = 1; q < g.V.length; q++){ var e = box(g.V[q]); g.b = [Math.min(g.b[0], e[0]), Math.min(g.b[1], e[1]), Math.max(g.b[2], e[2]), Math.max(g.b[3], e[3])]; } } else g.b = box(g.v);
    if(Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]) < 0.012) return;
    R.push(g);
  });
  if(dark) T.forEach(function(t){ if(lum(t.c) > 0.985) t.c = 0; });

  // ── a table of what lies where ──
  function Table(c){ var M = new Map(); return {put:function(b, v){ var x0 = Math.floor(b[0] / c), x1 = Math.floor(b[2] / c), y0 = Math.floor(b[1] / c), y1 = Math.floor(b[3] / c); if((x1 - x0 + 1) * (y1 - y0 + 1) > 4000){ var L = M.get("*"); if(!L) M.set("*", L = []); L.push(v); return; } for(var x = x0; x <= x1; x++) for(var y = y0; y <= y1; y++){ var k = x * 65536 + y, A = M.get(k); if(!A) M.set(k, A = []); A.push(v); } },
    at:function(b){ var S = new Set(), L = M.get("*"); if(L) L.forEach(function(v){ S.add(v); }); var x0 = Math.floor(b[0] / c), x1 = Math.floor(b[2] / c), y0 = Math.floor(b[1] / c), y1 = Math.floor(b[3] / c); for(var x = x0; x <= x1; x++) for(var y = y0; y <= y1; y++){ var A = M.get(x * 65536 + y); if(A) for(var i = 0; i < A.length; i++) S.add(A[i]); } work += S.size; return S; }}; }

  // ── what lies under a white mask is not seen on the paper, and is left out ──
  if(M.length && M.length < 20000){
    var TB = Table(8); R.forEach(function(g){ TB.put(g.b, g); });
    for(i = 0; i < M.length && work < LIM; i++){
      var m = M[i], P = m.P; if(m.b[2] - m.b[0] < 0.2 || m.b[3] - m.b[1] < 0.2) continue;
      TB.at(m.b).forEach(function(g){
        if(g.off || g.o > m.o || g.b[2] < m.b[0] || g.b[0] > m.b[2] || g.b[3] < m.b[1] || g.b[1] > m.b[3]) return;
        var V = g.k ? g.V : [g.v], all = true, any = false; work += P.length;
        for(var a = 0; a < V.length && (all || !any); a++) for(var q = 0; q < V[a].length; q += 2){ var x = V[a][q], y = V[a][q + 1], n = inP(P, x, y) || edge(P, x, y, 0.03); if(n) any = true; else all = false; }
        if(all && !(g.k === 0 && V[0].length >= 4 && onRim(P, V[0], g.z))){ g.off = 1; info.masked++; return; }
        if(g.k || g.z || g.cv || g.v.length !== 4) return;
        // a line that runs under the mask: the parts beside it stay
        var ax = g.v[0], ay = g.v[1], dx = g.v[2] - ax, dy = g.v[3] - ay, TT = [0, 1];
        for(var s = 0, c = P.length - 2; s < P.length; c = s, s += 2){ var ex = P[s] - P[c], ey = P[s + 1] - P[c + 1], d = dx * ey - dy * ex; if(Math.abs(d) < 1e-12) continue; var t = ((P[c] - ax) * ey - (P[c + 1] - ay) * ex) / d, u = ((P[c] - ax) * dy - (P[c + 1] - ay) * dx) / d; if(t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1) TT.push(t); }
        if(TT.length < 3) return; TT.sort(function(a, b){ return a - b; }); var K = [], gone = false;
        for(s = 0; s + 1 < TT.length; s++){ if(TT[s + 1] - TT[s] < 1e-6) continue; var h = (TT[s] + TT[s + 1]) / 2, X = ax + dx * h, Y = ay + dy * h; if(inP(P, X, Y) && !edge(P, X, Y, 0.03)){ gone = true; continue; } var z = K[K.length - 1]; if(z && Math.abs(z[1] - TT[s]) < 1e-6) z[1] = TT[s + 1]; else K.push([TT[s], TT[s + 1]]); }
        if(!gone) return; if(!K.length){ g.off = 1; info.masked++; return; }
        K.forEach(function(q, e){ var v = [ax + dx * q[0], ay + dy * q[0], ax + dx * q[1], ay + dy * q[1]]; if(!e){ g.v = v; g.b = box(v); } else { var N = {k:0, v:v, z:0, c:g.c, w:g.w, d:g.d, l:g.l, o:g.o, b:box(v)}; R.push(N); TB.put(N.b, N); } });
      });
    }
    R = R.filter(function(g){ return !g.off; });
  }
  function onRim(P, v, z){ var n = v.length >> 1, m = z ? n : n - 1; for(var i = 0; i < m; i++){ var j = (i + 1) % n; if(!edge(P, (v[2 * i] + v[2 * j]) / 2, (v[2 * i + 1] + v[2 * j + 1]) / 2, 0.06)) return false; } return true; }

  // ── the same line drawn twice ──
  var seen = new Set();
  R = R.filter(function(g){
    var V = g.k ? g.V : [g.v], s = g.k + "|" + g.l + "|", n = 0; V.forEach(function(v){ n += v.length; }); if(n > 400) return true;
    if(!g.k && g.v.length === 4){ var a = g.v, f = a[0] < a[2] || (a[0] === a[2] && a[1] <= a[3]) ? [0, 1, 2, 3] : [2, 3, 0, 1]; s += f.map(function(q){ return Math.round(a[q] * 50); }).join(","); }
    else V.forEach(function(v){ for(var q = 0; q < v.length; q++) s += Math.round(v[q] * 50) + ","; s += ";"; });
    if(seen.has(s)){ info.dup++; return false; } seen.add(s); return true;
  }); seen = null;

  // ── AutoCAD's own lettering (SHX fonts) is drawn in lines; the words stand beside it as notes ──
  if(D.N.length){
    var TS = Table(6); R.forEach(function(g){ if(!g.k && Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]) < 40) TS.put(g.b, g); });
    D.N.slice().sort(function(a, b){ return (a.b[2] - a.b[0]) * (a.b[3] - a.b[1]) - (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]); }).forEach(function(n){
      var e = 0.35, b = [n.b[0] - e, n.b[1] - e, n.b[2] + e, n.b[3] + e], L = [], by = new Map(); TS.at(b).forEach(function(g){ if(!g.off && g.b[0] >= b[0] && g.b[1] >= b[1] && g.b[2] <= b[2] && g.b[3] <= b[3]){ L.push(g); var k = g.l + "|" + g.c; by.set(k, (by.get(k) || 0) + 1); } });
      if(!L.length) return; var top = [...by].sort(function(a, b){ return b[1] - a[1]; })[0][0]; L = L.filter(function(g){ return g.l + "|" + g.c === top; });
      // along which way it is written: of all directions, the one that gives the strip its least height
      var X = [], wd = n.b[2] - n.b[0], ht = n.b[3] - n.b[1], best = null, len = n.s.length; L.forEach(function(g){ for(var q = 0; q < g.v.length; q += 2) X.push(g.v[q], g.v[q + 1]); });
      function strip(d){ var c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180), a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity; for(var q = 0; q < X.length; q += 2){ var u = X[q] * c + X[q + 1] * s, v = -X[q] * s + X[q + 1] * c; if(u < a0) a0 = u; if(u > a1) a1 = u; if(v < c0) c0 = v; if(v > c1) c1 = v; } return {d:d, a0:a0, a1:a1, c0:c0, c1:c1, h:c1 - c0, w:a1 - a0}; }
      if(len < 3) best = strip(len === 2 && ht > 1.35 * wd ? 90 : 0);
      else { var z0 = strip(0), z9 = strip(90); best = z9.h < z0.h ? z9 : z0; for(var d = -85; d <= 85; d += 5){ var z = strip(d); if(z.h < 0.8 * best.h) best = z; } if(best.d % 90){ for(var f = best.d - 5; f <= best.d + 5; f += 0.5){ var y = strip(f); if(y.h < best.h) best = y; } } }
      var low = /[gjpqy,;()\[\]{}|\/\\@$]/.test(n.s) ? 1 : 0, up = /[^gjpqyacemnorsuvwxz.,;:\-_ ]/.test(n.s) ? 1 : 0, h = best.h / ((up ? 1 : 0.68) + (low ? 0.3 : 0)); if(!(h > 0.2)) return;
      var c = Math.cos(best.d * Math.PI / 180), s = Math.sin(best.d * Math.PI / 180), cb = best.c0 + (low ? 0.3 * h : 0); L.forEach(function(g){ g.off = 1; }); info.shx++;
      T.push({s:n.s, x:best.a0 * c - cb * s, y:best.a0 * s + cb * c, h:h, r:best.d, w:best.w, c:L[0].c, l:L[0].l, shx:1});
    });
    R = R.filter(function(g){ return !g.off; });
  }

  // ── pieces that run on into one another: one line, or one curve ──
  var F = [], Q = [];
  R.forEach(function(g){ if(g.k) F.push(g); else Q.push(g); });
  (function(){
    var U = 0.02, N = new Map(), nk = function(x, y){ return Math.round(x / U) + "," + Math.round(y / U); };
    var open = Q.filter(function(g){ return !g.z && !(g.v.length > 4 && !g.cv && g.v.length < 8); });
    open.forEach(function(g){ var n = g.v.length, s = "|" + g.l + "|" + g.c + "|" + Math.round(g.w * 100) + "|" + (g.d ? 1 : 0); g.sk = s; [0, 1].forEach(function(e){ var k = nk(g.v[e ? n - 2 : 0], g.v[e ? n - 1 : 1]) + s, A = N.get(k); if(!A) N.set(k, A = []); A.push([g, e]); }); });
    function near(g, e){ // the one other end here, or null
      var n = g.v.length, x = g.v[e ? n - 2 : 0], y = g.v[e ? n - 1 : 1], X = Math.round(x / U), Y = Math.round(y / U), hit = null, c = 0;
      for(var a = -1; a < 2; a++) for(var b = -1; b < 2; b++){ var A = N.get((X + a) + "," + (Y + b) + g.sk); if(A) for(var q = 0; q < A.length; q++){ var h = A[q]; if(h[0].off || (h[0] === g && h[1] === e)) continue; var m = h[0].v.length, d = Math.hypot(h[0].v[h[1] ? m - 2 : 0] - x, h[0].v[h[1] ? m - 1 : 1] - y); if(d <= U * 1.2){ c++; hit = h; } } }
      return c === 1 && hit[0] !== g ? hit : null;
    }
    function dir(v, e){ var n = v.length; return e ? [v[n - 2] - v[n - 4], v[n - 1] - v[n - 3]] : [v[0] - v[2], v[1] - v[3]]; }      // outwards at that end
    function fits(g, e, h, f){
      var a = dir(g.v, e), b = dir(h.v, f), la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]); if(!(la > 0 && lb > 0)) return 0; var cr = (a[0] * -b[1] - a[1] * -b[0]) / (la * lb), dt = -(a[0] * b[0] + a[1] * b[1]) / (la * lb); if(dt < 0.7) return 0;
      var off = Math.abs(cr) * Math.min(la, lb); if(Math.abs(cr) < 0.02 && off < 0.02) return 1;                       // straight on
      return Math.abs(cr) < 0.6 && la < 7 && lb < 7 && la < 3.2 * lb && lb < 3.2 * la && off < 1.2 ? 2 : 0;            // round a curve, in short steps
    }
    open.forEach(function(g){
      if(g.off) return;
      for(var e = 0; e < 2; e++) for(var n = 0; n < 4000; n++){
        var h = near(g, e); if(!h) break; var t = fits(g, e, h[0], h[1]); if(!t) break; var v = h[0].v.slice(), w = g.v; h[0].off = 1; info.joined++;
        if((e === 1) === (h[1] === 1)){ var r = []; for(var q = v.length - 2; q >= 0; q -= 2) r.push(v[q], v[q + 1]); v = r; }
        if(e){ if(t === 1){ w.length -= 2; g.v = w.concat(v.slice(2)); } else g.v = w.concat(v.slice(2)); } else { v.length -= 2; g.v = t === 1 ? v.concat(w.slice(2)) : v.concat(w); }
        if(h[0].cv || t === 2) g.cv = 1; g.j = 1;
        var m = g.v.length, K = nk(g.v[e ? m - 2 : 0], g.v[e ? m - 1 : 1]) + g.sk, B = N.get(K); if(B) B.push([g, e]); else N.set(K, [[g, e]]);
        if(m >= 8 && Math.hypot(g.v[0] - g.v[m - 2], g.v[1] - g.v[m - 1]) < U){ g.z = 1; g.v.length -= 2; return; }
      }
      if(g.j) g.b = box(g.v);
    });
    Q = Q.filter(function(g){ return !g.off; });
  })();

  // ── dashes drawn one by one: one line with its line type ──
  (function(){
    var E = new Map(), u = 0.05, ek = function(x, y){ return Math.round(x / u) + "," + Math.round(y / u); };
    Q.forEach(function(g){ var v = g.v, n = v.length; for(var q = 0; q < n; q += 2){ if(q && q < n - 2 && n > 40) continue; var k = ek(v[q], v[q + 1]); E.set(k, (E.get(k) || 0) + 1); } });
    function met(x, y){ var X = Math.round(x / u), Y = Math.round(y / u), c = 0; for(var a = -1; a < 2; a++) for(var b = -1; b < 2; b++) c += E.get((X + a) + "," + (Y + b)) || 0; return c > 1; }
    Q.forEach(function(g, z){
      if(g.v.length !== 4 || g.d || g.z) return; var v = g.v, dx = v[2] - v[0], dy = v[3] - v[1], L = Math.hypot(dx, dy); if(!(L > 0.015 && L < 30)) return;
      g.L = L; if(L < 0.25) { g.dot = 1; }
      var th = Math.atan2(dy, dx); if(th < -1e-4) th += Math.PI; if(th >= Math.PI - 1e-4) th -= Math.PI; g.th = th;
    });
    // from one stroke to the next along the line that they make together, as long as the gaps are a dash's
    // kept by place, by kind (layer, colour, width) and by direction: of a page full of lines only the few that can go on are looked at
    var ET = new Map(), ec = 3, KS = new Map(), DB = 60, cell = function(x, y, kn, b){ return ((Math.floor(x / ec) + 4096) * 16384 + Math.floor(y / ec) + 4096) * 65536 + (kn * (DB + 1) + b) % 65536; }, put = function(g, e){ var k = cell(g.v[2 * e], g.v[2 * e + 1], g.ks, g.dot ? DB : Math.min(DB - 1, Math.floor(g.th / Math.PI * DB))), A = ET.get(k); if(!A) ET.set(k, A = []); A.push([g, e]); };
    var strokes = Q.filter(function(g){ return g.L != null; }); strokes.forEach(function(g){ var n = "|" + g.l + "|" + g.c + "|" + Math.round(g.w * 100), i = KS.get(n); if(i === undefined) KS.set(n, i = KS.size); g.ks = i; put(g, 0); put(g, 1); });
    function next(ex, ey, ux, uy, ks, used){
      var best = null, bd = 9.01, th = Math.atan2(uy, ux); if(th < 0) th += Math.PI; if(th >= Math.PI) th -= Math.PI; var tb = Math.min(DB - 1, Math.floor(th / Math.PI * DB)), TB = [tb, (tb + 1) % DB, (tb + DB - 1) % DB, DB];
      for(var t = 0, lx = NaN, ly = NaN, mx = NaN, my = NaN; t <= 9.2; t += 0.5){ if(best && t > bd + 0.6) break; for(var sd = -1; sd < 2; sd += 2){ var X = ex + ux * t - uy * 0.2 * sd, Y = ey + uy * t + ux * 0.2 * sd, cx = Math.floor(X / ec), cy = Math.floor(Y / ec); if((cx === lx && cy === ly) || (cx === mx && cy === my)) continue; mx = lx; my = ly; lx = cx; ly = cy; for(var tq = 0; tq < 4; tq++){ var A = ET.get(cell(X, Y, ks, TB[tq])); if(!A) continue;
        for(var q = 0; q < A.length; q++){ var g = A[q][0], e = A[q][1]; if(g.off || used.has(g)) continue; var dx = g.v[2 * e] - ex, dy = g.v[2 * e + 1] - ey, f = dx * ux + dy * uy; if(f < 0.12 || f >= bd) continue; if(Math.abs(-dx * uy + dy * ux) > 0.06 + 0.004 * f) continue; var o = 1 - e, hx = g.v[2 * o] - ex, hy = g.v[2 * o + 1] - ey, h = hx * ux + hy * uy; if(h < f - 0.01 || Math.abs(-hx * uy + hy * ux) > 0.06 + 0.004 * h + (g.dot ? 0.1 : 0)) continue; bd = f; best = [g, e]; } } } }
      return best;
    }
    strokes.slice().sort(function(a, b){ return b.L - a.L; }).forEach(function(g0){
      if(g0.off || g0.dot || g0.was) return; var used = new Set([g0]), R1 = [[g0, 0]], A0 = [g0.v[0], g0.v[1]], B0 = [g0.v[2], g0.v[3]];
      [1, 0].forEach(function(fw){ for(var n = 0; n < 5000; n++){ var d = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) || 1, ux = (B0[0] - A0[0]) / d * (fw ? 1 : -1), uy = (B0[1] - A0[1]) / d * (fw ? 1 : -1), E0 = fw ? B0 : A0, h = next(E0[0], E0[1], ux, uy, g0.ks, used); if(!h) break; used.add(h[0]); var o = 1 - h[1], P = [h[0].v[2 * o], h[0].v[2 * o + 1]]; if(fw){ R1.push([h[0], h[1]]); B0 = P; } else { R1.unshift([h[0], o]); A0 = P; } } });
      if(R1.length < 3){ g0.was = 1; return; }
      var L = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), ux = (B0[0] - A0[0]) / L, uy = (B0[1] - A0[1]) / L, P = R1.map(function(q){ var v = q[0].v, a = (v[0] - A0[0]) * ux + (v[1] - A0[1]) * uy, b = (v[2] - A0[0]) * ux + (v[3] - A0[1]) * uy; q[0].was = 1; return {g:q[0], a:Math.min(a, b), b:Math.max(a, b), dot:q[0].dot}; });
      for(var s = 0; s + 2 < P.length;){ var e = run(P, s, A0, ux, uy); s = e > s ? e : s + 1; }
    });
    // the longest stretch from stroke s on that repeats one step; gives where it ends, or s
    function run(P, s, A0, ux, uy){
      var N = P.length, len = P.map(function(q){ return q.b - q.a; }), gap = function(i){ return P[i + 1].a - P[i].b; }, tol = function(v){ return 0.09 + 0.06 * v; }, best = 0, bp = 0;
      for(var per = 1; per <= 6; per++){
        var n = s + per + 1; for(; n < N; n++){ var g1 = n - 1, l1 = n - 1; if(g1 - per >= s && Math.abs(gap(g1) - gap(g1 - per)) > tol(gap(g1 - per))) break; if(l1 - per > s && Math.abs(len[l1] - len[l1 - per]) > tol(len[l1 - per])) break; }
        // the last one may be cut short, never longer
        if(n - s >= Math.max(3, 2 * per + 1) && n > best){ if(n - 1 - per > s && len[n - 1] > len[n - 1 - per] + tol(len[n - 1 - per])) n--; if(n - s >= Math.max(3, 2 * per + 1) && n > best){ best = n; bp = per; } }
      }
      if(!best) return s; var mg = 0, ml = 0; for(var i = 0; i < bp; i++){ mg = Math.max(mg, gap(s + i)); ml = Math.max(ml, len[Math.min(best - 2, s + i + 1)]); } if(best - s === 3 && Math.abs(len[s] - len[s + 1]) > tol(len[s + 1]) && len[s] > len[s + 1]) return s; if(mg > 0.95 * ml + 0.3 || mg > 7) return s;
      // a wall broken by windows of one size ends at a reveal; a dash ends in the open
      var at = function(x){ return [A0[0] + ux * x, A0[1] + uy * x]; }, free = 0, ends = 0; for(i = s; i < best; i++) [P[i].a, P[i].b].forEach(function(x, e){ if((i === s && !e) || (i === best - 1 && e)) return; ends++; var q = at(x); if(!met(q[0], q[1])) free++; }); if(free < 0.7 * ends) return s;
      var pat = []; for(i = 0; i < bp; i++){ var a = Math.min(s + i + 1, best - 2); pat.push(P[a].dot || len[a] < 0.12 ? 0 : len[a], -gap(a)); }
      var g = P[s].g, q0 = at(P[s].a), q1 = at(P[best - 1].b); for(i = s + 1; i < best; i++) P[i].g.off = 1; g.v = [q0[0], q0[1], q1[0], q1[1]]; g.d = pat.map(Math.abs); g.pat = pat; g.b = box(g.v); info.dash++; return best;
    }
    Q = Q.filter(function(g){ return !g.off; });
  })();

  // ── arcs and circles ──
  function circle(p, a, b, n){ // the circle through the points a … b (least squares), or null
    var m = b - a + 1, mx = 0, my = 0, q; for(q = a; q <= b; q++){ mx += p[2 * (q % n)]; my += p[2 * (q % n) + 1]; } mx /= m; my /= m;
    var suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0; for(q = a; q <= b; q++){ var u = p[2 * (q % n)] - mx, v = p[2 * (q % n) + 1] - my; suu += u * u; suv += u * v; svv += v * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u; }
    var d = 2 * (suu * svv - suv * suv); if(Math.abs(d) < 1e-14) return null; var uc = (svv * (suuu + suvv) - suv * (svvv + svuu)) / d, vc = (suu * (svvv + svuu) - suv * (suuu + suvv)) / d;
    return [mx + uc, my + vc, Math.sqrt(uc * uc + vc * vc + (suu + svv) / m)];
  }
  function good(p, a, b, n, K){ var e = Math.max(0.035, 0.004 * K[2]); for(var q = a; q <= b; q++) if(Math.abs(Math.hypot(p[2 * (q % n)] - K[0], p[2 * (q % n) + 1] - K[1]) - K[2]) > e) return false; return true; }
  function sweep(p, a, b, n, K){ var s = 0, mx = 0; for(var q = a; q < b; q++){ var w = Math.atan2(p[2 * ((q + 1) % n) + 1] - K[1], p[2 * ((q + 1) % n)] - K[0]) - Math.atan2(p[2 * (q % n) + 1] - K[1], p[2 * (q % n)] - K[0]); while(w > Math.PI) w -= 2 * Math.PI; while(w < -Math.PI) w += 2 * Math.PI; s += w; mx = Math.max(mx, Math.abs(w)); } return [s, mx]; }
  function bends(p, n, z){ // [[a, b, circle, sweep]] the arcs along a line
    var m = z ? n : n - 1, dr = [], ln = [], L = [], i, j; if(m < 4) return L;
    for(i = 0; i < m; i++){ var dx = p[2 * ((i + 1) % n)] - p[2 * i], dy = p[2 * ((i + 1) % n) + 1] - p[2 * i + 1]; ln.push(Math.hypot(dx, dy)); dr.push(Math.atan2(dy, dx)); }
    function turn(i){ var d = dr[i + 1] - dr[i]; while(d > Math.PI) d -= 2 * Math.PI; while(d < -Math.PI) d += 2 * Math.PI; return d; }
    for(i = 0; i < m - 2;){
      var t = turn(i), s = t > 0 ? 1 : -1; if(!(Math.abs(t) > 0.01 && Math.abs(t) < 0.8)){ i++; continue; }
      j = i + 1; while(j < m - 1){ var q = turn(j); if(q * s < 0.006 || Math.abs(q) > 0.8) break; j++; }
      var a = i, b = j, mid = ln.slice(i, j + 1).sort(function(x, y){ return x - y; })[(j - i) >> 1]; while(b - a >= 3 && ln[a] > 1.8 * mid) a++; while(b - a >= 3 && ln[b] > 1.8 * mid) b--;
      if(b - a >= 2){ var K = circle(p, a, b + 1, n); if(K && K[2] < 3000 && good(p, a, b + 1, n, K)){ var w = sweep(p, a, b + 1, n, K); if(w[1] < 0.85 && Math.abs(w[0]) > 0.12 && K[2] * (1 - Math.cos(Math.min(Math.PI, Math.abs(w[0]) / 2))) > 0.08) L.push([a, b + 1, K, w[0]]); } }
      i = Math.max(j, i + 1);
    }
    return L;
  }
  function deg(a){ a = a * 180 / Math.PI; return a < 0 ? a + 360 : a; }
  function put(t, g, x){ x.t = t; x.l = g.l; x.c = g.c; x.w = g.w || 0; if(g.d) x.d = g.pat || g.d; x.o = g.o; out.push(x); }
  function plain(p, n, z){ // points that lie on the straight between their neighbours are not needed
    var v = [], i; for(i = 0; i < n; i++){ var x = p[2 * i], y = p[2 * i + 1], m = v.length; if(m >= 2 && Math.hypot(x - v[m - 2], y - v[m - 1]) < 0.004) continue; if(m >= 4){ var ax = v[m - 4], ay = v[m - 3], dx = x - ax, dy = y - ay, L = Math.hypot(dx, dy), bx = v[m - 2] - ax, by = v[m - 1] - ay; if(L > 0 && Math.abs(bx * dy - by * dx) / L < 0.004 && (bx * dx + by * dy) / L > 0 && (bx * dx + by * dy) / L < L) v.length -= 2; } v.push(x, y); }
    if(z && v.length > 6 && Math.hypot(v[0] - v[v.length - 2], v[1] - v[v.length - 1]) < 0.004) v.length -= 2; return v;
  }
  Q.forEach(function(g){
    var p = g.v, n = p.length >> 1, z = g.z ? 1 : 0, K, s;
    if(n === 2) return put("L", g, {v:p, b:g.b});
    if(n >= 6){
      K = circle(p, 0, z ? n : n - 1, n);
      if(K && K[2] < 3000 && good(p, 0, z ? n - 1 : n - 1, n, K)){ s = sweep(p, 0, z ? n : n - 1, n, K);
        if(z && Math.abs(Math.abs(s[0]) - 2 * Math.PI) < 0.05 && s[1] < 0.85){ info.arcs++; return put("C", g, {x:K[0], y:K[1], r:K[2], b:g.b}); }
        if(!z && s[1] < 0.85 && Math.abs(s[0]) > 0.12 && Math.abs(s[0]) < 2 * Math.PI - 0.02 && K[2] * (1 - Math.cos(Math.min(Math.PI, Math.abs(s[0]) / 2))) > 0.08){ info.arcs++; var a0 = Math.atan2(p[1] - K[1], p[0] - K[0]), a1 = Math.atan2(p[2 * n - 1] - K[1], p[2 * n - 2] - K[0]); return put("A", g, {x:K[0], y:K[1], r:K[2], a0:deg(s[0] > 0 ? a0 : a1), a1:deg(s[0] > 0 ? a1 : a0), sw:Math.abs(s[0]), b:g.b}); } }
    }
    var L = n >= 5 ? bends(p, n, z) : [];
    if(!L.length){ var v = plain(p, n, z); if(v.length < 4) return; if(v.length === 4) return put("L", g, {v:v, b:g.b}); return put("P", g, {v:v, z:z, b:g.b}); }
    // a line with arcs in it: each arc as one step with its bulge
    var V = [], U = [], at = 0, arcs = []; L.sort(function(a, b){ return a[0] - b[0]; });
    for(var i = 0; i < n;){ var A1 = L[at]; if(A1 && i === A1[0]){ V.push(p[2 * i], p[2 * i + 1]); U.push(Math.tan(A1[3] / 4)); arcs.push({x:A1[2][0], y:A1[2][1], r:A1[2][2], sw:Math.abs(A1[3])}); i = A1[1]; at++; if(i >= n) break; if(L[at] && L[at][0] === i) continue; if(i === n - 1 && !z || i < n){ V.push(p[2 * i], p[2 * i + 1]); U.push(0); i++; } } else { V.push(p[2 * i], p[2 * i + 1]); U.push(0); i++; } }
    info.arcs += arcs.length; put("P", g, {v:V, u:U, z:z, b:g.b, arcs:arcs});
  });

  // ── fills: a thin one is a line that the plotter drew as an outline ──
  F.forEach(function(g){
    if(g.V.length === 1){ var v = g.V[0], n = v.length >> 1; if(n === 4 || n === 5){ v = plain(v, n, 1); n = v.length >> 1; }
      if(n === 4){ var e = [0, 1, 2, 3].map(function(i){ return Math.hypot(v[2 * ((i + 1) % 4)] - v[2 * i], v[2 * ((i + 1) % 4) + 1] - v[2 * i + 1]); }), a = e[0] + e[2] > e[1] + e[3] ? 0 : 1, w = (e[1 - a] + e[(3 - a) % 4]) / 2, l = (e[a] + e[a + 2]) / 2;
        if(w < 1 && l > 3 * w && l > 0.6 && Math.abs(e[a] - e[a + 2]) < 1.2 * w + 0.05){ var q = function(i){ i = (i + 4) % 4; return [v[2 * i], v[2 * i + 1]]; }, P1 = q(a), P2 = q(a + 1), P3 = q(a + 2), P4 = q(a + 3); return put("B", g, {V:[v], v:[(P1[0] + P4[0]) / 2, (P1[1] + P4[1]) / 2, (P2[0] + P3[0]) / 2, (P2[1] + P3[1]) / 2], bw:w, b:g.b}); } }
      return put("F", g, {V:[v], A:areaOf(v), b:g.b}); }
    var V = g.V.map(function(v){ return plain(v, v.length >> 1, 1); }).filter(function(v){ return v.length >= 6; }); if(V.length) put("F", g, {V:V, A:V.reduce(function(s, v){ return Math.max(s, areaOf(v)); }, 0), b:g.b});
  });
  out.sort(function(a, b){ return a.o - b.o; });
  return {w:W, h:H, no:D.no, E:out, T:T, L:D.L, I:D.I, left:D.left, info:info, dark:dark};
}
// Off the main thread when possible, as the DXF reader is (27).
function pdlTidy(D, o){
  return new Promise((res, rej) => {
    let w = null, url = null; const here = () => { try{ res(_pdlTidy(D, o)); }catch(e){ rej(e); } };
    try{ url = URL.createObjectURL(new Blob(["var core=" + _pdlTidy.toString() + ";self.onmessage=function(e){try{self.postMessage({ok:1,r:core(e.data.D,e.data.o)});}catch(x){self.postMessage({err:String(x&&x.message||x)});}};"], {type:"text/javascript"})); w = new Worker(url); }catch(e){ w = null; }
    const end = () => { try{ w.terminate(); }catch(e){} try{ URL.revokeObjectURL(url); }catch(e){} };
    if(!w){ try{ URL.revokeObjectURL(url); }catch(e){} return here(); }
    w.onmessage = e => { end(); if(e.data && e.data.ok) res(e.data.r); else here(); };
    w.onerror = e => { try{ e.preventDefault(); }catch(_){} end(); here(); };
    try{ w.postMessage({D, o:o || {}}); }catch(e){ end(); here(); }
  });
}

// ── 3. the scale ─────────────────────────────────────────────────────────────
const PDL_STD = [1, 2, 5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 125, 150, 175, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 2000, 2500, 5000];
const _pdlDig = s => String(s || "").normalize("NFKC").replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6F0)).replace(/٫/g, ".").replace(/٬/g, "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
// A dimension as it is written: {v: the number, u: metres it is worth in each unit it may be in}
function _pdlLen(s){
  s = _pdlDig(s).replace(/\s+/g, " ").trim(); let m;
  if((m = /^(\d{1,4})\s*'\s*-?\s*(?:(\d{1,2})?\s*(?:(\d{1,2})\/(\d{1,2}))?\s*(?:"|''))?$/.exec(s))) return [[(+m[1] * 12 + (+m[2] || 0) + (m[3] ? +m[3] / +m[4] : 0)) * 0.0254, "ft"]];
  m = /^[±~≈]?\s*(\d{1,3}(?:[ ,']\d{3})+|\d{1,6})(?:[.,](\d{1,3}))?\s*(mm|cm|m|مم|سم|م)?\.?$/i.exec(s); if(!m) return null;
  const v = Number(m[1].replace(/[ ,']/g, "") + (m[2] ? "." + m[2] : "")), u = {mm:"mm", cm:"cm", m:"m", "مم":"mm", "سم":"cm", "م":"m"}[String(m[3] || "").toLowerCase()]; if(!(v > 0)) return null;
  const K = {mm:0.001, cm:0.01, m:1}; if(u) return [[v * K[u], u]]; if(m[2]) return v < 400 ? [[v, "m"]].concat(v >= 20 ? [[v * 0.01, "cm"]] : []) : [[v * 0.01, "cm"], [v * 0.001, "mm"]];
  return [v >= 100 ? [v * 0.001, "mm"] : null, v >= 10 && v <= 20000 ? [v * 0.01, "cm"] : null, v <= 60 ? [v, "m"] : null].filter(Boolean);
}
// R: a tidied page. [{N, by: "dims" | "text" | "doors", n: how many say so, unit, s: the words}], the best first
function _pdlScale(R){
  const out = [], T = R.T.filter(t => !t.hid), long = Math.max(R.w, R.h);
  // what the title block says
  const say = new Map(); let nts = 0;
  T.forEach((t, i) => {
    const s = _pdlDig(t.s), key = /scale|مقياس|پێوەر|ölçek|echelle|échelle/i.test(s) || T.some((q, j) => j !== i && Math.abs(j - i) < 4 && /scale|مقياس|پێوەر|ölçek|echelle|échelle/i.test(q.s) && Math.hypot(q.x - t.x, q.y - t.y) < 45); if(/\bn\.?\s*t\.?\s*s\b|not\s+to\s+scale/i.test(s)) nts++;
    const re = /(?:^|[^\d.:\/])1\s*[:\/]\s*(\d{1,4})(?![\d.:\/])/g; let m, hit = false;
    while((m = re.exec(s))){ let N = +m[1]; if(!(N >= 1 && N <= 5000) || (m[0].includes("/") && !key)) continue; hit = true; const a = /@?\s*\b(A[0-4])\b/i.exec(s.slice(m.index)); let f = 1; if(a){ const L = {A0:1189, A1:841, A2:594, A3:420, A4:297}[a[1].toUpperCase()], g = L / long; if(Math.abs(g - 1) > 0.04) f = g; } N *= f; const k = Math.round(N * 100) / 100, q = say.get(k) || {n:0, key:0, s:m[0].replace(/^[^1]+/, "").trim(), f}; q.n += key ? 3 : 1; if(key) q.key = 1; q.h = Math.max(q.h || 0, t.h); say.set(k, q); }
    if(!hit && /مقياس/.test(s) && (m = /(\d{1,4})\s*[:\/]\s*1(?!\d)/.exec(s)) && +m[1] > 1){ const q = say.get(+m[1]) || {n:0, key:1, s:"1:" + m[1], f:1}; q.n += 3; say.set(+m[1], q); }
  });
  [...say].sort((a, b) => b[1].key - a[1].key || b[1].n - a[1].n || (b[1].h || 0) - (a[1].h || 0)).forEach(([N, q]) => out.push({N, by:"text", n:q.n, s:q.s, key:q.key, f:q.f}));
  // the written dimensions, each against the line it stands on
  const L = R.E.filter(e => e.t === "L"), c = 12, H = new Map(), put = (k, v) => { let A = H.get(k); if(!A) H.set(k, A = []); A.push(v); };
  L.forEach(e => { const v = e.v, n = Math.min(400, Math.ceil(Math.hypot(v[2] - v[0], v[3] - v[1]) / c) + 1); let was = ""; for(let i = 0; i <= n; i++){ const k = Math.floor((v[0] + (v[2] - v[0]) * i / n) / c) + "|" + Math.floor((v[1] + (v[3] - v[1]) * i / n) / c); if(k !== was) put(k, e); was = k; } });
  const V = []; let asked = 0;
  for(const t of T){
    const q = _pdlLen(t.s); if(!q || t.h > 12 || t.h < 0.5) continue; if(++asked > 1500) break; const a = t.r * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), w = t.w > 0 ? t.w : t.s.length * 0.8 * t.h, mx = t.x + ux * w / 2 - uy * t.h / 2, my = t.y + uy * w / 2 + ux * t.h / 2, S = new Set(), r = Math.ceil((3.2 * t.h + 1) / c);
    for(let i = -r; i <= r; i++) for(let j = -r; j <= r; j++) (H.get((Math.floor(mx / c) + i) + "|" + (Math.floor(my / c) + j)) || []).forEach(e => S.add(e));
    const C = []; S.forEach(e => { const v = e.v, dx = v[2] - v[0], dy = v[3] - v[1], l = Math.hypot(dx, dy); if(!(l > 1.5) || Math.abs(dx * uy - dy * ux) / l > 0.02) return; const s0 = (v[0] - mx) * ux + (v[1] - my) * uy, s1 = (v[2] - mx) * ux + (v[3] - my) * uy, sd = -(v[0] - mx) * uy + (v[1] - my) * ux, d = Math.abs(sd), lo = Math.min(s0, s1), hi = Math.max(s0, s1); if(d > 3 * t.h + 0.6) return; C.push({lo, hi, d, sd, l}); });
    // the line the number stands on, whole or broken by the number itself
    const P = C.filter(q => q.lo < 0.5 && q.hi > -0.5 && Math.abs(q.lo + q.hi) < 0.5 * q.l).map(q => ({l:q.l, lo:q.lo, hi:q.hi, d:q.d, sd:q.sd, e:Math.abs(q.lo + q.hi) / q.l}));
    C.forEach(p => C.forEach(q => { if(p !== q && Math.abs(p.sd - q.sd) < 0.06 && p.hi < 0 && q.lo > 0 && p.hi > -w - t.h && q.lo < w + t.h) P.push({l:q.hi - p.lo, lo:p.lo, hi:q.hi, d:p.d, sd:p.sd, e:Math.abs(q.hi + p.lo) / (q.hi - p.lo)}); }));
    // dimensions in a chain, drawn end to end, are one line by now: each reaches from tick to tick, or from extension line to extension
    // line. An axis may cross in between, so the two ends are those with the number in the middle
    C.forEach(q => { if(q.d > 1.6 * t.h + 0.6 || q.lo > 0 || q.hi < 0) return; const side = sg => { const lim = sg < 0 ? -q.lo : q.hi, K = new Set(), A = []; for(let a = 0; a <= Math.min(lim + c, 720); a += c){ if(A.filter(v => v < a - c).length > 7) break; const x = mx + ux * sg * a - uy * q.sd, y = my + uy * sg * a + ux * q.sd; for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) (H.get((Math.floor(x / c) + i) + "|" + (Math.floor(y / c) + j)) || []).forEach(e => { if(K.has(e)) return; K.add(e);
        const v = e.v, dx = v[2] - v[0], dy = v[3] - v[1], l = Math.hypot(dx, dy), al = (dx * ux + dy * uy) / l, pn = (-dx * uy + dy * ux) / l; if(!(l > 0.4) || Math.abs(pn) < 0.5) return; const n0 = -(v[0] - mx) * uy + (v[1] - my) * ux - q.sd, f = -n0 / (pn * l); if(f < -0.3 / l || f > 1 + 0.3 / l) return; const z = sg * ((v[0] - mx) * ux + (v[1] - my) * uy + al * l * f); if(z > 0.3 * w && z < lim + 0.3) A.push(z); }); } return A; }, A = side(-1), B = side(1);
      const Z = []; A.forEach(a => B.forEach(b => { const l = a + b, e = Math.abs(b - a) / l; if(l > 1.5 && l < q.l - 0.5 && e < 0.06 && !Z.some(z => Math.abs(z.l - l) < 0.05)) Z.push({l, lo:-a, hi:b, d:q.d, sd:q.sd, e}); })); Z.sort((p, q) => p.e * p.l - q.e * q.l); P.push(...Z.slice(0, 2)); });
    P.sort((p, q) => (p.d + 6 * p.e * t.h) - (q.d + 6 * q.e * t.h)); P.slice(0, 2).forEach((p, z) => {
      // the line often stops short of what it measures, at its arrows: the extension lines that cross it there say how long it is
      const X = (lo, hi) => { const at = (s, sg) => { const x = mx + ux * s - uy * p.sd, y = my + uy * s + ux * p.sd, K = new Set(); for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) (H.get((Math.floor(x / c) + i) + "|" + (Math.floor(y / c) + j)) || []).forEach(e => K.add(e)); let best = null; K.forEach(e => { const v = e.v, dx = v[2] - v[0], dy = v[3] - v[1], l = Math.hypot(dx, dy); if(!(l > 0.4) || Math.abs(dx * ux + dy * uy) / l > 0.02) return; const u0 = (v[0] - mx) * ux + (v[1] - my) * uy, d0 = -(v[0] - mx) * uy + (v[1] - my) * ux, d1 = -(v[2] - mx) * uy + (v[3] - my) * ux, g = (u0 - s) * sg; if(g < -0.25 || g > 4.5 || Math.min(d0, d1) > p.sd + 0.15 || Math.max(d0, d1) < p.sd - 0.15) return; if(best === null || g < best) best = g; }); return best; }, a = at(lo, -1), b = at(hi, 1); return a !== null && b !== null ? hi - lo + Math.max(0, a) + Math.max(0, b) : 0; };
      const full = X(p.lo, p.hi); q.forEach(([m, u]) => { V.push({N:m * 1000 / p.l, u, w:(z ? 0.5 : 1) * (full && full - p.l > 0.3 ? 0.55 : 1), t:t.s, l:p.l, k:t}); if(full && full - p.l > 0.05) V.push({N:m * 1000 / full, u, w:z ? 0.5 : 1, t:t.s, l:full, k:t}); }); });
  }
  const votes = V.filter(q => q.N >= 0.5 && q.N <= 20000).sort((a, b) => a.N - b.N), best = {};
  ["mm", "cm", "m", "ft"].forEach(u => { const A = votes.filter(q => q.u === u); let b = null; for(let i = 0, j = 0; i < A.length; i++){ while(A[i].N > A[j].N * 1.016) j++; let s = 0; const K = new Set(), D2 = new Set(); for(let z = j; z <= i; z++){ s += A[z].w; K.add(A[z].k); D2.add(A[z].t); } if(!b || s > b.s) b = {s, n:K.size, df:D2.size, A:A.slice(j, i + 1)}; } if(b && b.n >= 3 && b.df >= 2){ const M = b.A.map(q => q.N).sort((p, q) => p - q), W2 = b.A.slice().sort((p, q) => q.l - p.l).slice(0, 12).map(q => q.N).sort((p, q) => p - q); b.N = W2[W2.length >> 1] || M[M.length >> 1]; best[u] = b; } });
  // the doors: their leaves are 0.6 to 1.2 m wide
  const A = []; R.E.forEach(e => { if(e.t === "A" && e.sw > 1.35 && e.sw < 1.78) A.push(e.r); else if(e.arcs) e.arcs.forEach(q => { if(q.sw > 1.35 && q.sw < 1.78) A.push(q.r); }); }); const dr = A.filter(r => r > 1.2 && r < 60).sort((a, b) => a - b); let door = null;
  for(let i = 0, j = 0; i < dr.length; i++){ while(dr[i] > dr[j] * 1.5) j++; if(!door || i - j + 1 > door.n) door = {n:i - j + 1, r:dr[(i + j) >> 1]}; }
  const fits = N => door && door.n >= 2 ? door.r * N / 1000 > 0.55 && door.r * N / 1000 < 1.35 : null, near = N => PDL_STD.reduce((a, b) => Math.abs(Math.log(b / N)) < Math.abs(Math.log(a / N)) ? b : a);
  const said = out.slice(), D1 = Object.keys(best).map(u => { const b = best[u], N = b.N, st = near(N), sz = long * N / 1000; let p = b.s; if(Math.abs(st / N - 1) < 0.012) p *= 1.5; if(said.some(q => Math.abs(q.N / N - 1) < 0.02)) p *= 3; const f = fits(N); if(f === true) p *= 2.5; if(f === false) p *= 0.15; if(sz < 4 || sz > 4000) p *= 0.1; if(N < 15 || N > 2500) p *= 0.4; return {N:Math.abs(st / N - 1) < 0.006 ? st : Math.round(N * 100) / 100, by:"dims", n:b.n, unit:u, p, door:door && door.n >= 2 ? door.r * N / 1000 : 0}; }).sort((a, b) => b.p - a.p);
  if(D1.length) out.unshift(D1[0]);
  if(door && door.n >= 2){ const S = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500].map(N => ({N, w:door.r * N / 1000})).filter(q => q.w >= 0.6 && q.w <= 1.25).sort((a, b) => Math.abs(Math.log(a.w / 0.9)) - Math.abs(Math.log(b.w / 0.9))); if(S.length) out.push({N:S[0].N, by:"doors", n:door.n, door:S[0].w}); }
  out.forEach(q => { q.door = door && door.n >= 2 ? door.r * q.N / 1000 : 0; }); out.nts = nts; return out;
}

// ── 4. the objects of an AutoCAD plan (35) ───────────────────────────────────
const PDL_NM = [[0x000000, "black"], [0x808080, "grey"], [0xC0C0C0, "pale grey"], [0xFF0000, "red"], [0x00A000, "green"], [0x0000FF, "blue"], [0xFFFF00, "yellow"], [0x00FFFF, "cyan"], [0xFF00FF, "magenta"], [0xFF8000, "orange"], [0x804000, "brown"], [0x800080, "purple"]];
const _pdlHex = c => "#" + (c & 0xFFFFFF).toString(16).padStart(6, "0");
function _pdlHueNm(c){ let b = "", d = Infinity; PDL_NM.forEach(([q, n]) => { const e = Math.hypot((q >> 16 & 255) - (c >> 16 & 255), (q >> 8 & 255) - (c >> 8 & 255), (q & 255) - (c & 255)); if(e < d){ d = e; b = n; } }); return d < 75 ? b : _pdlHex(c).toUpperCase(); }
const _pdlLw = w => [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211].reduce((a, b) => Math.abs(b - w * 100) < Math.abs(a - w * 100) ? b : a);
// The layer of an object: the PDF's own, or, where it has none, its colour and the width of its line.
// N: the scale, which says whether a thin fill is the line of a plotter or a wall.
function pdlLayers(R, N){
  const rl = N > 0 ? N / 1000 : 0.1; if(R.lays && R.laysN === rl) return R.lays; R.laysN = rl; const F = e => e.t === "F" || (e.t === "B" && e.bw * rl >= 0.045), dot = e => e.b && Math.max(e.b[2] - e.b[0], e.b[3] - e.b[1]) < 2.6 && Math.max(e.b[2] - e.b[0], e.b[3] - e.b[1]) * rl < 0.24, fk = e => (dot(e) ? "d" : "f") + e.c, M = new Map(), NM = new Map(); R.L.forEach((l, i) => M.set("o" + i, {n:l.n, on:l.on !== false, k:0, t:0, own:1, hue:new Map()}));
  const by = new Map(); R.E.forEach(e => { if(e.l >= 0) return; const k = F(e) ? fk(e) : "s" + e.c + "|" + Math.round((e.t === "B" ? e.bw : e.w) * 20) / 20; by.set(k, (by.get(k) || 0) + 1); });
  const many = by.size > 48, lk = e => e.l >= 0 ? "o" + e.l : F(e) ? fk(e) : many ? "s" + e.c : "s" + e.c + "|" + Math.round((e.t === "B" ? e.bw : e.w) * 20) / 20;
  const get = (k, e) => { let q = M.get(k); if(!q){ const hue = _pdlHueNm(e.c), w = Math.round((e.t === "B" ? e.bw : e.w) * 20) / 20; let n = F(e) ? dot(e) ? `PDF small solid ${hue}` : `PDF solid ${hue}` : `PDF ${hue}${many ? "" : w ? ` ${w.toFixed(2)} mm` : " hairline"}`; const b = n; for(let i = 2; NM.has(n); i++) n = b + " " + i; NM.set(n, 1); M.set(k, q = {n, on:true, k:0, t:0, own:0, hue:new Map()}); } return q; };
  R.E.forEach(e => { const q = get(lk(e), e); q.k++; q.hue.set(e.c, (q.hue.get(e.c) || 0) + 1); e.L = q; });
  R.T.forEach(t => { let q; if(t.l >= 0) q = M.get("o" + t.l); else { q = M.get("t"); if(!q) M.set("t", q = {n:"PDF text", on:true, k:0, t:0, own:0, hue:new Map()}); } q.t++; q.hue.set(t.c, (q.hue.get(t.c) || 0) + 1); t.L = q; });
  R.lays = [...M.values()].filter(q => q.k || q.t); R.lays.forEach(q => { q.c = [...q.hue].sort((a, b) => b[1] - a[1])[0][0]; q.aci = dwNearestAci(_pdlHex(q.c)); if(q.c === 0) q.aci = 7; }); return R.lays;
}
// P: [{R: a tidied page, k: units of the drawing for a millimetre of paper, x, y: where its lower left corner goes, N: its scale}]
// o: {texts, keep: Set of layer names or null, wide: fills thinner than this many metres are lines}. Gives what dwCadParse gives (35).
function pdlModel(P, o){
  o = o || {}; const ents = [], lays = new Map(), LT = {}, lts = new Map(); let id = 0;
  P.forEach(p => {
    const R = p.R, k = p.k, X = v => p.x + v * k, Y = v => p.y + v * k, real = p.N > 0 ? p.N / 1000 : 0.1, pts = v => { const a = new Array(v.length); for(let i = 0; i < v.length; i += 2){ a[i] = X(v[i]); a[i + 1] = Y(v[i + 1]); } return a; }, aci = new Map();
    pdlLayers(R, p.N).forEach(q => { if(o.keep && !o.keep.has(q.n)) return; if(!lays.has(q.n)) lays.set(q.n, {n:q.n, c:q.aci, on:q.on, lock:false, lt:"", tc:q.c}); });
    const use = q => lays.has(q.n), ltype = d => { const s = d.map(v => (Math.round(Math.abs(v) * k * 1e4) / 1e4)).join(","); let n = lts.get(s); if(!n){ lts.set(s, n = "PDF_" + (lts.size + 1)); let a = d.map((v, i) => i % 2 ? -Math.abs(v) * k : Math.abs(v) * k); if(a.length % 2) a = a.concat(a.map(v => -v)); LT[n] = {p:a}; } return n; };
    const base = (t, e) => { const q = {t, id:"p" + (++id).toString(36), l:e.L.n}; if(e.c !== e.L.c){ let c = aci.get(e.c); if(c === undefined) aci.set(e.c, c = e.c === 0 ? 7 : dwNearestAci(_pdlHex(e.c))); q.c = c; q.tc = e.c; } if(e.d) q.lt = ltype(e.d); const w = e.t === "B" ? e.bw : e.w; if(w > 0) q.lw = _pdlLw(w); return q; };
    R.E.forEach(e => {
      if(!e.L || !use(e.L)) return; let q;
      if(e.t === "L"){ q = base("L", e); q.p = pts(e.v); if(e.w >= 1.2 && e.w * real >= 0.07){ q.t = "P"; q.v = q.p; delete q.p; q.w = e.w * k; } }
      else if(e.t === "P"){ q = base("P", e); q.v = pts(e.v); if(e.u && e.u.some(b => b)) q.b = e.u.slice(); if(e.z) q.z = 1; if(e.w >= 1.2 && e.w * real >= 0.07) q.w = e.w * k; }
      else if(e.t === "C"){ q = base("C", e); q.x = X(e.x); q.y = Y(e.y); q.r = e.r * k; }
      else if(e.t === "A"){ q = base("A", e); q.x = X(e.x); q.y = Y(e.y); q.r = e.r * k; q.a0 = e.a0; q.a1 = e.a1; }
      else if(e.t === "B" && e.bw * real < 0.045){ q = base("L", e); q.p = pts(e.v); }
      else { q = base("H", e); delete q.lw; q.lp = e.V.map(pts); q.pn = "SOLID"; q.sf = 1; q.ps = 1; q.pa = 0; }
      ents.push(q);
    });
    if(o.texts !== false) R.T.forEach(t => { if(!t.L || !use(t.L) || !(t.h > 0)) return; const q = base("T", {L:t.L, c:t.c, w:0, t:"T"}); q.x = X(t.x); q.y = Y(t.y); q.h = t.h * k; q.s = t.s; q.r = Math.abs(t.r) < 0.05 ? 0 : t.r; ents.push(q); });
  });
  return {ok:true, hdr:{ins:4, ver:"", lts:1}, layers:[...lays.values()], ltypes:LT, styles:{}, blocks:{}, ents, nEnt:ents.length, cut:false, skipped:{}, so:1, xref:{}, img:[]};
}

// ── 5. the same as a DXF, for the reader of files that hold several drawings (77, 80) ──
function pdlDxf(m, frames){
  const a = [], g = (c, v) => { a.push(c, v); }, N = v => String(Math.round(v * 1e4) / 1e4), T = s => String(s).replace(/[\r\n]+/g, " ");
  g(0, "SECTION"); g(2, "HEADER"); g(9, "$ACADVER"); g(1, "AC1021"); g(9, "$INSUNITS"); g(70, 4); g(9, "$LTSCALE"); g(40, 1); g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "TABLES"); g(0, "TABLE"); g(2, "LTYPE"); g(70, Object.keys(m.ltypes).length);
  Object.keys(m.ltypes).forEach(n => { const p = m.ltypes[n].p; g(0, "LTYPE"); g(2, n); g(70, 0); g(3, ""); g(72, 65); g(73, p.length); g(40, N(p.reduce((s, v) => s + Math.abs(v), 0))); p.forEach(v => { g(49, N(v)); g(74, 0); }); });
  g(0, "ENDTAB"); g(0, "TABLE"); g(2, "LAYER"); g(70, m.layers.length + 1);
  m.layers.concat(frames && frames.length ? [{n:"PDF page edge", c:8, on:true}] : []).forEach(l => { g(0, "LAYER"); g(2, T(l.n)); g(70, 0); g(62, l.on === false ? -Math.abs(l.c || 7) : l.c || 7); g(6, "CONTINUOUS"); });
  g(0, "ENDTAB"); g(0, "ENDSEC"); g(0, "SECTION"); g(2, "ENTITIES");
  (frames || []).forEach(f => { g(0, "LWPOLYLINE"); g(8, "PDF page edge"); g(90, 4); g(70, 1); [[f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]].forEach(p => { g(10, N(p[0])); g(20, N(p[1])); }); });
  const head = (t, e) => { g(0, t); g(5, e.id); g(8, T(e.l)); if(e.c != null) g(62, e.c); if(e.tc != null) g(420, e.tc); if(e.lt) g(6, e.lt); if(e.lw != null) g(370, e.lw); };
  m.ents.forEach(e => {
    if(e.t === "L"){ head("LINE", e); g(10, N(e.p[0])); g(20, N(e.p[1])); g(11, N(e.p[2])); g(21, N(e.p[3])); }
    else if(e.t === "P"){ head("LWPOLYLINE", e); g(90, e.v.length / 2); g(70, e.z ? 1 : 0); if(e.w) g(43, N(e.w)); for(let i = 0; i < e.v.length; i += 2){ g(10, N(e.v[i])); g(20, N(e.v[i + 1])); if(e.b && e.b[i / 2]) g(42, String(e.b[i / 2])); } }
    else if(e.t === "C"){ head("CIRCLE", e); g(10, N(e.x)); g(20, N(e.y)); g(40, N(e.r)); }
    else if(e.t === "A"){ head("ARC", e); g(10, N(e.x)); g(20, N(e.y)); g(40, N(e.r)); g(50, String(e.a0)); g(51, String(e.a1)); }
    else if(e.t === "T"){ head("TEXT", e); g(10, N(e.x)); g(20, N(e.y)); g(40, N(e.h)); g(1, T(e.s)); if(e.r) g(50, String(e.r)); }
    else if(e.t === "H"){ head("HATCH", e); g(2, "SOLID"); g(70, 1); g(71, 0); g(91, e.lp.length); e.lp.forEach(p => { g(92, 2); g(72, 0); g(73, 1); g(93, p.length / 2); for(let i = 0; i < p.length; i += 2){ g(10, N(p[i])); g(20, N(p[i + 1])); } g(97, 0); }); g(75, 0); g(76, 1); g(98, 0); }
  });
  g(0, "ENDSEC"); g(0, "EOF"); return a.join("\n") + "\n";
}

Object.assign(window, {_pdlWords, pdlPage, pdlKind, pdlTidy, _pdlTidy, _pdlScale, pdlLayers, pdlModel, pdlDxf});
