/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v342 · REGRESSION CHECKS
   audit-package.js runs this file. Each check is one fault that was found and
   corrected in the full review of v342: it fails on v341 and passes here, so
   none of them can come back in a later version without being noticed.
   Two kinds: behaviour (the app's own functions are run with small data) and
   wording (the corrected line is still in the file).
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, f) => { let r; try{ r = await f(); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v342)", title + " — not so", r === false || r === undefined ? "" : String(r).slice(0, 200)); };
const guard = (title, f) => { try{ f(); }catch(e){ check(false, "", title + " — stopped", e.message); } };   // several checks of one subject
const ROOT = process.cwd(), SRC = {}, src = f => SRC[f] || (SRC[f] = exists(f) ? read(f).replace(/\r\n/g, "\n") : "");
const MODS = fs.readdirSync(ROOT).filter(f => /^\d{2,3}-.*\.js$/.test(f));

/* ── Sign-in, start, permissions ─────────────────────────────────────────── */
head("v342 · SIGN-IN, START, PERMISSIONS");
{
  const core = src("01-core.js"), plus = src("61-plus.js");
  const fn = (s, name) => { const a = s.search(new RegExp("^(?:async )?function " + name + "\\(", "m")); return s.slice(a, s.indexOf("\n}\n", a) + 2); };
  await T("Defaults are never written over a company that exists (server asked first)", async () => { let R; const ok = x => { R = x; };
    const run = async (srv, fail) => { let seeded = 0; const c = {state:{}, window:{__fb:{db:{}, collection:(d,n)=>n, getDocsFromServer:async n=>{ if(fail) throw 1; return {size:srv[n]||0}; }}}, seedDefaults:async()=>{seeded++;}};
      const f = new Function("state","window","seedDefaults", fn(core,"seedIfFirstRun")+";return seedIfFirstRun;")(c.state,c.window,c.seedDefaults); await f(); return seeded; };
    ok(await run({}) === 1 && await run({projects:4}) === 0 && await run({departments:3}) === 0 && await run({}, true) === 0 && !/await seedDefaults\(\);\s*\n\s*\}\s*\n\s*firstSeen/.test(core));
    return R; });
  await T("Search and record pages follow the person's permissions (no client, no money for employees)", async () => { let R; const ok = x => { R = x; };
    ok(/function gsSources\(\)\{\s*\n\s*if\(isClient\(\)\) return \[\];/.test(core) && /if\(!pfAllowed\(P\.kind, P\.id\)\) return "";/.test(core) && /const invs=!money\?\[\]:/.test(core) && /\$\{isClient\(\)\?"":`<button class="gs-btn"/.test(core));
    return R; });
  await T("Permissions ticked in Users › Permissions really add their tab; HR has Assets; IT opens This Device", async () => { let R; const ok = x => { R = x; };
    const caps = new Function("hasCap","getUserRole","canSeeReports","_dwTabOK","qhseTabOK","schedTabOK", fn(core,"_capTabs")+";return _capTabs;")(c => c==="canAssets"||c==="canMaintenance", () => "it", () => false, () => false, () => false, () => false); const b=["Dashboard","Work Instructions"]; caps(b,"Work Instructions");
    ok(b.join()==="Dashboard,Assets,Maintenance,Work Instructions" && (core.match(/_capTabs\(base, "/g)||[]).length===4 && /"Projects","Assets","Locations","Departments","Profile","This Device"\];/.test(core) && /base = \["Dashboard","Work Instructions","Profile","This Device"\];/.test(core) && /if\(!getTabs\(\)\.includes\(state\.tab\)\) state\.tab="Dashboard";/.test(core));
    return R; });
  await T("Sign-out starts clean: page reloads, the draft stays its owner's, no bar under the sign-in screen", async () => { let R; const ok = x => { R = x; };
    const so = fn(core,"doSignOut"); ok(so.indexOf("_keepDraft()")>0 && so.indexOf("_keepDraft()") < so.lastIndexOf("state.profile=null") && /_freshStart\(\)/.test(so) && /_outsideOff\(\)/.test(fn(core,"renderLogin")) && /isOffline\(\)/.test(so));
    return R; });
  await T("A phone signed out by another phone forgets the saved session and shows no app bars", async () => { let R; const ok = x => { R = x; };
    const fo = fn(core,"forceLogoutElsewhere"); ok(/clearLocalSession\(\)/.test(fo) && /_outsideOff\(\)/.test(fo) && /if\(_forcedOut\) return;/.test(core));
    return R; });
  await T("Account removed / role or permissions changed while the app is open", async () => { let R; const ok = x => { R = x; };
    ok(/if\(!me && items\.length\) _checkAccountGone\(\);/.test(core) && /window\._accSig!==_accessSig\(state\.profile\)/.test(core) && /window\._accSig = _accessSig\(state\.profile\)/.test(fn(core,"subscribeData")));
    return R; });
  await T("Adding a user cannot leave the admin on \"Account Not Configured\" (late answer ignored)", async () => { let R; const ok = x => { R = x; };
    ok(/if\(!state\.user \|\| state\.user\.uid!==user\.uid\) return;/.test(core) && /state\.user\.uid!==uid\) return;/.test(fn(core,"loadProfile")));
    return R; });
  await T("A refused approval is not \"approved ✓\" and does not overwrite the entry", async () => { let R; const ok = x => { R = x; };
    const sa = fn(core,"setApproval"); ok(/updateDoc\(doc\(db,"daily",id\), patch\)/.test(sa) && /return false; \}/.test(sa) && !/\.\.\.r, approval/.test(sa));
    return R; });
  await T("No success message over a refused save; a refused delete leaves no bin copy", async () => { let R; const ok = x => { R = x; };
    ok(/if\(type==="ok" && _justFailed\(1200\)\) return;/.test(fn(core,"toast")) && /!_justFailed\(4000\)/.test(fn(core,"noteSyncState")) && /if\(binId\)/.test(fn(core,"fbDelete")));
    return R; });
  await T("\"Full history\" is only said when it is true (backup)", async () => { let R; const ok = x => { R = x; };
    ok(/_win\[c\]\.full\)/.test(fn(core,"winAllLoaded")) && /W\.retry = setTimeout/.test(fn(core,"_winSubscribe")));
    return R; });
  await T("A shift that ends at 00:00 leaves nothing on the next day; 23:00–05:00 still splits 1 h + 5 h", async () => { let R; const ok = x => { R = x; };
    const T = new Function(core.slice(core.indexOf("const _MIN_DAY"), core.indexOf("Object.assign(window,{isOvernight"))+";return {daySegments,rowsInRange,hoursInRange};")();
    ok(T.daySegments({date:"2026-12-31",start:"22:00",end:"00:00",hours:2}).length===1 && T.rowsInRange([{date:"2026-12-31",start:"22:00",end:"00:00",hours:2}],"2027-01-01","2027-01-31").length===0
      && T.hoursInRange([{date:"2026-12-31",start:"23:00",end:"05:00",duration:6}],"2027-01-01","2027-01-31")===5);
    return R; });
  await T("Overtime until midnight is not refused because of the next day", async () => { let R; const ok = x => { R = x; };
    ok(/isOvernight\(f\) && _hm2min\(f\.end\)>0/.test(fn(core,"otEntitlementError")));
    return R; });
  await T("Plain dates are the same day on a phone west of Greenwich (run with TZ=America/New_York)", async () => { let R; const ok = x => { R = x; };
    const L = core.slice(core.indexOf("const _dayOf="), core.indexOf("const fmtMoney=")); const f = new Function("window","today",L+";return fmtDate;")({}, () => ""); ok(f("2026-12-23")==="23 Dec 26" && /_dayOf\(d\)\.getDay\(\)/.test(core));
    return R; });
  await T("Alerts and the client page never add dollars to dinars; a person who left is not \"idle\"", async () => { let R; const ok = x => { R = x; };
    const cs = new Function("curFmt","curBase", fn(core,"curSumText")+";return curSumText;")((v,c)=>v+" "+c,()=>"IQD"); ok(cs({USD:5,IQD:7})==="7 IQD + 5 USD" && cs({})==="0 IQD" && !/curFmt\(amt, curBase\(\)\)/.test(core) && /u\.employeeName && empOnRoll\(u\.employeeName\)/.test(core));
    return R; });
  await T("Client page: projects from the client's list, requests by clientId; device page: warrantyExp, vendor, deviceSerial", async () => { let R; const ok = x => { R = x; };
    const pc=fn(core,"profileClient"), pd=fn(core,"profileDevice"); ok(/c\.projects\|\|\[\]/.test(pc) && /r\.clientId===c\.id/.test(pc) && /devWarranty\(d\)/.test(pd) && /devVendor\(d\)/.test(pd) && /i\.deviceSerial/.test(pd));
    return R; });
  await T("Entry numbers: after the highest in use; a number taken by two phones is corrected", async () => { let R; const ok = x => { R = x; };
    ok(/Math\.max\(m, parseInt\(r\.entryNo\) \|\| 0\)/.test(fn(core,"assignEntryNumbersToExisting")) && /L\.slice\(1\)\.forEach/.test(fn(core,"_entryNoCheck")));
    return R; });
  await T("New-request badge and alert use the company's own first status", async () => { let R; const ok = x => { R = x; };
    ok(/filter\(reqIsNew\)/.test(fn(core,"pendingRequestCount")) && /s===reqInitialStatus\(\)/.test(core) && /const openReq=pendingRequestCount\(\);/.test(core));
    return R; });
  await T("A client account is never matched by an empty e-mail", async () => { let R; const ok = x => { R = x; };
    ok(/\(em && \(c\.linkedUserEmail/.test(fn(core,"getMyClientRecord")));
    return R; });
  await T("A link to a screen the account does not have says so", async () => { let R; const ok = x => { R = x; };
    ok(/!getTabs\(\)\.includes\(t\)\) return toast\(/.test(core));
    return R; });
  await T("The \"You are at\" card only for people with a Daily Log", async () => { let R; const ok = x => { R = x; };
    ok(/_plCan\("Daily Log"\)/.test(plus.slice(plus.indexOf("function plReady"), plus.indexOf("function plReady")+200)));
    return R; });
}

/* ── Daily Log, overtime, travel, leaves, dashboard ──────────────────────── */
head("v342 · DAILY LOG, OVERTIME, TRAVEL, LEAVES, DASHBOARD");
{
  await T("Refused write keeps Overtime, Travel, Leave forms", () => {
    const d=read("03-dashboard-logs.js");
    return (d.match(/if\(!\(await fbSave\("(overtime|travel|leaves)",\s*\{/g)||[]).length===6 && !/\n\s*await fbSave\("(overtime|travel|leaves)"/.test(d) && /if\(_sp === null\) return;/.test(d);
  });
  await T("Refused approval and refused job close are not reported as done", () => {
    const d=read("03-dashboard-logs.js");
    return /_ackWrite\(updateDoc\(doc\(db,"daily",id\), patch\)\)[\s\S]{0,160}return false; \}/.test(read("01-core.js")) && /if\(!\(await fbSave\("daily",\{\.\.\.last, taskStatus:closer\}\)\)\) return;/.test(d);
  });
  await T("Refused request move leaves the card where it was", () => {
    return /_ackWrite\(updateDoc\(doc\(db,"clientRequests",id\),patch\)\)[\s\S]{0,160}return false; \}/.test(read("09-tasks-requests.js")) && /if\(!\(await updateRequestStatus\(c\.id, to\)\)\) return;/.test(read("24-board.js"));
  });
  await T("Editing an older overtime keeps its date", () => {
    const d=read("03-dashboard-logs.js");
    return /otForm=\{\.\.\.r,dateAuto:false/.test(d) && /dateAuto:false,\s*\/\/ v342/.test(d) && /kind: r\.kind \|\| "full", dateAuto: false/.test(d);
  });
  await T("Two people editing one record: the second save keeps the first one's change (runs editRebase)", () => {
    const d=read("03-dashboard-logs.js");
    const a=d.indexOf("const EDIT_GROUPS = ["), b=d.indexOf("Object.assign(window, {rowOpened, editRebase});");
    const F=new Function("state","RES_FIELDS",d.slice(a,b)+";return {editOpened:rowOpened,editRebase};");
    const rec={id:"x",notes:"",resolutionText:"a",project:"P",area:"A",start:"08:00",end:"10:00"}, st={daily:[rec]}, E=F(st,[]);
    const form={...rec}; E.editOpened("daily",rec,form); form.resolutionText="mine"; form.start="09:00";
    st.daily=[{...rec,notes:"theirs",end:"12:00",area:"B"}]; E.editRebase("daily",form,"x");
    return form.notes==="theirs" && form.resolutionText==="mine" && form.area==="B" && form.start==="09:00" && form.end==="10:00";
  });
  await T("A device is written only with the fields changed on the form", () => {
    const d=read("03-dashboard-logs.js");
    return /_tch\[k\] && window\._devEdit\[k\] !== undefined/.test(d) && !/status: window\._devEdit\.status \?\?/.test(d) && /_touched = window\._devEdit\._touched/.test(read("05-assets.js"));
  });
  await T("Save & next person sends the device change and closes the round once", () => {
    const d=read("03-dashboard-logs.js");
    return (d.match(/await _dlNextSync\(/g)||[]).length===2 && (d.match(/employee: "", pmFinal: false/g)||[]).length===2;
  });
  await T("No e-mail path stops because the lazy library is not loaded yet", () => {
    return ["03-dashboard-logs.js","09-tasks-requests.js","10-integrations.js"].every(f=>!/if\(typeof emailjs ?=== ?"undefined"\) return/.test(read(f)));
  });
  await T("An entry ending at 00:00 has no part on the next day (runs daySegments)", () => {
    const s=read("01-core.js"), a=s.indexOf("const _MIN_DAY = 24*60;"), b=s.indexOf("// Hours this ONE entry contributed");
    const F=new Function(s.slice(a,b)+";return {daySegments,isOvernight};")();
    const x=F.daySegments({date:"2026-12-31",start:"22:00",end:"00:00",duration:2}), y=F.daySegments({date:"2026-12-31",start:"22:00",end:"02:00",duration:4});
    return x.length===1 && x[0].hours===2 && y.length===2 && y[1].date==="2027-01-01" && y[1].hours===2;
  });
  await T("A half-written new entry survives correcting an older one", () => {
    const d=read("03-dashboard-logs.js");
    return /function clearDailyDraft\(keep\)/.test(d) && /clearDailyDraft\(!wasNew\)/.test(d) && /clearDailyDraft\(!isNewDailyEntry\)/.test(d) && /_fdAside\("ot"\)/.test(d) && /_fdAside\("tr"\)/.test(d);
  });
  await T("The pencil in Approvals opens the entry", () => {
    const d=read("03-dashboard-logs.js");
    return /onclick="dhEdit\('daily','\$\{r\.id\}'\)" title="Open the full entry"/.test(d);
  });
  await T("Photos go to the tab they were picked on and Save waits for them", () => {
    const d=read("03-dashboard-logs.js");
    return /if\(_dlPhotoJob\)\{/.test(d) && /form\.projRes\[tab\]\) put\(form\.projRes\[tab\]\)/.test(d);
  });
  await T("Quantities and prices as typed; a line without a quantity is named (runs _dlCleanParts)", () => {
    const d=read("03-dashboard-logs.js");
    const p=read("13-fieldops.js"), fi=read("14-finance.js"), co=read("01-core.js");
    const cut=(s,n,e)=>{const i=s.indexOf("function "+n+"(");return s.slice(i,s.indexOf(e||"\n}",i)+2)};
    const F=new Function([cut(co,"_digitsAscii"),cut(fi,"num"),cut(p,"puNum"),cut(d,"_dlCleanParts")].join("\n")+";return _dlCleanParts;")();
    const r=F([{name:"A",qty:"2",unitCost:"12,500"},{name:"B",qty:"3,5",unitCost:""},{name:"",qty:1}]);
    return r.length===2 && r[0].unitCost===12500 && r[1].qty===3.5 && r[1].unitCost===0 && (d.match(/_dlPartsErr\(dailyForm\)/g)||[]).length===2;
  });
  await T("Dashboard trends pass the same filters as the figure", () => {
    const d=read("03-dashboard-logs.js");
    return /applyReportFilters\(state\.daily,"date",true\)/.test(d) && /_sum\(_aD,"duration",_P\)/.test(d) && /_dailySeries\(_mine\(_aD\)/.test(d) && /function applyReportFilters\(rows, dateField="date", allDates\)/.test(read("01-core.js"));
  });
  await T("Total Hours counts hours without a department", () => {
    const d=read("03-dashboard-logs.js");
    return /const total = d\.reduce\(\(s,r\)=>s\+Number\(r\.duration\|\|0\),0\);/.test(d) && /name:"No department", _none:true/.test(d) && !/depts\.has\(r\.dept\) && inSeg/.test(read("01-core.js"));
  });
  await T("An open-ended period does not walk every day since the year 0", () => {
    const d=read("03-dashboard-logs.js");
    return /const lim=new Date\(b\); lim\.setDate\(lim\.getDate\(\)-60\)/.test(d) && /from\.startsWith\("0000"\)\) return null/.test(d);
  });
  await T("Dashboard figures clear an earlier jump filter; no dead buttons for a role", () => {
    const d=read("03-dashboard-logs.js");
    return /_dashNoTab\(tab\)\) return;/.test(d) && /dailyEntryNo="";\s+\/\/ v342/.test(d) && /_trvFocusPerDiem = \(kind === "perdiem"\);\s+dashClearJumps\(\);/.test(d) && /const can=a\.fn\|\|_dashTabOK\(a\.go\)/.test(d);
  });
  await T("One Business health card", () => {
    const d=read("03-dashboard-logs.js");
    return !/renderHealthCard\(\):""\)\s*\n\s*\+ \(typeof renderHealth/.test(d);
  });
  await T("Someone on a full day of leave is not 'not logged yet' (runs onFullLeave)", () => {
    const d=read("03-dashboard-logs.js");
    const i=d.indexOf("function onFullLeave("), F=new Function("state",d.slice(i,d.indexOf("\n}",i)+2)+";return onFullLeave;")({leaves:[{employee:"A",kind:"full",from:"2026-12-30",to:"2027-01-02"},{employee:"B",kind:"half",from:"2027-01-01",to:"2027-01-01"}]});
    return F("A","2027-01-01") && !F("A","2027-01-03") && !F("B","2027-01-01") && (d.match(/!onFullLeave\(/g)||[]).length===2;
  });
  await T("Shared phone: forms are reset for the next person", () => {
    const d=read("03-dashboard-logs.js");
    return (d.match(/_formsMine\(\);/g)||[]).length>=5 && /window\._dlParked = false; window\._dlDraftMine = false;/.test(d);
  });
  await T("Overtime, travel, leave entered twice: the person is asked", () => {
    const d=read("03-dashboard-logs.js");
    return (d.match(/await _hrTwiceGate\(/g)||[]).length===6;
  });
  await T("Missing entry numbers continue after the highest one", () => {
    return /sorted\.reduce\(\(m, r\) => Math\.max\(m, parseInt\(r\.entryNo\) \|\| 0\), 0\)/.test(read("01-core.js"));
  });
  await T("Footprint and earned value count shared trips and entries by share", () => {
    const p=read("18-performance.js"); return /projectRatio\(t, projectName\)/.test(p) && /projectShare\(r, projectName, "duration"\)/.test(p);
  });
  await T("Periodic e-mail counts leaves; evaluations see returned entries", () => {
    return /const leaves = \(state\.leaves\|\|\[\]\)\.filter\(r=>\{ const a=r\.from\|\|r\.date/.test(read("10-integrations.js")) && /=== "rejected"\) bad\.add/.test(read("26-evaluations.js"));
  });
}

/* ── Reports and exports ─────────────────────────────────────────────────── */
head("v342 · REPORTS AND EXPORTS");
{
  const S = f => require("fs").readFileSync(f, "utf8");
  // the source of one top-level function / window.x = function, by its opening text
  const fnOf = (file, head) => { const s = S(file), a = s.indexOf(head); if(a < 0) return ""; const b = s.indexOf("\n}", a); return s.slice(a, b + 2); };
  await T("No period set: the report says All time, not the current month", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const g = new Function("getPeriodFrom","getPeriodTo", fnOf("01-core.js","function getPeriod()") + "; return getPeriod();");
      ok(g(()=>"",()=>"") === "All time", "getPeriod without a range must say All time");
      ok(/01 Dec 2026/.test(g(()=>"2026-12-01",()=>"2026-12-31")), "getPeriod must name the range"); }
    return E.length ? E.join("; ") : true; });
  await T("A refused save keeps the report form", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const f = fnOf("12-exports.js","window.srSaveReport = async function");
      ok(/if\(!\(await fbSave\("savedReports", rec\)\)\) return;/.test(f), "srSaveReport must stop when fbSave fails"); }
    return E.length ? E.join("; ") : true; });
  await T("One form never writes over another form's open report", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const e = new Function("window","state", fnOf("12-exports.js","function srEditing(kind)") + "; return srEditing;");
      const ed = e({_srEditId:"x"}, {savedReports:[{id:"x",kind:"pm"}]});
      ok(ed("pm") === "x" && ed("fm200") === "", "srEditing must answer only for the report's own form");
      ok(/srEditing\("trg"\)|r\.kind === "trg"/.test(S("20-refguide.js")), "the guide form must check the kind of the open report"); }
    return E.length ? E.join("; ") : true; });
  await T("Size of a saved report is counted in bytes (Arabic), drawings share the room", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const b = new Function(fnOf("12-exports.js","function _srBytes(v)").replace(/^/,"") + "; return _srBytes;")();
      ok(b("كاميرا") === 12, "an Arabic letter is two bytes");
      ok(/planUsed \+ ref\.length > planRoom/.test(S("12-exports.js")), "drawings must stay inside the document's room"); }
    return E.length ? E.join("; ") : true; });
  await T("Signatures are saved with their report and leave the form with it", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const s = S("12-exports.js");
      ok(/_srSigsPut\(kind, null\)/.test(s) && /_srSigsPut\(r\.kind, r\.signs\)/.test(s), "signatures must follow the report");
      ok(/\["_sr","_srDevs","_srChk","_srSubs","_srInt","_srIntX","_srTpl","_srMode"\]/.test(s), "the system template must be saved with a technical report"); }
    return E.length ? E.join("; ") : true; });
  await T("A project filter takes that project's share of a shared entry", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const c = S("01-core.js"), need = ["function projectList(","function hasProject(","function projectRatio(","function projectShare(","function projectPart(","function projectNamesIn("];
      ok(need.every(n => c.includes(n)), "share helpers exist");
      const code = need.map(n => fnOf("01-core.js", n)).join("\n");
      const h = new Function("allocNum","recCodeOf", code + "; return {projectPart, projectNamesIn};")(v => Number(v)||0, () => "");
      const r = {project:"A, B", projects:["A","B"], projectAlloc:{A:3,B:1}, days:2, perDiem:100000, duration:8};
      const a = h.projectPart(r,"A"), b = h.projectPart(r,"B");
      ok(a.days === 1.5 && b.days === 0.5 && a.perDiem === 75000 && b.perDiem === 25000 && a.duration + b.duration === 8, "shares must divide 3 : 1");
      ok(h.projectNamesIn([r]).join("|") === "A|B", "a filter lists single projects");
      ok((S("44-exports-gen.js").match(/map\(r=>projectPart\(r,projF\)\)/g)||[]).length >= 6, "period PDF and Excel must use the share"); }
    return E.length ? E.join("; ") : true; });
  await T("Employee and location reports split shared entries, name the leave and the returned entries", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const f = new Function("projectNamesIn","projectShare", fnOf("25-screen-reports.js","function _r360Projects(r)") + "; return _r360Projects;")(rows => rows[0].projects, (r,p) => r.duration * (p === "A" ? .75 : .25));
      ok(JSON.stringify(f({projects:["A","B"],duration:8})) === '[["A",6],["B",2]]', "one line per project");
      ok(/tally\(_r360Projects\)/.test(S("25-screen-reports.js")) && /_r360LvType\(r\.type\)/.test(S("25-screen-reports.js")) && /returned:/.test(S("25-screen-reports.js")), "location shares, leave names, returned entries"); }
    return E.length ? E.join("; ") : true; });
  await T("Dossier: warranty from the asset form, resolved incidents not open, approved rows only", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const s = S("12-exports.js"), g = S("44-exports-gen.js");
      ok(/warrantyExp|deviceWarranty|devWarranty/.test(fnOf("12-exports.js","function hdCollect")), "hdCollect must read the date typed in Assets");
      ok(/apprFilter/.test(fnOf("12-exports.js","function hdCollect")), "hdCollect must leave out entries not approved");
      ok(/\["resolved","closed"\]\.includes/.test(g), "a resolved incident is not open");
      ok(/window\._hd\.contractRef = "";/.test(s), "the last project's contract code must not follow");
      ok(/if\(!canSeeReports\(\)\) return/.test(fnOf("12-exports.js","function renderHandoverDossier")), "HR and Support open the dossier like every other report"); }
    return E.length ? E.join("; ") : true; });
  await T("\"All passed\" is not claimed over N/A items", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const f = new Function(fnOf("44-exports-gen.js","function _rptNaLine(states, what)") + "; return _rptNaLine;")();
      ok(f(["Pass","Pass"],"items") === "" && /^1 of 2 items passed/.test(f(["Pass","N/A"],"items")) && f(["N/A"],"items") === "Not applicable", "N/A must be named"); }
    return E.length ? E.join("; ") : true; });
  await T("An empty field or part prints nothing", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const g = S("44-exports-gen.js");
      const grid = new Function("rptFilled","escapeHtml", fnOf("44-exports-gen.js","function _rptInfoGrid(pairs)") + "; return _rptInfoGrid;")(v => !!String(v==null?"":v).trim(), String);
      ok(grid([["A",""],["B",undefined]]) === "" && !/>A</.test(grid([["A",""],["B","x"]])), "only filled boxes");
      ok(!/: "&nbsp;"\}<\/div>/.test(g), "no heading over an empty box in the technical reports");
      ok(!/No overtime entries|No travel entries/.test(S("02-report-engine.js")), "the HR report leaves out empty parts"); }
    return E.length ? E.join("; ") : true; });
  await T("Nothing to report takes no number", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const e = S("02-report-engine.js"), x = fnOf("02-report-engine.js","async function exportDailyExcel()");
      ok(x.indexOf("Nothing to report") > 0 && x.indexOf("Nothing to report") < x.indexOf("generateRefNo("), "Daily Excel: check before the number");
      const y = fnOf("44-exports-gen.js","async function exportFilteredExcel()");
      ok(y.indexOf("Nothing to report") > 0 && y.indexOf("Nothing to report") < y.indexOf("generateRefNo("), "Period Excel: check before the number"); }
    return E.length ? E.join("; ") : true; });
  await T("Numbers: offline at once, weak link after 8 s, Excel in its report's own series", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const e = S("02-report-engine.js");
      ok(/if\(isOffline\(\)\) throw/.test(e) && /bootRace\(runTransaction/.test(e), "no waiting for the counter without a signal");
      ok(/EXCEL_HR:"HR", EXCEL_DAILY:"DL", EXCEL_PERIOD:"RPT"/.test(e), "Excel prefixes"); }
    return E.length ? E.join("; ") : true; });
  await T("One print dialog, shown before the number is taken, a title, names escaped", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const o = fnOf("02-report-engine.js","async function openReportPDF(");
      ok(o.indexOf("docOpen(") > 0 && o.indexOf("docOpen(") < o.indexOf("await generateRefNo("), "the document's place opens before the number is waited for");   // v344: in the app, no window
      ok(/window\\\.print\\\(\\\)/.test(o), "the body's own print script is removed");
      ok(/<title>\$\{title\}<\/title>/.test(S("02-report-engine.js")), "the document has a title"); }
    return E.length ? E.join("; ") : true; });
  await T("\"Export PDF\" gives a PDF after Excel was chosen elsewhere", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const s = S("02-report-engine.js"), a = s.indexOf("const RPT_PDF_ONLY"), b = s.indexOf("\n}", a) + 2;
      const f = w => new Function("window", s.slice(a, b) + "; return _rptFormatFor;")({_rptFormat:w});
      ok(f("excel")("HR_REPORT") === "pdf" && f("excel")("INVOICE") === "pdf" && f("word")("INVOICE") === "word" && f("excel")("PROJECT_REPORT") === "excel", "format per screen"); }
    return E.length ? E.join("; ") : true; });
  await T("Excel of a written report keeps headings and text; Daily Excel's department sheet has a range", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const e = S("02-report-engine.js");
      ok(/_xlDocRows\(bodyHTML\)\.forEach/.test(e), "the whole document goes across, in order");
      ok(/ws2\['!ref'\]=`A1:C\$\{3\+_dn\}`/.test(e), "By Department must have a range"); }
    return E.length ? E.join("; ") : true; });
  await T("Import: a merged line does not empty the item under it", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const f = fnOf("02-report-engine.js","function _xlSheetRows(");
      ok(/delete w\[E\.encode_cell\(\{r,c\}\)\]/.test(f) && f.indexOf("delete w[") < f.indexOf("sheet_to_json("), "covered cells are cleared by address before the rows are made"); }
    return E.length ? E.join("; ") : true; });
  await T("Client report: no empty lists, no text cut in the middle", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const s = S("08-clients.js");
      ok(/perms\.repWorkLog && daily\.length/.test(s) && /perms\.repRequests && requests\.length/.test(s), "empty lists are left out");
      ok(!/resolutionText\|\|""\)\.slice\(0,1[48]0\)/.test(s), "texts end with an ellipsis, Excel keeps them whole"); }
    return E.length ? E.join("; ") : true; });
  await T("Word: signatures and drawings stay on the page", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { const d = new Function("atob", fnOf("02-report-engine.js","function _imgDims(src)") + "; return _imgDims;")(s => Buffer.from(s,"base64").toString("latin1"));
      const png = Buffer.alloc(40); png[0] = 0x89; png.writeUInt32BE(900,16); png.writeUInt32BE(330,20);
      ok(String(d("data:image/png;base64," + png.toString("base64"))) === "900,330", "PNG size from its header");
      const jpg = Buffer.from([0xFF,0xD8,0xFF,0xE0,0,4,0,0,0xFF,0xC0,0,17,8,0x04,0x6A,0x06,0x40,3,1,0,0,0,0,0,0,0,0,0,0,0]);
      ok(String(d("data:image/jpeg;base64," + jpg.toString("base64"))) === "1600,1130", "JPEG size from its frame header");
      ok(/_imgDims\(im\.getAttribute\("src"\)\)/.test(fnOf("02-report-engine.js","function _wordifyBody(html)")), "the Word body sizes every picture"); }
    return E.length ? E.join("; ") : true; });
  await T("Scheduled summary counts approved entries only where that is required", () => { const E = []; const ok = (v, m) => { if(!v) E.push(m || "no"); };
    { ok(/apprFilter\(rowsInRange\(state\.daily/.test(fnOf("10-integrations.js","function buildScheduledSummary(group)")), "scheduled summary must agree with the HR report"); }
    return E.length ? E.join("; ") : true; });
}

/* ── Money, claims, parts, vehicles ──────────────────────────────────────── */
head("v342 · MONEY, CLAIMS, PARTS, VEHICLES");
{
  const S = src; ctx.S = S;
  const KEEP = {}; ["toast","saveToast","fbSave","render","_cr","_inv","_quo","_quoId","_adv","_risk","_veh","_vehJob","_vehJobId"].forEach(k => { KEEP[k] = ctx[k]; });
  const PROFILE = vm.runInContext("state.profile", ctx), DATA = vm.runInContext("Object.fromEntries(Object.entries(state).filter(([, v]) => Array.isArray(v)))", ctx);
  vm.runInContext("// a clean state for one check; toast() is recorded, fbSave() keeps what it was given in W and answers like a refusal\n" +
    "var Z = o => { for(const k in state) if(Array.isArray(state[k])) state[k] = []; state.profile = {uid:\"u\", role:\"admin\", name:\"Boss\", employeeName:\"Boss\"};\n" +
    "  Object.assign(state, {settingsDocs:[{id:\"currency\", base:\"IQD\", secondary:\"USD\", rate:1500}]}, o); W = null; T = []; };\n" +
    "var W = null, T = [];\n" +
    "render = () => {}; toast = m => { T.push(String(m)); }; saveToast = m => { T.push(\"SAVED \" + m); }; fbSave = (c, d) => { W = {c, d:JSON.parse(JSON.stringify(d))}; };", ctx);
  const J = js => vm.runInContext("(" + js + "\n)", ctx);
  await T("A variation in dollars is worth dinars on a dinar contract (14)", () => J("(Z({projects:[{id:\"p\", name:\"A\", contractValue:10000000, contractRate:1500}], variations:[{id:\"v\", project:\"A\", status:\"approved\", currency:\"USD\", rate:1400, lines:[{qty:1, unitPrice:1000}]}]}),\n" +
    " variationsValue(\"A\") === 1400000 && projectFinance(\"A\").revenue === 11400000)"));
  await T("A dollar job: per diem and parts are converted in the cost report, and it agrees with the P&L (14)", () => J("(Z({projects:[{id:\"p\", name:\"A\", contractCurrency:\"USD\", contractRate:1500, contractValue:1000, hourlyCost:10}],\n" +
    "    daily:[{id:\"d\", project:\"A\", date:\"2026-12-01\", duration:2, partsUsed:[{name:\"cable\", qty:1, unitCost:150000}]}], travel:[{id:\"t\", project:\"A\", from:\"2026-12-02\", perDiem:75000}]}),\n" +
    " window._cr = Object.assign({}, window._cr, {project:\"A\", from:\"\", to:\"\", overrides:{}, extra:[]}),\n" +
    " crTotals().cost === 170 && projectFinance(\"A\").cost === 170)      // 2 h × $10 + 150,000/1500 + 75,000/1500"));
  await T("The month table brings each project to the base currency, and a shared entry counts by its share (14)", () => J("(Z({projects:[{id:\"p\", name:\"A\", contractCurrency:\"USD\", contractRate:1500, hourlyCost:10}, {id:\"q\", name:\"B\", hourlyCost:6000}],\n" +
    "    daily:[{id:\"d\", projects:[\"A\",\"B\"], project:\"A · B\", date:\"2026-12-01\", duration:4}]}),\n" +
    " companyMonthly().length === 1 && companyMonthly()[0].cost === 42000)      // 2 h × $10 × 1500 + 2 h × 6000"));
  await T("An amount typed with commas is saved as a number, for quotations and variations (14)", () => J("(Z(), window._quo = Object.assign(quoteBlank(), {title:\"Q\", client:\"C\", ref:\"QT-1\", lines:[{kind:\"material\", desc:\"x\", qty:\"1\", unitPrice:\"1,500,000\", discountPct:\"0\"}]}), window._quoId = null, quoSave(),\n" +
    " !!W && W.c === \"quotes\" && W.d.lines[0].unitPrice === 1500000 && W.d.total === 1500000)"));
  await T("Accepting a quotation in the other currency carries the hourly cost over (14)", () => J("(Z(), (r => r.contractCurrency === \"USD\" && r.hourlyCost === 10)(_quoContract({currency:\"USD\", rate:1500, ref:\"Q\"}, {name:\"A\", hourlyCost:15000}, {total:5000, hours:0})))"));
  await T("A save keeps what another phone changed meanwhile, and what was typed here (14)", () => J("(formOpened(\"x\", {a:1, b:2}), (r => r.a === 9 && r.b === 5 && r.c === 7)(formMerge(\"x\", {a:1, b:5}, {id:\"1\", a:9, b:2, c:7})))"));
  await T("Money below zero reads -$1,000.00, and dollars keep cents while dinars do not (14)", () => J("curFmt(-1000, \"USD\") === \"-$1,000.00\" && curRound(10.005, \"USD\") === 10.01 && curRound(1500.6, \"IQD\") === 1501"));
  await T("A catalogue part is priced in the document's currency (14)", () => J("(Z({parts:[{id:\"1\", code:\"C1\", name:\"Cam\", unit:\"pcs\", unitCost:150000}]}), (l => { linePartPick(l, \"C1\", \"USD\", 1500); return l.unitPrice === 100; })({code:\"\", unitPrice:0}))"));
  await T("Approved employee claims are part of a project's cost, in the month of the line (14/16)", () => J("(Z({projects:[{id:\"p\", name:\"A\", contractValue:1000000}], expenseReports:[{id:\"e\", status:\"approved\", rate:1500, date:\"2027-01-05\", lines:[{project:\"A\", date:\"2026-12-30\", otherUSD:10, otherIQD:5000}]},\n" +
    "    {id:\"f\", status:\"submitted\", rate:1500, lines:[{project:\"A\", date:\"2026-12-30\", otherUSD:99}]}]}),\n" +
    " projectFinance(\"A\").claims === 20000 && projectMonthly(\"A\").rows.map(r => r.month + \":\" + r.cost).join() === \"2026-12:20000\")"));
  await T("Figures typed over one project's cost report do not stay for the next project (14)", () => J("(Z(), window._cr = Object.assign({}, window._cr, {project:\"A\", overrides:{labour:5}, extra:[{side:\"cost\", v:1}]}), crSet(\"project\", \"B\"), !Object.keys(window._cr.overrides).length && !window._cr.extra.length)"));
  await T("A variation order can be printed for the client's signature (14)", () => (
    /window\.varPDF\s*=/.test(S("14-finance.js")) && /onclick="varPDF\(/.test(S("14-finance.js"))
  ));
  await T("Overdue dollars and dinars are never added as they stand (15)", () => J("(Z(), invOpenSum([{currency:\"USD\", rate:1500, lines:[{qty:1, unitPrice:1000}], payments:[]}, {currency:\"IQD\", lines:[{qty:1, unitPrice:500000}], payments:[]}], \"IQD\") === 2000000)"));
  await T("Released retention is due from the day it is released, not from the invoice's date (15)", () => J("(Z(), (v => { const p = invOpenParts(v); return p.length === 1 && p[0].amt === 100 && p[0].due === \"2026-12-20\" && invDueNow(v) === \"2026-12-20\"; })\n" +
    " ({date:\"2026-06-01\", termDays:30, currency:\"USD\", rate:1500, retentionPct:10, retentionReleased:true, retentionReleasedDate:\"2026-12-20\", lines:[{qty:1, unitPrice:1000}], payments:[{amount:900}]}))"));
  await T("Saving an open invoice form keeps a receipt recorded meanwhile on another phone (15)", () => J("(Z({invoices:[{id:\"i\", ref:\"INV-1\", project:\"A\", client:\"C\", status:\"issued\", currency:\"IQD\", date:\"2026-12-01\", lines:[{desc:\"x\", qty:1, unitPrice:1000}], payments:[]}]}), invEdit(\"i\"),\n" +
    " state.invoices = [Object.assign({}, state.invoices[0], {payments:[{date:\"2026-12-05\", amount:400}]})], window._inv.notes = \"n\", invSave(),\n" +
    " !!W && W.d.payments.length === 1 && W.d.payments[0].amount === 400 && W.d.notes === \"n\")"));
  await T("A double tap on Record stores one receipt (15)", () => (
    /oneSaveWrap\(\["payAdd"\]\)/.test(S("15-invoicing.js"))
  ));
  await T("A share of a dollar contract keeps its cents, and is refused on an invoice in dinars (15)", () => J("(Z({projects:[{id:\"p\", name:\"A\", contractCurrency:\"USD\", contractRate:1500, contractValue:1234.56}]}), window._inv = Object.assign(invBlank(), {project:\"A\"}), invFromContract(100),\n" +
    " window._inv.currency === \"USD\" && window._inv.lines[0].unitPrice === 1234.56 && (window._inv = Object.assign(invBlank(), {project:\"A\", currency:\"IQD\", lines:[{qty:1, unitPrice:5000}]}), invFromContract(10), window._inv.lines.length === 1))"));
  await T("Documents print under their own number, never a newly issued one (02/14/15/16)", () => (
    /meta && meta\.ref|meta\.ref/.test(S("02-report-engine.js")) && ["14-finance.js", "15-invoicing.js", "16-advances.js"].every(f => /openReportPDF\([\s\S]{0,400}?ref:\w+\.ref/.test(S(f)))
  ));
  await T("No screen says Saved after a refused write: every save and delete looks at the answer (13–17, 19)", () => (
    ["13-fieldops.js", "14-finance.js", "15-invoicing.js", "16-advances.js", "17-risks.js", "19-vehicles.js"].every(f => S(f).split("\n").every((l, i, L) =>
      !/await fb(Save|Delete)\(/.test(l) || /if\s*\(.*await fb|=\s*await fb|\(await fb/.test(l) || /if\(touched\) await|fbSave\("settings", next\)/.test(l)))
  ));
  await T("Correcting an advance closed by hand leaves it closed (16)", () => J("(Z({advances:[{id:\"a\", employee:\"N\", purpose:\"x\", usd:100, iqd:0, date:\"2026-12-01\", closedManually:true, closedReason:\"cash back\"}]}), advEdit(\"a\"), window._adv.notes = \"n\", advSave(),\n" +
    " !!W && W.d.closedManually === true && W.d.closedReason === \"cash back\" && W.d.notes === \"n\")"));
  await T("Cash handed back when a claim is settled closes the advance (16)", () => J("(Z({advances:[{id:\"a\", employee:\"N\", usd:500, iqd:0, date:\"2026-12-01\"}], expenseReports:[{id:\"e\", employee:\"N\", status:\"paid\", returnedUSD:200, returnedIQD:0, advanceIds:[{id:\"a\", usd:500, iqd:0}], lines:[{otherUSD:300}]}]}),\n" +
    " advOutstanding(state.advances[0]).usd === 0 && (state.expenseReports[0].returnedUSD = 0, advOutstanding(state.advances[0]).usd === 200))"));
  await T("Two claims cannot both use up the same advance (16)", () => J("(Z({advances:[{id:\"a\", employee:\"N\", usd:500, iqd:0, date:\"2026-12-01\"}], expenseReports:[{id:\"e\", status:\"approved\", advanceIds:[{id:\"a\", usd:500}], lines:[{otherUSD:400}]}]}),\n" +
    " (x => x.notes.length === 1 && x.r.advanceIds[0].usd === 100)(_exrFitAdvances({id:\"f\", advanceIds:[{id:\"a\", usd:500, iqd:0, ref:\"ADV-1\"}], lines:[{otherUSD:450}]})))"));
  await T("Each currency of a claim says its own direction (16)", () => J("/returned by the employee/.test(_exrDueLb(-1)) && /due to the employee/.test(_exrDueLb(1)) && _usd(45.5) === \"$45.50\""));
  await T("Claim and register workbooks carry each formula's result (16)", () => (
    /_xf\s*=|function _xf\(/.test(S("16-advances.js")) && !/\{\s*t:"n",\s*f:[^}v]*\}/.test(S("16-advances.js"))
  ));
  await T("An employee has the page their claim notices open, and sees only their own claims (01/09/16)", () => J("(Z({users:[{id:\"u2\", employeeName:\"Nawar\", role:\"employee\"}], expenseReports:[{id:\"m\", ref:\"EXP-77\", employee:\"Nawar\", status:\"draft\", lines:[]}, {id:\"o\", ref:\"EXP-78\", employee:\"Luay\", status:\"draft\", lines:[]}]}),\n" +
    " state.profile = {uid:\"u2\", id:\"u2\", role:\"employee\", employeeName:\"Nawar\"}, getTabs().includes(\"Finance Report\") && gsSearch(\"EXP-7\").map(x => x.row.id).join() === \"m\")"));
  await T("A client account finds nothing of the company's own records in the search (01)", () => J("(Z({projects:[{id:\"p\", name:\"Secret tower\", contractValue:5}], clients:[{id:\"c\", name:\"Secret client\"}]}), state.profile = {uid:\"c1\", role:\"client\", email:\"c@x\"}, gsSearch(\"secret\").length === 0)"));
  await T("Money on a profile page is for those who may see it (01)", () => (
    (S("01-core.js").match(/pfMoney(?:OK)?\(\)/g) || []).length >= 6
  ));
  await T("Parts of a shared entry are divided between its projects, and 1,000 counts (13)", () => J("(Z({projects:[{id:\"p\", name:\"A\"}, {id:\"q\", name:\"B\"}], daily:[{id:\"d\", projects:[\"A\",\"B\"], project:\"A · B\", date:\"2026-12-01\", duration:2, partsUsed:[{name:\"cable\", qty:\"1,000\", unitCost:\"200\"}]}]}),\n" +
    " partsConsumption(\"A\").totalCost === 100000 && partsConsumption(\"B\").lines[0].qty === 500)"));
  await T("The Daily Log keeps a part whose quantity was typed with a comma (03)", () => (
    /puNum\(l\.qty\) > 0/.test(S("03-dashboard-logs.js")) && !/Number\(l&&l\.qty\) > 0/.test(S("03-dashboard-logs.js"))
  ));
  await T("A CSV import changes only the cells it gives (13)", () => (
    /if\(!r\.blank\.includes\(k\)\) chg\[k\]=r\.rec\[k\]/.test(S("13-fieldops.js")) && /\{\.\.\.cur, \.\.\.chg, id:r\.id\}/.test(S("13-fieldops.js"))
  ));
  await T("A new CSV record starts with the form's own fields (13)", () => J("(r => r.deviceName === \"Cam\" && r.vendor === \"\" && r.status === \"Active\")(csvNewRecord(\"devices\", {deviceName:\"Cam\", status:\"\"})) && csvNewRecord(\"parts\", {name:\"x\", unit:\"\"}).unit === \"pcs\""));
  await T("Warranty dates from the asset form are read (13/03/12/01)", () => J("devWarranty({warrantyExp:\"2027-01-05\"}) === \"2027-01-05\" && devWarranty({warrantyEnd:\"2027-02-01\"}) === \"2027-02-01\" && /devWarranty\\(d\\)/.test(S(\"03-dashboard-logs.js\")) && /devWarranty\\(d\\)/.test(S(\"12-exports.js\"))"));
  await T("Choosing dispatch people keeps the week's first day (13)", () => (
    /state\.settingsDocs\|\|\[\]\)\.find\(x=>x\.id==="dispatch"\)\|\|\{\}\), id:"dispatch", people/.test(S("13-fieldops.js"))
  ));
  await T("Open tasks show on the dispatch board by the person they are given to (13)", () => (
    /assignedTo/.test(S("13-fieldops.js")) && !/t\.dueDate/.test(S("13-fieldops.js"))
  ));
  await T("A vehicle with no last oil reading is not overdue by its whole odometer (19)", () => J("vehOil({odometer:85000, oilLastKm:\"\", oilIntervalKm:5000}).due === null && vehOil({odometer:85000, oilLastKm:79000, oilIntervalKm:5000}).remaining === -1000"));
  await T("An ignition coil is not an oil change; Arabic and Kurdish oil are (19)", () => J("!vehIsOil(\"Ignition coil\") && vehIsOil(\"Oil & filter\") && vehIsOil(\"تغيير زيت\") && vehIsOil(\"گۆڕینی ڕۆن\")"));
  await T("A distance reminder given on a job is looked at (19)", () => J("(Z({vehicles:[{id:\"v\", name:\"Van\", odometer:60500}], vehicleJobs:[{id:\"j\", vehicleId:\"v\", date:\"2026-06-01\", jobType:\"Brakes\", nextDueKm:60000}]}), vehAlerts(state.vehicles[0]).some(a => a.sev === \"over\" && /Brakes overdue by 500 km/.test(a.text)))"));
  await T("Workshop dollars keep their cents (19)", () => J("vehUsd(12.5) === \"12.50\" && vehUsd(1000) === \"1,000\""));
  await T("A disposed vehicle raises nothing (19)", () => J("(Z({vehicles:[{id:\"v\", name:\"Van\", status:\"sold\", licenceExpiry:\"2020-01-01\"}]}), vehLiveAlerts(state.vehicles[0]).length === 0 && vehFleetAlerts().length === 0)"));
  await T("A part with a price and no name is not dropped without a word (19)", () => J("(Z({vehicles:[{id:\"v\", name:\"Van\"}]}), window._vehJobId = null, window._vehJob = Object.assign(vehJobBlank(), {vehicleId:\"v\", date:\"2026-12-01\", parts:[{name:\"\", qty:\"1\", unitPrice:\"50\", currency:\"USD\"}]}), vehJobSave(), W === null && T.some(x => /no name/.test(x)))"));
  await T("A risk saved from an open form keeps what changed meanwhile (17)", () => (
    /formMerge\("risk", window\._risk, prior\)/.test(S("17-risks.js"))
  ));
  Object.assign(ctx, KEEP); ctx.__p = PROFILE; ctx.__d = DATA; vm.runInContext("state.profile = __p; Object.assign(state, __d);", ctx);
}

/* ── Assets, clients, users, e-mail, settings, backup ────────────────────── */
head("v342 · ASSETS, CLIENTS, USERS, E-MAIL, SETTINGS, BACKUP");
{
  const fn = (f, n) => { const s = src(f), m = new RegExp("^(?:async )?function " + n.replace("$", "\\$") + "\\s*\\(", "m").exec(s); if(!m) return ""; const l = s.indexOf("\n", m.index), one = s.slice(m.index, l); if(/\}\s*(\/\/.*)?$/.test(one) && (one.match(/\{/g) || []).length === (one.match(/\}/g) || []).length) return one + "\n"; const e = s.indexOf("\n}", m.index); return s.slice(m.index, e + 2) + "\n"; };
  const ALL = MODS.map(src).join("\n");
  await T("Scheduled Reports settings are kept (no global function has a second meaning)", () => !!(
    (() => { const files = fs.readdirSync(ROOT).filter(f => /^\d{2,3}-.*\.js$/.test(f)), own = {}, bad = [];
      files.forEach(f => { for(const m of src(f).matchAll(/^(?:async )?function ([A-Za-z_$][\w$]*)\s*\(/gm)) own[m[1]] = f; });
      files.forEach(f => { for(const m of src(f).matchAll(/^window\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\()/gm)) if(own[m[1]] && own[m[1]] !== f) bad.push(m[1]); });
      return !bad.length; })()
  ));
  await T("An open form does not write back what someone else changed meanwhile", () => !!(
    (() => { const state = {devices:[{id:"d", ip:"new", st:"A", n:1}]};
      const {editOpened, editMerge} = Function("state", "window", "const _edWas={};" + fn("01-core.js","editOpened") + fn("01-core.js","editMerge") + "return {editOpened,editMerge}")(state, {});
      editOpened("devices", {id:"d", ip:"old", st:"A", n:1});
      const r = editMerge("devices", {id:"d", ip:"old", st:"B", n:1});
      return r.ip === "new" && r.st === "B" && ["devices","incidents","pmSchedules","clients","projects","workTasks","users"].every(c => ALL.includes(`editMerge("${c}"`) && ALL.includes(`editOpened("${c}"`)); })()
  ));
  await T("E-mails: nothing stops because the library is not loaded yet", () => !!(
    !/typeof emailjs\s*===\s*"undefined"\)\s*return/.test(src("03-dashboard-logs.js") + src("09-tasks-requests.js") + src("10-integrations.js"))
  ));
  await T("E-mail service OFF also stops the task e-mails", () => !!(
    /if\(!s\.enabled\) return false/.test(fn("09-tasks-requests.js","_sendTaskEmail"))
  ));
  await T("A person's own password can be changed: the button wakes up while typing", () => !!(
    /getElementById\("pwGo"\)/.test(src("11-settings.js")) && /id="pwGo"/.test(src("11-settings.js")) && /oninput="pwSet\('current'/.test(src("11-settings.js"))
  ));
  await T("A new user is created only after the admin's own password is checked", () => !!(
    (() => { const s = fn("06-database.js","saveUser"); return s.indexOf("reauthenticateWithCredential(auth.currentUser") > 0 && s.indexOf("reauthenticateWithCredential(auth.currentUser") < s.indexOf("createUserWithEmailAndPassword(own || auth"); })()
  ));
  await T("Defaults are written only when the server says that the database is empty", () => !!(
    (() => { const s = fn("01-core.js","seedDefaults"); return s.includes("getDocsFromServer") && s.indexOf("getDocsFromServer") < s.indexOf('setDoc(doc(db,"departments"'); })()
  ));
  await T("Backup holds material requests, counters, the report log and the lists read on demand", () => !!(
    /BK_EXTRA\s*=\s*\[[^\]]*"materialRequests"[^\]]*"reportCounters"[^\]]*"reportLog"/.test(src("07-instructions.js")) && /_bkRead/.test(src("07-instructions.js"))
  ));
  await T("A material request comes back from the bin and from a backup (rules: created as \"requested\" first)", () => !!(
    /putBack\(t\.origCol/.test(src("11-settings.js")) && /col === "materialRequests"/.test(fn("07-instructions.js","putBack")) && /status:"requested"/.test(fn("07-instructions.js","putBack"))
  ));
  await T("Asset and project import: a CSV is read as text, and stored fields stay", () => !!(
    /_sheetRows/.test(fn("05-assets.js","processAssetImport") + src("05-assets.js")) && /projSaveMerged/.test(fn("05-assets.js","mergeImport"))
  ));
  await T("Import CSV: Serial No, S/N, Qty, Price are recognised and a blank cell keeps what is stored", () => !!(
    (() => { const s = src("13-fieldops.js"), a = s.indexOf("const CSV_TARGETS"), T = s.slice(a, s.indexOf("\n};", a) + 3);
      const map = Function(T + fn("13-fieldops.js","csvAutoMap") + "return csvAutoMap")();
      return map(["Device name","Serial No","Brand"],"devices")[1] === "serialNumber" && map(["Device name","S/N","Brand"],"devices")[2] === "vendor" && map(["Part No","Description","Qty"],"parts")[2] === "stock" && /r\.blank\.includes\(k\)/.test(s); })()
  ));
  await T("Editing a device keeps the fields its form does not show (drawing link, date added)", () => !!(
    /\{\.\.\.keep, \.\.\.data, id: deviceEditId/.test(fn("05-assets.js","saveDevice"))
  ));
  await T("Warranty and vendor: old and new field names are both read", () => !!(
    (() => { const f = Function("toDateStr", fn("05-assets.js","devWarranty") + fn("05-assets.js","devVendor") + "return [devWarranty,devVendor]")(x => x ? String(x).slice(0,10) : "");
      return f[0]({warrantyEnd:"2027-01-02"}) === "2027-01-02" && f[0]({warrantyExp:"2028-01-02"}) === "2028-01-02" && f[1]({brand:"Axis"}) === "Axis"; })()
  ));
  await T("Six incident photos are fitted into one record", () => !!(
    /INC_PHOTO_CHARS\s*=\s*900000/.test(src("05-assets.js")) && /incAddPhotos[\s\S]{0,1200}b64\.length<=room/.test(src("05-assets.js"))
  ));
  await T("Deleting a client stops its live share link", () => !!(
    /revoked:true/.test(fn("08-clients.js","delClient")) && /publicSharesMeta/.test(fn("08-clients.js","delClient"))
  ));
  await T("The login of a client can be taken off", () => !!(
    /linkedUserUid=this\.value;window\.clientForm\.linkedUserEmail=''/.test(src("08-clients.js"))
  ));
  await T("Client portal: a shared visit counts with the client's own share, without the other client's project name", () => !!(
    (() => { const state = {devices:[], daily:[{date:"2026-01-01", project:"A, B", projects:["A","B"], al:{A:3,B:5}, duration:8}, {date:"2026-01-01", project:"B", duration:4}]};
      const f = Function("state","projectList","projectShare","inActivePeriod","hasPlace", fn("08-clients.js","_clientDaily") + "return _clientDaily")(state, r => r.projects || [r.project], (r,p) => r.al ? r.al[p] : r.duration, () => true, () => true);
      const x = f(["A"]); return x.length === 1 && x[0].duration === 3 && x[0].project === "A"; })()
  ));
  await T("Share page: a completed request is not counted as open", () => !!(
    /REQ_FINAL_RE\.test/.test(fn("08-clients.js","_buildSharePayload")) && /projectShare\(r,pn/.test(fn("08-clients.js","_buildSharePayload"))
  ));
  await T("A device suggestion offers the app's own device statuses and tells the admin", () => !!(
    /DEVICE_STATUSES/.test(fn("08-clients.js","renderDeviceSuggestForm")) && /Device Edit Suggested/.test(src("08-clients.js"))
  ));
  await T("A manager is told about a new client request", () => !!(
    /"manager"/.test(fn("09-tasks-requests.js","notifyRequestStaff"))
  ));
  await T("A confirmed task opens My Tasks > Assigned by me", () => !!(
    /n\.type==="task_done"\|\|n\.type==="task_confirmed"\) window\._myTasksView = "assigned"/.test(src("09-tasks-requests.js"))
  ));
  await T("One tap, one task", () => !!(
    /oneSaveWrap\(\["confirmAssignTask"\]\)/.test(src("09-tasks-requests.js"))
  ));
  await T("A reopened request loses its completion time", () => !!(
    /r\.completedAt\) patch\.completedAt=""/.test(fn("09-tasks-requests.js","updateRequestStatus"))
  ));
  await T("Scheduled summary counts leaves by their real dates", () => !!(
    /const a=r\.from/.test(fn("10-integrations.js","buildScheduledSummary")) && !/r\.fromDate/.test(fn("10-integrations.js","buildScheduledSummary"))
  ));
  await T("A named schedule manager reaches the Scheduled Reports card", () => !!(
    /canManageScheduledReports\(\) \? renderScheduledReportsCard\(\)/.test(fn("10-integrations.js","renderEmailTab"))
  ));
  await T("A local WhatsApp number gets the country code", () => !!(
    (() => { const s = fn("10-integrations.js","saveWaContact"); return /_digitsAscii\(value\)/.test(s) && s.includes('.replace(/^0?(7\\d{9})$/,"964$1")'); })()
  ));
  await T("Settings switches answer without a connection", () => !!(
    !/await setDoc\(doc\(db,"settings"/.test(src("10-integrations.js")) && !/await updateDoc\(doc\(db,"users"/.test(src("06-database.js") + src("09-tasks-requests.js")) && /_ackWrite\(setDoc\(doc\(db, "clientPermissions"/.test(src("01-core.js"))
  ));
  await T("The permission switches open their tabs, and IT keeps This Device", () => !!(
    /_capTabs/.test(src("01-core.js")) && /hasCap\("canMaintenance"\)/.test(fn("01-core.js","_capTabs")) && /hasCap\("canAssets"\)/.test(fn("01-core.js","_capTabs"))
  ));
  await T("Names in Arabic or Kurdish can be added to locations and departments, and no id is used twice", () => !!(
    (() => { const f = Function(fn("06-database.js","_listId") + "return _listId")(); return f([], "الموصل", 30).length > 3 && f([], "Erbil", 30) === "erbil" && f([{id:"erbil"}], "Erbil", 30) !== "erbil"; })()
  ));
  await T("Renaming a branch or a department moves its records", () => !!(
    /branchRenameJobs/.test(src("06-database.js")) && /deptRenameJobs/.test(src("06-database.js")) && /function deptRenameJobs/.test(src("09-tasks-requests.js"))
  ));
  await T("Renaming an instruction category moves its tasks", () => !!(
    /workTasks/.test(fn("07-instructions.js","saveWICategory"))
  ));
  await T("A record restored under a name that is gone says so", () => !!(
    /is not in your lists any more/.test(src("11-settings.js"))
  ));
  await T("Spare parts: only the admin sees the form the rules allow only them", () => !!(
    /const adm=isAdmin\(\);/.test(src("13-fieldops.js"))
  ));
  await T("PM: a final visit dated on or before the last round does not move the due date", () => !!(
    /isFinal && s\.lastDone && String\(rec\.date\|\|today\(\)\)<=String\(s\.lastDone\)/.test(src("05-assets.js"))
  ));
  await T("PM: one visit to several areas and sites belongs to the schedule that covers them", () => !!(
    (() => { const f = Function("hasProject","placeList","_pmAreasOf","_pmSitesOf", fn("05-assets.js","_pmPlaces") + fn("05-assets.js","_pmScopeMatch") + "return _pmScopeMatch")(
        (r,p) => r.project === p, (r,k) => r[k+"s"] || [], s => s.areas, s => s.sites);
      const r = {project:"P", area:"Tower A, Tower B", areas:["Tower A","Tower B"], site:"Roof", sites:["Roof"]};
      return f({project:"P", areas:["Tower B"], sites:["Roof"]}, r) && !f({project:"P", areas:["Tower C"], sites:[]}, r) && !f({project:"Q", areas:[], sites:[]}, r); })()
  ));
  await T("CSV import: Arabic digits are read as numbers", () => !!(
    (() => { const d = fn("01-core.js","_digitsAscii"); return Function(d + fn("13-fieldops.js","csvNormNum") + "return csvNormNum")()("١٢٫٥").value === 12.5; })()
  ));
}

/* ── Guide, instructions, evaluations, QHSE, bin ─────────────────────────── */
head("v342 · GUIDE, INSTRUCTIONS, EVALUATIONS, QHSE, BIN");
{
  const LIST = []; { const check = (t, f) => LIST.push([t, f]);
  const fs = require("fs"), src = f => fs.readFileSync(f, "utf8");
  const fn = (f, name) => { const s = src(f), i = s.search(new RegExp("(async )?function " + name + "\\(")); let d = 0, j = s.indexOf("{", s.indexOf(")", i)); for (let k = j; k < s.length; k++) { if (s[k] === "{") d++; else if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
  const trg = () => { const s = src("20-refguide.js"), w = {}; return new Function("window", "_docxNumbering", s.slice(0, s.indexOf("// ─── Import: files")) + ";return {trgXlsxHtml, trgDocxHtml, _trgSanitize}")(w); };
  check("guide: Excel shared strings after a line break", () => trg().trgXlsxHtml({workbook:'<workbook><sheets><sheet name="S" r:id="rId1"/></sheets></workbook>', workbookRels:'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>', sheets:{"xl/worksheets/sheet1.xml":'<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData></worksheet>'}, sharedStrings:'<?xml version="1.0"?>\r\n<sst><si><t>Camera</t></si></sst>'})[0].html.includes("Camera"));
  check("guide: bidi paragraphs", () => { const h = trg().trgDocxHtml({document:'<w:document><w:body><w:p><w:pPr><w:bidi/></w:pPr><w:r><w:t>نص</w:t></w:r></w:p><w:p><w:r><w:t>Text</w:t></w:r></w:p></w:body></w:document>'}).split("\n"); return /direction:rtl;text-align:right/.test(h[0]) && !/direction/.test(h[1]); });
  check("guide: right-to-left sheet", () => trg().trgXlsxHtml({workbook:'<workbook><sheets><sheet name="S" r:id="rId1"/></sheets></workbook>', workbookRels:'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>', sheets:{"xl/worksheets/sheet1.xml":'<worksheet><sheetViews><sheetView rightToLeft="1"/></sheetViews><sheetData><row r="1"><c r="A1"><v>5</v></c></row></sheetData></worksheet>'}})[0].html.includes("direction:rtl"));
  check("guide: sanitiser", () => { const f = trg()._trgSanitize; return !/ onmouseover="/.test(f(`<div style='x" onmouseover="alert(1)'>a</div>`)) && !/<img/.test(f("a<img src=x onerror=alert(1) ")); });
  check("guide: safe update", () => { const s = src("20-refguide.js"), a = s.slice(s.indexOf("window.trgSave = async"), s.indexOf("window.trgOpen = async")); return a.indexOf("await put({") < a.indexOf("_trgDropPage(a.id)") && /if\(!await fbSave\("reportAssets", rec\)\) throw/.test(a) && /if\(!await fbSave\("savedReports"/.test(a) && !/_trgDeleteAssets\(/.test(a); });
  check("guide: own id", () => /find\(r => r\.id === window\._srEditId && r\.kind === "trg"\)/.test(src("20-refguide.js")));
  check("guide: pages and the bin", () => !/fbDelete\("reportAssets"/.test(src("20-refguide.js")) && !/await _trgDeleteAssets\(id\)/.test(src("12-exports.js")) && /trashFilesPurge\(t\)/.test(fn("27-drawings.js", "dwAfterPurge")));
  check("bin: attachments purged", async () => { const gone = [], run = async back => { gone.length = 0; const window = {__fb:{db:1, doc:(d, c, i) => c + "/" + i, getDoc:async () => ({exists:() => back}), deleteDoc:async p => gone.push(p)}}; await new Function("window", "state", "_ackWrite", "_trgDeleteAssets", fn("20-refguide.js", "trashFilesPurge") + ";return trashFilesPurge")(window, {trash:[]}, p => p, () => {})({id:"t", origCol:"qhse", origId:"q", data:{files:[{fid:"f", parts:2}]}}); return gone.length; }; return await run(false) === 2 && await run(true) === 0; });
  check("editor: history per report", () => /H\.obj === obj/.test(fn("21-rte.js", "_rteH")) && fn("21-rte.js", "_rteSettle").indexOf("_rteLast) return") < fn("21-rte.js", "_rteSettle").indexOf("_rteSnap("));
  check("pm: totals id", () => { const s = src("22-pmx.js"); return (s.match(/id="pmxt_/g) || []).length === 1 && /getElementById\("pmxq_"/.test(s) && /id="pmxq_/.test(s); });
  check("pm: one test, N/A", () => { const s = src("22-pmx.js"); return /_pmxSystems\.filter\(_pmxPrints\)/.test(s) && /on:_pmxPrints\(s\)/.test(s) && /not applicable`/.test(s); });
  check("reports: period line", () => { const f = new Function("escapeHtml", fn("02-report-engine.js", "_rptPeriodHTML") + ";return _rptPeriodHTML")(x => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")); return f("A <b> & B") === "A &lt;b&gt; &amp; B" && f("A &lt;b&gt; &amp; B") === "A &lt;b&gt; &amp; B" && !/Period: \$\{periodLabel/.test(src("02-report-engine.js")); });
  check("evaluation: autosave race", () => { const s = src("26-evaluations.js"), a = s.slice(s.indexOf("window.evSaveDraft = async")); return a.indexOf("window._evDirty = false") < a.indexOf("await _evWrite(rec)"); });
  check("evaluation: merge", () => { const c = o => JSON.parse(JSON.stringify(o)), w = {_evBase:{id:"e", comp:{a:{s:1}}, strengths:"", goals:[], plan:[]}}; const f = {id:"e", comp:{a:{s:1}, b:{s:4}}, strengths:"mine", goals:[], plan:[]}, cur = {id:"e", status:"returned", comp:{a:{s:5}}, strengths:"", improve:"theirs", goals:[], plan:[]}; const r = new Function("window", "_evClone", fn("26-evaluations.js", "_evMerged") + ";return _evMerged")(w, o => c(o || {}))(f, cur); return r.comp.a.s === 5 && r.comp.b.s === 4 && r.strengths === "mine" && r.improve === "theirs" && r.status === "returned"; });
  check("evaluation: self-assessment autosave", () => { const s = src("26-evaluations.js"); return /_evSelfTouch\(\); _evKeepScroll/.test(s) && /_evSelfStore\(window\._evSelfForm\) : true/.test(s) && /was closed — the evaluation went ahead without it/.test(s); });
  check("evaluation: no blank lines", () => /f\.goals = gs; f\.plan = \(f\.plan \|\| \[\]\)\.filter/.test(src("26-evaluations.js")));
  check("shared phone", () => /window\._evWho !== _evUid\(\)/.test(fn("26-evaluations.js", "subscribeEvaluations")) && /window\._qhWho !== who/.test(fn("48-qhse.js", "subscribeQhse")));
  check("qhse: removed files", () => { const s = src("48-qhse.js"), a = s.slice(s.indexOf("window.qhSave = async")); return a.indexOf("const before =") < a.indexOf('await fbSave("qhse", doc)') && /qhDropUploads\(q\.rec\)/.test(s) && /if\(window\._qhUploading\) return toast/.test(a); });
  check("qhse: conflict", async () => { const run = async (cur, rec) => { let asked = 0; const ok = await new Function("window", "qhRecords", "uiConfirm", "toast", "qhStatusLb", "qhFmtDT", fn("48-qhse.js", "qhStillMine") + ";return qhStillMine")({_qh:{id:"1"}}, () => cur ? [cur] : [], async () => { asked++; return false; }, () => {}, () => "Approved", x => x)(rec); return [ok, asked]; }; const j = JSON.stringify; return j(await run({id:"1", upd:"1", status:"draft"}, {upd:"1", status:"draft"})) === "[true,0]" && j(await run({id:"1", upd:"2", status:"approved"}, {upd:"1", status:"submitted"})) === "[false,0]" && j(await run({id:"1", upd:"2", status:"draft"}, {upd:"1", status:"draft"})) === "[false,1]" && j(await run(null, {upd:"1"})) === "[false,1]"; });
  check("qhse: own checks", () => { const f = new Function("QH_PTW_TYPES", "QH_INSP_TYPES", fn("48-qhse.js", "qhRowsUntouched") + ";return qhRowsUntouched")({a:{pre:["Std"]}}, {}); return f([{item:"Std"}], {preset:"ptw"}) && !f([{item:"Mine"}], {preset:"ptw"}); });
  check("audit pack: renewals and tags", () => { const R = [{id:"a", kind:"cal", status:"approved", f:{serial:"S-1", due:"2026-11-01"}}, {id:"b", kind:"cal", status:"approved", f:{serial:"s-1", due:"2027-10-30"}}, {id:"c", kind:"insp", status:"approved", date:"2026-11-10", f:{itype:"ext", tag:"1", next:"2026-12-10"}}, {id:"d", kind:"insp", status:"approved", date:"2026-12-12", f:{itype:"ext", tag:"2"}}]; const f = new Function("qhRecords", "qhFmtDate", "qhToday", "qhCalStatus", fn("49-qhse-pack.js", "qhIssuesOf") + ";return qhIssuesOf")(() => R, x => x, () => "2026-12-23", r => ({k:r.f.due < "2026-12-23" ? "expired" : "valid"})); return !f(R[0]).length && f(R[2]).length === 1; });
  check("audit pack: contents", () => { const s = src("49-qhse-pack.js"); return (s.match(/inPack\(s\)/g) || []).length >= 3 && /C\.t === "num" && v !== ""/.test(s) && s.indexOf('(rtl ? "<w:bidi/>" : "") + (opt.sp') > 0; });
  }
  for(const [t, f] of LIST) await T(t, f);
}

/* ── Drawings: editing and saving ────────────────────────────────────────── */
head("v342 · DRAWINGS: EDITING AND SAVING");
{
  const R = src; const ok = (c, t) => check(!!c, t + " (v342)", t + " — not so");
  const fn=(s,n)=>{ const i=s.indexOf("function "+n+"("); if(i<0)return ""; const l=s.indexOf("\n",i), one=s.slice(i,l); return /\}\s*(\/\/.*)?$/.test(one)?one:s.slice(i,s.indexOf("\n}",i)+2); };
  const run=(code,ctx={})=>{ const c=vm.createContext({console,...ctx}); try{ return vm.runInContext(code,c); }catch(e){ return undefined; } };
  const D=R("27-drawings.js"),E=R("28-dwg-editor.js"),B=R("31-dwg-build.js"),T=R("60-dwg-tools.js"),C=R("01-core.js"),Q=R("09-tasks-requests.js");

  // 1 A value typed in the panel is stored before a tap on the plan chooses another device
  ok(/function _dwDown\(ev\)\{\s*const E = _dwE; if\(!E\) return;\s*dwEdCommit\(\)/.test(E)&&/a\.blur\(\)/.test(fn(E,"dwEdCommit")),"typed tag / note / IP stays with the device it was typed for");
  // 2 A site note and the status pressed right after it are both kept; a slow photo does not write an old status back
  ok(D.indexOf('dwStatePut("drawingMarks", rec);\n  const how = await fbSave("drawingMarks", rec)')>0,"the device knows a new mark before the server answers");
  ok(/const f = await dwFilePut\(url[\s\S]{0,260}const m = dwMarkOf\(did, iid\)/.test(D),"a photo joins the mark as it is after the upload");
  // 3 News from elsewhere never rebuilds the panel under a press or while typing
  ok(/dwEdPanelSoon\(true\)/.test(fn(E,"dwOnData"))&&/dwEdPanelSoon\(\)/.test(B),"panel is rebuilt after the press, not in it");
  // 4 Same person, second device: asked before replacing; Undo after following the other version is empty
  ok(!/baseAt \|\| ""\) && cur\.updatedBy !== dwMe\(\)/.test(E)&&/E\.undo = \[\]; E\.redo = \[\];\s+\/\/ v342: a step back/.test(E),"two devices on one drawing never overwrite silently");
  // 5 Undo / redo over an imported plan shows that plan; undo never leads to a deleted plan file
  ok((E.match(/if\(_dwBgFid\(E\) !== bg0\) dwEdBgSwap\(\)/g)||[]).length===2&&/if\(_dwBgFid\(E\) === old\.fid\) return;[^\n]*\n\s*dwFileDel\(old\.fid/.test(E),"undo and background plans stay together");
  // 6 A save the server refuses late keeps the drawing on screen, unsaved
  ok(/E\.prevAt = E\.baseAt/.test(E)&&/The server did not accept the last save/.test(E),"a refused save does not throw the work away");
  // 7 The size is counted as Firestore counts it
  ok(run(fn(E,"dwDocBytes")+';JSON.stringify([dwDocBytes({a:1}),dwDocBytes({n:"abc"}),dwDocBytes({n:"ملاحظة"}),dwDocBytes({p:[1,2,3]}),dwDocBytes(null)])')==="[10,6,15,26,1]","document size: UTF-8 text, 8 bytes a number");
  // 8 Leaving the "Restore unsaved work?" question keeps the copy; uiConfirm keeps its first paragraph and the caller's cancel word
  ok(/else if\(v === "no"\) localStorage\.removeItem\(_dwDraftKey\(id\)\)/.test(E),"unsaved work is deleted only when that is chosen");
  ok(/parts\.length>1 && \(!o\.title \|\| parts\[0\]===o\.title\)/.test(C)&&/cancelText: o\.cancelText \|\| "Cancel"/.test(C),"uiConfirm shows the whole question");
  // 9 Phone: the click after a tap does not close a question just opened; the turning handle is clear of the device
  ok(/addEventListener\("touchend", e => \{ if\(e\.cancelable\) e\.preventDefault\(\)/.test(E)&&/Math\.max\(40 \/ E\.s, F \?/.test(E)&&/Math\.max\(ext, 40 \/ E\.s\)/.test(B),"Text and Calibrate prompts stay open; a drag by the middle moves");
  // 10 Undo while drawing takes back the last point
  ok(/onclick="dwUndoTop\(\)"/.test(E)&&/return dwUndoPoint\(\)/.test(E),"undo while drawing a run takes back its last point");
  // 11 A pole takes its cameras and their cables along
  ok(/x\.p\.pole === it\.id && x !== it\)\{ x\.x = it\.x; x\.y = it\.y; ids\.add\(x\.id\)/.test(E),"cameras and cables follow a moved pole");
  // 12 Settings keep a project that is not in the list; a new sheet always has a scale
  ok(/not in Projects/.test(E)&&/upm:1, units:"m", org:\[0, 0\]/.test(D),"Apply keeps the project; cancelled import leaves a sheet in metres");
  // 13 Switch names follow renumbered tags
  ok(run(fn(E,"dwTagsMoved")+';const d={items:[{p:{sw:"SW-1"}},{p:{sw:"sw-2"}},{p:{sw:"RK-1-SW1"}},{p:{}}]};dwTagsMoved(d,[["SW-1","SW-2"],["SW-2","SW-1"],["RK-1","RK-9"]]);d.items.map(x=>x.p.sw||"-").join()')==="SW-2,SW-1,RK-9-SW1,-","switch references survive renumbering");
  // 14 Zone numbers never repeat
  ok(!/zones\.filter\(x => x\.t === "zone"\)\.length \+ 1/.test(E),"zone numbers go on from the highest");
  // 15 Devices are not created twice in Assets
  ok(/x\.drawing === E\.id && x\.deviceCode === it\.tag/.test(E),"assets created before are linked again");
  // 16 Material requests: by line on screen, sums unchanged; receipts add up; own time; opened from a notification; a manager's way in
  const mr=run(fn(T,"mrTotals")+';JSON.stringify([mrTotals({lines:[{qty:305,appr:305,rec:305},{qty:36,rec:0}]}),mrTotals({lines:[{qty:2,rec:2}]}).share,mrTotals({lines:[]}).share])');
  ok(mr===JSON.stringify([{q:341,got:305,pct:89,n:2,full:1,share:50},100,0]),"request progress is counted by line");
  ok(/rec = dwRound\(\(Number\(l\.rec\) \|\| 0\) \+ v, 3\)/.test(T)&&/_mrAt\(h\.at\)/.test(T)&&/window\._mrWant = id/.test(T)&&/mrOpen\(\)">📦 Material requests/.test(Q),"receipts close, local time, notification and manager entry");
  // 17 Sites map opens on the project asked for
  ok(/M\.project = project; M\.fit = true/.test(T),"sites map fits the project it is opened for");
  // 18 Arabic digits in the calibration prompt, grid spacings and expected date
  ok(/parseFloat\(_digitsAscii\(v \|\| ""\)/.test(E)&&/_digitsAscii\(_dwVal\(id\)\)/.test(B)&&/eta = _digitsAscii\(eta\)/.test(T),"Arabic digits accepted");
  // 19 Big drawings: scale once per frame, drag redraws what moves
  ok(/dwHoldScale\(\[d, Db\]/.test(E)&&/_dwMovePaint\(ids\)/.test(E)&&/function dwHoldScale/.test(D),"1500 devices: one scale per frame");
  // 20 A filter on a project that is gone is let go; photos removed as the rules allow; second finger ends a move
  ok(/!projects\.includes\(F\.project\)\) F\.project = ""/.test(D)&&/dwMayDelPhoto\(x\)/.test(E)&&/E\.g\.began\) _dwDragDone\(E\.g\)/.test(E),"stale filter, own photos, interrupted move");
  // 21 Saving over someone who replaced the plan keeps the new plan
  ok(/nb !== E\.baseBg && _dwBgFid\(E\) === E\.baseBg/.test(E),"no save points at a deleted plan file");
}

/* ── Power, floors, what if, camera's eye ────────────────────────────────── */
head("v342 · POWER, FLOORS, WHAT IF, CAMERA'S EYE");
{
  guard("a rack's width (600/800 mm) is not read as its watts; one feed carries the whole load, two feeds share it and each breaker holds it all", () => {
    const r = JSON.parse(vm.runInContext(`(function(){
      const it = (id, k, p) => ({id, k, tag:id.toUpperCase(), x:0, y:0, a:0, p:p || {}}), W = (a, b) => { const d = {id:"m", upm:1, items:[it("a", "pw_db", {ph:"3"}), it("b", "pw_db", {ph:"3"}), it("r", "dc_rack", {u:42, w:800, kw:6, db:a, db2:b})], cables:[], trays:[], zones:[]};
        const M = dwMepModel(d); return ["a", "b"].map(k => M.by[k].con); };
      const d2 = {id:"m2", upm:1, items:[it("a", "pw_db", {ph:"3"}), it("b", "pw_db", {ph:"3"}), it("r", "dc_rack", {u:42, w:600, kw:6, db:"a", db2:"b"})], cables:[]};
      return JSON.stringify({w:dwMepLoadW({k:"dc_rack", p:{w:800, kw:6}}), both:W("a", "b"), onlyB:W("", "b"), same:W("a", "a"), gone:W("zz", "b"), cb:dwMepModel(d2).by.a.ccts[0].cb});
    })()`, ctx));
    check(r.w === 6000 && r.both.join() === "3000,3000" && r.onlyB.join() === "0,6000" && r.same.join() === "6000,0" && r.gone.join() === "0,6000" && r.cb >= 6000 / 230 / 0.9 * 1.25,
      "a rack's design kW counts (not its width in mm), and one-feed and two-feed loads are shared right (v342)", "the load of racks is wrong", JSON.stringify(r));
  });
  guard("a 1-phase board says the same phase in its own schedule as in the board above it", () => {
    const r = JSON.parse(vm.runInContext(`(function(){
      const it = (id, k, p) => ({id, k, tag:id.toUpperCase(), x:0, y:0, a:0, p:p || {}});
      const d = {id:"p", upm:1, items:[it("m", "pw_mdb", {ph:"3"}), it("x", "pw_db", {ph:"1", fed:"m"}), it("y", "pw_db", {ph:"1", fed:"m"}), it("s1", "pw_s2", {db:"x", w:3000}), it("s2", "pw_s2", {db:"y", w:2500})], cables:[]};
      const M = dwMepModel(d); return JSON.stringify(M.by.m.ccts.filter(c => c.kid).map(c => [c.ph, c.kid.ph1, c.kid.ccts[0].ph]));
    })()`, ctx));
    check(r.length === 2 && r.every(x => x[0] === x[1] && x[1] === x[2]) && r[0][0] !== r[1][0], "a 1-phase board and the board that feeds it name the same phase (v342)", "phases of a sub-board disagree", JSON.stringify(r));
  });
  guard("a 6 × 3 m raised floor of 600 mm tiles is 50 full tiles and no cut ones", () => {
    const r = JSON.parse(vm.runInContext(`(function(){ const F = (a, b) => { const x = dwMepFloor({t:"rf", ts:600, pts:[0,0,a,0,a,b,0,b]}, {upm:1}); return [x.full, x.cut]; }; return JSON.stringify([F(6, 3), F(6.3, 6)]); })()`, ctx));
    check(r[0].join() === "50,0" && r[1].join() === "100,10", "raised floor tiles on the edge of the room count as full (v342)", "full and cut floor tiles are miscounted", JSON.stringify(r));
  });
  guard("metres are rounded up once: 50 m + 10 % is 55 m, and 3 trays of 1.2 m are 4 m in the BOQ", () => {
    const r = JSON.parse(vm.runInContext(`(function(){
      const d = {id:"t", upm:1, sym:6, txt:2.2, scale:200, paper:"A1", items:[], cables:[], zones:[], notes:[], opens:[], fx:[], walls:[], rooms:[], cols:[], trays:[0, 5, 10].map((y, i) => ({id:"t" + i, t:"tray", w:200, h:50, pts:[0, y, 1.2, y]}))};
      return JSON.stringify({c:[dwCeilM(50 * 1.1), dwCeilM(55.2), dwCeilM(0)], t:dwBoqRows(d).filter(q => /200/.test(q[1]) && q[4] === "m").map(q => q[5])});
    })()`, ctx));
    check(r.c.join() === "55,56,0" && r.t.join() === "4", "metres to order are rounded up once, not by float dust or run by run (v342)", "metres to order are too many", JSON.stringify(r));
  });
  guard("a DXF with blank lines or a Ctrl-Z after EOF still opens, in both readers", () => {
    const r = vm.runInContext(`(function(){
      const T = "0\\nSECTION\\n2\\nENTITIES\\n0\\nLINE\\n8\\nA\\n10\\n0\\n20\\n0\\n11\\n5\\n21\\n0\\n0\\nENDSEC\\n0\\nEOF\\n", o = [];
      ["", "\\n\\n\\n", "\\u001a\\n"].forEach(t => { const b = new TextEncoder().encode(T + t).buffer; [_dwDxfCore, _dwCadCore].forEach(f => { let x; try{ x = f(b.slice(0), {}); }catch(e){ x = {err:String(e.message || e)}; } o.push(!!(x && x.ok)); }); });
      return o.join();
    })()`, ctx);
    check(r === "true,true,true,true,true,true", "a DXF with blank lines or a Ctrl-Z after its end opens (v342)", "a DXF with something after EOF is refused", r);
  });
  guard("a long multiline text wraps at its box and keeps its last words", () => {
    const r = JSON.parse(vm.runInContext(`(function(){ const s = Array.from({length:70}, () => "word").join(" ") + " END-OF-NOTE", L = _dwCWrap(s, 0.1, 3); return JSON.stringify([L.length, L[L.length - 1], Math.max(...L.map(x => x.length)), _dwCWrap("short note", 0.1, 3).length]); })()`, ctx));
    check(r[0] > 5 && /END-OF-NOTE$/.test(r[1]) && r[2] < 70 && r[3] === 1, "a long AutoCAD note wraps at its width and is not cut (v342)", "a long note is one line or loses its end", JSON.stringify(r));
  });
  guard("mirroring a block array turns its rows round too", () => {
    const r = vm.runInContext(`(function(){ const n = _dwKMirrorEnt({t:"I", id:"q", n:"B", x:1, y:1, r:0, sx:1, sy:1, nc:2, nr:3, cs:2, rs:1}, [0, 0], [1, 0]); return [n.y, n.sy, n.rs].join(); })()`, ctx);
    check(r === "-1,-1,-1", "a mirrored block array keeps its rows on the mirrored side (v342)", "the rows of a mirrored block array go the wrong way", r);
  });
  guard("Offset further than a closed shape can hold is refused", () => {
    const t = read("36-dwg-cad-tools.js");
    check(/The distance is too large for this shape/.test(t) && /e\.z && !q\.b && _dwInPoly\(w\[0\], w\[1\], e\.v\)/.test(t), "Offset does not turn a closed shape inside out (v342)", "Offset draws an inverted shape");
  });
  guard("Arabic and Kurdish layer names keep names of their own in a DXF", () => {
    const r = vm.runInContext(`["كهرباء", "إنارة", "جدران ١٢", "کارەبا", "WALLS"].map(dwDxfName).join("|")`, ctx);
    check(r === "KHRBA|INARA|JDRAN_12|KAREBA|WALLS", "Arabic and Kurdish layer names are written in Latin letters in a DXF, not as _ (v342)", "Arabic layer names are lost in a DXF", r);
  });
  guard("Undo after replacing the background cannot point the drawing at a deleted plan", () => {
    const t = read("28-dwg-editor.js");
    check(/E\.undo = E\.undo\.slice\(/.test(t) && /const has = t => t\.includes\(old\.fid\)/.test(t) && (t.match(/if\(_dwBgFid\(E\) !== bg0\) dwEdBgSwap\(\);/g) || []).length === 2,
      "Undo never goes back to a plan whose file was deleted, and shows the plan it goes back to (v342)", "Undo after a new background can lose the plan");
  });
  guard("what if it fails: boards fed from each other are named and followed; an unknown supply is not \"keeps working\"", () => {
    const r = JSON.parse(vm.runInContext(`(function(){
      const it = (id, k, p) => ({id, k, tag:id.toUpperCase(), x:0, y:0, a:0, p:p || {}});
      const d = {id:"w", upm:1, items:[it("la", "pw_db", {fed:"lb"}), it("lb", "pw_db", {fed:"la"}), it("r", "dc_rack", {u:12, db:"lb", eq:[{id:"s", t:"switch", u:10, h:1, n:"SW-L", ports:24}]}), it("c", "cam_dome", {sw:"SW-L", port:"1"}), it("sw9", "net_sw"), it("c9", "cam_dome", {sw:"SW9", port:"1"})], cables:[]};
      const W = dwWfModel(d), X = dwWfRun(W, {fail:["I:la"]}), Y = dwWfRun(W, {city:true});
      return JSON.stringify({n:W.notes.some(t => /LA and LB are set as fed from each other/.test(t)), lb:X.st["I:lb"], c:X.st["I:c"], c9:X.st["I:c9"], y9:Y.st["I:c9"], yc:Y.st["I:c"]});
    })()`, ctx));
    check(r.n && r.lb === "off" && r.c === "off" && r.c9 === "unk" && r.y9 === "unk" && r.yc === "off", "what-if follows boards fed from each other and never calls an unknown supply safe (v342)", "what-if leaves devices out without saying so", JSON.stringify(r));
  });
  guard("the camera's eye: ceilings in place before the first sun check, under the ceiling, export permission", () => {
    const t = read("62-dwg-eye.js");
    check(/S\.root\.updateMatrixWorld\(true\);/.test(t) && /V\.low = z; V\.eye\[2\] = z - 0\.1/.test(t) && /async function dwEyePng\(\)\{[\s\S]{0,260}hasCap\("canExport"\)/.test(t) && !/Sun worked out for the \$\{/.test(t),
      "an indoor camera does not report sun through its ceiling or look at the top of it, and its picture needs the Export permission (v342)", "a camera's eye fault is back");
  });
  guard("a missing or half-uploaded .wasm of the DWG reader is named", () => {
    const r = vm.runInContext(`_dwDwgWhy({err:"load", msg:"Aborted(CompileError: WebAssembly.instantiate(): expected magic word 00 61 73 6d, found 3c 21 44 4f @+0)"}, null)`, ctx);
    check(/libredwg-web\.wasm/.test(r), "a missing or cut file of the DWG reader is named in the message (v342)", "the DWG message does not say which file is missing", r);
  });
}

/* ── Cables, racks, poles, gas ───────────────────────────────────────────── */
head("v342 · CABLES, RACKS, POLES, GAS");
{
  ctx.S = src; const D = "const D=o=>Object.assign({id:\"au\",title:\"A\",upm:1,scale:-1,sym:6,txt:2.2,paper:\"A3\",rev:\"B\",slack:10,items:[],cables:[],zones:[],notes:[],opens:[],fx:[],walls:[],rooms:[],cols:[],trays:[],revs:[]},o);";
  const V = js => vm.runInContext("{" + D + "\n" + js + "\n}", ctx) === true;
  await T("Automatic rise works on a cable with its default 3 m, and a typed 3 m wins (58)", () => V("const d=D({autoRise:true,routeH:3,items:[{id:\"n\",k:\"net_dp\",x:0,y:0,p:{}},{id:\"r\",k:\"dc_rack\",x:9,y:0,p:{}}]}), c={t:\"cat6\",from:\"n\",to:\"r\",pts:[0,0,9,0],vert:3};\n" +
    "Math.abs(dwCableLen(c,d).total-13.97)<1e-6 && Math.abs(dwCableLen({...c,vt:1},d).total-13.2)<1e-6 && Math.abs(dwCableLen(c,{...d,autoRise:false}).total-13.2)<1e-6   // (9+2.7+1)*1.1 ; (9+3)*1.1"));
  await T("A unit given its own height in mm is not 1900 m up (58)", () => V("dwDgEndH({k:\"dc_ups\",p:{sz:\"c\",mh:1900}},{routeH:3})===1.9"));
  await T("White lettering stays white in black & white, colours go dark (58)", () => V("dwBwGrey(\"#FFFFFF\",\"ink\")===\"#ffffff\" && dwBwGrey(\"#FFEE00\",\"ink\")===\"#4d4d4d\""));
  await T("Panel results follow a typed number (58)", () => V("/dwPanelFresh\\(id\\), 0\\)/.test(S(\"58-dwg-design.js\")) && /function _dwDgSync\\(/.test(S(\"58-dwg-design.js\"))"));
  await T("Rear view of a rack is dimensioned with its height, detail letter follows the views (42)", () => V("/k === 0 \\|\\| v\\.rear/.test(S(\"42-dwg-enclosures.js\")) && /String\\.fromCharCode\\(65 \\+ V\\.length\\)/.test(S(\"42-dwg-enclosures.js\"))"));
  await T("Heat check: none for an open frame; indoor cabinet has its Fans box (42)", () => V("dwEnHeat({k:\"dc_rack\",p:{rt:\"open4\",eq:[{t:\"server\",u:1,h:1,w:900}]}})===null && /rt === \"floor\" \\|\\| rt === \"wall\"/.test(S(\"42-dwg-enclosures.js\"))"));
  await T("A box changed to wall mounting leaves the drawn pole (42/43)", () => V("const o={k:\"dc_rack\",p:{rt:\"box\",mount:\"wall\",onpole:\"p1\",bh:1.2,pole:134}}; dwEnOnSet(\"p.mount\",o,\"wall\"); !(\"onpole\" in o.p) && !(\"pole\" in o.p)"));
  await T("Clamp Ø: shaft at the box's height, leg on a tower (43)", () => V("_dwPoBoxD({p:{pt:\"cone\",ph:8,dt:90,db:180}},1.2)===167 && _dwPoBoxD({p:{pt:\"lat4\",ph:15}},1.5)===114   // 180-90*1.2/8=166.5"));
  await T("Cables of the cameras and boxes on a pole follow it (43)", () => V("/_dwDragTo = function\\(g, w\\)/.test(S(\"43-dwg-poles.js\")) && /c\\.from === x\\.id/.test(S(\"43-dwg-poles.js\"))"));
  await T("Wall mast: moment at the upper bracket, no stray line, no base plate view (43)", () => V("const w={id:\"w\",k:\"pole\",p:{pt:\"wall\",ph:5,dt:76,t:3.6,ml:2,lr:0}}, L=dwPoLoads(w,D({items:[w]})), h=0.613*33*33*0.9*0.076*0.9*0.45/1000;\n" +
    "Math.abs(L.M-h)<1e-9 && !/_dwPoSemi\\([^\\n" +
    "]*\\.reverse\\(\\)/.test(S(\"43-dwg-poles.js\")) && /if\\(pl\\) _dwPoPaintPlate/.test(S(\"43-dwg-poles.js\"))"));
  await T("Voltage drop is the full IEC 60364-5-52 formula (45)", () => V("const V=dwCbVd({t:\"pwr25\",pts:[0,0,50,0],vert:0,ld:1000,pf:0.9},D()), I=1000/(230*0.9); Math.abs(V.dv-2*50*I*(0.0225/2.5*0.9+0.00008*Math.sqrt(0.19)))<1e-9"));
  await T("Fibre application must suit the fibre; too many cores in use warns (45)", () => V("dwCbFib({t:\"fsm\",app:\"1000sx\"}).app===\"10glr\" && dwCbChecks({t:\"fsm\",fc:2,fu:30,pts:[0,0,9,0]},D()).some(w=>/More cores/.test(w.t))"));
  await T("Gas: zero fill density / nozzle area give finite numbers (46)", () => V("const G=dwGsCalc({t:\"gas\",pts:[0,0,10,0,10,8,0,8],rh:3,fd:0,nca:0},D()); isFinite(G.ncyl) && isFinite(G.nR) && G.fd===1"));
  await T("Unpatching takes the written switch and port away; a typed one stays (41)", () => V("const d=D({items:[{id:\"r\",k:\"dc_rack\",tag:\"R\",p:{eq:[{id:\"s\",t:\"switch\",u:1,h:1,ports:8}]}},{id:\"c\",k:\"cam_dome\",p:{sw:\"R-SW1\",port:\"1\",swa:1}},{id:\"e\",k:\"cam_dome\",p:{sw:\"X\",port:\"2\"}}],plinks:[{id:\"1\",a:\"D:c\",b:\"E:r:s:1\"}]});\n" +
    "dwRkUnlinkEp(d,\"D:c\"); !d.items[1].p.sw && !d.items[1].p.swa && d.items[2].p.sw===\"X\""));
  await T("\"More\" of a rack unit stays open while it is filled in (41)", () => V("/ontoggle=\"dwRkEqOpen/.test(S(\"41-dwg-racks-elv.js\"))"));
  await T("Rack 3D sheet: a CHECK runs over the empty cells after it (59)", () => V("/tw \\+= C\\[j\\]\\[1\\] \\* w/.test(S(\"59-dwg-rack3d.js\"))"));
}

/* ── Calculators, gas pipe, halls, solar, drive-thru, site ─────────────── */
head("v342 · CALCULATORS, GAS PIPE, HALLS, SOLAR, DRIVE-THRU, SITE");
{
  // Runs code in the loaded app and answers what it returns, or the error.
  const a10 = src => { try { return vm.runInContext(`(function(){
      const E0 = _dwE, I = (id, k, x, y, p, a) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}}), C = (id, t, pts, o) => Object.assign({id, t, pts, from:"", to:"", tag:id.toUpperCase()}, o || {});
      const D = o => Object.assign({id:"a10", v:1, title:"T", upm:1, scale:100, sym:6, txt:2.2, paper:"A1", slack:0, items:[], cables:[], zones:[], notes:[], walls:[], opens:[], rooms:[], fx:[]}, o);
      const boq = d => dwBoqRows(d).map(r => r[1] + " = " + r[5]), hall = (L, B, h, o) => ({walls:[[0,0,L,0],[L,0,L,B],[L,B,0,B],[0,B,0,0]].map((q, i) => ({id:"w" + i, a:[q[0], q[1]], b:[q[2], q[3]], ty:"sand", t:0.1, h})), rooms:[Object.assign({id:"r1", x:L / 2, y:B / 2}, o)]});
      try { ${src} } finally { _dwE = E0; } })()`, ctx); } catch(e){ return "ERR " + e.message; } };
  const T = (title, src, want) => { const r = JSON.stringify(a10(src)); check(r === JSON.stringify(want), title + " (v342)", title + " — not so", r); };

  // 1. Custom size keeps its kind
  T("a custom size keeps the kind it was opened from (date palm, swing gate, 500 kVA generator)",
    `return [["site_tree","palm"],["site_gate","sw4"],["pw_gen","g500"]].map(q => dwMdSize(I("x", q[0], 0, 0, {sz:"c", szo:q[1]})).o.id);`, ["palm", "sw4", "g500"]);
  check(/f === "p\.sz" && val === "c"[\s\S]{0,120}obj\.p\.szo = szWas/.test(read("28-dwg-editor.js")), "choosing Custom size remembers the kind (v342)", "dwSetP no longer writes p.szo");

  // 2. Gas pipe joints
  T("gas pipe: three ends that meet are one tee, a corner is one elbow, a straight joint one coupling, a change of size a reducer",
    `const f = cs => boq(D({cables:cs})).filter(x => !/^(Agent pipe|Cap|Pipe hanger)/.test(x)).map(x => x.split(",")[0] + x.slice(x.lastIndexOf(" = "))).sort().join("; ");
     return [f([C("m","gp50",[0,0,6,0]), C("a","gp50",[6,0,6,5]), C("b","gp50",[6,0,6,-5])]), f([C("m","gp50",[0,0,5,0]), C("a","gp50",[5,0,5,5])]), f([C("m","gp50",[0,0,5,0]), C("a","gp50",[5,0,10,0])]), f([C("m","gp50",[0,0,5,0]), C("a","gp32",[5,0,10,0])])];`,
    ["Equal tee DN50 = 1", "Elbow 90° DN50 = 1", "Coupling DN50 = 1", "Concentric reducer DN50 × DN32 = 1"]);

  // 3–6. Calculators
  T("calculators read 1,500 and 1 500 as fifteen hundred and 4,5 as four and a half", `return ["1,500", "1 500", "4,5", "12,000.5", "0,5", ""].map(s => _dwcN(s, 7));`, [1500, 1500, 4.5, 12000.5, 0.5, 7]);
  T("a kept calculator follows the drawing, and what was typed by hand stays",
    `const d = D({items:[1, 2, 3, 4, 5].map(i => I("c" + i, "cam_bullet", i, 0, {hpx:1920}))}); d.calc = {nvr:{cams:2, mbps:2, days:30}};
     const a = dwCalcState(d).nvr.cams; d.calc = {nvr:{cams:"32", days:30}}; return [a, dwCalcState(d).nvr.cams];`, [5, "32"]);
  T("the calculator sheet prints the figures it used when a box is empty",
    `const d = D({items:[I("c", "cam_bullet", 0, 0, {})], calc:{nvr:{cams:"4", mbps:"4", hrs:"24", days:"", act:"", disk:"", spare:""}, ups:{w:"300", v:"12", n:"", ah:"100", str:"", eff:"", dod:"", age:"", want:""}}});
     const s = dwCalcRows(d).rows.filter(Array.isArray).map(r => r.join(" | ")).join("\\n"); return [/kept 0 days|kept  days| 0 TB|(Inverter|discharge|ageing)  %|undefined|NaN/.test(s), /Inverter 92 %/.test(s)];`, [false, true]);
  T("the fire alarm sheet says when the panel's own current is not in the sum", `const d = D({items:[I("s", "fa_smoke", 0, 0, {})]}); d.calc = {fa:dwCalcState(d).fa}; d.calc.fa.rows.forEach(r => { if(/panel/i.test(r.lb || r.n || "")) r.sb = r.al = 0; });
     return dwCalcRows(d).rows.some(r => r[0] === "Still open");`, true);

  // 7. Roof masts
  T("a box on a roof mast stands on the roof with it, and a device on a ground pole does not",
    `const d = D(Object.assign(hall(16, 10, 4, {rf:"slab"}), {items:[I("m", "pole", 12, 5, {onRoof:true}), I("b", "dc_rack", 12.4, 5, {onpole:"m", pole:140}), I("g", "pole", 4, 5, {}), I("c", "cam_bullet", 4, 5, {pole:"g", onRoof:true})]}));
     return [dwOnRoofZ(d.items[1], d) === dwOnRoofZ(d.items[0], d) && dwOnRoofZ(d.items[0], d) > 4, dwOnRoofZ(d.items[3], d)];`, [true, 0]);

  // 8–10. Solar
  T("solar: one module a row has no mid clamp line, and the cables carry their own standard",
    `const b = boq(D({items:[I("p", "pv_arr", 0, 0, {nr:1, nc:1, rw:1})]})); return [b.some(s => / = 0$/.test(s)), DW_RT_STD.pv6, DW_RT_STD.pvb35, DW_RT_SHORT.pv6];`, [false, "EN 50618, 1.5 kV DC", "IEC 60228 class 5", "PV DC 2×6"]);
  T("solar: a flush array turned across the roof slope is warned of, one facing down it is not",
    `const d = D(Object.assign(hall(40, 20, 6, {rf:"sand", rp:12}), {items:[I("p", "pv_arr", 10, 5, {nr:2, nc:5}, 0)]})), it = d.items[0], s = dwPvSlope(d, 10, 5), w = () => { const o = dwPvOverlap(it, d); return !!(o && /face down/.test(o.t)); };
     it.a = s.a + 90; const a = w(); it.a = s.a; return [a, w()];`, [true, false]);
  T("solar: the string length row explains itself with the module's voltages and the limits used",
    `const d = D({items:[I("p", "pv_arr", 0, 0, {})]}), S = dwCalcState(d).pv; S.vmin = ""; const R = []; dwPvCalcRows(S, R); const s = R.filter(Array.isArray).map(r => r.join(" | ")).join("\\n"); return [/V a module/.test(s), /undefined|NaN|≥ 200 V a/.test(s)];`, [true, false]);

  // 11. Drive-thru
  { const dt = read("55-dwg-drivethru.js");
    check(/function _dwtWinFit\(it, d\)/.test(dt) && /if\(it\.k === "dt_win"\) fit = _dwtWinFit/.test(dt) && /S\.wall \|\| \(S\.custom && S\.o\.wall\)/.test(dt) && /S\.custom && S\.o\.wall && S\.H <= 1300/.test(read("54-dwg-solar.js")),
      "in 3D a service window takes its wall's line and thickness, and custom-size wall equipment stays on the wall (v342)", "the service window or the custom-size wall height is gone"); }
  T("the service window finds its wall: on its line, as thick, facing out of the room",
    `const d = D(Object.assign(hall(16, 10, 4, {rf:"slab"}), {items:[I("w", "dt_win", 8, 0.03, {})]})); const f = _dwtWinFit(d.items[0], d); return [Math.abs(f.y) < 0.01, Math.round(f.T * 100), Math.round(((f.rot % 360) + 360) % 360)];`, [true, 10, 270]);

  // 12–16. Site
  T("site: pools of different size are separate BOQ lines, equal ones are one line of 2",
    `const f = L => boq(D({items:L})).filter(s => /^Swimming pool, /.test(s)).map(s => s.slice(15).split(",")[0] + s.slice(s.lastIndexOf(" = "))); return [f([I("a", "site_pool", 0, 0, {}), I("b", "site_pool", 40, 0, {len:25, wd:12})]), f([I("a", "site_pool", 0, 0, {}), I("b", "site_pool", 40, 0, {})])];`,
    [["10 × 5 m = 1", "25 × 12 m = 1"], ["10 × 5 m = 2"]]);
  T("site: a camera fixed to a carport column follows the carport when it moves and turns, and is freed when it goes",
    `const d = D({items:[I("cp", "pk_cp", 20, 20, {}), I("c", "cam_bullet", 0, 0, {h:2.6})]}), cp = d.items[0], c = d.items[1], q = dwPkColPts(cp, d)[1]; c.x = q.x + 0.2; c.y = q.y; c.p.cpcol = "cp:1";
     d.cables = [C("k", "cat6", [0, 0, c.x, c.y], {to:"c"})];
     const L = _dwsColLinks(d, cp); cp.x += 10; cp.y += 5; cp.a = 90; _dwsColFollow(d, cp, L, false); const n = dwPkColPts(cp, d)[1], near = Math.abs(Math.hypot(c.x - n.x, c.y - n.y) - 0.2) < 0.001, cab = d.cables[0].pts[2] === c.x && d.cables[0].pts[3] === c.y;
     dwCbOnItemDelete(d, "cp"); return [near, cab, c.p.cpcol === undefined];`, [true, true, true]);
  T("site: the legend counts a row of trees by its trees", `const d = D({items:[I("a", "site_tree", 0, 0, {n:5, ts:8})]}), n = dwSiteTreeRow(d.items[0]).n, r = dwLegendRows(d).find(x => x.k === "site_tree"); return [n > 1, r && r.n === n];`, [true, true]);
  { const st = read("57-dwg-site.js");
    check(!/♿"|"♿/.test(st.replace(/\/\/.*$/gm, "")) && /0\.754878/.test(st) && !/0\.618034[^\n]*0\.381966/.test(st), "the accessible bay's sign is drawn in lines (the DXF font has no ♿), and lawn marks are spread over the lawn (v342)", "the wheelchair letter or the diagonal lawn marks are back");
  }
  T("site: a light pole's size and weight are not written on its lamp and its footing",
    `return boq(D({items:[I("a", "lt_pole", 0, 0, {})]})).filter(s => /mm, about|kg/.test(s)).length;`, 0);
}

/* ── The whole app together ─────────────────────────────────────────────── */
head("v342 · THE WHOLE APP TOGETHER");
{
  // One global scope: a function named twice silently becomes the later one.
  const own = {}, twice = [];
  MODS.forEach(f => { for(const m of src(f).matchAll(/^(?:async )?function\*? *([A-Za-z_$][\w$]*)\s*\(/gm)){ if(own[m[1]] && own[m[1]] !== f) twice.push(m[1] + " (" + own[m[1]] + ", " + f + ")"); else own[m[1]] = f; } });
  await T("no function is defined in two files", () => twice.length ? twice.join(", ") : true);
  await T("a stored moment belongs to its working day in Iraq, a plain date to itself", () => vm.runInContext(`(function(){ return tsDay("2026-12-23") === "2026-12-23" && tsDay("") === "" && /^\\d{4}-\\d\\d-\\d\\d$/.test(tsDay("2026-12-23T22:30:00.000Z")); })()`, ctx));
  await T("the search and every record page open for every role with data in all of them", () => vm.runInContext(`(function(){
    const keep = state.profile, data = {}, K = ["projects","clients","devices","users","invoices","quotes","expenseReports","clientRequests","incidents","daily"];
    K.forEach(k => { data[k] = state[k]; });
    Object.assign(state, {projects:[{id:"p", name:"Tower", client:"Acme", contractValue:5}], clients:[{id:"c", name:"Acme", projects:["Tower"]}], devices:[{id:"d", deviceName:"Cam", project:"Tower", serialNumber:"S1"}],
      users:[{id:"u2", employeeName:"Nawar", role:"employee"}], invoices:[{id:"i", ref:"INV-1", client:"Acme", project:"Tower", status:"issued", currency:"USD", date:"2026-12-01", lines:[{qty:1, unitPrice:10}], payments:[]}],
      quotes:[{id:"q", ref:"QT-1", client:"Acme", title:"Tower"}], expenseReports:[{id:"e", ref:"EXP-1", employee:"Nawar", status:"draft", lines:[]}], clientRequests:[{id:"r", clientId:"c", clientName:"Acme", title:"Tower light", status:"new"}],
      incidents:[{id:"n", title:"Tower down", project:"Tower", date:"2026-12-01"}], daily:[{id:"y", employee:"Nawar", project:"Tower", date:"2026-12-01", duration:2}]});
    const bad = [];
    ["admin","hr","manager","support","supervisor","it","employee","client"].forEach(role => { state.profile = {uid:"u2", id:"u2", role, employeeName:"Nawar", name:"Nawar"};
      ["tower","acme","EXP-1","nawar","S1"].forEach(q => { try{ gsSearch(q); }catch(e){ bad.push(role + " search " + q + ": " + e.message); } });
      [["profileProject","Tower"],["profileClient","Acme"],["profileDevice","d"],["profileEmployee","Nawar"]].forEach(([f, a]) => { try{ if(/undefined|NaN/.test(String(window[f] ? window[f](a) : eval(f)(a)))) bad.push(role + " " + f + ": undefined"); }catch(e){ bad.push(role + " " + f + ": " + e.message); } }); });
    state.profile = keep; K.forEach(k => { state[k] = data[k]; });
    return bad.length ? bad.join("; ") : true; })()`, ctx));
}
};
