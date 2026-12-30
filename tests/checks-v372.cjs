/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v372 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The lifelike figure (129) and its file, the window "My character" with the
   private code (130), the bodies of the vehicles and what one chooses for them
   (131, 117). The checks of shapes need three.js, as those of v371 do.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v372)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 900));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const run = code => { try{ return vm.runInContext(`(function(){ const J = x => JSON.stringify(x); ${code} })()`, ctx); }catch(x){ return "ERR " + (x && x.stack || x); } };
const T = (title, code) => { const r = run(code); W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
let T3 = null; try{ T3 = require("three"); }catch(e){}
const G = (title, code) => { if(!T3) return; ctx.__t3 = T3; T(title, `const kT = globalThis.THREE; globalThis.THREE = __t3; try{ ${code} } finally { globalThis.THREE = kT; }`); };
const fig = src("129-dwg-figure.js"), pan = src("130-dwg-me-panel.js"), sw = src("sw.js");

head("v372 · THE FIGURE AND ITS FILE");
W("the three new parts load with the drawing editor, after what they build on, and are on the phone for a day without a signal", /"128-dwg-model3d\.js",\s*"129-dwg-figure\.js",\s*"130-dwg-me-panel\.js",\s*"131-dwg-bodies\.js"[,\]]/.test(src("01-core.js")) && ["129-dwg-figure", "130-dwg-me-panel", "131-dwg-bodies"].every(f => sw.includes(`./min/${f}.js`) && exists(`min/${f}.js`)));
{ // The name of the cache is tied to the file: another file under the old name would never reach a phone that has the old one
  const b = require("fs").readFileSync("models/figure.bin"), h = require("crypto").createHash("md5").update(b).digest("hex"), n = (sw.match(/FIG_CACHE = '([^']+)'/) || [])[1];
  W("a new file of the figure has a new cache name", {"girek-figure-1":"b70bf419b0ec599915ba5883822fddfd"}[n] === h, `${n} · ${h}: give FIG_CACHE a new name in sw.js and write both here`);
  W("the file of the figure is a file of the figure and stays under 3 MB", b.slice(0, 4).toString() === "GKF1" && b.length < 3e6, b.length);
  W("updates of the app leave the file of the figure where it is, and it is not fetched before somebody walks", /k !== FIG_CACHE/.test(sw) && !/SHELL = \[[\s\S]*?figure\.bin[\s\S]*?\];/.test(sw)); }
W("how one looks is not written in the drawing or sent anywhere", fig && pan && !/fbSave|fbSet|dwSave|firebase|\.dirty|XMLHttp|sendBeacon/.test(fig + pan) && !/data:image/.test(fig + pan));

head("v372 · MY CHARACTER");
T("there is much to choose from, and each choice is there once", `const n = k => ME_KIND[k].length; return n("hair") >= 13 && n("beard") >= 9 && n("glS") >= 6 && n("vest") >= 6 && n("pants") >= 5 && Object.values(ME_KIND).every(L => new Set(L.map(e => e[0])).size === L.length) && Object.keys(ME_KIND).every(k => ME_KIND[k].some(e => e[0] === ME_DEF[k])) || J(Object.keys(ME_KIND).map(k => [k, n(k)]));`);
T("a look kept by v368 is read as it was", `const c = meCfg({h:1.7, skin:"tan", hair:"short", hairC:"black", beard:"mous", gl:"clear", vest:"safe", vestC:"orange", pants:"cargo", shoe:"sneak", hat:"cap", nm:"A", logo:false}); return c.h === 1.7 && c.hair === "short" && c.beard === "mous" && c.vest === "safe" && c.pants === "cargo" && c.shoe === "sneak" && c.hat === "cap" && c.logo === false && J(c.face) === "{}" || J(c);`);
T("the first figure has nobody's face: no measure of it is moved", `return J(ME_DEF.face) === "{}" && ME_DEF.nm === "";`);
T("a private code gives the same look back, and carries no name", `const c = meCfg({hair:"curly", beard:"goat", skin:"deep", h:1.69, bw:-0.4, nm:"Test Person", face:{"nose-width1":0.35, "chin-width":-0.5}}), t = mpCode(c), d = mpRead("  " + t.slice(0, 20) + "\\n" + t.slice(20) + " "), txt = atob(t.slice(4).replace(/-/g, "+").replace(/_/g, "/")); return t.startsWith("GK1.") && !/Test|Person|"nm"/.test(txt) && d && d.nm === "" && J(Object.assign({}, d, {nm:c.nm})) === J(c) || J([t, d]);`);
T("what is no code is refused, and a wrong value in one gives the usual look", `const e = o => "GK1." + btoa(J(o)), a = mpRead(e({hair:"<b>", h:99, face:{"x y":1, "nose-width1":44, "chin-width":"a"}, evil:1})); return [null, "", "hello", "GK1.%%%", "GK1." + btoa("[1]"), "GK1." + "A".repeat(9999)].every(q => mpRead(q) === null) && a.hair === ME_DEF.hair && a.h === 2 && !("evil" in a) && J(a.face) === '{"nose-width1":1}' || J(a);`);

head("v372 · THE VEHICLES");
T("at least 34 kinds, each in one list, with its size and a colour to begin with", `const L = Object.values(VC_K).flatMap(k => k[1]); return Object.keys(VC).length >= 34 && new Set(L).size === L.length && Object.keys(VC).every(k => L.includes(k)) && Object.keys(VC).every(k => /^#[0-9A-F]{6}$/i.test(vcHex("", k))) || J([Object.keys(VC).length, Object.keys(VC).filter(k => !L.includes(k))]);`);
T("of the choices only known ones are taken, and none at all is the usual look", `const a = vcOp({fin:"met", rim:"five", rack:"box", roof:"<b>", rimc:7, txt:"  " + "x".repeat(60), txc:"red"}), b = vcOp(null); return a.fin === "met" && a.rim === "five" && a.rack === "box" && a.roof === "" && a.rimc === "" && a.txt.length === 28 && a.txc === "" && Object.values(b).every(v => v === "") && vcOpKey({}) === vcOpKey(null) && vcOpKey({fin:"met"}) !== vcOpKey({}) || J([a, b]);`);
T("each choice has its words, for every kind that offers it", `return Object.keys(VC).every(k => vcOpFor(vcOf(k)).every(q => { const L = vcOpList(q); return L.length > 2 && L[0][0] === "" && L.every(([v, t]) => t && vcOp({[q]:v})[q] === v); }));`);
T("the panel of the drawing offers them, and what is typed there is made harmless", `const kE = _dwE; let h; try{ _dwE = {canEdit:true, d:{id:"d", items:[], upm:1}, sel:null}; h = vcHTML({id:"v", k:"veh_car", x:0, y:0, a:0, tag:"V", p:{sz:"lux", rim:"mesh", txt:'"><img src=x onerror=1>'}}); } finally { _dwE = kE; } return /p\\.rim/.test(h) && /p\\.rack/.test(h) && /p\\.txt/.test(h) && !/<img/.test(h);`);
G("every kind is built at every detail: whole numbers, inside its own length and height, wheels on the ground", `
  const bad = [], bx = new THREE.Box3(), d0 = _dwRlDet; try{ Object.keys(VC).forEach(kd => [0, 1, 2, 3].forEach(lv => { _dwRlDet = lv > 1 ? 2 : lv; const D = vcOf(kd), K = _dw3MdKit((c, q) => new THREE.MeshLambertMaterial({color:new THREE.Color(c)})), g = vcMake(K, kd, vcHex("", kd), {lv, parts:{}}); g.updateMatrixWorld(true); let nan = 0, tri = 0; g.traverse(o => { if(!o.geometry) return; const p = o.geometry.attributes.position.array; for(let i = 0; i < p.length; i++) if(!isFinite(p[i])){ nan++; break; } tri += (o.geometry.index ? o.geometry.index.count : p.length / 3) / 3; }); bx.setFromObject(g); const x = (bx.max.x - bx.min.x) / D.L, z = bx.max.z / D.H;
    if(nan || bx.min.z < -0.03 || bx.min.z > 0.03 || (!D.own && (x < 0.96 || x > 1.07 || z < 0.92 || z > 1.35 || bx.max.y > D.W / 2 + 0.6)) || tri > (D.big ? 160000 : 110000)) bad.push([kd, lv, nan, bx.min.z, x, z, bx.max.y, tri]); })); } finally { _dwRlDet = d0; } return !bad.length || J(bad);`);
G("whoever drives sits inside: the eyes are under the roof, behind the windscreen and between the doors", `const bad = []; Object.keys(VC).forEach(k => { const D = vcOf(k); if(D.own) return; const s = vcSeat(D), W2 = (D.cab ? D.cab[1] : D.W) / 2, e = s[2] + 0.655; if(!(s[1] > 0.2 && s[1] + 0.2 < W2 && e < (D.cab ? D.cab[2] : D.H) - 0.04 && s[0] < D.L / 2 - 0.4 && s[0] > -D.L / 2)) bad.push([k, s, D.H]); }); return !bad.length || J(bad);`);
};
