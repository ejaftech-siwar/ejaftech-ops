/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v362 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   Cameras, recorder, screens, PTZ, number plates and the barrier at work in the
   3D walk (98). Every drawing is invented; nothing is drawn here.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v362)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 700));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// A walk without a picture: one recorder with a fixed, a PTZ and a plate camera, two screens and a barrier
const PRE = `const kS = _dw3, off = ["dvLight", "dvLampStep", "dsPaint", "dsCardUp", "_dw3Need", "_dw3Bar", "_dsBeep", "dsPnUp", "dsGo", "dvS", "dsSay", "dcPump", "dcGo", "dcFace"], stub = {}; off.forEach(k => { stub[k] = globalThis[k]; }); const now0 = Date.now;
  try{ const said = [], J = x => JSON.stringify(x); dvLight = dvLampStep = dsPaint = dsCardUp = _dw3Need = _dw3Bar = _dsBeep = dsPnUp = dsGo = dcPump = dcGo = dcFace = () => {}; dvS = () => ({tm:"noon"}); dsSay = (S, t) => { said.push(t); };
  const it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
  const d = _dwDefaults({id:"dc", title:"T", upm:1, scale:-1, sym:6, txt:2.2, walls:[], opens:[], cables:[], rooms:[], cols:[], fx:[], trays:[], zones:[], items:[it("c1", "cam_dome", 0, 0, 0, {fov:90, hpx:2560, h:3}), it("pt", "cam_ptz", 0, 10, 0, {h:4}), it("lp", "cam_anpr", 24, 0.4, 180, {h:1.5}), it("nv", "nvr", 1, 1, 0, {chn:16}), it("m1", "mon", 2, 2, 0, {}), it("m2", "mon", 3, 2, 0, {mch:"2-3"}), it("ba", "acs_barrier", 20, 0, 0)]});
  const M = dsState(), F = {k:0, d, doors:new Map(), sets:new Map(), parts:[], led:[], glow:new Map(), mv:new Map(), T:[], X:{X:x => x, Y:y => y}, W:dwWfModel(d)}, S = {d, size:20, sm:M, walk:{k:0, x:-30, y:0, a:0, z:0, raf:1}, R:{shadowMap:{}}};
  let clk = now0(); Date.now = () => clk; M.f = F; _dw3 = S; dsInit(S, F); dsRun(S); const G = F.cc, cc = dcS(S), C1 = G.cams.find(c => c.id === "c1"), PT = G.cams.find(c => c.id === "pt"), LP = G.cams.find(c => c.id === "lp"), R = G.nvr[0], BA = d.items.find(q => q.id === "ba"), B = () => dcBar(S, BA), pan = id => { M.pn = {id, tab:"", q:""}; }, wait = (s, mv) => { for(let i = 0; i < s * 5; i++){ clk += 200; if(mv) S.walk.x += 0.1 * (i % 2 ? 1 : -1); dcTick(S, 0.2); dcMove(S, 0.2); } }, log = t => M.log.some(l => l.t.includes(t)); `,
  END = ` } finally { Date.now = now0; ${"off.forEach(k => { globalThis[k] = stub[k]; });"} dvLight = stub.dvLight; dvLampStep = stub.dvLampStep; dsPaint = stub.dsPaint; dsCardUp = stub.dsCardUp; _dw3Need = stub._dw3Need; _dw3Bar = stub._dw3Bar; _dsBeep = stub._dsBeep; dsPnUp = stub.dsPnUp; dsGo = stub.dsGo; dvS = stub.dvS; dsSay = stub.dsSay; dcPump = stub.dcPump; dcGo = stub.dcGo; dcFace = stub.dcFace; _dw3 = kS; }`;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} ${code} ${END} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v362 · RECORDER AND SCREENS");
await T("the recorder takes its cameras by channel, and a screen shows the ones it is given", `const V = id => G.mon.find(v => v.id === id).L.map(c => c.ch).join(); return R.L.map(c => c.ch).join() === "1,2,3" && V("m1") === "1,2,3" && V("m2") === "2,3" && dcPick("1-2, pt", R.L).length === 3 || J([R.L.map(c => [c.nm, c.ch]), V("m1"), V("m2")]);`);
await T("continuous recording runs on, and turns red with a motion and five seconds after it", `S.walk.x = 5; wait(3); const a = C1.seg.map(s => s[2]).join(); wait(2, 1); const b = dcRecNow(S, C1); wait(7); const c = dcRecNow(S, C1); return a === "c" && b === "m" && c === "c" && C1.seg.map(s => s[2]).join() === "c,m,c" || J([a, b, c, C1.seg]);`);
await T("on motion only the motion is kept, with five seconds before it", `S.walk.x = 5; pan(R.id); M.pn.q = "c1"; dsPn("rm", "motion"); wait(8); const a = C1.seg.length; const t = clk; wait(1, 1); wait(8); const s = C1.seg.find(q => q[2] === "m"); return a === 0 && s && t - s[0] > 4000 && s[1] - t > 5000 && !dcRecNow(S, C1) || J([a, C1.seg, t]);`);
await T("somebody out of its angle or too small in its picture is no motion", `S.walk.x = -6; wait(2, 1); const a = C1.mot; S.walk.x = 60; wait(2, 1); const b = C1.mot; S.walk.x = 6; wait(1, 1); return !a && !b && C1.mot > 0 || J([a, b, C1.mot]);`);
await T("a disk with an error leaves the recording to the other one, and without any disk nothing is recorded", `wait(1); pan(R.id); const n = R.hd.length; dsPn("hd", "0"); const a = dcRecNow(S, C1); for(let i = 1; i < n; i++) dsPn("hd", String(i)); const b = dcRecNow(S, C1); return n >= 2 && a === "c" && b === "" && dcNvAl(S, R).some(x => /No disk works/.test(x[0])) || J([n, a, b]);`);
await T("full disks overwrite the oldest, or stop when that is switched off", `pan(R.id); dsPn("full", ""); const a = dcRecNow(S, C1); dsPn("over", ""); const b = dcRecNow(S, C1); return a === "c" && b === "" || J([a, b]);`);
await T("erasing the disks asks twice", `wait(3); pan(R.id); dsPn("fmt", ""); const a = C1.seg.length; dsPn("fmt", ""); return a > 0 && C1.seg.length === 0;`);
await T("a recorder that lost its power records nothing, starts again and goes on", `wait(1); M.cut.add(R.id); dsRun(S); wait(1); const a = dcRecNow(S, C1); M.cut.delete(R.id); dsRun(S); wait(2); const b = dcRecNow(S, C1); wait(9); return a === "" && b === "" && dcRecNow(S, C1) === "c" || J([a, b, dcRecNow(S, C1), F.R.st]);`);
await T("a covered lens raises a tamper alarm after three seconds and fills the screen", `wait(1); pan("I:c1"); dsPn("cf", "cov"); wait(1); const a = C1.tam; wait(4); const V = G.mon[0], b = C1.tam && V.ev && V.ev.C === C1; dsPn("cf", "cov"); wait(1); return !a && b && !C1.tam && log("tamper alarm") || J([a, b, C1.tam]);`);
await T("a camera with its cable out is a video loss, and comes back after its start", `wait(1); pan("I:c1"); dsPn("cf", "cab"); wait(1); const a = dcSee(S, C1), l = dcNvAl(S, R).some(x => /C1: video loss/.test(x[0])); dsPn("cf", "cab"); wait(1); const b = dcSee(S, C1); wait(6); return !a && l && !b && dcSee(S, C1) || J([a, l, b]);`);
await T("the past is found again: where one stood and which camera was turned", `S.walk.x = 5; wait(1); const t = clk; S.walk.x = 9; PT.pan = 30; wait(2); const p = dcPast(S, t), q = dcPast(S, clk); return p.w[0] === 5 && !p.pz.pt && q.w[0] === 9 && q.pz.pt[0] === 30 || J([p, q]);`);

head("v362 · PTZ");
await T("a PTZ goes to a preset by the short way and keeps its limits", `pan("I:pt"); PT.pan = 300; dsPn("goto", "1"); wait(0.4); const a = PT.pan > 320; wait(6); cc.hold = {C:PT, k:"i"}; wait(9); cc.hold = null; return a && Math.abs(_dcTd(PT.pan, 0)) < 0.1 && PT.zoom === 25 || J([a, PT.pan, PT.zoom]);`);
await T("a patrol needs two presets, and the hand stops it", `pan("I:pt"); dsPn("pat", ""); const a = PT.pat; PT.pan = 90; dsPn("pset", ""); dsPn("pat", ""); const b = PT.pat; const s = new Set(); for(let i = 0; i < 60; i++){ wait(0.4); s.add(Math.round(PT.pan)); } dcHold("l"); return !a && b && s.has(0) && s.has(90) && !PT.pat || J([a, b, [...s]]);`);
await T("it follows a person, and does not move with a stuck drive", `pan("I:pt"); S.walk.x = 10; S.walk.y = 20; dsPn("trk", ""); wait(3); const a = Math.abs(PT.pan - 45) < 3; dsPn("cf", "mot"); S.walk.y = 0; const p = PT.pan; wait(3); return a && PT.pan === p || J([a, PT.pan, p]);`);

head("v362 · NUMBER PLATES AND THE BARRIER");
const CAR = `const run = pl => { dcCarNew(S, BA, pl, {bare:true}); let hi = 0, n = 0; while(cc.car && n++ < 300){ wait(0.2); hi = Math.max(hi, B().q); } wait(8); return [hi, B().q, LP.reads[0] && LP.reads[0].k, LP.reads[0] && LP.reads[0].px]; }; `;
await T("a car on the allow list goes in and the arm closes behind it", CAR + `const a = run("21 A 48213"); return a[0] === 1 && a[1] === 0 && a[2] === "ok" && a[3] >= 130 || J([a, LP.reads, M.log.map(l => l.t)]);`);
await T("one wrong character is forgiven, unless every one must match", CAR + `const a = run("21 A 48218"); pan("I:lp"); dsPn("strict", ""); const b = run("21 A 48218"); return a[0] === 1 && b[0] === 0 && b[2] === "unk" || J([a, b]);`);
await T("an unknown car and one on the block list stay out", CAR + `const a = run("23 K 66120"), b = run("21 C 90466"); return a[0] === 0 && a[2] === "unk" && b[0] === 0 && b[2] === "blk" || J([a, b]);`);
await T("a dirty plate, a covered lens and a dark lane without infrared are not read, and say why", CAR + `const t = k => { LP.f = {[k]:true}; run("21 A 48213"); return LP.reads[0].txt ? "" : LP.reads[0].why; }, a = t("dirt"), b = t("cov"); dvS = () => ({tm:"night"}); const c = t("ir"); return /dirty/.test(a) && /does not see/.test(b) && /infrared/.test(c) || J([a, b, c]);`);
await T("the arm never closes on a car, and opens again when one comes under it", `dcCarNew(S, BA, "21 A 48213", {bare:true, park:true}); wait(14); const a = dcOcc(S, BA), b = dsBoom(S, BA, false, "test"); const c = B().q; cc.car = null; dsBoom(S, BA, false, "test"); wait(0.6); const e = B().q; cc.car = {it:BA, lx:0, br:true, v:0, st:"x", wx:20, wy:0, wa:0, pl:"X", t:0}; dcBarStep(S, BA, 0.1); return a && b === false && c === 1 && e < 1 && B().to === 1 || J([a, b, c, e, B()]);`);
await T("without power the barrier answers only to its crank, and a broken loop keeps it open", `pan("I:ba"); M.cut.add("I:ba"); dsRun(S); const a = dsBoom(S, BA, true, "x"); dsPn("crank", ""); wait(3); const b = B().q; M.cut.delete("I:ba"); dsRun(S); dsPn("bf", "loop"); const c = dsBoom(S, BA, false, "x"); return a === false && b === 1 && c === false || J([a, b, c]);`);

head("v362 · HOW IT IS BUILT");
await T("each panel gives its lights, its screen and its tabs", `wait(2); return ["I:c1", "I:pt", "I:lp", R.id, "I:m1", "I:ba"].every(id => { pan(id); const X = dsPnOf(S, id)(); return X.nm && X.led.length > 1 && X.scr && Object.keys(X.tabs).includes("Events") && Object.values(X.tabs).every(h => typeof h === "string" && !/undefined|NaN|\\[object/.test(h + X.scr)); });`);
await T("the drawing is not touched by any of it", CAR + `const a = J(d); run("21 A 48213"); pan("I:pt"); dsPn("pset", ""); dsPn("trk", ""); pan(R.id); dsPn("rma", "motion"); wait(3, 1); return J(d) === a;`);
{
  const c = src("98-dwg-sim-cctv.js"), core = src("01-core.js");
  W("the new file loads right after the panels, and is on the phone for a day without a signal", /"97-dwg-sim-panel\.js",\s*"98-dwg-sim-cctv\.js"/.test(core) && src("sw.js").includes("./min/98-dwg-sim-cctv.js") && exists("min/98-dwg-sim-cctv.js"));
  W("a picture is fetched from the graphics chip without holding up the walk", /fenceSync/.test(c) && /clientWaitSync\(cc\.sync, 0, 0\)/.test(c));
  W("what the cameras took from the graphics chip is given back", ["rt.dispose", "deleteSync", "deleteBuffer", "tx.dispose"].every(k => c.includes(k)));
  W("nothing of the cameras is written to the drawing or to the database", !/fbSave|dwEdBegin|dwEdChanged|localStorage|state\.drawings/.test(c));
}
};
