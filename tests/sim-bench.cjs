/* A walk without a picture, for the checks of the systems in the 3D walk (v363 on):
   two rooms with a door between them, a clock that the check moves, no drawing. */
"use strict";
const OFF = ["dvLight", "dvLampStep", "dsPaint", "dsCardUp", "_dw3Need", "_dw3Bar", "_dsBeep", "dsPnUp", "dsGo", "dvS", "dsSay", "daHaze", "dsTones", "fxGo", "fxTick", "dsLcds", "dcTick", "dcFree"];
// items: source of an array of it(id, k, x, y, a, p); more: fields of the drawing; vars: names for the checks
module.exports = function({vm, ctx, W, items, more, vars}){
  const PRE = `const kS = _dw3, stub = {}; ${JSON.stringify(OFF)}.forEach(k => { stub[k] = globalThis[k]; }); const now0 = Date.now, st0 = globalThis.setTimeout;
  try{ const said = [], J = x => JSON.stringify(x); ${OFF.filter(k => k !== "dvS" && k !== "dsSay").join(" = ")} = () => {}; dvS = () => ({tm:"noon"}); dsSay = (S, t) => { said.push(t); };
  const it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
  const d = _dwDefaults(Object.assign({id:"dc", title:"T", upm:1, scale:-1, sym:6, txt:2.2, walls:[], opens:[], cables:[], rooms:[], cols:[], fx:[], trays:[], zones:[]}, ${more || "{}"}, {items:${items}}));
  const M = dsState(), RS = [["Hall", 0, 0, 8, 9], ["Data", 8, 4, 14, 9]].map(([name, a, b, c, e]) => ({name, x:(a + c) / 2, y:(b + e) / 2, area:(c - a) * (e - b), h:3, top:3, poly:[a, b, c, b, c, e, a, e]}));
  const F = {k:0, d, doors:new Map(), sets:new Map(), parts:[], led:[], glow:new Map(), mv:new Map(), T:[], X:{X:x => x, Y:y => y}, W:dwWfModel(d)}, S = {d, size:20, headless:true, sm:M, walk:{k:0, x:2, y:2, a:0, z:0, raf:1, key:new Set(), R:RS, B:{G:new Map(), poly:[]}}, R:{shadowMap:{}}};
  const mkDoor = (id, nm, x, y, lock, set) => { const D = {id, nm, acs:!!lock, lock:lock || "", set:set && d.items.find(q => q.id === set), x1:[], L:[], a:[x, y - 0.5], b:[x, y + 0.5], seg:[x, y - 0.5, x, y + 0.5], x, y, q:0, to:0, f:{}, rel:"", ht:2.1}; F.doors.set(id, D); if(D.set) F.sets.set(set, D); return D; };
  const DR = mkDoor("o1", "Door Data", 8, 6, "Maglock", d.items.some(q => q.id === "ds1") ? "ds1" : ""), DO = mkDoor("o2", "Front door", 0, 5, "Electric strike", "");
  let clk = now0(); Date.now = () => clk; M.f = F; M.F.set(0, F); _dw3 = S; dsInit(S, F); dsRun(S);
  const pan = id => { M.pn = {id, tab:"", q:""}; }, wait = s => { for(let i = 0; i < s * 4; i++){ clk += 250; _dyEach("tick", y => y.tick(S, 0.25)); dsPwTick(S, 0.25); } }, log = t => M.log.some(l => l.t.includes(t)), st = id => F.R.st[id], card = (id, act, x) => { dvS = () => ({tm:"noon", card:{id}}); dsDo(act, x == null ? "" : x); }, rm = n => F.rm.find(r => r.name === n), al = id => dsPnOf(S, id)().al.map(a => a[0]), tabs = id => { pan(id); const X = dsPnOf(S, id)(); return X.nm && X.led.length > 1 && !!X.scr && Object.keys(X.tabs).includes("Events") && Object.values(X.tabs).every(h => typeof h === "string" && !/undefined|NaN|\\[object/.test(h + X.scr)); }; ${vars || ""} `,
  END = ` } finally { Date.now = now0; ${OFF.map(k => `${k} = stub.${k};`).join(" ")} DS_SY.forEach(y => { y.er = ""; }); _dw3 = kS; }`;
  return async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} ${code} ${END} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
};
