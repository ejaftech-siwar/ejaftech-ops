/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v343 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after tests/checks-v342.cjs.
   Areas and sites renamed together with their records (66-places.js), and the
   five ideas of 67-home.js. The app's own functions are run with small data.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v343)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 220)); };
const W = async (title, ok) => check(ok, title + " (v343)", title + " — not so", "");
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// one project that has renamed a site and an area, and people to look at it with
const SET = `const keep = {p:state.profile, pr:state.projects, d:state.daily, i:state.incidents, dv:state.devices, c:state.clients, u:state.users, q:state.quotes, dr:state.drawings, m:state.drawingMarks, t:state.tab};
  const back = () => { state.profile = keep.p; state.projects = keep.pr; state.daily = keep.d; state.incidents = keep.i; state.devices = keep.dv; state.clients = keep.c; state.users = keep.u; state.quotes = keep.q; state.drawings = keep.dr; state.drawingMarks = keep.m; state.tab = keep.t; };
  const as = (role, name, x) => { state.profile = Object.assign({uid:"u1", id:"u1", role, employeeName:name || "Nawar", name:name || "Nawar"}, x || {}); };
  const pic = "data:image/jpeg;base64,AAAA";
  state.projects = [{id:"p1", name:"Tower", areas:[{name:"Hall", was:["Zone 1"], active:true, sites:[{name:"Data Hall", was:["Server Room"], lat:36.1, lng:44, active:true}, {name:"Lobby", active:true}]}, {name:"Yard", active:true, sites:[{name:"Gate", active:true}]}]}, {id:"p2", name:"Mall", areas:[]}];
  try{ `, END = ` } finally { back(); }`;

head("v343 · AN AREA OR A SITE GETS A NEW NAME");
await T("an entry with former names gets the present ones, and nothing else in it changes", SET + `
  const r = {id:"x", project:"Tower", area:"Zone 1", areas:["Zone 1"], site:"Server Room", sites:["Server Room"], duration:4, notes:"Server Room was hot"}, p = (placePatch("daily", r) || {}).patch;
  return p && JSON.stringify(Object.keys(p).sort()) === '["area","areas","site","sites"]' && p.area === "Hall" && p.sites[0] === "Data Hall" && r.site === "Server Room";` + END);
await T("a record with the present names, or of another project, is left alone", SET + `
  return !placePatch("daily", {project:"Tower", area:"Hall", areas:["Hall"], site:"Lobby", sites:["Lobby"]}) && !placePatch("devices", {project:"Mall", area:"Zone 1", site:"Server Room"});` + END);
await T("QHSE: a draft follows, a submitted or approved record keeps the name it was issued with", SET + `
  const q = s => placePatch("qhse", {project:"Tower", site:"Zone 1 \\u203A Server Room", status:s});
  return !!q("draft") && q("draft").patch.site === "Hall \\u203A Data Hall" && !q("submitted") && !q("approved");` + END);
await T("whatever is saved later with the former name is given the present one (offline phone, import, Recycle Bin)", SET + `
  const d = placeOnSave("devices", {id:"d1", project:"Tower", area:"Zone 1", site:"Server Room", serialNumber:"S"}); return d.site === "Data Hall" && d.area === "Hall" && d.serialNumber === "S" && placeFind(state.projects[0].areas, "zone 1").name === "Hall";` + END);
{
  const a = src("05-assets.js"), p = src("66-places.js"), core = src("01-core.js"), css = src("app.css");
  await W("every area and every site has the edit button, and deleting either asks first", (a.match(/onclick="renamePlace\(/g) || []).length === 2 && (a.match(/await placeAskDelete\(/g) || []).length >= 2);
  await W("the project's new name is written in one transaction, only for the admin and only online", /runTransaction/.test(p) && /isAdmin\(\)/.test(p) && /isOffline\(\)/.test(p) && /placeOnSave\(/.test(core));
  await W("a message is never hidden behind a window that is open", /\.toast\{[^}]*z-index:100001/.test(css) && !/\.pl-x\{background:#FEE2E2/.test(css));
}

head("v343 · WHAT'S NEW, SITE PHOTOS, LAST OPENED, BOTTOM BAR, DASHBOARD");
await T("What's new: the version of this package is listed, and a person sees only what their screens hold", SET + `
  const v = Number(String(APP_BUILD).replace(/\\D/g, "")); if(HOME_NEWS[0].v !== v) return "newest entry is v" + HOME_NEWS[0].v;
  const bad = []; ["admin","hr","manager","support","it","employee"].forEach(r => { as(r); const tabs = getTabs(); HOME_NEWS.forEach(x => newsOf(x.v).forEach(y => { if(y.tab && !tabs.includes(y.tab)) bad.push(r + ": " + y.t); })); });
  as("client"); if(HOME_NEWS.some(x => newsOf(x.v).length)) bad.push("client"); as("employee"); if(newsOf(343).some(x => x.tab === "Projects")) bad.push("employee sees Projects");
  return bad.length ? bad.join("; ") : true;` + END);
await T("Site photos: an employee sees the photos of their own entries, a client those of their projects and no names, no one more than their screens", SET + `
  const im = [{data:pic}], day = "2026-12-01";
  state.daily = [{id:"a", project:"Tower", area:"Hall", areas:["Hall"], site:"Data Hall", sites:["Data Hall"], employee:"Nawar", date:day, resolutionImages:im}, {id:"b", project:"Tower", employee:"Luay", date:"2026-12-02", resolutionImages:im.concat(im)},
    {id:"c", project:"Tower, Mall", projects:["Tower","Mall"], employee:"Luay", date:"2026-12-03", resolutionImages:im}, {id:"n", project:"Mall", employee:"Luay", date:day, resolutionImages:[]}];
  state.incidents = [{id:"i", project:"Tower", site:"Gate", title:"Leak", date:day, photos:im}]; state.drawings = []; state.drawingMarks = [];
  state.clients = [{id:"cl", name:"Acme", linkedUserUid:"u1", projects:["Mall"]}];
  as("employee"); const e = galRows().map(r => r.id).join(); as("admin", "Siwar"); const a = galRows(), n = galCount("Tower", "Data Hall"), g = galCount("Tower", "Gate"); as("client", "Acme"); const c = galRows();
  return e === "a" && a.length === 5 && a[0].id === "c" && a[1].i === 1 && n === 1 && g === 1 && c.length === 1 && c[0].ps.join() === "Mall" && c[0].by === "" ? true : JSON.stringify([e, a.map(r => r.id + r.i), n, g, c.map(r => [r.ps, r.by])]);` + END);
await T("Dashboard: the default order is the one of v342 for each role; a card of a later version finds its place; the greeting cannot be put away", SET + `
  as("admin"); const store = {}, L = globalThis.localStorage || window.localStorage; homeSet("dash", null); renderDashboard(); const ad = _dash.def.join(); as("employee"); homeSet("dash", null); renderDashboard(); const em = _dash.def.join();
  as("admin"); homeSet("dash", {order:["kpi","gone","money"], hide:["money","hero"]}); const D = dashOrder(["place","hero","kpi","money","new"]); homeSet("dash", null);
  const ok = ad === "place,hero,kpi,money,stalled,field,projects,devices,hours,depts" && em === "place,hero,myday,kpi,depts";
  return !ok ? ad + " / " + em : (D.order.join() === "place,hero,kpi,money,new" || D.order.indexOf("new") > D.order.indexOf("money")) && (!homeUid() || D.hide.indexOf("hero") < 0);` + END);
await T("Bottom bar: without a choice it is the first four sections; every section off the bar is under More", SET + `
  as("admin"); homeSet("nav", null); const all = getVisibleGroups(), P = navPick(all); return P.main.length === 4 && P.main.every((x, i) => x.g === all[i].id) && P.main.length + P.rest.length === all.length && navPool(all).every(x => x.svg && x.lb);` + END);
{
  const h = src("67-home.js"), idx = src("index.html"), sw = src("sw.js"), core = src("01-core.js");
  await W("the two new files are loaded at start and kept for offline use", ["66-places.js", "67-home.js"].every(f => idx.includes("min/" + f) && sw.includes("./min/" + f)));
  await W("nothing of the five ideas is written to Firebase", !/fbSave|setDoc|updateDoc|addDoc|deleteDoc|runTransaction/.test(h));
  await W("only a kind and an id are kept of what was opened, never a name or an amount", /homeSet\("seen", \[\{k:key, id:v, at:Date\.now\(\)\}\]/.test(h));
  await W("a full photo is fetched only when it is opened or compared", !/galFull|phFull|dwFileGet/.test(h.slice(h.indexOf("function galPaint("), h.indexOf("async function galQhse("))));
  await W("Last opened: every record page and drawing tells the list", ["01-core.js", "03-dashboard-logs.js", "14-finance.js", "28-dwg-editor.js", "48-qhse.js"].every(f => /seenAdd\(/.test(src(f))) && /seenHTML\(\)/.test(core));
}
};
