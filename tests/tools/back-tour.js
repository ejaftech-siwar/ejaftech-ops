// Girêk · every place Back has to step out of (v386)
// Loaded into the app by tests/browser-test.mjs (a real browser, its real Back).
// Each case: t the page, go opens it, s what gbSteps() names on top then, x a press on its own close button,
// left: what Back leaves, where it is not simply what was there before. All names and figures are invented.
window.BKT = (() => {
  const PX = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const W = (id, a, b) => ({id, a, b, ty:"ext", t:0.25, h:3});
  const dw = (id, o) => Object.assign({id, title:"Test sheet " + id, sheetNo:"T-" + id, project:"Test project", upm:1, scale:0, paper:"A1", sym:6, txt:2.2, org:[0, 0], units:"m", walls:[W("a", [0, 0], [14, 0]), W("b", [14, 0], [14, 9]), W("c", [14, 9], [0, 9]), W("d", [0, 9], [0, 0])],
    opens:[], rooms:[{id:"r1", nm:"Hall", x:7, y:4.5}], cols:[], fx:[], grids:[], dims:[], trays:[], zones:[], notes:[], cables:[], items:[{id:"i1", k:"cam_dome", x:5, y:4, a:0, tag:"CAM-01", p:{}}, {id:"i2", k:"dc_rack", x:9, y:5, a:0, tag:"RK-01", p:{}}], updatedAt:"2026-01-01T00:00:00Z"}, o || {});
  function setup(){
    const now = "2026-01-05";
    state.user = state.user || {uid:"t", email:"t@example.com"}; state.profile = {id:"u1", uid:"t", employeeName:"Test Person", name:"Test Person", role:"admin", email:"t@example.com"}; state.initialized = true; window._bootSettled = true;
    state.projects = [{id:"p1", name:"Test project", codes:["TP"], areas:[{name:"Area 1", active:true, sites:[{name:"Site 1", active:true}]}]}];
    state.daily = [{id:"d1", date:now, employee:"Test Person", project:"Test project", area:"Area 1", site:"Site 1", start:"08:00", end:"10:00", duration:2, entryNo:1, resolutionText:"Checked", resolutionImages:[{data:PX}]}];
    state.overtime = [{id:"o1", date:now, employee:"Test Person", hours:2, project:"Test project"}]; state.travel = [{id:"t1", date:now, employee:"Test Person", days:1, project:"Test project"}]; state.leaves = [{id:"l1", employee:"Test Person", type:"Annual", from:now, to:now, startDate:now, endDate:now, days:1}];
    state.devices = [{id:"v1", deviceName:"Switch A", serialNumber:"SN1", model:"M1", project:"Test project", status:"Active"}]; state.locations = [{id:"c1", name:"Place 1"}]; state.users = [{id:"u1", uid:"t", employeeName:"Test Person", name:"Test Person", email:"t@example.com", role:"admin"}, {id:"u2", uid:"t2", employeeName:"Second Person", name:"Second Person", email:"s@example.com", role:"employee"}];
    state.nametagEmployees = [{id:"n1", name:"Visitor One", type:"external"}]; state.branches = [{id:"b1", name:"Branch 1"}]; state.departments = [{id:"e1", name:"Dept 1"}]; state.clients = [{id:"k1", name:"Client 1", projects:["Test project"]}]; state.waContacts = [{id:"w1", name:"Contact 1", phone:"000"}]; state.emailContacts = [{id:"m1", name:"Contact 1", email:"c@example.com"}];
    state.incidents = [{id:"g1", title:"Incident 1", date:now, severity:"low", status:"open", photos:[]}]; state.pmSchedules = [{id:"s1", title:"Service 1", project:"Test project", freqDays:30, lastDone:now, active:true}]; state.parts = [{id:"q1", code:"P-1", name:"Part 1", unit:"pcs", unitCost:1, stock:1}]; state.risks = [{id:"r1", title:"Risk 1", project:"Test project", status:"open", prob:1, impact:1}];
    state.vehicles = [{id:"h1", plate:"T-1", name:"Car 1", status:"active"}]; state.vehicleJobs = []; state.tasks = []; state.notifications = []; state.clientRequests = []; state.qhse = state.qhse || [];
    state.invoices = [{id:"f1", ref:"INV-1", status:"issued", client:"Client 1", project:"Test project", date:now, lines:[{desc:"Work", qty:1, unitPrice:10, price:10}]}]; state.quotations = []; state.variations = []; state.expenses = []; state.advances = []; state.expenseReports = [];
    const b = (i, lb) => ({bld:{id:"bb", nm:"Test building", i, lb, h:3.5, dx:0, dy:0}, lvl:lb}); state.drawings = [dw("1"), dw("2", b(0, "GF")), dw("3", b(1, "1F"))];
    try{ partReady.call; }catch(e){}
  }
  const q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  const C = [
    // questions and lists
    {n:"a question", go:() => { uiConfirm("Delete this?"); }, s:".ui-dlg-wrap", x:".ui-dlg-b.cancel"},
    {n:"a question with a field", go:() => { uiPrompt("Name", "x"); }, s:".ui-dlg-wrap", x:".ui-dlg-b.ok"},
    {n:"a short list", go:() => { uiChoose("Pick", [{v:1, label:"One"}, {v:2, label:"Two"}]); }, s:".ui-dlg-wrap", x:".ui-dlg-b.cancel"},
    {n:"a long list", go:() => { uiChoose("Pick", [1, 2, 3, 4, 5, 6].map(v => ({v, label:"Choice " + v}))); }, s:".ui-dlg-wrap", x:".ui-dlg-b.ui-ch"},
    // windows over the pages
    {n:"a document", go:() => { const V = docOpen("TEST"); V.asked = true; docShow(V, "<!DOCTYPE html><html><head><title>T</title></head><body>T</body></html>"); }, s:".dv", x:".dv .dv-ib"},
    {n:"a photo", go:() => { phOpen([PX_]); }, s:".phv", x:'.phv [data-a="close"]'},
    {n:"More", go:() => { toggleMoreSheet(true); }, s:"#moreSheet", x:"#moreScrim"},
    {n:"Quick add", go:() => { q("#fab").click(); }, s:"#fabSheet", x:"#fab"},
    {n:"the alerts", go:() => { _openAlertsLegacy(); }, s:"#alertsPanel", x:"#alertsPanel .al-x"},
    {n:"notifications", go:() => { openNotifPanel(); }, s:"#notifOverlay", x:"#notifOverlay [aria-label=Close]"},
    {n:"the period", go:() => { openPeriodDialog(); }, s:"#periodDialog"},
    {n:"the filter of employees", go:() => { openEmployeeFilterModal(); }, s:"#empFilterOverlay"},
    {n:"search", go:() => { gsToggle(); }, s:"#content .gs-ov", x:".gs-hd .btn"},
    {n:"what's new", go:() => { newsOpen(); }, s:".hx-ov,.ga", x:".hx-x"},
    {n:"the bottom bar", go:() => { navEdit(); }, s:".hx-ov,.ga", x:".hx-x"},
    {n:"the Dashboard's cards", go:() => { dashEdit(); }, s:".hx-ov,.ga", x:".hx-x"},
    {n:"a task for somebody", t:"My Tasks", go:() => { openAssignTask(""); }, s:"#assignOverlay", x:"#assignOverlay [aria-label=Close]"},
    {n:"a project's profile", t:"Projects", go:() => { openProfile("project", "Test project"); }, s:"#content .pf-ov", x:".pf-hd .btn:last-child"},
    {n:"a place's report", t:"Dashboard", go:() => { openLocReport("Area 1"); }, s:"#content .pf-ov", x:".pf-hd .btn:last-child"},
    {n:"a sheet of Excel", t:"Projects", go:() => { window._xlPick = {name:"a.xlsx", sheets:["S"], rows:[["a", "b"], ["1", "2"]], headerRow:1, from:1, to:2, target:"x"}; render(); }, s:"#content .xl-ov", x:".xl-hd .btn"},
    {n:"areas and sites", t:"Projects", go:() => { openSitesModal("p1"); }, s:"#sitesOverlay"},
    {n:"columns of a list", t:"Projects", go:() => { showColumnMapper([["a", "b"], ["1", "2"]], ["a", "b"], "Dept 1"); }, s:"#colMapOverlay"},
    {n:"columns of assets", t:"Assets", go:() => { showAssetColumnMapper([["a", "b"], ["1", "2"]], ["a", "b"]); }, s:"#assetMapOverlay"},
    {n:"what was done", t:"Daily Log", go:() => { viewResolution("d1"); }, s:".res-ov"},
    {n:"its photo over it", t:"Daily Log", pre:() => { viewResolution("d1"); }, go:() => { q(".res-ov img").click(); }, s:".phv", x:'.phv [data-a="close"]'},
    {n:"a device's history", t:"Assets", go:() => { openDeviceTimeline("v1"); }, s:"#dtlOv", x:"#dtlOv .al-x"},
    {n:"the scanner", t:"Assets", go:() => { openScanner(() => {}); }, s:"#scanOv", x:"#scanOv .al-x"},
    {n:"the photos of a site", go:() => { galOpen(); }, s:".hx-ov,.ga", x:".ga .ga-ib"},
    {n:"two photos compared", pre:() => { galOpen(); }, go:() => { _gal.cmp = {a:0, b:0, mode:"side"}; }, s:"gal"},
    {n:"a message to a contact", t:"Daily Log", go:() => { window.__k = [canUseWhatsApp]; canUseWhatsApp = () => true; try{ openWaShare(state.daily[0]); } finally { canUseWhatsApp = window.__k[0]; } }, s:"#waShareDialog"},
    {n:"an e-mail to a contact", t:"Daily Log", go:() => { window.__k = [canUseEmail]; canUseEmail = () => true; try{ openEmailShare(state.daily[0]); } finally { canUseEmail = window.__k[0]; } }, s:"#emailShareDialog"},
    {n:"a new evaluation", t:"HR Report", go:() => { evNew("Second Person"); }, s:"#content .ev-ov", x:".ev-ov .ev-x,.ev-ov button"},
    {n:"marks on a photo", t:"Technical Report", go:() => { window._tourPh = [{data:PX}]; annoOpen("_tourPh", 0); }, s:"#annoOv"},
    {n:"a text over the whole screen", t:"Technical Report", go:() => { window._tourTx = {a:"<p>Text</p>"}; rteFull("_tourTx.a"); }, s:"#rteFull", x:".rte-done"},
    {n:"the colours of its text", t:"Technical Report", pre:() => { window._tourTx = {a:"<p>Text</p>"}; rteFull("_tourTx.a"); }, go:() => { rtePop(q('#rteFull [data-c="fore"]'), "fore"); }, s:"#rtePop"},
    // forms opened from a list
    {n:"an entry being edited", t:"Daily Log", go:() => { editDaily("d1"); }, s:"form Daily Log", f:() => { dailyForm.notes = "typed"; }},
    {n:"an overtime", t:"Overtime", go:() => { editOT("o1"); }, s:"form Overtime", f:() => { otForm.notes = "typed"; }},
    {n:"a journey", t:"Travel", go:() => { editTr("t1"); }, s:"form Travel", f:() => { trForm.notes = "typed"; }},
    {n:"a leave", t:"Leaves", go:() => { editLeave("l1"); }, s:"form Leaves", f:() => { leaveForm.notes = "typed"; }},
    {n:"a device", t:"Assets", go:() => { editDevice("v1"); }, s:"form Assets", f:() => { deviceForm.notes = "typed"; }},
    {n:"a part", t:"Assets", pre:() => { window._assetView = "parts"; render(); }, go:() => { window._partEdit = "q1"; window._partForm = Object.assign({}, state.parts[0]); render(); }, s:"form Assets", f:() => { window._partForm.name = "typed"; }},
    {n:"a service", t:"Maintenance", go:() => { editPM("s1"); }, s:"form Maintenance", f:() => { window.pmForm.title = "typed"; }},
    {n:"an incident", t:"Incidents", go:() => { editIncident("g1"); }, s:"form Incidents", f:() => { window.incForm.title = "typed"; }},
    {n:"a project", t:"Projects", go:() => { editProj("p1"); }, s:"form Projects", f:() => { projForm.name = "typed"; }},
    {n:"a place", t:"Locations", go:() => { editLoc("c1"); }, s:"form Locations", f:() => { locForm = "typed"; }},
    {n:"a person", t:"Users", go:() => { editUser("u2"); }, s:"form Users", f:() => { userForm.name = "typed"; }},
    {n:"a name tag", t:"Users", go:() => { editNametagEmp("n1"); }, s:"form Users", f:() => { nametagForm.name = "typed"; }, left:"Users|tags"},
    {n:"a branch", t:"Branches", go:() => { editBranch("b1"); }, s:"form Branches", f:() => { branchForm.name = "typed"; }},
    {n:"a department", t:"Departments", go:() => { editDept("e1"); }, s:"form Departments", f:() => { deptForm.name = "typed"; }},
    {n:"a client", t:"Clients", go:() => { editClient("k1"); }, s:"form Clients", f:() => { clientForm.name = "typed"; }},
    {n:"a contact", t:"WhatsApp", go:() => { editWaContact("w1"); }, s:"form WhatsApp", f:() => { waContactForm.name = "typed"; }},
    {n:"an e-mail contact", t:"Email", go:() => { editEmailContact("m1"); }, s:"form Email", f:() => { emailContactForm.name = "typed"; }},
    {n:"a quotation", t:"Finance", pre:() => { window._finView = "quotes"; render(); }, go:() => { quoNew(); }, s:"form Finance", f:() => { window._quo.title = "typed"; }},
    {n:"a variation", t:"Finance", pre:() => { window._finView = "variations"; render(); }, go:() => { varNew(); }, s:"form Finance", f:() => { window._var.title = "typed"; }},
    {n:"an expense", t:"Finance", pre:() => { window._finView = "expenses"; render(); }, go:() => { expNew(); }, s:"form Finance", f:() => { window._exp.note = "typed"; }},
    {n:"an invoice", t:"Finance", pre:() => { window._finView = "invoices"; render(); }, go:() => { invNew(); }, s:"form Finance", f:() => { window._inv.title = "typed"; }},
    {n:"a payment", t:"Finance", pre:() => { window._finView = "invoices"; render(); }, go:() => { payOpen("f1"); }, s:"form Finance", f:() => { window._payForm.ref = "typed"; }},
    {n:"an advance", t:"Finance", pre:() => { window._finView = "advances"; render(); }, go:() => { advNew(); }, s:"form Finance", f:() => { window._adv.note = "typed"; }},
    {n:"an expense report", t:"Finance Report", go:() => { exrNew(); }, s:"form Finance Report", f:() => { window._exr.title = "typed"; }},
    {n:"a risk", t:"Risks", go:() => { riskEdit("r1"); }, s:"form Risks", f:() => { window._risk.title = "typed"; }},
    {n:"a vehicle", t:"Vehicles", go:() => { vehEdit("h1"); }, s:"form Vehicles", f:() => { window._veh.notes = "typed"; }},
    {n:"the jobs of a vehicle", t:"Vehicles", go:() => { vehOpenJobs("h1"); }, s:"form Vehicles"},
    {n:"a job of it", t:"Vehicles", pre:() => { vehOpenJobs("h1"); }, go:() => { vehJobNew("h1"); }, s:"form Vehicles", f:() => { window._vehJob.notes = "typed"; }, same:1},
    {n:"the records of QHSE", t:"QHSE", go:() => { qhGo("list"); }, s:"form QHSE"},
    {n:"a new record of QHSE", t:"QHSE", pre:() => { qhGo("list"); }, go:() => { qhNew(Object.keys(typeof QH_KINDS !== "undefined" ? QH_KINDS : {})[0] || "ncr"); }, s:"form QHSE", f:() => { window._qh.rec.title = "typed"; }, same:1},
    {n:"the days of a person", t:"Entry Manage", pre:() => { window._emView = "employees"; render(); }, go:() => { schedEditOpen("Second Person"); }, s:"form Entry Manage", f:() => { window._schedDraft.start = "07:07"; }},
    {n:"the template of evaluations", t:"HR Report", pre:() => { window._hrView = "eval"; render(); }, go:() => { evTplToggle(); }, s:"form HR Report"},
    // drawings
    {n:"a drawing", t:"Drawings", go:async () => { await dwOpen("1"); }, s:"#dwEd", x:"#dwEd .dw-ib"},
    {n:"a device picked", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { _dwE.sel = {t:"item", id:"i1"}; dwEdRenderSel(); dwEdPanel(); }, s:"ed.tool", x:"#dwPanel .dw-x"},
    {n:"a tool in hand", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { dwSetMode("wall"); }, s:"ed.tool"},
    {n:"a wall half drawn", t:"Drawings", pre:async () => { await dwOpen("1"); dwSetMode("wall"); }, go:() => { _dwE.tmp = {kind:"wall", pts:[1, 1, 3, 1], ids:[]}; dwEdRenderTmp(); }, s:"ed.line"},
    {n:"the layers", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { dwLayersOpen(); }, s:"#dwSheet", x:"#dwSheet .dw-x"},
    {n:"a rack", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { dwRackOpen("i2"); }, s:"#dwSheet", x:"#dwSheet .dw-x"},
    {n:"the cables of a rack", t:"Drawings", pre:async () => { await dwOpen("1"); dwRackOpen("i2"); }, go:() => { dwSheet(`${dwSheetHead("Cable")}<div class="dw-body"></div><div class="dw-ft"><button data-gb onclick="dwRackOpen('i2')">Back to the rack</button></div>`); }, s:"#dwSheet", same:1},
    {n:"a line of the CAD tools", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { dwSetMode("cline"); }, s:"ed.tool"},
    {n:"a note to be put down", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { _dwE.pnAdd = true; }, s:"ed.note"},
    {n:"a question over a window over the drawing", t:"Drawings", pre:async () => { await dwOpen("1"); dwLayersOpen(); }, go:() => { uiChoose("Pick", [{v:1, label:"One"}]); }, s:".ui-dlg-wrap", x:".ui-dlg-b.cancel"},
    {n:"plan from photos", t:"Drawings", pre:async () => { await dwOpen("1"); }, go:() => { svOpen(); }, s:".dwx", x:"#svw .dw-ib"},
    {n:"drawings that are ticked", t:"Drawings", go:() => { dwSlStart("d:1"); }, s:"#dwSlBar", x:"#dwSlBar .sl-x"},
    {n:"a building", t:"Drawings", go:() => { dwBldOpen("bb"); }, s:".dwx", x:"#dwBld .dw-ib"},
    {n:"a floor of it", t:"Drawings", pre:() => { dwBldOpen("bb"); }, go:async () => { await dwBldGoFloor("3"); await wait(50); }, same:1, s:"#dwEd", x:"#dwEd .dw-ib"}
  ];
  const PX_ = {data:PX};
  const ids = () => gbSteps().map(s => s.id.replace(/\|.*/, "")), place = () => _gb.trail.length ? _gb.trail[_gb.trail.length - 1].key : "";
  // all away, whatever a case left open; a question is answered with its first word (Leave, Discard)
  async function clear(){
    for(let k = 0; k < 14; k++){
      const S = gbSteps(); if(!S.length) break; const d = [...document.querySelectorAll(".ui-dlg-wrap")].filter(x => !x._gone).pop();
      if(d){ const b = d.querySelector(".ui-dlg-b.dgo,.ui-dlg-b.ok,.ui-dlg-b.ui-ch"); b.click(); } else S[0].back(); await wait(5);
    }
    switchTab(getTabs()[0]); return gbSteps().length;
  }
  return {setup, C, ids, place, wait, clear, tap:() => { _gb.tap = true; gbSync(); }};
})();
