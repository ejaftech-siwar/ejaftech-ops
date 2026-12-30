/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v371 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   Ten techniques in the drawings and their 3D (120 to 128): things kept once, finishes, curves, rounded
   shapes, grass, hinges, beams, lamps, motion blur, tone. Every drawing is invented.
   The checks that build shapes need three.js (npm i three@0.149.0); without it they are left out and say so.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v371)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 500));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
let T3 = null; try{ T3 = require("three"); }catch(e){}
const ED = `const kE = _dwE, kS = state.drawings, stub = {}, off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdRenderBg", "dwEdRenderTmp", "dwEdRenderSel", "dwEdPanel", "dwEdPanelSoon", "dwEdTitle", "dwEdTools", "dwEdSaveState", "dwEdHint", "dwEdModeHint", "dwEdApplyView", "dwEdFit", "dwSheetClose", "dwEdDraftSoon", "dwCadSync", "dwPcOpen", "dwPcEdit", "dwRkPortsOpen", "dwRkSheetOpen"].filter(k => typeof globalThis[k] === "function");
  off.forEach(k => { stub[k] = globalThis[k]; globalThis[k] = () => {}; });
  const D = x => _dwDefaults(Object.assign({id:"dq", title:"T", updatedAt:"2026-12-27T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, sym:6, txt:2.2, lvl:"GF", items:[], cables:[], walls:[], opens:[], cols:[], fx:[], trays:[], zones:[], rooms:[]}, x || {}));
  const bx = {getBoundingClientRect:() => ({left:0, top:0, right:400, bottom:600, width:400, height:600})};
  const mk = d => { _dwE = {id:d.id, d, undo:[], redo:[], view:{sys:{}, lay:{}, arch:{}, bg:true}, sel:null, mode:"select", tb:"elv", canEdit:true, s:10, tx:200, ty:300, ptr:new Map(), els:{sel:{innerHTML:""}, svg:bx, root:{classList:{toggle(){}, add(){}, remove(){}}}, tools:{classList:{toggle(){}}}, panel:{getBoundingClientRect:() => ({left:0, top:600, right:400, bottom:600, width:400, height:0}), classList:{toggle(){}, add(){}, remove(){}}}}}; state.drawings = [d]; return _dwE; };
  const P = s => s.split(" ").map(q => { const [t, u] = q.split(":"); return {t, u:u || ""}; }), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
  const EQ = () => [{id:"f", t:"odf", u:42, h:1, n:"FP-01", ports:24}, {id:"p", t:"patch", u:41, h:1, n:"PP-01", ports:24}, {id:"s", t:"switch", u:39, h:1, n:"SW-01", ports:24, sfp:4}, {id:"s2", t:"switch", u:20, h:1, n:"SW-02", ports:24, sfp:4}], rk = (x, y) => it("rk", "dc_rack", x == null ? 1 : x, y == null ? 1 : y, 0, {u:42, w:800, d:1000, eq:EQ()});
  const cb = (id, t, from, to, pts, o) => Object.assign({id, t, from, to, pts, tag:id.toUpperCase(), vert:0}, o || {}), T = (id, t, w, h, pts, o) => Object.assign({id, t, w, h, pts, tag:id.toUpperCase(), z:2.6}, o || {});
  const tot = d => dwCbAccAll(d).tot, sum = (o, re) => Object.keys(o).filter(k => re.test(k)).reduce((a, k) => a + o[k], 0), near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6), J = x => JSON.stringify(x);
  try{ `, END = ` } finally { off.forEach(k => { globalThis[k] = stub[k]; }); _dwE = kE; state.drawings = kS; }`;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${ED} ${code} ${END} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
const G = async (title, code) => { if(!T3) return; ctx.__t3 = T3; await T(title, `const kT = globalThis.THREE; globalThis.THREE = __t3; try{ ${code} } finally { globalThis.THREE = kT; }`); };
const ROOM = `const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}); const RM = x => D(Object.assign({walls:[w("w1", [0, 0], [10, 0]), w("w2", [10, 0], [10, 6]), w("w3", [10, 6], [0, 6]), w("w4", [0, 6], [0, 0]), w("w5", [5, 0], [5, 6])], rooms:[{id:"r1", nm:"Left", x:2.5, y:3}, {id:"r2", nm:"Right", x:7.5, y:3}]}, x || {}));`;

head("v371 · CURVES (3)");
await T("a curve goes through every point it was given, and a closed one comes back to its first", `
  const c = [0, 0, 4, 2, 8, 0, 12, 5], p = dwSpFlat(c, false), q = dwSpFlat([0, 0, 6, 0, 6, 4, 0, 4], true), on = (P, x, y) => { let m = 1e9; for(let i = 0; i < P.length; i += 2) m = Math.min(m, Math.hypot(P[i] - x, P[i + 1] - y)); return m; };
  return p.length > 20 && [0, 2, 4, 6].every(i => on(p, c[i], c[i + 1]) < 1e-9) && [[0, 0], [6, 0], [6, 4], [0, 4]].every(([x, y]) => on(q, x, y) < 1e-9) || J([p.length, q.length]);`);
await T("a cable drawn as a curve keeps its length when it is turned, and gives the curve up when its line is changed by hand", `
  const c = {id:"k1", t:"cat6a", cv:[0, 0, 4, 2, 8, 0], tag:"C-1"}; dwSpSet(c, false); const L = P => { let s = 0; for(let i = 2; i < P.length; i += 2) s += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]); return s; }, l0 = L(c.pts), n = c.pts.length;
  const t = 0.7, rot = P => { const o = []; for(let i = 0; i < P.length; i += 2) o.push(P[i] * Math.cos(t) - P[i + 1] * Math.sin(t), P[i] * Math.sin(t) + P[i + 1] * Math.cos(t)); return o; }; c.pts = rot(c.pts); dwSpSync(c, false); const kept = Array.isArray(c.cv) && near(L(c.pts), l0, 5e-3);
  c.pts = [0, 0, 5, 5, 9, 1]; dwSpSync(c, false); return n > 6 && kept && !c.cv || J([n, kept, c.cv]);`);
await T("a piece of ground of any shape is counted: its area, and its kerb round it in metres", `
  const d = D({zones:[{id:"z1", t:"gnd", pts:[0, 0, 10, 0, 10, 4, 0, 4], gs:"path", kb:1}]}), R = dwBoqRows(d), t = J(R); return /40/.test(t) && /28/.test(t) && /[Kk]erb/.test(t) || t.slice(0, 400);`);
await T("a pond in a lawn is cut out of it, a path across its edge lies on it, and no square metre is counted twice", `
  const Z = (id, gs, pts) => ({id, t:"gnd", gs, pts}), d = D({zones:[Z("pond", "water", [4, 4, 8, 4, 8, 6, 4, 6]), Z("lawn", "grass", [0, 0, 20, 0, 20, 10, 0, 10]), Z("path", "path", [10, -3, 11, -3, 11, 5, 10, 5]), Z("isle", "soil", [5.5, 4.5, 6.5, 4.5, 6.5, 5.5, 5.5, 5.5])]}), V = dwSpOver(d), q = id => V.get(d.zones.find(z => z.id === id)), ids = L => L.map(w => w.z.id).join();
  const R = dwBoqRows(d).filter(r => /m²/.test(J(r))).map(r => r.find(x => typeof x === "number")); return ids(q("lawn").in) === "pond" && ids(q("pond").in) === "isle" && ids(q("path").up) === "lawn" && !q("isle").up.length && dwSpNet(q("lawn")) === 192 && dwSpNet(q("pond")) === 7 || J([ids(q("lawn").in), ids(q("pond").in), ids(q("path").up), ids(q("isle").up), dwSpNet(q("lawn")), R]);`);

head("v371 · THE LIGHT OF THE LAMPS (8)");
await T("under a lamp stands what the distance says, a wall keeps the light in its room", ROOM + `
  const d = RM({items:[it("l1", "lt_down", 2.5, 3, 0, {lm:2000, h:2.8})]}), M = dwLgMap(d, {pl:0}), at = (x, y) => M.E[Math.floor((y - M.y0) / M.c) * M.nx + Math.floor((x - M.x0) / M.c)], dir = 2000 * 6 / (2 * Math.PI) / (2.8 * 2.8), e = at(2.5, 3);
  return e > dir * 0.6 && e < dir * 1.6 && at(7.5, 3) < 0.5 && at(4.5, 5.5) < e || J([e, dir, at(7.5, 3)]);`);
await T("the plan shows no light levels until they are switched on, then lines with their numbers and the average of the room", ROOM + `
  const d = RM({items:[it("l1", "lt_pan", 2.5, 3, 0, {lm:4000})]}), a = dwLxOn(d), P0 = J(dwDxfModel(d, null, {})); d.lux = {on:true}; const P = dwLxPrims(d), P1 = J(dwDxfModel(d, null, {})), t = P.filter(p => p.t === "text" || p.s).length; return !a && P.length > 3 && P1.length > P0.length && /lx/.test(J(P)) || J([a, P.length, P0.length, P1.length, t]);`);

head("v371 · ROUNDED SHAPES (4)");
await T("a cube rounded twice has the corners Catmull and Clark's rule gives, lies inside the cube and has no open edge; an edge kept sharp stays where it was", `
  const V = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], a = dwSubd(V, F, null, 2), E = new Map(); a.Q.forEach(f => f.forEach((p, i) => { const q = f[(i + 1) % 4], k = p < q ? p + "_" + q : q + "_" + p; E.set(k, (E.get(k) || 0) + 1); }));
  const c = a.P[0], inn = a.P.every(p => p.every(v => v > 0.02 && v < 0.98)), b = dwSubd(V, F, {"0_1":9, "1_2":9, "2_3":9, "0_3":9}, 2), z0 = b.P.filter(p => Math.abs(p[2]) < 1e-9).length; return a.Q.length === 96 && a.P.length === 98 && inn && [...E.values()].every(n => n === 2) && z0 > 8 || J([a.Q.length, a.P.length, inn, z0]);`);

head("v371 · THE FILM (9)");
await T("once round ends where it began; coming down ends at the view that was on the screen; the saved views are all passed", `
  const H = {t:[0, 0, 1], r:20, th:0.4, ph:1}, a = dwMvAt({path:"around", secs:10}, H, 0).p, b = dwMvAt({path:"around", secs:10}, H, 1).p, e = dwMvAt({path:"down", secs:10}, H, 1).p, d2 = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
  const V = [[0, 0, 9], [9, 0, 6], [9, 9, 3]].map(p => ({p, t:[4, 4, 0]})), O = {path:"views", secs:10}; let m = V.map(() => 1e9); for(let i = 0; i <= 2000; i++){ const q = dwMvAt(O, {V}, i / 2000).p; V.forEach((v, k) => { m[k] = Math.min(m[k], d2(q, v.p)); }); } return d2(a, b) < 1e-6 && d2(a, e) < 1e-6 && m.every(v => v < 0.05) || J([d2(a, b), d2(a, e), m]);`);
await T("the MP4 is whole: every box has the length it says, the pictures lie where the table says, and no picture is lost", `
  const L = [0, 1, 2, 3].map(i => ({b:Uint8Array.from({length:10 + i}, (_, k) => i * 16 + k), key:i === 0, ts:Math.round(i * 1e6 / 30)})), f = _dwMvJoin(dwMvMp4({w:640, h:360, fps:30, desc:Uint8Array.from([1, 77, 0, 40, 255]), color:null, L}).map(x => x instanceof Uint8Array ? x : Uint8Array.from(x)));
  const u = i => (f[i] * 16777216) + (f[i + 1] << 16) + (f[i + 2] << 8) + f[i + 3], nm = i => String.fromCharCode(f[i + 4], f[i + 5], f[i + 6], f[i + 7]), T0 = []; let p = 0; while(p < f.length){ T0.push([nm(p), p, u(p)]); p += u(p); } const find = s => { for(let i = 4; i < f.length - 4; i++) if(String.fromCharCode(f[i], f[i + 1], f[i + 2], f[i + 3]) === s) return i - 4; return -1; }, co = find("stco"), at = u(co + 16), sz = find("stsz"), n = u(sz + 16);
  return p === f.length && T0.map(x => x[0]).join() === "ftyp,moov,mdat" && n === 4 && at === T0[2][1] + 8 && f[at] === 0 && f[at + 10] === 16 || J([T0, p, f.length, at, n]);`);
await T("while the tour is filmed the page's clock goes by the film, picture by picture, and is given back afterwards", `
  if(typeof performance === "undefined") globalThis.performance = {now:() => Date.now()}; const had = window.requestAnimationFrame; const C = dwMvClock(); const s = []; let l = 0; const f = t => { s.push(t - l); l = t; window.requestAnimationFrame(f); }; l = performance.now(); window.requestAnimationFrame(f); const n0 = performance.now(); C.go(33); C.go(33); C.go(33); const el = performance.now() - n0; window.requestAnimationFrame = had; const r = s.length === 3 && s.every(v => near(v, 33, 1e-6)) && near(el, 99, 1e-6); C.end(); const t1 = performance.now(), t2 = performance.now(); return r && t2 >= t1 || J([s, el]);`);

head("v371 · KEPT ONCE, ALSO IN THE FILES (1, 2, 6)");
await G("the same thing standing in six places is found once; one that differs by a hand's breadth is not taken for it", `
  const r = new THREE.Group(), g = new THREE.BoxGeometry(1, 1, 1, 12, 12, 12), g2 = new THREE.BoxGeometry(1, 1, 1.1, 12, 12, 12), m = new THREE.MeshLambertMaterial(), mk = (q, x) => { const o = new THREE.Group(), a = new THREE.Mesh(q, m); a.position.z = 0.5; o.add(a); o.position.x = x; r.add(o); o.updateMatrix(); a.updateMatrix(); }; for(let i = 0; i < 6; i++) mk(g, i * 2); mk(g2, 20); r.updateMatrixWorld(true); const C = _dwInFind(r, null); return C.length === 1 && C[0].nodes.length === 6 || J(C.map(c => c.nodes.length));`);
await G("a GLB holds a repeated thing once with its places, its turning part on its hinge, and the same model comes out", `
  const root = new THREE.Group(), g = new THREE.BoxGeometry(1, 0.2, 2, 8, 2, 8), m = new THREE.MeshLambertMaterial({color:"#C62828"}); m.name = "Leaf"; const mx = []; for(let i = 0; i < 3; i++){ const o = new THREE.Group(), a = new THREE.Mesh(g, m); a.position.set(0.5, 0, 1); o.add(a); o.position.set(i * 3, 1, 0); o.rotation.z = i * 0.7; root.add(o); mx.push({g:o, nm:"D" + (i + 1) + " leaf", a0:0, A:q => o.rotation.z + q}); }
  const S = {root, mx}, A = dwMxTris(S, {kind:"glb"}), full = _dw3xTris({root}, {}), b = dw3xGlb(A, "T", {anim:true}), n = b[12] | b[13] << 8 | b[14] << 16, j = JSON.parse(new TextDecoder().decode(b.slice(20, 20 + n))), N = j.nodes.filter(q => /leaf/.test(q.name));
  return A.verts === full.verts && j.meshes.length === 1 && N.length === 3 && near(N[1].translation[0], 3, 1e-4) && near(N[1].translation[2], -1, 1e-4) && j.animations[0].channels.length === 3 && b.length < dw3xGlb(full, "T").length || J([A.verts, full.verts, j.meshes.length, N, b.length]);`);
await G("the 3D DXF has it as a block with inserts, on the same coordinates as before", `
  const root = new THREE.Group(), g = new THREE.BoxGeometry(1, 0.2, 2, 8, 2, 8), m = new THREE.MeshLambertMaterial({color:"#C62828"}); for(let i = 0; i < 3; i++){ const o = new THREE.Group(), a = new THREE.Mesh(g, m); a.position.set(0.5, 0, 1); o.add(a); o.position.set(i * 3, 1, 0); o.rotation.z = i * 0.7; root.add(o); }
  const S = {root, mx:[], d:{upm:1000}, cx:5000, cy:2000}, x = dw3xDxf(dwMxTris(S, {kind:"dxf"}), S), y = dw3xDxf(_dw3xTris({root}, {}), S), ex = t => /\\$EXTMAX\\r\\n10\\r\\n([^\\r]+)\\r\\n20\\r\\n([^\\r]+)/.exec(t).slice(1).map(Number); const a = ex(x), b = ex(y);
  return (x.match(/\\r\\nINSERT\\r\\n/g) || []).length === 3 && (x.match(/\\r\\nBLOCK\\r\\n/g) || []).length === 1 && !/INSERT/.test(y) && x.length < y.length * 0.6 && a[0] >= b[0] - 1 && a[0] < b[0] + 400 || J([a, b, x.length, y.length]);`);
W("the leaf of a door tells the files where its hinge is, and a file of the old kind asks for nothing new", /if\(_dwMx\) _dwMx\.push\(\{g, nm:/.test(src("73-dwg-real-fx.js")) && /_dwMx = S\.opt\.inst/.test(src("37-dwg-3d-export.js")) && /finally \{ _dw3 = prev; _dwMx = null; \}/.test(src("37-dwg-3d-export.js")));

head("v371 · SPEED FIRST, HEAVY THINGS ONLY WHEN ASKED (2, 7, 10)");
await T("beams are off and the tone is the one used so far until somebody chooses otherwise, and the choice stays on the device", `
  const g = localStorage.getItem("dw3_light"); localStorage.removeItem("dw3_light"); DW_LT.rd = false; const a = Object.assign({}, dwLt()); DW_LT.beams = true; DW_LT.tone = "true"; DW_LT.ev = 0.5; _dwLtKeep(); DW_LT.rd = false; const b = Object.assign({}, dwLt()); if(g == null) localStorage.removeItem("dw3_light"); else localStorage.setItem("dw3_light", g); DW_LT.rd = false; dwLt(); return a.beams === false && a.tone === "film" && a.ev === 0 && b.beams === true && b.tone === "true" && b.ev === 0.5 || J([a, b]);`);
{
  const f = src("121-dwg-frame.js"), l = src("125-dwg-light.js"), g = src("123-dwg-groom.js"), v = src("93-dwg-view3.js"), m = src("127-dwg-film3d.js");
  W("the sky's light on a dull surface is worked out from nine numbers, a point turned away from the sun asks for no shadow, and the fine shade is worked out in half the size", /if \( roughness > 0\.69 \) return/.test(f) && /if \( ndl <= 0\.0 \) return 1\.0;/.test(f) && /Math\.ceil\(sz\.x \/ 2\)/.test(f));
  W("grass blades are drawn round the eye only, never more than so many, and stay out of the files", /max:4200/.test(g) && /noex:1/.test(g));
  W("a cut does not draw dark sheets behind loose leaves", /m\.alphaTest > 0 \|\| \(m\.userData && m\.userData\.noex\)/.test(v));
  W("the lamps' light and the beams wait until the time of day is Night or Beams is pressed", /nt = ok && V\.tm === "night"/.test(l) && /ok && L\.beams/.test(l));
  W("the sun's shafts end at the wall of the room they fall into, and one who asks for beams where there are none is told", /!_dwaInPoly\(M\[0\] - sun\.x/.test(l) && /No lamp here throws a beam/.test(l));
  W("nothing may change the model while a film is made, and closing the view stops it", /A film is being made/.test(m) && /if\(S && S\.mv\) S\.mv\.stop = true/.test(m));
}
W("the nine new files load after the others, and the mark that the part is whole is in the last file of all (v372 added three)", /"119-dwg-drive\.js",\s*"120-dwg-instance\.js"/.test(src("01-core.js")) && !["119-dwg-drive", "128-dwg-model3d"].some(f => /function _dwNetReady/.test(src(f + ".js"))) && /function _dwNetReady/.test(src((src("01-core.js").match(/"119-dwg-drive\.js"[^\]]*/)[0].match(/[\w-]+\.js/g) || []).pop())));
if(!T3) W("the checks of shapes were left out: three.js is not installed here", true);
};
