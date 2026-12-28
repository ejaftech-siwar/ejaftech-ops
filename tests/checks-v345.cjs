/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v345 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after tests/checks-v344.cjs.
   Plans drawn from their length and width (68), buildings of several floors
   (69 to 71), the swipe between tabs and the faults corrected in the review.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v345)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
const W = (title, ok, why) => check(!!ok, title + " (v345)", title + " — not so", ok ? "" : String(why || ""));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// a building of a template: its floors as they would be saved, put into state
const MK = `const keep = state.drawings, mk = (o, n) => { const R = dwTplFloors(dwTplOpts(o)), D = _dwTpDocs(R, {nm:n || "Tower", no:"DWG-1", paper:"A1", project:"P"}); D.forEach(d => { _dwDefaults(d); delete d._ok; }); state.drawings = D; return D; }, back = () => { state.drawings = keep; };
  try{ `, END = ` } finally { back(); }`;

head("v345 · A PLAN FROM ITS LENGTH AND WIDTH");
await T("all the templates are drawn at several sizes: every space closed, every room named, nothing outside a number", MK + `
  const bad = [], sizes = [[18, 12], [30, 18], [42.5, 24], [60, 36.4]];
  Object.keys(DW_TPL).forEach(ty => sizes.forEach(([L, W], k) => { let D; try{ D = mk({ty, L, W, nf:1 + k % 4, nb:k % 3, rf:k % 2 === 0}); }catch(e){ bad.push(ty + " " + L + "x" + W + ": " + e.message); return; }
    D.forEach(d => { const w = ty + " " + L + "x" + W + " " + (d.bld ? d.bld.lb : "alone"); if(/NaN|null,null|Infinity/.test(JSON.stringify([d.walls, d.opens, d.rooms, d.cols]))) bad.push(w + ": NaN"); if(!d.walls.length) bad.push(w + ": no walls"); if(d.rooms.some(r => !String(r.nm || "").trim())) bad.push(w + ": a room without a name");
      const o = [...dwRoomInfo(d).values()].filter(q => !q.face || q.dup); if(o.length) bad.push(w + ": " + o.map(q => q.r.nm + (q.dup ? " shares a space" : " not closed")).join(", ")); }); }));
  return bad.length ? bad.slice(0, 5).join("; ") : true;` + END);
await T("the first six kinds asked for are there", `return ["dc","hosp","fact","off","tel","bank"].filter(k => !DW_TPL[k]).join() || true;`);
await T("what a template writes is ordinary walls, doors, rooms and columns, each with its own id", MK + `
  const D = mk({ty:"hosp", L:42, W:24, nf:3, nb:1, rf:true}), bad = [];
  D.forEach(d => ["walls", "opens", "rooms", "cols", "fx", "grids", "dims"].forEach(k => { const s = new Set((d[k] || []).map(x => x.id)); if(s.size !== (d[k] || []).length || s.has(undefined)) bad.push(d.bld.lb + " " + k); }));
  return bad.length ? "ids: " + bad.join() : true;` + END);
await T("the stairs, the lift and the shafts stand over each other on every floor", MK + `
  const D = mk({ty:"off", L:32, W:20, nf:4, nb:1, rf:true}), at = d => (d.fx || []).filter(f => /^(stairU|stair|lift|shaft)$/.test(f.k)).map(f => f.k + "@" + f.x.toFixed(2) + "," + (/^stair/.test(f.k) ? "" : f.y.toFixed(2))).sort(), a = at(D[1]);
  const bad = D.slice(1, 4).filter(d => at(d).join() !== a.join()); return a.length > 1 && !bad.length ? true : D.map(d => at(d).join(" ")).join(" | ").slice(0, 380);` + END);
await T("a floor stays far below the size one record may have", MK + `
  const m = Math.max(...mk({ty:"hosp", L:90, W:48, nf:3, nb:1, rf:true}).map(d => dwDocBytes(d))); return m < 400000 ? true : m + " bytes";` + END);

head("v345 · BUILDINGS OF SEVERAL FLOORS");
await T("the ground floor is ±0.00, the basements go down and the floors up by their heights", MK + `
  const D = mk({ty:"off", L:30, W:18, nf:3, nb:2, rf:true}), F = dwBldFloors(D[0].bld.id), z = dwBldLevels(F), g = F.findIndex(d => d.bld.i === 0);
  if(F.map(dwBldLb).join() !== "B2,B1,GF,1F,2F,RF" || g !== 2 || z[g] !== 0) return F.map(dwBldLb).join() + " " + z.join();
  return z.every((v, i) => !i || Math.abs(v - z[i - 1] - dwBldHt(F[i - 1])) < 1e-6) && z[1] < 0;` + END);
await T("a floor put in below the ground moves the basements down, not the ground floor up; a missing floor goes back to its place", MK + `
  const D = mk({ty:"off", L:30, W:18, nf:4, nb:1, rf:true}), P = _dwBPlaces(D), a = P.find(p => p.v === "in:" + D[0].id), G = D.filter(d => d.bld.lb !== "1F"), b = _dwBPlaces(G).find(p => p.v === "in:" + G[1].id), top = P[0];
  return a.down === true && a.i === -1 && b.gap === true && b.i === 1 && b.lb === "1F" && top.lb === "4F" ? true : JSON.stringify([a, b, top]);` + END);
await T("the floor of a flight of stairs is open above it, and closed where there is no opening", MK + `
  const D = mk({ty:"off", L:30, W:18, nf:3, nb:0, rf:true}), H = dwBldHoles(D[0], D[1]), st = D[0].fx.find(f => /^stair/.test(f.k)); if(!H.length || !st) return "no opening";
  return H.some(h => _dwaInPoly(st.x, st.y, h.p)) && H.every(h => h.p.every(isFinite));` + END);
await T("the quantities by floor add up to those of the floors", MK + `
  const D = mk({ty:"bank", L:30, W:18, nf:3, nb:1, rf:true}); D.forEach((d, k) => { for(let i = 0; i < 3 + k; i++) d.items.push({id:"i" + i, k:"cam_dome", x:3 + i, y:3, a:0, tag:"C" + k + i, p:{}}); });
  const q = dwBldBoq(D).find(r => /dome/i.test(r.lb)); return q && q.t === 3 + 4 + 5 + 6 + 7 && q.n.join() === "3,4,5,6,7" ? true : JSON.stringify(q);` + END);
await T("a cable to another floor counts the height between them, and once only", MK + `
  const D = mk({ty:"off", L:30, W:18, nf:3, nb:0, rf:false}), a = D[2], g = D[0], rk = (d, x) => { const it = {id:"rk", k:"dc_rack", x, y:3, a:0, tag:"R" + d.bld.lb, p:{}}; d.items.push(it); return it; }; rk(a, 3); rk(g, 9);
  const c = {id:"c1", t:"cat6a", pts:[3, 3, 5, 3], from:"rk", to:"", tag:"CB", vert:3}, L0 = dwCableLen(c, a); c.xf = {d:g.id, it:"rk"}; a.cables.push(c); const L = dwCableLen(c, a), up = dwBldLevels(D)[2];
  if(L.dz < up || L.dz > up + 3.5 || Math.abs(L.run - 4) > 0.8 || !(L.total > L0.total + up)) return JSON.stringify([L0, L, up]);
  const inc = dwBldIncoming(g), n = dwBldBoq(D).filter(r => r.u === "m" && /cat ?6a/i.test(r.lb)).map(r => r.n.join("/")); return inc.length === 1 && n.length === 1 && /^0\\/0\\//.test(n[0]) ? true : JSON.stringify([inc.length, n]);` + END);
await T("sections and elevations hold numbers only, and the section shows the basement and the roof", MK + `
  const D = mk({ty:"hosp", L:42, W:24, nf:3, nb:1, rf:true}); let s = ""; dwBldSecs(D, null).forEach(q => { const S = dwBldSection(D, q); s += JSON.stringify([S.s0, S.s1, S.top, S.bot]); }); ["front", "right", "back", "left"].forEach(k => { const E = dwBldFace(D, k); s += JSON.stringify([E.s0, E.s1, E.top]); });
  const S = dwBldSection(D, dwBldSecs(D, null)[0]); return !/null|NaN/.test(s) && S.bot < -3 && S.top > dwBldLevels(D)[D.length - 1];` + END);
await T("some floors of a building keep the levels they have in it, and a floor left out leaves no opening over it", MK + `
  const D = mk({ty:"off", L:30, W:18, nf:4, nb:1, rf:false}), was = state.drawings; state.drawings = D; try{
    const all = dwBldLevels(D), F = [D[1], D[3]], z = dwBldLevels(F); if(z[0] !== all[1] || z[1] !== all[3]) return JSON.stringify([all, z]);
    if(_dwBUnder(F, z, 1) || _dwBUnder(D, all, 3) !== D[2]) return "the floor under is wrong";
    const S = dwBldSection(F, dwBldSecs(F, null)[0]), shut = all[2]; return S.slabs.some(q => Math.abs(q.z1 - shut) < 0.01) && S.slabs.some(q => Math.abs(q.z1 - all[3]) < 0.01) ? true : JSON.stringify(S.slabs.map(q => q.z1));
  }finally{ state.drawings = was; }` + END);
await T("every sheet of the building is drawn on paper without a broken number", MK + `
  const D = mk({ty:"tel", L:30, W:18, nf:3, nb:1, rf:true}), P = dwBldPages(D, {all:true, ceil:true, sec:true, elev:true, riser:true, boq:true, paper:"A1"}, null), bad = [];
  D[1].items.push({id:"a", k:"cam_dome", x:3, y:3, a:0, tag:"C1", p:{}}); P.forEach(p => { const S = new DwSvg(); dwBldCompose(S, D, p, {paper:"A1", sheet:"1 / 1", names:true}, null); const h = S.end(); if(/NaN|undefined|Infinity/.test(h)) bad.push(p.k); });
  return P.length >= 5 && !bad.length ? true : P.length + " sheets, broken: " + bad.join();` + END);
await T("in DXF a line behind a wall ends at the wall", `
  const P = new DwDxfFree(); P.style({stroke:"#000000"}); P.path([[0, 5, 30, 5]], false); P.style({stroke:"#000000", fill:"#E3D8C3"}); P.path([[10, 0, 20, 0, 20, 10, 10, 10]], true);
  const l = P.E.filter(e => e.k === "l" && e.p.length === 4).map(e => e.p.map(v => Math.round(v)).join()); return l.length === 2 && l[0] === "0,5,10,5" && l[1] === "20,5,30,5" && !P.E.some(e => e.k === "s") ? true : JSON.stringify(l);`);
{
  const bl = src("69-dwg-building.js"), dr = src("27-drawings.js"), ar = src("30-dwg-arch.js"), core = src("01-core.js"), css = src("app.css"), out = src("71-dwg-stack-out.js"), sw = src("sw.js");
  W("a copy of one floor is a drawing of its own, not a second floor of the building", /delete c\.bld; \(c\.cables \|\| \[\]\)\.forEach\(q => \{ delete q\.xf; \}\)/.test(dr));
  W("changes to several floors can be undone together", (bl.match(/_dwBUndo\(r\.was,/g) || []).length >= 3 && /onUndo:async \(\) =>/.test(bl));
  W("another floor opens only after what is unsaved here was saved", /if\(E\.dirty\)\{ if\(!E\.canEdit \|\| !await dwSave\(true\)\) return;/.test(bl));
  W("drawings made before v345 are drawn on the screen as they were", /\(d\.tp \|\| d\.bld\)\)\{\s*let a = Infinity/.test(ar) && /o\.tb > 1\.5 && \(d\.tp \|\| d\.bld\)/.test(ar) && /if\(d\.tp\) \(d\.cols/.test(ar));
  W("the four files load with Drawings, the last of them last, and are kept offline", /"68-dwg-templates\.js","69-dwg-building\.js","70-dwg-stack\.js","71-dwg-stack-out\.js"[,\]]/.test(core) && /last:"_dw(Stack|Net)Ready"/.test(core) && /function _dwStackReady\(/.test(out) && [68, 69, 70, 71].every(n => new RegExp("'\\./min/" + n + "-dwg-").test(sw)));

  head("v345 · SWIPE BETWEEN TABS, AND THE REVIEW");
  W("the screen moves with the finger, and lets go of a stroke the browser took for a scroll", /content\.addEventListener\("touchmove"/.test(core) && /content\.addEventListener\("touchcancel", e => end\(e, true\)/.test(core) && /#content\{touch-action:pan-y pinch-zoom\}/.test(css));
  const g = core.slice(core.indexOf("function _startsOnHorizontalScroller("), core.indexOf("function _swNext("));
  W("a swipe leaves alone signatures, canvases, tables that scroll, the field being typed in and open windows", /CANVAS/.test(g) && /sig-wrap/.test(g) && /no-swipe/.test(g) && /overflowX/.test(g) && /position === "fixed"/.test(g) && /document\.activeElement/.test(g) && /touchAction === "none"/.test(g) && /_sigLastDraw/.test(core.slice(core.indexOf("function setupSwipeNavigation("))));
  W("rows held back during the slide are always given back", /function _swRest\(c\)\{ _swAll\(\);/.test(core) && /\.sw-late>\*:nth-child\(n\+17\)\{display:none!important\}/.test(css) && /if\(content\.querySelector\("\.sw-late"\)\) _swAll\(\);/.test(core));
  W("a box that waits for its value shows no letter-box picture", /\.auto\.empty::before\{content:none!important\}/.test(css));
}
{ const as = src("05-assets.js"), st = src("11-settings.js");
  W("the QR code is drawn in one stroke, on a canvas made for reading, and Share uses it", /q\._oDrawing=\{draw\(\)\{\}\}; q\.makeCode\(text\)/.test(as) && /willReadFrequently:true/.test(as) && /_qrDataURL\(url, \{px:660/.test(st) && !/new QRCode\(qrDiv/.test(st)); }
{ const F = [["09-tasks-requests.js", /requestForm=null; render\(\);/], ["08-clients.js", /clientForm=null; clientEditId=null; render\(\);/], ["06-database.js", /branchForm=null; branchEditId=null; render\(\);/], ["06-database.js", /deptForm = null; deptEditId = null; render\(\);/], ["06-database.js", /userForm=null;userEditId=null; render\(\);/], ["07-instructions.js", /wiTaskEditId = null; render\(\);/], ["10-integrations.js", /waContactForm=null; waContactEditId=null; render\(\);/], ["10-integrations.js", /emailContactForm=null; emailContactEditId=null; render\(\);/]].filter(q => !q[1].test(src(q[0])));
  W("a form that was saved is drawn again empty" + (F.length ? " (not: " + F.map(q => q[0]).join() + ")" : ""), !F.length); }
await T("the day is worked out with one formatter, however many devices ask for it", `
  const D = Intl.DateTimeFormat; let n = 0; try{ Intl.DateTimeFormat = function(...a){ n++; return new D(...a); }; const a = today(); for(let i = 0; i < 500; i++) if(today() !== a && today() !== today()) return "changes"; devWarrantyLeft({warrantyExp:"2027-01-01"}); }finally{ Intl.DateTimeFormat = D; }
  return n <= 1 && /^\\d{4}-\\d\\d-\\d\\d$/.test(today()) && today(new Date("2026-12-24T22:30:00Z")) === "2026-12-25" ? true : n + " formatters, " + today();`);
};
