/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v360 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The systems at work inside the 3D walk: doors and cards (96), power, UPS, STS,
   switches and panels (97). Every drawing is invented; nothing is drawn here.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v360)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 700));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// A walk without a picture: the drawing, its power model and two controlled doors
const PRE = `const kS = _dw3, off = ["dvLight", "dvLampStep", "dsPaint", "dsCardUp", "_dw3Need", "_dw3Bar", "_dsBeep", "dsPnUp", "dsGo", "dvS", "dsSay"], stub = {}; off.forEach(k => { stub[k] = globalThis[k]; });
  try{ const said = [], J = x => JSON.stringify(x); dvLight = dvLampStep = dsPaint = dsCardUp = _dw3Need = _dw3Bar = _dsBeep = dsPnUp = dsGo = () => {}; dvS = () => ({}); dsSay = (S, t) => { said.push(t); };
  const it = (id, k, p, x, y) => ({id, k, x:x || 1, y:y || 1, a:0, tag:id.toUpperCase(), p:p || {}});
  const d = _dwDefaults({id:"dq", title:"T", upm:1, scale:-1, sym:6, txt:2.2, walls:[], opens:[], cables:[], rooms:[], cols:[], fx:[], trays:[], zones:[], items:[it("db", "pw_db"), it("up", "dc_ups", {fed:"db"}), it("st", "dc_sts", {fed:"db", fed2:"up"}), it("pd", "dc_pdu", {fed:"st"}), it("ctl", "acs_ctrl", {db:"db"}), it("ds1", "acs_door", {rIn:true}), it("ds2", "acs_door", {lockType:"Electric strike"}), it("cam", "cam_dome"), it("ep", "dc_epo"),
    it("rk", "dc_rack", {u:42, db:"pd", eq:[{id:"s", t:"switch", u:40, h:1, ports:24, poe:370}]})]}); d.plinks = [{id:"l", a:"D:cam", b:"E:rk:s:3"}];
  const M = dsState(), F = {k:0, d, doors:new Map(), sets:new Map(), parts:[], led:[], glow:new Map(), mv:new Map(), T:[], X:{X:x => x, Y:y => y}, W:dwWfModel(d)}, S = {d, sm:M, walk:{k:0, x:0, y:0, raf:1}, R:{shadowMap:{}}};
  [["ds1", "Maglock"], ["ds2", "Electric strike"]].forEach(([id, lock], i) => { const D = {id:"o" + i, nm:id, acs:true, lock, set:d.items.find(x => x.id === id), x1:[], L:[], x:1, y:1, q:0, to:0, f:{}, rel:""}; F.doors.set(D.id, D); F.sets.set(id, D); });
  M.f = F; _dw3 = S; dsInit(S, F); dsRun(S); const D1 = F.sets.get("ds1"), D2 = F.sets.get("ds2"), N = F.W.N, st = id => F.R.st[id], pan = id => { M.pn = {id, tab:"", q:""}; }, U = () => dsU(S, N["I:up"]), X = () => dsX(S, N["I:st"]), wait = s => { const n = Date.now; const t = n(); Date.now = () => t + s * 1000; try{ for(let i = 0; i < s * 4; i++) dsPwTick(S, 0.25); } finally { Date.now = n; } }; `,
  END = ` } finally { off.forEach(k => { globalThis[k] = stub[k]; }); dvLight = stub.dvLight; dvLampStep = stub.dvLampStep; dsPaint = stub.dsPaint; dsCardUp = stub.dsCardUp; _dw3Need = stub._dw3Need; _dw3Bar = stub._dw3Bar; _dsBeep = stub._dsBeep; dsPnUp = stub.dsPnUp; dsGo = stub.dsGo; dvS = stub.dvS; dsSay = stub.dsSay; _dw3 = kS; }`;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} ${code} ${END} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v360 · DOORS AND CARDS");
await T("a good card frees the lock, every other card does not", `const no = ["unk", "exp", "time"].map(k => dsCard(S, D1, k) === false && dsLocked(S, D1)); const ok = dsCard(S, D1, "ok"); return no.every(Boolean) && ok && !dsLocked(S, D1) && dsLocked(S, D2) || J([no, ok, said]);`);
await T("in a lockdown no card works but the exit button does", `pan("I:ctl"); dsPn("down", ""); const a = dsCard(S, D1, "ok"), b = dsCard(S, D1, "rex"); return a === false && b === true || J(said);`);
await T("with anti-passback a card goes in once until it has gone out", `pan("I:ctl"); dsPn("set", "apb:1"); const a = dsCard(S, D1, "ok"), b = dsCard(S, D1, "ok"), c = dsCard(S, D1, "out"), e = dsCard(S, D1, "ok"); return a && !b && c && e && D1.two || J([a, b, c, e]);`);
await T("the controller goes on its battery, and without it a magnetic lock lets go and a strike stays shut", `pan("I:ctl"); dsPn("mains", ""); const a = st("I:ctl") === "batt" && dsLocked(S, D1); dsPn("f", "bat"); const b = !dsLocked(S, D1) && dsLocked(S, D2), c = dsCard(S, D2, "ok") === false; dsPn("mains", ""); return a && b && c && dsLocked(S, D1) || J([a, b, c, F.R.st]);`);
await T("the fire input lets magnetic locks go and they lock again after it", `pan("I:ctl"); dsPn("fire", ""); const a = !dsLocked(S, D1) && dsLocked(S, D2); dsPn("fire", ""); return a && dsLocked(S, D1);`);
await T("a forced door stays in alarm until it is closed and reset", `D1.L = [{}]; pan("I:ctl"); dsForce(S, D1); const a = D1.forced && dsAcAl(S, "ctl").length === 1; dsPn("rst", ""); const b = D1.forced; D1.to = D1.q = 0; dsPn("rst", ""); return a && b && !D1.forced;`);

head("v360 · POWER");
await T("a UPS carries its load when its supply is cut, runs down, and stops when it is empty", `pan("I:up"); dsPn("mains", ""); const a = U().out; wait(20); const c = U().chg; dsPn("low", ""); wait(40); const b = U().out, e = U().chg; dsPn("mains", ""); wait(2); return a === "batt" && c < 100 && b === "" && e === 0 && U().out === "norm" || J([a, c, b, e, U().out]);`);
await T("the maintenance bypass is reached in its order only, and the load is never cut on the way", `pan("I:up"); const o = [], go = (a, x) => { dsPn(a, x); o.push(U().out); }; go("brk", "mbb"); const no1 = !U().mbb; go("brk", "uob"); const no2 = U().uob; go("byp", ""); go("brk", "mbb"); go("brk", "uob"); go("inv", ""); go("brk", "bb"); go("brk", "uib"); const there = U().out === "mbb" && !U().uib; go("brk", "uib"); go("brk", "bb"); go("brk", "uob"); go("brk", "mbb"); go("inv", ""); return no1 && no2 && there && o.every(Boolean) && U().out === "norm" || J([no1, no2, there, o]);`);
await T("an inverter fault goes to the bypass, and to nothing when the bypass is out too", `pan("I:up"); dsPn("f", "inv"); const a = U().out; dsPn("f", "byp"); const b = U().out; return a === "fbyp" && b === "" || J([a, b]);`);
await T("a battery test needs more than half a charge and ends by itself", `pan("I:up"); U().chg = 40; dsPn("utest", "test"); const a = !U().test; U().chg = 100; dsPn("utest", "test"); const b = U().out === "batt"; wait(9); return a && b && U().out === "norm" && /passed/.test(U().last) || J([a, b, U()]);`);
await T("an STS leaves a lost source at once and goes back after its delay", `pan("I:st"); dsPn("xsrc", "0"); const a = X().cur === 1 && st("I:st") === "ok"; dsPn("xsrc", "0"); const b = X().cur === 1; wait(11); return a && b && X().cur === 0 || J([a, b, X(), st("I:st")]);`);
await T("an STS does not transfer by hand out of phase, nor at all with an overcurrent", `pan("I:st"); dsPn("xf", "sync"); dsPn("xfer", ""); const a = X().cur === 0; dsPn("xf", "sync"); dsPn("xf", "oc"); dsPn("xsrc", "0"); return a && X().cur === 0 && st("I:st") === "off" || J([a, X(), F.R.st]);`);
await T("five transfers in five minutes switch the automatic return off", `pan("I:st"); for(let i = 0; i < 5; i++) dsPn("xfer", ""); return X().re === false && X().hist.length === 5 || J(X());`);
await T("after a power cut a switch starts first and its camera comes back after it", `dsCity(S); const a = _dsDead(st("Q:rk:s")) || st("Q:rk:s") === "batt"; U().chg = 0; M.dead = true; dsRun(S); const b = st("I:cam"); dsCity(S); const c = st("Q:rk:s"), e = st("I:cam"); wait(9); return a && b === "off" && c === "boot" && e === "off" && st("I:cam") === "ok" || J([a, b, c, e, st("I:cam")]);`);
await T("a shut port takes the PoE of its camera, and the open one gives it back", `pan("Q:rk:s"); dsPn("port", "3"); const a = st("I:cam"); dsPn("port", "3"); return a === "off" && st("I:cam") === "ok" || J([a, st("I:cam"), [...F.use.keys()]]);`);
await T("a branch breaker of a PDU takes only what hangs on it", `pan("I:pd"); const k = F.el.by.get("pd").cc[0]; dsPn("cb", k.key); const a = st("Q:rk:s"), b = st("I:pd"); dsPn("cb", k.key); return a === "off" && b === "ok" && st("Q:rk:s") !== "off" && k.c.loads[0].id === "rk" || J([a, b, k.nm]);`);
await T("each panel gives its lights, screen and tabs", `return ["I:up", "I:st", "I:pd", "I:ctl", "Q:rk:s"].every(id => { M.pn = {id, tab:"", q:""}; const X = dsPnOf(S, id)(); return X.nm && X.led.length > 1 && X.scr && Object.keys(X.tabs).includes("Events") && Object.values(X.tabs).every(h => typeof h === "string" && !/undefined|NaN|\\[object/.test(h + X.scr)); }); `);
await T("the drawing is not touched by any of it", `const a = J(d); pan("I:up"); dsPn("mains", ""); dsPn("f", "inv"); dsCity(S); pan("I:ctl"); dsPn("down", ""); dsCard(S, D1, "ok"); return J(d) === a;`);

head("v360 · HOW IT IS BUILT");
{
  const a = src("96-dwg-sim.js"), b = src("97-dwg-sim-panel.js"), core = src("01-core.js");
  W("the two new files load with the drawing editor, last, and are on the phone for a day without a signal", /"96-dwg-sim\.js",\s*"97-dwg-sim-panel\.js"/.test(core) && ["96-dwg-sim", "97-dwg-sim-panel"].every(f => src("sw.js").includes(`./min/${f}.js`)));
  const L = (/"96-dwg-sim\.js"[^\]]*\]/.exec(core) || [""])[0].match(/[\w-]+\.js/g) || [], z = src(L[L.length - 1] || "");
  W("the mark by which the part is known to be whole is the last function of its last file", L.length > 1 && /function _dwNetReady\(\)\{ return true; \}\s*$/.test(z) && L.slice(0, -1).every(f => !/function _dwNetReady/.test(src(f))), L.join());
  W("nothing of the simulation is written to the drawing or to the database", !/fbSave|dwEdBegin|dwEdChanged|localStorage|state\.drawings/.test(a + b));
  W("the screen says that it is a simulation", /not connected to real systems/.test(a));
}
};
