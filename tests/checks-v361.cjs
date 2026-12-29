/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v361 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   What Siwar found on the phone in the walk of v360: a view that shakes and
   changes colour, the direction of the thumb, the devices of a door that were
   hidden in a column, the frame beside the door, the words of its card.
   Every drawing is invented; nothing is drawn here.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v361)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 700));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// The end of a corridor 1.8 m wide: a double door, a column on each side of it, side walls right after them
const PRE = `const J = x => JSON.stringify(x), w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = p => ({id:"ds", k:"acs_door", x:0, y:0, a:0, tag:"DR-1", p:Object.assign({host:"o1", rIn:true, bg:true}, p || {})});
  const mk = cols => _dwDefaults({id:"dq", title:"T", upm:1, scale:-1, sym:6, txt:2.2, walls:[w("w1", [0, -4], [0, 4]), w("w2", [0, -1], [8, -1]), w("w3", [0, 1], [8, 1])], opens:[{id:"o1", w:"w1", at:4, k:"door", st:"double", wd:1.2, ht:2.1, hg:"a", sw:-1}], rooms:[], cols:cols || [], items:[it()], cables:[], fx:[], trays:[], zones:[]});
  const hid = (d, f) => { const A = _dwDsAround(d, [0, 0], 6); return f.parts.filter(p => p.side === "in" || p.side === "out").filter(p => { const x = p.x + Math.cos(p.rot) * 0.04, y = p.y + Math.sin(p.rot) * 0.04; return A.some(P => _dwkIn(x, y, P)); }).map(p => p.k); };
  const apart = f => { const L = f.parts.filter(p => p.side === "in" && p.k !== "acs_lock"); return L.every((a, i) => L.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 0.09)); }; `;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} ${code} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v361 · THE DEVICES OF A DOOR ARE IN SIGHT");
await T("in a narrow corridor with columns by the door no device is inside a wall or a column", `const c = (x, y) => ({id:"c" + x + y, x, y, w:0.3, dp:0.3}); return [[], [c(0.2, 0.8), c(0.2, -0.8)], [c(0.1, 0.85)]].every(L => { const d = mk(L), f = dwDoorSetFit(d.items[0], d); return f.parts.filter(p => p.side === "in").length === 4 && !hid(d, f).length && apart(f); }) || J((d => { const f = dwDoorSetFit(d.items[0], d); return [hid(d, f), f.parts]; })(mk([c(0.2, 0.8), c(0.2, -0.8)])));`);
await T("where the wall is free they stay beside the lock as before, reader, button and break glass", `const d = mk(); d.walls = d.walls.slice(0, 1); const f = dwDoorSetFit(d.items[0], d), L = f.parts.filter(p => p.side === "in" && p.k !== "acs_lock").map(p => Math.abs(p.y) - 0.6); return L.length === 3 && [0.15, 0.3, 0.45].every((v, i) => Math.abs(L[i] - v) < 0.01) || J(L);`);
await T("the frame of a selected door has the size of its opening", `const d = mk(), b = dwDoorSetFit(d.items[0], d).box; return b.length === 4 && Math.abs(Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - 1.2) < 0.01 || J(b);`);

head("v361 · A STEADY WALK");
await T("pressed into a corner or along a wall one never moves back", `const d = mk([{id:"c", x:0.2, y:0.8, w:0.3, dp:0.3}]), B = dwWkSolid(d, {X:x => x, Y:y => y, u:1}); let back = 0, far = 0; for(let a = 0; a < 6.28; a += 0.13){ let x = 3, y = 0, lx = 0, ly = 0; for(let i = 0; i < 500; i++){ const v = 1.4 * (i % 3 ? 0.008 : 0.021), m = dwWkMove(B, x, y, Math.cos(a) * v, Math.sin(a) * v), p = m[0] - x, q = m[1] - y; if(p * lx + q * ly < -1e-7) back++; lx = p; ly = q; x = m[0]; y = m[1]; } far = Math.max(far, Math.abs(x - 3)); } return back === 0 && far > 2 || J([back, far]);`);
await T("the light of a room comes from its own lamps, and a door's floor takes the light beside it", `const r = (x, k) => ({P:[x, 0, x + 4, 0, x + 4, 4, x, 4], z:1, L:[{x:x + 2, y:2, z:1.8, k}]}), B = dvLampPic([r(0, 1), r(4.2, 0)]), at = (x, y) => { const k = (Math.floor((y - B.y0) / B.c) * B.w + Math.floor((x - B.x0) / B.c)) * 4; return [...B.D.slice(k, k + 4)]; }, a = at(2, 2), b = at(3.5, 2), c = at(6, 2), e = at(4.1, 2); return a[3] > b[3] && b[3] > 0 && c[3] === 0 && b[0] < -0.5 && a[2] > 0.5 && B.w <= 520 && at(-0.1, 2)[3] > 0 || J([a, b, c, e]);`);
await T("a phone that keeps the pace keeps the fine shade, one that does not lets it go once", `const a = {}, b = {}; for(let i = 0; i < 80; i++){ dvPace(a, i % 9 ? 16.7 : 33); dvPace(b, 45); } const c = {}; dvPace(c, 900); return !a.off && b.off === true && !c.off || J([a, b, c]);`);
await T("the shadow covers a whole floor and stands still, and follows only on a very large one", `const B = (x, y) => ({seg:[[0, 0, x, 0], [x, 0, x, y]]}), S = {walk:{B:B(36, 18), x:3, y:3}}, a = J(dvSunWay(S)); S.walk.x = 30; const b = J(dvSunWay(S)); S.walk = {B:B(150, 90), x:30, y:3}; const c = dvSunWay(S); return a === b && JSON.parse(a).fix && !c.fix && c.x === 30 || J([a, b, c]);`);
{
  const a = src("93-dwg-view3.js"), w = src("92-dwg-walk.js"), r = src("72-dwg-real.js");
  W("the view goes where the thumb goes, with one finger and with two, as with the round stick", /W\.a -= \(c\[0\] - p\[0\]\)/.test(w) && /W\.p - \(c\[1\] - p\[1\]\)/.test(w) && /W\.a -= \(m\[0\] - g\.m\[0\]\) \* k/.test(a) && /W\.jx > 0\.15|Math\.abs\(W\.jx\) > 0\.15 \? W\.jx \* 1\.3/.test(a));
  W("no light follows the walker any more", !/new T\.PointLight/.test(a) && /uniform highp sampler2D dvLt/.test(a));
  W("while one walks every picture is drawn once, in one sharpness", /S\.walk && S\.walk\.raf\)\) return;/.test(r) && /const mv = !S\.walk && /.test(r));
}

head("v361 · THE CARD OF A DOOR SAYS WHY");
await T("each state of a door names its reason and what ends it", `const S = {sm:{f:{R:{st:{}}}}}, D = x => Object.assign({lock:"Maglock", set:{id:"a"}, x1:[], f:{}, rel:"", to:0}, x || {}), y = (x, r) => r.test(dsWhy(S, D(x))[0]); const q = [y({}, /locked. A good card/), y({rel:"glass"}, /not locked: the break glass is pressed.*reset/), y({rel:"fire"}, /fire alarm/), y({rel:"ctrl"}, /controller/), y({unl:Date.now() + 4500}, /5 more seconds/), y({to:1, hold:true}, /Let it close/), y({lock:""}, /no electric lock/), y({f:{wire:1}}, /cable of the lock is cut/)]; S.sm.f.R.st["I:a"] = "off"; q.push(y({}, /has no power/), y({lock:"Electric strike"}, /stays shut/)); return q.every(Boolean) || J(q);`);
};
