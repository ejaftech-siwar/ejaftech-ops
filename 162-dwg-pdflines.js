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

const _pdlArea = p => { let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
// v388: the outlines of one fill under the rule "what the outline goes round at all is filled" (nonzero), as outlines with holes: [[outer, hole, …], …].
// Two outlines that lie over each other are both filled; read by the other rule (even and odd) they would cut each other out.
function _pdlRule(V){
  const n = V.length; if(n < 2 || n > 800) return [V]; const A = V.map(_pdlArea), B = V.map(_pdlBox), sg = A.map(Math.sign), holds = (j, i) => { const a = B[i], b = B[j]; if(a[0] < b[0] - 1e-6 || a[1] < b[1] - 1e-6 || a[2] > b[2] + 1e-6 || a[3] > b[3] + 1e-6 || Math.abs(A[j]) <= Math.abs(A[i])) return false; const v = V[i], m = v.length >> 1; let c = 0; for(let q = 0; q < 3; q++){ const k = Math.floor(m * q / 3), e = (k + 1) % m; if(_pdlIn(V[j], (v[2 * k] + v[2 * e]) / 2, (v[2 * k + 1] + v[2 * e + 1]) / 2)) c++; } return c >= 2; };
  const out = []; for(let i = 0; i < n; i++){ if(!sg[i]) continue; const H = []; let w = 0; for(let j = 0; j < n; j++) if(j !== i && sg[j] && holds(j, i)){ w += sg[j]; H.push(j); } if((w !== 0) !== (w + sg[i] !== 0)) out.push({i, hole:w !== 0, H}); }
  const O = out.filter(q => !q.hole), meet = O.length < 200 && O.some((p, a) => O.some((q, b) => b > a && B[p.i][0] < B[q.i][2] && B[q.i][0] < B[p.i][2] && B[p.i][1] < B[q.i][3] && B[q.i][1] < B[p.i][3])); if(!O.length) return []; if(!meet) return [out.map(q => V[q.i])];
  const G = new Map(O.map(q => [q.i, [V[q.i]]])); out.forEach(q => { if(!q.hole) return; const k = q.H.filter(j => G.has(j)).sort((a, b) => Math.abs(A[a]) - Math.abs(A[b]))[0]; if(k != null) G.get(k).push(V[q.i]); }); return [...G.values()];
}
// v388: a program that plots a see-through area often writes it as a picture of one colour, with a mask that gives its shape (AutoCAD does, for
// every hatch with a transparency). Such a picture becomes the area it stands for.
// o: {w, h, at: point number -> [red, green, blue, cover 0 to 255]}. Gives {c, a, V: its outlines in points of the picture}, {none: 1} where nothing of it can be seen, or null for a real picture.
// A scan is one colour as well, nearly: its paper. So what covers all of its frame has to be of that colour everywhere; and a large stencil (big: the part
// of the page it takes) whose shape is many outlines or thin strokes is a scan in black and white: its ink is the shape.
function _pdlFlat(o, big){
  const N = o.w * o.h, st = Math.max(1, Math.floor(N / 24000)), K = new Map(); let seen = 0, n = 0, full = 0;
  for(let i = 0; i < N; i += st){ n++; const p = o.at(i); if(p[3] < 8) continue; seen++; if(p[3] > 249) full++; const k = (p[0] >> 4) << 12 | (p[1] >> 4) << 8 | (p[2] >> 4) << 4 | p[3] >> 4, q = K.get(k); if(q){ q.n++; for(let z = 0; z < 4; z++) q.s[z] += p[z]; } else K.set(k, {n:1, s:p.slice(0, 4)}); }
  if(seen < 0.0005 * n || !seen) return {none:1}; const top = [...K.values()].sort((a, b) => b.n - a.n)[0], C = top.s.map(v => v / top.n), like = p => Math.abs(p[0] - C[0]) < 26 && Math.abs(p[1] - C[1]) < 26 && Math.abs(p[2] - C[2]) < 26 && Math.abs(p[3] - C[3]) < 22; let ok = 0;
  for(let i = 0; i < N; i += st){ const p = o.at(i); if(p[3] >= 8 && like(p)) ok++; } const rim = 3 * (o.w + o.h) / N; if(ok < seen * (full === n ? 0.9995 : Math.max(0.6, 0.94 - rim))) return null;
  const f = Math.max(1, Math.ceil(Math.sqrt(N / 1.5e6))), w = Math.floor(o.w / f), h = Math.floor(o.h / f); if(w < 1 || h < 1) return null; const W = w + 2, M = new Uint8Array(W * (h + 2)), half = C[3] / 2;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++) if(o.at((y * f + (f >> 1)) * o.w + x * f + (f >> 1))[3] > half) M[(y + 1) * W + x + 1] = 1;
  // round every area along the sides of its points, the area on the right hand
  const V = [], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], R = [0, 1, 0, 1], inn = (x, y) => M[(y + 1) * W + x + 1] & 1;
  for(let y = 0; y <= h; y++) for(let x = 0; x < w; x++){
    if(!(inn(x, y) && !inn(x, y - 1)) || M[(y + 1) * W + x + 1] & 2) continue; const v = []; let X = x, Y = y, d = 0, go = 0;
    do{
      if(d === 0) M[(Y + 1) * W + X + 1] |= 2; v.push(X + DX[d] / 2, Y + DY[d] / 2); X += DX[d]; Y += DY[d];
      // the two points ahead, left and right of the way
      const L = d === 0 ? inn(X, Y - 1) : d === 1 ? inn(X, Y) : d === 2 ? inn(X - 1, Y) : inn(X - 1, Y - 1), Q = d === 0 ? inn(X, Y) : d === 1 ? inn(X - 1, Y) : d === 2 ? inn(X - 1, Y - 1) : inn(X, Y - 1);
      d = L ? (d + 3) % 4 : Q ? d : (d + 1) % 4;
    } while((X !== x || Y !== y || d !== 0) && ++go < 4e6);
    if(v.length >= 8) V.push(v);
  }
  const A = V.map(v => Math.abs(_pdlArea(v))); if(big > 0.15 && C[3] > 249 && full < n && (V.length > 60 || 4 * Math.abs(V.reduce((a, v) => a + _pdlArea(v), 0)) / V.reduce((a, v) => a + v.length, 0) < 0.004 * Math.max(w, h))) return null;
  const most = A.reduce((a, b) => Math.max(a, b), 0); return {c:Math.round(C[0]) << 16 | Math.round(C[1]) << 8 | Math.round(C[2]), a:C[3] / 255, V:V.filter((v, i) => A[i] >= Math.min(6, most) && A[i] > most / 4000).map(v => _pdlThin(v, 0.8).map(q => q * f))};
}
// An outline with no more points than keep it within e of where it was (Douglas and Peucker).
function _pdlThin(v, e){
  const n = v.length >> 1; if(n < 5) return v; let a = 0, b = 0, bd = -1; for(let i = 1; i < n; i++){ const d = Math.hypot(v[2 * i] - v[0], v[2 * i + 1] - v[1]); if(d > bd){ bd = d; b = i; } }
  const K = new Uint8Array(n + 1); K[a] = K[b] = 1; const S = [[a, b], [b, n]], X = i => v[2 * (i % n)], Y = i => v[2 * (i % n) + 1];
  while(S.length){ const [p, q] = S.pop(); if(q - p < 2) continue; const dx = X(q) - X(p), dy = Y(q) - Y(p), L = Math.hypot(dx, dy); let m = -1, md = e; for(let i = p + 1; i < q; i++){ const ex = X(i) - X(p), ey = Y(i) - Y(p), d = L > 1e-9 ? Math.abs(ex * dy - ey * dx) / L : Math.hypot(ex, ey); if(d > md){ md = d; m = i; } } if(m > 0){ K[m] = 1; S.push([p, m], [m, q]); } }
  const out = []; for(let i = 0; i < n; i++) if(K[i]) out.push(X(i), Y(i)); return out.length >= 6 ? out : v;
}
// The points of a picture as pdf.js keeps it, or null.
function _pdlPts(q){
  if(!q) return null; const w = q.width, h = q.height; let d = q.data, k = q.kind; if(!(w > 0 && h > 0) || w * h > 4e7) return null;
  if(!d && q.bitmap){ try{ const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", {willReadFrequently:true}); x.drawImage(q.bitmap, 0, 0); d = x.getImageData(0, 0, w, h).data; k = 3; }catch(e){ return null; } } if(!d || typeof d === "string") return null;
  if(d.length >= 4 * w * h && k !== 2) return {w, h, at:i => [d[4 * i], d[4 * i + 1], d[4 * i + 2], d[4 * i + 3]]}; if(d.length >= 3 * w * h) return {w, h, at:i => [d[3 * i], d[3 * i + 1], d[3 * i + 2], 255]};
  const row = (w + 7) >> 3; if(d.length >= row * h) return {w, h, bit:1, at:i => { const y = Math.floor(i / w), x = i - y * w, b = d[y * row + (x >> 3)] >> (7 - (x & 7)) & 1 ? 255 : 0; return [b, b, b, 255]; }}; return null;
}
// What a font looks like, from its name: s serifs, m letters of one width, b bold, i slanted, n narrow, t drawn with a thin pen.
function _pdlFont(nm, fam){ nm = String(nm || ""); return (/courier|consol|mono|lucidacon/i.test(nm) ? "m" : /sans|arial|helvet|segoe|calibri|verdana|tahoma|bahn|isocp|romans|simplex/i.test(nm) ? "" : /times|roman|serif|georgia|garamond|cambria|palat|bookm|minion|century|swiss.*rom/i.test(nm) || fam === "serif" ? "s" : "") + (/bold|black|heavy|demi/i.test(nm) ? "b" : "") + (/ital|obli/i.test(nm) ? "i" : "") + (/narrow|condens|compress|bahn|isocp|impact/i.test(nm) ? "n" : ""); }

// ── 1. what a page draws ─────────────────────────────────────────────────────
// {w, h: the page in mm, G: [{k: 0 a stroke, 1 a fill, v: its points or, for a fill, V: its outlines, z: closed, c: colour, w: line width,
//  d: dashes, l: layer, a: how much it covers, 1 all, mu: 1 it only darkens what lies under it}], in the order they are drawn,
//  T: [{s, x, y, h, r, w, c, l, hid, o: how many lines and fills were drawn before it, f: its font}], L: [{n, on}], I: [{b, w, h}] pictures,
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
  notes.forEach(a => { if(!/autocad\s*shx\s*text/i.test(str(a.titleObj) || str(a.title)) || !Array.isArray(a.rect)) return; skip.add(a.id); const w = (str(a.contentsObj) || str(a.contents)).split(/[\r\n]+|\s{2,}/).map(q => q.replace(/\s+/g, " ").trim()).filter(Boolean), s = w.join(" "), p = []; if(!s) return;
    [[0, 1], [2, 1], [2, 3], [0, 3]].forEach(([i, j]) => p.push(B[0] * a.rect[i] + B[2] * a.rect[j] + B[4], B[1] * a.rect[i] + B[3] * a.rect[j] + B[5])); D.N.push({s, L:w, b:_pdlBox(p)}); });
  const Q = await page.getOperatorList({intent:"display", annotationMode:1}), fn = Q.fnArray, ar = Q.argsArray, name = []; Object.keys(O).forEach(k => { name[O[k]] = k; });

  const page0 = {b:[-0.5, -0.5, W + 0.5, H + 0.5], P:[]}, fresh = () => ({m:B.slice(), lw:1, sc:0, fc:0, sp:0, fp:0, da:null, a:1, A:1, mu:0, C:page0, tm:0, fs:0, tc:0, tw:0, th:1, tl:0, ts:0});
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
  // thin: a fill of the same colour has just been drawn, and the line only goes round it
  function stroke(thin){
    if(off || !cur || !(S.A > 0.02)) return; if(S.sp){ miss("pattern"); return; } const k = size(), w = S.lw * k, c = S.sc, l = ly(); let d = null;
    if(S.da && S.da.length){ const q = S.da.map(v => v * k); if(q.some(v => v > 0.02) && q.reduce((a, b) => a + b, 0) > 0.15) d = q; }
    for(const s of cur){
      let v = s.v, z = s.z; const n = v.length; if(n < 4){ continue; }
      if(!z && n >= 8 && Math.hypot(v[0] - v[n - 2], v[1] - v[n - 1]) < 1e-4) z = 1; if(z) v = tidyLoop(v); if(v.length < 4) continue; if(thin && v.length >= 6 && Math.abs(_pdlArea(v)) > 0.03 * _pdlBox(v).reduce((a, b, i) => i > 1 ? a + b : a - b, 0)) continue;
      for(const q of _pdlCut(v, z, S.C)) if(q.v.length >= 4) D.G.push({k:0, v:q.v, z:q.z, c, w, d, l, cv:s.cv || 0, a:S.A});
    }
  }
  // an outline inside the viewport C
  const clipLoop = (v, C) => {
    if(v.length < 6) return []; const b = _pdlBox(v); if(b[2] < C.b[0] || b[0] > C.b[2] || b[3] < C.b[1] || b[1] > C.b[3]) return [];
    if(b[0] < C.b[0] || b[2] > C.b[2] || b[1] < C.b[1] || b[3] > C.b[3]) v = _pdlFillCut(v, [C.b[0], C.b[1], C.b[2], C.b[1], C.b[2], C.b[3], C.b[0], C.b[3]]);
    for(const Q1 of C.P){ if(v.length < 6) break; const q = _pdlBox(Q1); if(_pdlConvex(Q1)) v = _pdlFillCut(v, Q1); else if(_pdlUpright(v) && b[0] <= q[0] + 0.05 && b[1] <= q[1] + 0.05 && b[2] >= q[2] - 0.05 && b[3] >= q[3] - 0.05) v = Q1.slice(); }
    return v;
  };
  const area = (V, c, a, tint) => { const U = V.map(v => clipLoop(v, S.C)).filter(v => v.length >= 6); if(U.length){ const g = {k:1, V:U, c, l:ly(), a}; if(S.mu) g.mu = 1; if(tint) g.tint = tint; D.G.push(g); } };
  function fill(eo){
    if(off || !cur || !(S.a > 0.02)) return; const V = cur.map(s => tidyLoop(s.v)).filter(v => v.length >= 6); if(!V.length) return;
    (eo || V.length < 2 ? [V] : _pdlRule(V)).forEach(U => area(U, S.fc, S.a, S.fp ? "pattern" : ""));      // v388: filled with a pattern: its colour is looked up on the page as it is seen
  }
  function done(){ if(clip && cur){ const P = cur.filter(s => s.v.length >= 6); if(P.length === 1) clipTo(tidyLoop(P[0].v)); else if(P.length > 1){ const b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach(s => { const q = _pdlBox(s.v); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }); S.C = {b:narrow(b), P:S.C.P}; } else S.C = {b:[0, 0, -1, -1], P:[]}; } clip = 0; cur = null; }
  const pend = [], pic = (w, h, m, src, mask) => { if(off) return; const q = m ? _pdlMul(S.m, m) : S.m, p = []; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y]) => p.push(q[0] * x + q[2] * y + q[4], q[1] * x + q[3] * y + q[5])); const b = _pdlBox(p), c = S.C.b, r = [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])]; if(!(r[2] > r[0] && r[3] > r[1])) return; const I = {b:r, w:w || 0, h:h || 0, l:ly()}; if(src && w > 0 && h > 0 && pend.length < 600 && S.a > 0.02){ const g = {k:1, V:null, c:S.fc, l:I.l, a:S.a}; if(S.mu) g.mu = 1; D.G.push(g); pend.push({g, I, src, mask, q, C:S.C}); } else D.I.push(I); };
  const sub = [], both = () => S.sc === S.fc && !S.sp && !S.fp && S.a > 0.98 && S.A > 0.98 && S.lw * size() < 0.36;
  for(let i = 0; i < fn.length; i++){
    if(i % 30000 === 29999){ if(say) say(i / fn.length); await new Promise(r => setTimeout(r, 0)); }
    const a = ar[i];
    switch(name[fn[i]]){
      case "save": st.push(S); S = Object.assign({}, S); break;
      case "restore": if(st.length) S = st.pop(); break;
      case "transform": S.m = _pdlMul(S.m, a); break;
      case "setLineWidth": S.lw = Number(a[0]) || 0; break;
      case "setDash": S.da = Array.isArray(a[0]) || ArrayBuffer.isView(a[0]) ? Array.from(a[0], Number) : null; break;
      case "setGState": (a[0] || []).forEach(q => { if(q[0] === "LW") S.lw = Number(q[1]) || 0; else if(q[0] === "CA") S.A = Number(q[1]); else if(q[0] === "ca") S.a = Number(q[1]); else if(q[0] === "BM") S.mu = /multiply|darken/i.test(String(q[1])) ? 1 : 0; else if(q[0] === "D" && q[1]) S.da = Array.from(q[1][0] || [], Number); }); break;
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
      case "fill": case "eoFill": fill(name[fn[i]] === "eoFill"); done(); break;
      case "closeFillStroke": case "closeEOFillStroke": if(cur && cur.length) cur[cur.length - 1].z = 1; fill(/EO/.test(name[fn[i]])); stroke(both()); done(); break;
      case "fillStroke": case "eoFillStroke": fill(/eo/.test(name[fn[i]])); stroke(both()); done(); break;
      case "beginMarkedContentProps": mark.push(a && a[0] === "OC" ? layer(a[1]) : -1); break;
      case "beginMarkedContent": mark.push(-1); break;
      case "endMarkedContent": mark.pop(); break;
      case "paintFormXObjectBegin": st.push(S); S = Object.assign({}, S); if(Array.isArray(a[0]) && a[0].length === 6) S.m = _pdlMul(S.m, a[0]); if(a[1]){ const b = a[1]; clipTo(box4(b[0], b[1], b[2], b[3])); } break;
      case "paintFormXObjectEnd": if(st.length) S = st.pop(); break;
      case "beginAnnotation": sub.push([S, st, off, mark]); off = off || skip.has(a[0]) ? 1 : 0; S = fresh(); st = []; mark = [-1]; if(Array.isArray(a[1])) clipTo(box4(a[1][0], a[1][1], a[1][2], a[1][3])); if(a[2]) S.m = _pdlMul(S.m, a[2]); if(a[3]) S.m = _pdlMul(S.m, a[3]); mark = [_pdlNote(D)]; cur = null; break;
      case "endAnnotation": if(sub.length) [S, st, off, mark] = sub.pop(); cur = null; break;
      case "shadingFill": if(!off && S.a > 0.02){ const P = S.C.P.length ? S.C.P[S.C.P.length - 1] : [S.C.b[0], S.C.b[1], S.C.b[2], S.C.b[1], S.C.b[2], S.C.b[3], S.C.b[0], S.C.b[3]]; area([P], 0, S.a, "shade"); } break;
      case "paintImageXObject": case "paintJpegXObject": pic(a[1], a[2], null, a[0]); break;
      case "paintInlineImageXObject": pic(a[0] && a[0].width, a[0] && a[0].height, null, a[0]); break;
      case "paintImageMaskXObject": pic(a[0] && a[0].width, a[0] && a[0].height, null, a[0] && typeof a[0].data === "string" ? a[0].data : a[0], 1); break;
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
        const q = _pdlMul(S.m, TM), x = q[2] * S.ts + q[4], y = q[3] * S.ts + q[5]; if(!off) runs.push({x, y, c:(S.tm & 3) === 1 ? S.sc : S.fc, l:ly(), hid:(S.tm & 3) === 3 ? 1 : 0, o:D.G.length, out:x < S.C.b[0] - 1 || x > S.C.b[2] + 1 || y < S.C.b[1] - 1 || y > S.C.b[3] + 1}); TM = _pdlMul(TM, [1, 0, 0, 1, adv * S.th, 0]); break; }
    }
  }
  // v388: the pictures: one of a single colour is an area
  const held = id => new Promise(r => { let d = 0; const end = v => { if(!d){ d = 1; clearTimeout(t); r(v); } }, t = setTimeout(() => end(null), 5000); try{ (/^g_/.test(id) ? page.commonObjs : page.objs).get(id, end); }catch(e){ end(null); } });
  for(let i = 0; i < pend.length; i++){
    const p = pend[i], g = p.g; let F = null; if(p.I.w * p.I.h < 2.2e7) try{ const o = _pdlPts(typeof p.src === "string" ? await held(p.src) : p.src); if(o){ if(p.mask){ const at = o.at, fc = g.c; o.at = o.bit ? i => [fc >> 16, fc >> 8 & 255, fc & 255, at(i)[0] ? 0 : 255] : i => [fc >> 16, fc >> 8 & 255, fc & 255, at(i)[3]]; } F = _pdlFlat(o, (p.I.b[2] - p.I.b[0]) * (p.I.b[3] - p.I.b[1]) / (D.w * D.h || 1)); } }catch(e){ F = null; }
    if(F && F.V && F.V.length){ const q = p.q, w = p.I.w, h = p.I.h; g.V = F.V.map(v => { const u = new Array(v.length); for(let k = 0; k < v.length; k += 2){ const x = v[k] / w, y = 1 - v[k + 1] / h; u[k] = q[0] * x + q[2] * y + q[4]; u[k + 1] = q[1] * x + q[3] * y + q[5]; } return clipLoop(u, p.C); }).filter(v => v.length >= 6); g.c = F.c; g.a *= F.a; g.im = 1; if(!g.V.length) g.V = null; } else if(!F || !F.none) D.I.push(p.I);
    if(i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
  // the texts, put into words by the reader of PDFs; their colour and layer come from the pieces above
  const fonts = new Map(); let tx = {items:[]}; try{ tx = await page.getTextContent(); }catch(e){}
  const H2 = new Map(), cell = 4, key = (x, y) => Math.floor(x / cell) + "|" + Math.floor(y / cell); runs.forEach(r => { const k = key(r.x, r.y); let A = H2.get(k); if(!A) H2.set(k, A = []); A.push(r); });
  tx.items.forEach(t => {
    const s0 = String(t.str || ""), s = s0.replace(/[\u0000-\u001f\u00ad]+/g, " ").replace(/\s+/g, " ").trim(); if(!s || !t.transform) return; const m = _pdlMul(B, t.transform), fs = Math.hypot(m[2], m[3]); if(!(fs > 0.05)) return;
    if((s.match(/[\ue000-\uf8ff\ufffd]/g) || []).length > 0.3 * s.length){ miss("glyph"); return; }
    let best = null, bd = Infinity; const cx = Math.floor(m[4] / cell), cy = Math.floor(m[5] / cell), n = Math.max(1, Math.ceil(fs / cell)); for(let i = -n; i <= n; i++) for(let j = -n; j <= n; j++) (H2.get((cx + i) + "|" + (cy + j)) || []).forEach(r => { const d = Math.hypot(r.x - m[4], r.y - m[5]); if(d < bd){ bd = d; best = r; } });
    if(best && bd > 1.2 * fs) best = null; if(best && best.out) return;
    const wd = (Number(t.width) || 0) * PDL_MM * uu, ml = Math.hypot(m[0], m[1]) || 1, ax = m[0] / ml, ay = m[1] / ml; let o0 = best ? best.o : -1, o1 = o0;      // one text may have been written in several pieces
    if(best) for(let s1 = 0; s1 <= wd + cell; s1 += cell){ const X = Math.floor((m[4] + ax * s1) / cell), Y = Math.floor((m[5] + ay * s1) / cell); for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) (H2.get((X + i) + "|" + (Y + j)) || []).forEach(r => { const dx = r.x - m[4], dy = r.y - m[5], u = dx * ax + dy * ay, v = Math.abs(-dx * ay + dy * ax); if(r.hid !== best.hid || v > 0.25 * fs || u < -0.3 * fs || u > wd - 0.05 * fs) return; if(r.o < o0) o0 = r.o; if(r.o > o1) o1 = r.o; }); }
    let ff = fonts.get(t.fontName); if(ff === undefined){ let nm = ""; try{ const q = page.commonObjs.get(t.fontName); nm = q && q.name || ""; }catch(e){} const y = tx.styles && tx.styles[t.fontName]; fonts.set(t.fontName, ff = _pdlFont(nm, y && y.fontFamily)); }
    D.T.push({s, f:ff, o:o1, o0, x:m[4], y:m[5], h:fs * 0.716, r:Math.atan2(m[1], m[0]) * 180 / Math.PI, w:(Number(t.width) || 0) * PDL_MM * uu, c:best ? best.c : 0, l:best ? best.l : -1, hid:best ? best.hid : 0});
  });
  D.O = [...new Set(runs.map(r => r.o))]; D.T = _pdlWords(D.T); try{ page.cleanup(); }catch(e){}
  return D;
}
// Many programs write a text letter by letter, or word by word. What stands on one line, in one size and colour, with no more than
// a space between, is one text. Arabic and Kurdish letters come as the shapes they have in a word, drawn from the right: they
// become letters again, in the order they are read.
function _pdlWords(T){
  const rtl = s => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(s), M = new Map(), out = [];
  T.forEach(t => { const a = t.r * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a); t.a = t.x * ux + t.y * uy; t.q = -t.x * uy + t.y * ux; const k = [Math.round(t.r * 2), Math.round(t.h * 20), t.c, t.l, t.hid ? 1 : 0, t.f || ""].join(); if(!M.has(k)) M.set(k, []); M.get(k).push(t); });
  const join = R => {
    const t = R[0], e = R[R.length - 1], ar = R.some(q => rtl(q.s)), nf = s => s.replace(/[\ufb50-\ufdff\ufe70-\ufefc]+/g, z => { const n = z.normalize("NFKC"); return n; }); let L = R;
    if(ar){ L = []; let i = R.length - 1; while(i >= 0){ if(rtl(R[i].s) || !/[0-9A-Za-z]/.test(R[i].s)){ L.push(R[i--]); continue; } let j = i; while(j > 0 && !rtl(R[j - 1].s)) j--; for(let z = j; z <= i; z++) L.push(R[z]); i = j - 1; } }
    let s = ""; L.forEach((q, i) => { if(i){ const p = L[i - 1], g = Math.max(q.a - (p.a + p.w), p.a - (q.a + q.w)); if(g > 0.22 * t.h && !/ $/.test(s)) s += " "; } s += nf(q.s); }); const o = Object.assign({}, t, {s:s.replace(/\s+/g, " ").trim(), w:e.a + e.w - t.a, n:R.length, o:Math.max(...R.map(q => q.o == null ? -1 : q.o)), o0:Math.min(...R.map(q => q.o0 == null ? -1 : q.o0))}); delete o.a; delete o.q; out.push(o);
  };
  M.forEach(A => {
    A.sort((p, q) => p.q - q.q); for(let i = 0; i < A.length;){ let j = i + 1; while(j < A.length && A[j].q - A[j - 1].q < 0.06 * A[i].h && A[j].q - A[i].q < 0.2 * A[i].h) j++; const L = A.slice(i, j).sort((p, q) => p.a - q.a); i = j;
      let R = [L[0]]; for(let z = 1; z < L.length; z++){ const p = R[R.length - 1], g = L[z].a - (p.a + p.w), few = Math.min(p.s.length, L[z].s.length) <= 2 || (rtl(p.s) && rtl(L[z].s)); if(p.w > 0 && g > -0.3 * p.h && g < (few ? 0.5 : 0.42) * p.h && !(p.s === L[z].s && g < -0.1 * p.h)) R.push(L[z]); else { join(R); R = [L[z]]; } } join(R); }
  });
  return out;
}
function _pdlNote(D){ let i = D.L.findIndex(l => l.n === "PDF comments"); if(i < 0) i = D.L.push({n:"PDF comments", on:true}) - 1; return i; }

// v388: an area filled with a pattern or with colours that run into each other has no colour of its own: it gets the mean of what is seen there.
// px: the page as it is seen, {w, h, d: its points, four numbers each}, or null: then such areas are counted as left out.
function pdlTint(D, px){
  D.G.forEach(g => {
    if(!g.tint || !g.V) return; let n = 0, r = 0, q = 0, b = 0;
    if(px){ const B = g.V.map(_pdlBox).reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]), N = 28; for(let i = 0; i < N; i++) for(let j = 0; j < N; j++){ const x = B[0] + (B[2] - B[0]) * (i + 0.5) / N, y = B[1] + (B[3] - B[1]) * (j + 0.5) / N; let c = 0; g.V.forEach(v => { if(_pdlIn(v, x, y)) c++; }); if(!(c & 1)) continue; const X = Math.min(px.w - 1, Math.max(0, Math.floor(x / D.w * px.w))), Y = Math.min(px.h - 1, Math.max(0, Math.floor((1 - y / D.h) * px.h))), k = 4 * (Y * px.w + X); r += px.d[k]; q += px.d[k + 1]; b += px.d[k + 2]; n++; } }
    if(!n){ g.V = null; D.left[g.tint] = (D.left[g.tint] || 0) + 1; return; } g.c = Math.round(r / n) << 16 | Math.round(q / n) << 8 | Math.round(b / n); g.a = 1; D.flat = (D.flat || 0) + 1;
  });
}

// What kind of page this is: "lines" a plan that can be edited, "scan" a picture of one, "both", or "none".
function pdlKind(D){
  const A = D.w * D.h || 1; let pic = 0, px = 0; D.I.forEach(q => { const a = (q.b[2] - q.b[0]) * (q.b[3] - q.b[1]); pic += a; if(a > 0.2 * A) px = Math.max(px, Math.round(Math.sqrt(q.w * (q.h || q.w) / a) * D.w)); });      // how many of its points go over the width of the page
  let n = 0; D.G.forEach(g => { if(g.k ? g.V && !(g.c >= 0xF8F8F8 && (g.c & 255) >= 0xF8) : 1) n++; }); const share = Math.min(1, pic / A);
  return {k:share > 0.45 ? n < 60 ? "scan" : "both" : n >= 12 ? "lines" : share > 0.15 && n < 60 ? "scan" : n ? "lines" : "none", n, share, px};
}

// ── 2. the lines put together again ──────────────────────────────────────────
// Runs in a worker: everything it needs stands inside it.
function _pdlTidy(D, o){
  o = o || {};
  var G = D.G, T = D.T.slice(), W = D.w, H = D.h, out = [], info = {dup:0, white:0, masked:0, shx:0, ttf:0, hid:0, mesh:0, dash:0, arcs:0, joined:0}, i, j, k, work = 0, LIM = o.work || 4e7;
  function box(p){ var a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for(var i = 0; i < p.length; i += 2){ if(p[i] < a) a = p[i]; if(p[i] > c) c = p[i]; if(p[i + 1] < b) b = p[i + 1]; if(p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; }
  function lum(c){ return (0.299 * (c >> 16 & 255) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255)) / 255; }
  function inP(P, x, y){ var c = false; for(var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }
  function edge(P, x, y, e){ for(var i = 0, j = P.length - 2; i < P.length; j = i, i += 2){ var dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], L = dx * dx + dy * dy, t = L ? ((x - P[j]) * dx + (y - P[j + 1]) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; if(Math.hypot(x - P[j] - t * dx, y - P[j + 1] - t * dy) <= e) return true; } return false; }
  function areaOf(p){ var a = 0; for(var i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a) / 2; }

  // ── a table of what lies where ──
  function Table(c){ var M = new Map(); return {put:function(b, v){ var x0 = Math.floor(b[0] / c), x1 = Math.floor(b[2] / c), y0 = Math.floor(b[1] / c), y1 = Math.floor(b[3] / c); if((x1 - x0 + 1) * (y1 - y0 + 1) > 4000){ var L = M.get("*"); if(!L) M.set("*", L = []); L.push(v); return; } for(var x = x0; x <= x1; x++) for(var y = y0; y <= y1; y++){ var k = x * 65536 + y, A = M.get(k); if(!A) M.set(k, A = []); A.push(v); } },
    at:function(b){ var S = new Set(), L = M.get("*"); if(L) L.forEach(function(v){ S.add(v); }); var x0 = Math.floor(b[0] / c), x1 = Math.floor(b[2] / c), y0 = Math.floor(b[1] / c), y1 = Math.floor(b[3] / c); for(var x = x0; x <= x1; x++) for(var y = y0; y <= y1; y++){ var A = M.get(x * 65536 + y); if(A) for(var i = 0; i < A.length; i++) S.add(A[i]); } work += S.size; return S; }}; }

  // ── the paper itself, and what is drawn white on it ──
  var dark = 0, A = W * H;
  for(i = 0; i < G.length; i++){ var g = G[i]; g.o = i; if(!g.k) continue; if(!g.V || !g.V.length){ g.off = 1; continue; } var big = 0; g.V.forEach(function(v){ big = Math.max(big, areaOf(v)); }); g.A = big; if(big > 0.8 * A && !(g.a < 0.9)){ if(lum(g.c) < 0.3) dark = 1; else if(lum(g.c) > 0.5) dark = 0; g.off = 1; } }
  var R = [], M = [], full = function(g){ return !(g.a < 0.9) && !g.mu; };

  // ── v388: lettering that was plotted as filled outlines: one fill for a letter, and behind them the words, written unseen so that they can be
  // searched for (AutoCAD does so with every TrueType font). The words take the place, the height and the width of their letters, and the outlines go.
  // Everything that was filled between the words before these and these themselves, as far as it lies along their line, is their letters.
  var ends = (D.O || []).slice().sort(function(a, b){ return a - b; });
  T = T.filter(function(t){
    if(!t.hid) return true; if(/[\u0001-\u001f\u0180-\u0217\u021c-\u0258\u025a-\u036f\u03e2-\u03ff\ue000-\uf8ff\ufffd]/.test(t.s)){ info.hid++; return false; }      // the file does not say which letters these are: their outlines stay as they are
    var need = t.s.replace(/\s+/g, "").length, L = [], c = null, a = t.r * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), q, o0 = t.o0 == null ? t.o : t.o0, low = 0, wide = Math.max(t.w * 2.6, t.h * (need + 2) * 1.4); for(q = 0; q < ends.length && ends[q] < o0; q++) low = ends[q];
    for(q = Math.min(t.o, G.length) - 1; q >= low; q--){ var g = G[q]; if(!g.k || g.off || g.im || g.txt || (c !== null && (g.c !== c || g.l !== L[0].g.l))) break; c = g.c;
      var u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; g.V.forEach(function(v){ for(var p = 0; p < v.length; p += 2){ var U = (v[p] - t.x) * ux + (v[p + 1] - t.y) * uy, Z = -(v[p] - t.x) * uy + (v[p + 1] - t.y) * ux; if(U < u0) u0 = U; if(U > u1) u1 = U; if(Z < v0) v0 = Z; if(Z > v1) v1 = Z; } });
      if(u0 < -1.2 * t.h || u1 > wide || v0 < -0.9 * t.h || v0 > 1.1 * t.h || v1 > 2.1 * t.h || u1 - u0 > 2.6 * t.h) break; L.push({g:g, u0:u0, u1:u1, v0:v0, v1:v1}); }
    if(L.length < 0.6 * need){ info.hid++; return false; }      // nobody sees these words on the paper
    L.reverse(); L.forEach(function(e){ e.g.off = 1; e.g.txt = 1; }); var N = []; L.forEach(function(e){ var p = N[N.length - 1]; if(p && (e.u0 + e.u1) / 2 < p.u1 && (e.u0 + e.u1) / 2 > p.u0){ p.u0 = Math.min(p.u0, e.u0); p.u1 = Math.max(p.u1, e.u1); p.v0 = Math.min(p.v0, e.v0); p.v1 = Math.max(p.v1, e.v1); } else N.push({u0:e.u0, u1:e.u1, v0:e.v0, v1:e.v1}); });
    var ch = t.s.replace(/\s+/g, ""), H = [], B = [], med = function(A){ A.sort(function(x, y){ return x - y; }); return A[A.length >> 1]; }, lo = Math.min.apply(null, N.map(function(e){ return e.u0; })), hi = Math.max.apply(null, N.map(function(e){ return e.u1; })), h = t.h, b0 = 0;
    if(N.length === ch.length) N.forEach(function(e, n){ var k = ch.charAt(n); if(/[A-Z0-9bdfhkl]/.test(k)) H.push(e.v1 - e.v0); if(/[A-Zabdehiklmnorsuvwxz0-9]/.test(k) && k !== "Q" && k !== "J") B.push(e.v0); });
    else { var z0 = med(N.map(function(e){ return e.v0; })), z1 = Math.max.apply(null, N.map(function(e){ return e.v1; })); B.push(z0); if(/[A-Z0-9bdfhkl]/.test(ch)) H.push(z1 - z0); }
    if(H.length) h = med(H); else if(B.length) h = med(N.map(function(e){ return e.v1 - e.v0; })) / 0.73; if(B.length) b0 = med(B); if(!(h > 0.3 * t.h && h < 2.4 * t.h)) h = t.h;
    t.x += lo * ux - b0 * uy; t.y += lo * uy + b0 * ux; t.h = h; t.w = hi - lo; t.c = L[0].g.c; if(L[0].g.l >= 0) t.l = L[0].g.l; t.hid = 0; t.o = L[L.length - 1].g.o; info.ttf++; return true;
  });

  // what colour lies under a point, drawn before the piece with the number o: null where that is the paper
  var TC = null; function under(x, y, o){ var best = null; TC.at([x, y, x, y]).forEach(function(g){ if(g.o < o && (!best || g.o > best.o) && x >= g.b[0] && x <= g.b[2] && y >= g.b[1] && y <= g.b[3]){ var c = 0; g.V.forEach(function(v){ if(inP(v, x, y)) c++; }); if(c & 1) best = g; } }); return best ? best.c : null; }
  function mids(V, b){ // points well inside an area: the middles of its stretches along ten straight lines
    var P = []; [0, 1].forEach(function(ax){ for(var n = 1; n <= 5; n++){ var at = b[1 - ax] + (b[3 - ax] - b[1 - ax]) * (n - 0.5) / 5, X = []; V.forEach(function(v){ for(var i = 0, j = v.length - 2; i < v.length; j = i, i += 2){ var c = v[i + 1 - ax], d = v[j + 1 - ax]; if((c > at) !== (d > at)) X.push((v[j + ax] - v[i + ax]) * (at - c) / (d - c) + v[i + ax]); } }); X.sort(function(p, q){ return p - q; }); for(var k = 0; k + 1 < X.length && k < 8; k += 2){ var m = (X[k] + X[k + 1]) / 2; P.push(ax ? at : m, ax ? m : at); } } }); return P;
  }
  function boxes(g){ if(g.k){ g.b = box(g.V[0]); for(var q = 1; q < g.V.length; q++){ var e = box(g.V[q]); g.b = [Math.min(g.b[0], e[0]), Math.min(g.b[1], e[1]), Math.max(g.b[2], e[2]), Math.max(g.b[3], e[3])]; } } else g.b = box(g.v); }
  G.forEach(function(g){ if(!g.off) boxes(g); });
  function onColour(g){ // is this white piece seen, because a colour lies under it?
    if(!TC){ TC = Table(12); G.forEach(function(q){ if(q.k && !q.off && full(q) && (q.A > 0.25 || lum(q.c) > 0.985)) TC.put(q.b, q); }); }
    var P = [], q; if(g.k) P = mids(g.V, g.b); else { var v = g.v, n = v.length >> 1; for(q = 0; q < 3; q++){ var a = Math.floor((n - 1) * q / 3), b = (a + 1) % n; P.push((v[2 * a] + v[2 * b]) / 2, (v[2 * a + 1] + v[2 * b + 1]) / 2); } }
    for(q = 0; q < P.length; q += 2){ var c = under(P[q], P[q + 1], g.o); if(c !== null && lum(c) <= 0.97) return true; } return false;
  }
  G.forEach(function(g){
    if(g.off) return; var wh = lum(g.c) > 0.985;
    if(!dark && wh){ if(g.k && g.V.length === 1 && full(g)) M.push({P:g.V[0], b:g.b, o:g.o}); if(!full(g) || !onColour(g)){ info.white++; return; } }
    if(dark){ if(!g.k && wh) g.c = 0; else if(lum(g.c) < 0.12 && g.k){ if(g.V.length === 1) M.push({P:g.V[0], b:g.b, o:g.o}); return; } }
    if(Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]) < 0.012) return;
    R.push(g);
  });
  if(!dark) T = T.filter(function(t){ if(lum(t.c) <= 0.985 || t.hid) return true; var a = t.r * Math.PI / 180, x = t.x + Math.cos(a) * t.w * 0.3 - Math.sin(a) * t.h / 2, y = t.y + Math.sin(a) * t.w * 0.3 + Math.cos(a) * t.h / 2; if((D.I || []).some(function(q){ return x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3]; })) return true; if(onColour({v:[x - 0.01, y, x + 0.01, y], o:t.o >= 0 ? t.o : 1e9})) return true; info.white++; return false; });
  if(dark) T.forEach(function(t){ if(lum(t.c) > 0.985) t.c = 0; });

  // ── what lies under a white mask is not seen on the paper, and is left out ──
  if(M.length && M.length < 20000){
    var TB = Table(8); R.forEach(function(g){ TB.put(g.b, g); });
    for(i = 0; i < M.length && work < LIM; i++){
      var m = M[i], P = m.P; if(m.b[2] - m.b[0] < 0.2 || m.b[3] - m.b[1] < 0.2) continue;
      TB.at(m.b).forEach(function(g){
        if(g.off || g.o >= m.o || g.b[2] < m.b[0] || g.b[0] > m.b[2] || g.b[3] < m.b[1] || g.b[1] > m.b[3]) return;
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
  var seen = new Set(); R.reverse();      // v388: of two in one place the one on top stays, whatever its colour
  R = R.filter(function(g){
    var V = g.k ? g.V : [g.v], s = g.k + "|" + g.l + "|", n = 0; V.forEach(function(v){ n += v.length; }); if(n > 400 || !full(g)) return true;
    if(!g.k && g.v.length === 4){ var a = g.v, f = a[0] < a[2] || (a[0] === a[2] && a[1] <= a[3]) ? [0, 1, 2, 3] : [2, 3, 0, 1]; s += f.map(function(q){ return Math.round(a[q] * 50); }).join(","); }
    else V.forEach(function(v){ for(var q = 0; q < v.length; q++) s += Math.round(v[q] * 50) + ","; s += ";"; });
    if(seen.has(s)){ info.dup++; return false; } seen.add(s); return true;
  }); R.reverse(); seen = null;

  // ── v388: a solid area is plotted as many small ones side by side, in triangles or strips: the sides that two of them share go, and one area is left ──
  (function(){
    var out = [], run = [], ky = function(x, y){ return Math.round(x * 400) + "," + Math.round(y * 400); }; R.forEach(function(g){ var p = run[run.length - 1]; if(g.k && g.V.length === 1 && g.V[0].length <= 24 && !g.im){ if(p && (p.c !== g.c || p.l !== g.l || p.a !== g.a || p.mu !== g.mu)) end(); run.push(g); } else { end(); out.push(g); } }); end(); R = out;
    function end(){
      if(run.length < 2){ out.push.apply(out, run); run = []; return; } var L = run, E = new Map(), up = L.map(function(_, i){ return i; }), cut = 0, i; run = []; function top(i){ while(up[i] !== i) i = up[i] = up[up[i]]; return i; }
      L.forEach(function(g, i){ var v = g.V[0], n = v.length >> 1, a = 0, k, j; for(k = 0, j = n - 1; k < n; j = k++) a += v[2 * j] * v[2 * k + 1] - v[2 * k] * v[2 * j + 1]; if(Math.abs(a) < 1e-7) return;
        for(k = 0; k < n; k++){ var p = a > 0 ? k : n - 1 - k, q = a > 0 ? (k + 1) % n : (n - 1 - k + n - 1) % n, A = ky(v[2 * p], v[2 * p + 1]), B = ky(v[2 * q], v[2 * q + 1]); if(A === B) continue; var back = E.get(B + ">" + A); if(back && back.length){ var h = back.pop(); up[top(i)] = top(h.i); cut++; } else { var f = E.get(A + ">" + B); if(!f) E.set(A + ">" + B, f = []); f.push({i:i, A:A, B:B, x:v[2 * p], y:v[2 * p + 1]}); } } });
      if(!cut){ out.push.apply(out, L); return; } var C = new Map(), size = new Map(); L.forEach(function(_, i){ var t = top(i); size.set(t, (size.get(t) || 0) + 1); }); E.forEach(function(f){ f.forEach(function(e){ var t = top(e.i); if(size.get(t) < 2) return; var m = C.get(t); if(!m) C.set(t, m = new Map()); var z = m.get(e.A); if(!z) m.set(e.A, z = []); z.push(e); }); });
      L.forEach(function(g, i){ if(size.get(top(i)) < 2){ out.push(g); return; } if(top(i) !== i) return; var m = C.get(i), V = []; if(!m) return; m.forEach(function(z){ while(z.length){ var e = z.pop(), v = [e.x, e.y], s = e.A, n = 0; while(e.B !== s && n++ < 1e5){ var y = m.get(e.B); if(!y || !y.length) break; e = y.pop(); v.push(e.x, e.y); } if(v.length >= 6) V.push(v); } });
        if(!V.length) return; var o = {k:1, V:V, c:g.c, l:g.l, a:g.a, mu:g.mu, o:g.o, one:1}; boxes(o); info.mesh += size.get(i); out.push(o); });
    }
    R.sort(function(a, b){ return a.o - b.o; });
  })();

  // ── AutoCAD's own lettering (SHX fonts) is drawn in lines; the words stand beside it as notes ──
  if(D.N.length){
    var TS = Table(6); R.forEach(function(g){ if(!g.k && Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]) < 40) TS.put(g.b, g); });
    D.N.slice().sort(function(a, b){ return (a.b[2] - a.b[0]) * (a.b[3] - a.b[1]) - (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]); }).forEach(function(n){
      var e = 0.35, b = [n.b[0] - e, n.b[1] - e, n.b[2] + e, n.b[3] + e], L = [], rows = n.L && n.L.length ? n.L : [n.s], len = n.s.replace(/\s+/g, "").length; TS.at(b).forEach(function(g){ if(!g.off && g.b[0] >= b[0] && g.b[1] >= b[1] && g.b[2] <= b[2] && g.b[3] <= b[3]) L.push(g); });
      if(!L.length) return; L.sort(function(a, b){ return a.o - b.o; });
      // v388: letters are drawn one after the other, in one colour: of all that stands in the frame, the run that fits the words best
      var runs = [], cur = null; L.forEach(function(g){ if(!cur || g.l !== cur[0].l || g.c !== cur[0].c || Math.abs(g.w - cur[0].w) > 0.005 || g.o - cur[cur.length - 1].o > 12) runs.push(cur = []); cur.push(g); });
      var best = null; runs.forEach(function(Q){ if(Q.length > 2){ // the frame round a text is none of its letters
          var sz = Q.map(function(g){ return Math.max(g.b[2] - g.b[0], g.b[3] - g.b[1]); }), md = sz.slice().sort(function(a, b){ return a - b; })[Q.length >> 1]; Q = Q.filter(function(g, i){ if(sz[i] > 4 * md && sz[i] > 2) return false; if(sz[i] < 1.3 * md) return true; var c = 0; Q.forEach(function(h){ if(h !== g && (h.b[0] + h.b[2]) / 2 > g.b[0] && (h.b[0] + h.b[2]) / 2 < g.b[2] && (h.b[1] + h.b[3]) / 2 > g.b[1] && (h.b[1] + h.b[3]) / 2 < g.b[3]) c++; }); return c < 0.6 * (Q.length - 1); }); }
        if(Q.length < 0.95 * len || Q.length > 8 * len + 2) return; var f = read(Q, rows); if(f && len <= 6){ // a short text among many others: it has to fill its frame, too
          var a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity; Q.forEach(function(g){ a0 = Math.min(a0, g.b[0]); a1 = Math.max(a1, g.b[2]); c0 = Math.min(c0, g.b[1]); c1 = Math.max(c1, g.b[3]); }); if(a1 - a0 < 0.45 * (n.b[2] - n.b[0]) || c1 - c0 < 0.45 * (n.b[3] - n.b[1])) return; }
        if(f && f.cost < 0.26 && (!best || f.cost < best.cost)) best = f; }); if(!best) return;
      best.Q.forEach(function(g){ g.off = 1; }); info.shx++; var o = best.Q[best.Q.length - 1].o; best.rows.forEach(function(q){ T.push({s:q.s, x:q.x, y:q.y, h:q.h, r:best.d, w:q.w, c:best.Q[0].c, l:best.Q[0].l, o:o, f:best.Q[0].w / q.h < 0.055 ? "t" : "", shx:1}); });
    });
    // Which way a run of strokes is written, and where each of its rows stands: {d, rows: [{s, x, y, h, w}], cost: how badly it fits}, or null.
    // Along the way of writing each letter stands after the one before, and the rows are as low as they can be.
    function read(Q, W){
      var P = Q.map(function(g){ var x = 0, y = 0, m = g.v.length >> 1; for(var q = 0; q < g.v.length; q += 2){ x += g.v[q]; y += g.v[q + 1]; } return [x / m, y / m]; }), m = W.length, n = P.length, best = null; if(n < 2 && m > 1) return null;
      function at(d){
        var c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180), U = P.map(function(p){ return p[0] * c + p[1] * s; }), cut = [], i, k; if(m > 1){ var J = []; for(i = 1; i < n; i++) J.push([Math.abs(U[i] - U[i - 1]), i]); J.sort(function(a, b){ return b[0] - a[0]; }); if(J.length < m - 1) return null; cut = J.slice(0, m - 1).map(function(q){ return q[1]; }).sort(function(a, b){ return a - b; }); }
        var B = [], fw = 0, bk = 0, H = 0, from = 0; for(k = 0; k < m; k++){ var to = k < m - 1 ? cut[k] : n, a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity; for(i = from; i < to; i++){ var v = Q[i].v; for(var q = 0; q < v.length; q += 2){ var u = v[q] * c + v[q + 1] * s, w = -v[q] * s + v[q + 1] * c; if(u < a0) a0 = u; if(u > a1) a1 = u; if(w < c0) c0 = w; if(w > c1) c1 = w; } if(i > from){ var t = U[i] - U[i - 1]; if(t > 0) fw += t; else bk -= t; } } B.push([a0, a1, c0, c1]); H += c1 - c0; from = to; }
        return {d:d, B:B, H:H / m, fw:fw, bk:bk};
      }
      var A = []; for(var d = -90; d < 90; d += 5) A.push(at(d)); A = A.filter(Boolean); if(!A.length) return null; A.sort(function(a, b){ return a.H - b.H; }); best = A[0]; if(best.d % 90){ for(var f = best.d - 5; f <= best.d + 5; f += 0.5){ var z = at(f); if(z && z.H < best.H) best = z; } } var right = at(Math.round(best.d / 90) * 90); if(right && right.H < 1.06 * best.H) best = right;
      if(W.join("").replace(/\s/g, "").length < 2){ best = at(0); } else if(best.bk > best.fw) best = at(best.d + 180); if(!best) return null; while(best.d > 180) best.d -= 360; while(best.d <= -180) best.d += 360;
      var c = Math.cos(best.d * Math.PI / 180), s = Math.sin(best.d * Math.PI / 180), cost = best.bk / (best.fw + best.bk + 1e-9), R1 = []; for(var k = 0; k < m; k++){
        var S = W[k], q = best.B[k], low = /[gjpqy,;()\[\]{}|\/\\$]/.test(S) ? 1 : 0, up = /[^gjpqyacemnorsuvwxz.,;:\-_ ]/.test(S) ? 1 : 0, h = (q[3] - q[2]) / ((up ? 1 : 0.68) + (low ? 0.3 : 0)), w = q[1] - q[0], per = w / h / Math.max(1, S.length); if(!(h > 0.2)) return null; if(S.length > 2 && (per < 0.3 || per > 1.9)) return null; if(S.length > 2) cost += 0.25 * Math.abs(Math.log(per / 0.85)); var cb = q[2] + (low ? 0.3 * h : 0); R1.push({s:S, x:q[0] * c - cb * s, y:q[0] * s + cb * c, h:h, w:w}); }
      var hs = R1.map(function(q){ return q.h; }); if(Math.max.apply(null, hs) > 1.8 * Math.min.apply(null, hs)) return null; if(m > 1){ hs.sort(function(a, b){ return a - b; }); R1.forEach(function(q){ q.h = hs[m >> 1]; }); } if(m === 1 && W[0].length > 2 && best.bk > 0.45 * best.fw && best.bk > 1.5 * best.H) return null; return {d:best.d, rows:R1, cost:cost, Q:Q};
    }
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
  function put(t, g, x){ x.t = t; x.l = g.l; x.c = g.c; x.w = g.w || 0; if(g.a < 0.985) x.a = g.a; if(g.mu) x.mu = 1; if(g.tint) x.tint = g.tint; if(g.d) x.d = g.pat || g.d; x.o = g.o; out.push(x); }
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
    for(var i = 0; i < n;){ var A1 = L[at]; if(A1 && i === A1[0]){ V.push(p[2 * i], p[2 * i + 1]); U.push(Math.tan(A1[3] / 4)); arcs.push({x:A1[2][0], y:A1[2][1], r:A1[2][2], sw:Math.abs(A1[3]), e:[p[2 * (A1[0] % n)], p[2 * (A1[0] % n) + 1], p[2 * (A1[1] % n)], p[2 * (A1[1] % n) + 1]]}); i = A1[1]; at++; if(i >= n) break; if(L[at] && L[at][0] === i) continue; if(i === n - 1 && !z || i < n){ V.push(p[2 * i], p[2 * i + 1]); U.push(0); i++; } } else { V.push(p[2 * i], p[2 * i + 1]); U.push(0); i++; } }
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
  return {w:W, h:H, no:D.no, E:out, T:T, L:D.L, I:D.I, left:D.left, flat:D.flat || 0, info:info, dark:dark};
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
  // v388: a scale bar: numbers in a row, each as far from the first as it says, and a unit at their end or beside them
  const bar = _pdlBar(T); if(bar) out.push(bar);
  // the doors: their leaves are 0.6 to 1.2 m wide. v388: an arc is a door only where a leaf stands on it, from its middle to one of its ends. What a
  // camera sees is drawn as two sides and an arc, often filled; the corner of a road is an arc alone
  const A = pdlDoors(R), dr = A.filter(r => r > 1.2 && r < 60).sort((a, b) => a - b); let door = null;
  for(let i = 0, j = 0; i < dr.length; i++){ while(dr[i] > dr[j] * 1.5) j++; if(!door || i - j + 1 > door.n) door = {n:i - j + 1, r:dr[(i + j) >> 1]}; }
  const fits = N => door && door.n >= 2 ? door.r * N / 1000 > 0.55 && door.r * N / 1000 < 1.35 : null, near = N => PDL_STD.reduce((a, b) => Math.abs(Math.log(b / N)) < Math.abs(Math.log(a / N)) ? b : a);
  const said = out.slice(), D1 = Object.keys(best).map(u => { const b = best[u], N = b.N, st = near(N), sz = long * N / 1000; let p = b.s; if(Math.abs(st / N - 1) < 0.012) p *= 1.5; if(said.some(q => Math.abs(q.N / N - 1) < 0.02)) p *= 3; const f = fits(N); if(f === true) p *= 2.5; if(f === false) p *= 0.15; if(sz < 4 || sz > 4000) p *= 0.1; if(N < 15 || N > 2500) p *= 0.4; return {N:Math.abs(st / N - 1) < 0.006 ? st : Math.round(N * 100) / 100, by:"dims", n:b.n, unit:u, p, door:door && door.n >= 2 ? door.r * N / 1000 : 0}; }).sort((a, b) => b.p - a.p);
  if(D1.length) out.unshift(D1[0]);
  if(door && door.n >= 2){ const S = [20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1000].map(N => ({N, w:door.r * N / 1000})).filter(q => q.w >= 0.6 && q.w <= 1.25).sort((a, b) => Math.abs(Math.log(a.w / 0.9)) - Math.abs(Math.log(b.w / 0.9))); if(S.length) out.push({N:S[0].N, by:"doors", n:door.n, door:S[0].w}); }
  out.forEach(q => { q.door = door && door.n >= 2 ? door.r * q.N / 1000 : 0; }); out.nts = nts; return out;
}

// The radius of every door on a page, in millimetres of the paper.
function pdlDoors(R){
  const A = [], rad = Math.PI / 180; R.E.forEach(e => { if(e.t === "A" && e.sw > 1.35 && e.sw < 1.78) A.push({x:e.x, y:e.y, r:e.r, sw:e.sw, e:[e.x + e.r * Math.cos(e.a0 * rad), e.y + e.r * Math.sin(e.a0 * rad), e.x + e.r * Math.cos(e.a1 * rad), e.y + e.r * Math.sin(e.a1 * rad)], own:e}); else if(e.arcs) e.arcs.forEach(q => { if(q.sw > 1.35 && q.sw < 1.78 && q.e) A.push(Object.assign({own:e}, q)); }); });
  const C = A.filter(a => a.r > 1.2 && a.r < 60); if(!C.length) return [];
  // the ends of every straight piece, by place
  const c = 4, H = new Map(), put = (x0, y0, x1, y1, e) => { const l = Math.hypot(x1 - x0, y1 - y0); if(l < 1 || l > 75) return; [[x0, y0, x1, y1], [x1, y1, x0, y0]].forEach(v => { const k = Math.floor(v[0] / c) + "|" + Math.floor(v[1] / c), L = H.get(k); v.push(e); if(L) L.push(v); else H.set(k, [v]); }); };
  R.E.forEach(e => { if(e.t === "L" || e.t === "B") put(e.v[0], e.v[1], e.v[2], e.v[3], e); else if(e.t === "P"){ const v = e.v, n = v.length >> 1, m = e.z ? n : n - 1; if(n > 400) return; for(let i = 0; i < m; i++){ if(e.u && e.u[i]) continue; const j = (i + 1) % n; put(v[2 * i], v[2 * i + 1], v[2 * j], v[2 * j + 1], e); } } else if(e.t === "F" && !(e.c >= 0xF8F8F8)) e.V.forEach(v => { if(v.length <= 24) for(let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) put(v[j], v[j + 1], v[i], v[i + 1], e); }); });
  const leaf = (a, x, y) => { let n = 0; const t = 0.13 * a.r + 0.2, k = Math.ceil(t / c); for(let i = -k; i <= k; i++) for(let j = -k; j <= k; j++) (H.get((Math.floor(x / c) + i) + "|" + (Math.floor(y / c) + j)) || []).forEach(v => { if(v[4] !== a.own && Math.hypot(v[0] - x, v[1] - y) < t && Math.hypot(v[2] - a.x, v[3] - a.y) < t && Math.hypot(v[0] - v[2], v[1] - v[3]) > 0.8 * a.r) n++; }); if(a.own.t === "P"){ const v = a.own.v, m = v.length >> 1; for(let i = 0; i < (a.own.z ? m : m - 1); i++){ if(a.own.u && a.own.u[i]) continue; const j = (i + 1) % m; [[i, j], [j, i]].forEach(([p, q]) => { if(Math.hypot(v[2 * p] - x, v[2 * p + 1] - y) < t && Math.hypot(v[2 * q] - a.x, v[2 * q + 1] - a.y) < t) n++; }); } } return n; };
  // other lines that end at the hinge: the wall beside the door. A way across the opening from wall to wall, where one is drawn, is no second side then
  const wall = a => { const t = 0.05 * a.r + 0.15; let n = 0; for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) (H.get((Math.floor(a.x / c) + i) + "|" + (Math.floor(a.y / c) + j)) || []).forEach(v => { if(v[4] === a.own || Math.hypot(v[0] - a.x, v[1] - a.y) > t || Math.hypot(v[2] - v[0], v[3] - v[1]) < 0.08 * a.r) return; if(Math.hypot(v[2] - a.e[0], v[3] - a.e[1]) > 0.15 * a.r && Math.hypot(v[2] - a.e[2], v[3] - a.e[3]) > 0.15 * a.r) n++; }); return n; };
  // an area that fills what the arc goes round
  const F = R.E.filter(e => e.t === "F" && e.A > 1 && e.A < 6000), filled = a => { const mx = a.x + ((a.e[0] + a.e[2]) / 2 - a.x) * 0.6, my = a.y + ((a.e[1] + a.e[3]) / 2 - a.y) * 0.6, q = a.r * a.r * a.sw / 2; return F.some(f => f.A > 0.5 * q && f.A < 1.3 * q && mx > f.b[0] && mx < f.b[2] && my > f.b[1] && my < f.b[3] && f.V.some(v => _pdlIn(v, mx, my))); };
  return C.filter(a => { const p = leaf(a, a.e[0], a.e[1]), q = leaf(a, a.e[2], a.e[3]); if(!p && !q) return false; if(filled(a)) return false; if(p && q) return Math.abs(a.sw - Math.PI / 2) < 0.045 && (p + q >= 3 || wall(a) > 0); return true; }).map(a => a.r);      // both sides drawn: a door only at a right angle, where its leaf has a thickness or stands at a wall
}
// A scale bar among the texts: {N, by: "bar", n: its numbers}, or null.
function _pdlBar(T){
  const Q = T.map(t => { const m = /^(\d{1,4}(?:[.,]\d{1,2})?)\s*(m|km|cm|mm|م)?\.?$/i.exec(_pdlDig(t.s).trim()); return m ? {v:Number(m[1].replace(",", ".")), u:(m[2] || "").toLowerCase(), t} : null; }).filter(Boolean), by = new Map(); let best = null;
  Q.forEach(q => { const a = q.t.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = [Math.round(q.t.r), Math.round(q.t.h * 5), Math.round((-q.t.x * s + q.t.y * c) * 2)].join(), w = q.t.w > 0 ? q.t.w : 0; q.a = q.t.x * c + q.t.y * s + (q.u ? w * String(q.t.s).replace(/[^\d.,]/g, "").length / String(q.t.s).length : w) / 2; const L = by.get(k); if(L) L.push(q); else by.set(k, [q]); });
  by.forEach(L => {
    if(L.length < 3 || L.length > 40) return; L.sort((p, q) => p.a - q.a); const z = L.findIndex(q => q.v === 0); if(z < 0) return; const S = [L[z]]; for(let i = z + 1; i < L.length; i++) if(L[i].v > S[S.length - 1].v) S.push(L[i]); else break; if(S.length < 3) return;
    const e = S[S.length - 1], k = (e.a - S[0].a) / e.v; if(!(k > 0) || S.some(q => Math.abs(S[0].a + k * q.v - q.a) > 0.9 + 0.03 * (e.a - S[0].a))) return; let u = e.u || (S.find(q => q.u) || {u:""}).u; if(!u){ const a = e.t.r * Math.PI / 180, f = T.find(t => /^(m|km|cm|mm|metres?|meters?|متر|م)\.?$/i.test(String(t.s).trim()) && Math.hypot(t.x - e.t.x - Math.cos(a) * e.t.w, t.y - e.t.y - Math.sin(a) * e.t.w) < 8 * e.t.h + 10); u = f ? f.s.trim().toLowerCase().replace(/\.$/, "") : ""; if(!u) return; }
    const f = u === "km" ? 1e6 : u === "cm" ? 10 : u === "mm" ? 1 : 1000, N = f / k, st = PDL_STD.reduce((a, b) => Math.abs(Math.log(b / N)) < Math.abs(Math.log(a / N)) ? b : a), q = {N:Math.abs(st / N - 1) < 0.03 ? st : Math.round(N * 10) / 10, by:"bar", n:S.length, s:`${S[0].v} to ${e.v} ${u}`}; if(q.N >= 5 && q.N <= 50000 && (!best || q.n > best.n)) best = q;
  });
  return best;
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
    const base = (t, e) => { const q = {t, id:"p" + (++id).toString(36), l:e.L.n}; if(e.c !== e.L.c){ let c = aci.get(e.c); if(c === undefined) aci.set(e.c, c = e.c === 0 ? 7 : dwNearestAci(_pdlHex(e.c))); q.c = c; q.tc = e.c; } if(e.d) q.lt = ltype(e.d); const w = e.t === "B" ? e.bw : e.w; if(w > 0) q.lw = _pdlLw(w); if(e.a > 0) q.op = Math.round(e.a * 100) / 100; if(e.mu) q.mu = 1; return q; };
    // v388: everything in the order it lies over each other on the page, the texts too
    const text = t => { if(!t.L || !use(t.L) || !(t.h > 0) || t.hid) return; const q = base("T", {L:t.L, c:t.c, w:0, t:"T"}), n = String(t.s).length; q.x = X(t.x); q.y = Y(t.y); q.h = t.h * k; q.s = t.s; q.r = Math.abs(t.r) < 0.05 ? 0 : t.r; if(n && t.w > 0){ const v = t.w / t.h / n; if(v > 0.15 && v < 2.5) q.tw = Math.round(v * 1000) / 1000; } if(t.f) q.pf = t.f; ents.push(q); };
    const TX = o.texts === false ? [] : R.T.map((t, i) => [t.o >= 0 ? t.o : Infinity, i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let at = 0;
    R.E.forEach(e => {
      while(at < TX.length && TX[at][0] < e.o) text(TX[at++][2]);
      if(!e.L || !use(e.L)) return; let q;
      if(e.t === "L"){ q = base("L", e); q.p = pts(e.v); if(e.w >= 1.2 && e.w * real >= 0.07){ q.t = "P"; q.v = q.p; delete q.p; q.w = e.w * k; } }
      else if(e.t === "P"){ q = base("P", e); q.v = pts(e.v); if(e.u && e.u.some(b => b)) q.b = e.u.slice(); if(e.z) q.z = 1; if(e.w >= 1.2 && e.w * real >= 0.07) q.w = e.w * k; }
      else if(e.t === "C"){ q = base("C", e); q.x = X(e.x); q.y = Y(e.y); q.r = e.r * k; }
      else if(e.t === "A"){ q = base("A", e); q.x = X(e.x); q.y = Y(e.y); q.r = e.r * k; q.a0 = e.a0; q.a1 = e.a1; }
      else if(e.t === "B" && e.bw * real < 0.045){ q = base("L", e); q.p = pts(e.v); }
      else { q = base("H", e); delete q.lw; q.lp = e.V.map(pts); q.pn = "SOLID"; q.sf = 1; q.ps = 1; q.pa = 0; }
      ents.push(q);
    });
    while(at < TX.length) text(TX[at++][2]);
  });
  return {ok:true, hdr:{ins:4, ver:"", lts:1}, layers:[...lays.values()], ltypes:LT, styles:{}, blocks:{}, ents, nEnt:ents.length, cut:false, skipped:{}, so:1, pl:P.length ? P[0].k : 0, xref:{}, img:[]};      // pl (v388): a plotted page, with the units of the drawing that a millimetre of its paper is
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

Object.assign(window, {_pdlFlat, _pdlRule, _pdlThin, _pdlFont, _pdlBar, pdlDoors, pdlTint, _pdlWords, pdlPage, pdlKind, pdlTidy, _pdlTidy, _pdlScale, pdlLayers, pdlModel, pdlDxf});
