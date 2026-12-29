/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v359 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   A project renamed together with its records (95-project-names.js). The whole
   rename, cut short and finished, is tried in tests/rename-test.mjs (emulator).
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v359)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 500));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ const kp = state.projects, kr = state.profile, kc = state.clients, kd = state.daily, J = x => JSON.stringify(x);
  state.profile = {uid:"u1", role:"admin", name:"Siwar"}; state.projects = [{id:"p1", name:"Tower B", was:["Tower"]}, {id:"p2", name:"Mall"}];
  try{ ${code} } finally { state.projects = kp; state.profile = kr; state.clients = kc; state.daily = kd; } })()`, ctx); }catch(x){ r = "ERR " + (x && x.stack || x); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v359 · A PROJECT GETS A NEW NAME");
await T("a record shared by two projects keeps its hours and codes, under the new name", `const d = {project:"Tower, Mall", projects:["Tower","Mall"], projectAlloc:{Tower:3, Mall:"2"}, projectCodes:{Tower:"C1"}, duration:5, notes:"Tower"}, o = prjOnSave("travel", "x", d);
  return o.project === "Tower B, Mall" && J(o.projects) === '["Tower B","Mall"]' && o.projectAlloc["Tower B"] === 3 && o.projectAlloc.Mall === "2" && !("Tower" in o.projectAlloc) && o.projectCodes["Tower B"] === "C1" && o.notes === "Tower" && d.project === "Tower, Mall" && projectRatio(o, "Tower B") === 0.6 || J(o);`);
await T("advances keep their own way of joining names, and every line of a claim follows", `const a = prjOnSave("advances", "x", {project:"Tower \\u00b7 Mall", projects:["Tower","Mall"]}), c = prjOnSave("expenseReports", "x", {projects:["Mall"], lines:[{project:"Tower", desc:"a"}, {project:"Mall"}, {project:""}]});
  return a.project === "Tower B \\u00b7 Mall" && c.lines[0].project === "Tower B" && c.lines[0].desc === "a" && c.lines[1].project === "Mall" && c.lines[2].project === "" && !c.project || J([a, c]);`);
await T("a saved report follows in its form and in front of its title, and nothing else of it is written", `const p = prjPatch("savedReports", {title:"Tower \\u2014 Gate \\u2014 2026-12-01", state:{_prj:{project:"Tower", notes:"n"}, _prjRisks:[{project:"Tower"}]}}, prjNow);
  return J(p) === J({"state._prj.project":"Tower B", title:"Tower B \\u2014 Gate \\u2014 2026-12-01"}) || J(p);`);
await T("a record with the present name, of another project, or without one is left as it is", `return ["Tower B", "Mall", "tower", "", "Tower 2"].every(n => { const d = {project:n}; return prjOnSave("devices", "x", d) === d; }) && prjOnSave("leaves", "x", {project:"Tower"}).project === "Tower";`);
await T("a present name wins over a former one, and a name two projects had is left alone", `const d = {project:"Tower"}; state.projects = [{id:"p1", name:"B", was:["Tower"]}, {id:"p3", name:"Tower"}]; const a = prjOnSave("daily", "x", d) === d;
  state.projects = [{id:"p1", name:"B", was:["Tower"]}, {id:"p3", name:"C", was:["Tower"]}]; return a && prjOnSave("daily", "x", d) === d && prjFind("tower") === null;`);
await T("an older copy of the project does not bring its former name back", `const o = prjOnSave("projects", "p1", {name:"Tower", dept:"X"}), n = prjOnSave("projects", "p2", {name:"Tower"}); return o.name === "Tower B" && J(o.was) === '["Tower"]' && o.dept === "X" && n.name === "Tower" || J([o, n]);`);
await T("a client holds both names while the records move, and only the new one afterwards", `const c = {name:"ACME", projects:["Tower","Mall"]}, after = prjOnSave("clients", "c", c).projects; state.projects = [{id:"p1", name:"Tower B", was:["Tower"], moving:true}, {id:"p2", name:"Mall"}]; const during = prjOnSave("clients", "c", c).projects;
  return J(after) === '["Tower B","Mall"]' && J(during) === '["Tower","Tower B","Mall"]' || J([after, during]);`);
await T("a draft brought back takes the new name, with the parts kept for each project", `const f = placeFixForm({project:"Tower, Mall", projects:["Tower","Mall"], projectAlloc:{Tower:"1"}, projBlocks:{Tower:{areas:[], sites:[]}, Mall:{}}, _allocTyped:{Tower:true}});
  return f.project === "Tower B, Mall" && !!f.projBlocks["Tower B"] && !f.projBlocks.Tower && f._allocTyped["Tower B"] === true || J(f);`);
await T("what is left of a rename is found: a mark, a late record, a client", `state.daily = [{id:"d", project:"Tower"}, {id:"e", project:"Mall"}]; state.clients = [{id:"c", projects:["Tower"]}]; const L = prjLeft().map(x => x.p.id + x.n).join(); state.daily = []; state.clients = []; const none = prjLeft().length; state.projects = [{id:"p1", name:"Tower B", moving:true}];
  return L === "p12" && none === 0 && prjLeft().length === 1 && /projFinish\\(/.test(prjLeftBar()) || L + none;`);
await T("a file with a former name finds the renamed project", `return prjFind("TOWER").id === "p1" && prjFind("tower b").id === "p1" && prjFind("x") === null;`);
{
  const p = src("95-project-names.js"), d = src("06-database.js"), core = src("01-core.js"), rules = src("firestore-rules-v74.rules");
  W("the client gets the new name first, the project next, and the old name goes last", p.indexOf("_prjClients([p0.name, old], name, true)") > 0 && p.indexOf("_prjClients([p0.name, old], name, true)") < p.indexOf("tx.update(ref, {name, was, moving:true})") && /if\(left\) return \{done, left\};\s*await _prjClients\(names, name, false\)/.test(p));
  W("the refusal is gone, and saves and restores pass through the new names", /projRename\(id, cleanName\)/.test(d) && !/the name was kept/.test(d) && /prjOnSave\(col,id,data\)/.test(core) && /prjOnSave\(col, id, data\)/.test(src("07-instructions.js")));
  const cols = [...p.matchAll(/\{col:"(\w+)"/g)].map(m => m[1]);
  W("every list a rename writes has a rule in v74", cols.length === 20 && cols.every(c => rules.includes(`match /${c}/{`)), cols.join());
  W("the new file is loaded at start and kept for offline use", src("index.html").includes("min/95-project-names.js") && src("sw.js").includes("./min/95-project-names.js"));
}
};
