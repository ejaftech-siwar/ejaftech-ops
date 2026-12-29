/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v348 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after tests/checks-v347.cjs.
   Models that look like the real thing (72 to 74), roads and what stands round
   a building (75), length and width changed by dragging (76), the outline of a
   selected object and the pictures on the tool buttons. The models themselves
   need three.js and WebGL: tests/browser-test.mjs builds them in Chromium.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v348)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
const W = (title, ok, why) => check(!!ok, title + " (v348)", title + " — not so", ok ? "" : String(why || "").slice(0, 400));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// an editor on a drawing, with the parts of the page it paints left out
const ED = `const kE = _dwE, kS = state.drawings, stub = {}, off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdPanel", "dwEdPanelSoon", "dwEdTitle", "dwEdSaveState", "dwEdHint", "dwEdModeHint", "dwEdApplyView", "dwEdRenderTmp", "dwEdKeepView", "dwEdRenderSel", "toast"];
  const real = dwEdRenderSel; off.forEach(k => { stub[k] = globalThis[k]; globalThis[k] = () => {}; }); const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
  const D = x => _dwDefaults(Object.assign({id:"dq", title:"T", updatedAt:"2026-12-27T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, sym:6, txt:2.2, items:[], cables:[], walls:[], opens:[], cols:[], fx:[]}, x || {}));
  const mk = (d, x) => { const sel = {innerHTML:""}; _dwE = Object.assign({id:d.id, d, undo:[], redo:[], view:{sys:{}, lay:{}, arch:{}}, sel:null, mode:"select", tb:"elv", canEdit:true, s:10, tx:200, ty:300, ptr:new Map(), els:{sel, svg:{getBoundingClientRect:() => ({width:400, height:600})}}}, x || {}); return _dwE; };
  const it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:Object.assign(JSON.parse(JSON.stringify(dwDefaultProps(k) || {})), p || {})});
  const pull = (f, dx, dy) => { const h = dwEdHandles().find(f); if(!h) return null; const g = {h, w:[h.x, h.y]}; dwEdBegin(); dwRzStart(g); for(let i = 1; i <= 5; i++) dwRzTo(g, [h.x + dx * i / 5, h.y + dy * i / 5]); dwRzEnd(g); return h; }, H = (ax, sg) => h => h.k === "rz" && h.ax === ax && h.sg === sg;
  try{ `, END = ` } finally { off.forEach(k => { globalThis[k] = stub[k]; }); _dwE = kE; state.drawings = kS; }`;

head("v348 · MODELS THAT LOOK LIKE THE REAL THING");
{
  const core = src("01-core.js"), sw = src("sw.js"), part = (/drawings:\{[\s\S]*?files:\[([\s\S]*?)\]/.exec(core) || [])[1] || "", at = n => part.indexOf(`"${n}`);
  W("the five new parts load with the drawing editor, before the buildings that use them, and are on the phone for a day without a signal", ["72-dwg-real.js", "73-dwg-real-fx.js", "74-dwg-real-dev.js", "75-dwg-road.js", "76-dwg-resize.js"].every(f => at(f) > 0 && at(f) < at("68-dwg-templates.js") && sw.includes("./min/" + f) && exists("min/" + f)), part);
}
await T("every piece of furniture, sanitary ware, stair, lift and shaft has a model of its own, not a block", `const L = Object.keys(DW_FX).filter(k => typeof _dwRf[k] !== "function"); return L.length ? L.join() : Object.keys(DW_FX).length > 20;`);
await T("every kind of device has one too; what is not in the list of 74 is a cabinet, a rack unit or a site item with its own", `
  const own = /^(rd_|site_|pk_|dt_|pv_|pw_|dc_|cam_|net_|lp_|ftth_o|tv_|veh_|env_(t3|rpdu|door)$)/, L = Object.keys(DW_KINDS).filter(k => !DW_RD[k] && !own.test(k) && !["nvr", "acs_door", "pa_amp", "pole", "bms_ws", "sup_cyl", "lt_pole"].includes(k)); return L.length ? "no model: " + L.join() : true;`);
await T("where the 3D library is not there the drawings still open: the new models step aside", `const T0 = globalThis.THREE; try{ globalThis.THREE = undefined; return dwRlOk() === false; }finally{ globalThis.THREE = T0; }`);
await T("a building of several floors keeps the real furniture on every floor, and in a very large one the floors one looks into; cars and trees outside never go back to blocks", `
  const F = (n, k, out) => Array.from({length:n}, (_, i) => ({id:"f" + i, items:i || !out ? [] : [{k:"pk_bays", p:{n:20}}, {k:"site_tree", p:{n:10}}, {k:"rd_road", p:{}}], fx:Array.from({length:k}, () => ({k:"sofa"}))})), all = f => f.map((_, i) => i);
  const a = F(4, 80, 1), A = _dwB3Dets(a, all(a), {dev:true}, new Set()), b = F(12, 190, 1), B = _dwB3Dets(b, all(b), {dev:true}, new Set([11])), c = F(2, 20), C = _dwB3Dets(c, all(c), {dev:true}, new Set([1]));
  return [0, 1, 2, 3].every(k => A[k] >= 1) && A.out >= 1 && B[11] >= 1 && B[0] === 0 && B.out >= 1 && C[1] === 2 || JSON.stringify([A, B, C]);`);
W("in 3D what stands outside is drawn by its own level of detail", /const one = \(it, rz\) => typeof dwRlAt === "function" \? dwRlAt\(it, /.test(src("32-dwg-threed.js")) && /const w = Math\.max\(1, _dwRlOut \|\| _dwRlDet\)/.test(src("72-dwg-real.js")));
W("what is cut at a height keeps its shape (a corner shared by two triangles was moved twice)", /const q = p\.clone\(\)\.applyMatrix4\(Mi\)/.test(src("73-dwg-real-fx.js")));
W("a fixture that is mirrored goes out to other programs with its faces the right way round", !/if\(det < 0\)[^\n]*n\w* = -/.test(src("37-dwg-3d-export.js")) && /_dw3xWeld/.test(src("37-dwg-3d-export.js")));
W("the pictures, the camera's view, the photo of the site and the rack use the same finishes as the 3D view", ["37-dwg-3d-export.js", "59-dwg-rack3d.js", "62-dwg-eye.js", "63-dwg-onsite.js", "71-dwg-stack-out.js"].every(f => /dwRl(Finish|Fit|Skin|Dress)/.test(src(f))));

head("v348 · ROADS AND WHAT STANDS ROUND A BUILDING");
await T("a road has its lanes, kerbs and sidewalks, and its quantities are right", ED + `
  const r = it("r", "rd_road", 0, 0, 0, {len:40, n:4, md:2, sl:1.5}), d = D({items:[r]}), S = dwMdSize(r), Q = {}; dwCbItemBoq(r, d, (k, q) => { Q[q[1]] = (Q[q[1]] || 0) + q[5]; });
  const g = t => { const k = Object.keys(Q).find(k => t.test(k)); return k ? Q[k] : null; };
  return near(S.D, 40000) && near(S.W, (4 * 3.5 + 2 + 0.3 + 1.5 + 2) * 1000, 1) && near(g(/asphalt/i), 560, 0.01) && near(g(/^Kerb/), 160, 0.01) && near(g(/^Sidewalk/), 140, 0.01) && near(g(/^Median/), 80, 0.01) || JSON.stringify([S.W, Q]);` + END);
await T("a bend has the area of its arc, turns to either side, and starts and ends square to the road it joins", ED + `
  const L = ["l", "r"].map(tr => dwRdRun(it("c", "rd_curve", 0, 0, 0, {an:90, ra:20, tr}))); if(!L.every(R => near(R.area, Math.PI / 2 * 20 * 7, 0.01))) return L.map(R => R.area).join();
  return L.every((R, i) => { const [a, b] = R.ports; return near(((a.a % 360) + 360) % 360, 180) && near(((b.a % 360) + 360) % 360, i ? 270 : 90) && near(Math.hypot(b.x - a.x, b.y - a.y), 20 * Math.SQRT2, 1e-6); }) || JSON.stringify(L.map(R => R.ports));` + END);
await T("ends of roads that are brought together join, at any angle, and the piece that joined takes its road's direction", ED + `
  const a = it("a", "rd_road", 0, 0, 30, {len:40}), b = it("b", "rd_curve", 0, 0, 20, {}), d = D({items:[a, b]}), p = dwRdPorts(a, d)[1], m = dwRdPorts(b, d)[0]; b.x += p.x - m.x + 0.8; b.y += p.y - m.y - 0.6; const j = dwRdJoin(b, d, 2, 25), q = dwRdPorts(b, d)[0];
  return !!j && near(q.x, p.x, 1e-3) && near(q.y, p.y, 1e-3) && near(b.a, 30, 1e-6) || JSON.stringify([!!j, q.x - p.x, q.y - p.y, b.a]);` + END);
await T("a crossing and an entrance take the width of their road and stay on it when it moves, turns or gets more lanes", ED + `
  const r = it("r", "rd_road", 0, 0, 0, {len:60}), z = it("z", "rd_zeb", 10, 1, 40), e = it("e", "rd_ent", -12, 6, 0), d = D({items:[r, z, e]}); const s = dwRdSeat(z, d, 3) && dwRdSeat(e, d, 6); if(!s || !near(z.y, 0) || !near(z.a, 0) || !near(z.p.len, 7) || !near(e.a, 90)) return JSON.stringify([s, z, e]);
  mk(d, {sel:{t:"item", id:"r"}}); dwSetP("p.n", "4", 1); if(!near(z.p.len, 14) || !near(z.x, 10)) return "lanes " + JSON.stringify([z, r]);
  dwSetP("a", "90", 1); return near(z.x, 0, 0.01) && near(z.y, 10, 0.01) && near(z.a, 90) && dwRdOn(e, d) === r || JSON.stringify([z.x, z.y, z.a]);` + END);
await T("roads print on their own layer, have a sheet in Excel, and a tap in the empty corner of a bend finds what is under it", ED + `
  const d = D({items:[it("r", "rd_road", 0, 0), it("c", "rd_curve", 60, 0, 0, {ra:30}), it("g", "site_area", 60, 0, 0, {len:60, wd:60})]}), x = dwDxfModel(d, null, {cov:true, lbl:true, arch:true, view:{}}), S0 = []; dwArchSheets(d, (n, h, c, r) => { S0.push(n + ":" + r.length); }); const S = S0.join();
  const c = d.items[1], R = dwRdRun(c); return /C-ROAD/.test(x) && /Road/.test(S) && dwRdMiss(c, -R.D / 2 + 1, R.W / 2 - 1) === true && dwRdMiss(c, ...R.at(R.len / 2, 0)) === false || JSON.stringify([/C-ROAD/.test(x), S.slice(0, 200)]);` + END);
await T("the surroundings of a building in one step: road, entrance, bays, carport, garden, trees, fence and gate, none of them inside the walls", ED + `
  const w = [[0, 0], [30, 0], [30, 18], [0, 18]], d = D({walls:w.map((a, i) => ({id:"w" + i, ty:"ext", a, b:w[(i + 1) % 4], t:0.25, h:3.5}))}), bad = [];
  ["b", "t", "l", "r"].forEach(side => { const L = dwSurrItems(d, Object.assign({}, DW_SURR_DEF, {side})), ks = new Set(L.map(q => q.k)); ["rd_road", "rd_ent", "pk_bays", "pk_cp", "site_area", "site_tree", "site_fence", "site_gate"].forEach(k => { if(!ks.has(k)) bad.push(side + " no " + k); });
    L.forEach((q, i) => { const c = dwItemCorners(it("i" + i, q.k, q.x, q.y, q.a, q.p), d), m = c.reduce((s, p) => [s[0] + p[0] / c.length, s[1] + p[1] / c.length], [0, 0]); if(m[0] > 1 && m[0] < 29 && m[1] > 1 && m[1] < 17) bad.push(side + " " + q.k + " in the building"); if(!isFinite(q.x + q.y + q.a)) bad.push(q.k); }); });
  return bad.length ? bad.slice(0, 6).join("; ") : true;` + END);
await T("the labels of what is drawn in one step lie on no other label and not on the building, for every side of the road", ED + `
  const w = [[0, 0], [24, 0], [24, 14], [0, 14]], bad = [], wd = q => String(q.s).length * q.h * (q.b ? 0.6 : 0.55);
  [{side:"b"}, {side:"r", trees:"palm"}, {side:"t", bays:0, grd:4, trees:"cyp"}, {side:"l", n:4, grd:10, trees:"shade", cp:false}].forEach(o => { const d = D({walls:w.map((a, i) => ({id:"w" + i, ty:"ext", a, b:w[(i + 1) % 4], t:0.25, h:3.5}))}); d.items = dwSurrItems(d, Object.assign({}, DW_SURR_DEF, o)).map((q, i) => { const x = it("i" + i, q.k, q.x, q.y, q.a, q.p); x.tag = "XX-0" + (10 + i); return x; });
    d.items.filter(i => i.k === "rd_ent").forEach(i => dwRdSeat(i, d, 3)); dwLblPlace(d, d.items);
    const L = d.items.flatMap(i => dwItemPrims(i, d, {}).filter(q => q.t === "x" && /^XX/.test(q.s)).map(q => { const l = q.al === "c" ? wd(q) / 2 : q.al === "r" ? wd(q) : 0, t = q.va === "m" ? q.h / 2 : q.va === "b" ? q.h : 0; return {s:q.s, b:q.r ? [q.x - q.h / 2, q.y - wd(q) / 2, q.x + q.h / 2, q.y + wd(q) / 2] : [q.x - l, q.y + t - q.h, q.x - l + wd(q), q.y + t]}; }));
    L.forEach((a, i) => { L.slice(i + 1).forEach(b => { if(a.b[0] < b.b[2] && a.b[2] > b.b[0] && a.b[1] < b.b[3] && a.b[3] > b.b[1]) bad.push(o.side + " " + a.s + "/" + b.s); }); if(a.b[0] < 23.8 && a.b[2] > 0.2 && a.b[1] < 13.8 && a.b[3] > 0.2) bad.push(o.side + " " + a.s + " on the building"); }); if(L.length < d.items.length) bad.push(o.side + " labels missing"); });
  return bad.length ? bad.slice(0, 8).join("; ") : true;` + END);
await T("a label place chosen by hand counts, an old drawing keeps its own, and a road is named along itself", ED + `
  const a = it("a", "site_area", 0, 0, 0, {len:20, wd:10}), r = it("r", "rd_road", 0, -30, 90, {len:40}), d = D({items:[a, r]}), X = i => dwItemPrims(i, d, {}).filter(q => q.t === "x"); const old = X(a)[0]; if(old.al !== "l" || old.va !== "t") return "old " + JSON.stringify(old);
  a.lo = [0, 0]; if(X(a)[0].al !== "c" || !near(X(a)[0].x, 0)) return "free " + JSON.stringify(X(a)[0]); mk(d, {sel:{t:"item", id:"a"}}); dwSetP("lp", "tr"); const n = X(a)[0]; if(a.lo || n.al !== "l" || n.va !== "b") return "hand " + JSON.stringify([a.lo, n]);
  a.l1 = true; const q = X(r); return X(a).length === 1 && q.length === 1 && near(q[0].r, 90, 1e-3) && /^R .*40 m/.test(q[0].s) || JSON.stringify(q);` + END);
await T("the garden, the road and the car park stay in 3D when the devices are hidden", `return ["site_tree", "site_area", "pk_cp", "rd_road", "lt_pole"].every(k => dwOutdoor({k})) && !["cam_dome", "dc_rack", "fa_smoke"].some(k => dwOutdoor({k}));`);
await T("the drawn elevations of a building show its trees, fence and carport, and keep their size and scale", ED + `
  const F = _dwTpDocs(dwTplFloors({ty:"off", L:30, W:18, nf:2, nb:1, rf:false}), {nm:"H", no:"DWG-1", paper:"A1", project:"P"}).map((d, i) => Object.assign(_dwDefaults(d), {id:"d" + i})), g = F.find(d => d.bld.i === 0), a = dwBldFace(F, "front"), n0 = a.Q.length;
  dwSurrItems(g, DW_SURR_DEF).forEach((q, i) => g.items.push(it("s" + i, q.k, q.x, q.y, q.a, q.p))); const b = dwBldFace(F, "front"); return b.Q.length > n0 + 5 && near(a.s0, b.s0) && near(a.s1, b.s1) && near(a.top, b.top) || JSON.stringify([n0, b.Q.length, a.s0, b.s0]);` + END);

head("v348 · LENGTH AND WIDTH BY DRAGGING");
await T("the side that is pulled moves and the one across from it stays where it was, at any angle", ED + `
  const L = [["site_area", {len:20, wd:10}], ["site_pool", {}], ["site_hedge", {}], ["site_fence", {}], ["site_tree", {n:3}], ["pk_bays", {n:8}], ["pk_cp", {n:6}], ["pv_arr", {nc:8, rw:2}], ["dt_lane", {}], ["rd_road", {}], ["rd_zeb", {}], ["rd_ent", {}], ["site_gate", {}], ["site_planter", {}], ["site_fountain", {}], ["ugr_mh", {}], ["dc_rack", {}]], bad = [], a = 30 * Math.PI / 180;
  L.forEach(([k, p]) => { const o = it("o", k, 5, 3, 30, p); mk(D({items:[o]}), {sel:{t:"item", id:"o"}}); const hs = dwEdHandles().filter(h => h.k === "rz" && h.ax.length === 1); if(k === "dc_rack"){ if(hs.length) bad.push("a maker's size can be pulled: " + k); return; } if(!hs.length) return bad.push(k + " has none");
    hs.forEach(h0 => { const was = JSON.stringify(o), F = dwMdFoot(o, _dwE.d), x = h0.ax === "x", u = x ? [Math.cos(a), Math.sin(a)] : [-Math.sin(a), Math.cos(a)], e = q => { const G = dwMdFoot(q, _dwE.d), s = (x ? G.hd : G.hw) * -h0.sg; return [G.x + u[0] * s, G.y + u[1] * s, x ? G.hd : G.hw]; }, p0 = e(o); pull(h => h.k === "rz" && h.ax === h0.ax && h.sg === h0.sg, u[0] * h0.sg * 6, u[1] * h0.sg * 6); const p1 = e(o);
      if(!(p1[2] > p0[2] + 0.2)) bad.push(k + " " + h0.ax + " did not grow"); if(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 0.002) bad.push(k + " " + h0.ax + h0.sg + " moved its other side"); Object.keys(o).forEach(q => delete o[q]); Object.assign(o, JSON.parse(was)); }); });
  return bad.length ? bad.slice(0, 6).join("; ") : true;` + END);
await T("what is counted follows the drag in whole pieces: bays, trees, modules, lanes", ED + `
  const t = (k, p, f, ax, by) => { const o = it("o", k, 0, 0, 0, p); mk(D({items:[o]}), {sel:{t:"item", id:"o"}}); pull(H(ax, 1), ax === "x" ? by : 0, ax === "y" ? by : 0); return o.p[f]; };
  const r = [t("pk_bays", {n:8}, "n", "y", 7.4), t("pk_cp", {n:6}, "n", "y", -5.2), t("rd_road", {}, "n", "y", 7), t("site_tree", {n:3, ts:6}, "n", "x", 12.5)]; return r.join() === "11,4,4,5" || r.join();` + END);
await T("a size snaps to a wall it is brought near to, else to a clean number, and one Undo takes the whole drag back", ED + `
  const o = it("o", "site_area", 0, 0, 0, {len:10, wd:6}), d = D({items:[o], walls:[{id:"w", ty:"ext", a:[12.37, -8], b:[12.37, 8], t:0.2, h:3}]}), E = mk(d, {sel:{t:"item", id:"o"}}); pull(H("x", 1), 6.93, 0); if(!near(o.p.len, 17.27, 0.002)) return "wall " + o.p.len; pull(H("y", 1), 0, 2.03); if(!near(o.p.wd, 8)) return "clean " + o.p.wd; dwUndo(); return near(_dwE.d.items[0].p.wd, 6) && near(_dwE.d.items[0].p.len, 17.27, 0.002) || JSON.stringify(_dwE.d.items[0]);` + END);
await T("dragging back gives everything back: a camera on a carport's column and its cable end where they were", ED + `
  const c = it("c", "pk_cp", 0, 0, 0, {n:6}), d = D({items:[c]}), q = dwPkColPts(c, d)[3]; d.items.push(Object.assign(it("m", "cam_bullet", q.x, q.y), {}), it("s", "net_sw", 30, 0)); d.items[1].p.cpcol = "c:3"; d.cables.push({id:"k", t:"cat6", from:"s", to:"m", pts:[30, 0, q.x, q.y]}); mk(d, {sel:{t:"item", id:"c"}});
  const h = dwEdHandles().find(H("y", 1)), g = {h, w:[h.x, h.y]}; dwEdBegin(); dwRzStart(g); dwRzTo(g, [h.x, h.y - 8]); const less = d.items[1].p.cpcol; dwRzTo(g, [h.x, h.y]); dwRzEnd(g);
  return less !== "c:3" && d.items[1].p.cpcol === "c:3" && near(d.items[1].y, q.y) && near(d.cables[0].pts[3], q.y) && c.p.n === 6 || JSON.stringify([less, d.items[1], d.cables[0].pts, c.p]);` + END);
await T("columns, furniture, stairs, doors and windows too: a round column keeps round, a door stops at its neighbour", ED + `
  const d = D({walls:[{id:"w", ty:"int", a:[0, 0], b:[10, 0], t:0.2, h:3}, {id:"v", ty:"int", a:[0, 0], b:[0, 6], t:0.2, h:3}], opens:[{id:"o", w:"w", k:"door", st:"single", wd:0.9, ht:2.1, at:3, sw:1, tag:"D1"}, {id:"p", w:"w", k:"win", st:"fixed", wd:1.2, ht:1.2, sill:0.9, at:5.6, tag:"W1"}], cols:[{id:"c", x:4, y:4, w:0.4, dp:0.4, sh:"c"}], fx:[{id:"f", k:"stair", x:7, y:3, a:90, w:1.2, dp:3.6}]});
  const E = mk(d, {tb:"arch", sel:{t:"col", id:"c"}, s:40}); pull(H("x", 1), 0.21, 0); if(!near(d.cols[0].w, 0.6, 0.011) || d.cols[0].w !== d.cols[0].dp) return JSON.stringify(d.cols[0]);
  E.sel = {t:"fx", id:"f"}; pull(H("y", 1), -0.8, 0); if(!near(d.fx[0].dp, 4.4, 0.051) || !near(d.fx[0].x - d.fx[0].dp / 2 * -1 - 0, 8.8, 0.03)) return JSON.stringify(d.fx[0]);
  E.sel = {t:"open", id:"o"}; pull(H("o", 1), 4, 0); const o = d.opens[0], q = dwArchModel(d).O.get("o"), n = dwArchModel(d).O.get("p"); return o.wd > 1.8 && q.s1 <= n.s0 - 0.04 && near(q.s0, 2.55, 0.01) || JSON.stringify([o, q.s0, q.s1, n.s0]);` + END);
await T("a tap on a square takes the number, in Arabic digits as well", "return (async () => { " + ED + `
  const o = it("o", "site_area", 0, 0, 0, {len:10, wd:6}); mk(D({items:[o]}), {sel:{t:"item", id:"o"}}); const h = dwEdHandles().find(H("x", 1)), k = globalThis.uiPrompt; globalThis.uiPrompt = async () => "\u0662\u0665\u066B\u0665"; try{ await dwRzAsk(h); }finally{ globalThis.uiPrompt = k; } return near(o.p.len, 25.5) && near(o.x, 7.75) || JSON.stringify(o);` + END + " })();");
await T("a long object is outlined by its own shape: a 40 m fence had a circle of 50 m round it", ED + `
  const o = it("o", "site_fence", 0, 0, 25, {len:40}); const E = mk(D({items:[o]}), {sel:{t:"item", id:"o"}, s:6}); real(); const h = E.els.sel.innerHTML, R = [...h.matchAll(/<circle[^>]* r="([\\d.]+)"/g)].map(m => Number(m[1])), rot = dwEdHandles().find(q => q.k === "rot"); return /<path d="M/.test(h) && R.every(r => r < 3) && Math.hypot(rot.x, rot.y) < 28 || JSON.stringify([R, rot]);` + END);
await T("the panel of an object does not cover its squares: the drawing moves up until all of them show, and stays when they do", ED + `
  const d = D({items:[it("r", "rd_road", 0, -20, 0, {len:20})]}), box = (l, t, w, h) => ({getBoundingClientRect:() => ({left:l, top:t, right:l + w, bottom:t + h, width:w, height:h})}); mk(d, {sel:{t:"item", id:"r"}, s:8, tx:200, ty:170}); _dwE.els.svg = box(0, 0, 400, 300); _dwE.els.panel = box(0, 300, 400, 300);
  dwEdSeeSel(); const Y = dwEdHandles().map(h => dwW2S(h.x, h.y)[1]), y0 = _dwE.ty; dwEdSeeSel(); return Math.max(...Y) <= 270.01 && Math.min(...Y) >= 0 && y0 < 170 && _dwE.ty === y0 || JSON.stringify([Y, y0, _dwE.ty]);` + END);
await T("the squares are far enough from the middle for a finger, and a finger on the middle still moves the object", ED + `
  const o = it("o", "site_shrub", 0, 0, 0, {}); mk(D({items:[o]}), {sel:{t:"item", id:"o"}, s:4}); const px = dwEdHandles().filter(h => h.k === "rz").map(h => Math.hypot(h.x, h.y) * 4); return px.length === 4 && px.every(v => v >= 29.9) && _dwHitHandle(dwW2S(0, 0)) === null && _dwHitHandle(dwW2S(30 / 4, 0)).ax === "x" || JSON.stringify(px);` + END);
{
  const all = ["28-dwg-editor.js", "31-dwg-build.js", "35-dwg-cad.js", "36-dwg-cad-tools.js", "41-dwg-racks-elv.js", "45-dwg-cabling.js", "50-dwg-gaspipe.js", "54-dwg-solar.js", "69-dwg-building.js"], rare = /[\u2B9E\u2B1A\u2B20\u29C9\u2AFD\u2933\u27CB]|\\u(?:2B9E|2B1A|2B20|29C9|2AFD|2933|27CB)/i, bad = all.filter(f => src(f).split("\n").some(l => rare.test(l.replace(/\/\/.*$/, ""))));
  W("no button shows a sign that Android's letters do not have (Select had no picture)", !bad.length, bad.join());
}
await T("every tool of the drawing bar has a drawn picture", `const L = DW_TOOLS.filter(t => !_DWI[t.ic]); return L.length ? L.map(t => t.lb).join() : true;`);
};
