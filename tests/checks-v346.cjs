/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v346 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after tests/checks-v345.cjs.
   Colour sets and a main colour of one's own (01, 07, index.html, the
   styles), heights of cameras from their walls and of all of them at once (58).
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v346)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
const W = (title, ok, why) => check(!!ok, title + " (v346)", title + " — not so", ok ? "" : String(why || "").slice(0, 400));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const fs = require("fs"), path = require("path");
const MOD = fs.readdirSync(".").filter(f => /^\d{2,3}-.*\.js$/.test(f)).sort(), CSS = ["app.css", "theme.css"], ALL = MOD.concat(CSS, "index.html");
const css = src("app.css"), theme = src("theme.css"), html = src("index.html"), core = src("01-core.js"), ins = src("07-instructions.js"), ed = src("28-dwg-editor.js"), dg = src("58-dwg-design.js");

head("v346 · THE MAIN COLOUR AND THE COLOUR SETS");
// every blue written as a name: listed once, and its spare is the blue itself
{
  const used = new Set(), wrong = [];
  ALL.forEach(f => { const t = src(f).replace(/\[(?:style|class)[*^$]?="[^"\]]*"(?:\s*i)?\]/g, "");              // a dark rule that looks for the name in a style
    for(const m of t.matchAll(/var\(--([trs])([0-9A-F]{6})(\s*[,)])([^)]{0,14})/g)){ used.add(m[1] + m[2]); if(m[3].trim() !== ",") { wrong.push(f + " --" + m[1] + m[2] + " has no spare"); continue; }
      const h = m[2], want = m[1] === "r" ? [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(",") : "#" + h;
      if(m[1] === "r" ? !m[4].replace(/\s/g, "").startsWith(want) : !m[4].trim().toUpperCase().replace(/^#([0-9A-F])([0-9A-F])([0-9A-F])$/, "#$1$1$2$2$3$3").startsWith(want)) wrong.push(f + " --" + m[1] + h + " → " + m[4]); } });
  W("each blue written as a colour of the set falls back to that very blue, so the first look stays EJAF's", !wrong.length && used.size > 120, wrong.slice(0, 6).join("; ") || used.size);
  let list = []; try{ list = vm.runInContext("LOOK_T.slice()", ctx); }catch(e){}
  const have = new Set(list), miss = [...used].filter(k => !have.has(k));
  W("every colour the screens use by name gets its value from the main colour (LOOK_T)", have.size > 120 && !miss.length, miss.join(" "));
}
const CR = `const lum = h => _accLum(_accRgb(h)), cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };`;
const TRY = `LOOK_SETS.map(s => s.main).concat(["#FFFF00", "#000000", "#FFFFFF", "#FF5722", "#00BCD4", "#808080", "#E91E63", "#8BC34A", "#0D47A1", "#FF0000"])`;
await T("ten sets, EJAF Blue first with its own navy and gold, each with a name and a note", `
  const S = LOOK_SETS; return S.length === 10 && S[0].id === "ejaf" && S[0].main === "#1B3A6B" && S[0].acc === "#C9A84C" && new Set(S.map(s => s.lb)).size === 10 && S.every(s => lookPair(s.main)[0] === s.main && s.note && /^#[0-9A-F]{6}$/.test(s.main) && /^#[0-9A-F]{6}$/.test(s.acc));`);
await T("white and the set's accent read on the main colour and on its second tone, for every set and any colour picked by hand", CR + `
  const bad = []; ${TRY}.forEach(h => { const [a, b] = lookPair(h), s = LOOK_SETS.find(x => x.main === h), ac = accentDerive(s ? s.acc : "#C9A84C").acc;
    if(cr("#FFFFFF", a) < 7) bad.push(h + " white on " + a + " " + cr("#FFFFFF", a).toFixed(2)); if(cr("#FFFFFF", b) < 5) bad.push(h + " white on " + b + " " + cr("#FFFFFF", b).toFixed(2)); if(cr(ac, a) < 4.4) bad.push(h + " accent on " + a + " " + cr(ac, a).toFixed(2)); });
  return bad.join("; ") || true;`);
await T("what stands for a blue is as bright as that blue, so every text keeps the contrast it had", CR + `
  const bad = []; ${TRY}.filter(h => h !== LOOK_NAVY).forEach(h => { const M = _lkMake(h).map; Object.keys(M).forEach(k => { if(k === "1B3A6B" || k === "2E5FA3") return; const a = lum("#" + k), b = lum(M[k]), q = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if(q > 1.06) bad.push(h + ": " + k + " → " + M[k] + " " + q.toFixed(2)); }); });
  return bad.slice(0, 8).join("; ") || true;`);
await T("EJAF Blue adds nothing to the page; another main colour gives every name a value the page accepts before it is painted", `
  const m = _lkMake("#6B1B35"), t = "--lk:" + lookPair("#6B1B35")[0] + "," + LOOK_V + "," + LOOK_T.length + ",#6B1B35;" + m.css;
  if(lookPair("#1B3A6B").join() !== "#1B3A6B,#2E5FA3") return "the original pair changed"; if(!/^(--[a-zA-Z0-9]+:[#0-9A-F,]+;)+$/.test(t)) return "index.html would refuse it"; return LOOK_T.every(k => t.includes("--" + k + ":")) && t.slice(5, 12) === m.map["1B3A6B"];`);
{
  const p = html.indexOf("girek-look"), th = html.indexOf('href="theme.css'), ap = html.indexOf('href="app.css');
  W("index.html puts the chosen colour on the page before the styles and the first paint, and only when it is nothing but colours", p > 0 && th > 0 && p < th && p < ap && /\/\^\(--\[a-zA-Z0-9\]\+:\[#0-9A-F,\]\+;\)\+\$\/\.test\(_k\)/.test(html) && /theme-color/.test(html.slice(p, p + 600)));
  W("the choice is kept on the device only: nothing about it goes to the server", /localStorage\.getItem\("girek-main"\)/.test(core) && !MOD.some(f => /fbSave\([^)]*girek-(main|look)|girek-(main|look)[^\n]*fbSave/.test(src(f))));
  W("This Device, Appearance: the sets, the main colour, the accent, the way back to EJAF Blue, and what stays as it is", /aria-label="Colour set"/.test(ins) && /onclick="setLook\('\$\{s\.id\}'\)"/.test(ins) && /"setMain", LOOK_NAVY/.test(ins) && /"setAccent", ACCENT_DEFAULT/.test(ins) && /Back to EJAF Blue/.test(ins)
    && [/\$\{lookSetsHTML\(\)\}/, /\$\{mainPickerHTML\(\)\}/, /\$\{accentPickerHTML\(\)\}/].every(r => r.test(ins.slice(ins.indexOf("function thisDeviceBody(")))) && /Reports, PDFs and printed documents keep the EJAF colours/.test(ins));
  // documents are pages of their own: they must not ask for a colour of the set
  const doc = ["25-screen-reports.js", "29-dwg-export.js", "44-exports-gen.js", "49-qhse-pack.js", "26-evaluations.js"].filter(f => /var\(--[trs][0-9A-F]{6}/.test(src(f)));
  W("the modules that make documents, sheets and Excel keep EJAF's colours", !doc.length && !/var\(--t[0-9A-F]{6}/.test(src("report.html")), doc.join());
  const st = (theme.match(/--(st|c)-[a-z0-9-]+\s*:[^;]+;/g) || []);
  W("colours with a meaning (status, warnings, hours) are not touched by a set", st.length > 10 && !st.some(x => /var\(--[trs][0-9A-F]{6}/.test(x)), st.filter(x => /var\(--[trs]/.test(x)).join(" "));
}
// a blue left behind would stay blue under every set
{
  const left = [], blue = /#(1B3A6B|2E5FA3|142850|254C82|0F2347|D6E4F0|F5F8FC|162E56)\b/gi;
  CSS.forEach(f => src(f).split("\n").forEach((l, i) => { const t = l.replace(/\/\*.*?\*\//g, "").replace(/var\(--[trs][0-9A-F]{6}\s*,[^)]*\)/gi, "").replace(/\[style[^\]]*\]/g, "");
    if(blue.test(t) && !/^\s*(\/\*|\*|\/\/)/.test(l) && !/@media print|--(st|c|sw)-|data-palette/.test(l)) left.push(f + ":" + (i + 1)); blue.lastIndex = 0; }));
  W("the styles of the screens hold no brand blue outside its name", left.length < 12, left.join(" "));
}
W("the dark styles that look for a blue in a style also look for its name", (css.match(/\[style\*="color:var\(--t1B3A6B,"\]/g) || []).length >= 1 && (css.match(/\[style[*^]="[^"]*var\(--t/g) || []).length > 40);

head("v346 · HEIGHTS OF CAMERAS");
// a hall of 20 × 12 m with walls of 8 m, an office inside it (3 m walls and ceiling), a parapet outside
const MK = `const w = (id, a, b, h, ty) => ({id, a, b, ty:ty || "int", t:0.2, h}), mk = o => _dwDefaults(Object.assign({id:"d1", title:"T", upm:1, units:"m", scale:100, sym:6, txt:2.2, paper:"A1", covStd:"iec2025", covShow:["di", "pe", "ch"], covTh:1.6,
  walls:[w("w1", [0, 0], [20, 0], 8, "ext"), w("w2", [20, 0], [20, 12], 8, "ext"), w("w3", [20, 12], [0, 12], 8, "ext"), w("w4", [0, 12], [0, 0], 8, "ext"), w("w5", [15, 0], [15, 4], 3), w("w6", [15, 4], [20, 4], 3), w("w7", [0, 30], [20, 30], 1.1)],
  rooms:[{id:"r1", x:17.5, y:2, nm:"Office", h:2.8}, {id:"r2", x:8, y:6, nm:"Hall", h:8}], opens:[], items:[], cables:[], zones:[], notes:[], trays:[], cols:[], fx:[], grids:[], dims:[]}, o || {})),
  cam = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:Object.assign(dwDefaultProps(k), p || {})});`;
await T("a new camera starts near the top of the wall it is on, 0.3 m under it", MK + `
  const d = mk(), c = cam("c1", "cam_bullet", 5, 0.35, 90), s = dwCamHNew(c, d); return c.p.h === 7.7 && c.p.hw === 1 && /7\\.7 m, near the top of the 8 m wall/.test(s) ? true : [c.p.h, s];`);
await T("drawn on the wall itself it takes the side it looks at; in a corner the higher wall; under a lower ceiling, the ceiling", MK + `
  const d = mk(), h = (x, y, a) => (dwCamWallH(d, cam("c", "cam_dome", x, y, a)) || {}).h, r = [h(5, 0, 90), h(0.3, 0.3, 45), h(17, 0, 90), h(17, 3.7, -90), h(14.7, 2, 180)];
  return r.join() === "7.7,7.7,2.5,2.5,2.7" ? true : r;`);
await T("in the open, beside a parapet, on a drawing with no scale and for a fisheye it stays as it was", MK + `
  const d = mk(), r = [cam("a", "cam_bullet", 8, 6), cam("b", "cam_bullet", 5, 30.2), cam("c", "cam_fish", 5, 0.35)]; r.forEach(c => dwCamHNew(c, d)); const e = cam("d", "cam_bullet", 5, 0.35), n = mk({upm:0}); dwCamHNew(e, n);
  return r.concat(e).every(c => c.p.h === 3 && !c.p.hw) ? true : r.concat(e).map(c => c.p.h);`);
await T("on a pole, on a carport's column and on the roof the wall beside it is not asked", MK + `
  const d = mk(); return [{pole:"p1"}, {cpcol:"x:0"}, {onRoof:true}].every(p => { const c = cam("c", "cam_bullet", 5, 0.35, 0, p); return dwCamHNew(c, d) === "" && c.p.h === 3; });`);
await T("only a camera whose height came from a wall takes the next wall's height when it is dragged; one typed by hand, or older, keeps its own", MK + `
  const d = mk(), a = cam("a", "cam_dome", 5, 0.35), b = cam("b", "cam_dome", 17, 3.7, -90); dwCamHNew(a, d); const say = toast; try{ toast = () => {}; }catch(e){}
  try{ a.x = 17; a.y = 3.7; a.a = -90; dwCamHMoved(a, d); dwCamHMoved(b, d); const one = a.p.h; dwCamHSet("p.h", a, 4); a.p.h = 4; a.x = 5; a.y = 0.35; dwCamHMoved(a, d); return one === 2.5 && b.p.h === 3 && a.p.h === 4 && !a.p.hw ? true : [one, b.p.h, a.p]; }finally{ try{ toast = say; }catch(e){} }`);
await T("ticked On the roof, its height counts from the roof: 3 m, not the wall's height on top of it", MK + `const c = cam("c", "cam_bullet", 5, 0.35), d = mk(); dwCamHNew(c, d); c.p.onRoof = true; dwCamHSet("p.onRoof", c, true); return c.p.h === 3 && !c.p.hw;`);
await T("the button sets one height for all and leaves poles, carports and the roof unless they are ticked; nothing else in a camera changes", MK + `
  const d = mk(); d.items = [cam("c1", "cam_bullet", 5, 0.35), cam("c2", "cam_ptz", 8, 6), cam("c3", "cam_fish", 9, 6), cam("c4", "cam_bullet", 3, 20, 0, {pole:"p1", h:6}), cam("c5", "cam_bullet", 9, 9, 0, {onRoof:true}), {id:"p1", k:"pole", x:3, y:20, a:0, tag:"P1", p:{ph:6}}];
  const was = JSON.stringify(d.items), P = dwCamHPlan(d, {by:"one", h:7, also:{}}), Q = dwCamHPlan(d, {by:"one", h:7, also:{pole:true, roof:true}});
  return P.map(r => r.skip ? "-" : r.h).join() === "7,7,7,-,-" && Q.map(r => r.h).join() === "7,7,7,6,7" && JSON.stringify(d.items) === was ? true : [P.map(r => r.skip ? "-" : r.h), Q.map(r => r.h)];`);
await T("or each from its own wall, a fisheye from the ceiling over it, and the rest left alone", MK + `
  const d = mk(); d.items = [cam("c1", "cam_bullet", 5, 0.35), cam("c2", "cam_dome", 17, 3.7, -90), cam("c3", "cam_fish", 9, 6), cam("c4", "cam_bullet", 8, 6)];
  const P = dwCamHPlan(d, {by:"wall", also:{}}); return P.map(r => r.skip ? "-" : r.h).join() === "7.7,2.5,8,-" ? true : P.map(r => [r.h, r.why]);`);
await T("above its wall or its ceiling it is said, and so is a level it hangs too high to reach", MK + `
  const d = mk(), c = cam("c1", "cam_bullet", 5, 0.35); d.items = [c]; const P = dwCamHPlan(d, {by:"one", h:9, also:{}}); if(!/above its 8 m wall/.test(P[0].bad)) return P[0].bad; c.p.h = 3; if(dwCamTooHigh(c, d).length) return "at 3 m"; c.p.h = 7.7; return dwCamTooHigh(c, d).map(l => l.k).join() === "ch";`);
await T("coverage and the DORI check follow the height", MK + `
  const d = mk(), c = cam("c1", "cam_bullet", 5, 0.35, 90); d.items = [c]; c.p.h = 3; const a = dwCovDist(c, 125, d).plan, p = dwDoriAt(c, d, 8).ppm; c.p.h = 7.7; const b = dwCovDist(c, 125, d).plan, q = dwDoriAt(c, d, 8).ppm; return b < a && q < p;`);
await T("a floor copied with lower walls: the copies' cameras come down with them", MK + `const d = mk(); d.items = [cam("c1", "cam_bullet", 5, 0.35)]; dwCamHNew(d.items[0], d); d.walls.forEach(w => { if(w.h === 8) w.h = 3.2; }); d.rooms.forEach(r => { r.h = 3.2; }); dwCamHRefit(d); return d.items[0].p.h === 2.9 ? true : d.items[0].p.h;`);
await T("a camera of an older drawing is read as it was: 3 m when it holds no height", `return dwCamParams({k:"cam_bullet", p:{}}).h === 3 && dwCamParams({k:"cam_bullet", p:{h:3}}).h === 3 && dwDefaultProps("cam_bullet").h === 3;`);
W("the button is in the drawing's menu and on a camera's panel, is one step of undo, and reads Arabic digits", /v:"camh"/.test(ed) && /v === "camh"\) dwCamHOpen\(\)/.test(ed) && /onclick="dwCamHOpen\(\)"/.test(dg) && /dwCamHRun = function[\s\S]{0,420}dwEdBegin\(\);\s*ch\.forEach/.test(dg) && /_dwCamHNow[\s\S]{0,260}_digitsAscii/.test(dg));
W("the numbers under a camera's fields are shown again as soon as one of them changes", /\/\^p\\\.\(h\|fov\|hpx\|circ\|rng\|tgtD\|lens\)\$\//.test(ed));

head("v346 · WORDS THAT WERE HARD TO READ");
W("the document number on a report card, the Outdoor section bars and the drawing symbols in Dark have a colour of their own", /ref-no/.test(css) && /class="[^"]*ref-no/.test(src("02-report-engine.js") + src("04-reports.js")) && /\.dw-ph>svg/.test(css) && /tr\[style\*="linear-gradient"\]>td\{background:transparent!important\}/.test(css));
};
