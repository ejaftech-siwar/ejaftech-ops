/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v368 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The person who walks (115): its clothes, its bones, its steps. Seeing that
   person in the walk (116): the four views, what is kept and where.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v368)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 700));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const T = (title, code) => { let r; try{ r = vm.runInContext(`(function(){ const J = x => JSON.stringify(x); ${code} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
const me = src("115-dwg-me.js"), mw = src("116-dwg-me-walk.js");

head("v368 · THE PERSON WHO WALKS");
W("no picture of anyone is in the files: the figure is worked out from shapes", me && mw && !/data:image|\.jpe?g|\.png|new Image|<img|TextureLoader|fetch\(/i.test(me + mw));
W("how one looks is kept on the phone only: nothing goes into the drawing or to the server", mw && /localStorage/.test(mw) && !/fbSave|fbSet|_dwE\b|dwSave|firebase|\.dirty|XMLHttp|sendBeacon/.test(me + mw));
T("a vest is chosen from at least ten colours, and every piece has its own", `return ME_COL.vest.length >= 10 && ["top", "pants", "shoe", "hat"].every(k => ME_COL[k].length >= 4) && Object.values(ME_COL).every(L => new Set(L.map(e => e[0])).size === L.length && L.every(e => /^#[0-9A-F]{6}$/i.test(e[1])));`);
T("what is kept is read with care: unknown words and wrong numbers give the usual look", `const a = meCfg({vest:"armour", vestC:5, h:9, skin:null, nm:"x".repeat(90), logo:0, evil:"<b>"}), b = meCfg(null), c = meCfg({h:"1.62", vest:"safe", vestC:"orange", logo:false}); return a.vest === ME_DEF.vest && a.vestC === ME_DEF.vestC && a.h === 2 && a.nm.length === 40 && !("evil" in a) && J(b) === J(ME_DEF) && c.h === 1.62 && c.vest === "safe" && c.vestC === "orange" && c.logo === false || J([a, c]);`);
T("every kind of clothes gives a whole body: numbers in order, two known bones for each point", `const bad = []; ["vest", "top", "pants"].forEach(k => ME_KIND[k].forEach(([id]) => { const L = _meBody(meCfg({[k]:id, nm:"Test"})); L.forEach(e => { const P = e.g.P; for(let i = 0; i < P.length; i += 3){ if(!(Math.abs(P[i]) < 0.32 && Math.abs(P[i + 1]) < 0.36 && P[i + 2] > -0.01 && P[i + 2] < 1.64)) return bad.push([id, e.m, P[i], P[i + 1], P[i + 2]]); const w = e.w(P[i], P[i + 1], P[i + 2]); if(!(ME_BN[w[0]] && ME_BN[w[1]] && w[2] >= -1e-9 && w[2] <= 1 + 1e-9)) return bad.push([id, e.m, w]); } if(e.g.I.some(i => !(i * 3 < P.length)) || e.g.N.some(n => !isFinite(n))) bad.push([id, e.m, "faces"]); }); })); return !bad.length || J(bad.slice(0, 5));`);
T("the logo is on the chest and on the back, and goes when it is not wanted", `const n = q => _meBody(meCfg(Object.assign({nm:"Test"}, q))).filter(e => e.m === "logo").length, m = q => _meBody(meCfg(q)).filter(e => e.m === "name").length; return n({}) === 2 && n({vest:"safe"}) === 2 && n({vest:"none"}) === 1 && n({logo:false}) === 0 && m({nm:"Test"}) === 1 && m({nm:""}) === 0 && m({nm:"Test", bdg:false}) === 0;`);
T("the head is whole for every beard and hair, both sides alike", `const lin = () => [0.5, 0.4, 0.3], bad = []; ["full", "short", "mous"].forEach(b => { const g = _meBeardGeo(meCfg({beard:b}), lin); if(!g.I.length || g.P.some(v => !isFinite(v))) bad.push(b); }); ["quiff", "short"].forEach(b => { const g = _meHairGeo(meCfg({hair:b}), lin); if(!g.I.length || g.P.some(v => !isFinite(v))) bad.push(b); }); for(let i = 0; i < 40; i++){ const u = i / 40 * 6.28, d = [Math.cos(u) * 0.8, Math.sin(u) * 0.8, 0.6 * Math.sin(i)], a = _meSkull(...d), b = _meSkull(d[0], -d[1], d[2]); if(Math.abs(a[0] - b[0]) + Math.abs(a[1] + b[1]) + Math.abs(a[2] - b[2]) > 1e-9) bad.push(i); } return !bad.length || J(bad);`);

head("v368 · ITS STEPS");
T("a stride closes on itself, the legs take turns, a knee never bends the wrong way", `const bad = []; [0, 0.5, 1].forEach(r => { const a = _meGait(0, r), b = _meGait(1, r); ME_BN.forEach(n => a[n[0]].forEach((v, i) => { if(Math.abs(v - b[n[0]][i]) > 1e-6) bad.push(["loop", n[0]]); })); for(let i = 0; i < 50; i++){ const p = _meGait(i / 50, r), q = _meGait(i / 50 + 0.5, r); if(p.shinL[1] < -0.02 || p.shinR[1] < -0.02) bad.push(["knee", i, r]); if(p.foreL[1] > 0.02 || p.foreR[1] > 0.02) bad.push(["elbow", i, r]); if(Math.abs(p.legL[1] - q.legR[1]) > 1e-6) bad.push(["turn", i]); } }); return !bad.length || J(bad.slice(0, 6));`);
T("the arm swings against the leg of its own side", `const p = _meGait(0.02, 0); return p.legL[1] < -0.3 && p.armL[1] > 0.2 && p.armR[1] < -0.2 && p.legR[1] > 0.1 || J(p);`);

head("v368 · SEEING ONESELF");
T("there are the four ways of seeing, the eyes as before is the first", `return Object.keys(MW_VW).join() === "eyes,full,waist,front" && mwLoad().vw === "eyes" && MW_VW.waist[1] < MW_VW.front[1] && MW_VW.front[1] < MW_VW.full[1];`);
T("the name is that of the signed-in account until another is written, and may be left empty", `const p = state.profile, g = localStorage.getItem; try{ state.profile = {name:"Test Person"}; const a = mwLoad().c.nm; localStorage.getItem = () => J({c:{nm:""}, vw:"full"}); const b = mwLoad(); localStorage.getItem = () => "{broken"; const c = mwLoad(); return a === "Test Person" && b.c.nm === "" && b.vw === "full" && c.vw === "eyes"; } finally { state.profile = p; localStorage.getItem = g; }`);
W("the figure is on a layer of its own: the walker's own eyes do not see it, the cameras of the drawing do", /S\.cam\.layers\.disable\(MW_L\)/.test(mw) && /cc\.lens\.layers\.enable\(MW_L\)/.test(mw));
W("it does not throw a moving shadow into the shadow picture, which is drawn once", /castShadow = false/.test(me));
W("after a few breaths the picture rests", /performance\.now\(\) - Q\.still < 6500/.test(mw));
};
