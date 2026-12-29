// Girêk — a project renamed in a real browser, on the Firebase EMULATOR (v359).
// Invented people and records only. It never touches the real project.
//   Start the emulator as written in tests/rules-test.mjs, then:  node tests/rename-test.mjs   (it empties the emulator first)
// It signs in as an admin and as a client, renames a project with a record in every list, cuts the rename short,
// finishes it after a reload, and gives the former name back.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), pw = require("playwright"), ROOT = path.resolve("."), P = "girek-test", H = "http://127.0.0.1:8085", R = `projects/${P}/databases/(default)/documents`;
const J = {"Content-Type":"application/json"}, OWN = {...J, Authorization:"Bearer owner"}, A = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const v = x => typeof x === "string" ? {stringValue:x} : typeof x === "boolean" ? {booleanValue:x} : typeof x === "number" ? {doubleValue:x} : Array.isArray(x) ? {arrayValue:{values:x.map(v)}} : {mapValue:{fields:f(x)}}, f = o => Object.fromEntries(Object.entries(o).map(([k, y]) => [k, v(y)]));
const un = x => "arrayValue" in x ? (x.arrayValue.values || []).map(un) : "mapValue" in x ? uf(x.mapValue.fields || {}) : "integerValue" in x ? Number(x.integerValue) : Object.values(x)[0], uf = o => Object.fromEntries(Object.entries(o).map(([k, y]) => [k, un(y)]));
const put = async (c, id, o) => { const r = await fetch(`${H}/v1/${R}/${c}/${id}`, {method:"PATCH", headers:OWN, body:JSON.stringify({fields:f(o)})}); if(!r.ok) throw new Error(c + " " + await r.text()); };
const list = async c => ((await (await fetch(`${H}/v1/${R}/${c}?pageSize=300`, {headers:OWN})).json()).documents || []).map(d => ({id:d.name.split("/").pop(), ...uf(d.fields || {})}));
await fetch(`${H}/emulator/v1/${R}`, {method:"DELETE", headers:OWN}); await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${P}/accounts`, {method:"DELETE", headers:OWN});
const U = {}; for(const k of ["admin", "client"]) U[k] = (await (await fetch(A + "/accounts:signUp?key=x", {method:"POST", headers:J, body:JSON.stringify({email:k + "@x.io", password:"Passw0rd!", returnSecureToken:true})})).json()).localId;
await put("users", U.admin, {name:"Boss", email:"admin@x.io", role:"admin", employeeName:"Boss"});
await put("users", U.client, {name:"Acme", email:"client@x.io", role:"client", clientId:"c1", clientProjects:["Tower", "Mall"]});
const O = "Tower", day = new Date().toISOString().slice(0, 10);
const REC = {devices:{serialNumber:"S1"}, pmSchedules:{title:"PM", freqDays:30, startDate:day}, incidents:{title:"I", date:day}, clientRequests:{title:"R", clientId:"c1", status:"new", createdAt:day}, deviceEditSuggestions:{clientId:"c1", status:"pending"}, quotes:{title:"Q", status:"accepted"},
  variations:{title:"V"}, invoices:{title:"N", status:"paid"}, expenses:{amount:5}, risks:{title:"K"}, drawings:{title:"D", updatedAt:"2026-12-01T00:00:00.000Z"}, qhse:{kind:"ptw", status:"approved"}, materialRequests:{status:"received", byUid:"zz"}, reportLog:{refNo:"X-1"}};
const DB = {departments:{e:{name:"Security"}}, projects:{t:{name:O, dept:"Security", contractValue:900, codes:["C1"]}, m:{name:"Mall", dept:"Security"}}, clients:{c1:{name:"ACME", linkedUserUid:U.client, linkedUserEmail:"client@x.io", projects:[O, "Mall"]}},
  daily:{old:{project:O, employee:"Boss", date:"2025-02-01", duration:3, approval:"approved"}}, overtime:{o:{project:O, employee:"Boss", date:day, hours:2}},
  travel:{s:{project:"Tower, Mall", projects:[O, "Mall"], projectAlloc:{Tower:3, Mall:2}, projectCodes:{Tower:"C1"}, employee:"Boss", date:day, days:5}},
  advances:{a:{project:"Tower \u00b7 Mall", projects:[O, "Mall"], employee:"Boss", date:day, usd:10}}, expenseReports:{x:{projects:[O], lines:[{project:O, desc:"a"}, {project:"Mall", desc:"b"}], employee:"Boss", status:"approved", date:day}},
  savedReports:{r:{kind:"project", title:"Tower \u2014 " + day, state:{_prj:{project:O, date:day}}, date:day}}};
for(let i = 0; i < 40; i++) DB.daily["n" + i] = {project:O, employee:"Boss", date:day, duration:1, approval:"submitted"};
for(const c in REC) DB[c] = {z:{project:O, ...REC[c]}};
for(const c in DB) for(const id in DB[c]) await put(c, id, DB[c][id]);

const TY = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".png":"image/png", ".woff2":"font/woff2"};
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname), p = path.join(ROOT, u === "/" ? "index.html" : u);
  if(u === "/sw.js" || !p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ s.writeHead(404); return s.end(); }
  let b = fs.readFileSync(p);
  if(u === "/firebase-init.js") b = String(b).replace('projectId: "ejaftech-hr"', `projectId: "${P}"`).replace("const auth = getAuth(app);", 'const auth = getAuth(app); authMod.connectAuthEmulator(auth, "http://127.0.0.1:9099", {disableWarnings:true});')
    .replace("  // v356: a second sign-in", '  fsMod.connectFirestoreEmulator(db, "127.0.0.1", 8085);\n  // v356: a second sign-in');
  s.writeHead(200, {"Content-Type":TY[path.extname(p)] || "application/octet-stream", "Cache-Control":"no-store"}); s.end(b); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${server.address().port}/`;
let bad = 0; const ok = (c, t, w) => { console.log((c ? "  \u2713 " : "  \u2717 ") + t + (c || w === undefined ? "" : " \u2014 " + JSON.stringify(w).slice(0, 700))); if(!c) bad++; };
const br = await pw.chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}), errs = [];
const open = async who => { const c = await br.newContext({viewport:{width:390, height:844}, serviceWorkers:"block"}), p = await c.newPage(); p.on("pageerror", e => errs.push(who + ": " + e.message));
  await p.goto(base + "index.html"); await p.fill("#loginEmail", who + "@x.io"); await p.fill("#loginPass", "Passw0rd!"); await p.press("#loginPass", "Enter"); return p; };
const ready = p => p.waitForFunction(() => state.initialized && state.projects.length && window._loadedCols && _loadedCols.has("clients") && (isClient() || !_prjNotReady()), null, {timeout:40000});
const shot = (p, n) => process.env.SHOTS ? p.screenshot({path:path.join(process.env.SHOTS, n + ".png")}) : null;
const count = async n => { let k = 0; for(const c of Object.keys(DB)) if(!["projects", "clients", "departments"].includes(c)) for(const r of await list(c)) if(new RegExp(`"${n}("|, | \u00b7 | \u2014 )`).test(JSON.stringify(r))) k++; return k; };
const rename = async (p, id, name) => { await p.evaluate(() => { window._projView = "list"; switchTab("Projects"); }); await p.evaluate(i => editProj(i), id); await p.fill('input[placeholder="e.g. New Project"]', name); await p.click("button:has-text('Update')"); };
const ask = p => p.waitForSelector(".ui-dlg-wrap.in", {timeout:20000}), yes = p => p.locator(".ui-dlg-wrap.in button", {hasText:/^Rename$/}).click();
const quiet = p => p.waitForFunction(() => !_prjBusy, null, {timeout:60000});

try{
const [ad, cl] = await Promise.all([open("admin"), open("client")]); await Promise.all([ready(ad), ready(cl)]);
const total = await count(O); console.log(`A RENAME (${total} records)`);
await rename(ad, "t", "mall"); await new Promise(r => setTimeout(r, 600)); ok((await list("projects")).find(x => x.id === "t").name === O && !await ad.$(".ui-dlg-wrap.in"), "a name another project has is refused");
await rename(ad, "t", "Erbil Tower"); await ask(ad); const said = await ad.innerText(".ui-dlg-wrap.in"); await shot(ad, "1-question");
ok(said.includes(`${total} records`) && /Daily Log: 41/.test(said) && /Saved reports: 1/.test(said) && /QHSE: 1/.test(said) && /ACME/.test(said), "the question counts every list and names the client", said);
await cl.evaluate(() => { window._w = []; window._wt = setInterval(() => { if(state.initialized) _w.push([state.projects.some(p => /Tower/.test(p.name)), state.daily.length, state.devices.length]); }, 40); });
await yes(ad); await quiet(ad); await ad.waitForTimeout(700); await shot(ad, "2-done");
const all = {}; for(const c in DB) all[c] = await list(c);
ok(await count(O) === 0 && await count("Erbil Tower") === total, "every record carries the new name, none the old one", [await count(O), await count("Erbil Tower")]);
const t = all.projects.find(x => x.id === "t"), s = all.travel[0], u = (await list("users")).find(x => x.id === U.client);
ok(t.name === "Erbil Tower" && t.was.join() === O && !("moving" in t) && t.contractValue === 900 && t.codes.join() === "C1", "the project remembers its former name, keeps its contract and codes, and is not marked any more", t);
ok(s.project === "Erbil Tower, Mall" && s.projectAlloc["Erbil Tower"] === 3 && s.projectAlloc.Mall === 2 && s.projectCodes["Erbil Tower"] === "C1" && s.days === 5, "a shared trip keeps its days and its code", s);
ok(all.advances[0].project === "Erbil Tower \u00b7 Mall" && all.expenseReports[0].lines[0].project === "Erbil Tower" && all.expenseReports[0].status === "approved" && all.savedReports[0].state._prj.project === "Erbil Tower" && all.savedReports[0].state._prj.date === day && all.drawings[0].updatedAt === REC.drawings.updatedAt, "advances, claims, reports and drawings changed only in the name");
ok(all.clients[0].projects.join() === "Erbil Tower,Mall" && u.clientProjects.join() === "Erbil Tower,Mall", "the client holds the new name only", [all.clients[0].projects, u.clientProjects]);
await ready(cl); await cl.waitForTimeout(1500);
const w = await cl.evaluate(() => { clearInterval(_wt); return {n:_w.length, gone:_w.filter(x => !x[0]).length, last:_w[_w.length - 1], names:state.projects.map(p => p.name).sort().join()}; });
ok(w.names === "Erbil Tower,Mall" && w.last[1] === 41 && w.last[2] === 1 && w.gone === 0, "the client's phone never lost the project, and holds all its entries", w);

console.log("CUT SHORT, THEN FINISHED");
await ad.evaluate(() => { const o = window.__fb.updateDoc; let n = 0; window.__fb.updateDoc = (r, ...a) => r.parent.id !== "clients" && r.parent.id !== "users" && ++n > 12 ? new Promise(() => {}) : o(r, ...a); });
await rename(ad, "t", "Tower North"); await ask(ad); await yes(ad); await ad.waitForFunction(() => state.projects.some(p => p.name === "Tower North" && p.moving), null, {timeout:20000}); await ad.waitForTimeout(1500);
await ad.reload(); await ready(ad); await ad.evaluate(() => { window._projView = "list"; switchTab("Projects"); }); await ad.waitForTimeout(500); await shot(ad, "3-finish");
const half = await count("Erbil Tower"), c2 = (await list("clients"))[0].projects.join();
ok(half > 0 && half < total && c2 === "Erbil Tower,Tower North,Mall", "stopped half way: the client holds both names", [half, c2]);
ok(await ad.isVisible(".plc-left button"), "after opening the app again, Projects shows Finish");
await put("daily", "late", {project:O, employee:"Boss", date:day, duration:1, approval:"submitted"});       // the first name, from a phone that was offline
await ad.waitForFunction(() => state.daily.some(r => r.id === "late")); await ad.click(".plc-left button"); await quiet(ad); await ad.waitForTimeout(500);
ok(await count("Erbil Tower") === 0 && await count(O) === 0 && await count("Tower North") === total + 1, "Finish moves the rest, and a late record with the first name", [await count("Erbil Tower"), await count(O), await count("Tower North")]);
ok((await list("clients"))[0].projects.join() === "Tower North,Mall" && !("moving" in (await list("projects")).find(x => x.id === "t")) && !await ad.$(".plc-left"), "the mark and the client's old name are gone");
ok(await ad.evaluate(async () => { await fbSave("incidents", {id:"new", title:"x", project:"Tower"}); return state.incidents.length; }) && (await list("incidents")).find(x => x.id === "new").project === "Tower North", "what is saved later with a former name gets the present one");
await rename(ad, "t", O); await ask(ad); await yes(ad); await quiet(ad); await ad.waitForTimeout(700);
const b = (await list("projects")).find(x => x.id === "t"); ok(b.name === O && !b.was.includes(O) && await count(O) === total + 2 && await count("Tower North") === 0, "the former name can be given back", [b, await count(O)]);
await ad.evaluate(() => { projNew("Security"); projForm.name = "Erbil Tower"; saveProj(); }); await ask(ad); ok(/former name/.test(await ad.innerText(".ui-dlg-wrap.in")), "a new project with a former name asks first");
await ad.locator(".ui-dlg-wrap.in button", {hasText:/^Use it$/}).click(); await ad.waitForFunction(() => state.projects.length === 3); await ad.waitForTimeout(500);
ok(!(await list("projects")).find(x => x.id === "t").was.includes("Erbil Tower"), "and the name then belongs to the new one");
const fin = await count(O); await ad.context().setOffline(true); await rename(ad, "t", "Nope"); await ad.waitForTimeout(500); ok(!await ad.$(".ui-dlg-wrap.in") && fin === total + 2, "without a connection nothing starts");
}catch(e){ bad++; console.log("  \u2717 " + (e && e.stack || e)); }
ok(!errs.length, "no JavaScript error", errs);
await br.close(); server.close(); console.log(bad ? `\n${bad} failed` : "\nAll passed"); process.exit(bad ? 1 : 0);
