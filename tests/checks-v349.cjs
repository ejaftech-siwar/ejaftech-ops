/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v349 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks of v348.
   Very large DXF files read in pieces (77), a DXF or DWG inside a ZIP, the
   walls of an AutoCAD plan turned into walls of the drawing (78), the copy of a
   floor's shafts to the roof (69) and the closing strip of the reports (02).
   Every plan here is invented. What needs a page is in tests/browser-test.mjs.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
const zlib = require("zlib");
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v349)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 400));
const T = async (title, f) => { let r, e = ""; try{ r = await f(); }catch(x){ r = false; e = "ERR " + (x && x.stack || x); } W(title, r === true, e || (typeof r === "string" ? r : JSON.stringify(r))); };
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "", run = s => vm.runInContext(s, ctx);

// ── a DXF by hand ──
const dxf = (ents, o) => { o = o || {}; const L = o.layers || [], out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", o.ver || "AC1027", "9", "$INSUNITS", "70", o.ins == null ? 6 : o.ins];
  if(o.cp) out.push("9", "$DWGCODEPAGE", "3", o.cp); out.push("0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER");
  L.forEach(l => out.push("0", "LAYER", "2", l[0], "70", l[2] || 0, "62", l[1])); out.push("0", "ENDTAB", "0", "ENDSEC");
  if(o.blocks) out.push("0", "SECTION", "2", "BLOCKS", ...o.blocks, "0", "ENDSEC");
  out.push("0", "SECTION", "2", "ENTITIES", ...ents, "0", "ENDSEC", "0", "EOF"); return out.join("\n") + "\n"; };
const ln = (l, a, b, c, d) => ["0", "LINE", "8", l, "10", a, "20", b, "11", c, "21", d];
const tx = (l, x, y, h, s) => ["0", "TEXT", "8", l, "10", x, "20", y, "40", h, "1", s];
const arc = (l, x, y, r, a, b) => ["0", "ARC", "8", l, "10", x, "20", y, "40", r, "50", a, "51", b];
const pl = (l, P, z, w) => ["0", "LWPOLYLINE", "8", l, "90", P.length, "70", z ? 1 : 0, ...(w ? ["43", w] : []), ...P.flatMap(p => ["10", p[0], "20", p[1]])];
const ins = (l, n, x, y, a, s, q) => ["0", "INSERT", "8", l, "2", n, "10", x, "20", y, "41", s || 1, "42", s || 1, "50", a || 0, ...(q || [])];
const blk = (n, E) => ["0", "BLOCK", "8", "0", "2", n, "70", 0, "10", 0, "20", 0, ...E, "0", "ENDBLK", "8", "0"];
const bytes = s => new TextEncoder().encode(s);

const F = run("({_dwBigEng:typeof _dwBigEng==='function'?_dwBigEng:null,_dwDxfCore,_dwCadCore,dwBgEncode,dwBgDecode,dwCadEncode,_dwCadJson:typeof _dwCadJson==='function'?_dwCadJson:null,dwCadDecode,dwCadViewOf,dwZipList:typeof dwZipList==='function'?dwZipList:null,_dwWlFeed:typeof _dwWlFeed==='function'?_dwWlFeed:null,_dwWlRead:typeof _dwWlRead==='function'?_dwWlRead:null})");
// the audit's page has no files: the real ones are lent to it for these checks
const kept = {}, lend = {Blob, Response, DecompressionStream, CompressionStream}; Object.keys(lend).forEach(k => { kept[k] = ctx[k]; ctx[k] = lend[k]; });
const un = async r => JSON.parse(r.enc === "gz" ? zlib.gunzipSync(Buffer.from(r.data, "base64")).toString("utf8") : r.data);
const open = async (s, o) => { const E = F._dwBigEng(() => {}), sc = await E.scan({file:new Blob([s])}), r = await E.load(Object.assign({keep:sc.layers.map(l => l.n), area:null, mode:"out", texts:true, hatch:true, fine:false, maxV:1e7, maxE:1e6, maxB:1e9, tol:0, min:0}, o || {})); return {sc, r, d:r.ok ? await un(r) : null}; };

head("v349 · LARGE AUTOCAD FILES");
try{
{
  const core = src("01-core.js"), sw = src("sw.js"), part = (/drawings:\{[\s\S]*?files:\[([\s\S]*?)\]/.exec(core) || [])[1] || "";
  W("the two new parts load with the drawing editor and are on the phone for a day without a signal", ["77-dwg-bigfile.js", "78-dwg-wallscan.js"].every(f => part.includes(`"${f}"`) && sw.includes("./min/" + f) && exists("min/" + f)), part);
  W("the plan button takes a ZIP, and no plan is refused for its size any more", /const DW_PLAN_ACCEPT = "[^"]*\.zip/.test(src("27-drawings.js")) && !/over 90 MB/.test(src("27-drawings.js") + src("40-dwg-dwgread.js")));
}
const LAY = [["A-WALL", 7], ["A-OFF", -3], ["A-FROZEN", 5, 1], ["A-TEXT", 2], ["A-FURN", 4], ["A-ONLYREF", 6], ["A-PAPER", 1]];
const mixed = o => dxf([...ln("A-WALL", 0, 0, 40, 0), ...ln("A-WALL", 40, 0, 40, 25), ...ln("A-OFF", 1, 1, 9, 9), ...ln("A-FROZEN", 2, 1, 9, 8), ...ln("A-PAPER", 0, 0, 5, 5).concat("67", 1),
  ...arc("A-WALL", 10, 10, 3, 20, 200), "0", "CIRCLE", "8", "A-FURN", "10", 12, "20", 8, "40", 1.5, ...pl("A-WALL", [[3, 3], [9, 3], [9, 7], [3, 7]], 1), ...tx("A-TEXT", 5, 20, 0.5, (o || {}).txt || "\\U+0637\\U+0627\\U+0628\\U+0642 1"),
  ...ins("A-FURN", "DESK", 20, 12, 30, 1.5), ...ins("A-ONLYREF", "ROOM", 25, 5, 0, 1), ...ins("0", "DESK", 30, 18, 90, 1, ["70", 3, "71", 2, "44", 2, "45", 2.5])],
  Object.assign({layers:LAY, blocks:[...blk("CHAIR", [...pl("0", [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], 1)]), ...blk("DESK", [...pl("0", [[0, 0], [1.4, 0], [1.4, 0.7], [0, 0.7]], 1), ...ln("A-FURN", 0, 0.1, 1.4, 0.1), ...ins("0", "CHAIR", 0.5, 0.8, 15, 1)]), ...blk("ROOM", [...ins("0", "DESK", 1, 1, 45, 1), ...tx("0", 0, 0, 0.3, "ROOM 1")])]}, o || {}));
await T("the reader of large files gives the same outlines as the reader of small ones: layers off and frozen, paper space, blocks in blocks, rows of blocks, Arabic text", async () => {
  const s = mixed(), q = F._dwDxfCore(bytes(s).buffer, {}), {sc, d} = await open(s), keep = new Set(sc.layers.map(l => l.n)), a = JSON.stringify(F.dwBgEncode(q, keep, {texts:true})), b = JSON.stringify(d);
  return a === b && d.T.some(t => /طابق/.test(t[7])) && d.P.length > 20 ? true : a.slice(0, 180) + " | " + b.slice(0, 180);
});
await T("and the same editable objects", async () => {
  const s = mixed(), q = F._dwDxfCore(bytes(s).buffer, {}), c = F._dwCadCore(bytes(s).buffer, {}), {sc, r, d} = await open(s, {mode:"cad"}), keep = new Set(sc.layers.map(l => l.n));
  const a = JSON.stringify(JSON.parse(F._dwCadJson(F.dwCadEncode(c, keep, [d.o[0], d.o[1]], r.ext)))), b = JSON.stringify(d); return a === b && r.n >= 10 ? true : a.slice(0, 180) + " | " + b.slice(0, 180);
});
await T("Arabic in an old file's own code page is read", async () => {
  const s = mixed({ver:"AC1015", cp:"ANSI_1256", txt:"@@"}), i = s.indexOf("@@"), A = Buffer.from(s.slice(0, i), "latin1"), B = Buffer.from(s.slice(i + 2), "latin1"), t = Buffer.concat([A, Buffer.from([0xE3, 0xDF, 0xCA, 0xC8]), B]), {d} = await open(t); return d.T.some(q => q[7] === "مكتب") || JSON.stringify(d.T);
});
await T("a layer that holds only block references, or only hatches, is in the list", async () => { const {sc} = await open(mixed()); return sc.layers.some(l => l.n === "A-ONLYREF" && l.v > 0) || JSON.stringify(sc.layers.map(l => [l.n, l.v])); });
await T("a chosen part keeps what lies in it, and a line that runs far out ends at its edge", async () => {
  const s = dxf([...ln("C", -500, 5, 500, 5), ...ln("C", 100, 100, 120, 100), ...pl("C", [[2, 2], [8, 2], [8, 14], [2, 14]], 1)], {layers:[["C", 7]]}), {r} = await open(s, {area:[0, 0, 10, 10], clip:true}); const e = r.ext;
  return Math.abs(e.minX) < 0.01 && Math.abs(e.maxX - 10) < 0.01 && Math.abs(e.maxY - 10) < 0.01 && r.nv === 7 ? true : JSON.stringify([e, r.nv]);
});
await T("light outlines never hold more than a phone moves: the smallest things go first, and it says from which size", async () => {
  const E = []; for(let i = 0; i < 900; i++) E.push(...pl("D", Array.from({length:12}, (_, k) => [i % 30 + 0.1 * Math.cos(k), Math.floor(i / 30) + 0.1 * Math.sin(k)]), 1)); E.push(...ln("W", 0, 0, 30, 0), ...ln("W", 30, 0, 30, 30));
  const s = dxf(E, {layers:[["W", 7], ["D", 3]]}), a = await open(s, {mode:"light", goal:5000, tol:0.001, min:0.01, top:5}), b = await open(s, {mode:"light", goal:1e6, tol:0.001, min:0.01, top:5}); return a.r.nv <= 5000 && a.r.min > 0.1 && a.r.nv >= 4 && b.r.nv > 8000 && b.r.min === 0.01 ? true : JSON.stringify([a.r.nv, a.r.min, b.r.nv, b.r.min]);
});
await T("more than a phone can hold stops, and says so instead of closing the app", async () => { const E = []; for(let i = 0; i < 4000; i++) E.push(...ln("W", i, 0, i, 9)); const {r} = await open(dxf(E, {layers:[["W", 7]]}), {maxV:1000}); return r.full === true && !r.data || JSON.stringify(r).slice(0, 200); });
await T("a file that was not copied to its end opens, and is said to be cut short", async () => { const s = mixed(), a = await open(s.slice(0, s.lastIndexOf("INSERT") - 4)), b = await open(s); return a.sc.short === 1 && !b.sc.short && a.d.P.length > 3 || JSON.stringify([a.sc.short, b.sc.short]); });
await T("a DXF inside a ZIP is found and read, packed or only stored, with a name in Arabic", async () => {
  const part = (nm, data, m) => { const N = bytes(nm), D = Buffer.from(data), C = m ? zlib.deflateRawSync(D) : D, h = Buffer.alloc(30), c = Buffer.alloc(46), crc = zlib.crc32 ? zlib.crc32(D) : 0; h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(m, 8); h.writeUInt32LE(crc >>> 0, 14); h.writeUInt32LE(C.length, 18); h.writeUInt32LE(D.length, 22); h.writeUInt16LE(N.length, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(m, 10); c.writeUInt32LE(crc >>> 0, 16); c.writeUInt32LE(C.length, 20); c.writeUInt32LE(D.length, 24); c.writeUInt16LE(N.length, 28); return {h, c, N, C}; };
  const zip = L => { let at = 0; const A = [], B = []; L.forEach(p => { p.c.writeUInt32LE(at, 42); A.push(p.h, p.N, p.C); B.push(p.c, p.N); at += 30 + p.N.length + p.C.length; }); const cd = Buffer.concat(B.map(b => Buffer.from(b))), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(L.length, 8); e.writeUInt16LE(L.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16); return new Blob([...A, cd, e]); };
  const s = mixed(), z = zip([part("مخطط الطابق.dxf", s, 8), part("site.dxf", s, 0), part("notes.txt", "x", 0)]), L = await F.dwZipList(z); if(L.length !== 3 || L[0].name !== "مخطط الطابق.dxf") return JSON.stringify(L.map(q => q.name));
  const plain = JSON.stringify((await open(s)).d); for(const i of [0, 1]){ const q = L[i], h = new DataView(await z.slice(q.lo, q.lo + 30).arrayBuffer()), E = F._dwBigEng(() => {}), sc = await E.scan({file:z, zip:{m:q.m, c:q.c, u:q.u, at:q.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true)}}), r = await E.load({keep:sc.layers.map(l => l.n), area:null, mode:"out", texts:true, hatch:true, fine:false, maxV:1e7, maxE:1e6, maxB:1e9, tol:0, min:0}); if(JSON.stringify(await un(r)) !== plain) return "part " + i + " differs"; } return true;
});

head("v349 · THE WALLS OF AN AUTOCAD PLAN");
// 12 × 8 m, outer walls 25 cm, one wall of 15 cm with a door of 90 cm, and a window of 1.5 m in the wall below
const plan = o => { o = o || {}; const k = o.k || 1, S = (l, a, b, c, d) => ln(l, a * k, b * k, c * k, d * k), E = [], w = "A-WALL", t = o.t || 0.25, X = 12, Y = 8;
  E.push(...S(w, 0, 0, 7, 0), ...S(w, 8.5, 0, X, 0), ...S(w, X, 0, X, Y), ...S(w, X, Y, 0, Y), ...S(w, 0, Y, 0, 0), ...S(w, 7, 0, 7, t), ...S(w, 8.5, 0, 8.5, t));
  E.push(...S(w, t, t, 5, t), ...S(w, 5, t, 5, 3), ...S(w, 5, 3, 5.15, 3), ...S(w, 5.15, 3, 5.15, t), ...S(w, 5.15, t, 7, t), ...S(w, 8.5, t, X - t, t), ...S(w, X - t, t, X - t, Y - t), ...S(w, X - t, Y - t, 5.15, Y - t), ...S(w, 5.15, Y - t, 5.15, 3.9), ...S(w, 5.15, 3.9, 5, 3.9), ...S(w, 5, 3.9, 5, Y - t), ...S(w, 5, Y - t, t, Y - t), ...S(w, t, Y - t, t, t));
  if(!o.bare){ E.push(...S("A-DOOR", 5.15, 3, 6.05, 3), ...arc("A-DOOR", 5.15 * k, 3 * k, 0.9 * k, 0, 90), ...S("A-GLAZ", 7, 0, 8.5, 0), ...S("A-GLAZ", 7, t / 2, 8.5, t / 2), ...S("A-GLAZ", 7, t, 8.5, t)); }
  if(o.more) E.push(...pl(w, [[2 * k, 2 * k], [3.4 * k, 2 * k], [3.4 * k, 2.7 * k], [2 * k, 2.7 * k]], 1), ...S(w, -3, 4, 15, 4), ...S(w, 9, 5, 9.8, 5.6)); return dxf(E, {layers:[[w, 7], ["A-DOOR", 2], ["A-GLAZ", 4]], ins:k === 1000 ? 4 : k === 100 ? 5 : 6}); };
const view = (s, out) => { const b = bytes(s).buffer, m = F._dwDxfCore(b, {}), keep = new Set(m.layers.map(l => l.n)); return out ? F.dwBgDecode(JSON.parse(JSON.stringify(F.dwBgEncode(m, keep, {texts:true})))) : F.dwCadViewOf(F.dwCadDecode(JSON.parse(JSON.stringify(F.dwCadEncode(F._dwCadCore(b, {}), keep, [m.ext.minX, m.ext.minY], m.ext)))), {}); };
const scan = (s, u, o, out) => { const I = F._dwWlFeed(view(s, out), u, {walls:new Set(["A-WALL"]), cols:new Set(), area:null}), R = F._dwWlRead(I, Object.assign({single:0, gap:"leave", noT:[], skip:[], gapAt:[]}, o || {})), on = R.walls.filter(w => !w.off); return {R, th:on.map(w => +w.t.toFixed(3)).sort((a, b) => a - b).join(), op:R.opens.map(q => q.k + " " + (+q.wd.toFixed(2)) + " " + q.st).sort().join()}; };
const want = "0.15,0.25,0.25,0.25,0.25";
await T("two lines are one wall with its thickness, a gap with a leaf is a door and glass in a gap is a window: in metres, centimetres and millimetres, from objects and from outlines", async () => { for(const k of [1, 100, 1000]) for(const out of [0, 1]){ const q = scan(plan({k}), k, null, out); if(q.th !== want || !/^door 0\.9 single,win 1\.5 /.test(q.op)) return k + " " + out + ": " + q.th + " " + q.op; } return true; });
await T("a table, an axis and a loose line on the walls' layer are not walls", async () => { const q = scan(plan({more:1}), 1); return q.th === want || q.th; });
await T("walls drawn as one line get the thickness that was chosen", async () => { const w = "A-WALL", s = dxf([...ln(w, 0, 0, 9, 0), ...ln(w, 9, 0, 9, 6), ...ln(w, 9, 6, 0, 6), ...ln(w, 0, 6, 0, 0), ...ln(w, 4, 0, 4, 6)], {layers:[[w, 7]]}), a = scan(s, 1), b = scan(s, 1, {single:0.2}); return a.th === "" && b.th === "0.2,0.2,0.2,0.2,0.2" || a.th + " | " + b.th; });
const ED = `const kE = _dwE, kS = state.drawings, stub = {}, off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdRenderBg", "dwEdRenderTmp", "dwEdRenderSel", "dwEdPanel", "dwEdPanelSoon", "dwEdTitle", "dwEdTools", "dwEdSaveState", "dwEdHint", "dwEdModeHint", "dwEdApplyView", "dwEdFit", "dwSheetClose", "dwEdDraftSoon"].filter(k => typeof globalThis[k] === "function");
  off.forEach(k => { stub[k] = globalThis[k]; globalThis[k] = () => {}; });
  const D = x => _dwDefaults(Object.assign({id:"dq", title:"T", updatedAt:"2026-12-27T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, sym:6, txt:2.2, items:[], cables:[], walls:[], opens:[], cols:[], fx:[], bg:{kind:"dxf", fid:"f1", ext:{minX:0, minY:0, maxX:12, maxY:8}, layers:[]}}, x || {}));
  const box = {getBoundingClientRect:() => ({left:0, top:0, right:400, bottom:600, width:400, height:600})};
  const mk = (d, bg) => { _dwE = {id:d.id, d, bg, undo:[], redo:[], view:{sys:{}, lay:{}, arch:{}, bg:true}, sel:null, mode:"select", tb:"arch", canEdit:true, s:10, tx:200, ty:300, ptr:new Map(), els:{sel:{innerHTML:""}, svg:box, panel:{getBoundingClientRect:() => ({left:0, top:600, right:400, bottom:600, width:400, height:0})}}}; return _dwE; };
  try{ `, END = ` } finally { off.forEach(k => { globalThis[k] = stub[k]; }); _dwE = kE; state.drawings = kS; }`;
const inEd = code => { try{ return vm.runInContext(`(async function(){ ${ED} ${code} ${END} })()`, ctx); }catch(e){ return "ERR " + e.message; } };
await T("they are kept in one step that Undo takes back whole: outer and inner walls told apart, the door on its wall, nothing in red", async () => { ctx.__bg = view(plan({more:1})); return inEd(`const E = mk(D(), __bg); _dwWlStart(E, 1); const n0 = E.wl.M.walls.length; await dwWlKeep(); const d = _dwE.d, ty = d.walls.map(w => w.ty).sort().join(), red = [...dwArchModel(d).O.values()].filter(o => !o.ok).length, a = [n0, ty, d.opens.length, red, _dwE.undo.length].join(" | "); dwUndo(); return a === "5 | ext,ext,ext,ext,int | 2 | 0 | 1" && !_dwE.d.walls.length ? true : a;`); });
await T("read again, the walls that are there already are not added twice", async () => inEd(`const E = mk(D(), __bg); _dwWlStart(E, 1); await dwWlKeep(); _dwWlStart(_dwE, 1); const M = _dwE.wl.M; return M.walls.length === 0 && M.had === 5 ? true : M.walls.length + " " + M.had;`));
await T("a wall tapped is left out with its openings, and Undo in the review brings it back without touching the drawing", async () => inEd(`const E = mk(D(), __bg); _dwWlStart(E, 1); const X = E.wl, w = X.M.walls.find(q => q.ty === "int"); E.s = 40; dwWlTap({w:[(w.a[0] + w.b[0]) / 2, w.a[1] * 0.8 + w.b[1] * 0.2]}); const a = E.wl.M.walls.length + "/" + E.wl.M.opens.length; dwUndoTop(); const b = E.wl.M.walls.length + "/" + E.wl.M.opens.length; return a === "4/1" && b === "5/2" && !E.d.walls.length && !E.undo.length ? true : a + " " + b;`));
await T("on a floor of a building the walls take the floor's height and stand over the floors below", async () => inEd(`const W = (id, a, b, ty) => ({id, a, b, ty, t:0.25, h:3, j:"c"}), g = D({id:"g0", bg:null, bld:{id:"bb", nm:"B", no:"1", i:0, lb:"GF", h:3.6, st:0.25}, walls:[W("a", [500, 300], [512, 300], "ext"), W("b", [512, 300], [512, 308], "ext"), W("c", [512, 308], [500, 308], "ext"), W("e", [500, 308], [500, 300], "ext")]}), f = D({id:"g1", bld:{id:"bb", nm:"B", no:"1", i:1, lb:"1F", h:3.5, st:0.25}}); state.drawings = [g, f]; const E = mk(f, __bg); _dwWlStart(E, 1); await dwWlKeep(); const d = _dwE.d, o = d.bld; return d.walls.length === 5 && d.walls.every(w => w.h === 3.25) && Math.abs(Math.abs(o.ox || 0) - 500) < 0.6 && Math.abs(Math.abs(o.oy || 0) - 300) < 0.6 ? true : JSON.stringify([d.walls.map(w => w.h), o]);`));

head("v349 · CORRECTED ON THE WAY");
await T("the roof made from a floor keeps the walls of its shafts, also where one is part of a long wall", async () => { const r = run(`(function(){ const w = (id, a, b, ty, t) => ({id, a, b, ty, t:t || 0.15, h:3, j:"c"}); const d = {id:"x", upm:1, org:[0, 0], lvl:"1F", walls:[w("w1", [0, 0], [20, 0], "ext", 0.25), w("w2", [20, 0], [20, 12], "ext", 0.25), w("w3", [20, 12], [0, 12], "ext", 0.25), w("w4", [0, 12], [0, 0], "ext", 0.25), w("w5", [0, 6], [20, 6], "int", 0.2), w("w6", [5, 6], [5, 8], "int"), w("w7", [6.5, 6], [6.5, 8], "int"), w("w8", [5, 8], [6.5, 8], "int"), w("w9", [8, 8], [8, 6], "int"), w("w10", [6.5, 8], [8, 8], "int")], opens:[{id:"p1", w:"w5", at:14, k:"door", st:"double", wd:1.4, ht:2.1, tag:"D-1F-01"}], cols:[], items:[],
  fx:[{id:"f1", k:"shaft", x:5.75, y:7, a:0, w:1, dp:0.8}, {id:"f2", k:"shaft", x:7.25, y:7, a:0, w:1, dp:0.8}], rooms:[{id:"r1", x:5.75, y:7, nm:"Duct"}, {id:"r2", x:7.25, y:7, nm:"Shaft"}], bld:{id:"b", i:1, lb:"1F", h:3.3, st:0.25}};
  const q = Object.assign({}, dwBldTake(d, "shell", "RF", {roof:true}), {id:"c", bld:{id:"b", i:2, lb:"RF", h:2.8, st:0.25}}), R = [...dwRoomInfo(q).values()], long = q.walls.filter(v => v.ty === "int").reduce((a, v) => a + Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]), 0); return JSON.stringify({dup:R.filter(i => i.dup).length, open:R.filter(i => !i.poly).length, rooms:R.length, doors:q.opens.length, long:+long.toFixed(1)}); })()`), o = JSON.parse(r); return o.rooms === 2 && !o.dup && !o.open && o.doors === 0 && o.long < 14 ? true : r; });
{
  const r = src("02-report-engine.js");
  W("the closing strip of a report stands with its last rows, so that no page holds it alone", /function rptTail\(html\)/.test(r) && /docShow\([^)]*rptTail\(|rptTail\(/.test(r.replace(/function rptTail[^\n]*/, "")) && run(`rptTail("<html><body>x</body></html>")`).includes("<script>(function(){try{") && /breakInside="avoid"/.test(run("RPT_TAIL")));
  W("in 3D the sides pressed together inside a wall are not drawn; a file for other programs keeps whole solids", /const jn = S\.headless && !S\.opt\.join \? null : new Map\(\)/.test(src("32-dwg-threed.js")) && /join:kind === "png"/.test(src("37-dwg-3d-export.js")) && /join:rl \|\| o\.join/.test(src("71-dwg-stack-out.js")));
}
} finally { Object.keys(lend).forEach(k => { ctx[k] = kept[k]; }); delete ctx.__bg; }
};
