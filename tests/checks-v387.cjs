/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v387 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The buttons of a window stay in sight on a phone. What lies where can only
   be seen in a browser: tests/tools/reach.js looks at every window that the
   tours, the pictures and tests/back-test.mjs open, and tests/browser-test.mjs
   at "Import PDF" with a file of fourteen pages on a low screen. Here: that the
   windows are built so that it can work, and that those tools really look.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v387)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 1600));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "", css = src("app.css").replace(/\/\*[\s\S]*?\*\//g, ""), ROOT = fs.readdirSync(".").filter(f => /^\d+-.*\.js$/.test(f));
const rule = s => { const i = css.indexOf(s + "{"); return i < 0 ? "" : css.slice(i + s.length + 1, css.indexOf("}", i)).replace(/\s+/g, ""); };

head("v387 · THE BUTTONS OF A WINDOW STAY IN SIGHT");
W("a window that keeps its parts in one box of its own passes its height on: the box is as high as the window lets it be, and its middle rolls", /flex:11auto/.test(rule(".dw-box > div:only-child:not(.dw-body)")) && /min-height:0/.test(rule(".dw-box > div:only-child:not(.dw-body)")) && /flex-direction:column/.test(rule(".dw-box > div:only-child:not(.dw-body)")) && /overflow-y:auto/.test(rule(".dw-body")), rule(".dw-box > div:only-child:not(.dw-body)"));
{ const L = ROOT.flatMap(f => [...src(f).matchAll(/dwSheet\(`\s*<(\w+)([^>]*)>/g)].map(m => [f, m[1], m[2]])).filter(q => !/dw-hd/.test(q[2])), odd = L.filter(q => q[1] !== "div");
  W("every window of the drawings begins with its head, or is one box that holds all of it", L.length >= 1 && !odd.length, JSON.stringify(L)); }
{ const B = [[".dw-box", ".dw-body"], [".hx-box", ".hx-bd"], [".ev-box", ".ev-body"], [".pf-box", ".pf-body"], [".gs-box", ".gs-results"], [".xl-box", ".xl-prev"]].filter(([a, b]) => !/max-height/.test(rule(a)) || !/flex-direction:column/.test(rule(a)) || !/overflow(-y)?:auto/.test(rule(b)));
  W("each kind of window is no higher than the screen, and has one part that rolls", !B.length, JSON.stringify(B)); }
{ const t = src("tests/tools/tap-through.js"), a = src("tests/tools/tap-app.js"), p = src("tests/tools/pictures.js"), b = src("tests/back-test.mjs"), w = src(".github/workflows/girek-check.yml");
  W("the tours, the pictures and the test of Back look at every window they open for buttons that no finger gets to", [t, a, p, b].every(x => /gkReach\(\)/.test(x) && /gkReachLong\(\)/.test(x)) && /reach\.js/.test(src("tests/tools/run-in-app.cjs")) && /o\.far\.length/.test(w)); }
};
