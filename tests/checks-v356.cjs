/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v356 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The rules v74, what each account loads, and a delete that keeps its copy.
   What the rules really allow is tried in tests/rules-test.mjs (Firebase emulator).
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v356)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 500));
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${code} })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const bare = s => s.split("\n").map(l => l.replace(/\s*\/\/.*$/, "").trim()).filter(Boolean).join("\n");
const r = src("firestore-rules-v74.rules"), old = src("firestore-rules-v73.rules"), code = bare(r);
const blk = (t, n) => (bare(t).match(new RegExp("match /" + n + "/\\{\\w+\\} \\{[\\s\\S]*?\\n\\}")) || [""])[0];

head("v356 · RULES v74");
W("a sign-in alone opens nothing: only one's own profile and a client's live page need no profile", r.length > 1000 && !/isAuth\(/.test(code)
  && (code.match(/request\.auth != null/g) || []).length === 3 && (code.match(/if true;/g) || []).length === 1, (code.match(/request\.auth != null/g) || []).length);
W("drawings, QHSE, evaluations, material requests and live pages keep the rules of v73, which stays as the rollback",
  ["drawings", "drawingFiles", "drawingMarks", "qhse", "qhseFiles", "evaluations", "evalSelf", "materialRequests", "publicShares"].every(n => blk(r, n) && blk(r, n) === blk(old, n)));
W("the braces of the rules close", (code.match(/\{/g) || []).length === (code.match(/\}/g) || []).length);

head("v356 · WHAT EACH ACCOUNT LOADS");
await T("a client asks for its own company, by its record and its projects", `const p = {uid:"u", role:"Client ", clientId:"c1", clientProjects:["A", "B"]}, q = c => JSON.stringify(syncPlanFor(c, p));
  return q("clients") === '[{"id":"c1"}]' && q("projects") === '[{"w":["name","==","A"]},{"w":["name","==","B"]}]' && q("clientRequests") === '[{"w":["clientId","==","c1"]}]'
    && syncPlanFor("daily", p).length === 4 && q("tasks") === "[]" && q("incidents") === "[]" && q("notifications") === '[{"w":["toUid","==","u"]}]' || q("projects");`);
await T("a client that is linked to nothing asks for nothing", `const p = {uid:"u", role:"client"}; return ["clients", "clientPermissions", "projects", "devices", "daily", "clientRequests", "deviceEditSuggestions"].every(c => syncPlanFor(c, p).length === 0);`);
await T("the staff load their lists whole, and only their own notifications; an admin all of them", `const e = {uid:"u", role:"employee"}; return syncPlanFor("daily", e) === null && syncPlanFor("projects", e) === null
  && syncPlanFor("notifications", e).length === 1 && syncPlanFor("notifications", {uid:"a", role:"admin"}) === null;`);
await T("a client's account gets its record and projects, loses them when unlinked, and is left alone when they are right", `const C = [{id:"c1", name:"ACME", linkedUserEmail:"A@x.io", projects:["P1", "P2"]}, {id:"c2", name:"Beta", linkedUserUid:"u2", projects:["P3"]}];
  const w = clientAccessWants([{id:"u1", role:"client", email:"a@x.io"}, {id:"u2", role:"client", clientId:"c2", clientProjects:["P3"]}, {id:"u3", role:"client", clientId:"c1", clientProjects:["P1"]}, {id:"u4", role:"employee", email:"a@x.io"}], C);
  return JSON.stringify(w) === '[{"id":"u1","patch":{"clientId":"c1","clientProjects":["P1","P2"]}},{"id":"u3","patch":{"clientId":"","clientProjects":[]}}]' || JSON.stringify(w);`);

W("a new account is made on a sign-in of its own, so the admin stays signed in", /secondAuth = \(\) => auth2/.test(src("firebase-init.js")) && /if\(own\) signOut\(own\)/.test(src("06-database.js")));

head("v356 · A DELETE KEEPS ITS COPY");
const DEL = `const kF = window.__fb, kT = globalThis.toast, kC = globalThis.uiConfirm; let del = 0, bin = 0, said = "", asked = 0;
  const run = async (data, binFails, yes) => { del = bin = asked = 0; said = ""; globalThis.toast = window.toast = m => { said = String(m); }; globalThis.uiConfirm = window.uiConfirm = async () => { asked++; return yes; };
    window.__fb = {db:{}, doc:(d, c, i) => ({c, i}), getDoc:async () => ({exists:() => true, data:() => data}), deleteDoc:async () => { del++; }, setDoc:async () => { bin++; if(binFails) throw new Error("no"); }}; return fbDelete("daily", "x"); };
  try{ `, DE = ` } finally { window.__fb = kF; globalThis.toast = window.toast = kT; globalThis.uiConfirm = window.uiConfirm = kC; }`;
await T("a copy that cannot be kept stops the delete, and it says so", DEL + `const h = await run({a:1}, true); return !h && bin === 1 && del === 0 && /Not deleted/.test(said) || JSON.stringify([h, bin, del, said]);` + DE);
await T("an ordinary delete is as it was", DEL + `const h = await run({a:1}, false); return !!h && bin === 1 && del === 1 && !asked || JSON.stringify([h, bin, del]);` + DE);
await T("a record too large for the bin is deleted only when the person says so", DEL + `const big = {p:"x".repeat(1045000)}; const a = await run(big, false, false), d1 = del, b = await run(big, false, true); return !a && d1 === 0 && !!b && del === 1 && bin === 0 && asked === 1 || JSON.stringify([a, d1, b, del, bin]);` + DE);
};
