/* ════════════════════════════════════════════════════════════════════════════
   GIRÊK v370 · ONE CHECK FOR EACH FAULT CORRECTED IN THE REVIEW
   audit-package.js runs this file, after the checks before it.
   Each of them failed on v353 (two only set up and clear). T runs its code inside the app; W looks at
   the source. All the names and figures in here are invented.
   ════════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const fs = require("fs");
const nm = t => t.replace(/^v354:\s*/, "");
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + (e && e.message || e); } check(r === true, nm(title) + " (v370)", nm(title) + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 500)); };
const W = (title, good, why) => check(!!good, nm(title) + " (v370)", nm(title) + " — not so", good ? "" : String(why == null ? "" : why).slice(0, 400));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";

head("v370 · SECOND LOOK AT WHAT v348 TO v353 ADDED");
{
const m_DX = `const ln=(l,a,b,c,d)=>["0","LINE","8",l,"10",a,"20",b,"11",c,"21",d], tx=(l,x,y,h,s,q)=>["0","TEXT","8",l,"10",x,"20",y,"40",h,"1",s].concat(q||[]);
 const dx=(E,B)=>["0","SECTION","2","HEADER","9","$INSUNITS","70",6,"0","ENDSEC"].concat(B?["0","SECTION","2","BLOCKS"].concat(B,["0","ENDSEC"]):[],["0","SECTION","2","ENTITIES"],E,["0","ENDSEC","0","EOF"]).join("\\n")+"\\n";
 const blk=(n,E)=>["0","BLOCK","8","0","2",n,"70",0,"10",0,"20",0].concat(E,["0","ENDBLK","8","0"]);`;
await T("A text of an AutoCAD plan that is seen from behind (mirrored by its extrusion) keeps its place and its height above the line", m_DX + `
  const c = _dwCadCore(dx([...ln("W",0,0,10,0), ...tx("T",-5,2,0.5,"ROOM 1",["50",0,"230",-1])]), {}), t = c.ents.find(e => e.t === "T");
  return !!t && Math.abs((((t.r || 0) % 360) + 360) % 360) < 0.01 && Math.abs(t.y - 2) < 1e-6 && Math.abs((t.ax !== undefined ? t.ax : t.x) - 5) < 1e-6 && t.al === 2 || JSON.stringify(t);`);
await T("A mirrored array of blocks lays its columns the way AutoCAD does", m_DX + `
  const c = _dwCadCore(dx([...ln("W",-20,0,20,0), "0","INSERT","8","W","2","CH","10",-5,"20",1,"70",3,"71",1,"44",2,"45",0,"230",-1], blk("CH", ln("0",0,0,0.5,0))), {}), i = c.ents.find(e => e.t === "I");
  return !!i && i.nc === 3 && i.cs === -2 || JSON.stringify(i);`);
W("A floor put in as one block goes into the DXF without the symbols that became devices (they stood there twice)", /const bname = \(n, hs, at\)/.test(src("35-dwg-cad.js")) && /C\.hd && C\.hd\.get\(String\(e\.id\)\)/.test(src("35-dwg-cad.js")), "the block goes out whole");
await T("Floors of an AutoCAD file are named past the tenth, under the ground and beside sheet numbers", `
  const L = [["TWELFTH FLOOR", 12], ["\u0627\u0644\u0637\u0627\u0628\u0642 \u0627\u0644\u062b\u0627\u0646\u064a \u0639\u0634\u0631", 12], ["TWENTY FIRST FLOOR", 21], ["BASEMENT 02 PLAN", -2], ["LEVEL -1", -1], ["E-01-03 GROUND FLOOR PLAN", 0], ["GROUND FLOOR PLAN", 0], ["FIRST FLOOR", 1], ["TYPICAL FLOOR PLAN (2ND TO 5TH)", "2-5"], ["B1 PLAN", -1], ["\u0627\u0644\u0637\u0627\u0628\u0642 \u0663", 3]];
  const bad = L.map(([s, k]) => [s, k, dwShName(s).k]).filter(q => q[1] !== q[2]); return !bad.length || JSON.stringify(bad);`);
await T("A data centre's floor is not taken for a drawing of the network", `const n = dwShName("DATA CENTER GROUND FLOOR PLAN"); return n.k === 0 && n.sys !== "net" || JSON.stringify(n);`);
W("When one floor of a building import is refused, the floors that were saved are taken back too", /if\(bad\) await back\(\)/.test(src("80-dwg-sheets.js")), "they stay without their plans");
W("Turning the symbols that look the wrong way does not turn a camera whose view cone says it", /d\.a = deg\(d\.cone\.a\); d\.ah = "cone"/.test(src("81-dwg-cad-devices.js")), "cone turned too");
W("Undo in the look over the devices gives the turn of their kind back", /X\.G\.forEach\(\(g, i\) => \{ g\.turn = h\.turn\[i\]; \}\)/.test(src("81-dwg-cad-devices.js")), "the turn stays");
const m_FL = `const w = (id, a, b) => ({id, a, b, ty:"int", t:0.2, h:3, j:"c"}), S = {id:"m_s", lvl:"GF", upm:1, units:"m", org:[0,0], bld:{id:"m_b", lb:"GF", i:0}, walls:[w("w1",[0,0],[10,0])], opens:[{id:"o1", w:"w1", at:3, k:"door", st:"single", wd:0.9, ht:2.1, hg:"a", sw:1, tag:"D-GF-01", acs:"d1"}], rooms:[], cols:[], fx:[], dims:[], grids:[], zones:[], notes:[], trays:[],
   items:[{id:"r1", k:"dc_rack", x:1, y:2, a:0, tag:"RACK-GF-01", p:{u:42, eq:[{id:"e1", t:"switch", u:40, h:1, n:"SW-GF-01", ports:24}]}}, {id:"c1", k:"cam_dome", x:5, y:5, a:0, tag:"CAM-GF-001", p:{sw:"RACK-GF-01-SW-GF-01", port:"3"}}, {id:"d1", k:"acs_door", x:3, y:0, a:0, tag:"DR-GF-001", p:{host:"o1"}}],
   cables:[], plinks:[], routeH:4, endA:1.5}, Q = {id:"m_q", lvl:"1F", upm:1000, units:"mm", org:[0,0], bld:{id:"m_b", lb:"1F", i:1}, walls:[w("z1",[10000,0],[0,0])].map(q => Object.assign(q, {})), opens:[], rooms:[], cols:[], fx:[], dims:[], grids:[], zones:[], notes:[], trays:[], items:[], cables:[]};`;
await T("A copied floor keeps its cable settings, its doors' access control and the names of its switches", m_FL + `
  const o = dwBldTake(S, "all", "2F"), c = o.items.find(i => i.k === "cam_dome"), r = o.items.find(i => i.k === "dc_rack"); return o.routeH === 4 && o.endA === 1.5 && r.p.eq[0].n === "SW-2F-01" && c.p.sw === "RACK-2F-01-SW-2F-01" && o.opens[0].acs === "d1" || JSON.stringify([o.routeH, o.endA, r.p.eq[0].n, c.p.sw, o.opens[0].acs]);`);
await T("A door pasted on a floor in millimetres whose wall was drawn from the other end stands at the same place", m_FL + `
  const T0 = {walls:S.walls, opens:S.opens, rooms:[], cols:[], grids:[], dims:[], fx:[], items:S.items, cables:[], zones:[], notes:[], trays:[]}; dwBldPaste(Q, T0, S, false); const o = Q.opens[0], z = Q.walls.find(x => x.id === (o && o.w)); if(!o) return "no door"; const x = z.a[0] + (z.b[0] - z.a[0]) * o.at / Math.hypot(z.b[0] - z.a[0], z.b[1] - z.a[1]);
  const it = Q.items.find(i => i.k === "acs_door"); return Math.abs(x - 3000) < 2 && !!it && it.p.host === o.id && o.acs === it.id || JSON.stringify([x, it && it.p, o]);`);
W("The building in 3D follows trays, cables and zones of the open floor that are not saved yet", /d\.rooms, d\.cols, d\.trays, d\.cables, d\.zones/.test(src("71-dwg-stack-out.js")), "not in its key");
W("A floor that is open follows its new place in the building when somebody adds a floor under it", /function _dwBFollow\(/.test(src("69-dwg-building.js")), "the old place comes back with the next Save");
W("Closing the 3D view of a building gives its memory back", /_dwB3Trim\(4e7\)/.test(src("32-dwg-threed.js")), "kept");
W("A turnstile or a barrier with a size of its own shows it in 3D", /S = dwMdSize\(it\), v = S && S\.o\.v \|\| "tri"/.test(src("74-dwg-real-dev.js")) && /S \? \[S\.D \/ 300, S\.W \/ 350, S\.H \/ 1000\]/.test(src("74-dwg-real-dev.js")), "fixed size");
W("With Cut on, a glass wall has no rail across its doorway in 3D", /with Cut on, no rail across a doorway/.test(src("32-dwg-threed.js")), "rail across the door");
W("The taps of a bath stand at the end where the plan draws them", /const e = new THREE\.Group\(\); e\.rotation\.z = Math\.PI; g\.add\(e\);/.test(src("73-dwg-real-fx.js")), "at the other end");
W("Beacons, panic microphones and splice closures stand in front of the wall in 3D, not half inside it", /H\.mid = \(\) =>/.test(src("74-dwg-real-dev.js")) && /DW_RD\.ftth_clo = \(H, b\) => \{ const K = H\.mid\(\)\.K/.test(src("74-dwg-real-dev.js")), "half in the wall");
W("A manhole keeps its chamber in the 3D files", /the chamber down to its depth/.test(src("74-dwg-real-dev.js")), "only its cover");
W("Symbols of a plan that were read before can be read again once they are shown and their device is gone", /hv && !\(E\.d\.items \|\| \[\]\)\.some/.test(src("81-dwg-cad-devices.js")) && /_dwDvWas/.test(src("81-dwg-cad-devices.js")), "never offered again");
}

head("v370 · REPORTS AND ROADS");
{
W("v354: the last row of a Daily Log on paper keeps its own direction when it is moved to stand with the closing strip (Arabic notes)", /"unicode-bidi"/.test(src("02-report-engine.js").split("const RPT_TAIL")[1].split("function rptTail")[0]), "unicode-bidi is not among the styles that a moved row keeps");
await T("v354: a QHSE document on paper keeps its closing strip with its last lines, as the other reports do", `
  const s0 = docShow, o0 = docOpen, f0 = window._rptFormat; let html = "";
  docOpen = () => ({}); docShow = (v, h) => { html = h; return true; }; window._rptFormat = "pdf";
  return Promise.resolve(qhExportDoc("REQ-1", "INSPECTION", "", [{t:"p", text:"x"}], {})).then(() => html.includes(".rf") && html.includes(RPT_TAIL)).finally(() => { docShow = s0; docOpen = o0; window._rptFormat = f0; });`);
}

head("v370 · WALLS AND STAIRS OF AN AUTOCAD PLAN, BUILD TOOLS");
{
// n4: the walls of an AutoCAD plan (78), its stairs and the floors over each other (83), Build tools (30, 31)
const n4_c62 = c => (c ? ["62", c] : []);
const n4_dxf = (ents, layers) => { const out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1027", "9", "$INSUNITS", "70", 6, "0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER"]; layers.forEach(l => out.push("0", "LAYER", "2", l[0], "70", 0, "62", l[1])); out.push("0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES", ...ents, "0", "ENDSEC", "0", "EOF"); return out.join("\n") + "\n"; };
const n4_ln = (l, a, b, c, d) => ["0", "LINE", "8", l, "10", a, "20", b, "11", c, "21", d];
const n4_tx = (l, x, y, h, s) => ["0", "TEXT", "8", l, "10", x, "20", y, "40", h, "1", s];
const n4_wall = (l, x0, y0, x1, y1, t, G) => { const E = [], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy * t / 2, ny = ux * t / 2, P = (s, q) => [x0 + ux * s + nx * q, y0 + uy * s + ny * q]; let s = 0; (G || []).concat([[L, L]]).forEach(g => { if(g[0] - s > 0.01) [1, -1].forEach(q => { const a = P(s, q), b = P(g[0], q); E.push(...n4_ln(l, a[0], a[1], b[0], b[1])); }); [g[0], g[1]].forEach(v => { if(v > 0.01 && v < L - 0.01){ const a = P(v, 1), b = P(v, -1); E.push(...n4_ln(l, a[0], a[1], b[0], b[1])); } }); s = g[1]; }); return E; };
const n4_round = (x, y, w, h, t, S) => { const o = t / 2, l = "A-WALL"; return [...n4_wall(l, x - o, y, x + w + o, y, t, S && S.map(g => g.map(v => v + o))), ...n4_wall(l, x + w, y + o, x + w, y + h - o, t), ...n4_wall(l, x - o, y + h, x + w + o, y + h, t), ...n4_wall(l, x, y + o, x, y + h - o, t)]; };
const n4_stairs = () => { const E = []; for(let i = 0; i <= 11; i++) E.push(...n4_ln("A-STAIR", 10.15, 10.6 + 0.28 * i, 11.45, 10.6 + 0.28 * i), ...n4_ln("A-STAIR", 11.55, 10.6 + 0.28 * i, 12.85, 10.6 + 0.28 * i)); return E; };
// a floor of 24 x 16 m with a gap of 1 m in the outer wall, and a stair in walls of its own with a gap of 1 m
ctx.__n4f = new TextEncoder().encode(n4_dxf([...n4_round(0, 0, 24, 16, 0.25, [[4, 5]]), ...n4_round(10, 9, 3, 6, 0.2, [[1, 2]]), ...n4_stairs(), ...n4_tx("A-STAIR", 10.6, 10.7, 0.2, "UP")], [["A-WALL", 7], ["A-STAIR", 8]])).buffer;
const n4_ED = `const kE = _dwE, kS = state.drawings, kM = _dwWlMem, stub = {}, off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdRenderBg", "dwEdRenderTmp", "dwEdRenderSel", "dwEdPanel", "dwEdPanelSoon", "dwEdTitle", "dwEdSaveState", "dwEdHint", "dwEdModeHint", "dwEdApplyView", "dwEdFit", "dwSheetClose", "dwTbFit", "dwEdKeepView", "toast", "saveToast", "render", "_dwBldAgain", "_dwBUndo"].filter(k => typeof globalThis[k] === "function");
  off.forEach(k => { stub[k] = globalThis[k]; globalThis[k] = () => {}; });
  const plan = () => { const m = _dwCadCore(__n4f, {}), e = {minX:Infinity, minY:Infinity, maxX:-Infinity, maxY:-Infinity}, bg = dwCadView(dwCadDecode(JSON.parse(_dwCadJson(dwCadEncode(m, new Set(m.layers.map(l => l.n)), [0, 0], {minX:-100, minY:-100, maxX:100, maxY:100})))), null), o = bg.o || [0, 0]; bg.layers.forEach(l => l.polys.forEach(q => { for(let i = 0; i < q.p.length; i += 2){ e.minX = Math.min(e.minX, q.p[i] + o[0]); e.maxX = Math.max(e.maxX, q.p[i] + o[0]); e.minY = Math.min(e.minY, q.p[i + 1] + o[1]); e.maxY = Math.max(e.maxY, q.p[i + 1] + o[1]); } })); bg.ext = e; bg.kind = "dxf"; return bg; };
  const D = x => _dwDefaults(Object.assign({id:"n4q", title:"T", updatedAt:"2026-12-28T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, sym:6, txt:2.2, lvl:"GF", items:[], cables:[], walls:[], opens:[], cols:[], fx:[], bg:{kind:"dxf", cad:2, fid:"n4f", ext:{minX:0, minY:0, maxX:24, maxY:16}, layers:[]}}, x || {}));
  const box = () => ({innerHTML:"", querySelectorAll:() => [], getBoundingClientRect:() => ({left:0, top:0, right:400, bottom:600, width:400, height:600}), classList:{toggle(){}, add(){}, remove(){}}, remove(){}});
  const mk = (d, bg) => { _dwE = {id:d.id, d, bg, undo:[], redo:[], view:{sys:{}, lay:{}, arch:{}, bg:true}, sel:null, mode:"select", tb:"arch", canEdit:true, s:10, tx:200, ty:300, ptr:new Map(), els:{sel:box(), svg:box(), root:box(), tools:box(), panel:box(), stage:box()}}; state.drawings = [d]; return _dwE; };
  _dwWlMem = null; try{ `, n4_END = ` } finally { off.forEach(k => { globalThis[k] = stub[k]; }); _dwE = kE; state.drawings = kS; _dwWlMem = kM; }`;
const n4_T = (t, c) => T(t, `return (async function(){ ${n4_ED} ${c} ${n4_END} })();`);

await n4_T("the walls being looked over are put away with their answers when the bar is changed or the drawing is closed, not lost", `
  const E = mk(D(), plan()); _dwWlStart(E, 1, null); const w = E.wl.M.walls.length; dwWlTap({w:[12, 16]}); if(E.wl.sk.length !== 1) return "nothing left out";
  E.mode = "select"; dwEdTools(); if(E.wl) return "still open after the bar was changed"; _dwWlStart(E, 1); if(!E.wl || E.wl.sk.length !== 1 || E.wl.M.walls.length !== w - 1) return "the answers are gone";
  dwEdDestroy(true); const F = mk(D(), plan()); _dwWlStart(F, 1); return F.wl.sk.length === 1 && !_dwWlMem.G && !_dwWlMem.gBg || "gone with the drawing";`);
await n4_T("They are right settles also a floor the app was not sure of; it is not asked about for ever", `
  const kP = globalThis.dwBldPatch; let got = null; globalThis.dwBldPatch = async L => { got = L.map(q => { const d = {bld:{}}; q.mut(d); return q.id + ":" + d.bld.sit; }).join(); return {bad:0, was:[]}; }; const f = (id, how, was, ox) => ({id, how, was, g:{}, ox:ox || 0, oy:0, x0:0, y0:0});
  try{ _dwFP = {id:"B", F:[f("a", "ref", "ok"), f("b", "guess", "ask")]}; await dwFlSave(); const one = got; got = null; _dwFP = {id:"B", F:[f("a", "ref", "ok"), f("b", "guess", ""), f("c", "hand", "ok", 0.5)]}; await dwFlSave(); return one === "b:hand" && got === "b:ask,c:hand" || one + " | " + got; } finally { globalThis.dwBldPatch = kP; _dwFP = null; }`);
await n4_T("after the walls are kept on a floor whose plan has no devices, Next leads to the next floor and not to devices that are not there", `
  const kP = globalThis.dwBldPatch, kH = globalThis.dwEdHint; let say = ""; globalThis.dwBldPatch = async () => ({bad:0, was:[]}); globalThis.dwEdHint = s => { say = s; };
  try{ const b = i => ({id:"n4b", nm:"S", i, lb:i ? "1F" : "GF", h:4}), bg = {kind:"dxf", cad:2, nw:1, fid:"n4f", ext:{minX:0, minY:0, maxX:24, maxY:16}, layers:[]}, A = D({bld:b(0), bg}), B = D({id:"n4r", lvl:"1F", bld:b(1), bg}), E = mk(A, plan()); state.drawings = [A, B]; _dwWlStart(E, 1, null); await dwWlKeep(); const s = String(say).replace(/<[^>]*>/g, "|"); return E.d.walls.length > 5 && /Next: walls of 1F/.test(s) && !/its devices/.test(s) && E.undo.length === 1 && !("rv" in E.d.bld) || s; } finally { globalThis.dwBldPatch = kP; globalThis.dwEdHint = kH; }`);
await n4_T("a gap answered on a second run, between walls that are drawn already, is closed with its door; one that is closed is not asked about again", `
  const E = mk(D(), plan()); _dwWlStart(E, 1, null); await dwWlKeep(); const n = E.d.walls.length; if(!n || E.d.opens.length) return "first run: " + n; _dwWlStart(E, 1, null); const q = E.wl.ckl.filter(c => c.k === "gap").length; if(q !== 2) return q + " gaps";
  E.wl.ck = E.wl.ckl[0]; dwWlSay("door"); E.wl.ck = E.wl.ckl[0]; dwWlSay("open"); if(E.wl.M.walls.length !== 2 || E.wl.M.opens.length !== 2) return "answers thrown away: " + E.wl.M.walls.length + " walls, " + E.wl.M.opens.length + " openings"; await dwWlKeep();
  const m = dwArchModel(E.d), O = [...m.O.values()]; if(E.d.walls.length !== n + 2 || !O.every(x => x.ok && Math.abs(x.o.wd - 1) < 0.02) || E.undo.length !== 2) return JSON.stringify(E.d.opens); _dwWlStart(E, 1, null); return !E.wl.ckl.some(c => c.k === "gap") && !E.wl.M.walls.length || "asked again";`);
await n4_T("a stair that is drawn already is not offered a second time when it is read with its landing at the other end", `
  const E = mk(D(), plan()); _dwWlStart(E, 1, null); await dwWlKeep(); if(E.d.fx.length !== 1) return "fx " + E.d.fx.length; _dwWlStart(E, 1, null); const g = E.wl.ckl.find(c => c.k === "gap" && c.at[1] > 6); E.wl.ck = g; dwWlSay("win"); return E.wl.V.length === 1 && E.wl.V[0].had === 1 && !E.wl.M.fx.length || JSON.stringify(E.wl.V);`);
await n4_T("the stair of the roof that goes down is the end of the flights below it: in 3D it is an opening in the floor, not a stair up into the air", `
  _dwE = null; const F = [0, 1, 2].map(i => D({id:"s" + i, lvl:i + "F", bg:null, bld:{id:"n4c", i, lb:i + "F", h:4, ox:i * 5}, fx:[{id:"f", k:"stairU", x:9 - i * 5, y:9, a:0, w:2.7, dp:4.3, p:i === 2 ? {n:24, dn:1} : {n:24}}]})); state.drawings = F; const G = dwBldFloors("n4c");
  const t = dw3FxDown(G[2].fx[0], G[2]), m = dw3FxDown(G[1].fx[0], G[1]), alone = dw3FxDown(G[2].fx[0], Object.assign({}, G[2], {bld:undefined})), ramp = dw3FxDown({k:"ramp", p:{dn:true}}, G[1]), up = dw3FxDown({k:"ramp", p:{}}, G[1]); return t === true && !m && alone === true && ramp === true && !up || [t, m, alone, ramp, up].join();`);
W("and the 3D view draws it so, on the phone's model and on the plain one", /dw3FxDown\(f, _dw3\.d\)/.test(src("32-dwg-threed.js")) && /dw3FxDown\(f, _dw3\.d\)/.test(src("73-dwg-real-fx.js")) && /dw3FxDown\(f, d\)/.test(src("71-dwg-stack-out.js")), "not used");
await n4_T("a person who may only look cannot turn a door round", `
  const d = D({bg:null, walls:[{id:"w", a:[0, 0], b:[6, 0], ty:"int", t:0.2, h:3, j:"c"}], opens:[{id:"o", w:"w", at:3, k:"door", st:"single", wd:0.9, ht:2.1, sw:1, tag:"D-01"}]}), E = mk(d, null); E.sel = {t:"open", id:"o"}; const may = /Hinge side/.test(dwArchPropsHTML(E.d.opens[0])); E.canEdit = false; const h = dwArchPropsHTML(E.d.opens[0]), s = JSON.stringify(E.d); dwAFlip("hg"); dwAFlip("sw"); return may && !/Hinge side/.test(h) && JSON.stringify(E.d) === s && !E.dirty || "turned";`);
delete ctx.__n4f;
}

head("v370 · COPIES OF FLOORS, OUTLETS, TRAYS, CORDS");
{
const n6_base = `const base=x=>Object.assign({id:"zz",v:1,rev:"0",status:"draft",lvl:"GF",paper:"A1",scale:-1,sym:6,txt:2.2,upm:1,units:"m",org:[0,0],bg:null,covStd:"iec2025",covShow:["di"],slack:10,items:[],cables:[],zones:[],notes:[],revs:[],walls:[],opens:[],rooms:[],dims:[],grids:[],cols:[],fx:[],trays:[],plinks:[]},x); const it=(id,k,x,y,p,tag,a)=>({id,k,x,y,a:a||0,tag:tag||id.toUpperCase(),p:p||{}}); const T=(id,pts,x)=>Object.assign({id,t:"tray",w:200,h:60,pts,z:2.7,rad:125,tag:id.toUpperCase()},x||{});`;

await T("The pieces of a cable tray follow its finish and support spacing after undo or in a copy of the drawing", `${n6_base}
  const a = base({trays:[T("n6a", [0,0,9,0,9,6], {fin:"pg", sp:1.5})]}); dwTsRun(a.trays[0], a);
  const b = JSON.parse(JSON.stringify(a)); b.trays[0].fin = "hdg"; b.trays[0].sp = 0.5; dwTsRun(b.trays[0], b);
  const back = JSON.parse(JSON.stringify(a)), Q = dwTsRun(back.trays[0], back), R = dwTsRun(b.trays[0], b);
  return R.supports > Q.supports * 2 && dwTsFitLb(R.fits[0], true).includes("HDG") && (dwTsRun(back.trays[0], back), dwTsFitLb(dwTsRun(back.trays[0], back).fits[0], true).includes("PG"));`);

await T("A cable tray drawn as a closed ring has a bend at every corner and no open end", `${n6_base}
  const d = base({trays:[T("n6r", [0,0,6,0,6,6,0,6,0,0])]}), Q = dwTsRun(d.trays[0], d); return Q.free === 0 && Q.fits.filter(F => F.kind === "bend").length === 4;`);

await T("The drop of a cable tray whose last end joins another run is counted in its pieces", `${n6_base}
  const d = base({trays:[T("n6m", [6,-3,6,3]), T("n6d", [0,0,6,0], {vert:2.5})]}), e = base({trays:[T("n6m", [6,-3,6,3]), T("n6d", [0,0,6,0])]});
  const a = dwTsRun(d.trays[1], d), b = dwTsRun(e.trays[1], e); return a.len - b.len > 2 && a.fits.some(F => F.drop && Math.abs(F.x) < 0.01);`);

await T("Two cable tray runs that go on end to end have one coupler between them", `${n6_base}
  const d = base({trays:[T("n6e", [0,0,3,0]), T("n6f", [3,0,6,0])]}), c = d.trays.reduce((s, t) => s + dwTsRun(t, d).couplers, 0); return c === 1;`);

const n6_ed = `const n6_run = (d, f) => { const o = _dwE; _dwE = {d, s:10, tx:0, ty:0, mode:"select", tmp:null, undo:[], redo:[], canEdit:true, view:{sys:{}, lay:{}}, ortho:false, angLock:"free", cableType:"cat6", ptr:new Map(), els:null, sel:null, multi:[]}; try{ return f(_dwE); } finally { _dwE = o; } };`;

await T("Taking back the last point of a cable that stood on a device also takes that device off its end", `${n6_base}${n6_ed}
  const d = base({items:[it("n6c", "cam_dome", 0, 0), it("n6s", "net_sw", 10, 0), it("n6k", "net_sw", 20, 0)]});
  return n6_run(d, E => { dwAddTmpPoint("cable", [0,0]); dwAddTmpPoint("cable", [5,5]); dwAddTmpPoint("cable", [20,0]); const a = E.tmp.to; dwUndoPoint(); const b = E.tmp.to; dwAddTmpPoint("cable", [10,0]); dwAddTmpPoint("cable", [15,8]); dwUndoPoint(); return a === "n6k" && b === "" && E.tmp.from === "n6c" && E.tmp.to === "n6s"; });`);

await T("The data ports of a power floor box are offered to the rack and patched like those of other outlets", `${n6_base}
  const d = base({items:[it("n6f", "pw_fb", 3, 3, {pt:[{t:"rj"},{t:"rj"}]}, "FB-1"), it("n6g", "pw_fb", 5, 3, {}, "FB-2"), it("n6r", "dc_rack", 20, 0, {u:42, eq:[{id:"q1", t:"patch", u:41, h:1, ports:24, n:"PP1"}]})]});
  const L = _dwrkLoose(dwRkModel(d)).map(x => x.ep).join(); d.plinks = [{id:"l1", a:"D:n6f", b:"E:n6r:q1:1"}]; delete d.items[0].p.pt; _dwNtTrim(d, d.items[0]); return L === "D:n6f,D:n6f:2" && !d.plinks.length || L + " / " + d.plinks.length;`);

await T("Match properties gives an outlet the faceplate with the ports, and leaves its place on the wall, its port labels and the links of the ports it still has", `${n6_base}${n6_ed}
  const d = base({items:[it("n6a", "net_dp", 0, 0, {pt:[{t:"rj", n:"A-1"},{t:"rj"},{t:"rj"},{t:"rj"}], pl:"146", h:0.45}, "DP-1"), it("n6b", "net_dp", 5, 0, {pt:[{t:"rj", n:"B-1"},{t:"rj"}], pl:"86", wf:1}, "DP-2", 90), it("n6c", "net_dp", 9, 0, {pt:[{t:"rj"},{t:"rj"},{t:"rj"},{t:"rj"},{t:"rj"},{t:"rj"}], pl:"146"}, "DP-3")], plinks:[{id:"l1", a:"D:n6b", b:"E:r:q:1"}, {id:"l2", a:"D:n6c:6", b:"E:r:q:2"}]});
  const s0 = dwSheetClose, c0 = dwEdChanged, t0 = toast; dwSheetClose = dwEdChanged = toast = () => {};
  try{ return n6_run(d, () => { window._dwMatch = {src:"n6a", pick:new Set(["n6b", "n6c"])}; dwMatchRun(); const b = d.items[1].p, c = d.items[2].p; const r = [dwNtPl(d.items[1]), b.wf, b.pt.length, b.pt[0].n, b.h, "wf" in c, c.pt.length, d.plinks.map(l => l.id).join()].join("|"); return r === "146|1|4|B-1|0.45|false|4|l1" || r; }); }
  finally { dwSheetClose = s0; dwEdChanged = c0; toast = t0; }`);

await T("A copy of a network outlet, on its floor or on another one, does not carry the labels typed for the first one's ports", `${n6_base}${n6_ed}
  const mk = () => base({bld:{id:"b", i:0, lb:"GF", nm:"Ground"}, items:[it("n6o", "net_dp", 3, 3, {pt:[{t:"rj", n:"12-A", vl:"20"},{t:"rj"}]}, "DP-GF-001")]}), d = mk(), s0 = dwEdChanged, s1 = dwEdPanel, q = base({bld:{id:"b", i:1, lb:"1F", nm:"First"}});
  dwEdChanged = dwEdPanel = () => {};
  try{ n6_run(d, E => { E.sel = {t:"item", id:"n6o"}; dwDupSel(); }); } finally { dwEdChanged = s0; dwEdPanel = s1; }
  dwBldPaste(q, _dwBcTake(mk(), {pick:new Set(["s:net"])}), mk(), false, {pick:new Set(["s:net"])}); const B = dwBldTake(mk(), "all", "1F");
  const r = [d.items[0].p.pt[0].n, d.items[1].p.pt[0].n, d.items[1].p.pt[0].vl, q.items[0].p.pt[0].n, B.items[0].p.pt[0].n].map(String).join("|"); return r === "12-A|undefined|20|undefined|undefined" || r;`);

await T("A full copy of a floor counts its patch cords as the floor it came from", `${n6_base}
  const d = base({bld:{id:"b", i:0, lb:"GF", nm:"Ground"}, pcd:{}, items:[it("n6o", "net_fp", 3, 3, {pt:[{t:"rj"},{t:"rj"}]}), it("n6r", "dc_rack", 20, 0, {u:42, eq:[{id:"q1", t:"patch", u:41, h:1, ports:24, n:"PP1"}]})], cables:[{id:"c1", t:"cat6a", from:"n6o", to:"n6r", pts:[3,3,20,0], vert:3, nq:2, tag:"D1"}]});
  const c = Object.assign(base({lvl:"1F"}), dwBldTake(d, "all", "1F")), f = q => dwBoqRows(q).filter(r => /cord/i.test(r[1])).map(r => r[1] + "=" + r[5]).join("; "); return f(c) === f(d) || f(c);`);

await T("Replace on another floor takes the patching of the devices it removes away with them", `${n6_base}
  const src = base({bld:{id:"b", i:0, lb:"GF", nm:"Ground"}, items:[it("n6o", "net_dp", 3, 3, {}, "DP-GF-001")]}), q = base({bld:{id:"b", i:1, lb:"1F", nm:"First"}, items:[it("n6x", "net_dp", 9, 9, {pt:[{t:"rj"},{t:"rj"}]}, "DP-1F-009"), it("n6v", "cam_dome", 1, 9, {}, "CAM-1F-001"), it("n6r", "dc_rack", 20, 0, {u:42, eq:[{id:"q1", t:"patch", u:41, h:1, ports:24, n:"PP1"}]}, "RK-1F-01")],
    plinks:[{id:"l1", a:"D:n6x", b:"E:n6r:q1:1"}, {id:"l2", a:"D:n6x:2", b:"E:n6r:q1:2"}, {id:"l3", a:"D:n6v", b:"E:n6r:q1:3"}]}), A = {pick:new Set(["s:net"])};
  dwBldPaste(q, _dwBcTake(src, A), src, true, A); return q.items.some(x => x.k === "net_dp" && x.id !== "n6x") && q.plinks.map(l => l.id).join() === "l3" || q.plinks.map(l => l.id).join();`);

await T("A line of several cables between two floors counts as that many cables and metres on the riser diagram", `${n6_base}
  const up = base({id:"n6u", bld:{id:"n6b", i:1, lb:"1F", nm:"First", st:3.5}, lvl:"1F"}), mk = nq => base({id:"n6g", bld:{id:"n6b", i:0, lb:"GF", nm:"Ground", st:3.5}, items:[it("n6o", "net_dp", 0, 0, {}, "DP-1")], cables:[{id:"n6c", t:"cat6a", from:"n6o", to:"", pts:[0,0,10,0], vert:3, tag:"C1", nq, xf:{d:"n6u", x:10, y:0}}]});
  const a = dwBldRiser([mk(1), up]).links[0], b = dwBldRiser([mk(6), up]).links[0]; return a.n === 1 && b.n === 6 && Math.abs(b.m - 6 * a.m) < 0.01 && a.m > 5 || JSON.stringify([a, b]);`);

await T("In Excel the lengths of the containment runs are numbers that can be added up", `${n6_base}
  const d = base({trays:[T("n6a", [0,0,9,0]), T("n6b", [0,5,1500,5], {rad:0, vert:0})]}); let S = null; dwMepSheets(d, (n, t, c, r) => { if(n === "Containment") S = [c, r]; }); const i = S[0].indexOf("Length (m)");
  return S[1].length === 2 && S[1].every(r => typeof r[i] === "number") && Math.abs(S[1][0][i] - 9) < 0.2 && Math.abs(S[1][1][i] - 1500) < 1 || JSON.stringify(S[1].map(r => r[i]));`);

await T("Containment switched off in Layers & view stays off when the drawing is opened again", `${n6_base}${n6_ed}
  const s0 = setTimeout, k = _dwViewKey("n6v"); setTimeout = f => { f(); return 0; };
  try{ return n6_run(base({id:"n6v"}), E => { E.id = "n6v"; E.view.tray = false; dwEdKeepView(); const v = JSON.parse(localStorage.getItem(k) || "{}"); return v.tray === false || JSON.stringify(v); }); } finally { setTimeout = s0; localStorage.removeItem(k); }`);

await T("A wall outlet dragged to another wall sits on that wall and faces the room, and its cable goes with it", `${n6_base}
  const W = (id, a, b) => ({id, a, b, t:0.2, h:3, ty:"ext"}), d = base({walls:[W("w1", [0,0], [10,0]), W("w2", [10,0], [10,8]), W("w3", [10,8], [0,8]), W("w4", [0,8], [0,0])], items:[it("n6o", "net_dp", 5, 0.2, {pt:[{t:"rj"}]})], cables:[{id:"c1", t:"cat6", from:"n6o", to:"", pts:[5,0.2,5,4], vert:3}]}), o = d.items[0];
  if(!dwNtSeat(o, d)) return "not seated at first"; const a0 = o.a; o.x = 0.35; o.y = 4; d.cables[0].pts[0] = 0.35; d.cables[0].pts[1] = 4; dwCamHMoved(o, d);
  return a0 === 90 && o.a === 0 && Math.abs(o.x - 0.1) < 0.01 && o.y === 4 && d.cables[0].pts[0] === o.x || JSON.stringify([a0, o, d.cables[0].pts]);`);

await T("With the vertical rise worked out, a cable under the raised floor does not count the way down from the ceiling", `${n6_base}
  const mk = lv => { const d = base({autoRise:true, items:[it("n6o", "net_fp", 3, 3, {pt:[{t:"rj"}]}), it("n6r", "dc_rack", 20, 3, {u:42, eq:[]})], cables:[{id:"c", t:"cat6", from:"n6o", to:"n6r", pts:[3,3,20,3], vert:3, lv}]}); return dwCableLen(d.cables[0], d).vert; };
  return mk("") === 4 && mk("uf") === 2 || mk("") + " / " + mk("uf");`);

await T("A port taken out of an outlet no longer leaves its old switch port on the device", `${n6_base}${n6_ed}
  const d = base({items:[it("n6f", "net_dp", 3, 3, {pt:[{t:"rj"},{t:"rj"}], sw:"SW1", port:"1", swa:1}, "DP-1"), it("n6r", "dc_rack", 20, 3, {u:42, eq:[{id:"q1", t:"switch", u:41, h:1, ports:24, n:"SW1"}]}, "RK")], plinks:[{id:"a", a:"D:n6f", b:"E:n6r:q1:1"}, {id:"b", a:"D:n6f:2", b:"E:n6r:q1:2"}]}), s = dwEdChanged, p = dwEdPanel; dwEdChanged = dwEdPanel = () => {};
  try{ return n6_run(d, E => { E.sel = {t:"item", id:"n6f"}; dwNtDel(0); return String(d.items[0].p.port) === "2" && d.plinks.length === 1 || JSON.stringify(d.items[0].p); }); } finally { dwEdChanged = s; dwEdPanel = p; }`);
}

head("v370 · DAILY LOG, FINANCE, INVOICES");
{
const p1_set = `const S0={daily:state.daily,overtime:state.overtime,travel:state.travel,projects:state.projects,profile:state.profile,quotes:state.quotes,variations:state.variations,settingsDocs:state.settingsDocs,tab:state.tab}, F0=fbSave, C0=uiConfirm, CH0=uiChoose, R0=render, out=[];
  state.profile={uid:"p1",role:"admin",name:"P One",employeeName:"P One"}; state.projects=[{id:"a",name:"P1 Alpha",dept:"Sec"},{id:"b",name:"P1 Beta",dept:"Net"}]; state.daily=[]; state.overtime=[]; state.travel=[];
  fbSave=async(c,i)=>{ out.push([c,i]); return "server"; }; render=()=>{};
  const done=()=>{ Object.assign(state,S0); fbSave=F0; uiConfirm=C0; uiChoose=CH0; render=R0; dailyForm=null; dailyEditId=null; otForm=null; otEditId=null; trForm=null; trEditId=null; };`;
const p1_old = `{id:"p1x",date:"2026-10-01",employee:"P Two",project:"P1 Gone",dept:"Power",location:"Erbil",entryNo:1,resolutionText:"An entry of before, long enough",approval:"approved",resolutionImages:[],`;
await T("Editing an old entry that holds typed hours and no times keeps its hours", `${p1_set}
  const r=${p1_old}project:"P1 Alpha",start:"",end:"",duration:8}; state.daily=[r]; dailyForm={...r,notes:"n",dateAuto:false}; dailyEditId="p1x";
  return _saveDailyRun().then(()=>{ const d=out.find(x=>x[0]==="daily"); done(); return !!d && d[1].duration===8 && d[1].notes==="n"; }, e=>{ done(); return "ERR "+e.message; });`);
await T("Editing an entry, overtime or trip of a project deleted since keeps its department", `${p1_set}
  const r=${p1_old}start:"08:00",end:"12:00",duration:4}; state.daily=[r]; dailyForm={...r,notes:"n",dateAuto:false}; dailyEditId="p1x";
  const o={id:"p1o",date:"2026-10-01",employee:"P Two",project:"P1 Gone",dept:"Power",start:"18:00",end:"20:00",hours:2}, t={id:"p1t",date:"2026-10-01",dateTo:"2026-10-02",employee:"P Two",project:"P1 Gone",dept:"Power",days:2,perDiem:80000};
  state.overtime=[o]; state.travel=[t];
  return _saveDailyRun().then(()=>{ otForm={...o,hours:"2"}; otEditId="p1o"; return saveOT._orig?saveOT._orig():saveOT(); }).then(()=>{ trForm={...t,days:"2"}; trEditId="p1t"; return saveTr._orig?saveTr._orig():saveTr(); })
    .then(()=>{ const g=c=>(out.find(x=>x[0]===c)||[0,{}])[1].dept; const s=[g("daily"),g("overtime"),g("travel")].join(); done(); return s==="Power,Power,Power" || s; }, e=>{ done(); return "ERR "+e.message; });`);
await T("An entry that crosses another can be corrected when its times stay; new times that cross are still stopped", `${p1_set}
  state.profile={uid:"p1",role:"employee",name:"P Two",employeeName:"P Two"}; const r=${p1_old}start:"08:00",end:"12:00",duration:4}; state.daily=[r,{...r,id:"p1y",start:"11:00",end:"13:00"}];
  uiChoose=async()=>"ok"; uiConfirm=async()=>false;
  return Promise.all([_dlOverlapGate({...r,notes:"n"},"p1x"), _dlOverlapGate({...r,end:"12:30"},"p1x"), _dlOverlapGate({...r},null)]).then(a=>{ done(); return a.join()==="true,false,false" || a.join(); }, e=>{ done(); return "ERR "+e.message; });`);
await T("A project added to a saved entry does not inherit the first project's moves on the Board; the first keeps them", `${p1_set}
  const r=${p1_old}project:"P1 Alpha",start:"08:00",end:"16:00",duration:8,taskStatus:"In Progress",approvalBy:"X",wiMoves:[{to:"Closed",base:"In Progress"}]}; state.daily=[r];
  const f=JSON.parse(JSON.stringify(r)); setProjects(f,["P1 Alpha","P1 Beta"]); f.projectAlloc={"P1 Alpha":4,"P1 Beta":4}; let w; try{ w=_dailyPieceRecords(f,{}, "p1x"); }finally{ done(); }
  return w.length===2 && (w[0].write.wiMoves||[]).length===1 && !w[1].write.wiMoves && !w[1].write.approvalBy;`);
await T("The e-mail of an entry on two projects names both with their hours and texts", `const S=state.settingsDocs, G=emailGetSettings, V=resolveEmailRecipients, L=typeof emailjs==="undefined"?undefined:emailjs, sent=[], TT=toast;
  emailGetSettings=()=>({enabled:true,autoSend:true,serviceId:"a",templateId:"b",publicKey:"c",enabledFields:["employee","date","project","duration","resolutionText"],triggers:["daily"]}); resolveEmailRecipients=()=>[{email:"a@b.co"}]; toast=()=>{};
  globalThis.emailjs={init(){},send:async(a,b,c)=>{sent.push(c.message)}}; const B=_emailBuffer;
  const e=(p,s,t,d,x)=>({employee:"P Two",date:"2026-12-01",start:s,end:t,duration:d,project:p,resolutionText:x});
  _emailBuffer=[e("P1 Alpha","08:00","11:00",3,"Cameras aligned"),e("P1 Beta","11:00","16:00",5,"Cable pulled")];
  return flushTaskEmailBuffer().then(()=>1,x=>x.message).then(x=>{ _emailBuffer=B; emailGetSettings=G; resolveEmailRecipients=V; toast=TT; if(L===undefined) delete globalThis.emailjs; else globalThis.emailjs=L;
    const m=sent[0]||""; return x===1 && /P1 Alpha \\(3:00\\), P1 Beta \\(5:00\\)/.test(m) && /Cameras aligned/.test(m) && /Cable pulled/.test(m) || (x+"|"+m); });`);
await T("The P&L and its months show 7:20 as 7:20, as the Daily Log and the cost report do", `${p1_set}
  state.projects=[{id:"a",name:"P1 Alpha",contractValue:1000,contractCurrency:"USD",hourlyCost:10}]; state.daily=[{id:"p1m",date:"2026-12-10",employee:"P Two",project:"P1 Alpha",start:"08:00",end:"15:20",duration:7.3333}];
  let a,b; try{ a=projectFinanceCard("P1 Alpha"); b=monthlyTable(projectMonthly("P1 Alpha").rows,"USD"); }finally{ done(); } return /7:20/.test(a) && !/7:18/.test(a) && /7:20/.test(b) && !/7:18/.test(b);`);
await T("A lump-sum labour line is not one hour of labour; lines in hours still count", `const q=u=>quoteTotals({lines:[{kind:"labour",qty:12,unit:u,unitPrice:5}]}).hours;
  return q("lot")===0 && q("days")===0 && q("")===12 && q("h")===12 && q("Hours")===12 && q("hrs")===12 && q("man-hours")===12 && q("\\u0633\\u0627\\u0639\\u0629")===12 && varTotals({lines:[{kind:"labour",qty:1,unit:"lot",unitPrice:9}]}).hours===0 && varTotals({lines:[{kind:"labour",qty:1,unit:"lot",unitPrice:9}]}).total===9;`);
await T("An older entry opened while the location is being found is not saved in place of the new one", `${p1_set}
  const G0=captureGPS, P0=getEmpPermissions, TT=toast, said=[]; toast=m=>{said.push(String(m))}; state.profile={uid:"p1",role:"employee",name:"P Two",employeeName:"P Two"};
  getEmpPermissions=()=>({gpsRequired:true}); const r=${p1_old}project:"P1 Alpha",start:"17:00",end:"18:00",duration:1}; state.daily=[r];
  dailyForm={...r,id:undefined,date:"2026-10-02",start:"08:00",end:"09:00",dateAuto:false}; dailyEditId=null; captureGPS=async()=>{ dailyForm={...r}; dailyEditId="p1x"; return {lat:1,lng:2,accuracy:3}; };
  const back=()=>{ captureGPS=G0; getEmpPermissions=P0; toast=TT; done(); };
  return _saveDailyRun().then(()=>{ const n=out.filter(x=>x[0]==="daily").length; back(); return n===0 && said.some(m=>/NOT saved/.test(m)) || (n+said.join("|")); }, e=>{ back(); return "ERR "+e.message; });`);
await T("Old overtime that holds hours and no times can be corrected and keeps its hours", `${p1_set}
  const o={id:"p1o",date:"2026-10-01",employee:"P Two",project:"P1 Alpha",dept:"Sec",hours:3}; state.overtime=[o]; otForm={...o,hours:"3",start:"",end:"",notes:"n"}; otEditId="p1o";
  return (saveOT._orig?saveOT._orig():saveOT()).then(()=>{ const s=out.find(x=>x[0]==="overtime"); done(); return !!s && s[1].hours===3 && s[1].notes==="n"; }, e=>{ done(); return "ERR "+e.message; });`);
W("Advances on the Dashboard are written in Latin digits on an Arabic phone too", !/\b(a|adv)\.(usd|iqd)\.toLocaleString\(\)/.test(src("03-dashboard-logs.js")), "toLocaleString() without a language");
await T("A space after a person's name does not make two people: it is taken off the profile and the records as they are read", `const a=_nameTrim({employeeName:"P Two ",employee:" P Two"}), s=_nameTrim.toString; return a.employeeName==="P Two" && a.employee==="P Two" && _nameTrim(null)===null;`);
W("… and every way in uses it: the first sign-in, the check in the background and the records", (src("01-core.js").match(/_nameTrim\(\{uid/g)||[]).length===2 && /items\.forEach\(_nameTrim\)/.test(src("01-core.js")), "a way in without it");
}

head("v370 · CALCULATORS, POLES, SOLAR, ROUTES");
{
await T("p2: helpers for the poles and sites checks load", `
 globalThis.p2_d = (items, x) => Object.assign({id:"p2",v:1,upm:1,units:"m",sym:6,txt:2.2,scale:-1,paper:"A1",org:[0,0],covStd:"iec2025",covShow:["di","pe"],covTh:1.6,slack:10,items,cables:[],zones:[],notes:[],revs:[],walls:[],opens:[],rooms:[],dims:[],grids:[],cols:[],fx:[],trays:[]}, x || {});
 globalThis.p2_i = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
 globalThis.p2_box = p => Object.assign({rt:"box",w:400,hmm:500,d:300}, DW_EN_OUTDEF.box, p);
 globalThis.p2_with = (d, f) => { const s = [_dwE, dwEdBegin, dwEdChanged, dwSheetClose, window._dwMatch]; _dwE = {d, canEdit:true, undo:[], redo:[], view:{}, els:null}; dwEdBegin = dwEdChanged = dwSheetClose = () => {}; try{ return f(); } finally { [_dwE, dwEdBegin, dwEdChanged, dwSheetClose, window._dwMatch] = s; } };
 return true;`);
await T("a box drawn on a pole has its band clamps in the bill of quantities once", `
 const d = p2_d([p2_i("p1","pole",0,0,0,{pt:"oct",ph:6}), p2_i("b1","dc_rack",0.8,0,0,p2_box({onpole:"p1",bh:1.5,pole:134}))]);
 const R = dwBoqRows(d).filter(r => /band clamp/i.test(r[1])); return R.length === 1 && R[0][5] === 1 && /^Pole mounting kit/.test(R[0][1]) || JSON.stringify(R);`);
await T("the junction box of a pole still has its band clamp set, and boxes at two heights of a tapered pole have clamps of two sizes on its sheet", `
 const P = p2_i("p1","pole",0,0,0,{pt:"oct",ph:6,jb:true}), a = dwPoBomRows(P, p2_d([P]), false).filter(r => /^Band clamp set/.test(r[0]));
 const Q = p2_i("p1","pole",0,0,0,{pt:"oct",ph:8}), d = p2_d([Q, p2_i("b1","dc_rack",1,0,0,p2_box({onpole:"p1",bh:1.2})), p2_i("b2","dc_rack",1,0,0,p2_box({onpole:"p1",bh:6}))]), b = dwPoBomRows(Q, d, true).filter(r => /^Band clamp set/.test(r[0]));
 return a.length === 1 && a[0][2] === 1 && b.length === 2 && b[0][0] !== b[1][0] || JSON.stringify([a, b]);`);
await T("in 3D a box hangs against its pole on the side it faces, not where its symbol is", `
 const d = p2_d([p2_i("p1","pole",4,4,0,{pt:"tub",ph:4,dt:114}), p2_i("b1","dc_rack",4.8,4,180,p2_box({onpole:"p1",bh:1.2}))]); const q = dwPoBoxAt(d.items[1], d);
 return Math.abs(q[0] - (4 - 0.057 - 0.06 - 0.15)) < 1e-6 && Math.abs(q[1] - 4) < 1e-6 || JSON.stringify(q);`);
await T("in 3D cables end at the top of a box and of a wall cabinet", `
 const b = _dw3RtEndZ(p2_i("b","dc_rack",0,0,0,p2_box({mount:"wall"})), () => 3), w = _dw3RtEndZ(p2_i("w","dc_rack",0,0,0,{rt:"wall",u:12,w:600,d:450}), () => 3), f = _dw3RtEndZ(p2_i("f","dc_rack",0,0,0,{u:42}), () => 3);
 return Math.abs(b - 1.68) < 0.01 && Math.abs(w - 1.947) < 0.01 && Math.abs(f - 1.969) < 0.01 || [b, w, f].join();`);
await T("in a building's section a 500 mm box is 500 mm high and hangs at its height", `
 const B = _dwSkBody(p2_i("b","dc_rack",0,0,0,p2_box({mount:"wall"})), p2_d([])), F = _dwSkBody(p2_i("f","dc_rack",0,0,0,{u:42}), p2_d([]));
 return Math.abs(B.h - 0.5) < 1e-6 && Math.abs(B.z - 1.2) < 1e-6 && F.z === 0 && Math.abs(F.h - 1.9869) < 1e-3 || JSON.stringify([B, F]);`);
await T("Match properties on a pole brings its cameras under the new top and its box's clamps to the new size", `
 const d = p2_d([p2_i("p1","pole",0,0,0,{pt:"tub",ph:4}), p2_i("p2","pole",5,0,0,{pt:"oct",ph:8}), p2_i("c","cam_ptz",5,0,0,{pole:"p2",h:8}), p2_i("b","dc_rack",6,0,0,p2_box({onpole:"p2",bh:1.5,pole:166}))]);
 return p2_with(d, () => { window._dwMatch = {src:"p1", pick:new Set(["p2"])}; dwMatchRun(); return d.items[2].p.h === 4 && d.items[3].p.pole === 114 || JSON.stringify([d.items[2].p.h, d.items[3].p.pole]); });`);
await T("Match properties on a carport takes the camera on its column along, and its clear height", `
 const d = p2_d([p2_i("c1","pk_cp",0,0,0,{ty:"single",n:4,ch:3}), p2_i("c2","pk_cp",30,0,0,{ty:"single",n:10})]), q = dwPkColPts(d.items[1], d)[0]; d.items.push(p2_i("cam","cam_bullet",q.x + 0.2,q.y,0,{cpcol:"c2:0",h:2.4}));
 return p2_with(d, () => { window._dwMatch = {src:"c1", pick:new Set(["c2"])}; dwMatchRun(); const r = dwPkColPts(d.items[1], d)[0], c = d.items[2]; return Math.hypot(c.x - r.x - 0.2, c.y - r.y) < 0.001 && d.items[1].p.ch === 3 || JSON.stringify([c, r.x, r.y, d.items[1].p]); });`);
await T("Match properties leaves a nozzle in its own gas room", `return !("gz" in _dwMatchCopy({k:"sup_noz", p:{gz:"zA", deg:"180"}})) && _dwMatchCopy({k:"sup_noz", p:{gz:"zA", deg:"180"}}).deg === "180";`);
await T("the solar calculator starts from the solar roofs of the carports too", `const C = p2_i("cp","pk_cp",0,0,0,{ty:"double",rf:"solar",n:14}); return Math.abs(dwPvCalcDefaults(p2_d([C])).kwp - dwPkCp(C).kwp) < 0.01 && dwPvCalcDefaults(p2_d([])).kwp === 10;`);
await T("the cameras of a square pole follow the height typed in its panel", `
 const d = p2_d([p2_i("p","pole",0,0,0,dwDefaultProps("pole")), p2_i("c","cam_ptz",0,0,0,{pole:"p",h:3.3})]); return p2_with(d, () => { d.items[0].p.ph = 6; dwPoOnSet("p.ph", d.items[0], 6); return d.items[1].p.h === 6 || String(d.items[1].p.h); });`);
await T("250 parking bays typed become the 200 that are drawn, and the app says so; 20 stay 20", `
 const s = toast, L = []; toast = m => L.push(m); try{ const a = p2_i("b","pk_bays",0,0,0,{n:250}), b = p2_i("c","pk_bays",0,0,0,{n:20}), c = p2_i("d","pv_arr",0,0,0,{tl:0}); dwCbOnSet("p.n", a, 250); dwCbOnSet("p.n", b, 20); dwCbOnSet("p.tl", c, 0);
 return a.p.n === 200 && b.p.n === 20 && c.p.tl === 0 && L.length === 1 && /200/.test(L[0]) || JSON.stringify([a.p, b.p, L]); } finally { toast = s; }`);
await T("a mast on the roof is fixed to the slab, with no foundation to order, until a foundation is chosen", `
 const a = p2_i("p","pole",0,0,0,{pt:"tub",ph:3,onRoof:true}), b = p2_i("q","pole",0,0,0,{pt:"tub",ph:3}), c = p2_i("r","pole",0,0,0,{pt:"tub",ph:3,onRoof:true,mount:"fdn"}), f = x => dwPoBomRows(x, p2_d([x]), false).some(r => /RCC foundation|Earth inspection pit/.test(r[0]));
 return !f(a) && f(b) && f(c) && /slab/.test(dwPoSpecRows(a, p2_d([a]))[1][1]) || [f(a), f(b), f(c)].join();`);
await T("a camera on a carport's column stays on it in a copied floor", `const o = {cpcol:"a:2"}, q = {cpcol:"x:1"}; _dwBRelink(o, new Map([["a", "b"]]), new Set(["a"])); _dwBRelink(q, new Map([["a", "b"]]), new Set(["a"])); return o.cpcol === "b:2" && !q.cpcol || JSON.stringify([o, q]);`);
await T("p2: helpers removed", `["p2_d", "p2_i", "p2_box", "p2_with"].forEach(k => delete globalThis[k]); return true;`);
}

head("v370 · RECORDS, NAMES, SETTINGS, BACKUP");
{
const p3_env = `
  const p3K=["profile","users","nametagEmployees","daily","overtime","travel","leaves","trash","settingsDocs","departments","projects","branches","locations","employeePermissions","scheduledReports","emailSettings","drawings","tasks","advances","expenseReports","globalEmployeeFilter","globalTaskDeptFilter","globalEmpDeptFilter","globalLocationFilter","invoices"], p3S={}; p3K.forEach(k=>p3S[k]=state[k]);
  const p3W={fb:window.__fb,lc:window._loadedCols,uc:uiConfirm,to:toast,re:window.render,nf:nametagForm,ni:nametagEditId,df:deptForm,di:deptEditId,win:Object.assign({},_win),f:window._saveFailAt};
  const W=[], DBX={}, COL={}, said=[], asked=[]; let yes=true;
  ["users","nametagEmployees","daily","overtime","travel","leaves","trash","settingsDocs","departments","projects","branches","locations","employeePermissions","drawings","tasks","advances","expenseReports","invoices"].forEach(k=>state[k]=[]);
  state.profile={uid:"adm",role:"admin",name:"Admin"}; state.globalEmployeeFilter=[]; state.scheduledReports=null; state.emailSettings=null; window._loadedCols=undefined;
  window.__fb={db:{},doc:(d,...p)=>({path:p.join("/"),parent:{id:p[0]}}),collection:(d,c)=>({path:c}),query:c=>c,where:()=>0,
    setDoc:async(r,v,o)=>{W.push(["set",r.path,v,o])},updateDoc:async(r,v)=>{W.push(["upd",r.path,v])},deleteDoc:async r=>{W.push(["del",r.path])},
    getDoc:async r=>({exists:()=>r.path in DBX,data:()=>DBX[r.path]}),getDocs:async c=>({forEach:f=>(COL[c.path]||[]).forEach(x=>f({id:x.id,data:()=>x}))})};
  uiConfirm=async m=>{asked.push(m);return yes}; window.uiConfirm=uiConfirm; toast=m=>{said.push(String(m))}; window.toast=toast; window.render=()=>{};
  const p3run=async f=>{ try{ return await f(); }finally{ p3K.forEach(k=>state[k]=p3S[k]); window.__fb=p3W.fb; window._loadedCols=p3W.lc; uiConfirm=p3W.uc; window.uiConfirm=p3W.uc; toast=p3W.to; window.toast=p3W.to; window.render=p3W.re; nametagForm=p3W.nf; nametagEditId=p3W.ni; deptForm=p3W.df; deptEditId=p3W.di; Object.keys(_win).forEach(k=>{ if(!(k in p3W.win)) delete _win[k]; }); window._saveFailAt=p3W.f; _empCache=null; } };
  const wrote=(op,path)=>W.filter(w=>w[0]===op&&w[1]===path).map(w=>w[2]);
`;
await T("a nametag renamed: the sign-in account of the same person gets the new name too", p3_env + `return p3run(async()=>{
  state.users=[{id:"u1",name:"Lana",employeeName:"Lana Omar",role:"employee"}]; state.nametagEmployees=[{id:"n1",name:"Lana Omar",type:"internal"}]; state.daily=[{id:"d1",date:"2026-12-01",employee:"Lana Omar"}];
  editNametagEmp("n1"); nametagForm.name="Lana O. Omar"; await saveNametagEmp();
  const u=wrote("upd","users/u1")[0]; return !!u && u.employeeName==="Lana O. Omar" && u.formerNames.includes("Lana Omar") && wrote("upd","daily/d1").length===1;});`);
await T("a person with an account can be edited in Nametags", p3_env + `return p3run(async()=>{
  state.users=[{id:"u1",name:"Lana",employeeName:"Lana Omar",role:"employee"}]; state.nametagEmployees=[{id:"n1",name:"Lana Omar",type:"internal"}];
  editNametagEmp("n1"); nametagForm.leftOn="2026-12-31"; await saveNametagEmp(); const w=wrote("set","nametagEmployees/n1")[0]; return !!w && w.leftOn==="2026-12-31";});`);
await T("an account renamed: the nametag of the same person follows, no second person stays", p3_env + `return p3run(async()=>{
  state.users=[{id:"u1",employeeName:"Rebin H.",role:"employee"}]; state.nametagEmployees=[{id:"n2",name:"Rebin Hama",type:"internal"}]; state.globalEmployeeFilter=["Rebin Hama"];
  await cascadeRenameEmployee("Rebin Hama","Rebin H."); const w=wrote("upd","nametagEmployees/n2")[0]; return !!w && w.name==="Rebin H." && state.globalEmployeeFilter[0]==="Rebin H.";});`);
await T("a department renamed: a trip shared between two departments follows", p3_env + `return p3run(async()=>{
  state.travel=[{id:"t1",dept:"Security, Networks"},{id:"t2",dept:"Networks"},{id:"t3",dept:"Networks West, Security"}]; const j=deptRenameJobs("Networks","IT & Data");
  return j.length===2 && j.find(x=>x.id==="t1").patch.dept==="Security, IT & Data";});`);
await T("a filter on a renamed department stays on that department", p3_env + `return p3run(async()=>{
  state.departments=[{id:"n",name:"Networks",color:"#111111"}]; state.globalTaskDeptFilter="Networks"; editDept("n"); deptForm.name="IT"; await saveDept(); return state.globalTaskDeptFilter==="IT";});`);
await T("no rename while the older records are still on their way", p3_env + `return p3run(async()=>{
  _win.daily={full:false}; state.departments=[{id:"n",name:"Networks",color:"#111111"}]; editDept("n"); deptForm.name="IT"; await saveDept();
  delete _win.daily; if(p3W.win.daily) _win.daily=p3W.win.daily; return W.length===0 && /still on their way/.test(said.join());});`);
await T("Recycle Bin: a record that lives again is not replaced without asking", p3_env + `return p3run(async()=>{
  yes=false; DBX["devices/d9"]={ipAddress:"10.0.0.99"}; state.trash=[{id:"t",origCol:"devices",origId:"d9",deletedAt:"2026-12-01T08:00:00Z",data:{ipAddress:"10.0.0.1"}}];
  await window.restoreTrash("t"); return asked.length===1 && W.length===0;});`);
await T("Recycle Bin: the entry of somebody renamed since comes back under the present name", p3_env + `return p3run(async()=>{
  state.nametagEmployees=[{id:"n",name:"Dara A. Aziz",formerNames:["Dara Aziz"]}]; state.trash=[{id:"t",origCol:"daily",origId:"d9",deletedAt:"2026-12-01T08:00:00Z",data:{employee:"Dara Aziz",date:"2026-12-01"}}];
  await window.restoreTrash("t"); const w=wrote("set","daily/d9")[0]; return !!w && w.employee==="Dara A. Aziz";});`);
await T("Recycle Bin: a trip shared by two departments of the list is no old name", p3_env + `return p3run(async()=>{
  state.departments=[{id:"a",name:"Security"},{id:"b",name:"Networks"}]; state.trash=[{id:"t",origCol:"travel",origId:"t9",deletedAt:"2026-12-01T08:00:00Z",data:{dept:"Security, Networks",date:"2026-12-01"}}];
  await window.restoreTrash("t"); return !said.some(s=>/not in your lists/.test(s));});`);
await T("purging an old bin copy leaves the plan of the drawing that lives again", p3_env + `return p3run(async()=>{
  state.drawings=[{id:"g1",bg:{fid:"F1",parts:1}}]; await dwAfterPurge({id:"t",origCol:"drawings",origId:"g1",data:{bg:{fid:"F1",parts:1}}}); return !W.some(w=>/drawingFiles/.test(w[1]));});`);
await T("the e-mail of a department counts its share of a trip shared with another one", p3_env + `return p3run(async()=>{
  state.projects=[{name:"A",dept:"Security"},{name:"B",dept:"Networks"}]; state.scheduledReports={periodType:"manual",fromDate:"2026-12-01",toDate:"2026-12-31",groups:[{id:"g",dept:"Networks",reports:["hr"]}]};
  state.travel=[{id:"t",date:"2026-12-10",days:4,perDiem:160000,projects:["A","B"],project:"A, B",projectAlloc:{A:3,B:1},dept:"Security, Networks"}];
  const s=buildScheduledSummary(); return /Travel trips: 1 \\(1 days\\)/.test(s) && /40,000 IQD/.test(s);});`);
await T("a switch of the e-mail settings writes that switch, not the starting values over the company's keys", p3_env + `return p3run(async()=>{
  DBX["settings/email"]={serviceId:"service_real"}; await window.toggleEmailIncludeClients(); const w=wrote("set","settings/email")[0]; 
  await window.setSchedField("sendDay","5"); const g=wrote("set","settings/scheduledReports")[0];      // a page that does not exist yet starts with its first values
  return !!w && !("serviceId" in w) && w.includeClients===true && g.sendDay==="5" && g.groups.length===1;});`);
await T("a settings page is not saved before the settings have arrived", p3_env + `return p3run(async()=>{
  window._loadedCols=new Set(["users"]); const r=await fbSave("settings",{id:"workCalendar",weekend:[5]}); return !r && W.length===0;});`);
W("a backup reads the lists that have not reached the phone yet", /if\(!live\.has\(c\) \|\| !\(window\._loadedCols && window\._loadedCols\.has\(c\)\)/.test(src("07-instructions.js")), "exportBackup() takes state as it is");
W("the backup cards say what is not in the file", (src("11-settings.js").match(/plans under the drawings/g)||[]).length===2, "says ALL data");
}

head("v370 · REPORTS, ASSETS, DATABASE, MAINTENANCE");
{
// p4: reports, assets, maintenance (12, 04, 05, 22)
const p4_pm = (body) => `
 const K={pm:state.pmSchedules,d:state.daily,dv:state.devices,pf:state.profile,fs:fbSave,to:toast,uc:uiConfirm,re:render}; const saved=[]; const said=[];
 const back=()=>{state.pmSchedules=K.pm;state.daily=K.d;state.devices=K.dv;state.profile=K.pf;fbSave=K.fs;toast=K.to;uiConfirm=K.uc;render=K.re;};
 fbSave=async(c,x)=>{saved.push(x);return "synced"}; toast=m=>said.push(m); uiConfirm=async()=>false; render=()=>{}; state.profile={name:"X",role:"admin"}; state.devices=[];
 const S=(id,sys,last,x)=>({id,title:id,project:"P1",system:sys,freqDays:90,lastDone:last,history:[],active:true,...x});
 return (async()=>{ try{ ${body} } finally{ back(); } })();`;
await T("a maintenance visit of Access Control closes the Access Control round, not the CCTV one due earlier", p4_pm(`
 state.pmSchedules=[S("cctv","CCTV","2026-06-01"),S("acs","Access Control","2026-09-01")]; const r={date:"2026-12-20",project:"P1",projectCode:"Preventive Maintenance",taskCategory:"Access Control",employee:"X"}; state.daily=[r];
 pmOnDailySaved(r,true,true); await 0; await 0; return saved.length===1 && saved[0].id==="acs" && saved[0].lastDone==="2026-12-20";`));
await T("a visit that names another system closes no round; one without a system still closes the round due first", p4_pm(`
 state.pmSchedules=[S("cctv","CCTV","2026-06-01")]; const r=c=>({date:"2026-12-20",project:"P1",projectCode:"Preventive Maintenance",taskCategory:c,employee:"X"}); state.daily=[];
 pmOnDailySaved(r("Fire Alarm"),true,true); await 0; const none=saved.length===0; pmOnDailySaved(r("Maintenance"),true,true); await 0; return none && saved.length===1 && saved[0].id==="cctv";`));
await T("the history of a weekly maintenance keeps more than 20 rounds", p4_pm(`
 state.pmSchedules=[S("w","","2026-12-01",{freqDays:7,history:Array.from({length:20},(_,i)=>({date:"2026-0"+(1+i%9)+"-01",by:"X"}))})];
 await markPMDone("w"); return saved.length===1 && saved[0].history.length===21;`));
await T("Done tapped twice on one day is one round", p4_pm(`
 state.pmSchedules=[S("d","",today(),{history:[{date:today(),by:"Y"}]})]; await markPMDone("d"); return saved.length===0 && said.some(m=>/already/.test(m));`));
await T("the client's page lists the latest maintenance rounds, not the oldest", `
 const K={pm:state.pmSchedules,d:state.daily,r:state.clientRequests}; state.daily=[]; state.clientRequests=[];
 state.pmSchedules=[{id:"a",title:"T",project:"P1",freqDays:30,active:true,history:["2026-12-01","2026-11-01","2026-10-01","2026-09-01","2026-08-01"].map(date=>({date}))}];
 try{ return JSON.stringify(_buildSharePayload({id:"c",name:"C",projects:["P1"]})).includes("2026-12-01"); } finally{ state.pmSchedules=K.pm; state.daily=K.d; state.clientRequests=K.r; }`);
const p4_imp = (rows, dev, test) => `
 const K={p:state.projects,dv:state.devices,uc:uiConfirm,rb:runBulk,fs:fbSave,ak:_ackWrite,to:toast,fb:window.__fb,st:saveToast}; const W=[]; window._p4q="";
 state.projects=[{id:"p1",name:"P1",areas:[{name:"A1",active:true,sites:[{name:"S1",active:true}]}]},{id:"p2",name:"P2",areas:[]}]; state.devices=${JSON.stringify(dev)};
 uiConfirm=async m=>{window._p4q=m;return true}; runBulk=async(k,j,f)=>{for(const x of j)await f(x);return {done:j.length,failed:0}}; fbSave=async(c,x)=>{if(c==="devices")W.push(x);return "synced"}; toast=saveToast=()=>{};
 window.__fb={doc:(d,c,id)=>({c,id}),setDoc:(r,x)=>{if(r.c==="devices")W.push({id:r.id,...x});return Promise.resolve()}}; _ackWrite=p=>p;
 return (async()=>{ try{ const ci={project:0,area:1,site:2,serial:3,device:4,deviceCode:5,model:6,ip:7,projectCode:-1,siteStatus:-1,deviceStatus:-1,vendor:-1,install:-1,warranty:-1,stack:-1};
  await processAssetImport([["h"]].concat(${JSON.stringify(rows)}),ci); ${test} } finally{ state.projects=K.p;state.devices=K.dv;uiConfirm=K.uc;runBulk=K.rb;fbSave=K.fs;_ackWrite=K.ak;toast=K.to;saveToast=K.st;window.__fb=K.fb;delete window._p4q; } })();`;
await T("devices with N/A or - as serial are each imported", p4_imp([["P1","A1","S1","N/A","Reader","","R40",""],["P1","A1","S1","-","Lock","","L1",""],["P1","A1","S1","N/A","Camera","C1","M",""]], [], `return W.length===3 && W.every(x=>!x.serialNumber);`));
await T("two cameras alike without a serial but with their own addresses are two devices; importing again updates both", p4_imp([["P1","A1","S1","","Bullet","","B1","10.0.0.11"],["P1","A1","S1","","Bullet","","B1","10.0.0.12"]], [], `
 const two=W.length===2; state.devices=W.map((x,i)=>({...x,id:"n"+i})); W.length=0; await processAssetImport([["h"],["P1","A1","S1","","Bullet","","B1","10.0.0.11"],["P1","A1","S1","","Bullet","","B1","10.0.0.12"]],ci); return two && W.map(x=>x.id).sort().join()==="n0,n1";`));
await T("a serial that repeats in the file is told before the import", p4_imp([["P1","A1","S1","S7","Panel A","","",""],["P1","A1","S1","S7","Panel B","","",""]], [], `return W.length===1 && /repeat a serial/.test(window._p4q);`));
await T("a device imported into another project keeps no area and site of the old one; in its own project blank cells keep its place", p4_imp([["P2","","","S9","Cam","","",""],["P1","","","S8","Cam","","",""]], [{id:"d9",serialNumber:"S9",project:"P1",area:"A1",site:"S1",projectCode:"X",ipAddress:"10.0.0.9"},{id:"d8",serialNumber:"S8",project:"P1",area:"A1",site:"S1"}], `
 const a=W.find(x=>x.id==="d9"), b=W.find(x=>x.id==="d8"); return W.length===2 && a.project==="P2" && a.area==="" && a.site==="" && a.projectCode==="" && !("ipAddress" in a) && !("area" in b) && !("site" in b);`));
await T("a saved system report opens with its results beside the items they were given for, after the check list was edited", `
 const K={sc:state.systemChecks,sv:state.savedReports,tpl:window._srTpl,re:render,to:toast}; render=()=>{}; toast=()=>{};
 return (async()=>{ try{ srNewReport("tech"); window._srTpl="cctv"; const items=getSysCheckItems("cctv").slice(); window._srChk={cctv:{2:{s:"Fail",r:"x"}}};
  const st=_srSnapshot("tech"); state.savedReports=[{id:"r9",kind:"tech",state:JSON.parse(JSON.stringify(st)),photos:[],plans:[]}]; srNewReport("tech");
  state.systemChecks=["New first item",...items].map((n,i)=>({template:"cctv",name:n,order:i})); _srMark("tech"); await srOpenReport("r9"); const bk=_srBlocks(sysTemplate("cctv"))[0];
  const same=bk.items[2]===items[2] && bk.items.length===items.length && _srChkState("cctv",2).s==="Fail"; srNewReport("tech"); return same && _srBlocks(sysTemplate("cctv"))[0].items[0]==="New first item"; }
  finally{ state.systemChecks=K.sc; state.savedReports=K.sv; srNewReport("tech"); window._srTpl=K.tpl; window._srEditId=null; render=K.re; toast=K.to; } })();`);
await T("saving a multi-system maintenance report waits for the photos still being prepared", `
 const K={ci:compressImage,re:render,to:toast,sy:window._pmxSystems,ph:window._pmxPhotos}; let go; const w=new Promise(r=>go=r); compressImage=async()=>{await w;return "data:image/jpeg;base64,AAAA"}; render=()=>{}; toast=()=>{};
 return (async()=>{ try{ window._pmxPhotos=[]; window._pmxSystems=[{id:"s1",recs:[],issues:[]}]; const p=pmxAddPhotos({files:[{name:"a.jpg"}],value:""},"s1"); const waits=!!window._srPhotoJob; go(); await p; return waits && window._pmxPhotos.length===1 && window._pmxPhotos[0].sys==="s1"; }
  finally{ compressImage=K.ci; render=K.re; toast=K.to; window._pmxSystems=K.sy; window._pmxPhotos=K.ph; } })();`);
await T("the daily report of one site finds a visit that covered two sites", `
 const K={d:state.daily,pr:window._pr,t:window._prTasks,pe:window._prPeople,re:render,to:toast}; render=()=>{}; toast=()=>{};
 try{ state.daily=[{id:"z",date:"2026-12-20",employee:"X",project:"P1",area:"A1",areas:["A1"],site:"S1, S2",sites:["S1","S2"],duration:8,start:"08:00",end:"16:00",approval:"approved",resolutionText:"t"}];
  const n=s=>{ window._pr={project:"P1",date:"2026-12-20",site:s}; window._prTasks=[]; window._prPeople=[]; prLoadFromRecords("daily"); return window._prTasks.length; }; return n("A1 › S2")===1 && n("A1 › S1")===1 && n("A1 › S3")===0 && n("A2 › S2")===0; }
 finally{ state.daily=K.d; window._pr=K.pr; window._prTasks=K.t; window._prPeople=K.pe; render=K.re; toast=K.to; }`);
await T("an asset file with a title above its headings is read from the headings", `
 const had="XLSX" in globalThis, K=globalThis.XLSX; const rows=[["EJAF ASSET REPORT","",""],["Serial Number","Device Name","Project"],["S1","Cam","Project Alpha"]];
 globalThis.XLSX={read:()=>({SheetNames:["a"],Sheets:{a:{}}}),utils:{sheet_to_json:()=>rows}};
 return _sheetRows({name:"a.csv",text:async()=>"x"}).then(r=>r.length===2 && r[0][2]==="Project").finally(()=>{ if(had)globalThis.XLSX=K; else delete globalThis.XLSX; });`);
await T("a new report saved in one form leaves the saved report open in another form as it is, so Update updates it", `
 const K={sv:state.savedReports,fs:fbSave,re:render,to:toast,st:saveToast,pf:state.profile}; const W=[]; render=()=>{}; toast=saveToast=()=>{}; state.profile={name:"X",role:"admin"};
 fbSave=async(c,x)=>{W.push(x); state.savedReports=state.savedReports.filter(r=>r.id!==x.id).concat([JSON.parse(JSON.stringify(x))]); return "synced"};
 return (async()=>{ try{ srNewReport("pm"); srNewReport("fm200"); state.savedReports=[{id:"pm9",kind:"pm",savedAt:"2026-12-01T00:00:00Z",state:{_pmMan:{project:"P1",desc:"a"},_pmManItems:[]},photos:[],plans:[]}];
  await srOpenReport("pm9"); window._pmMan.desc="b"; window._fm.client="C"; await srSaveReport("fm200",true); await srSaveReport("pm",true); return W.length===2 && W[1].id==="pm9" && W[1].state._pmMan.desc==="b"; }
  finally{ srNewReport("pm"); srNewReport("fm200"); window._srEditId=null; state.savedReports=K.sv; fbSave=K.fs; render=K.re; toast=K.to; saveToast=K.st; state.profile=K.pf; } })();`);
await T("Save waits for the pages of a drawing still being brought in, and none goes into the next report", `
 const K={sv:state.savedReports,fs:fbSave,re:render,to:toast,st:saveToast,pf:state.profile,rp:_planRenderPage,sh:_srShrink}; const W=[]; render=()=>{}; toast=saveToast=()=>{}; state.profile={name:"X",role:"admin"};
 fbSave=async(c,x)=>{W.push(x);return "synced"}; _planRenderPage=async()=>{await new Promise(r=>setTimeout(r,15));return {data:"data:image/jpeg;base64,AAAA",w:10,h:10}}; _srShrink=async d=>d;
 return (async()=>{ try{ srNewReport("fm200"); window._fm.client="C"; window._planPick={doc:{},pages:3,name:"A.pdf",target:"_fmPlans",chosen:{1:true,2:true,3:true}}; const p=planPickConfirm(); await srSaveReport("fm200",true); await p; await new Promise(r=>setTimeout(r,80));
  return W.length===1 && W[0].plans.length===3 && window._fmPlans.length===0; }
  finally{ srNewReport("fm200"); window._fmPlans=[]; state.savedReports=K.sv; fbSave=K.fs; render=K.re; toast=K.to; saveToast=K.st; state.profile=K.pf; _planRenderPage=K.rp; _srShrink=K.sh; } })();`);
await T("an area that the project file says is Active is switched on again; a file that says nothing changes nothing", `
 const K={p:state.projects,ps:projSaveMerged,to:toast,st:saveToast,os:openSitesModal}; const W=[]; toast=saveToast=()=>{}; window.openSitesModal=()=>{}; projSaveMerged=async(p,c)=>{W.push(c);return "synced"};
 const st=setTimeout; const P=()=>[{id:"p",name:"P1",dept:"D",areas:[{name:"Roof",active:false,sites:[{name:"Mast",active:false}]}]}];
 return (async()=>{ try{ state.projects=P(); await mergeImport(buildImportMap([["Project","Area","Site","Status"],["P1","Roof","","Active"]],{project:0,area:1,site:2,status:3}),"D"); state.projects=P(); await mergeImport(buildImportMap([["Project","Area","Site"],["P1","Roof","Mast"]],{project:0,area:1,site:2,status:-1}),"D");
  return W[0].areas[0].active===true && W[1].areas[0].active===false && W[1].areas[0].sites[0].active===false; } finally{ await new Promise(r=>st(r,650)); state.projects=K.p; projSaveMerged=K.ps; toast=K.to; saveToast=K.st; window.openSitesModal=K.os; } })();`);
await T("the page chooser of an imported drawing stands only in the form it is for", `
 const k=window._planPick; window._planPick={doc:{},pages:3,name:"Plan A.pdf",target:"_fmPlans",chosen:{1:true}}; try{ return /Plan A/.test(planBlockHTML("_fmPlans")) && !/Plan A/.test(planBlockHTML("_pprPlans")); } finally{ window._planPick=k; }`);
}

head("v370 · DOCUMENTS, WORD AND EXCEL, QHSE");
{
await T("A new record passes over a number another record carries, also after Reset all sequences (invoice, drawing, permit)", `
  const Y = new Date().getFullYear(), k = {fb:window.__fb, off:isOffline, inv:state.invoices, dw:state.drawings, qh:state.qhse, u:state.user, p:state.profile}; let cnt = 0;
  window.__fb = {db:{}, doc:()=>({}), collection:()=>({}), addDoc:async()=>{}, runTransaction:async(d, f)=>f({get:async()=>({exists:()=>true, data:()=>({year:Y, count:cnt})}), set:(r, v)=>{ cnt = v.count; }})};
  isOffline = () => false; state.user = state.user || {email:"a@x"}; state.profile = state.profile || {name:"A"};
  state.invoices = [{ref:"INV-" + Y + "-0001"}, {ref:"INV-" + Y + "-0002"}, {ref:"INV-" + (Y - 1) + "-0003"}]; state.drawings = [{sheetNo:"DWG-" + Y + "-0001"}]; state.qhse = [{ref:"PTW-" + Y + "-0001"}, {ref:"PTW-" + Y + "-0003"}];
  return (async () => { try{
    const a = await generateRefNo("INVOICE", {}); cnt = 0; const b = await generateRefNo("DRAWING", {}); cnt = 0; const c = await qhNextRef("PTW"), d = await qhNextRef("PTW"); cnt = 7; const e = await generateRefNo("INCIDENT", {});
    const s = [a, b, c, d, e].map(x => x.slice(-4)).join(); return s === "0003,0002,0002,0004,0008" ? true : s;
  }finally{ window.__fb = k.fb; isOffline = k.off; state.invoices = k.inv; state.drawings = k.dw; state.qhse = k.qh; state.user = k.u; state.profile = k.p; } })();`);
await T("A permit that is not closed out is named from the minute it ends, not from the next day", `
  const L = m => { const d = new Date(appNow().getTime() + m * 60000), p = {timeZone:getAppTZ()}; return d.toLocaleDateString("en-CA", p) + "T" + d.toLocaleTimeString("en-GB", {...p, hour:"2-digit", minute:"2-digit"}); };
  const f = m => qhIssuesOf({id:"p5", kind:"ptw", status:"submitted", f:{end:L(m)}, rows:{}}).length; const s = [f(-2), f(90), f(-3000)].join(); return s === "1,0,1" ? true : s;`);
await T("A document number typed on one screen is not stamped on a document of another screen", `
  const t = state.tab, a = window._refOverride, b = window._refOvTab; try{ state.tab = "Reports"; setRefOverride("EJ-77"); const x = refOverrideField().includes("EJ-77"); state.tab = "Dashboard"; const y = refOverrideField().includes("EJ-77"); return x && !y && !window._refOverride; }finally{ state.tab = t; window._refOverride = a || ""; window._refOvTab = b; }`);
await T("Excel of a report: plain figures are numbers with their own decimals; serials, 0077, 01, 8:30 and 45% stay text", `
  const f = s => { const x = _xlFigure(s); return x ? x.v + "/" + x.z : "-"; };
  const s = ["1200", "1,150.50", "-3.5", "0077", "01", "8:30", "45%", "USD 1,200", "123456789012", "", "10.1.2.3"].map(f).join(" "); 
  const n = ["Serial numbers", "Serial no.", "#", "No.", "Phone", "Make / model", "PO / order reference"].every(h => _XL_NAMES.test(h)) && ["Qty ordered", "Qty received", "Length (m)", "Entries", "Value", "Score", "Contract value"].every(h => !_XL_NAMES.test(h));
  return s === "1200/0 1150.5/#,##0.00 -3.5/0.0 - - - - - - - -" && n ? true : s + " " + n;`);
W("Excel of a report: the figures found are written as number cells", /figs\.forEach\(\(\[r,c,f\]\)=>\{[^\n]*\n\s*x\.t="n"; x\.v=f\.v;/.test(src("02-report-engine.js")), "still text cells");
W("Period and HR Excel: the days of the Leaves sheet are the days its total counts", (src("44-exports-gen.js").match(/daysNum\(_leaveDaysOf\(r\)\)/g) || []).length === 2 && !/computeLeaveAmount\(r\)\.days\) : \(r\.days/.test(src("44-exports-gen.js")), "worked out again from the dates");
await T("Work Instructions: a half-written task is still there after a look at another category", `
  const k = {c:state.workCategories, t:state.workTasks, p:state.profile, f:wiTaskForm, e:wiTaskEditId, a:wiActiveCategory};
  try{ state.workCategories = [{id:"1", name:"CCTV", color:"#111111"}, {id:"2", name:"Networks", color:"#222222"}]; state.workTasks = []; state.profile = {...(state.profile || {}), role:"admin"}; wiTaskEditId = null; wiActiveCategory = "CCTV";
    wiTaskForm = {name:"Aim a camera", category:"CCTV", fileLink:"", fileName:"", description:"step 1"}; wiActiveCategory = "Networks"; const h = renderWorkInstructions();
    return wiTaskForm.name === "Aim a camera" && wiTaskForm.description === "step 1" && wiTaskForm.category === "Networks" && h.includes("Aim a camera"); }
  finally{ state.workCategories = k.c; state.workTasks = k.t; state.profile = k.p; wiTaskForm = k.f; wiTaskEditId = k.e; wiActiveCategory = k.a; }`);
await T("A QHSE register of a narrowed list says what it was narrowed by", `
  const k = {q:state.qhse, f:_qh.filter, g:generateRefNo, d:qhExportDoc}; let got = null;
  state.qhse = [{id:"a", kind:"ptw", status:"submitted", title:"Roof", project:"P", ref:"PTW-1"}, {id:"b", kind:"ptw", status:"approved", title:"Roof 2", project:"P", ref:"PTW-2"}]; _qh.filter = {project:"P", status:"submitted", kind:"_hse", q:"roof"};
  generateRefNo = async () => "QHR-1"; qhExportDoc = async (r, t, p, blocks) => { got = blocks; };
  return (async () => { try{ await qhExportRegister(); const s = JSON.stringify(got[0].rows); return got[1].rows.length === 1 && /HSE records/.test(s) && /Submitted \\/ issued/.test(s) && /roof/.test(s) ? true : s; } finally{ state.qhse = k.q; _qh.filter = k.f; generateRefNo = k.g; qhExportDoc = k.d; } })();`);
await T("An invoice and a QHSE register do not call their client or project a period", `
  const k = [state.user, state.profile]; state.user = state.user || {email:"a@x"}; state.profile = state.profile || {name:"A"};
  try{ const h = (t, w) => (/(\\w+): Northgate/.exec(buildReportHTML("X-1", t, "Northgate", "<p>a</p>", "", w)) || [])[1]; const s = [h("INVOICE"), h("PERMIT TO WORK", "Date"), h("HR_REPORT")].join(); return s === "For,Date,Period" ? true : s; } finally{ [state.user, state.profile] = k; }`);
W("Audit pack in Excel: every field of a record type has its column (correction of an NCR, scope and steps of a method statement)", /const fields = K\.f \|\| \[\];/.test(src("49-qhse-pack.js")), "written fields left out");
await T("Handover dossier: a document printed several times is listed once, and a QHSE record is named in words", `
  const k = {hd:window._hd, d:window._hdDocs, p:state.projects}; const r = (refNo, prefix, reportType, at) => ({refNo, prefix, reportType, at});
  try{ window._hd = {...k.hd, project:"P5 Mall", from:"", to:""}; window._hdDocs = {project:"P5 Mall", rows:[r("PTW-2026-0001", "PTW", "QHSE_RECORD", "2026-12-21T09:00:00Z"), r("PTW-2026-0001", "PTW", "QHSE_RECORD", "2026-12-20T09:00:00Z"), r("INV-2026-0001", "INV", "INVOICE", "2026-12-19T09:00:00Z")]};
    const b = buildHandoverBody(); return b.D.docs.length === 2 && b.D.docs[0].at.startsWith("2026-12-20") && !/QHSE_RECORD/.test(b.body) && /QHSE Record/.test(b.body) ? true : b.D.docs.length + " " + /QHSE_RECORD/.test(b.body); }
  finally{ window._hd = k.hd; window._hdDocs = k.d; state.projects = k.p; }`);
await T("QHSE: a signature just drawn on an open record is asked about before another record is opened", `
  const k = {q:state.qhse, h:{...window._qh}, c:uiConfirm, r:render, p:state.profile}; let asked = 0;
  uiConfirm = async () => { asked++; return false; }; render = () => {}; state.profile = {...(state.profile || {}), role:"admin", uid:"a"}; state.qhse = [{id:"p5b", kind:"snag", status:"submitted", title:"Other", f:{}, rows:{}}];
  return (async () => { try{ Object.assign(window._qh, {view:"home", rec:null, id:null}); qhNew("hnd"); window._sigStore["qh_client"] = "data:image/png;base64,AA"; await qhOpen("p5b"); const a = asked, still = window._qh.view === "edit";
    delete window._sigStore["qh_client"]; await qhOpen("p5b"); return a === 1 && still && asked === 1 && window._qh.id === "p5b" ? true : [a, still, asked, window._qh.id].join(); }
  finally{ delete window._sigStore["qh_client"]; state.qhse = k.q; window._qh = k.h; uiConfirm = k.c; render = k.r; state.profile = k.p; } })();`);
}

head("v370 · CLIENTS, REQUESTS, FIELD WORK, BOARD");
{
await T("a request the company calls Resolved or Finished stops its SLA clock, and one called Not completed does not (v370)", `
  const b=[state.requestStatuses,state.clientRequests,state.tasks,state.projects,state.settingsDocs];
  try{
    state.requestStatuses=[{id:"a",name:"New",order:1},{id:"b",name:"Assigned",order:2},{id:"d",name:"Not completed",order:3},{id:"c",name:"Resolved",order:4}];
    state.tasks=[];state.projects=[];state.settingsDocs=[];
    const h=n=>new Date(Date.now()-n*36e5).toISOString(), r={id:"p6r",createdAt:h(200),status:"Resolved",respondedAt:h(199),statusUpdatedAt:h(190)};
    state.clientRequests=[r];
    const e=slaEval(r), o=slaEval({...r,status:"Not completed"}), k=slaOpenRisk();
    return e.final===true && e.level==="met" && k.breached===0 && o.final===false && _reqDoneStatus()==="Resolved"
      && REQ_FINAL_RE.test("completed") && REQ_FINAL_RE.test("Cancelled") && REQ_FINAL_RE.test("Rejected") && !REQ_FINAL_RE.test("in_progress") && !REQ_FINAL_RE.test(undefined);
  } finally { [state.requestStatuses,state.clientRequests,state.tasks,state.projects,state.settingsDocs]=b; }`);
await T("a visit shared between two projects is measured from the site of the one that has it (v370)", `
  const b=state.projects;
  try{
    state.projects=[{id:"1",name:"P6 A",areas:[{name:"T1",sites:[{name:"S1",lat:36.19,lng:44.0,radius:150}]}]},{id:"2",name:"P6 B",areas:[{name:"T2",sites:[{name:"S1",lat:36.5,lng:44.5,radius:150}]}]}];
    const e={project:"P6 A, P6 B",projects:["P6 A","P6 B"],area:"T1",areas:["T1"],site:"S1",sites:["S1"],gpsLat:36.19,gpsLng:44.0};
    return geoCheck(e).state==="inside" && geoCheck({...e,gpsLat:36.3}).state==="outside" && geoCheck({...e,project:"P6 A",projects:undefined}).state==="inside" && geoFencesOf(e).length===1;
  } finally { state.projects=b; }`);
await T("the parts of a shared entry count in the footprint of each project by its share, and a dollar company gets litres (v370)", `
  const b=[state.daily,state.settingsDocs,state.expenses,state.projects,state.travel,state.expenseReports];
  try{
    state.projects=[{id:"1",name:"P6 A"},{id:"2",name:"P6 B"}]; state.travel=[]; state.expenseReports=[];
    state.daily=[{id:"d1",date:"2026-12-01",project:"P6 A, P6 B",projects:["P6 A","P6 B"],duration:8,partsUsed:[{code:"x",name:"x",qty:4,unitCost:1}]}];
    state.settingsDocs=[{id:"currency",base:"USD",secondary:"IQD",rate:0.00068}]; state.expenses=[{id:"e",category:"fuel",project:"P6 A",date:"2026-12-01",amount:70,currency:"USD"}];
    const f=footprintFor("P6 A"), all=footprintFor("");
    state.settingsDocs=[{id:"currency",base:"IQD",secondary:"USD",rate:1470}]; const q=co2Cfg().litrePrice;
    state.settingsDocs=[{id:"currency",base:"USD",secondary:"IQD",rate:0.00068},{id:"sustainability",litrePrice:2}]; const own=co2Cfg().litrePrice;
    return f.partsReplaced===2 && all.partsReplaced===4 && f.litres===100 && q===1000 && own===2;
  } finally { [state.daily,state.settingsDocs,state.expenses,state.projects,state.travel,state.expenseReports]=b; }`);
await T("a task worked on yesterday is not idle on the board, one nobody visited is (v370)", `
  const b=[state.daily,state.tasks,state.profile,state.clientRequests], D=n=>_dateAdd(today(),-n);
  try{
    state.profile={uid:"u1",role:"admin",name:"P6"}; state.clientRequests=[];
    const t={title:"x",status:"in_progress",assignedToUid:"u1",assignedTo:"P6",createdAt:D(30)+"T08:00:00Z",startedAt:D(30)+"T08:00:00Z"};
    state.tasks=[{...t,id:"t1"},{...t,id:"t2"}];
    state.daily=[{id:"d0",date:D(20),employee:"P6",project:"A",duration:8,taskId:"t1"},{id:"d1",date:D(1),employee:"P6",project:"A",duration:8,taskId:"t1"},{id:"d2",date:D(16),employee:"P6",project:"A",duration:8,taskId:"t2"}];
    const c=_bdTask().cards, a=c.find(x=>x.id==="t1"), z=c.find(x=>x.id==="t2"); window._bdIdx=[];
    return a.stalled===false && a.age===30 && z.stalled===true && /Idle 16 d/.test(_bdCard(z,false));
  } finally { [state.daily,state.tasks,state.profile,state.clientRequests]=b; }`);
await T("a job shared between projects is on the board of each of them (v370)", `
  const b=[state.daily,state.profile];
  try{
    state.profile={uid:"u1",role:"admin",name:"P6"};
    state.daily=[{id:"d1",date:today(),employee:"P6",project:"P6 A, P6 B",projects:["P6 A","P6 B"],duration:8,taskStatus:"In Progress",taskCategory:"Install",site:"S"}];
    const w=_bdWork().cards[0], p=n=>_bdPass(w,{project:n},"");
    return p("P6 A") && p("P6 B") && !p("P6 C") && _bdPass(w,{project:""},"");
  } finally { [state.daily,state.profile]=b; }`);
await T("changing a request's status writes the status and its times only, not the record this phone holds (v370)", `
  const b=[state.clientRequests,state.profile,window.__fb,state.requestStatuses], W=[];
  return (async()=>{ try{
    state.profile={uid:"u1",role:"admin",name:"P6"}; state.requestStatuses=[];
    state.clientRequests=[{id:"p6q",title:"x",project:"P",status:"new",createdAt:new Date().toISOString()}];
    window.__fb={...window.__fb,db:{},doc:(d,c,i)=>c+"/"+i,setDoc:async(r,d)=>{W.push(["set",r,d])},updateDoc:async(r,d)=>{W.push(["upd",r,d])}};
    const ok=await updateRequestStatus("p6q","completed"), w=W.find(x=>x[1]==="clientRequests/p6q");
    window.__fb.updateDoc=async()=>{throw new Error("permission-denied")}; const no=await updateRequestStatus("p6q","in_progress");
    return ok===true && no===false && w[0]==="upd" && !("title" in w[2]) && w[2].status==="completed" && !!w[2].respondedAt && !!w[2].completedAt;
  } finally { [state.clientRequests,state.profile,window.__fb,state.requestStatuses]=b; } })()`);
await T("a project's baseline is written alone, so its areas and prices stay as somebody else left them (v370)", `
  const b=[state.projects,state.profile,window.__fb,window.uiConfirm], W=[];
  return (async()=>{ try{
    state.profile={uid:"u1",role:"admin",name:"P6"}; window.uiConfirm=async()=>true;
    state.projects=[{id:"p6p",name:"P6 A",estimatedHours:100,contractValue:5000,areas:[{name:"T1",sites:[]}]}];
    window.__fb={...window.__fb,db:{},doc:(d,c,i)=>c+"/"+i,setDoc:async(r,d)=>{W.push(["set",r,d])},updateDoc:async(r,d)=>{W.push(["upd",r,d])}};
    await baselineSet("P6 A"); await baselineClear("P6 A"); const w=W.filter(x=>x[1]==="projects/p6p");
    return w.length===2 && w.every(x=>x[0]==="upd" && Object.keys(x[2]).join()==="baseline") && w[0][2].baseline.hours===100 && w[1][2].baseline===null;
  } finally { [state.projects,state.profile,window.__fb,window.uiConfirm]=b; } })()`);
await T("with approved entries only, the client's page and public link leave out an entry returned to its engineer (v370)", `
  const b=[state.daily,state.settingsDocs,state.projects,state.devices,state.pmSchedules,state.clientRequests];
  try{
    state.projects=[{id:"1",name:"P6 A",estimatedHours:10}]; state.devices=[];state.pmSchedules=[];state.clientRequests=[];
    state.daily=[{id:"d1",date:today(),employee:"E",project:"P6 A",duration:3,taskStatus:"In Progress"},{id:"d2",date:today(),employee:"E",project:"P6 A",duration:5,approval:"rejected",resolutionText:"wrong"},{id:"d3",date:today(),employee:"E",project:"P6 A",duration:1,approval:"submitted"}];
    const n=()=>[_clientDaily(["P6 A"]).length, _buildSharePayload({id:"c",projects:["P6 A"]}).projects[0].hours].join();
    state.settingsDocs=[{id:"approval",enforce:true}]; const on=n(); state.settingsDocs=[]; const off=n();
    return on==="1,3" && off==="3,9";
  } finally { [state.daily,state.settingsDocs,state.projects,state.devices,state.pmSchedules,state.clientRequests]=b; }`);
W("the site photos of a client come from the same entries as their page (v370)", /cl \? apprFilter\(state\.daily/.test(src("67-home.js")), "the client's gallery reads every entry");
}

head("v370 · BLACK WALLS, ROADS");
{
await T("a wall picture that the phone emptied is painted again instead of standing black, and the pictures stay out of the graphics chip", `const dead = {width:256, height:256, getContext:() => ({getImageData:() => ({data:[0, 0, 0, 0]})})}, live = {width:256, height:256, getContext:() => ({getImageData:() => ({data:[255, 255, 255, 255]})})}, k = _dwhCv.block;
  try{ _dwhCv.block = dead; const a = _dwhCanvas("block") !== dead; _dwhCv.block = live; const b = _dwhCanvas("block") === live; return a && b; } finally { if(k) _dwhCv.block = k; else delete _dwhCv.block; }`);
W("every kept picture of the 3D asks for ordinary memory", /willReadFrequently:true/.test(src("32-dwg-threed.js")) && /g = dw3Cv\(cv\), R = _dwhRnd/.test(src("53-dwg-halls.js")) && /g = dw3Cv\(cv\), R = _dwRlRnd/.test(src("72-dwg-real.js")) && /f\(dw3Cv\(c\), W, Hh\)/.test(src("74-dwg-real-dev.js")));
const z_ED = `const z_o = _dwE, z_off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdChanged", "dwEdBegin", "dwSetMode", "dwEdFit", "dwEdApplyView", "dwEdKeepView", "dwEdHint", "dwSheetClose", "dwLblPlace", "uiConfirm"], z_st = {}; z_off.forEach(k => { z_st[k] = globalThis[k]; globalThis[k] = () => {}; });
  const z_back = () => { z_off.forEach(k => { globalThis[k] = z_st[k]; }); _dwE = z_o; };
  const z_d = o => _dwDefaults(Object.assign({id:"zq", title:"Z", updatedAt:"2026-12-27T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, sym:6, txt:2.2, lvl:"GF", items:[], cables:[], walls:[], opens:[], rooms:[], fx:[], cols:[]}, o || {}));`;
await T("typing a road's length keeps its crossings and entrances where they stand", `${z_ED} try{ const it = (id, k, x, y, p) => ({id, k, x, y, a:0, tag:id, p:Object.assign(dwDefaultProps(k), p || {})}), d = z_d({items:[it("r", "rd_road", 0, 0, {len:30}), it("z", "rd_zeb", 5, 0)]}); _dwE = {d, canEdit:true, sel:{t:"item", id:"r"}, s:10, undo:[], redo:[]};
  dwRdSeat(d.items[1], d, 3); const x0 = d.items[1].x, y0 = d.items[1].y; _dwrWith("r", () => { d.items[0].p.len = 50; }); return Math.abs(d.items[1].x - x0) < 0.01 && Math.abs(d.items[1].y - y0) < 0.01 && Math.abs(x0 - 5) < 0.6; } finally { z_back(); }`);
await T("the surroundings of a building are not drawn a second time without a question", `${z_ED} let asked = 0; globalThis.uiConfirm = async () => { asked++; return false; }; const w = (id, a, b) => ({id, a, b, ty:"ext", t:0.2, h:3, j:"c"}), d = z_d({walls:[w("a", [0, 0], [30, 0]), w("b", [30, 0], [30, 18]), w("c", [30, 18], [0, 18]), w("e", [0, 18], [0, 0])]}); _dwE = {d, canEdit:true, s:10, undo:[], redo:[]};
  return (async () => { try{ await dwSurrGo(); const n = d.items.length, a0 = asked; await dwSurrGo(); return n > 3 && a0 === 0 && asked === 1 && d.items.length === n; } finally { z_back(); } })();`);
W("the sidewalk beside a plot entrance faces up in 3D", /tri = \(i, j, m\) => s > 0 \? I\.push\(i, m, j\) : I\.push\(i, j, m\)/.test(src("75-dwg-road.js")));
}
};
