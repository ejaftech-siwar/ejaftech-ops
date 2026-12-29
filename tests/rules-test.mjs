// Girêk — what firestore-rules-v74.rules really allow (v356).
// Runs on the Firebase EMULATOR only, with invented people. It never touches the real project.
//   1. In an empty folder: npm i firebase-tools@13, copy firestore-rules-v74.rules there as firestore.rules, and firebase.json:
//      {"firestore":{"rules":"firestore.rules"},"emulators":{"auth":{"port":9099},"firestore":{"port":8085},"ui":{"enabled":false}}}
//   2. npx firebase emulators:start --project girek-test --only firestore,auth
//   3. node tests/rules-test.mjs            (it empties the emulator first)
const P = process.env.GIREK_EMU_PROJECT || "girek-test", HOST = "http://127.0.0.1:8085", R = `projects/${P}/databases/(default)/documents`;
const F = `${HOST}/v1/${R}`, A = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1", J = {"Content-Type":"application/json"}, OWN = {...J, Authorization:"Bearer owner"};
const v = x => typeof x === "string" ? {stringValue:x} : typeof x === "boolean" ? {booleanValue:x} : typeof x === "number" ? {integerValue:String(x)} : Array.isArray(x) ? {arrayValue:{values:x.map(v)}} : {mapValue:{fields:f(x)}};
const f = o => Object.fromEntries(Object.entries(o).map(([k, y]) => [k, v(y)]));
await fetch(`${HOST}/emulator/v1/${R}`, {method:"DELETE", headers:OWN});
await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${P}/accounts`, {method:"DELETE", headers:OWN});
const T = {}, U = {}, H = w => w ? {...J, Authorization:"Bearer " + T[w]} : J;
const put = (c, id, o) => fetch(`${F}/${c}/${id}`, {method:"PATCH", headers:OWN, body:JSON.stringify({fields:f(o)})}).then(r => { if(!r.ok) throw new Error("seed " + c); });
const PEOPLE = {admin:{role:"admin", employeeName:"Boss"}, hr:{role:"hr", employeeName:"Hana"}, ali:{role:"employee", employeeName:"Ali"}, omar:{role:"employee", employeeName:"Omar"}, fin:{role:"employee", employeeName:"Fin", canAnalytics:true},
  cad:{role:"employee", employeeName:"Cad", canDrawings:true}, ca:{role:"client", clientId:"A", clientProjects:["PA", "PA2"]}, cb:{role:"client", clientId:"B", clientProjects:["PB"]}, cx:{role:"client"}, stranger:null};
for(const k in PEOPLE){
  const r = await (await fetch(A + "/accounts:signUp?key=x", {method:"POST", headers:J, body:JSON.stringify({email:k + "@x.io", password:"Passw0rd!", returnSecureToken:true})})).json();
  T[k] = r.idToken; U[k] = r.localId; if(PEOPLE[k]) await put("users", U[k], {name:k, email:k + "@x.io", ...PEOPLE[k]});
}
const SEED = {
  daily:{a:{project:"PA", employee:"Ali", createdBy:U.ali, date:"2026-12-01"}, b:{project:"PB", employee:"Ali", createdBy:U.ali, date:"2026-12-01"}, s:{project:"PA, PB", projects:["PA", "PB"], employee:"Ali", createdBy:U.omar, date:"2026-12-02"}},
  projects:{pa:{name:"PA"}, pb:{name:"PB"}}, devices:{va:{project:"PA"}, vb:{project:"PB"}}, clients:{A:{name:"A"}, B:{name:"B"}}, clientPermissions:{A:{x:1}, B:{x:1}},
  clientRequests:{ra:{clientId:"A", status:"new"}, rb:{clientId:"B", status:"new"}}, deviceEditSuggestions:{ga:{clientId:"A", status:"pending"}, gb:{clientId:"B", status:"pending"}},
  tasks:{t1:{assignedToUid:U.ali, assignedByUid:U.hr, title:"x"}, t2:{assignedToUid:U.ali, assignedByUid:U.hr, title:"x"}}, notifications:{na:{toUid:U.ali, read:false}, nc:{toUid:U.ca, read:false}},
  overtime:{oa:{employee:"Ali ", hours:2}, oo:{employee:"Omar", hours:2}}, travel:{ta:{employee:"Ali", days:1}, to:{employee:"Omar", days:1}}, leaves:{la:{employee:"Ali"}, lo:{employee:"Omar"}},
  expenseReports:{ed:{employee:"Ali", status:"draft"}, er:{employee:"Ali", status:"rejected"}, ea:{employee:"Ali", status:"approved"}, ep:{employee:"Ali", status:"paid"}, eo:{employee:"Omar", status:"submitted"}},
  incidents:{i:{title:"x"}}, settings:{email:{enabled:true}}, savedReports:{q:{kind:"x"}}, waContacts:{w:{name:"x"}}, emailContacts:{w:{name:"x"}}, locations:{l:{name:"x"}}, reportLog:{g:{project:"PB"}}, reportCounters:{n:{n:1}}, advances:{d:{employee:"Ali"}},
  drawings:{d1:{title:"x"}}, drawingMarks:{d1_pn_1:{did:"d1", iid:"pn_1", pn:1}}, requestStatuses:{r:{name:"x"}}, pmSchedules:{p:{project:"PB"}}};
for(const c in SEED) for(const id in SEED[c]) await put(c, id, SEED[c][id]);
const get = (w, p) => fetch(`${F}/${p}`, {headers:H(w)}).then(r => r.status !== 403);
const query = async (w, c, q) => {
  const where = q && {fieldFilter:{field:{fieldPath:q[0]}, op:{"==":"EQUAL", "in":"IN", has:"ARRAY_CONTAINS"}[q[1]], value:v(q[2])}};
  const r = await fetch(`${F}:runQuery`, {method:"POST", headers:H(w), body:JSON.stringify({structuredQuery:{from:[{collectionId:c}], ...(where ? {where} : {})}})}); if(!r.ok) return false;
  return (await r.json()).filter(x => x.document).map(x => x.document.name.split("/").pop()).sort().join() || "none";
};
const set = (w, p, o, mask) => fetch(`${F}/${p}` + (mask ? "?" + Object.keys(o).map(k => "updateMask.fieldPaths=" + k).join("&") : ""), {method:"PATCH", headers:H(w), body:JSON.stringify({fields:f(o)})}).then(r => r.ok);
const edit = (w, p, o) => set(w, p, o, true), del = (w, p) => fetch(`${F}/${p}`, {method:"DELETE", headers:H(w)}).then(r => r.ok);
let ok = 0, bad = 0; const is = async (t, got, want) => { const g = await got; if(g === want){ ok++; console.log("  ✓ " + t); } else { bad++; console.log(`  ✗ ${t}: ${g}, expected ${want}`); } };
const ALL = Object.keys(SEED).concat("users", "trash", "invoices", "qhse", "publicShares", "workTasks", "techStatuses", "branches");

console.log("AN ACCOUNT WITHOUT A PROFILE");
for(const c of ALL) await is("reads no " + c, query("stranger", c), false);
await is("may ask whether it has a profile", get("stranger", "users/" + U.stranger), true);
await is("cannot make itself one", set("stranger", "users/" + U.stranger, {role:"admin"}), false);
for(const p of ["tasks/t1", "notifications/na", "clientRequests/ra"]) await is("deletes no " + p, del("stranger", p), false);
for(const c of ["tasks", "notifications", "clientRequests", "trash", "reportLog", "reportCounters", "pushTokens"]) await is("writes no " + c, set("stranger", `${c}/${c === "pushTokens" ? U.stranger : "zz"}`, {clientId:"A"}), false);

console.log("A CLIENT");
await is("its work entries", query("ca", "daily", ["project", "==", "PA"]), "a");
await is("entries it shares", query("ca", "daily", ["projects", "has", "PA"]), "s");
await is("a project of its own without entries", query("ca", "daily", ["project", "==", "PA2"]), "none");
await is("its project", query("ca", "projects", ["name", "==", "PA"]), "pa");
await is("its devices", query("ca", "devices", ["project", "==", "PA"]), "va");
await is("its record", get("ca", "clients/A"), true); await is("its permissions", get("ca", "clientPermissions/A"), true);
await is("its requests", query("ca", "clientRequests", ["clientId", "==", "A"]), "ra");
await is("its suggestions", query("ca", "deviceEditSuggestions", ["clientId", "==", "A"]), "ga");
await is("its notifications", query("ca", "notifications", ["toUid", "==", U.ca]), "nc");
await is("the staff it notifies, and no other client", query("ca", "users", ["role", "in", ["admin", "owner", "hr", "manager", "support", "it", "employee"]]), [U.admin, U.hr, U.ali, U.omar, U.fin, U.cad].sort().join());
for(const c of ["settings", "emailContacts", "requestStatuses"]) await is("reads " + c, query("ca", c).then(x => x !== false), true);
for(const [c, q] of [["daily", ["project", "==", "PB"]], ["daily", ["projects", "has", "PB"]], ["projects", ["name", "==", "PB"]], ["devices", ["project", "==", "PB"]], ["clientRequests", ["clientId", "==", "B"]], ["deviceEditSuggestions", ["clientId", "==", "B"]], ["notifications", ["toUid", "==", U.ali]], ["users", ["role", "==", "client"]]]) await is(`not ${c} of ${q[2]}`, query("ca", c, q), false);
for(const c of ["daily", "projects", "devices", "users", "clients", "clientRequests", "tasks", "notifications", "incidents", "savedReports", "waContacts", "locations", "pmSchedules", "reportLog", "overtime", "advances", "drawings"]) await is("not the whole of " + c, query("ca", c), false);
await is("not another client's record", get("ca", "clients/B"), false); await is("not another client's account", get("ca", "users/" + U.cb), false);
await is("sends its own request", set("ca", "clientRequests/n1", {clientId:"A", createdBy:U.ca, title:"x"}), true);
await is("not in another's name", set("ca", "clientRequests/n2", {clientId:"B", createdBy:U.ca, title:"x"}), false);
await is("sends its own suggestion", set("ca", "deviceEditSuggestions/n1", {clientId:"A", status:"pending"}), true);
await is("not an approved one", set("ca", "deviceEditSuggestions/n2", {clientId:"A", status:"approved"}), false);
await is("notifies the staff", set("ca", "notifications/n1", {toUid:U.admin, read:false}), true);
await is("logs its export", set("ca", "reportLog/n1", {project:"PA"}), true); await is("takes a report number", set("ca", "reportCounters/n", {n:2}), true);
await is("marks its notice read", edit("ca", "notifications/nc", {read:true}), true);
for(const [p, o] of [["tasks/t1", {title:"y"}], ["clientRequests/rb", {status:"y"}], ["clientRequests/ra", {status:"y"}], ["notifications/na", {read:true}], ["daily/a", {duration:9}], ["users/" + U.ca, {clientId:"B"}], ["users/" + U.ca, {clientProjects:["PB"]}]]) await is("cannot change " + p.split("/")[0] + " " + Object.keys(o), edit("ca", p, o), false);
for(const p of ["tasks/t1", "clientRequests/rb", "notifications/na", "daily/a"]) await is("cannot delete " + p, del("ca", p), false);
await is("a client linked to nothing reads no entries", query("cx", "daily", ["project", "==", "PA"]), false); await is("and no requests without a client", query("cx", "clientRequests", ["clientId", "==", ""]), false);

console.log("AN EMPLOYEE");
for(const c of ["daily", "projects", "devices", "users", "clients", "clientRequests", "tasks", "incidents", "locations", "overtime", "leaves", "expenseReports", "pmSchedules"]) await is("reads " + c, query("ali", c).then(x => x !== false), true);
await is("own notifications", query("ali", "notifications", ["toUid", "==", U.ali]), "na"); await is("not everybody's", query("ali", "notifications"), false);
for(const [c, own, other] of [["overtime", "oa", "oo"], ["travel", "ta", "to"], ["leaves", "la", "lo"]]){
  await is(`adds own ${c}`, set("ali", `${c}/x1`, {employee:"Ali"}), true); await is(`not for another`, set("ali", `${c}/x2`, {employee:"Omar"}), false);
  await is(`edits own ${c}`, edit("ali", `${c}/${own}`, {hours:3}), true); await is("not another's", edit("ali", `${c}/${other}`, {hours:99}), false);
  await is("nor hands own to another", edit("ali", `${c}/${own}`, {employee:"Omar"}), false);
  await is("does not delete another's", del("ali", `${c}/${other}`), false); await is("deletes own", del("ali", `${c}/${own}`), true); await is("HR edits any", edit("hr", `${c}/${other}`, {hours:4}), true);
}
await is("submits own draft claim", edit("ali", "expenseReports/ed", {status:"submitted"}), true); await is("edits a returned one", edit("ali", "expenseReports/er", {title:"x"}), true); await is("sends it again", edit("ali", "expenseReports/er", {status:"submitted"}), true);
await is("not one approved", edit("ali", "expenseReports/ea", {title:"x"}), false); await is("nor back to draft", edit("ali", "expenseReports/ea", {status:"draft"}), false); await is("nor one settled", edit("ali", "expenseReports/ep", {status:"submitted"}), false);
await is("not another's", edit("ali", "expenseReports/eo", {title:"x"}), false); await is("no claim for another", set("ali", "expenseReports/x1", {employee:"Omar", status:"draft"}), false); await is("own new claim", set("ali", "expenseReports/x2", {employee:"Ali", status:"draft"}), true);
await is("approves nothing", edit("ali", "expenseReports/ed", {status:"approved"}), false);
await is("Finance edits another's open claim", edit("fin", "expenseReports/eo", {title:"x"}), true); await is("but no approved one", edit("fin", "expenseReports/ea", {title:"x"}), false); await is("an admin does", edit("admin", "expenseReports/ea", {status:"paid"}), true);
await is("logs work", set("ali", "daily/x1", {employee:"Ali", project:"PA", approval:"submitted"}), true); await is("moves a colleague's job", edit("omar", "daily/a", {wiMoves:["x"]}), true);
await is("deletes no colleague's entry", del("omar", "daily/a"), false); await is("deletes one it logged", del("omar", "daily/s"), true); await is("keeps the copy in the bin", set("ali", "trash/daily_a_1", {origCol:"daily", origId:"a", deletedBy:U.ali}), true); await is("deletes own entry", del("ali", "daily/a"), true);
await is("moves its task", edit("ali", "tasks/t1", {status:"done"}), true); await is("does not delete it", del("ali", "tasks/t1"), false); await is("the assigner does", del("hr", "tasks/t1"), true); await is("an admin does", del("admin", "tasks/t2"), true);
await is("moves a client's request", edit("ali", "clientRequests/ra", {status:"done"}), true); await is("does not delete it", del("ali", "clientRequests/ra"), false); await is("does not raise its role", edit("ali", "users/" + U.ali, {role:"admin"}), false);
await is("clears own notice", del("ali", "notifications/na"), true);

console.log("DRAWINGS (v355) AND THE ADMIN");
await is("a viewer reads drawings", query("cad", "drawings"), "d1"); await is("adds a handover note", set("cad", "drawingMarks/d1_pn_2", {did:"d1", iid:"pn_2", pn:1}), true); await is("sends its notice", set("cad", "notifications/n5", {toUid:U.ali, type:"dwg_note", read:false}), true);
await is("without the permission nobody does", query("ali", "drawings"), false);
await is("a request and an incident for the faults on the plan", query("cad", "incidents"), "i");
for(const c of ALL.filter(c => c !== "publicShares")) await is("an admin reads " + c, query("admin", c).then(x => x !== false), true);
await is("an admin ties a client to its projects", edit("admin", "users/" + U.cx, {clientId:"B", clientProjects:["PB"]}), true); await is("which then reads them", query("cx", "daily", ["project", "==", "PB"]), "b");
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
