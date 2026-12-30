/* GIRÊK v373 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The buttons of the bar of the 3D view: what they do is put on them as text of
   a script, not as HTML. The browser test taps them. */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v373)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 900));
const run = code => { try{ return vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(x){ return "ERR " + (x && x.stack || x); } };
const T = (title, code) => { const r = run(code); W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v373 · THE BUTTONS OF THE 3D BAR");
T("what jsArg writes for HTML comes back as the same script, whatever is in the value", `
  const bad = ["sy:air:open", "", "a \\"b\\" 'c'", "<b>&amp;&quot;</b>", "\u0643\u0627\u0645\u064A\u0631\u0627 & 'x'", "back\\\\slash", "line\\nline"].filter(v => { let got; try{ got = new Function("f", "return f(" + "x".slice(1) + _dvAct(jsArg(v)) + ")")(x => x); }catch(e){ got = e; } return got !== v; });
  return bad.length ? JSON.stringify(bad) : true;`);
T("a handler written in plain quotes is left as it is", `return ["dvLook('lite')", "dvTab(\\"sim\\")", "a && b < c"].every(f => _dvAct(f) === f);`);
W("the bar puts every handler through it", /setAttribute\("onclick", _dvAct\(f\)\)/.test(read("93-dwg-view3.js")) && !/setAttribute\("onclick", f\)/.test(read("93-dwg-view3.js")));
W("no other button is given a handler written for HTML", ["94-dwg-show3.js", "95-dwg-build3.js", "99-dwg-sim-air.js", "119-dwg-drive.js"].filter(exists).every(f => !/setAttribute\("on[a-z]+",[^;]*jsArg/.test(read(f))));
};
