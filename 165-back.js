// ═══════════════════════════════════════════════════════════════════════════
//  165-back.js  (v386)
//  BACK, ONE STEP AT A TIME
//
//  The swipe from the edge of the phone and its Back button are one and the same
//  to a page: one entry back in the browser's history. Pages, lists and questions
//  of the app had no entry there, so that Back left the app at once from wherever
//  one was; windows that had one put it back from inside the Back itself, which
//  Chrome does not accept (below), so the second swipe left the app all the same.
//
//  Now this file alone speaks to the history. Everywhere else a window only opens
//  and closes. What Back does, in this order:
//    1 · it closes what lies on top: a question, a list, a window, a full-screen
//        tool, a tool taken in hand (GB_WIN, the topmost by where it is drawn)
//    2 · a form opened from a list goes back to its list (GB_FORM); typed and not
//        saved, it asks first
//    3 · it returns to the page before, where one had scrolled to (the trail)
//    4 · on the first page it says once that the next one leaves the app, as many
//        Android apps do. Android then puts the app in the background
//
//  THE HISTORY. Chrome's own Back passes over every entry a page has added without
//  a touch of the person since the last Back ("history manipulation intervention",
//  docs/history_manipulation_intervention.md of Chromium), and over all the entries
//  of the page with it. Entries are therefore added only right after a real touch,
//  and then some more than there are steps (GB_SPARE): a step that opens a question
//  costs an entry as well. An entry means nothing by itself; each Back takes one and
//  does one step of what is open AT THAT MOMENT. So a window closed by its own ✕
//  needs no care: nothing is left that could answer a Back with nothing. When all is
//  closed on the first page, the spare entries are stepped back over at once.
// ═══════════════════════════════════════════════════════════════════════════

const GB_SPARE = 6, GB_MOST = 34, GB_TRAIL = 12;       // Chromium keeps 50 entries for a tab
const _gb = {h:0, url:"", tap:false, said:false, own:null, trail:[], uid:"", form:null, tm:0, q:0, q2:0, down:0};

// ── 1 · What can lie on top ─────────────────────────────────────────────────
// s: where it stands in the document; on: whether it is really open; back: closes it as its own button does;
// in: the steps inside it, the topmost first, each {id, back}
const _gbRm = el => el.remove();
const _gbOff = el => el.classList.remove("open");
const _gbHas = n => typeof window[n] === "function";
const _gbPress = (el, s) => { const b = el.querySelector(s); if(!b || b.disabled) return false; b.click(); return true; };
const GB_WIN = [
  // the questions and lists of the app (uiConfirm, uiPrompt, uiChoose): Back is Cancel
  {s:".ui-dlg-wrap", on:el => !el._gone, back:el => { _gbPress(el, ".ui-dlg-b.cancel"); }},
  {s:".dv", back:() => docClose()},                                                        // a document
  {s:".phv", back:() => phClose()},                                                        // a photo
  {s:"#moreSheet", on:_gbOpen, back:() => toggleMoreSheet(false)},
  {s:"#fabSheet", on:() => document.body.classList.contains("fab-open"), back:() => document.body.classList.remove("fab-open")},
  {s:"#dwSlBar", back:() => dwSlEnd()},                                                    // v389: drawings are being ticked
  {s:"#alertsPanel", on:_gbOpen, back:_gbOff},
  {s:"#dtlOv", on:_gbOpen, back:_gbOff},                                                   // the history of a device
  {s:"#scanOv", on:_gbOpen, back:() => closeScanner()},
  {s:"#notifOverlay", back:() => closeNotifPanel()},
  {s:"#assignOverlay", back:() => gbLeave("assign", () => window._assignCtx, () => closeAssignModal())},
  {s:"#periodDialog", back:_gbRm},
  {s:"#empFilterOverlay", back:() => closeEmployeeFilterModal()},
  {s:"#sitesOverlay", back:() => closeSitesModal()},
  {s:"#colMapOverlay", back:_gbRm},
  {s:"#assetMapOverlay", back:_gbRm},
  {s:"#waShareDialog", back:_gbRm},
  {s:"#emailShareDialog", back:_gbRm},
  {s:".res-ov", back:_gbRm},                                                               // what was done, with its photos
  {s:"#rtePop", back:() => _rteClosePop()},
  {s:"#rteFull", back:() => rteFullClose()},                                               // what was written is in the field already
  {s:".hx-ov,.ga", on:el => !!_home && _home.el === el, back:() => { if(!(_home.onBack && _home.onBack())) homeClose(); },
    in:() => typeof _gal !== "undefined" && _gal && _gal.cmp ? [{id:"gal", back:() => galBack()}] : []},
  // windows of a page, drawn again with it
  {s:"#content .xl-ov", back:() => xlCancel()},
  {s:"#content .gs-ov", back:() => gsToggle()},
  {s:"#content .ev-ov", back:() => evClose()},
  {s:"#content .pf-ov", back:() => window._profile ? closeProfile() : closeLocReport()},
  {s:"#annoOv", back:() => gbAsk(!!(window._anno && (window._anno.strokes || []).length), () => annoClose())},
  // drawings
  {s:".lv-big", back:_gbRm},
  {s:"#dwSheet", back:el => { if(!_gbPress(el, "[data-gb]") && !_gbPress(el, ".dw-hd .dw-x")) dwSheetClose(); }},      // data-gb: the button of a window that leads to the list it came from
  {s:".dwx", back:el => { if(el.id === "svw" && _gbHas("svBack")) svBack(); else dwLayClose(); },
    in:el => el.id === "svw" && typeof _sv !== "undefined" && _sv && (_sv.ph || _sv.vd) ? [{id:"svw.in", back:() => svBack()}] : []},
  {s:"#dw3d", back:() => dw3dClose(), in:() => gb3d()},
  {s:"#dwEd", back:() => dwClose(), in:() => gbEd()}
];
function _gbOpen(el){ return el.classList.contains("open"); }

// The 3D view: cards, lists, what a touch is waited for, the strip of buttons, the vehicle, the walk, the trial of the systems
function gb3d(){
  const S = typeof _dw3 !== "undefined" ? _dw3 : null, L = [], put = (c, id, back) => { if(c) L.push({id, back}); }, at = id => document.getElementById(id);
  if(!S || S.fail || !S.R) return L;
  const V = typeof dvS === "function" ? dvS(S) : {}, W = S.walk, full = S.ov && S.ov.classList.contains("v3-full");
  if(S.mv){ put(1, "3d.film", () => dwMvStop()); return L; }                                // while a film is made nothing else answers
  const lost = "Close without the video?\n\nIt is kept only when you save or share it.";
  put(at("dvOut"), "3d.video", () => gbAsk(!!V.out, () => dvOutShut(), lost));
  put(at("hdSay"), "3d.say", () => at("hdSay").remove());
  put(at("tvL"), "3d.list", () => tvListShut());
  put(S.tv && S.tv.ask, "3d.ask", () => tvAskNo());
  put(at("dsPnl"), "3d.panel", () => dsPnShut());
  put(at("dvCard"), "3d.card", () => dvCardShut());
  put(S.ceM && at("ceCard"), "3d.tiles", () => ceTool(false));
  put(V.ms, "3d.measure", () => dvMeasure());
  put(V.show && !V.hop, "3d.show", () => dvHalt(S));
  put(W && W.tour, "3d.tour", () => dwWalkTour());
  put(at("wkOut") && at("wkOut").childElementCount, "3d.out", () => gbAsk(!!at("wkOut").querySelector(".film-ok"), () => { const e = at("wkOut"); if(e) e.innerHTML = ""; }, lost));
  put(full, "3d.full", () => dvFull());
  put(V.tab, "3d.strip", () => dvTab(V.tab));
  put(W && typeof drOf === "function" && drOf(S), "3d.drive", () => drDo("out"));
  put(W, "3d.walk", () => dwWalkOff());
  put(S.tv, "3d.try", () => tvTry());
  return L;
}
// The drawing editor: what is being drawn, what is picked, the tool in hand
function gbEd(){
  const E = typeof _dwE !== "undefined" ? _dwE : null, L = [], put = (c, id, back) => { if(c) L.push({id, back:() => { dwEdCommit(); return back(); }}); };      // dwEdCommit (v342): what was typed is kept before its panel goes
  if(!E || !E.els) return L;
  const cad = E.tb === "cad", home = cad ? "cselect" : "select";
  if(E.mode === "wlrev" && typeof dwWlCancel === "function"){ put(E.wl && E.wl.ck, "ed.wall", () => dwWlCk(-1)); put(1, "ed.walls", () => dwWlCancel()); return L; }
  if(E.mode === "dvrev" && typeof dwDvEnd === "function"){ put(E.dv && E.dv.ck, "ed.device", () => dwDvCk(-1)); put(1, "ed.devices", () => dwDvEnd()); return L; }
  put(E.tmp, "ed.line", () => dwEdCancelTmp());
  put(E.pnAdd, "ed.note", () => { E.pnAdd = false; dwEdModeHint(); });
  put(cad && ((E.cs || []).length || E.ct), "ed.cad", () => dwCadClear());
  put(E.sel || E.mode !== home, "ed.tool", () => { E.sel = null; dwSetMode("select"); });
  put(E.cmp, "ed.compare", () => dwCmpEnd());
  return L;
}

// ── 2 · Forms that were opened from a list ──────────────────────────────────
// t: the page; on: open, and which record; f: what is being written; x: leaves it as its Cancel does
const _gbV = (n, v) => (window[n] || v);
const GB_FORM = [
  {t:"Daily Log",   on:() => dailyEditId, f:() => dailyForm, x:() => cancelDaily()},
  {t:"Overtime",    on:() => otEditId,    f:() => otForm,    x:() => cancelOT()},
  {t:"Travel",      on:() => trEditId,    f:() => trForm,    x:() => cancelTr()},
  {t:"Leaves",      on:() => leaveEditId, f:() => leaveForm, x:() => cancelLeave()},
  {t:"Projects",    on:() => projEditId,  f:() => projForm,  x:() => cancelProj()},
  {t:"Locations",   on:() => locEditId,   f:() => locForm,   x:() => cancelLoc()},
  {t:"Users",       on:() => nametagEditId, f:() => nametagForm, x:() => cancelNametagEmp()},
  {t:"Users",       on:() => userEditId,  f:() => userForm,  x:() => cancelUser(), up:1},
  {t:"Branches",    on:() => branchEditId, f:() => branchForm, x:() => cancelBranch()},
  {t:"Departments", on:() => deptEditId,  f:() => deptForm,  x:() => cancelDept()},
  {t:"Work Instructions", on:() => wiTaskEditId, f:() => wiTaskForm, x:() => cancelWITask()},
  {t:"Work Instructions", on:() => wiCategoryEditId, f:() => wiCategoryForm, x:() => cancelWICategory()},
  {t:"Clients",     on:() => clientEditId, f:() => clientForm, x:() => cancelClient()},
  {t:"WhatsApp",    on:() => waContactEditId, f:() => waContactForm, x:() => cancelWaContact()},
  {t:"Email",       on:() => emailContactEditId, f:() => emailContactForm, x:() => cancelEmailContact(), up:1},
  {t:"Assets",      on:() => deviceEditId, f:() => deviceForm, x:() => cancelDevice()},
  {t:"Assets",      on:() => _gbV("_assetView") === "parts" && window._partEdit, f:() => window._partForm, x:() => partEditCancel()},
  {t:"Maintenance", on:() => window.pmEditId, f:() => window.pmForm, x:() => { window.pmEditId = null; window.pmForm = null; render(); }},
  {t:"Incidents",   on:() => window.incEditId, f:() => window.incForm, x:() => { window.incForm = null; window.incEditId = null; render(); }},
  {t:"Finance",     on:() => _gbV("_finView") === "invoices" && window._invPay, f:() => window._payForm, x:() => payClose()},
  {t:"Finance",     on:() => _gbV("_finView") === "invoices"   && _gbEdit("_invView", "_invId"), f:() => window._inv, x:() => invCancelEdit()},
  {t:"Finance",     on:() => _gbV("_finView") === "quotes"     && _gbEdit("_quoView", "_quoId"), f:() => window._quo, x:() => quoCancel()},
  {t:"Finance",     on:() => _gbV("_finView") === "variations" && _gbEdit("_varView", "_varId"), f:() => window._var, x:() => varCancel()},
  {t:"Finance",     on:() => _gbV("_finView") === "expenses"   && _gbEdit("_expView", "_expId"), f:() => window._exp, x:() => expCancel()},
  {t:"Finance",     on:() => _gbV("_finView") === "advances"   && _gbEdit("_advView", "_advId"), f:() => window._adv, x:() => advCancel()},
  {t:"Finance Report", on:() => _gbV("_finRepView", "claims") === "claims" && _gbEdit("_exrView", "_exrId"), f:() => window._exr, x:() => exrCancel()},
  {t:"Risks",       on:() => _gbEdit("_riskView", "_riskId"), f:() => window._risk, x:() => riskCancel()},
  {t:"Vehicles",    on:() => window._vehView === "job" && (window._vehJobId || "new"), f:() => window._vehJob, x:() => vehJobCancel()},
  {t:"Vehicles",    on:() => window._vehView === "edit" && (window._vehId || "new"), f:() => window._veh, x:() => vehCancel()},
  {t:"Vehicles",    on:() => window._vehView === "jobs" && "jobs", x:() => vehBackToList()},
  {t:"My Project",  on:() => window._devSuggestFor && window._devSuggestFor.deviceId, f:() => window._devSuggestFor, x:() => { window._devSuggestFor = null; render(); }},
  {t:"HR Report",   on:() => _gbV("_hrView") === "eval" && window._evTplOpen && "tpl", f:() => window._evTpl, x:() => evTplToggle()},
  {t:"Entry Manage", on:() => window._schedEdit, f:() => window._schedDraft, x:() => schedEditOpen(null)},
  {t:"Technical Report", on:() => window._planPick && "plan", x:() => planPickCancel()},
  {t:"Technical Report", on:() => window._trgPdfPick && "pages", x:() => trgPdfRangeCancel()},
  // QHSE keeps its own pages: home, list, record, form
  {t:"QHSE",        on:() => { const q = window._qh || {}; return q.view === "edit" && q.rec ? "qh" + (q.id || "new") : ""; }, was:() => { const q = window._qh; return JSON.stringify(q.rec) !== q.was || (typeof qhSigsNew === "function" && !!qhSigsNew(q.rec)); }, x:() => qhBack()},
  {t:"QHSE",        on:() => { const q = window._qh || {}; return q.view === "view" && q.id ? "view" : ""; }, x:() => qhBack()},
  {t:"QHSE",        on:() => { const q = window._qh || {}; return q.view && q.view !== "home" ? "list" : ""; }, x:() => qhGo("home")}
];
function _gbEdit(view, id){ return window[view] === "edit" ? window[id] || "new" : ""; }

// What a form holds, short: long texts and photos by length and a number made of their letters
function gbSig(o){
  const h = s => { let n = 7; const st = s.length > 40000 ? Math.floor(s.length / 2000) : 1; for(let i = 0; i < s.length; i += st) n = (n * 31 + s.charCodeAt(i)) | 0; return s.length + ":" + n; };
  try{ return h(JSON.stringify(o === undefined ? null : o, (k, v) => typeof v === "string" && v.length > 300 ? h(v) : v)); }catch(e){ return ""; }
}
function _gbFormOpen(){
  const t = state.tab;
  for(const F of GB_FORM){ if(F.t !== t) continue; let k = ""; try{ k = F.on(); }catch(e){} if(k) return {F, key:t + "|" + GB_FORM.indexOf(F) + "|" + k}; }
  return null;
}
// What the form held when it was opened is remembered once; the same form looked at again keeps it
function _gbFormSee(){
  const q = _gbFormOpen(); if(!q){ _gb.form = null; return null; }
  if(!_gb.form || _gb.form.key !== q.key) _gb.form = {key:q.key, sig:q.F.f ? gbSig(q.F.f()) : "", hand:false};
  return q;
}
function _gbFormWas(q){ if(q.F.was) return !!q.F.was(); const m = _gb.form; return !!(q.F.f && m && m.key === q.key && m.hand && m.sig !== gbSig(q.F.f())); }

// Asks before something written and not saved goes. True: it went
async function gbAsk(changed, then, text){
  if(changed && !await uiConfirm(text || "Leave without saving?\n\nWhat you wrote here is not saved and will be lost.", {okText:"Leave", cancelText:"Stay", danger:true})) return false;
  await then(); return true;
}
// A window with fields: the first time it is seen its contents are remembered
const _gbWinSig = {};
function gbLeave(id, f, then){ const was = _gbWinSig[id]; return gbAsk(was !== undefined && was !== gbSig(f()), () => { delete _gbWinSig[id]; return then(); }); }

// Signed in, in the app itself: the sign-in screen and a shared report have windows, but no pages to go back to
function _gbIn(){ return typeof state !== "undefined" && !!state.user && !!state.profile && !window._shareMode; }
function _gbPages(){ return _gbIn() ? Math.max(0, _gb.trail.length - 1) : 0; }

// ── 3 · The pages one came through ──────────────────────────────────────────
// Parts of a page chosen by its upper buttons count as pages too: [variable, the part shown when nothing was chosen, only when …]
const GB_VIEWS = {
  "Technical Report":[["_techRptView", "tech"], ["_pmRptMode", "records", v => v._techRptView === "pm"], ["_incRptMode", "records", v => v._techRptView === "inc"], ["_fmView", "refill", v => v._techRptView === "fm200"], ["_srTpl", "cctv", v => v._techRptView === "sys"]],
  "HR Report":[["_hrView", "summary"]], "Assets":[["_assetView", "devices"]], "Projects":[["_projView", "list"]], "Departments":[["_deptView", "list"]], "Users":[["_usersView", "team"]],
  "Technical Classifications":[["_techView", "types"]], "My Tasks":[["_myTasksView", "inbox"]], "WhatsApp":[["_waView", "contacts"]], "Email":[["_emailView", "setup"]], "Entry Manage":[["_emView", "counters"]],
  "Finance":[["_finView", "pl"]], "Finance Report":[["_finRepView", "claims"]], "Approvals":[["_apprView", "pending"]]
};
function gbViews(t){ const v = {}; (GB_VIEWS[t] || []).forEach(([n, d, on]) => { if(!on || on(v)) v[n] = window[n] || d; }); return v; }
function _gbHome(){ try{ return getTabs()[0] || ""; }catch(e){ return ""; } }
function _gbAt(t, v){ return {t, v, key:t + "|" + Object.values(v).join("|"), y:0}; }
// Called at the end of every drawing of a page (renderTab, 01). The first page stays at the bottom; going there by
// its own button begins anew. A page is never twice in the trail: coming to it again, it moves to the top.
function gbPlace(){
  if(!_gbIn() || !state.initialized) return;
  const home = _gbHome(), T = _gb.trail, uid = String(state.profile.uid || state.user.uid || ""); if(!home) return;
  if(_gb.uid !== uid){ _gb.uid = uid; T.length = 0; }
  if(!T.length || T[0].t !== home) T.splice(0, T.length, _gbAt(home, {}));
  const p = _gbAt(state.tab, gbViews(state.tab)), i = T.findIndex(q => q.key === p.key);
  if(i === T.length - 1 || (p.t === home && T.length === 1)) return gbSoon();
  if(p.t === home) T.length = 1;
  else if(i > 0 && T.slice(i).every(q => q.t === p.t)) T.length = i + 1;              // from a part of the same page back to the one before (a form saved, a list again)
  else { if(i > 0) p.y = T.splice(i, 1)[0].y; T.push(p); if(T.length > GB_TRAIL) T.splice(1, T.length - GB_TRAIL); }
  gbSoon();
}
function _gbMay(p){ try{ return getTabs().includes(p.t); }catch(e){ return false; } }
function gbPageBack(){
  const T = _gb.trail; T.pop(); while(T.length > 1 && !_gbMay(T[T.length - 1])) T.pop();
  const p = T[T.length - 1]; if(!p) return;
  Object.keys(p.v).forEach(n => { window[n] = p.v[n]; });
  if(p.t !== state.tab) switchTab(p.t); else { window.__navFade = true; renderTab(); }
  const y = p.y; if(y > 0) requestAnimationFrame(() => requestAnimationFrame(() => { if(T[T.length - 1] === p) window.scrollTo(0, y); }));      // where one had been reading
}

// ── The steps there are now, the topmost first ──────────────────────────────
function _gbZ(el){ for(let n = el, k = 0; n && n.nodeType === 1 && k < 6; n = n.firstElementChild, k++){ const st = getComputedStyle(n); if(st.position === "fixed" || n !== el){ const z = parseInt(st.zIndex, 10); if(isFinite(z)) return z; if(st.position === "fixed") return 0; } } return 0; }
// Windows lie on the page itself (children of body) or at the end of #content: a drawing of ten thousand lines is not searched for them
function _gbFind(s){
  if(/^#[\w-]+$/.test(s)){ const e = document.getElementById(s.slice(1)); return e && e.isConnected ? [e] : []; }      // the page that the audit plays has an element for every name, and none of them stands in it
  const at = s.startsWith("#content ") ? document.getElementById("content") : document.body; return at ? Array.from(at.children || []).filter(e => e.matches(s)) : [];
}
function gbWindows(){
  const L = []; GB_WIN.forEach(W => _gbFind(W.s).forEach(el => { let on = true; try{ on = !W.on || W.on(el); }catch(e){ on = false; } if(on) L.push({W, el, z:_gbZ(el)}); }));
  return L.sort((a, b) => b.z - a.z || (a.el.compareDocumentPosition(b.el) & 4 ? 1 : -1));
}
function gbSteps(){
  const out = [];
  gbWindows().forEach(q => { let I = []; try{ I = q.W.in ? q.W.in(q.el) : []; }catch(e){ console.warn("back", e); } I.forEach(s => out.push(s)); out.push({id:q.W.s, back:() => q.W.back(q.el)}); });
  if(_gbIn()){
    const q = _gbFormSee(); if(q) out.push({id:"form " + q.key, back:() => gbAsk(_gbFormWas(q), () => { const T = _gb.trail, n = T.length, k = T[n - 1]; q.F.x(); if(q.F.up && T.length === n && T[n - 1] === k && n > 1 && T[n - 2].t === k.t) gbPageBack(); })});
  }
  return out;
}

// ── One Back ────────────────────────────────────────────────────────────────
// Answers what it did: "window", "page" or "first" (nothing is left)
async function gbStep(){
  // a field one was typing in says "change" when it is left, as it does after a tap elsewhere
  const a = document.activeElement; if(a && a !== document.body && a.blur && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) try{ a.blur(); }catch(e){}
  const S = gbSteps();
  if(S.length){ try{ await S[0].back(); }catch(e){ console.error("back", S[0].id, e); } gbSoon(); return "window"; }
  if(_gbPages()){ gbPageBack(); gbSoon(); return "page"; }
  return "first";
}
// An Android phone says once that the next one leaves. In the browser of a computer, and on an iPhone, where no swipe
// leaves an app, the first page is simply the last step.
function gbDroid(){      // a tablet may call itself a computer: Chrome asks for the computer version of pages there
  const u = navigator.userAgent || ""; if(/Android/i.test(u)) return true;
  try{ return /Linux/i.test(u) && navigator.maxTouchPoints > 0 && matchMedia("(pointer:coarse)").matches; }catch(e){ return false; }
}
function gbGuard(){ return _gbIn() && gbDroid(); }
// The entry one stands on when nothing is open on the first page: one is kept for the message, none once it was said and not touched since
function _gbFloor(){ return gbGuard() && !_gb.said ? 1 : 0; }

// ── The history ─────────────────────────────────────────────────────────────
function _gbPush(n){ try{ while(_gb.h < n){ history.pushState({gb:_gb.h + 1}, ""); _gb.h++; } }catch(e){} }
function _gbGo(to){      // steps back over spare entries by itself
  const s = history.state, h = s && Number.isInteger(s.gb) ? s.gb : _gb.h;      // where the browser really is: a step too many would leave the app
  if(_gb.own || to >= h) return;
  _gb.own = {to, at:Date.now(), n:0}; try{ history.go(to - h); }catch(e){ _gb.own = null; }
}
function gbSync(){
  // Its own steps back are on their way. They count as lost after a second in which the app could have heard of them, and not
  // by the clock: a phone that is busy opening a large drawing hears late, and would take them for a Back of the person.
  const o = _gb.own, t = Date.now(); if(o){ if(t - o.at >= 140){ o.at = t; o.n++; } if(o.n < (o.hit ? 2 : 8)){ clearTimeout(_gb.q2); _gb.q2 = setTimeout(gbSync, 150); return; } _gb.own = null; }
  const n = gbSteps().length + _gbPages(), g = n ? (gbGuard() ? 1 : 0) : _gbFloor();
  if(!n){
    if(_gb.h > g){ if(!_gb.tm) _gb.tm = setTimeout(() => { _gb.tm = 0; if(Date.now() - _gb.down < 1500) return gbSoon(); if(!gbSteps().length && !_gbPages()) _gbGo(_gbFloor()); else gbSync(); }, 240); }
    else if(_gb.h < g && _gb.tap) _gbPush(g);
    return;
  }
  clearTimeout(_gb.tm); _gb.tm = 0;
  // without a touch since the last Back an entry would make Chrome pass over all of them: only when there is none left to lose
  if(_gb.tap || _gb.h === 0) _gbPush(Math.min(GB_MOST, n + g + (gbDroid() ? GB_SPARE : 2)));      // Safari allows a page only so many in a short time
}
function gbSoon(){
  if(!_gb.q) _gb.q = setTimeout(() => { _gb.q = 0; gbSync(); }, 0);
  clearTimeout(_gb.q2); _gb.q2 = setTimeout(gbSync, 420);      // what opens a moment after the touch
}
function gbPop(st){
  const k = st && Number.isInteger(st.gb) ? st.gb : -1, was = _gb.h, o = _gb.own;
  if(k < 0){
    // an entry of an older version of the app under the first one of this: on, out of the app, and not a Back that does nothing
    if(was === 0 && location.href === _gb.url){ try{ history.go(-1); }catch(e){} return; }
    _gb.url = location.href; _gb.h = was + 1; try{ history.replaceState(Object.assign({}, st, {gb:_gb.h}), ""); }catch(e){} return gbSoon();      // an entry of a link inside the page (#…)
  }
  _gb.h = k; _gb.tap = false; _gb.url = location.href;
  if(o){
    // A Back of the person in the same moment as the app's own steps back: the browser lets it overtake them, and then
    // drops them or lets them follow, or makes one way of both. It is a Back like any other and does its step, once.
    if(k > o.to) o.hit = true;
    else { _gb.own = null; if(k === o.to || o.hit) return gbSoon(); }
  }
  if(k >= was) return gbSoon();                                  // forward again: nothing to bring back
  if(_sw) { _sw = null; const c = document.getElementById("content"); if(c) _swBack(c); }      // the finger that swiped the edge does not turn the page too
  const end = r => {
    if(r !== "first"){ _gb.said = false; if(!gbSteps().length && !_gbPages()){ clearTimeout(_gb.tm); _gb.tm = 0; _gbGo(_gbFloor()); } return; }      // all closed, on the first page: the spare entries go at once
    if(!gbGuard()){ try{ history.go(-_gb.h - 1); }catch(e){} return; }      // closed a moment ago, its spare entries still there
    _gb.said = true; toast("Go back once more to leave Gir\u00eak", 2600); _gbGo(0); gbSoon();
  };
  gbStep().then(end, e => console.error("back", e));
}
window.addEventListener("popstate", e => gbPop(e.state));
["pointerup", "mousedown", "click", "keydown"].forEach(n => window.addEventListener(n, e => {
  if(!e.isTrusted || (n === "keydown" && /^(Escape|Shift|Control|Alt|AltGraph|Meta|CapsLock|NumLock|ScrollLock|Fn)$/.test(e.key))) return;      // what Chrome does not count as a touch either
  _gb.tap = true; _gb.said = false; if(n !== "mousedown") _gb.down = 0; gbSoon();
}, {capture:true, passive:true}));
// v388: what a touch opens at once has its entries in the same moment, after the button has done its work. The clock above comes later, on a busy
// phone much later; a Back in between closed the window and left none, and the next Back left the app without a word.
function gbNow(){ if(_gb.tap && _gb.h < 2 && !_gb.own) gbSync(); }
["click", "keydown"].forEach(n => window.addEventListener(n, gbNow, {passive:true}));
window.addEventListener("pointerdown", () => { _gb.down = Date.now(); }, {capture:true, passive:true});
window.addEventListener("pointercancel", () => { _gb.down = 0; }, {capture:true, passive:true});
["input", "change", "click"].forEach(n => window.addEventListener(n, e => { const c = _gb.form && document.getElementById("content"); if(c && c.contains(e.target)) _gb.form.hand = true; }, {capture:true, passive:true}));
window.addEventListener("scroll", () => { const p = _gb.trail[_gb.trail.length - 1]; if(p && typeof state !== "undefined" && p.t === state.tab) p.y = window.scrollY || 0; }, {passive:true});
if(typeof MutationObserver === "function" && document.body) new MutationObserver(() => {
  if(document.getElementById("assignOverlay")){ if(_gbWinSig.assign === undefined) _gbWinSig.assign = gbSig(window._assignCtx); } else delete _gbWinSig.assign;
  gbSoon();
}).observe(document.body, {childList:true});
// The app starts on an entry of its own. Started anew on a spare one (Android had closed it with a window open, or the
// page was loaded again), it goes back to the first.
// A browser puts the page where it was scrolled when an entry was left: a window closed by Back would move the page under it.
try{ history.scrollRestoration = "manual"; }catch(e){}
try{ _gb.url = location.href; const s = history.state; if(s && Number.isInteger(s.gb)) _gb.h = s.gb; else history.replaceState(Object.assign({}, s, {gb:0}), ""); }catch(e){}
window.addEventListener("load", () => setTimeout(gbSync, 0));
Object.assign(window, {gbSteps, gbStep, gbSync, gbPlace, gbWindows});
