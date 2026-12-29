/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v358 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The 3D view on phones: depth read in full precision, ceilings without shine,
   shadows without stripes, room names that do not overlap.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v358)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 500));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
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
const HOUSE = `const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"});
  const H = x => D(Object.assign({id:"dq", project:"Tower", walls:[w("w1", [0, 0], [14, 0]), w("w2", [14, 0], [14, 9]), w("w3", [14, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [8, 0], [8, 9]), w("w6", [8, 4.5], [14, 4.5])], opens:[{id:"o1", w:"w5", at:2, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1}, {id:"o2", w:"w5", at:7, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1}, {id:"o3", w:"w1", at:3, k:"win", wd:1.6, ht:1.2, sill:0.9}], rooms:[{id:"r1", x:4, y:4.5, nm:"Lobby"}, {id:"r2", x:11, y:2, nm:"Office"}, {id:"r3", x:11, y:7, nm:"WC"}], items:[it("c1", "cam_dome", 0.3, 0.3, 45, {fov:90, hpx:2560, h:3})]}, x || {}));
  const kM = state.drawingMarks, kD = state.devices, kR = state.clientRequests, kI = state.incidents, kP = state.pmSchedules, kPa = state.parts; try{ `, HE = ` } finally { state.drawingMarks = kM; state.devices = kD; state.clientRequests = kR; state.incidents = kI; state.pmSchedules = kP; state.parts = kPa; }`;
const Q = (t, c) => T(t, HOUSE + c + HE);


head("v358 · THE 3D VIEW ON PHONES");
await Q("of names that lie over each other the larger room's is shown, one that is shown stays, and names apart are all shown", `const n = (x, a, on) => ({x, y:0, w:60, h:20, a, on}); return J(dvNamesFit([n(0, 10), n(30, 40), n(200, 5)])) === "[false,true,true]" && J(dvNamesFit([n(0, 10, true), n(30, 12)])) === "[true,false]" && J(dvNamesFit([n(0, 10, true), n(30, 40)])) === "[false,true]" && dvNamesFit([]).length === 0 || J(dvNamesFit([n(0, 10), n(30, 40), n(200, 5)]));`);
{
  const a = src("93-dwg-view3.js"), h = src("53-dwg-halls.js"), r = src("72-dwg-real.js"), l = src("32-dwg-threed.js");
  W("the depth is read in full precision, which a phone's graphics chip does only when it is asked to", /"uniform highp sampler2D tN,tD;/.test(a) && !/uniform sampler2D [^;]*tD/.test(a));
  W("a drawn ceiling is known by its name, has no shine and keeps a material of its own", /m2\.name = "Ceiling "/.test(h) && /m\.roughness = 1/.test(r) && /\^Ceiling\/\.test\(mt\.name \|\| ""\) \? mt\.name/.test(r));
  W("the shadow keeps off its own surface by the size of its points, and inside it covers only what is around", /function dvSunBox\(S\)/.test(a) && /h\.normalBias = /.test(a) && /dvLampPick\(S\); dvSunBox\(S\)/.test(a));
  W("a room name is as wide as its text and no wider than its room", /userData\.lb = \{h:hh, r:rt/.test(l) && !/sc \* 3\.2, sc/.test(l));
}
};
