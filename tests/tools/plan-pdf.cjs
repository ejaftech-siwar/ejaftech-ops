// A floor that exists nowhere, for the checks of PDF plans (v385): as primitives on paper, as a real PDF file,
// as what the PDF reader of the app hands over, and as a scan of a printed sheet with its grain.
//   const P = require("./plan-pdf.cjs"); P.floor({N:100}) … P.pdf([page, page]) … P.fake([page]) … P.scan(page, {dpi, turn})
// A page is {w, h (mm), L:[primitives]}, y upwards. Primitives: {t:"l", ly, w, p, z, d} line, {t:"f", ly, p} filled, {t:"a", ly, w, x, y, r, a0, a1} arc,
// {t:"s", ly, x, y, h, s} text. What is true of the floor: 9 walls, 6 doors, 5 windows, 2 columns.
"use strict";
const TRUE = {walls:9, doors:6, wins:5, cols:2, doorW:[0.9, 0.9, 0.9, 1, 1, 1], winW:[1.8, 1.8, 1.8, 2.4, 2.4]};
// metres: x0, y0, x1, y1
const B = [24, 14], WALL = [[0, 0, 24, 0.25], [0, 13.75, 24, 14], [0, 0, 0.25, 14], [23.75, 0, 24, 14], [0.25, 5.5, 23.75, 5.65], [0.25, 7.5, 23.75, 7.65], [8, 0.25, 8.15, 5.5], [16, 0.25, 16.15, 5.5], [10, 7.65, 10.15, 13.75]];
const DOOR = [[3, 5.5, 0.9, "h", 1], [11, 5.5, 0.9, "h", 1], [19, 5.5, 0.9, "h", 1], [4, 7.5, 1, "h", -1], [15, 7.5, 1, "h", -1], [0, 6.05, 1, "v", 0]], WIN = [[2, 0, 1.8], [11, 0, 1.8], [19, 0, 1.8], [3, 13.75, 2.4], [15, 13.75, 2.4]], COL = [[5, 10.5], [20, 10.5]];
// The outline of the walls with their openings cut out: edges between a full and an empty field
function outline(){
  const hole = DOOR.map(d => d[3] === "h" ? [d[0], d[1] - 0.01, d[0] + d[2], d[1] + 0.16] : [d[0] - 0.01, d[1], d[0] + 0.26, d[1] + d[2]]).concat(WIN.map(q => [q[0], q[1] - 0.01, q[0] + q[2], q[1] + 0.26]));
  const all = WALL.concat(hole.map(h => h.map((v, i) => i % 2 ? Math.max(0, Math.min(B[1], v)) : Math.max(0, Math.min(B[0], v))))), X = [...new Set(all.flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b), Y = [...new Set(all.flatMap(r => [r[1], r[3]]))].sort((a, b) => a - b);
  const full = (i, j) => { if(i < 0 || j < 0 || i >= X.length - 1 || j >= Y.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2, has = r => x > r[0] && x < r[2] && y > r[1] && y < r[3]; return WALL.some(has) && !hole.some(has); }, E = [];
  for(let j = 0; j < Y.length; j++){ let s = null; for(let i = 0; i <= X.length - 1; i++){ const e = i < X.length - 1 && full(i, j) !== full(i, j - 1) ? (full(i, j) ? 1 : 2) : 0; if(s && e !== s[1]){ E.push([X[s[0]], Y[j], X[i], Y[j]]); s = null; } if(!s && e) s = [i, e]; } }
  for(let i = 0; i < X.length; i++){ let s = null; for(let j = 0; j <= Y.length - 1; j++){ const e = j < Y.length - 1 && full(i, j) !== full(i - 1, j) ? (full(i, j) ? 1 : 2) : 0; if(s && e !== s[1]){ E.push([X[i], Y[s[0]], X[i], Y[j]]); s = null; } if(!s && e) s = [j, e]; } }
  return E;
}
// o: {N: scale, title: "GROUND FLOOR PLAN", say: what the title block says of the scale, dims: false without dimensions, names: false without layers}
function floor(o){
  o = Object.assign({N:100, title:"GROUND FLOOR PLAN", dims:true, names:true, w:420, h:297}, o); const k = 1000 / o.N, ox = (o.w - 60 - B[0] * k) / 2 + 5, oy = (o.h - B[1] * k) / 2, L = [], P = (x, y) => [ox + x * k, oy + y * k], ly = n => o.names ? n : "";
  const line = (n, w, a, b, c, d, dash) => L.push({t:"l", ly:ly(n), w, p:[...P(a, b), ...P(c, d)], d:dash}), box = (n, w, a, b, c, d) => L.push({t:"l", ly:ly(n), w, p:[...P(a, b), ...P(c, b), ...P(c, d), ...P(a, d)], z:1}), say = (n, h, x, y, s) => { const q = P(x, y); L.push({t:"s", ly:ly(n), x:q[0], y:q[1], h, s}); };
  outline().forEach(e => line("A-WALL", 0.5, ...e));
  DOOR.forEach(([x, y, w, d, s]) => { // the leaf stands open at a right angle, and its way is a quarter of a circle
    const t = d === "h" ? 0.15 : 0.25;
    if(d === "h"){ const y0 = s > 0 ? y : y + t, q = P(x, y0); line("A-DOOR", 0.25, x, y0, x, y0 - s * w); L.push({t:"a", ly:ly("A-DOOR"), w:0.18, x:q[0], y:q[1], r:w * k, a0:s > 0 ? 270 : 0, a1:s > 0 ? 360 : 90}); }
    else { const q = P(t, y); line("A-DOOR", 0.25, t, y, t + w, y); L.push({t:"a", ly:ly("A-DOOR"), w:0.18, x:q[0], y:q[1], r:w * k, a0:0, a1:90}); }
  });
  WIN.forEach(([x, y, w]) => [0, 0.1, 0.15, 0.25].forEach(t => line("A-GLAZ", 0.18, x, y + t, x + w, y + t)));
  COL.forEach(([x, y]) => L.push({t:"f", ly:ly("S-COLS"), p:[...P(x - 0.2, y - 0.2), ...P(x + 0.2, y - 0.2), ...P(x + 0.2, y + 0.2), ...P(x - 0.2, y + 0.2)]}));
  [[1, 1], [9, 1], [17, 1], [17.5, 11]].forEach(([x, y]) => { box("A-FURN", 0.18, x, y, x + 1.6, y + 0.8); box("A-FURN", 0.18, x + 0.5, y + 0.95, x + 1.1, y + 1.45); });
  [["OFFICE 1", 3, 3], ["OFFICE 2", 11, 3], ["STORE", 19, 3], ["CORRIDOR", 11, 6.4], ["ELECTRICAL", 2, 9], ["SERVER ROOM", 13, 9]].forEach(([s, x, y]) => say("A-TEXT", 2.5, x, y, s));
  if(o.grid !== false) [6, 18].forEach(x => line("A-GRID", 0.13, x, -2.2, x, 16, [6, 1.5, 0.8, 1.5]));
  if(o.dims){ [[0, 8.15, "8150"], [8.15, 16.15, "8000"], [16.15, 24, "7850"]].forEach(([a, b, s]) => { line("A-DIMS", 0.13, a, -1.5, b, -1.5); [a, b].forEach(x => line("A-DIMS", 0.13, x, -1.7, x, -0.3)); say("A-DIMS", 2, (a + b) / 2 - s.length * 0.8 / k, -1.5 + 0.8 / k, s); }); }
  const R = (w, p) => L.push({t:"l", ly:ly("TITLE"), w, p, z:1}), x = o.w - 62; R(0.7, [10, 10, o.w - 10, 10, o.w - 10, o.h - 10, 10, o.h - 10]); R(0.35, [x, 10, o.w - 10, 10, o.w - 10, 60, x, 60]);
  L.push({t:"s", ly:ly("TITLE"), x:x + 3, y:50, h:3, s:o.title}, {t:"s", ly:ly("TITLE"), x:x + 3, y:40, h:2.5, s:o.say == null ? `SCALE 1:${o.N}` : o.say}, {t:"s", ly:ly("TITLE"), x:x + 3, y:30, h:2.5, s:"SAMPLE BUILDING"});
  return {w:o.w, h:o.h, L, ox, oy, k};
}
const MM = 72 / 25.4, arcs = q => { const n = Math.ceil((q.a1 - q.a0) / 90 - 1e-9), s = (q.a1 - q.a0) / n * Math.PI / 180, k = 4 / 3 * Math.tan(s / 4) * q.r, out = []; for(let i = 0; i < n; i++){ const a = q.a0 * Math.PI / 180 + i * s, b = a + s; out.push([q.x + q.r * Math.cos(a), q.y + q.r * Math.sin(a), q.x + q.r * Math.cos(a) - k * Math.sin(a), q.y + q.r * Math.sin(a) + k * Math.cos(a), q.x + q.r * Math.cos(b) + k * Math.sin(b), q.y + q.r * Math.sin(b) - k * Math.cos(b), q.x + q.r * Math.cos(b), q.y + q.r * Math.sin(b)]); } return out; };
// A real PDF file, as a Buffer. A page with {scan:{w, h, px}} is one grey picture.
function pdf(pages){
  const zlib = require("zlib"), ob = [], add = s => { ob.push(Buffer.isBuffer(s) ? s : Buffer.from(s, "latin1")); return ob.length; }, N = v => String(Math.round(v * 1000) / 1000), stream = (d, b) => Buffer.concat([Buffer.from(`<<${d}/Length ${b.length}>>\nstream\n`, "latin1"), b, Buffer.from("\nendstream", "latin1")]);
  const cat = add(""), tree = add(""), font = add("<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>"), names = [...new Set(pages.flatMap(p => (p.L || []).map(q => q.ly).filter(Boolean)))], oc = names.map(n => add(`<</Type/OCG/Name(${n})>>`)), kids = [];
  pages.forEach(p => {
    let body = "", res = `/Font<</F1 ${font} 0 R>>/Properties<<${names.map((n, i) => `/L${i} ${oc[i]} 0 R`).join("")}>>`;
    if(p.scan){ const im = add(stream(`/Type/XObject/Subtype/Image/Width ${p.scan.w}/Height ${p.scan.h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode`, zlib.deflateSync(Buffer.from(p.scan.px)))); res += `/XObject<</I ${im} 0 R>>`; body = `q ${N(p.w * MM)} 0 0 ${N(p.h * MM)} 0 0 cm /I Do Q`; }
    else { const pts = (v, z) => { let s = ""; for(let i = 0; i < v.length; i += 2) s += `${N(v[i] * MM)} ${N(v[i + 1] * MM)} ${i ? "l" : "m"} `; return s + (z ? "h " : ""); };
      p.L.forEach(q => { const i = names.indexOf(q.ly); if(i >= 0) body += `/OC /L${i} BDC `; if(q.t === "l") body += `q ${N(q.w * MM)} w [${(q.d || []).map(v => N(v * MM)).join(" ")}] 0 d ${pts(q.p, q.z)}S Q`; else if(q.t === "f") body += `q 0 g ${pts(q.p, 1)}f Q`;
        else if(q.t === "a"){ body += `q ${N(q.w * MM)} w `; arcs(q).forEach((c, j) => { const s = c.map(v => N(v * MM)); body += `${j ? "" : `${s[0]} ${s[1]} m `}${s.slice(2).join(" ")} c `; }); body += "S Q"; } else body += `BT /F1 ${N(q.h / 0.716 * MM)} Tf ${N(q.x * MM)} ${N(q.y * MM)} Td (${q.s.replace(/([()\\])/g, "\\$1")}) Tj ET`; body += i >= 0 ? " EMC\n" : "\n"; }); }
    const c = add(stream("/Filter/FlateDecode", zlib.deflateSync(Buffer.from(body, "latin1")))); kids.push(add(`<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${N(p.w * MM)} ${N(p.h * MM)}]/Resources<<${res}>>/Contents ${c} 0 R>>`));
  });
  ob[tree - 1] = Buffer.from(`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + " 0 R").join(" ")}]>>`); ob[cat - 1] = Buffer.from(`<</Type/Catalog/Pages ${tree} 0 R${oc.length ? `/OCProperties<</OCGs[${oc.map(k => k + " 0 R").join(" ")}]/D<</Order[${oc.map(k => k + " 0 R").join(" ")}]/ON[${oc.map(k => k + " 0 R").join(" ")}]>>>>` : ""}>>`);
  const out = [Buffer.from("%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n", "latin1")], at = []; let n = out[0].length; ob.forEach((b, i) => { at.push(n); const q = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), b, Buffer.from("\nendobj\n")]); out.push(q); n += q.length; });
  out.push(Buffer.from(`xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${ob.length + 1}/Root ${cat} 0 R>>\nstartxref\n${n}\n%%EOF\n`)); return Buffer.concat(out);
}
// What pdf.js hands over for such a page, without pdf.js: {lib, pdf}
function fake(pages){
  const nm = ["moveTo", "lineTo", "curveTo", "closePath", "setLineWidth", "setDash", "stroke", "fill", "endPath", "constructPath", "beginMarkedContentProps", "endMarkedContent", "save", "restore", "transform", "beginText", "endText", "setFont", "moveText", "showText", "paintImageXObject", "setStrokeRGBColor", "setFillRGBColor", "clip"], OPS = {}; nm.forEach((n, i) => { OPS[n] = i + 1; });
  const page = p => { const fn = [], ar = [], tx = [], go = (o, ...a) => { fn.push(OPS[o]); ar.push(a); };
    if(p.scan){ go("save"); go("transform", p.w * MM, 0, 0, p.h * MM, 0, 0); go("paintImageXObject", "I", p.scan.w, p.scan.h); go("restore"); }
    else p.L.forEach(q => { if(q.ly) go("beginMarkedContentProps", "OC", {type:"OCG", id:q.ly}); go("save"); const c = q.c == null ? [0, 0, 0] : [q.c >> 16 & 255, q.c >> 8 & 255, q.c & 255]; go("setStrokeRGBColor", ...c); go("setFillRGBColor", ...c);
      if(q.t === "l" || q.t === "f"){ const o = [], a = []; for(let i = 0; i < q.p.length; i += 2){ o.push(i ? OPS.lineTo : OPS.moveTo); a.push(q.p[i] * MM, q.p[i + 1] * MM); } if(q.z || q.t === "f") o.push(OPS.closePath); if(q.t === "l"){ go("setLineWidth", q.w * MM); go("setDash", (q.d || []).map(v => v * MM), 0); } go("constructPath", o, a); go(q.t === "l" ? "stroke" : "fill"); }
      else if(q.t === "a"){ const o = [], a = []; arcs(q).forEach((c, j) => { if(!j){ o.push(OPS.moveTo); a.push(c[0] * MM, c[1] * MM); } o.push(OPS.curveTo); a.push(...c.slice(2).map(v => v * MM)); }); go("setLineWidth", q.w * MM); go("constructPath", o, a); go("stroke"); }
      else { const fs = q.h / 0.716 * MM; go("beginText"); go("setFont", "F1", fs); go("moveText", q.x * MM, q.y * MM); go("showText", [...q.s].map(u => ({unicode:u, width:600}))); go("endText"); tx.push({str:q.s, transform:[fs, 0, 0, fs, q.x * MM, q.y * MM], width:q.s.length * 0.6 * fs}); }
      go("restore"); if(q.ly) go("endMarkedContent"); });
    return {getViewport:({scale}) => ({width:p.w * MM * scale, height:p.h * MM * scale, rotation:0, transform:[scale, 0, 0, -scale, 0, p.h * MM * scale]}), getOperatorList:async () => ({fnArray:fn, argsArray:ar}), getTextContent:async () => ({items:tx}), getAnnotations:async () => p.notes || [], render:() => ({promise:Promise.reject(new Error("no picture here"))}), cleanup(){}}; };
  return {lib:{OPS}, pdf:{numPages:pages.length, getPage:async n => page(pages[n - 1]), getOptionalContentConfig:async () => ({getGroup:id => ({name:id}), isVisible:() => true})}};
}
// The printed sheet on a scanner: grey paper that is darker at one side, grain, pen strokes with soft edges, the sheet laid askew by `turn` degrees.
function scan(p, o){
  o = Object.assign({dpi:150, turn:0, grain:7, shade:18, seed:7}, o); const s = o.dpi / 25.4, w = Math.round(p.w * s), h = Math.round(p.h * s), D = new Float32Array(w * h), c = Math.cos(o.turn * Math.PI / 180), n = Math.sin(o.turn * Math.PI / 180); let r = o.seed;
  const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }, T = (x, y) => { const a = x - p.w / 2, b = y - p.h / 2; return [(p.w / 2 + a * c - b * n) * s, h - (p.h / 2 + a * n + b * c) * s]; };
  const ink = (x, y, v) => { const i = y * w + x; if(x >= 0 && y >= 0 && x < w && y < h && v > D[i]) D[i] = v; };
  const seg = (a, b, lw) => { const q = lw * s / 2, e = q + 1.2, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, N = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 24)); for(let z = 0; z < N; z++){ const x0 = a[0] + dx * z / N, y0 = a[1] + dy * z / N, x1 = a[0] + dx * (z + 1) / N, y1 = a[1] + dy * (z + 1) / N; for(let y = Math.floor(Math.min(y0, y1) - e); y <= Math.max(y0, y1) + e; y++) for(let x = Math.floor(Math.min(x0, x1) - e); x <= Math.max(x0, x1) + e; x++){ let t = ((x - a[0]) * dx + (y - a[1]) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); if(d < q + 0.7) ink(x, y, Math.min(1, Math.max(0, q + 0.7 - d)) * Math.min(1, 2 * q)); } } };
  const poly = (v, z, lw) => { const P = []; for(let i = 0; i < v.length; i += 2) P.push(T(v[i], v[i + 1])); if(z) P.push(P[0]); for(let i = 1; i < P.length; i++) seg(P[i - 1], P[i], lw); };
  p.L.forEach(q => {
    if(q.t === "l"){ if(q.d && q.d.length){ const L = Math.hypot(q.p[2] - q.p[0], q.p[3] - q.p[1]), u = [(q.p[2] - q.p[0]) / L, (q.p[3] - q.p[1]) / L]; for(let a = 0, i = 0; a < L; a += q.d[i % q.d.length], i++) if(i % 2 === 0){ const b = Math.min(L, a + q.d[i % q.d.length]); poly([q.p[0] + u[0] * a, q.p[1] + u[1] * a, q.p[0] + u[0] * b, q.p[1] + u[1] * b], 0, q.w); } } else poly(q.p, q.z, q.w); }
    else if(q.t === "f"){ const P = []; for(let i = 0; i < q.p.length; i += 2) P.push(T(q.p[i], q.p[i + 1])); const xs = P.map(v => v[0]), ys = P.map(v => v[1]); for(let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for(let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++){ let z = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++) if((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) z = !z; if(z) ink(x, y, 1); } }
    else if(q.t === "a"){ const v = []; for(let i = 0; i <= 40; i++){ const a = (q.a0 + (q.a1 - q.a0) * i / 40) * Math.PI / 180; v.push(q.x + q.r * Math.cos(a), q.y + q.r * Math.sin(a)); } poly(v, 0, q.w); }
    else [...q.s].forEach((u, i) => { if(u === " ") return; const x = q.x + i * q.h * 0.72, a = q.h * 0.5, z = u.charCodeAt(0); [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [0, 0.5, 1, 0.5], [0, 0, 1, 0], [0, 0, 1, 1]].forEach((g, j) => { if(j ? z >> j & 1 : 1) poly([x + g[0] * a, q.y + g[1] * q.h, x + g[2] * a, q.y + g[3] * q.h], 0, q.h * 0.11); }); });      // no letters, only strokes as tall as letters
  });
  const px = new Uint8Array(w * h); for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x, g = 246 - o.shade * x / w, v = g - D[i] * (g - 34) + (rnd() + rnd() + rnd() - 1.5) * o.grain * 2; px[i] = v < 0 ? 0 : v > 255 ? 255 : v; } return {w, h, px};
}
module.exports = {TRUE, floor, pdf, fake, scan};
