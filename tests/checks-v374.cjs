/* GIRÊK v374 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   Patch cords laid through the cable managers and down the rails, what holds
   them together, the rack sheet that says what is wrong and what puts it right,
   and words that are not marked by a long touch. The racks here are invented. */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v374)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 900));
const PRE = `const us = 0.04445, un = (u, h, cm) => ({z0:(u - 1) * us, z1:(u - 1 + (h || 1)) * us, cm:!!cm}), F = units => ({x0:0, x1:0.06, out:0.03, ye:0.226, units, ch:{y0:0.248, y1:0.33, x0:0.002, x1:0.05}});
  const C = (k1, k2, U, n, o) => Array.from({length:n}, (x, i) => { const y = -0.1 + i * 0.013; return Object.assign({a:{k:k1, y, z:(U[k1].z0 + U[k1].z1) / 2}, b:{k:k2, y:y + (o && o.dy || 0), z:(U[k2].z0 + U[k2].z1) / 2}, r:0.0028, fb:false}, o && o.fb ? {fb:true, r:0.0014} : {}); });
  const rk = (eq, p) => ({id:"rk", k:"dc_rack", x:1, y:1, a:0, tag:"RK", p:Object.assign({u:42, w:800, d:1000, rt:"floor", eq}, p || {})}), J = x => JSON.stringify(x);`;
const T = (title, code) => { let r; try{ r = vm.runInContext(`(function(){ ${PRE} ${code} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v374 · PATCH CORDS");
T("a cord starts and ends in its ports, and in between it lies in a cable way, on the edge of a unit or in the side channel, never in front of the rack", `
  const U = {a:un(40), m:un(39, 1, 1), b:un(20)}, f = F(U), L = C("a", "b", U, 16, {dy:0.004}), D = dwPcDress(L, f), bad = [];
  D.P.forEach((P, i) => { const e = P[P.length - 1]; if(Math.abs(P[0][1] - L[i].a.y) > 1e-9 || Math.abs(P[0][2] - L[i].a.z) > 1e-9 || Math.abs(e[1] - L[i].b.y) > 1e-9 || Math.abs(e[2] - L[i].b.z) > 1e-9) bad.push("end " + i);
    if(P.some(p => p[0] > f.x1 || p[0] < 0)) bad.push("out in front " + i); if(P.some(p => Math.abs(p[1]) > f.ch.y1 + 0.003)) bad.push("wide " + i);
    if(P.some(p => p[2] < U.b.z1 - 0.05 || p[2] > U.a.z1 + 0.01)) bad.push("high " + i); if(P.some(p => p[2] < U.m.z0 - 0.02 && p[2] > U.b.z1 + 0.02 && Math.abs(p[1]) < f.ch.y0)) bad.push("crosses the open " + i); if(!P.some(p => p[2] > U.m.z0 && p[2] < U.m.z1 && Math.abs(Math.abs(p[1]) - f.ye) < 1e-9)) bad.push("not in the manager " + i); });
  return bad.length ? J(bad.slice(0, 6)) : true;`);
T("each goes down the side its ports are nearer to, and no two lie in the same place there", `
  const U = {a:un(40), b:un(20)}, L = C("a", "b", U, 16), D = dwPcDress(L, F(U)), V = D.P.map(P => P[4]), near = V.every((v, i) => Math.sign(v[1]) === (L[i].a.y + L[i].b.y >= 0 ? 1 : -1)); let mn = 9; V.forEach((v, i) => V.slice(i + 1).forEach(w => { mn = Math.min(mn, Math.hypot(v[0] - w[0], v[1] - w[1])); }));
  return near && mn > 0.0054 || J([near, mn]);`);
T("fibre and copper lie in bundles of their own", `
  const U = {a:un(40), b:un(20)}, L = C("a", "b", U, 16).concat(C("a", "b", U, 16, {fb:1})), D = dwPcDress(L, F(U)), y = s => D.P.map((P, i) => [Math.abs(P[4][1]), L[i].fb, Math.sign(P[4][1])]).filter(q => q[2] === s), ok = s => Math.max(...y(s).filter(q => q[1]).map(q => q[0])) < Math.min(...y(s).filter(q => !q[1]).map(q => q[0]));
  return ok(1) && ok(-1);`);
T("a panel and its switch with one cable manager between them are joined straight through it, not round the side", `
  const U = {a:un(40), m:un(39, 1, 1), b:un(38)}, D = dwPcDress(C("a", "b", U, 16), F(U)), E = dwPcDress(C("a", "b", U, 8, {dy:0.09}), F(U)); return [D, E].every(d => d.P.every(P => P.every(p => Math.abs(p[1]) < 0.226)) && !d.rings.length) || J(D.P[0]);`);
T("a cable manager one or two empty U away is used too, but not one behind another unit or further off", `
  const at = (U, k) => dwPcDress(C("a", "b", U, 8), F(U)).P.every(P => P.some(p => p[2] > U[k].z0 && p[2] < U[k].z1 && Math.abs(Math.abs(p[1]) - 0.226) < 1e-9)), r = [at({a:un(40), m:un(38, 1, 1), b:un(20)}, "m"), at({a:un(40), m:un(37, 1, 1), b:un(20)}, "m"), at({a:un(40), m:un(36, 1, 1), b:un(20)}, "m"), at({a:un(40), x:un(39), m:un(38, 1, 1), b:un(20)}, "m")];
  const it = rk([{id:"p", t:"patch", u:40, h:1, ports:24}, {id:"c", t:"cm", u:38, h:1}, {id:"s", t:"switch", u:36, h:1, ports:24}]), n = dwRkCmNeed(it, _dwDefaults({id:"d", items:[it], plinks:[{id:"1", a:"E:rk:p:1", b:"E:rk:s:1", co:{}}]}));
  return J(r) === "[true,true,false,false]" && !n.n || J([r, n]);`);
T("many cords in one rack stay behind the door", `
  const U = {}; for(let k = 0; k < 6; k++){ U["a" + k] = un(41 - k * 4); U["b" + k] = un(39 - k * 4); } let L = []; for(let k = 0; k < 6; k++) L = L.concat(C("a" + k, "b" + (k + 3) % 6, U, 16), C("a" + k, "b" + (k + 2) % 6, U, 16)); const f = F(U), D = dwPcDress(L, f), m = Math.max(...D.P.flat().map(p => p[0])), w = Math.max(...D.P.flat().map(p => Math.abs(p[1])));
  return m <= f.x1 + 1e-6 && w <= f.ch.y1 + 0.004 || J([m, w]);`);
T("a bend is rounded, and the cord still passes through its ends", `const P = [[0, 0, 0], [0.03, 0, 0], [0.03, 0.1, 0], [0.03, 0.1, 0.2]], R = dwPcRound(P, 0.024, 4); let a = 0; for(let i = 1; i < R.length - 1; i++){ const u = R[i].map((v, k) => v - R[i - 1][k]), w = R[i + 1].map((v, k) => v - R[i][k]), c = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w)); a = Math.max(a, Math.acos(Math.min(1, c)) * 57.3); } return J(R[0]) === J(P[0]) && J(R[R.length - 1]) === J(P[3]) && a < 40 || J([a, R]);`);
T("Velcro tape is what holds a bundle unless the rack says otherwise, and each strap goes right round its bundle", `
  const U = {a:un(40), b:un(20)}, L = C("a", "b", U, 16), D = dwPcDress(L, F(U)), up = D.ties.filter(t => t[6] === 2), i = D.P.map(P => P[4]).filter(v => v[1] > 0), S = up.filter(t => t[2] > 0);
  return /Velcro/.test(DW_PC_TIE[""][0]) && DW_PC_TIE.zip && DW_PC_TIE.no && S.length >= 3 && S.every(t => i.every(v => v[0] - 0.0028 >= t[0] - 1e-9 && v[0] + 0.0028 <= t[1] + 1e-9 && v[1] - 0.0028 >= t[2] - 1e-9 && v[1] + 0.0028 <= t[3] + 1e-9)) || J([S.length, S[0], i[0]]);`);
W("the rack window and the walk draw them with the same hand", /dwPcDraw\(_dwPcOf\(M, d, at\), F/.test(read("86-dwg-cords.js")) && /_dw3MdRack = function/.test(read("86-dwg-cords.js")) && !/CatmullRom/.test(read("86-dwg-cords.js")));

head("v374 · THE RACK SHEET");
T("a unit 42 U high at U42 is told why it is red and what to set", `const w = dwRkWhy(rk([{id:"1", t:"odf", u:42, h:42, n:"FO"}])); return w.length === 1 && /^FO starts at U42 and is 42 U high/.test(w[0]) && /Set its height to 1\\.$/.test(w[0]) || J(w);`);
T("two units in one place are both named, with the U they share; a rack in order says nothing", `const w = dwRkWhy(rk([{id:"1", t:"server", u:2, h:2, n:"SRV"}, {id:"2", t:"ups", u:1, h:3, n:"UPS"}])), z = dwRkWhy(rk([{id:"1", t:"server", u:4, h:2, n:"SRV"}, {id:"2", t:"ups", u:1, h:3, n:"UPS"}])); return w.length === 1 && w[0] === "SRV and UPS are both at U2 to U3. Move one of them." && !z.length || J([w, z]);`);
T("cable managers are proposed only in free U beside patched units, one for two where it serves both", `
  const it = rk([{id:"p", t:"patch", u:40, h:1, ports:24}, {id:"s", t:"switch", u:38, h:1, ports:24}, {id:"x", t:"server", u:30, h:1}]), d = _dwDefaults({id:"d", items:[it], cables:[], plinks:[{id:"1", a:"E:rk:p:1", b:"E:rk:s:1", co:{}}]}), a = dwRkCmNeed(it, d); it.p.eq.push({id:"c", t:"cm", u:39, h:1}); const b = dwRkCmNeed(it, d), e = dwRkCmNeed(it, _dwDefaults({id:"e", items:[it]}));
  return a.n === 2 && a.put.join() === "39" && !b.n && !e.n || J([a, b, e]);`);
W("the height says it is in U, and the buttons stand apart", /Height \(U\)<input/.test(read("28-dwg-editor.js")) && /\.dw-rk-b\{display:flex;flex-wrap:wrap;gap:8px/.test(read("app.css")));

head("v374 · WHAT CAN BE MARKED");
{
  const css = read("app.css"), i = css.indexOf("/* v374"), none = /\n(button,[^{]*)\{-webkit-user-select:none;user-select:none/.exec(css.slice(i)), text = /\n([^{\n]*input,textarea[^{]*)\{-webkit-user-select:text;user-select:text\}/.exec(css.slice(i));
  W("buttons, tabs, field names and headings cannot be marked; fields and the tag of a sheet can", none && ["button", ".btn", ".tab", "label", ".sec-hdr", ".dw-sh", ".dw-lbl"].every(s => none[1].split(",").includes(s)) && text && ["input", "textarea", ".dw-hs"].every(s => text[1].split(",").includes(s)) && css.indexOf(text[0]) > css.indexOf(none[0]));
  W("the body of a sheet, with its notes and messages, can be copied as before", /\.dw-body\{[^}]*user-select:text\}/.test(css));
}
};
