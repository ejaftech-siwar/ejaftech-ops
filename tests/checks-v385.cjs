/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v385 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   A PDF that becomes a plan: its lines, arcs, texts, layers and scale (162),
   the walls, doors, windows and columns of a scanned sheet (163, 78), the
   window that says which of the two a page is, and what stays of a drawing
   when a PDF comes under it (164, 27, 28, 80, 83). What a finger does is in
   tests/browser-test.mjs, with a real PDF and the real reader of PDFs.
   The floor is invented: tests/tools/plan-pdf.cjs.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v385)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 1600));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "", P = require("./tools/plan-pdf.cjs"), TR = P.TRUE;
const PRE = `const J = x => JSON.stringify(x), text = h => String(h).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\\s+/g, " "), near = (a, b, e) => Math.abs(a - b) < (e || 0.02);
  const D = o => _dwDefaults(Object.assign({id:"dw", title:"T", upm:1, scale:0, paper:"A1", sym:6, txt:2.2, org:[0, 0], units:"m", walls:[], opens:[], rooms:[], cols:[], fx:[], grids:[], dims:[], trays:[], zones:[], notes:[], cables:[], plinks:[], items:[]}, o));
  const held = (d, f) => { const k = state.drawings, e = _dwE; state.drawings = [d]; _dwE = null; try{ return f(d); } finally { state.drawings = k; _dwE = e; } };
  const wall = (id, a, b) => ({id, a, b, ty:"ext", t:0.25, h:3}), hall = () => [wall("a", [2, 2], [26, 2]), wall("b", [26, 2], [26, 18]), wall("c", [26, 18], [2, 18]), wall("d", [2, 18], [2, 2])];
  // a page as a plan under a drawing, and what the wall reader makes of it
  const plan = (R, k, N, o) => { const m = pdlModel([{R, k, x:0, y:0, N}], o || {}), e = dwCadEncode(m, null, [0, 0], {minX:0, minY:0, maxX:R.w * k, maxY:R.h * k}), base = dwCadDecode(JSON.parse(_dwCadJson(e))); return {m, base, bg:dwCadViewOf(base, D({upm:1000 * k / N}))}; };
  const walls = (bg, u) => { const g = dwWlGuess(bg, u, false), In = _dwWlFeed(bg, u, {walls:g.walls, cols:g.cols, area:null}), R = _dwWlRead(In, {}), W = R.walls.filter(w => !w.off), num = L => L.map(x => dwRound(x.wd, 2)).sort((a, b) => a - b); return {W, n:W.length, doors:num(R.opens.filter(x => x.k !== "win")), wins:num(R.opens.filter(x => x.k === "win")), cols:R.cols, gaps:R.gaps.length, L:[...g.walls], th:[...new Set(W.map(w => dwRound(w.t, 2)))].sort()}; };
  const all = (r, T, e) => r.n === T.walls && r.doors.length === T.doors && r.doors.every((v, i) => near(v, T.doorW[i], e)) && r.wins.length === T.wins && r.wins.every((v, i) => near(v, T.winW[i], e)) && r.cols.length === T.cols && !r.gaps;`;
const run = async (code, x) => { ctx.__x = x; try{ return await vm.runInContext(`(async function(){ ${PRE} const X = __x; ${code} })()`, ctx); }catch(e){ return "ERR " + (e && e.stack ? e.message + " " + e.stack.split("\n").filter(l => /evalmachine|\.js:/.test(l)).slice(0, 4).join(" ") : e); } finally { delete ctx.__x; } };
const T = async (title, code, x) => { const r = await run(code, x); W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
// pages read as the app reads them, once for all checks
const page = async p => { const F = P.fake([p]); ctx.__f = F; try{ return await vm.runInContext(`(async () => { const D = await pdlPage(__f.lib, __f.pdf, 1), K = pdlKind(D), R = await pdlTidy(D, {}); return {D, K, R, S:_pdlScale(R)}; })()`, ctx); } finally { delete ctx.__f; } };
const A = P.floor({}), a = await page(A), bare = await page(P.floor({names:false, N:50, w:841, h:594}));

head("v385 · THE LINES OF A PDF");
await T("a page printed from CAD is known as one of real lines; its texts, arcs, filled columns and layers are read, not painted", `
  const n = t => X.R.E.filter(e => e.t === t).length, L = pdlLayers(X.R, 100).map(l => l.n); return X.K.k === "lines" && X.R.T.length === 12 && X.R.T.some(t => t.s === "SERVER ROOM" && near(t.h, 2.5, 0.05)) && n("A") === 6 && ["A-WALL", "A-DOOR", "A-GLAZ", "A-TEXT", "TITLE"].every(q => L.includes(q)) || J([X.K, X.R.T.length, n("A"), L]);`, a);
await T("its scale comes from its dimensions, also where they stand in a chain on one line with an axis across it, and what the title block says is named beside it", `
  const d = X.S[0], t = X.S.find(q => q.by === "text"); return d.by === "dims" && d.N === 100 && d.n === 3 && t.N === 100 && near(d.door, 0.9, 0.11) || J(X.S);`, a);
await T("nine walls with their thickness, six doors, five windows and two columns come out of it, as wide as they are drawn", `
  const r = walls(plan(X.p.R, 100, 100).bg, 1000); return all(r, X.T, 0.011) && J(r.th) === "[0.15,0.25]" && J(r.L) === '["A-WALL"]' || J([r.n, r.doors, r.wins, r.cols.length, r.gaps, r.th, r.L]);`, {p:a, T:TR});
await T("the same where the PDF has no layers: the lines are told apart by colour and width, and the walls are found among them, at 1:50", `
  const r = walls(plan(X.p.R, 50, 50).bg, 1000); return X.p.S[0].by === "dims" && X.p.S[0].N === 50 && all(r, X.T, 0.011) && /^PDF black 0\\.50 mm$/.test(r.L.join()) || J([X.p.S.slice(0, 2), r.n, r.doors, r.wins, r.cols.length, r.L]);`, {p:bare, T:TR});
await T("each line, arc, text and fill is an object that the CAD tools can change, on its own layer, in the units of the drawing", `
  const q = plan(X.R, 0.1, 100), C = q.bg.cad, t = C.ents.find(e => e.t === "T" && e.s === "STORE"), c = C.ents.filter(e => e.t === "A"); return C.ents.length === X.R.E.length + 12 && new Set(C.ents.map(e => e.id)).size === C.ents.length && t && t.l === "A-TEXT" && near(t.h, 0.25, 0.01) && c.length === 6 && c.every(e => e.r > 0.89 && e.r < 1.01) && C.ents.some(e => e.t === "H" && e.l === "S-COLS") || J([C.ents.length, X.R.E.length, t, c.length]);`, a);
await T("broken lines stay one line with its pattern, whether the PDF keeps the pattern or has cut it into pieces", `
  const q = plan(X.a.R, 100, 100).m, g = q.ents.filter(e => e.l === "A-GRID"), p = (q.ltypes[(g[0] || {}).lt] || {}).p; const h = X.b.R.E.filter(e => e.d); return g.length === 2 && p && p.length === 4 && near(p[0], 600, 1) && h.length === 2 && h.every(e => near(Math.hypot(e.v[2] - e.v[0], e.v[3] - e.v[1]), 182, 6)) || J([g, q.ltypes, h]);`, {a, b:await page(Object.assign({}, A, {L:A.L.flatMap(q => { if(!q.d) return [q]; const o = [], x = q.p[0]; for(let y = q.p[1], i = 0; y < q.p[3]; y += q.d[i % 4], i++) if(i % 2 === 0) o.push({t:"l", ly:q.ly, w:q.w, p:[x, y, x, Math.min(q.p[3], y + q.d[i % 4])]}); return o; })}))});
{
  const strokes = []; for(let i = 0; i < 7; i++) strokes.push({t:"l", ly:"A-TEXT", w:0.18, p:[200 + i * 3, 200, 201.5 + i * 3, 203, 203 - 0.4 + i * 3, 200]}); const k = 72 / 25.4;
  const q = Object.assign({}, A, {L:A.L.concat(strokes), notes:[{id:"n1", titleObj:{str:"AutoCAD SHX Text"}, contentsObj:{str:"PLANT RM"}, rect:[199.5 * k, 199.5 * k, 221.5 * k, 203.5 * k]}, {id:"n2", titleObj:{str:"Somebody"}, contentsObj:{str:"call me"}, rect:[0, 0, 50, 50]}]});
  await T("letters that AutoCAD has plotted as strokes (SHX fonts) become the text that it has put beside them as a comment; comments of people are left alone", `
    const t = X.R.T.find(q => q.s === "PLANT RM"); return !!t && near(t.h, 3, 0.8) && !X.R.T.some(q => /call me/.test(q.s)) && !X.R.E.some(e => e.b && e.b[0] > 199 && e.b[2] < 222.5 && e.b[1] > 199 && e.b[3] < 204) || J([t, X.R.T.length, X.R.info]);`, await page(q));
}
await T("letters that stand one by one become words again, Arabic ones from their shapes and in the order they are read", `
  const g = (s, x, w) => ({s, x, y:10, h:3, r:0, w, c:0, l:-1, hid:0}), a = _pdlWords(["\\uFE94", "\\uFED3", "\\uFEAE", "\\uFECF"].map((s, i) => g(s, 10 + i * 2.2, 2.2))), b = _pdlWords([..."SERVER"].map((s, i) => g(s, 10 + i * 2.4, 2.3)).concat(g("7", 25.3, 2))); return a.length === 1 && a[0].s === "\\u063A\\u0631\\u0641\\u0629" && b.length === 1 && b[0].s === "SERVER 7" || J([a, b]);`);
await T("a page that says 1:100 and was printed at half its size is taken at 1:200, by its dimensions, and the window says why", `
  const I = {no:1, N:X.S.indexOf(X.S[0]), own:"", how:"lines", pg:null}, p = {no:1, k:"lines", w:X.D.w, h:X.D.h, R:X.R, S:X.S}; I.pg = new Map([[1, p]]); const h = text(dwPdScaleHTML(I, p, {d:null, has:false, upm:0}, null)); return X.S[0].N === 200 && X.S[0].by === "dims" && dwPdScale(I) === 200 && /says 1:100, but its dimensions fit 1:200/.test(h) || J([X.S, h.slice(0, 400)]);`, await page(P.floor({N:200, say:"SCALE 1:100"})));
await T("without dimensions and without a word on the scale it is only a guess from the doors, and called one", `
  const p = {no:1, k:"lines", w:X.D.w, h:X.D.h, R:X.R, S:X.S}, I = {no:1, N:0, own:"", pg:new Map([[1, p]])}, h = text(dwPdScaleHTML(I, p, {d:null, has:false, upm:0}, null)); return X.S.length === 1 && X.S[0].by === "doors" && X.S[0].N === 100 && /a guess, from its doors/.test(h) && /only a guess\\. Check a length/.test(h) || J([X.S, h]);`, await page(P.floor({dims:false, say:""})));
await T("pages become one file with their edges, for a building of several floors, and nothing is lost on the way", `
  const m = pdlModel([{R:X.R, k:100, x:0, y:0, N:100}, {R:X.R, k:100, x:60000, y:0, N:100}], {}), q = await dwCadParse(new TextEncoder().encode(pdlDxf(m, [[0, 0, 42000, 29700], [60000, 0, 102000, 29700]])).buffer), w = q.ents.filter(e => e.l === "A-WALL"); return q.ok && q.ents.length === m.ents.length + 2 && q.ents.filter(e => e.l === "PDF page edge").length === 2 && w.length === 2 * X.R.E.filter(e => e.L && e.L.n === "A-WALL").length || J([q.ok, q.ents && q.ents.length, m.ents.length, w.length]);`, a);

head("v385 · A SCANNED PLAN");
const S0 = P.scan(A, {dpi:150, turn:0.6}), sc = await page({w:420, h:297, scan:S0});
await T("a scanned page is known as a picture with the points it has, and the window says so, with what will have to be corrected by hand", `
  const K = _dwPdKind({k:X.K.k, px:X.K.px, share:X.K.share, n:X.K.n}), L = _dwPdKind({k:"lines", cnt:271, txt:34, share:0}); return X.K.k === "scan" && Math.abs(X.K.px - 2480) < 4 && K[0] === "ask" && /only a picture/.test(K[1]) && /no lines, only dots/.test(K[2]) && /correct by hand/.test(K[2]) && /Texts and furniture stay a picture/.test(K[2]) && L[0] === "ok" && /Real lines/.test(L[1]) || J([X.K, K, L]);`, sc);
await T("its walls, doors, windows and columns are found in the picture, askew and with grain as it is, and nothing is made of its letters, furniture and axes", `
  const t0 = Date.now(), R = _sknRead(X.s.px, X.s.w, X.s.h, {mm:X.s.w / 420}), bg = sknBg(R), u = X.s.w / 42, r = walls(bg, u); return Math.abs(Math.abs(R.skew) - 0.6) < 0.08 && bg.scan === 1 && all(r, X.T, 0.035) && r.W.every(w => Math.abs(w.t - 0.25) < 0.03 || Math.abs(w.t - 0.15) < 0.03) || J([R.skew, R.seg.length, R.arc.length, R.sol.length, r.n, r.doors, r.wins, r.cols.length, r.gaps, r.W.map(w => dwRound(w.t, 3))]);`, {s:S0, T:TR});
await T("where the picture lies under a drawing in metres, the walls come out where they are seen on it", `
  const R = _sknRead(X.s.px, X.s.w, X.s.h, {mm:X.s.w / 420}), k = 42 / X.s.w, a = sknBg(R), b = sknBg(R, 1, {k, x:-5, y:31}), p = a.layers[0].polys[0].p, q = b.layers[0].polys[0].p; return near(q[0] + b.o[0], p[0] * k - 5, 1e-6) && near(q[1] + b.o[1], p[1] * k + 31, 1e-6) && near(b.ext.minX, -5, 1e-6) && near(b.ext.maxY, 31, 1e-6) && walls(b, 1).n === X.T.walls || J([[...p], [...q], k, b.o, b.ext]);`, {s:S0, T:TR});
await T("an empty sheet with the grain and the shadow of a scanner gives no wall", `
  const R = _sknRead(X.px, X.w, X.h, {mm:X.w / 420}), r = R.seg.length ? walls(sknBg(R), X.w / 42).n : 0; return r === 0 && R.seg.length < 4 || J([R.seg.length, r]);`, P.scan({w:420, h:297, L:[]}, {dpi:100}));

head("v385 · WHAT IS DRAWN STAYS");
await T("under a drawing that holds something the page comes in at the drawing's own units and scale, round the middle of it; on an empty one in millimetres", `
  const p = {k:"lines", w:420, h:297, R:X.R}; const on = held(D({walls:hall()}), d => dwPdPlace(dwPdHost("dw"), p, 100)), no = held(D({upm:0, units:"px"}), d => dwPdPlace(dwPdHost("dw"), p, 100)), m = dwPdMid(p); return near(on.k, 0.1, 1e-9) && on.upm === 1 && on.units === "m" && on.off === true && near(on.x + m[0] * on.k, 14, 0.02) && near(on.y + m[1] * on.k, 10, 0.02) && no.k === 100 && no.x === 0 && no.upm === 1000 && !no.off || J([on, no, m]);`, a);
await T("the same page again, or a newer one of the same size, goes exactly where the plan lies", `
  const b = {fid:"f", kind:"dxf", cad:2, ext:{minX:0, minY:0, maxX:42, maxY:29.7}, pdf:{p:1, n:1, w:420, h:297, N:100, k:0.1, x:-3, y:4}}; const q = held(D({walls:hall(), bg:b}), d => dwPdPlace(dwPdHost("dw"), {k:"lines", w:420, h:297, R:X.R}, 100)); return q.k === 0.1 && q.x === -3 && q.y === 4 && q.upm === 1 && !q.off || J(q);`, a);
await T("objects that a person has put on the old plan with the CAD tools go over to the new one; lines of the old plan do not", `
  const q = plan(X.R, 100, 100), d = D({upm:1000, bg:{fid:"f", kind:"dxf", cad:2}}), id = dwCadNewId(); const c = dwCadOf(d); c.add.push({t:"L", id, l:"MINE", p:[0, 0, 5000, 0]}); c.nl = [{n:"MINE", c:3, k:"MINE"}]; c.mod = {[q.base.ents[0].id]:{c:1}}; dwCadTouch(c); const kI = window._dwImp; window._dwImp = {did:"dw", base:q.base}; try{ return held(d, () => { const o = dwPdOwn("dw"), H = dwPdHost("dw"); return o.ents.length === 1 && o.ents[0].id === id && o.m.layers.some(l => l.n === "MINE") && H.own === 1 && H.has === true || J([o.ents, H.own]); }); } finally { window._dwImp = kI; }`, a);
await T("a picture under a drawing lies where it was put, and a picture of a drawing made before is painted as it always was", `
  const o = held(D({walls:hall()}), d => dwPdUnder("dw", 2000, 1000)), n = held(D({upm:0, units:"px"}), d => dwPdUnder("dw", 2000, 1000)), a = dwBgImg({w:800, h:600}, "u"), b = dwBgImg({w:800, h:600, px:{k:0.01, x:2, y:3}}, "u"); return o && o.upm === 1 && near(o.px.x + 1000 * o.px.k, 14, 0.01) && near(o.px.y - 500 * o.px.k, 10, 0.01) && n === null && !("px" in a) && b.px.k === 0.01 || J([o, n, a, b]);`);
await T("two corners move the plan: a shift by one pair, a turn and a size by two, a slip of a finger of less than a fifth of a degree or of 0.4 % counts for none", `
  const M = (...p) => dwPdMatrix(p, 1), at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], s = M(1, 1, 4, 3), t = M(0, 0, 10, 10, 20, 0, 10, 30), z = M(0, 0, 5, 5, 10, 0, 25, 5), e = M(0, 0, 1, 1, 30, 0, 31.05, 1.05), q = at(t, 20, 0); return J(at(s, 2, 2)) === "[5,4]" && near(q[0], 10) && near(q[1], 30) && near(t[0], 0, 1e-12) && near(Math.hypot(z[0], z[1]), 2, 1e-9) && e[0] === 1 && e[1] === 0 && M(0, 0, 1, 1, 0, 0, 2, 2) === null || J([s, t, z, e]);`);
await T("a floor that came from a PDF waits for its walls and not for devices, which a PDF does not know; one from AutoCAD waits for both", `
  const f = o => dwFlWait(D(Object.assign({bld:{id:"b", i:0, lb:"GF"}, bg:Object.assign({fid:"f", kind:"dxf", cad:2, nw:1}, o)}))); return J(f({pdf:{n:3}})) === '["walls"]' && J(f({})) === '["walls","devices"]' || J([f({pdf:{n:3}}), f({})]);`);
await T("a plan is called what it is: an AutoCAD plan, a PDF plan, a scanned plan or a picture", `
  const n = b => dwPlanNm({bg:b}); return J([n({kind:"dxf"}), n({kind:"dxf", pdf:{}}), n({kind:"dxf", scan:1, pdf:{}}), n({kind:"img"}), n({kind:"pdf"})]) === '["AutoCAD plan","PDF plan","scanned plan","picture","PDF plan"]' || J([n({kind:"dxf"}), n({kind:"dxf", pdf:{}}), n({kind:"img"})]);`);
await T("the window shows what the page is, how it can come in, and what stays of the drawing under it", `
  const kG = document.getElementById, kI = window._dwImp, kP = window._dwImp, el = {innerHTML:""}, kU = uiPatch; uiPatch = (e, h) => { e.innerHTML = h; }; document.getElementById = id => id === "dwPd" ? el : kG.call(document, id);
  const p = {no:1, k:"lines", n:127, share:0, px:0, w:420, h:297, left:{pattern:2}, R:X.R, S:X.S, cnt:X.R.E.length, txt:12, off:new Set()}; window._dwImp = {did:"dw", name:"sample.pdf", pdf:{}, n:1, no:1, pg:new Map([[1, p]]), many:null, N:0, own:"", texts:true, col:"color", res:3072, str:true, how:"lines"};
  try{ return held(D({walls:hall()}), () => { dwPdDraw(); const a = text(el.innerHTML); window._dwImp.how = "walls"; Object.assign(p, {k:"scan", px:2480, R:null, S:[], cnt:0, txt:0}); window._dwImp.N = "cal"; dwPdDraw(); const b = text(el.innerHTML); return /Real lines/.test(a) && /12 texts/.test(a) && /Lines that can be edited/.test(a) && /A picture under the drawing/.test(a) && /2 areas filled with a pattern/.test(a) && /What is drawn already stays as it is/.test(a) && /A scan: only a picture/.test(b) && /its walls read from it/.test(b) && /Rough lines traced/.test(b) || J([a.slice(0, 900), b.slice(0, 700)]); }); } finally { document.getElementById = kG; window._dwImp = kI; uiPatch = kU; }`, a);

head("v385 · FILES");
{
  const L = ["162-dwg-pdflines", "163-dwg-scanlines", "164-dwg-pdfplan"], core = src("01-core.js"), sw = src("sw.js"), rd = src("README.md"), en = src("CHANGELOG.md").split(/^## /m).find(s => s.startsWith("v385 ")) || "", b = src("tests/browser-test.mjs");
  W("the three new files load after the others and are kept for work without a network, and the mark that the part is whole stands in the last file of all (166 since v388)", core.replace(/",\s*"/g, '","').includes(`"161-dwg-sitevideo.js",${L.map(f => `"${f}.js"`).join(",")},"166-dwg-pdfpages.js"]`) && L.every(f => sw.includes(`./min/${f}.js`) && exists(`min/${f}.js`)) && /function _dwNetReady\(\)\{ return true; \}\s*$/.test(src("166-dwg-pdfpages.js")) && L.every(f => !/_dwNetReady/.test(src(f + ".js"))));
  W("what runs in a worker needs nothing from outside itself", ["_pdlTidy", "_sknRead"].every(f => { try{ const s = vm.runInContext(f + ".toString()", ctx); const g = vm.createContext({console:undefined}); vm.runInContext("var core=" + s, g); return vm.runInContext(f === "_pdlTidy" ? "core({w:420,h:297,G:[{k:0,v:[10,10,90,10],z:0,c:0,w:0.5,d:null,l:-1}],T:[],L:[],I:[],N:[]},{}).E.length===1" : "Array.isArray(core(new Uint8Array(40000).fill(240),200,200,{}).seg)", g); }catch(e){ console.log(f, e.message); return false; } }));
  W("a real browser imports a PDF, keeps its walls, and reads a scan", /v385: a PDF/.test(b) && /v385: a scan/.test(b) && b.includes("plan-pdf.cjs"));
  W("the README and the release notes say what is new, what was tried, where it comes from, and what a PDF does not give", L.every(f => rd.includes("`" + f + ".js`")) && rd.includes("tests/checks-v385.cjs") && /PDFSHX/.test(en) && /Apache/.test(en) && /Known limits/.test(en) && /real phone/.test(en) && /What was tried/.test(en));
}
};
